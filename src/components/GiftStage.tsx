import React, { useEffect, useRef, useState } from 'react';
import { SoundFX } from '../audio/soundEngine';
import { ThemeId, getTheme, stepSpring } from '../core/wishCore';

interface GiftStageProps {
  recipientName: string;
  themeId: ThemeId;
  isLightWorld: boolean;
  onSpawnBurst: (x: number, y: number, colors: string[], count?: number) => void;
  onShockwave: (strength?: number) => void;
  onComplete: () => void;
}

export const GiftStage: React.FC<GiftStageProps> = ({
  recipientName,
  themeId,
  isLightWorld,
  onSpawnBurst,
  onShockwave,
  onComplete,
}) => {
  const [sealCracks, setSealCracks] = useState(0); // 0 = intact, 1 = fractured, 2 = broken open
  const [pullProgress, setPullProgress] = useState(0);
  const [opened, setOpened] = useState(false);
  const [lidLaunched, setLidLaunched] = useState(false);

  const boxRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    target: 0,
    spring: { current: 0, velocity: 0 },
    opened: false,
  });

  const sealBroken = sealCracks >= 2;

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const d = dragRef.current;
      if (!d.opened) {
        stepSpring(d.spring, d.target, 0.16, 0.76);
        setPullProgress(Math.max(0, Math.min(1, d.spring.current)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function completeUnravel() {
    const d = dragRef.current;
    if (d.opened) return;
    d.opened = true;
    d.dragging = false;
    d.target = 1;
    setOpened(true);
    SoundFX.chime();
    onShockwave(1.1);

    window.setTimeout(() => {
      setLidLaunched(true);
      const rect = boxRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height * 0.28 : window.innerHeight * 0.4;
      const theme = getTheme(themeId);
      onSpawnBurst(
        cx,
        cy,
        ['#F2D593', '#FFF5D6', theme.accentHighlight, theme.accent],
        64
      );
      window.setTimeout(() => {
        onComplete();
      }, 720);
    }, 240);
  }

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const d = dragRef.current;
      if (!d.dragging || d.opened) return;
      const rawDx = e.clientX - d.startX;
      const rawDy = e.clientY - d.startY;
      if (Math.hypot(rawDx, rawDy) > 6) d.moved = true;
      const dx = Math.max(0, rawDx);
      const dy = Math.max(0, rawDy);
      const prog = Math.min(1, Math.hypot(dx, dy * 0.75) / 145);
      d.target = prog;
      if (prog > 0.06) SoundFX.ribbonSlide(prog);
      if (prog >= 0.94) completeUnravel();
    }

    function onPointerUp() {
      const d = dragRef.current;
      if (!d.dragging || d.opened) return;
      d.dragging = false;
      if (d.target >= 0.68) {
        completeUnravel();
      } else {
        d.target = 0;
      }
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  function crackWaxSeal() {
    if (sealBroken || opened) return;
    SoundFX.unlock();
    const next = sealCracks + 1;
    setSealCracks(next);
    SoundFX.waxCrack(next);
    onShockwave(next === 2 ? 0.9 : 0.45);
    if (next >= 2) {
      const rect = boxRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height * 0.62 : window.innerHeight * 0.52;
      const theme = getTheme(themeId);
      onSpawnBurst(cx, cy, [theme.accent, theme.accentHighlight, '#FFE082', '#FFFFFF'], 24);
    }
  }

  const p = pullProgress;
  const leftShrink = 1 - p * 0.72;
  const rightShrink = 1 - p * 0.85;
  const pullExtendX = 218 + p * 88;
  const pullExtendY = 64 + p * 26;
  const scaleThin = (1 - p * 0.42).toFixed(3);
  const initialChar = (recipientName || 'Y').trim().charAt(0).toUpperCase() || 'Y';

  return (
    <section
      id="stage-gift"
      className="fixed inset-0 z-30 flex flex-col items-center justify-between px-6 pb-36 pt-12 sm:pb-28"
      aria-label="Crack the wax seal and unwrap the birthday gift box"
    >
      <div className="flex flex-1 items-center justify-center">
        <div className="gift-scene" id="gift-scene">
          <div className="gift-ambient-halo" aria-hidden="true" />
          <div className="gift-floor-shadow" aria-hidden="true" />

          <div
            ref={boxRef}
            className={`gift-box-3d ${opened ? 'opened' : ''}`}
            id="gift-box-3d"
          >
            <div
              className="gift-inner-glow"
              id="gift-inner-glow"
              style={!opened ? { opacity: (p * 0.48).toFixed(2) } : undefined}
              aria-hidden="true"
            />

            <div className="gift-base">
              <div className="gift-face gift-box-cavity" aria-hidden="true">
                <div className="gift-tissue-layer" />
                <div className="gift-tissue-card-peek" />
              </div>
              <div className="gift-face gift-face-back" aria-hidden="true" />
              <div className="gift-face gift-face-left" aria-hidden="true" />
              <div className="gift-face gift-face-right" aria-hidden="true">
                <div
                  className="gift-ribbon-side-v"
                  style={{
                    opacity: opened ? 0 : 0.92,
                    transform: `translateX(-50%) scaleX(${scaleThin})`,
                  }}
                />
                <div
                  className="gift-ribbon-side-h"
                  style={{
                    opacity: opened ? 0 : 0.92,
                    transform: `translateY(-50%) scaleY(${scaleThin})`,
                  }}
                />
              </div>

              <div className="gift-face gift-face-front">
                <div
                  className="gift-ribbon-v"
                  id="gift-ribbon-v"
                  style={{
                    opacity: opened ? 0 : 1,
                    transform: `translateX(-50%) scaleX(${scaleThin})`,
                  }}
                />
                <div
                  className="gift-ribbon-h"
                  id="gift-ribbon-h"
                  style={{
                    opacity: opened ? 0 : 1,
                    transform: `translateY(-50%) scaleY(${scaleThin})`,
                  }}
                />
                <div className="gift-seal-emblem" aria-hidden="true" />

                {/* Tactile Pink Heart Wax Seal Locking the Gift */}
                {!sealBroken ? (
                  <button
                    type="button"
                    id="wax-seal-btn"
                    onClick={crackWaxSeal}
                    aria-label="Crack the pink heart wax seal to unlock ribbon"
                    className={`wax-seal-lock ${sealCracks === 1 ? 'cracked' : ''}`}
                  >
                    <span className="wax-seal-visual block">
                      <svg
                        viewBox="0 0 64 64"
                        className="h-14 w-14"
                        style={{ filter: 'drop-shadow(0 6px 14px var(--accent-glow))' }}
                      >
                        <defs>
                          <radialGradient id="heartWaxGrad" cx="35%" cy="30%" r="72%">
                            <stop offset="0%" style={{ stopColor: 'var(--accent-highlight)' }} />
                            <stop offset="52%" style={{ stopColor: 'var(--accent)' }} />
                            <stop offset="100%" style={{ stopColor: 'var(--accent-deep)' }} />
                          </radialGradient>
                        </defs>
                        <path
                          d="M32 56 C18 46 6 35 6 22 C6 13 13 7 21 7 C26 7 30 10 32 14 C34 10 38 7 43 7 C51 7 58 13 58 22 C58 35 46 46 32 56 Z"
                          fill="url(#heartWaxGrad)"
                          stroke="var(--accent-highlight)"
                          strokeWidth="2"
                        />
                        <text
                          x="32"
                          y="35"
                          textAnchor="middle"
                          fill="#FFFDF9"
                          fontSize="17"
                          fontWeight="700"
                        >
                          {initialChar}
                        </text>
                        {sealCracks >= 1 ? (
                          <path
                            d="M20 14 L31 28 L25 36 L43 47 M45 16 L35 29"
                            stroke="#FFFDF9"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            fill="none"
                          />
                        ) : null}
                      </svg>
                    </span>
                  </button>
                ) : null}
              </div>
            </div>

            <div
              className={`gift-lid ${lidLaunched ? 'launched' : ''}`}
              id="gift-lid"
              style={
                !opened && p > 0.02
                  ? { transform: `translateY(${(-p * 7).toFixed(1)}px) rotateX(${(p * 4.5).toFixed(2)}deg)` }
                  : undefined
              }
            >
              <div className="gift-lid-face gift-lid-back" aria-hidden="true" />
              <div className="gift-lid-face gift-lid-left" aria-hidden="true" />
              <div className="gift-lid-face gift-lid-right" aria-hidden="true">
                <div
                  className="gift-lid-ribbon-side"
                  style={{
                    opacity: opened ? 0 : 1,
                    transform: `translateX(-50%) scaleX(${scaleThin})`,
                  }}
                />
              </div>
              <div className="gift-lid-face gift-lid-top" aria-hidden="true">
                <div
                  className="gift-lid-ribbon-top-z"
                  style={{
                    opacity: opened ? 0 : 1,
                    transform: `translateX(-50%) scaleX(${scaleThin})`,
                  }}
                />
                <div
                  className="gift-lid-ribbon-top-x"
                  style={{
                    opacity: opened ? 0 : 1,
                    transform: `translateY(-50%) scaleY(${scaleThin})`,
                  }}
                />
              </div>
              <div className="gift-lid-face gift-lid-front">
                <div
                  className="gift-lid-ribbon"
                  id="gift-lid-ribbon"
                  style={{
                    opacity: opened ? 0 : 1,
                    transform: `translateX(-50%) scaleX(${scaleThin})`,
                  }}
                />
              </div>

              <div className="gift-bow-stage">
                <svg
                  className={`gift-bow-svg ${opened ? 'fallen' : ''}`}
                  id="gift-bow-svg"
                  viewBox="0 0 200 96"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="bowLoopGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style={{ stopColor: 'var(--accent-highlight)' }} />
                      <stop offset="48%" style={{ stopColor: 'var(--accent)' }} />
                      <stop offset="100%" style={{ stopColor: 'var(--accent-deep)' }} />
                    </linearGradient>
                    <linearGradient id="bowBackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style={{ stopColor: 'var(--accent)' }} />
                      <stop offset="100%" style={{ stopColor: 'var(--accent-deep)' }} />
                    </linearGradient>
                  </defs>
                  <path
                    d={`M100 54 C${100 - 26 * leftShrink} ${54 - 44 * leftShrink} ${100 - 70 * leftShrink} ${54 - 40 * leftShrink} ${100 - 74 * leftShrink} ${42 + 6 * p} C${100 - 76 * leftShrink} ${62 - 4 * p} ${100 - 32 * leftShrink} 62 98 56 Z`}
                    fill="url(#bowBackGrad)"
                    stroke="rgba(255,245,214,0.22)"
                    strokeWidth="1"
                  />
                  <path
                    d={`M100 54 C${100 + 26 * rightShrink} ${54 - 44 * rightShrink} ${100 + 70 * rightShrink} ${54 - 40 * rightShrink} ${100 + 74 * rightShrink} ${42 + 8 * p} C${100 + 76 * rightShrink} ${62 - 4 * p} ${100 + 32 * rightShrink} 62 102 56 Z`}
                    fill="url(#bowBackGrad)"
                    stroke="rgba(255,245,214,0.22)"
                    strokeWidth="1"
                  />
                  <path
                    d="M94 58 Q72 80 48 90 L60 93 L64 85 Q82 74 98 61 Z"
                    fill="url(#bowBackGrad)"
                  />
                  <path
                    d="M106 58 Q126 78 148 86 L136 90 L132 82 Q118 72 102 61 Z"
                    fill="url(#bowBackGrad)"
                  />
                  <path
                    d={`M100 56 C${100 - 30 * leftShrink} ${56 - 34 * leftShrink} ${100 - 78 * leftShrink} ${56 - 28 * leftShrink} ${100 - 76 * leftShrink} ${56 + 4 * p} C${100 - 73 * leftShrink} ${76 - 4 * p} ${100 - 32 * leftShrink} 72 98 59 Z`}
                    fill="url(#bowLoopGrad)"
                    stroke="rgba(255,250,235,0.45)"
                    strokeWidth="1.1"
                  />
                  <path
                    d={`M100 56 C${100 + 30 * rightShrink} ${56 - 34 * rightShrink} ${100 + 78 * rightShrink} ${56 - 28 * rightShrink} ${100 + 76 * rightShrink} ${56 + 8 * p} C${100 + 73 * rightShrink} ${76 - 4 * p} ${100 + 32 * rightShrink} 72 102 59 Z`}
                    fill="url(#bowLoopGrad)"
                    stroke="rgba(255,250,235,0.45)"
                    strokeWidth="1.1"
                  />
                  <path
                    d={`M104 58 Q${166 + p * 44} ${56 + p * 16} ${pullExtendX} ${pullExtendY}`}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M104 58 Q${166 + p * 44} ${56 + p * 16} ${pullExtendX} ${pullExtendY}`}
                    fill="none"
                    stroke="var(--accent-highlight)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="100"
                    cy="57"
                    rx={13 - p * 6}
                    ry={10 - p * 4.5}
                    fill="url(#bowLoopGrad)"
                    stroke="rgba(255,250,235,0.45)"
                    strokeWidth="1.2"
                  />
                </svg>

                {!opened ? (
                  <button
                    ref={handleRef}
                    type="button"
                    id="ribbon-pull-handle"
                    disabled={!sealBroken}
                    aria-label="Drag keepsake tag to untie the gift"
                    onPointerDown={(e) => {
                      if (!sealBroken || opened) return;
                      SoundFX.unlock();
                      e.preventDefault();
                      const d = dragRef.current;
                      d.dragging = true;
                      d.moved = false;
                      d.startX = e.clientX;
                      d.startY = e.clientY;
                    }}
                    onClick={(e) => {
                      const d = dragRef.current;
                      if (!sealBroken || opened || d.dragging) return;
                      if (e.detail === 0 || !d.moved) {
                        SoundFX.unlock();
                        completeUnravel();
                      }
                      d.moved = false;
                    }}
                    className="ribbon-pull-handle"
                    style={{
                      opacity: sealBroken ? 1 : 0.42,
                      cursor: sealBroken ? 'grab' : 'not-allowed',
                      transform: `translate3d(${(p * 86).toFixed(1)}px, ${(p * 24).toFixed(1)}px, 36px)`,
                    }}
                  >
                    <span className="ribbon-tag-chip" aria-hidden="true">
                      <span className="ribbon-tag-initial">{initialChar}</span>
                      <span className="ribbon-tag-arrow">{sealBroken ? 'PULL' : 'LOCK'}</span>
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p
        id="gift-hint"
        className={`text-center text-xs font-semibold ${
          isLightWorld
            ? 'text-[#4f384a] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
            : 'text-[#e2e8f0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]'
        }`}
      >
        {!sealBroken
          ? sealCracks === 0
            ? 'Tap the heart wax seal twice to crack the lock'
            : 'One more tap to pop the heart seal!'
          : 'Now pull the keepsake tag outward (or tap it) to untie your gift'}
      </p>
    </section>
  );
};
