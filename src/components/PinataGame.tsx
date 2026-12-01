import React, { useEffect, useRef, useState } from 'react';
import { SoundFX } from '../audio/soundEngine';
import { ThemeId, getTheme } from '../core/wishCore';
import { KawaiiCompanion } from './CuteMascots';

interface PinataGameProps {
  recipientName: string;
  themeId: ThemeId;
  isLightWorld: boolean;
  onSpawnBurst: (x: number, y: number, colors: string[], count?: number) => void;
  onShockwave: (strength?: number) => void;
  onComplete: () => void;
}

const MAX_HITS = 5;

export const PinataGame: React.FC<PinataGameProps> = ({
  recipientName,
  themeId,
  isLightWorld,
  onSpawnBurst,
  onShockwave,
  onComplete,
}) => {
  const [hits, setHits] = useState(0);
  const [broken, setBroken] = useState(false);
  const [swingAngle, setSwingAngle] = useState(0);
  const [squash, setSquash] = useState(1);

  const springRef = useRef({ angle: 0, velocity: 0, squash: 1, squashVel: 0 });
  const starBtnRef = useRef<HTMLButtonElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const s = springRef.current;
      // Damped harmonic pendulum
      s.velocity += (0 - s.angle) * 0.085;
      s.velocity *= 0.91;
      s.angle += s.velocity;

      s.squashVel += (1 - s.squash) * 0.18;
      s.squashVel *= 0.78;
      s.squash += s.squashVel;

      setSwingAngle(s.angle);
      setSquash(s.squash);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  function strikePinata(directionHint = 1) {
    if (completedRef.current) return;
    SoundFX.unlock();

    const nextHits = Math.min(MAX_HITS, hits + 1);
    setHits(nextHits);

    const s = springRef.current;
    s.velocity += directionHint * (18 + Math.random() * 8);
    s.squash = 0.78;

    const rect = starBtnRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const theme = getTheme(themeId);
    const candyColors = [theme.accentHighlight, theme.accent, '#FFE082', '#9CF0D2', '#FF9EBB'];

    if (nextHits >= MAX_HITS) {
      completedRef.current = true;
      setBroken(true);
      SoundFX.goldenChime();
      onShockwave(1.4);
      onSpawnBurst(cx, cy, candyColors, 72);
      window.setTimeout(() => {
        onComplete();
      }, 950);
    } else {
      SoundFX.pinataHit(nextHits);
      onShockwave(0.6);
      onSpawnBurst(cx, cy, candyColors, 22);
    }
  }

  const theme = getTheme(themeId);
  const kickerClass = isLightWorld ? 'text-[#b44b79]' : 'text-[#f2d593]';
  const headingClass = isLightWorld
    ? 'text-[#342231] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]'
    : 'text-[#f8f5f0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]';
  const skipBtnClass = isLightWorld
    ? 'border-[#ecc6d8] bg-[#fffaf8]/95 text-[#6b4f64] hover:border-[#df9fbe] hover:text-[#342231]'
    : 'border-white/15 bg-[#0e1424]/85 text-[#a8b2c5] hover:border-white/30 hover:text-[#f8f5f0]';
  const footerTextClass = isLightWorld
    ? 'text-[#4f384a] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
    : 'text-[#d8e0ee] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]';

  return (
    <section
      id="minigame-pinata"
      className="fixed inset-0 z-30 flex flex-col items-center justify-between px-5 pb-44 pt-7 sm:px-6 sm:pb-32"
      aria-label="Birthday Piñata Smash Mini-Game"
    >
      <div className="flex w-full max-w-2xl items-start justify-between gap-3 sm:items-center">
        <div>
          <p className={`text-xs font-semibold tracking-[0.12em] uppercase ${kickerClass}`}>
            Party Interlude · Star Piñata
          </p>
          <h2 className={`font-display mt-1 text-xl font-semibold sm:text-2xl md:text-3xl ${headingClass}`}>
            Boop the happy star piñata for {recipientName}
          </h2>
        </div>

        <button
          type="button"
          id="btn-skip-pinata"
          onClick={() => {
            if (completedRef.current) return;
            completedRef.current = true;
            SoundFX.click();
            onComplete();
          }}
          className={`min-h-[40px] cursor-pointer rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${skipBtnClass}`}
        >
          Skip to Cake
        </button>
      </div>

      {/* Hanging Pendulum Kawaii Smiling Star Piñata */}
      <div className="relative flex flex-1 items-start justify-center pt-4">
        <div
          className="origin-top transition-opacity duration-300"
          style={{
            transform: `rotate(${swingAngle.toFixed(2)}deg)`,
            opacity: broken ? 0 : 1,
          }}
        >
          {/* Striped Pastel Ribbon Tether */}
          <div
            className="mx-auto h-24 w-[5px] rounded-full"
            style={{
              background:
                'repeating-linear-gradient(135deg, #ffa8c5 0px, #ffa8c5 6px, #fff8fb 6px, #fff8fb 12px)',
            }}
          />

          <button
            ref={starBtnRef}
            type="button"
            id="pinata-target-btn"
            aria-label={`Tap the smiling star piñata (${hits} of ${MAX_HITS} taps)`}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const dir = e.clientX >= rect.left + rect.width / 2 ? -1 : 1;
              strikePinata(dir);
            }}
            className="group relative flex h-56 w-56 touch-manipulation cursor-pointer items-center justify-center rounded-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#f48fb1]"
            style={{
              transform: `scaleX(${(2 - squash).toFixed(3)}) scaleY(${squash.toFixed(3)})`,
            }}
          >
            <svg viewBox="0 0 220 220" className="h-52 w-52 drop-shadow-[0_14px_26px_rgba(120,66,98,0.28)]">
              <defs>
                <linearGradient id="pinataPastel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF7DB" />
                  <stop offset="50%" stopColor="#FFE082" />
                  <stop offset="100%" stopColor={theme.accent} />
                </linearGradient>
              </defs>

              {/* Soft Streamer Tassels Under Star */}
              <path d="M84 156 L78 196 L88 188 L94 198 Z" fill="#FF9EBB" />
              <path d="M110 176 L104 214 L112 206 L118 215 Z" fill="#8CE5C4" />
              <path d="M136 156 L130 198 L140 188 L146 196 Z" fill="#C5A3FF" />

              {/* Chubby Rounded Kawaii Star Body */}
              <path
                d="M110 18 C122 18 134 56 140 66 C150 68 192 68 196 80 C200 92 166 116 162 124 C166 134 176 172 164 180 C152 188 120 162 110 160 C100 162 68 188 56 180 C44 172 54 134 58 124 C54 116 20 92 24 80 C28 68 70 68 80 66 C86 56 98 18 110 18 Z"
                fill="url(#pinataPastel)"
                stroke="#FFFDF9"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />

              {/* Pastel Stripes */}
              <path
                d="M62 88 Q110 78 158 88"
                stroke="#FF9EBB"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
                opacity="0.55"
              />

              {/* Rosy Cheeks */}
              <ellipse cx="78" cy="116" rx="9" ry="5.5" fill="#FF84AC" opacity="0.55" />
              <ellipse cx="142" cy="116" rx="9" ry="5.5" fill="#FF84AC" opacity="0.55" />

              {/* Kawaii Face (wide eyes -> dizzy happy > < on hits) */}
              {hits > 0 ? (
                <>
                  <path d="M82 99 L92 105 L82 111" fill="none" stroke="#3B2A38" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M138 99 L128 105 L138 111" fill="none" stroke="#3B2A38" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M101 117 Q110 129 119 117" fill="#FF7B9C" stroke="#3B2A38" strokeWidth="2.8" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="88" cy="104" r="6" fill="#3B2A38" />
                  <circle cx="86" cy="102" r="2.2" fill="#FFFFFF" />
                  <circle cx="132" cy="104" r="6" fill="#3B2A38" />
                  <circle cx="130" cy="102" r="2.2" fill="#FFFFFF" />
                  <path d="M102 114 Q106 119 110 114 Q114 119 118 114" fill="none" stroke="#3B2A38" strokeWidth="2.8" strokeLinecap="round" />
                </>
              )}

              {/* Hits Remaining Badge */}
              <circle cx="110" cy="144" r="14" fill="#FFFDF9" stroke="#F48FB1" strokeWidth="2.2" />
              <text
                x="110"
                y="149"
                textAnchor="middle"
                fill="#B44B79"
                fontSize="14"
                fontWeight="700"
                className="tabular-nums"
              >
                {MAX_HITS - hits}
              </text>
            </svg>
          </button>
        </div>

        {/* Cheering Pudding Bear */}
        <div className="pointer-events-none absolute bottom-2 left-0 hidden sm:block">
          <KawaiiCompanion
            variant="bear"
            mood={hits > 0 ? 'excited' : 'cheering'}
            message={hits > 0 ? 'Yay! Keep going!' : 'Give it a boop!'}
            size="sm"
            isLightWorld={isLightWorld}
          />
        </div>
      </div>

      {/* Clean Progress Footer */}
      <div className="flex flex-col items-center gap-2 text-center">
        <div
          className={`h-2.5 w-60 overflow-hidden rounded-full ${
            isLightWorld ? 'bg-[#e9c8d8]' : 'bg-white/15'
          }`}
        >
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${(hits / MAX_HITS) * 100}%` }}
          />
        </div>
        <p className={`tabular-nums text-xs font-semibold ${footerTextClass}`}>
          {broken
            ? 'Candy burst! Unlocking the birthday cake...'
            : `Tap the smiling star piñata (${hits}/${MAX_HITS} boops)`}
        </p>
      </div>
    </section>
  );
};
