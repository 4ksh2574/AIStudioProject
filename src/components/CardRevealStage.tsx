import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, RotateCcw, Layers, Image as ImageIcon } from 'lucide-react';
import { SoundFX } from '../audio/soundEngine';
import {
  WishPayload,
  getNextPhotoIndex,
  getOrdinal,
  getThemeCssVariables,
} from '../core/wishCore';
import { KawaiiSticker } from './CuteMascots';
import { PlushGiftCharacter } from './PlushGiftCharacter';

interface CardRevealStageProps {
  wish: WishPayload;
  isLightWorld: boolean;
  onLaunchFinale: (rainbow?: boolean) => void;
  onLaunchFireworkAt: (x: number, y: number, style: string) => void;
  onShowToast: (msg: string) => void;
  onResetToCreator: () => void;
}

const STACK_LAYER_VARS = [
  { tx: '0px', ty: '0px', rot: '0deg', sc: '1' },
  { tx: '13px', ty: '7px', rot: '5.5deg', sc: '0.96' },
  { tx: '-12px', ty: '11px', rot: '-5deg', sc: '0.928' },
  { tx: '6px', ty: '15px', rot: '2.5deg', sc: '0.896' },
];

export const CardRevealStage: React.FC<CardRevealStageProps> = ({
  wish,
  isLightWorld,
  onLaunchFinale,
  onLaunchFireworkAt,
  onShowToast,
  onResetToCreator,
}) => {
  const photos = wish.photos ?? [];
  const hasPhotos = photos.length > 0;
  const hasPhotoStack = photos.length > 1;

  const [unfolded, setUnfolded] = useState(false);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [scratchPct, setScratchPct] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [peelState, setPeelState] = useState<{
    idx: number | null;
    phase: 'idle' | 'peel' | 'tuck';
    dir: 1 | -1;
  }>({ idx: null, phase: 'idle', dir: 1 });
  const [sheenCount, setSheenCount] = useState(0);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<number, boolean>>({});

  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const revealedRef = useRef(false);
  const emblemClicksRef = useRef<number[]>([]);
  const peelTimerRef = useRef<number>(0);
  const tuckTimerRef = useRef<number>(0);

  useEffect(() => {
    window.clearTimeout(peelTimerRef.current);
    window.clearTimeout(tuckTimerRef.current);
    setActivePhotoIdx(0);
    setPeelState({ idx: null, phase: 'idle', dir: 1 });
    setSheenCount(0);
    setBrokenPhotos({});
  }, [wish.photos]);

  useEffect(() => {
    return () => {
      window.clearTimeout(peelTimerRef.current);
      window.clearTimeout(tuckTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setUnfolded(true);
      onLaunchFinale(false);
    }, 340);
    return () => clearTimeout(t);
  }, []);

  // Initialize theme-matched pastel-foil coating on the scratch-off canvas
  useEffect(() => {
    if (revealedRef.current) return;
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const fallbackVars = getThemeCssVariables(wish.theme);
    const rootStyle = getComputedStyle(document.documentElement);
    const accent = rootStyle.getPropertyValue('--accent').trim() || fallbackVars['--accent'];
    const highlight =
      rootStyle.getPropertyValue('--accent-highlight').trim() || fallbackVars['--accent-highlight'];
    const trim = rootStyle.getPropertyValue('--accent-trim').trim() || fallbackVars['--accent-trim'];

    const w = 320;
    const h = 74;
    canvas.width = w;
    canvas.height = h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, trim);
    grad.addColorStop(0.28, highlight);
    grad.addColorStop(0.54, accent);
    grad.addColorStop(0.8, highlight);
    grad.addColorStop(1, trim);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle pastel shimmer lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1;
    for (let y = 3; y < h; y += 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (Math.random() - 0.5) * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(31, 25, 22, 0.88)';
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH PASTEL FOIL TO REVEAL SECRET GIFT', w / 2, h / 2);
  }, [wish.theme]);

  function checkScratchCoverage() {
    if (revealedRef.current) return;
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16; // Fast stride sampling
    let sampled = 0;
    for (let i = 3; i < data.length; i += step * 4) {
      sampled++;
      if (data[i] < 40) cleared++;
    }
    const pct = Math.round((cleared / Math.max(1, sampled)) * 100);
    setScratchPct(pct);
    if (pct >= 40) {
      revealedRef.current = true;
      setScratchRevealed(true);
      SoundFX.goldenChime();
      onShowToast('Secret birthday gift revealed!');
    }
  }

  function scratchAtClient(clientX: number, clientY: number) {
    if (revealedRef.current) return;
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    SoundFX.scratchTick();
    checkScratchCoverage();
  }

  function handleEmblemTap() {
    SoundFX.unlock();
    const now = performance.now();
    emblemClicksRef.current = [...emblemClicksRef.current.filter((t) => now - t < 1200), now];
    if (emblemClicksRef.current.length >= 3) {
      emblemClicksRef.current = [];
      SoundFX.goldenChime();
      onLaunchFinale(true);
      onShowToast('Easter Egg Unlocked: Hypernova Rainbow Salvo!');
    } else {
      SoundFX.noteByIndex(emblemClicksRef.current.length + 2);
    }
  }

  function handleBackgroundSkyTap(e: React.MouseEvent<HTMLElement>) {
    if (e.target !== e.currentTarget) return;
    SoundFX.unlock();
    const styles = ['heart', 'peony', 'chrysanthemum', 'willow'];
    onLaunchFireworkAt(
      e.clientX,
      Math.min(e.clientY, window.innerHeight * 0.5),
      styles[Math.floor(Math.random() * styles.length)]
    );
  }

  function handleCyclePhoto() {
    if (!hasPhotoStack) return;
    SoundFX.unlock();
    SoundFX.pop(0.28);
    window.clearTimeout(peelTimerRef.current);
    window.clearTimeout(tuckTimerRef.current);

    const prevFront = activePhotoIdx;
    const nextDir: 1 | -1 = sheenCount % 2 === 0 ? 1 : -1;
    setPeelState({ idx: prevFront, phase: 'peel', dir: nextDir });
    setActivePhotoIdx(getNextPhotoIndex(prevFront, photos.length));
    setSheenCount((c) => c + 1);

    peelTimerRef.current = window.setTimeout(() => {
      setPeelState((curr) =>
        curr.idx === prevFront ? { ...curr, phase: 'tuck' } : curr
      );
      tuckTimerRef.current = window.setTimeout(() => {
        setPeelState((curr) =>
          curr.idx === prevFront ? { idx: null, phase: 'idle', dir: curr.dir } : curr
        );
      }, 420);
    }, 210);
  }

  const initialChar = (wish.name || 'A').trim().charAt(0).toUpperCase() || 'A';

  const renderPhotoCardSurface = (photoIdx: number, isFront: boolean) => {
    const src = photos[photoIdx];
    const isBroken = Boolean(brokenPhotos[photoIdx]);
    return (
      <div className="relative flex h-full w-full flex-col rounded-2xl border-2 border-[var(--accent)] bg-[#fffdf9] p-3 pb-3.5 text-[#342231] shadow-[0_24px_48px_-14px_rgba(24,18,30,0.34),0_0_24px_-6px_var(--accent-glow)]">
        {/* Decorative top washi-tape accent */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 rounded-sm border border-[var(--accent-trim)] bg-[var(--accent-highlight)]/90 shadow-xs"
        />

        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-[var(--accent-trim)] bg-[var(--accent-soft)]">
          {!isBroken ? (
            <img
              src={src}
              alt={`${wish.name} keepsake photo ${photoIdx + 1} of ${photos.length}`}
              referrerPolicy="no-referrer"
              decoding="async"
              draggable={false}
              onError={() =>
                setBrokenPhotos((prev) => ({
                  ...prev,
                  [photoIdx]: true,
                }))
              }
              className="h-full w-full object-cover select-none"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-[#7c5e74]">
              <ImageIcon className="h-7 w-7 text-[var(--accent-deep)] opacity-70" />
              <span className="text-xs font-semibold">Photo unavailable</span>
            </div>
          )}

          {isFront && sheenCount > 0 ? (
            <span
              key={`sheen-${sheenCount}-${photoIdx}`}
              aria-hidden="true"
              className="photo-liquid-sheen"
            />
          ) : null}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
          <span className="font-display truncate text-sm font-semibold text-[#342231]">
            {isFront ? `For ${wish.name}` : ''}
          </span>
          {hasPhotoStack && isFront ? (
            <span className="flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-deep)] tabular-nums whitespace-nowrap">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {activePhotoIdx + 1} / {photos.length}
            </span>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <section
      id="stage-card"
      onClick={handleBackgroundSkyTap}
      onMouseMove={(e) => {
        if (!unfolded) return;
        const rx = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * -7;
        const ry = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 9;
        setTilt({ rx, ry });
      }}
      className={`fixed inset-0 z-30 flex flex-col items-center justify-start gap-5 overflow-x-hidden overflow-y-auto px-4 pb-36 pt-8 ${
        unfolded ? 'unfolded' : ''
      }`}
      aria-label="Birthday greeting card"
    >
      <div className="my-auto flex w-full max-w-[920px] flex-col items-center gap-6">
        <div
          className={`flex w-full flex-col items-center justify-center ${
            hasPhotos ? 'gap-7 lg:flex-row lg:items-center lg:gap-10' : ''
          }`}
        >
          <div className={`card-perspective ${hasPhotos ? 'card-perspective-with-photos' : ''}`}>
        <div
          id="card-3d-wrap"
          className={`card-3d-wrap ${unfolded ? 'unfolded' : ''}`}
          style={{
            transform: unfolded ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)` : undefined,
          }}
        >
          {/* Outer Foil Cover Leaf */}
          <div className="card-cover-leaf" aria-hidden="true">
            <div className="card-cover-monogram">{initialChar}</div>
            <div className="card-cover-label">For {wish.name}</div>
          </div>

          {/* Inner Keepsake Paper Card */}
          <article id="greeting-card" className="greeting-card relative overflow-hidden">
            <div className="card-foil-sweep" aria-hidden="true" />
            <KawaiiSticker
              kind="heart-sparkle"
              className="pointer-events-none absolute right-2 top-2 h-7 w-7 rotate-12 opacity-85"
            />
            <KawaiiSticker
              kind="strawberry-star"
              className="pointer-events-none absolute bottom-2 left-2 h-7 w-7 -rotate-12 opacity-85"
            />

            <div className="flex items-center justify-between gap-3">
              <p
                id="card-kicker"
                className="text-[11px] font-bold tracking-[0.14em] text-[var(--accent-deep)] uppercase"
              >
                Celebrating {getOrdinal(wish.age)} Year
              </p>

              {/* Triple-click Easter Egg Monogram Crest */}
              <button
                type="button"
                id="btn-card-crest"
                onClick={handleEmblemTap}
                title="Keepsake Crest"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--accent-highlight)] font-display text-sm font-semibold text-[var(--accent-deep)] transition-transform hover:scale-105 active:scale-95"
              >
                {initialChar}
              </button>
            </div>

            <h2
              id="card-headline"
              className="font-display mt-2 text-balance text-2xl font-semibold leading-snug text-[#342231] sm:text-3xl"
            >
              Happy Birthday, {wish.name}
            </h2>

            <p id="card-message" className="mt-3 text-sm leading-relaxed text-[#52394b] sm:text-[15px]">
              {wish.msg}
            </p>

            {/* Secret Pastel-Foil Scratch-Off Surprise Panel */}
            <div className="mt-5 rounded-xl border border-[var(--accent-trim)] bg-[var(--accent-soft)] p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--accent-deep)]">
                <span>Secret Bonus Gift</span>
                <button
                  type="button"
                  id="btn-reveal-scratch"
                  onClick={() => {
                    revealedRef.current = true;
                    setScratchRevealed(true);
                    SoundFX.goldenChime();
                  }}
                  className="cursor-pointer underline decoration-[var(--accent)] underline-offset-2 hover:brightness-75"
                >
                  {scratchRevealed ? 'Unlocked' : 'Quick Reveal'}
                </button>
              </div>

              <div className="relative h-[74px] w-full overflow-hidden rounded-lg border border-[var(--accent-trim)] bg-[#fffdf9]">
                <div className="flex h-full w-full items-center justify-center px-3 text-center">
                  <p
                    id="secret-gift-text"
                    className="text-xs font-semibold leading-snug text-[#3d2d14] sm:text-sm"
                  >
                    {wish.secret}
                  </p>
                </div>

                {!scratchRevealed ? (
                  <canvas
                    ref={scratchCanvasRef}
                    id="scratch-foil-canvas"
                    onPointerDown={(e) => {
                      SoundFX.unlock();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      scratchingRef.current = true;
                      scratchAtClient(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (!scratchingRef.current) return;
                      scratchAtClient(e.clientX, e.clientY);
                    }}
                    onPointerUp={(e) => {
                      scratchingRef.current = false;
                      e.currentTarget.releasePointerCapture?.(e.pointerId);
                    }}
                    onPointerCancel={() => {
                      scratchingRef.current = false;
                    }}
                    onPointerLeave={() => {
                      scratchingRef.current = false;
                    }}
                    className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
                  />
                ) : null}
              </div>
              {!scratchRevealed && scratchPct > 0 ? (
                <p className="mt-1 text-right text-[10px] text-[#8c6b2f] tabular-nums">
                  {scratchPct}% scratched
                </p>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--accent-trim)] pt-3">
              <div className="flex items-center gap-2">
                <PlushGiftCharacter giftId={wish.gift || 'mochi-bunny'} mood="bliss" size="sm" className="-my-2 -ml-1 scale-90" />
                <p id="card-signature" className="font-display text-sm font-semibold text-[var(--accent-deep)]">
                  With love, {wish.from}
                </p>
              </div>
              <span className="text-[11px] font-medium text-[#7c5e74]">Tap sky for fireworks</span>
            </div>
          </article>
        </div>
      </div>

          {/* Optional Recipient Photo / Clickable Looping Photo Stack */}
          {hasPhotos ? (
            <div
              className={`flex shrink-0 flex-col items-center gap-5 transition-all duration-700 ${
                unfolded ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-8 scale-95 opacity-0'
              }`}
            >
              {hasPhotoStack ? (
                <>
                  <button
                    type="button"
                    id="btn-photo-stack"
                    onClick={handleCyclePhoto}
                    aria-label={`Recipient photo ${activePhotoIdx + 1} of ${photos.length}. Click to view next photo`}
                    className="photo-stack-btn group relative h-[354px] w-[258px] cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-2xl sm:h-[388px] sm:w-[284px]"
                  >
                    {photos.map((_, photoIdx) => {
                      const layer = (photoIdx - activePhotoIdx + photos.length) % photos.length;
                      const isFront = layer === 0;
                      const isPeeling = peelState.idx === photoIdx && peelState.phase === 'peel';
                      const isTucking = peelState.idx === photoIdx && peelState.phase === 'tuck';
                      const baseVars =
                        STACK_LAYER_VARS[Math.min(layer, STACK_LAYER_VARS.length - 1)];

                      const peelShift =
                        typeof window !== 'undefined' && window.innerWidth < 640 ? 46 : 74;
                      const tx = isPeeling ? `${peelState.dir * peelShift}px` : baseVars.tx;
                      const ty = isPeeling ? '-22px' : baseVars.ty;
                      const rot = isPeeling ? `${peelState.dir * 11}deg` : baseVars.rot;
                      const sc = isPeeling ? '1.035' : baseVars.sc;

                      const zIndex = isPeeling ? 42 : isTucking ? 8 : 30 - layer;
                      const opacity = isPeeling
                        ? 0.96
                        : isFront
                          ? 1
                          : layer >= 4
                            ? 0
                            : Math.max(0.78, 1 - layer * 0.075);

                      return (
                        <div
                          key={`photo-card-${photoIdx}`}
                          data-stack-layer={layer}
                          aria-hidden={!isFront}
                          className={`photo-stack-card absolute inset-0 ${
                            isPeeling ? 'is-peeling' : isTucking ? 'is-tucking' : ''
                          } ${isFront ? '' : 'pointer-events-none'}`}
                          style={
                            {
                              zIndex,
                              opacity,
                              '--tx': tx,
                              '--ty': ty,
                              '--rot': rot,
                              '--sc': sc,
                            } as React.CSSProperties
                          }
                        >
                          {renderPhotoCardSurface(photoIdx, isFront)}
                        </div>
                      );
                    })}
                  </button>
                  <p
                    id="photo-stack-hint"
                    className={`text-xs font-semibold tabular-nums ${
                      isLightWorld
                        ? 'text-[#5b3d53] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
                        : 'text-[#dfe5f0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]'
                    }`}
                  >
                    Photo {activePhotoIdx + 1} of {photos.length} · Click stack to loop
                  </p>
                </>
              ) : (
                <figure
                  id="recipient-photo-frame"
                  className="w-[258px] -rotate-1 sm:w-[284px]"
                >
                  {renderPhotoCardSurface(0, true)}
                </figure>
              )}
            </div>
          ) : null}
        </div>

      {/* Card Actions */}
      <div className="relative z-40 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          id="btn-fireworks-finale"
          onClick={() => {
            SoundFX.unlock();
            onLaunchFinale(false);
          }}
          className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-deep)] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_18px_var(--accent-glow)] transition-transform hover:brightness-105 active:scale-95 whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Fireworks Finale
        </button>

        <button
          type="button"
          id="btn-create-own"
          onClick={() => {
            SoundFX.unlock();
            onResetToCreator();
          }}
          className={`flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            isLightWorld
              ? 'border-[var(--accent-trim)] bg-[#fffaf8]/95 text-[#3b2a38] hover:border-[var(--accent)]'
              : 'border-white/15 bg-[#0e1424]/90 text-[#f8f5f0] hover:border-[var(--accent)]'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Create Your Own Wish
        </button>
      </div>
      </div>
    </section>
  );
};
