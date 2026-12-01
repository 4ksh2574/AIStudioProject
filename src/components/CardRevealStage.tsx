import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, RotateCcw } from 'lucide-react';
import { SoundFX } from '../audio/soundEngine';
import { WishPayload, getOrdinal, getThemeCssVariables } from '../core/wishCore';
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

export const CardRevealStage: React.FC<CardRevealStageProps> = ({
  wish,
  isLightWorld,
  onLaunchFinale,
  onLaunchFireworkAt,
  onShowToast,
  onResetToCreator,
}) => {
  const [unfolded, setUnfolded] = useState(false);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [scratchPct, setScratchPct] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const revealedRef = useRef(false);
  const emblemClicksRef = useRef<number[]>([]);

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

  const initialChar = (wish.name || 'A').trim().charAt(0).toUpperCase() || 'A';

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
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 overflow-y-auto px-4 pb-32 pt-8 ${
        unfolded ? 'unfolded' : ''
      }`}
      aria-label="Birthday greeting card"
    >
      <div className="my-auto flex w-full flex-col items-center gap-5">
        <div className="card-perspective">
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
