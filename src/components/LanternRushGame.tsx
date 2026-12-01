import React, { useEffect, useRef, useState } from 'react';
import { SoundFX } from '../audio/soundEngine';
import { ThemeId, getTheme } from '../core/wishCore';

interface LanternRushGameProps {
  recipientName: string;
  themeId: ThemeId;
  isLightWorld: boolean;
  onSpawnBurst: (x: number, y: number, colors: string[], count?: number) => void;
  onShockwave: (strength?: number) => void;
  onComplete: () => void;
}

interface SkyOrb {
  id: number;
  xPct: number;
  yPct: number;
  speed: number;
  wobblePhase: number;
  noteIdx: number;
}

const TARGET_ORBS = 8;

export const LanternRushGame: React.FC<LanternRushGameProps> = ({
  recipientName,
  themeId,
  isLightWorld,
  onSpawnBurst,
  onShockwave,
  onComplete,
}) => {
  const [orbs, setOrbs] = useState<SkyOrb[]>([]);
  const [caught, setCaught] = useState(0);
  const [combo, setCombo] = useState(1);
  const [timeLeft, setTimeLeft] = useState(12);
  const completedRef = useRef(false);
  const nextIdRef = useRef(1);

  function finish() {
    if (completedRef.current) return;
    completedRef.current = true;
    SoundFX.goldenChime();
    onShockwave(1.2);
    window.setTimeout(() => {
      onComplete();
    }, 450);
  }

  useEffect(() => {
    const initial: SkyOrb[] = Array.from({ length: 5 }, (_, i) => ({
      id: nextIdRef.current++,
      xPct: 16 + i * 16 + (Math.random() - 0.5) * 6,
      yPct: 58 + (i % 3) * 14,
      speed: 14 + Math.random() * 10,
      wobblePhase: Math.random() * Math.PI * 2,
      noteIdx: i,
    }));
    setOrbs(initial);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      setOrbs((prev) => {
        const next = prev
          .map((o) => ({
            ...o,
            yPct: o.yPct - o.speed * dt,
            xPct: Math.max(12, Math.min(88, o.xPct + Math.sin(now / 700 + o.wobblePhase) * 3.5 * dt)),
          }))
          .filter((o) => o.yPct > 12);

        while (next.length < 5) {
          next.push({
            id: nextIdRef.current++,
            xPct: 16 + Math.random() * 68,
            yPct: 80 + Math.random() * 8,
            speed: 14 + Math.random() * 11,
            wobblePhase: Math.random() * Math.PI * 2,
            noteIdx: nextIdRef.current,
          });
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          finish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(countdown);
    };
  }, []);

  function catchOrb(orb: SkyOrb, e: React.MouseEvent<HTMLButtonElement>) {
    if (completedRef.current) return;
    SoundFX.unlock();
    SoundFX.noteByIndex(orb.noteIdx);
    onShockwave(0.5);

    const rect = e.currentTarget.getBoundingClientRect();
    const theme = getTheme(themeId);
    onSpawnBurst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      [theme.accentHighlight, theme.accent, '#FFE082', '#9CF0D2'],
      18
    );

    setOrbs((prev) => prev.filter((item) => item.id !== orb.id));
    setCombo((c) => Math.min(4, c + 1));
    setCaught((prev) => {
      const next = prev + 1;
      if (next >= TARGET_ORBS) {
        finish();
      }
      return next;
    });
  }

  const progress = Math.min(100, (caught / TARGET_ORBS) * 100);
  const kickerClass = isLightWorld ? 'text-[#b44b79]' : 'text-[#f2d593]';
  const headingClass = isLightWorld
    ? 'text-[#342231] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]'
    : 'text-[#f8f5f0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]';
  const skipBtnClass = isLightWorld
    ? 'border-[#ecc6d8] bg-[#fffaf8]/95 text-[#6b4f64] hover:border-[#df9fbe] hover:text-[#342231]'
    : 'border-white/15 bg-[#0e1424]/85 text-[#a8b2c5] hover:border-white/30 hover:text-[#f8f5f0]';
  const meterTextClass = isLightWorld
    ? 'text-[#4f384a] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
    : 'text-[#d8e0ee] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]';

  return (
    <section
      id="minigame-lanterns"
      className="fixed inset-0 z-30 flex flex-col justify-between px-5 pb-44 pt-7 sm:px-6 sm:pb-32"
      aria-label="Wishing Lantern Rush Mini-Game"
    >
      <div className="mx-auto flex w-full max-w-2xl items-start justify-between gap-3 sm:items-center sm:gap-4">
        <div>
          <p className={`text-xs font-semibold tracking-[0.12em] uppercase ${kickerClass}`}>
            Party Interlude · Cloud Lantern Rush
          </p>
          <h2 className={`font-display mt-1 text-xl font-semibold sm:text-2xl md:text-3xl ${headingClass}`}>
            Catch happy lanterns to summon {recipientName}’s gift
          </h2>
        </div>

        <button
          type="button"
          id="btn-skip-lanterns"
          onClick={() => {
            SoundFX.click();
            finish();
          }}
          className={`min-h-[40px] shrink-0 cursor-pointer rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${skipBtnClass}`}
        >
          Open Gift Now
        </button>
      </div>

      {/* Interactive Floating Pastel Kawaii Lanterns Layer */}
      <div className="relative flex-1 overflow-hidden">
        {orbs.map((orb) => (
          <button
            key={orb.id}
            type="button"
            onClick={(e) => catchOrb(orb, e)}
            aria-label="Catch musical wishing lantern"
            className="lantern-orb-btn touch-manipulation absolute flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-[#fff8fb] bg-gradient-to-b from-[#fffdf7] via-[var(--accent-highlight)] to-[var(--accent)] shadow-[0_8px_22px_var(--accent-glow)] transition-transform hover:scale-110 active:scale-90 outline-none focus-visible:ring-2 focus-visible:ring-[#f48fb1]"
            style={{
              left: `${orb.xPct.toFixed(1)}%`,
              top: `${orb.yPct.toFixed(1)}%`,
            }}
          >
            <svg viewBox="0 0 40 40" className="h-10 w-10 pointer-events-none" aria-hidden="true">
              <ellipse cx="11" cy="24" rx="3.4" ry="2" fill="#FF84AC" opacity="0.65" />
              <ellipse cx="29" cy="24" rx="3.4" ry="2" fill="#FF84AC" opacity="0.65" />
              <circle cx="14.5" cy="18.5" r="2.2" fill="#3B2A38" />
              <circle cx="25.5" cy="18.5" r="2.2" fill="#3B2A38" />
              <path d="M17 22.5 Q20 26 23 22.5" fill="none" stroke="#3B2A38" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </button>
        ))}
      </div>

      {/* Bottom Meter */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2 text-center">
        <div className={`flex w-full items-center justify-between text-xs font-semibold ${meterTextClass}`}>
          <span className="tabular-nums">
            Lanterns: {caught}/{TARGET_ORBS}
          </span>
          <span className={`tabular-nums ${kickerClass}`}>Streak {combo}x</span>
          <span className="tabular-nums">{timeLeft}s</span>
        </div>
        <div
          className={`h-2.5 w-full overflow-hidden rounded-full ${
            isLightWorld ? 'bg-[#e9c8d8]' : 'bg-white/15'
          }`}
        >
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </section>
  );
};
