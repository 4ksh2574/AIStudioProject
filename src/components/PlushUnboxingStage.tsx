import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Cookie, HandHeart, HeartHandshake } from 'lucide-react';
import { SoundFX } from '../audio/soundEngine';
import { GiftId, ThemeId, getGift, getTheme, stepSpring } from '../core/wishCore';
import { PlushGiftCharacter, PlushMood } from './PlushGiftCharacter';

interface PlushUnboxingStageProps {
  recipientName: string;
  giftId: GiftId;
  themeId: ThemeId;
  isLightWorld: boolean;
  onSpawnBurst: (x: number, y: number, colors: string[], count?: number) => void;
  onShockwave: (strength?: number) => void;
  onContinueToCard: () => void;
}

export const PlushUnboxingStage: React.FC<PlushUnboxingStageProps> = ({
  recipientName,
  giftId,
  themeId,
  isLightWorld,
  onSpawnBurst,
  onShockwave,
  onContinueToCard,
}) => {
  const gift = getGift(giftId);
  const [mood, setMood] = useState<PlushMood>('bliss');
  const [isBlinking, setIsBlinking] = useState(false);
  const [playCount, setPlayCount] = useState(0);
  const [speechText, setSpeechText] = useState(`Surprise, ${recipientName}! Tap me to play!`);
  const [springState, setSpringState] = useState({ sx: 0.4, sy: 1.35, y: 54, tilt: 0 });

  const toyBtnRef = useRef<HTMLButtonElement | null>(null);
  const moodTimerRef = useRef<number>(0);

  const physicsRef = useRef({
    sx: { current: 0.42, velocity: 0.08 },
    sy: { current: 1.38, velocity: -0.08 },
    y: { current: 64, velocity: -14 },
    tilt: { current: -6, velocity: 0 },
    spin: { current: 0, target: 0 },
  });

  // Initial pop-out burst + spring settle
  useEffect(() => {
    SoundFX.plushTwirl();
    onShockwave(0.9);
    const t = window.setTimeout(() => {
      const rect = toyBtnRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.45;
      const theme = getTheme(themeId);
      onSpawnBurst(
        cx,
        cy,
        [gift.accentHex, theme.accentHighlight, '#FFE082', '#FFFFFF'],
        44
      );
    }, 120);

    const relaxT = window.setTimeout(() => {
      setMood('idle');
    }, 1350);

    return () => {
      clearTimeout(t);
      clearTimeout(relaxT);
      clearTimeout(moodTimerRef.current);
    };
  }, []);

  // 60fps damped spring squash-and-stretch + subtle idle breathing loop
  useEffect(() => {
    let raf = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const tick = (now: number) => {
      const p = physicsRef.current;
      const t = now / 1000;
      const breath = reducedMotion ? 0 : Math.sin(t * 2.45);
      const idleFloat = reducedMotion ? 0 : Math.sin(t * 1.9 + 0.7) * 4.2;
      const idleTilt = reducedMotion ? 0 : Math.sin(t * 1.45 + 1.3) * 2.0;

      stepSpring(p.sx, 1 + breath * 0.025, 0.19, 0.72);
      stepSpring(p.sy, 1 - breath * 0.022, 0.19, 0.72);
      stepSpring(p.y, idleFloat, 0.15, 0.74);
      stepSpring(p.tilt, idleTilt, 0.16, 0.75);
      p.spin.current += (p.spin.target - p.spin.current) * 0.14;

      setSpringState({
        sx: p.sx.current,
        sy: p.sy.current,
        y: p.y.current,
        tilt: p.tilt.current + p.spin.current,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Natural periodic eye-blink when plush is resting in idle mood
  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || mood !== 'idle') {
      setIsBlinking(false);
      return;
    }

    let nextTimer = 0;
    let openTimer = 0;
    let doubleTimer = 0;

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2100;
      nextTimer = window.setTimeout(() => {
        setIsBlinking(true);
        openTimer = window.setTimeout(() => {
          setIsBlinking(false);
          if (Math.random() < 0.28) {
            doubleTimer = window.setTimeout(() => {
              setIsBlinking(true);
              openTimer = window.setTimeout(() => {
                setIsBlinking(false);
                scheduleBlink();
              }, 130);
            }, 140);
          } else {
            scheduleBlink();
          }
        }, 150);
      }, delay);
    };

    scheduleBlink();
    return () => {
      clearTimeout(nextTimer);
      clearTimeout(openTimer);
      clearTimeout(doubleTimer);
    };
  }, [mood]);

  function scheduleIdleReset(ms = 1150) {
    window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setMood('idle');
    }, ms);
  }

  function emitToyBurst(count = 22) {
    const rect = toyBtnRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height * 0.45 : window.innerHeight * 0.44;
    const theme = getTheme(themeId);
    onSpawnBurst(cx, cy, [gift.accentHex, '#FF8FB8', '#FFE082', theme.accentHighlight], count);
  }

  function handleSquishTap() {
    SoundFX.unlock();
    const nextCount = playCount + 1;
    setPlayCount(nextCount);
    SoundFX.plushSqueak(nextCount);

    const p = physicsRef.current;
    p.sx.current = 1.24;
    p.sy.current = 0.78;
    p.y.current = 10;
    p.tilt.current = nextCount % 2 === 0 ? -7 : 7;

    setMood('squished');
    setSpeechText(gift.cheers[0]);
    emitToyBurst(18);
    onShockwave(0.42);
    scheduleIdleReset(900);
  }

  function handlePatHead() {
    SoundFX.unlock();
    const nextCount = playCount + 1;
    setPlayCount(nextCount);
    SoundFX.plushSqueak(nextCount + 2);

    const p = physicsRef.current;
    p.sx.current = 1.12;
    p.sy.current = 0.9;
    p.tilt.current = nextCount % 2 === 0 ? 10 : -10;

    setMood('bliss');
    setSpeechText('Soft head pats! So cozy!');
    emitToyBurst(22);
    onShockwave(0.5);
    scheduleIdleReset(1150);
  }

  function handleFeedTreat() {
    SoundFX.unlock();
    const nextCount = playCount + 1;
    setPlayCount(nextCount);
    SoundFX.plushNibble();

    const p = physicsRef.current;
    p.sx.current = 0.94;
    p.sy.current = 1.12;
    p.y.current = -14;

    setMood('nom');
    setSpeechText(gift.cheers[1]);
    emitToyBurst(26);
    onShockwave(0.55);
    scheduleIdleReset(1350);
  }

  function handleHugTwirl() {
    SoundFX.unlock();
    const nextCount = playCount + 1;
    setPlayCount(nextCount);
    SoundFX.plushTwirl();

    const p = physicsRef.current;
    p.sx.current = 0.88;
    p.sy.current = 1.18;
    p.y.current = -28;
    p.spin.target += 360;

    setMood('twirl');
    setSpeechText(gift.cheers[2]);
    emitToyBurst(38);
    onShockwave(0.95);
    scheduleIdleReset(1300);
  }

  const actionBtnClass = isLightWorld
    ? 'border-[var(--accent-trim)] bg-[#fffaf8]/95 text-[#3b2a38] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]'
    : 'border-white/15 bg-[#0e1424]/92 text-[#f8f5f0] hover:border-[var(--accent)] hover:bg-[#161f36]';

  return (
    <section
      id="stage-plush"
      className="fixed inset-0 z-30 flex flex-col items-center justify-between px-4 pb-36 pt-12 sm:px-6 sm:pb-28 sm:pt-14"
      aria-label="Unboxed plush gift showcase"
    >
      {/* Clean Zero-Pill Header & Dynamic Metadata */}
      <header className="text-center">
        <p
          id="plush-meta-line"
          className={`text-xs font-semibold tracking-[0.08em] tabular-nums ${
            isLightWorld ? 'text-[var(--accent-deep)]' : 'text-[#f2d593]'
          }`}
        >
          {gift.label}
          <span aria-hidden="true" className="mx-2 opacity-60">
            ·
          </span>
          Unboxed Keepsake
          <span aria-hidden="true" className="mx-2 opacity-60">
            ·
          </span>
          {playCount} {playCount === 1 ? 'Happy Play' : 'Happy Plays'}
        </p>
        <h2
          className={`font-display mt-1 text-balance text-2xl font-semibold sm:text-3xl ${
            isLightWorld
              ? 'text-[#342231] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]'
              : 'text-[#f8f5f0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]'
          }`}
        >
          Say hello to your {gift.shortLabel}!
        </h2>
      </header>

      {/* Center Focal Plush Toy with Spring Squish & Speech Reaction */}
      <div className="flex flex-1 flex-col items-center justify-center gap-3">
        <div
          id="plush-speech-bubble"
          className={`rounded-2xl border px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
            isLightWorld
              ? 'border-[var(--accent-trim)] bg-[#fffaf8]/95 text-[var(--accent-deep)] shadow-[0_8px_22px_rgba(140,86,120,0.14)]'
              : 'border-white/15 bg-[#12192b]/92 text-[#f8f5f0] shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
          }`}
        >
          {speechText}
        </div>

        <button
          ref={toyBtnRef}
          type="button"
          id="btn-plush-toy"
          onClick={handleSquishTap}
          aria-label={`Squeeze ${gift.label}`}
          className="cursor-pointer rounded-full p-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{
            transform: `translate3d(0, ${springState.y.toFixed(1)}px, 0) scale(${springState.sx.toFixed(3)}, ${springState.sy.toFixed(3)}) rotate(${springState.tilt.toFixed(1)}deg)`,
            willChange: 'transform',
          }}
        >
          <PlushGiftCharacter giftId={giftId} mood={mood} size="lg" isBlinking={isBlinking} animateIdle />
        </button>
      </div>

      {/* Play Actions + Open Birthday Card CTA */}
      <div className="flex w-full max-w-2xl flex-col items-center gap-2.5">
        <p
          className={`text-center text-xs font-semibold ${
            isLightWorld
              ? 'text-[#5b3d53] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
              : 'text-[#cfd6e3] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]'
          }`}
        >
          Tap your plush toy directly or play below before reading your card
        </p>

        <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            id="btn-plush-pat"
            onClick={handlePatHead}
            className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${actionBtnClass}`}
          >
            <HandHeart className="h-4 w-4 text-[var(--accent)]" />
            Pat Head
          </button>

          <button
            type="button"
            id="btn-plush-treat"
            onClick={handleFeedTreat}
            className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${actionBtnClass}`}
          >
            <Cookie className="h-4 w-4 text-[var(--accent)]" />
            Feed {gift.treatName}
          </button>

          <button
            type="button"
            id="btn-plush-hug"
            onClick={handleHugTwirl}
            className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${actionBtnClass}`}
          >
            <HeartHandshake className="h-4 w-4 text-[var(--accent)]" />
            Hug & Twirl
          </button>

          <button
            type="button"
            id="btn-open-card"
            onClick={() => {
              SoundFX.unlock();
              SoundFX.chime();
              onContinueToCard();
            }}
            className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-deep)] px-5 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_var(--accent-glow)] transition-transform hover:brightness-105 active:scale-95 whitespace-nowrap shrink-0"
          >
            Open Birthday Card
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
