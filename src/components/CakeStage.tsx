import React, { useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { SoundFX } from '../audio/soundEngine';
import { ThemeId, getCandleDarkness, getOrdinal, getTheme } from '../core/wishCore';

interface CakeStageProps {
  recipientName: string;
  age: number;
  themeId: ThemeId;
  isLightWorld: boolean;
  blowEnergyRef: React.MutableRefObject<number>;
  onDarknessChange: (darkness: number) => void;
  onCandleSmoke: (x: number, y: number) => void;
  onCandleEmbers: (x: number, y: number, themeId: ThemeId) => void;
  onLastCandleBlown?: () => void;
  onAllCandlesOut: () => void;
}

const CANDLE_POSITIONS = [
  { x: 112, y: 80, leftPct: 37.3, color: '#FF9EBB' },
  { x: 131, y: 74, leftPct: 43.7, color: '#FFE082' },
  { x: 150, y: 72, leftPct: 50.0, color: '#8CE5C4' },
  { x: 169, y: 74, leftPct: 56.3, color: '#C5A3FF' },
  { x: 188, y: 80, leftPct: 62.7, color: '#FF9EBB' },
];

export const CakeStage: React.FC<CakeStageProps> = ({
  recipientName,
  age,
  themeId,
  isLightWorld,
  blowEnergyRef,
  onDarknessChange,
  onCandleSmoke,
  onCandleEmbers,
  onLastCandleBlown,
  onAllCandlesOut,
}) => {
  const [candlesLit, setCandlesLit] = useState<boolean[]>([true, true, true, true, true]);
  const [allOut, setAllOut] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [micBtnLabel, setMicBtnLabel] = useState('Enable Mic to Blow');
  const [flameBend, setFlameBend] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const litRef = useRef<boolean[]>([true, true, true, true, true]);
  const completedRef = useRef(false);
  const finishTimerRef = useRef<number>(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const blowHoldRef = useRef(0);
  const blowStepTimerRef = useRef(0);

  const remaining = candlesLit.filter(Boolean).length;
  const darkness = getCandleDarkness(remaining, 5);
  const dimFactor = 1 - darkness * 0.72;
  const satFactor = 1 - darkness * 0.45;
  const cakeFilter = `brightness(${dimFactor.toFixed(3)}) saturate(${satFactor.toFixed(3)})`;

  useEffect(() => {
    onDarknessChange(darkness);
  }, [darkness, onDarknessChange]);

  function extinguishCandle(idx: number) {
    if (!litRef.current[idx] || completedRef.current) return;
    const next = [...litRef.current];
    next[idx] = false;
    litRef.current = next;
    setCandlesLit(next);

    SoundFX.pop(-0.2);

    const svgEl = svgRef.current;
    if (svgEl) {
      const rect = svgEl.getBoundingClientRect();
      const pos = CANDLE_POSITIONS[idx];
      const cx = rect.left + (pos.x / 300) * rect.width;
      const cy = rect.top + ((pos.y - 22) / 340) * rect.height;
      onCandleSmoke(cx, cy);
      onCandleEmbers(cx, cy, themeId);
    }

    if (next.every((v) => !v)) {
      completedRef.current = true;
      blowEnergyRef.current = 0;
      setAllOut(true);
      SoundFX.chime();
      onLastCandleBlown?.();
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = window.setTimeout(() => {
        onAllCandlesOut();
      }, 1950);
    }
  }

  async function enableMicrophone() {
    SoundFX.unlock();
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicBtnLabel('Mic unavailable — tap flames');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      const ctx = SoundFX.ensureCtx();
      if (!ctx) return;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      micStreamRef.current = stream;
      analyserRef.current = analyser;
      micDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      setMicEnabled(true);
      setMicBtnLabel('Listening — Blow gently!');
    } catch {
      setMicBtnLabel('Tap flames to blow out');
    }
  }

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let rawEnergy = 0;
      if (analyserRef.current && micDataRef.current) {
        analyserRef.current.getByteFrequencyData(micDataRef.current);
        let lowSum = 0;
        for (let i = 1; i <= 20; i++) lowSum += micDataRef.current[i];
        const avgLow = lowSum / (20 * 255);
        rawEnergy = Math.max(0, (avgLow - 0.14) / 0.45);
      }
      blowEnergyRef.current += (rawEnergy - blowEnergyRef.current) * 0.25;
      setFlameBend(Math.min(28, blowEnergyRef.current * 34));

      if (blowEnergyRef.current > 0.28 && !completedRef.current) {
        blowHoldRef.current += dt;
        if (blowHoldRef.current > 0.4) {
          blowStepTimerRef.current += dt;
          if (blowStepTimerRef.current >= 0.18) {
            blowStepTimerRef.current = 0;
            const nextLit = litRef.current.findIndex(Boolean);
            if (nextLit !== -1) extinguishCandle(nextLit);
          }
        }
      } else {
        blowHoldRef.current = Math.max(0, blowHoldRef.current - dt * 1.5);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(finishTimerRef.current);
      blowEnergyRef.current = 0;
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const theme = getTheme(themeId);
  const ageText = getOrdinal(age);
  const useLightText = !isLightWorld || darkness >= 0.42;

  return (
    <section
      id="stage-cake"
      className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 px-6 pb-32 pt-6"
      aria-label="Birthday cake and candle wish"
    >
      {/* Gradual darkness vignette as candles go out */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-[#05060c] transition-opacity duration-700 ease-out"
        style={{ opacity: darkness * 0.92 }}
        aria-hidden="true"
      />

      <div
        className="text-center transition-opacity duration-[1500ms] ease-out"
        style={{ opacity: allOut ? 0 : Math.max(0.24, 1 - darkness * 0.72) }}
      >
        <p
          className={`text-xs font-semibold tracking-[0.14em] uppercase ${
            useLightText ? 'text-[#f2d593]' : 'text-[#b44b79]'
          }`}
        >
          Make a Sweet Birthday Wish
        </p>
        <h2
          id="cake-heading"
          className={`font-display mt-1 text-balance text-3xl font-semibold md:text-4xl ${
            useLightText
              ? 'text-[#f8f5f0] drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)]'
              : 'text-[#342231] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]'
          }`}
        >
          Happy {ageText} Birthday, {recipientName}
        </h2>
      </div>

      {/* 4-Tier Pastel Kawaii Birthday Cake with Smiling Face */}
      <div
        className="relative flex h-[320px] w-[290px] items-center justify-center transition-opacity duration-[1600ms] ease-out sm:h-[340px] sm:w-[310px]"
        style={{ opacity: allOut ? 0.08 : 1 }}
      >
        <div
          className="pointer-events-none absolute top-4 h-36 w-56 rounded-full blur-2xl transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle, rgba(255, 200, 90, ${(0.45 * (remaining / 5)).toFixed(2)}), transparent 72%)`,
          }}
        />

        <svg
          ref={svgRef}
          viewBox="0 0 300 340"
          className="relative z-10 h-full w-full overflow-visible drop-shadow-[0_18px_30px_rgba(116,74,104,0.32)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cakeTierBg" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFEBF2" />
              <stop offset="50%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#FCE1EC" />
            </linearGradient>
            <linearGradient id="cakeFrosting" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme.accentHighlight} />
              <stop offset="100%" stopColor={theme.accent} />
            </linearGradient>
            <linearGradient id="cakeGoldTrim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F5C7CE" />
              <stop offset="50%" stopColor="#FFF6F9" />
              <stop offset="100%" stopColor="#F5C7CE" />
            </linearGradient>
            <linearGradient id="flameGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#ff8c24" />
              <stop offset="55%" stopColor="#ffd75e" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
          </defs>

          {/* Dulled Cake + Candle Wax Layer */}
          <g style={{ filter: cakeFilter, transition: 'filter 0.45s ease' }}>
            <ellipse cx="150" cy="306" rx="128" ry="16" fill="rgba(72,42,64,0.28)" />
            <rect x="136" y="284" width="28" height="22" rx="6" fill="url(#cakeGoldTrim)" />
            <ellipse cx="150" cy="285" rx="124" ry="15" fill="url(#cakeGoldTrim)" />
            <ellipse cx="150" cy="282" rx="116" ry="12" fill="#f7c8d8" />

            {/* Tier 1 */}
            <rect x="46" y="220" width="208" height="62" rx="16" fill="url(#cakeTierBg)" />
            <path
              d="M46 226 Q46 218 56 218 L244 218 Q254 218 254 226 L254 236 Q242 250 230 236 Q216 254 202 236 Q188 252 174 236 Q158 256 144 236 Q128 252 114 236 Q98 254 84 236 Q68 252 54 236 Z"
              fill="url(#cakeFrosting)"
            />
            {/* Cream Puffs along Tier 1 Bottom Rim */}
            {[60, 86, 112, 138, 162, 188, 214, 240].map((cx) => (
              <circle key={cx} cx={cx} cy="276" r="6" fill="#FFFDF9" />
            ))}

            {/* Tier 2 */}
            <rect x="66" y="168" width="168" height="54" rx="14" fill="url(#cakeTierBg)" />
            <path
              d="M66 174 Q66 166 75 166 L225 166 Q234 166 234 174 L234 184 Q220 198 206 184 Q190 202 176 184 Q160 200 146 184 Q130 202 116 184 Q100 198 86 184 Q74 196 66 184 Z"
              fill="url(#cakeFrosting)"
            />
            {/* Pastel Sprinkles on Tier 1 & Tier 2 */}
            <rect x="82" y="254" width="8" height="3.2" rx="1.5" transform="rotate(-18 82 254)" fill="#FF8FAB" />
            <rect x="118" y="258" width="8" height="3.2" rx="1.5" transform="rotate(22 118 258)" fill="#8CE5C4" />
            <rect x="176" y="256" width="8" height="3.2" rx="1.5" transform="rotate(-14 176 256)" fill="#FFE082" />
            <rect x="212" y="253" width="8" height="3.2" rx="1.5" transform="rotate(18 212 253)" fill="#C5A3FF" />
            <rect x="92" y="202" width="7" height="3" rx="1.5" transform="rotate(15 92 202)" fill="#FF8FAB" />
            <rect x="196" y="203" width="7" height="3" rx="1.5" transform="rotate(-20 196 203)" fill="#8CE5C4" />

            {/* Cute Smiling Face on Tier 2 */}
            <ellipse cx="122" cy="204" rx="6.5" ry="3.8" fill="#FF9EBB" opacity="0.65" />
            <ellipse cx="178" cy="204" rx="6.5" ry="3.8" fill="#FF9EBB" opacity="0.65" />
            <circle cx="132" cy="197" r="4.2" fill="#3B2A38" />
            <circle cx="130.6" cy="195.5" r="1.5" fill="#FFFFFF" />
            <circle cx="168" cy="197" r="4.2" fill="#3B2A38" />
            <circle cx="166.6" cy="195.5" r="1.5" fill="#FFFFFF" />
            <path
              d="M144 202 Q147 206 150 202 Q153 206 156 202"
              fill="none"
              stroke="#3B2A38"
              strokeWidth="2.3"
              strokeLinecap="round"
            />

            {/* Tier 3 */}
            <rect x="86" y="122" width="128" height="48" rx="12" fill="url(#cakeTierBg)" />
            <path
              d="M86 128 Q86 120 95 120 L205 120 Q214 120 214 128 L214 136 Q200 148 186 136 Q170 150 156 136 Q142 150 128 136 Q114 148 100 136 Q92 146 86 136 Z"
              fill="url(#cakeFrosting)"
            />
            {[98, 124, 150, 176, 202].map((cx) => (
              <circle key={cx} cx={cx} cy="165" r="4.5" fill="#FFFDF9" />
            ))}

            {/* Tier 4 */}
            <rect x="104" y="82" width="92" height="42" rx="11" fill="url(#cakeTierBg)" />
            <path
              d="M104 88 Q104 80 112 80 L188 80 Q196 80 196 88 L196 95 Q184 106 172 95 Q158 108 144 95 Q130 106 118 95 Q110 104 104 95 Z"
              fill="url(#cakeFrosting)"
            />
            {/* Tiny Strawberry Garnishes on Tier 4 Corners */}
            <circle cx="110" cy="79" r="5" fill="#FF6B8B" />
            <circle cx="190" cy="79" r="5" fill="#FF6B8B" />

            {/* Striped Pastel Candle Wax Bodies */}
            {CANDLE_POSITIONS.map((pos, i) => (
              <g key={i}>
                <rect
                  x={pos.x - 3.5}
                  y={pos.y - 22}
                  width="7"
                  height="24"
                  rx="3.5"
                  fill="#FFFDF9"
                  stroke={pos.color}
                  strokeWidth="1.2"
                />
                <line x1={pos.x - 3} y1={pos.y - 16} x2={pos.x + 3} y2={pos.y - 13} stroke={pos.color} strokeWidth="2.2" />
                <line x1={pos.x - 3} y1={pos.y - 8} x2={pos.x + 3} y2={pos.y - 5} stroke={pos.color} strokeWidth="2.2" />
                <line
                  x1={pos.x}
                  y1={pos.y - 22}
                  x2={pos.x}
                  y2={pos.y - 27}
                  stroke="#3b2a38"
                  strokeWidth="1.5"
                />
              </g>
            ))}
          </g>

          {/* Undulled Luminous Candle Flames */}
          {CANDLE_POSITIONS.map((pos, i) => {
            const lit = candlesLit[i];
            const squash = Math.max(0.65, 1 - blowEnergyRef.current * 0.32);
            return (
              <g
                key={i}
                style={{
                  transformOrigin: `${pos.x}px ${pos.y - 26}px`,
                  transform: lit && flameBend > 2 ? `skewX(${flameBend.toFixed(1)}deg) scaleY(${squash.toFixed(2)})` : undefined,
                  opacity: lit ? 1 : 0,
                  transition: 'opacity 0.25s ease',
                }}
              >
                <circle cx={pos.x} cy={pos.y - 36} r="14" fill="rgba(255, 210, 100, 0.32)" />
                <path
                  d={`M${pos.x} ${pos.y - 50} C${pos.x + 7} ${pos.y - 38} ${pos.x + 6} ${pos.y - 27} ${pos.x} ${pos.y - 27} C${pos.x - 6} ${pos.y - 27} ${pos.x - 7} ${pos.y - 38} ${pos.x} ${pos.y - 50} Z`}
                  fill="url(#flameGrad)"
                />
              </g>
            );
          })}
        </svg>

        {/* Accessible Tap Buttons Over Candles */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {CANDLE_POSITIONS.map((pos, i) => (
            <button
              key={i}
              type="button"
              disabled={!candlesLit[i]}
              aria-label={`Blow out candle ${i + 1}`}
              onClick={() => {
                SoundFX.unlock();
                extinguishCandle(i);
              }}
              className={`candle-tap-btn absolute h-14 w-6 sm:w-8 -translate-x-1/2 rounded-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#f48fb1] ${
                candlesLit[i] ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
              }`}
              style={{ left: `${pos.leftPct}%`, top: '4%' }}
            />
          ))}
        </div>
      </div>

      {/* Controls & Hint */}
      <div
        className="flex flex-col items-center gap-2.5 text-center transition-opacity duration-[1400ms] ease-out"
        style={{ opacity: allOut ? 0 : Math.max(0.5, 1 - darkness * 0.45) }}
      >
        <button
          type="button"
          id="btn-enable-mic"
          onClick={enableMicrophone}
          className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
            micEnabled
              ? 'border-[#e67ca5] bg-[#ffe7f1] text-[#9b3562]'
              : useLightText
                ? 'border-white/20 bg-[#0e1424]/85 text-[#f8f5f0] hover:border-white/35'
                : 'border-[#ecc6d8] bg-[#fffaf8]/95 text-[#3b2a38] hover:border-[#df9fbe]'
          }`}
        >
          <Mic className="h-3.5 w-3.5" />
          {micBtnLabel}
        </button>

        <p
          id="cake-hint"
          className={`text-xs font-semibold ${
            useLightText
              ? 'text-[#e2e8f0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]'
              : 'text-[#4f384a] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
          }`}
        >
          {remaining === 1
            ? 'One last flame — blow or tap to make your wish!'
            : 'Blow into your mic to make a wish (or tap candles)'}
        </p>
      </div>
    </section>
  );
};
