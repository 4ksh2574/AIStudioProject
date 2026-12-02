import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { SoundFX } from '../audio/soundEngine';
import {
  IntensityId,
  StageId,
  ThemeId,
  computeBalloonWind,
  createBalloonFieldSpecs,
  createFireworkBurstSpecs,
  getBalloonRenderCount,
  getFireworkPalette,
  getIntensitySpec,
  getTheme,
} from '../core/wishCore';

export interface PartyCanvasHandle {
  spawnBalloons: (age: number, themeId: ThemeId) => void;
  spawnCandleSmoke: (x: number, y: number) => void;
  spawnCandleEmbers: (x: number, y: number, themeId: ThemeId) => void;
  fireCannon: (side: 'left' | 'right' | 'both', themeId: ThemeId, intensity: IntensityId) => void;
  spawnBurst: (x: number, y: number, colors: string[], count?: number) => void;
  launchFirework: (x: number, y: number, style: string, themeId: ThemeId) => void;
  launchFinaleBarage: (themeId: ThemeId, intensity: IntensityId, rainbow?: boolean) => void;
  clearStageEntities: () => void;
}

interface PartyCanvas2DProps {
  stage: StageId;
  themeId: ThemeId;
  intensity: IntensityId;
  blowEnergyRef: React.MutableRefObject<number>;
  onBalloonCountChange: (remaining: number) => void;
  onAllBalloonsPopped: () => void;
  onGoldenStarPopped: () => void;
  onShockwave: (strength?: number) => void;
}

interface BalloonEntity {
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  vx: number;
  vy: number;
  r: number;
  floatSpeed: number;
  bobSpeed: number;
  bobPhase: number;
  bobAmp: number;
  driftSpeed: number;
  driftPhase: number;
  driftAmpX: number;
  windFactor: number;
  springStiffness: number;
  springDamping: number;
  tilt: number;
  windTilt: number;
  colors: [string, string, string];
  stringLen: number;
  faceVariant: 0 | 1 | 2 | 3;
  isGolden: boolean;
}

type ParticleShape = 'heart' | 'star' | 'sparkle' | 'ribbon' | 'confetti';

interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'confetti' | 'sparkle';
  shape: ParticleShape;
}

interface ShockwaveEntity {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

interface SmokeWispEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  phase: number;
  life: number;
  maxLife: number;
}

interface DustMoteEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  depth: number;
  phase: number;
  color: string;
}

interface RocketEntity {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  gravity: number;
  elapsed: number;
  flightTime: number;
  style: string;
  themeId: ThemeId;
  rainbow: boolean;
}

interface SparkEntity {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  twinkle: boolean;
  phase: number;
}

const RAINBOW_PALETTE = ['#FF6B8B', '#FFD166', '#06D6A0', '#4EA8DE', '#C77DFF'];

export const PartyCanvas2D = React.forwardRef<PartyCanvasHandle, PartyCanvas2DProps>(
  (
    {
      stage,
      themeId,
      intensity,
      blowEnergyRef,
      onBalloonCountChange,
      onAllBalloonsPopped,
      onGoldenStarPopped,
      onShockwave,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const propsRef = useRef({
      stage,
      themeId,
      intensity,
      onBalloonCountChange,
      onAllBalloonsPopped,
      onGoldenStarPopped,
      onShockwave,
    });
    propsRef.current = {
      stage,
      themeId,
      intensity,
      onBalloonCountChange,
      onAllBalloonsPopped,
      onGoldenStarPopped,
      onShockwave,
    };

    const simRef = useRef({
      vw: typeof window !== 'undefined' ? window.innerWidth : 1280,
      vh: typeof window !== 'undefined' ? window.innerHeight : 720,
      balloons: [] as BalloonEntity[],
      balloonsRemaining: 0,
      particles: [] as ParticleEntity[],
      shockwaves: [] as ShockwaveEntity[],
      smokeWisps: [] as SmokeWispEntity[],
      dustMotes: [] as DustMoteEntity[],
      rockets: [] as RocketEntity[],
      sparks: [] as SparkEntity[],
      pointer: { x: 0, y: 0, active: false },
    });

    const spriteCacheRef = useRef({
      balloons: new Map<string, HTMLCanvasElement>(),
      dust: new Map<string, HTMLCanvasElement>(),
      smoke: null as HTMLCanvasElement | null,
    });

    function getBalloonSprite(
      colors: [string, string, string],
      isGolden: boolean,
      faceVariant: 0 | 1 | 2 | 3
    ): HTMLCanvasElement {
      const key = `${colors.join('|')}|${isGolden ? 'gold' : 'std'}|f${faceVariant}|v2`;
      const cache = spriteCacheRef.current.balloons;
      const hit = cache.get(key);
      if (hit) return hit;

      const size = 320;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = Math.round(size * 1.24);
      const octx = off.getContext('2d')!;
      const r = 112;
      const cx = size / 2;
      const cy = size * 0.51;
      octx.translate(cx, cy);

      // Tied latex knot lip & gathered neck below the balloon
      const knotColor = isGolden ? '#9E7322' : colors[2];
      const highlightColor = isGolden ? '#FFFDF0' : colors[0];
      const bodyColor = isGolden ? '#F7D27A' : colors[1];

      // Knot bell
      octx.beginPath();
      octx.moveTo(-4, r * 1.07);
      octx.bezierCurveTo(-9, r * 1.15, -10, r * 1.21, 0, r * 1.21);
      octx.bezierCurveTo(10, r * 1.21, 9, r * 1.15, 4, r * 1.07);
      octx.closePath();
      octx.fillStyle = knotColor;
      octx.fill();

      // Tiny knot highlight
      octx.beginPath();
      octx.ellipse(-2.5, r * 1.15, 2.2, 3.2, -0.2, 0, Math.PI * 2);
      octx.fillStyle = 'rgba(255,255,255,0.28)';
      octx.fill();

      // Organic inflated latex pear-ovoid path (broad plump shoulders, natural taper to neck)
      const traceBalloonBody = (scale = 1) => {
        const sr = r * scale;
        octx.beginPath();
        octx.moveTo(0, -sr * 1.14);
        octx.bezierCurveTo(sr * 0.72, -sr * 1.14, sr * 1.08, -sr * 0.62, sr * 1.04, -sr * 0.04);
        octx.bezierCurveTo(sr * 1.0, sr * 0.52, sr * 0.52, sr * 0.98, 7 * scale, sr * 1.08);
        octx.quadraticCurveTo(0, sr * 1.11, -7 * scale, sr * 1.08);
        octx.bezierCurveTo(-sr * 0.52, sr * 0.98, -sr * 1.0, sr * 0.52, -sr * 1.04, -sr * 0.04);
        octx.bezierCurveTo(-sr * 1.08, -sr * 0.62, -sr * 0.72, -sr * 1.14, 0, -sr * 1.14);
        octx.closePath();
      };

      traceBalloonBody(1);

      // Rich multi-stop translucent latex shading with warm bounced rim at bottom
      const grad = octx.createRadialGradient(-r * 0.36, -r * 0.44, r * 0.06, 0, r * 0.06, r * 1.28);
      if (isGolden) {
        grad.addColorStop(0, '#FFFDF5');
        grad.addColorStop(0.24, '#FCE9AA');
        grad.addColorStop(0.58, '#F2C65E');
        grad.addColorStop(0.88, '#C88D2B');
        grad.addColorStop(1, '#DFAA46');
      } else {
        grad.addColorStop(0, highlightColor);
        grad.addColorStop(0.28, highlightColor);
        grad.addColorStop(0.62, bodyColor);
        grad.addColorStop(0.9, knotColor);
        grad.addColorStop(1, bodyColor);
      }
      octx.fillStyle = grad;
      octx.fill();

      // Subtle inner translucent rim glow & bounced skylight
      octx.save();
      traceBalloonBody(1);
      octx.clip();

      const bounceGrad = octx.createRadialGradient(r * 0.32, r * 0.76, r * 0.08, r * 0.25, r * 0.68, r * 0.92);
      bounceGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      bounceGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
      bounceGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      octx.fillStyle = bounceGrad;
      octx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

      // Rolled latex neck ring collar right above the knot
      octx.beginPath();
      octx.ellipse(0, r * 1.075, 9.5, 3.6, 0, 0, Math.PI * 2);
      octx.fillStyle = knotColor;
      octx.fill();
      octx.beginPath();
      octx.ellipse(0, r * 1.068, 7.2, 2.2, 0, 0, Math.PI * 2);
      octx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      octx.fill();

      // Natural curved primary window sheen along upper-left contour
      octx.beginPath();
      octx.moveTo(-r * 0.24, -r * 0.86);
      octx.bezierCurveTo(-r * 0.68, -r * 0.72, -r * 0.84, -r * 0.32, -r * 0.72, -r * 0.08);
      octx.bezierCurveTo(-r * 0.64, -r * 0.03, -r * 0.56, -r * 0.09, -r * 0.57, -r * 0.2);
      octx.bezierCurveTo(-r * 0.65, -r * 0.38, -r * 0.52, -r * 0.64, -r * 0.2, -r * 0.74);
      octx.bezierCurveTo(-r * 0.12, -r * 0.77, -r * 0.14, -r * 0.88, -r * 0.24, -r * 0.86);
      octx.closePath();
      octx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      octx.fill();

      // Secondary crisp specular droplet
      octx.beginPath();
      octx.ellipse(-r * 0.64, r * 0.07, r * 0.055, r * 0.09, 0.24, 0, Math.PI * 2);
      octx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      octx.fill();

      octx.restore();

      // Subtle outer latex contour definition
      traceBalloonBody(1);
      octx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      octx.lineWidth = 1.6;
      octx.stroke();

      // Cute Kawaii Smiling Face scaled proportionally to r=112
      const faceScale = r / 90;
      octx.save();
      octx.scale(faceScale, faceScale);

      const ink = '#3A2336';
      octx.strokeStyle = ink;
      octx.fillStyle = ink;
      octx.lineCap = 'round';
      octx.lineJoin = 'round';

      // Rosy blush cheeks
      octx.save();
      octx.fillStyle = isGolden ? 'rgba(255, 136, 150, 0.48)' : 'rgba(255, 120, 156, 0.42)';
      octx.beginPath();
      octx.ellipse(-28, 6, 11, 6.5, 0, 0, Math.PI * 2);
      octx.ellipse(28, 6, 11, 6.5, 0, 0, Math.PI * 2);
      octx.fill();
      octx.restore();

      if (faceVariant === 0) {
        // Happy ^ ^ crescent eyes + tiny sweet smile
        octx.lineWidth = 3.5;
        octx.beginPath();
        octx.arc(-18, -3, 7, Math.PI * 1.1, Math.PI * 1.9);
        octx.stroke();
        octx.beginPath();
        octx.arc(18, -3, 7, Math.PI * 1.1, Math.PI * 1.9);
        octx.stroke();
        octx.lineWidth = 3.2;
        octx.beginPath();
        octx.arc(0, 6, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        octx.stroke();
      } else if (faceVariant === 1) {
        // Shiny round kawaii eyes + cat-like 'w' smile
        for (const ex of [-18, 18]) {
          octx.beginPath();
          octx.arc(ex, -5, 6.5, 0, Math.PI * 2);
          octx.fill();
          octx.fillStyle = '#FFFFFF';
          octx.beginPath();
          octx.arc(ex - 2, -7.2, 2.3, 0, Math.PI * 2);
          octx.fill();
          octx.fillStyle = ink;
        }
        octx.lineWidth = 3;
        octx.beginPath();
        octx.arc(-5, 6, 5.2, 0.08 * Math.PI, 0.92 * Math.PI);
        octx.arc(5, 6, 5.2, 0.08 * Math.PI, 0.92 * Math.PI);
        octx.stroke();
      } else if (faceVariant === 2) {
        // Playful wink + open happy smile
        octx.beginPath();
        octx.arc(-18, -5, 6.2, 0, Math.PI * 2);
        octx.fill();
        octx.fillStyle = '#FFFFFF';
        octx.beginPath();
        octx.arc(-20, -7, 2.1, 0, Math.PI * 2);
        octx.fill();
        octx.fillStyle = ink;

        octx.lineWidth = 3.4;
        octx.beginPath();
        octx.arc(18, -3, 7, Math.PI * 1.1, Math.PI * 1.9);
        octx.stroke();

        octx.beginPath();
        octx.arc(0, 5, 8.5, 0, Math.PI);
        octx.closePath();
        octx.fillStyle = '#FF7B9C';
        octx.fill();
        octx.lineWidth = 2.6;
        octx.strokeStyle = ink;
        octx.stroke();
      } else {
        // Golden star sparkly eyes + little star crown
        octx.fillStyle = '#FFFFFF';
        octx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? 12 : 4.5;
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad - 44;
          if (i === 0) octx.moveTo(px, py);
          else octx.lineTo(px, py);
        }
        octx.closePath();
        octx.fill();

        octx.fillStyle = ink;
        for (const ex of [-18, 18]) {
          octx.beginPath();
          octx.arc(ex, -4, 6.5, 0, Math.PI * 2);
          octx.fill();
          octx.fillStyle = '#FFFDF5';
          octx.beginPath();
          octx.arc(ex - 2, -6.5, 2.4, 0, Math.PI * 2);
          octx.fill();
          octx.fillStyle = ink;
        }
        octx.lineWidth = 3.2;
        octx.beginPath();
        octx.arc(0, 5, 9, 0.1 * Math.PI, 0.9 * Math.PI);
        octx.stroke();
      }
      octx.restore();

      cache.set(key, off);
      return off;
    }

    const BURST_SHAPES: ParticleShape[] = ['heart', 'star', 'sparkle', 'ribbon', 'confetti'];

    function pushConfettiBurst(x: number, y: number, colors: string[], count = 20) {
      const sim = simRef.current;
      const mul = getIntensitySpec(propsRef.current.intensity).particleMultiplier;
      const finalCount = Math.round(count * mul);
      for (let i = 0; i < finalCount; i++) {
        const angle = (Math.PI * 2 * i) / finalCount + (Math.random() - 0.5) * 0.4;
        const speed = 150 + Math.random() * 290;
        const shape = BURST_SHAPES[i % BURST_SHAPES.length];
        const isSparkle = shape === 'sparkle' || shape === 'star';
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 95,
          w: shape === 'heart' || shape === 'star' ? 9 + Math.random() * 4 : isSparkle ? 5 + Math.random() * 4 : 6 + Math.random() * 5,
          h: shape === 'ribbon' ? 12 + Math.random() * 6 : 8 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          color: colors[i % colors.length],
          life: 0,
          maxLife: 0.9 + Math.random() * 0.55,
          kind: isSparkle ? 'sparkle' : 'confetti',
          shape,
        });
      }
      sim.shockwaves.push({
        x,
        y,
        r: 10,
        maxR: 110,
        life: 0,
        maxLife: 0.36,
        color: colors[0] || '#FFAFCC',
      });
    }

    function spawnFireworkBurstInternal(
      x: number,
      y: number,
      style: string,
      tId: ThemeId,
      rainbow = false
    ) {
      const sim = simRef.current;
      const palette = rainbow ? RAINBOW_PALETTE : getFireworkPalette(tId);
      const count = style === 'willow' ? 48 : style === 'heart' ? 52 : 62;
      const specs = createFireworkBurstSpecs(style, count);
      const primaryColor = palette[Math.floor(Math.random() * palette.length)];
      const secondaryColor = palette[(palette.indexOf(primaryColor) + 2) % palette.length];

      SoundFX.fireworkBurst();
      propsRef.current.onShockwave(0.8);

      sim.shockwaves.push({
        x,
        y,
        r: 10,
        maxR: 130,
        life: 0,
        maxLife: 0.42,
        color: primaryColor,
      });

      for (let i = 0; i < specs.length; i++) {
        const s = specs[i];
        const jA = s.angle + (style === 'heart' ? 0 : (Math.random() - 0.5) * 0.08);
        const jS = s.speed * (0.92 + Math.random() * 0.2);
        const color = rainbow
          ? palette[i % palette.length]
          : style === 'willow'
            ? i % 3 === 0
              ? '#FFF5D6'
              : '#F2D593'
            : i % 4 === 0
              ? '#FFFFFF'
              : i % 2 === 0
                ? primaryColor
                : secondaryColor;

        if (sim.sparks.length > 320) sim.sparks.shift();
        sim.sparks.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(jA) * jS,
          vy: Math.sin(jA) * jS,
          drag: s.drag,
          gravity: s.gravity,
          life: 0,
          maxLife: s.maxLife,
          size: s.size,
          color,
          twinkle: s.twinkle,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    function launchRocket(tx: number, ty: number, style: string, tId: ThemeId, rainbow = false) {
      const sim = simRef.current;
      const sx = Math.max(80, Math.min(sim.vw - 80, tx + (Math.random() - 0.5) * 80));
      const sy = sim.vh + 10;
      const flightTime = 0.52 + Math.random() * 0.26;
      const gravity = 220;
      const vx = (tx - sx) / flightTime;
      const vy = (ty - sy - 0.5 * gravity * flightTime * flightTime) / flightTime;

      SoundFX.fireworkLaunch();
      sim.rockets.push({
        x: sx,
        y: sy,
        prevX: sx,
        prevY: sy,
        vx,
        vy,
        gravity,
        elapsed: 0,
        flightTime,
        style,
        themeId: tId,
        rainbow,
      });
    }

    useImperativeHandle(ref, () => ({
      spawnBalloons(age: number, tId: ThemeId) {
        const sim = simRef.current;
        const theme = getTheme(tId);
        const total = getBalloonRenderCount(age);
        const specs = createBalloonFieldSpecs(total, sim.vw, sim.vh);
        const bottomSafe = sim.vw < 640 ? 196 : 154;

        sim.balloons.length = 0;
        sim.balloonsRemaining = age;

        for (const spec of specs) {
          const spawnOffsetY = 14 + Math.random() * 42;
          const startY = Math.min(sim.vh - bottomSafe - spec.r, spec.y + spawnOffsetY);
          sim.balloons.push({
            x: spec.x + (Math.random() - 0.5) * 14,
            y: startY,
            anchorX: spec.x,
            anchorY: spec.y,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(0.55 + spec.floatSpeed * 0.9),
            r: spec.r,
            floatSpeed: spec.floatSpeed,
            bobSpeed: spec.bobSpeed,
            bobPhase: spec.bobPhase,
            bobAmp: spec.bobAmp,
            driftSpeed: spec.driftSpeed,
            driftPhase: spec.driftPhase,
            driftAmpX: spec.driftAmpX,
            windFactor: spec.windFactor,
            springStiffness: spec.springStiffness,
            springDamping: spec.springDamping,
            tilt: spec.tilt,
            windTilt: 0,
            colors: theme.balloons[spec.colorIndex % theme.balloons.length],
            stringLen: spec.stringLen,
            faceVariant: spec.faceVariant,
            isGolden: spec.isGolden,
          });
        }
        propsRef.current.onBalloonCountChange(age);
      },

      spawnCandleSmoke(x: number, y: number) {
        const sim = simRef.current;
        for (let i = 0; i < 16; i++) {
          sim.smokeWisps.push({
            x: x + (Math.random() - 0.5) * 10,
            y: y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 20,
            vy: -40 - Math.random() * 48,
            r: 5 + Math.random() * 6,
            grow: 10 + Math.random() * 12,
            phase: Math.random() * Math.PI * 2,
            life: 0,
            maxLife: 1.2 + Math.random() * 0.7,
          });
        }
      },

      spawnCandleEmbers(x: number, y: number, tId: ThemeId) {
        const theme = getTheme(tId);
        pushConfettiBurst(x, y, [theme.accentHighlight, '#F2D593', '#FFF5D6'], 10);
      },

      fireCannon(side: 'left' | 'right' | 'both', tId: ThemeId, intId: IntensityId) {
        const sim = simRef.current;
        const theme = getTheme(tId);
        const palette = [theme.accentHighlight, theme.accent, '#F2D593', '#FFF5D6', '#FFFFFF'];
        const count = getIntensitySpec(intId).cannonCount;
        SoundFX.cannonBlast();
        propsRef.current.onShockwave(1.1);

        const sides: ('left' | 'right')[] = side === 'both' ? ['left', 'right'] : [side];
        for (const s of sides) {
          const originX = s === 'left' ? 32 : sim.vw - 32;
          const originY = sim.vh - 36;
          const baseAngle = s === 'left' ? -Math.PI * 0.34 : -Math.PI * 0.66;

          sim.shockwaves.push({
            x: originX,
            y: originY,
            r: 12,
            maxR: 170,
            life: 0,
            maxLife: 0.42,
            color: theme.accentHighlight,
          });

          for (let i = 0; i < count; i++) {
            const angle = baseAngle + (Math.random() - 0.5) * 0.48;
            const speed = 480 + Math.random() * 520;
            const shape = BURST_SHAPES[i % BURST_SHAPES.length];
            const isSparkle = shape === 'sparkle' || shape === 'star';
            sim.particles.push({
              x: originX,
              y: originY,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              w: shape === 'heart' || shape === 'star' ? 9 + Math.random() * 4 : isSparkle ? 5 + Math.random() * 4 : 7 + Math.random() * 5,
              h: shape === 'ribbon' ? 14 + Math.random() * 6 : 9 + Math.random() * 5,
              rot: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 14,
              color: palette[i % palette.length],
              life: 0,
              maxLife: 1.5 + Math.random() * 0.8,
              kind: isSparkle ? 'sparkle' : 'confetti',
              shape,
            });
          }
        }
      },

      spawnBurst(x: number, y: number, colors: string[], count = 24) {
        pushConfettiBurst(x, y, colors, count);
      },

      launchFirework(x: number, y: number, style: string, tId: ThemeId) {
        launchRocket(x, y, style, tId, false);
      },

      launchFinaleBarage(tId: ThemeId, intId: IntensityId, rainbow = false) {
        const sim = simRef.current;
        const styles = ['heart', 'peony', 'chrysanthemum', 'willow', 'ring'];
        const count = intId === 'overdrive' ? 8 : intId === 'festive' ? 6 : 4;
        for (let i = 0; i < count; i++) {
          window.setTimeout(() => {
            const rx = sim.vw * (0.16 + Math.random() * 0.68);
            const ry = sim.vh * (0.14 + Math.random() * 0.36);
            launchRocket(rx, ry, styles[i % styles.length], tId, rainbow);
          }, i * 240);
        }
      },

      clearStageEntities() {
        const sim = simRef.current;
        sim.balloons.length = 0;
        sim.smokeWisps.length = 0;
      },
    }));

    useEffect(() => {
      const sim = simRef.current;
      // Seed subtle atmospheric dust motes
      sim.dustMotes = Array.from({ length: 42 }, () => ({
        x: Math.random() * sim.vw,
        y: Math.random() * sim.vh,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        r: 1.2 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.45,
        depth: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.4 ? '#FFF0D2' : getTheme(propsRef.current.themeId).accentHighlight,
      }));
    }, []);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sim = simRef.current;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);

      function handleResize() {
        if (!canvas) return;
        const prevVw = sim.vw;
        const prevVh = sim.vh;
        const rect = canvas.getBoundingClientRect();
        const nextVw = Math.max(1, rect.width || window.innerWidth);
        const nextVh = Math.max(1, rect.height || window.innerHeight);
        if (sim.balloons.length > 0 && prevVw > 1 && prevVh > 1 && (prevVw !== nextVw || prevVh !== nextVh)) {
          const sx = nextVw / prevVw;
          const sy = nextVh / prevVh;
          const sr = Math.min(sx, sy);
          const bottomSafe = nextVw < 640 ? 196 : 154;
          for (const b of sim.balloons) {
            b.r = Math.max(28, Math.min(126, b.r * (0.5 + 0.5 * sr)));
            b.stringLen = Math.min(118, Math.max(44, b.r * 0.96));
            b.anchorX = Math.max(b.r + 24, Math.min(nextVw - b.r - 24, b.anchorX * sx));
            b.anchorY = Math.max(110 + b.r, Math.min(nextVh - bottomSafe - b.r, b.anchorY * sy));
            b.x = Math.max(b.r + 16, Math.min(nextVw - b.r - 16, b.x * sx));
            b.y = Math.max(100 + b.r, Math.min(nextVh - bottomSafe - b.r, b.y * sy));
          }
        }
        sim.vw = nextVw;
        sim.vh = nextVh;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(sim.vw * dpr);
        canvas.height = Math.floor(sim.vh * dpr);
        ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      handleResize();
      window.addEventListener('resize', handleResize);

      function popBalloonAt(idx: number) {
        const b = sim.balloons[idx];
        sim.balloons.splice(idx, 1);
        sim.balloonsRemaining = Math.max(0, sim.balloonsRemaining - 1);
        propsRef.current.onBalloonCountChange(sim.balloonsRemaining);
        propsRef.current.onShockwave(b.isGolden ? 1.2 : 0.6);

        if (b.isGolden) {
          SoundFX.goldenChime();
          propsRef.current.onGoldenStarPopped();
          pushConfettiBurst(b.x, b.y, ['#FFF7D6', '#F2D593', '#FFFFFF'], 36);
        } else {
          SoundFX.pop((Math.random() - 0.5) * 0.5);
          const theme = getTheme(propsRef.current.themeId);
          pushConfettiBurst(b.x, b.y, [...b.colors, theme.accentHighlight, '#FFFFFF'], 18);
        }

        if (sim.balloons.length === 0) {
          sim.balloonsRemaining = 0;
          propsRef.current.onBalloonCountChange(0);
          propsRef.current.onAllBalloonsPopped();
        }
      }

      function toCanvasCoords(clientX: number, clientY: number) {
        const rect = canvas?.getBoundingClientRect();
        return {
          x: rect ? clientX - rect.left : clientX,
          y: rect ? clientY - rect.top : clientY,
        };
      }

      function onPointerMove(e: PointerEvent) {
        const pt = toCanvasCoords(e.clientX, e.clientY);
        sim.pointer.x = pt.x;
        sim.pointer.y = pt.y;
        sim.pointer.active = true;
      }

      function onPointerDown(e: PointerEvent) {
        SoundFX.unlock();
        const pt = toCanvasCoords(e.clientX, e.clientY);
        sim.pointer.x = pt.x;
        sim.pointer.y = pt.y;
        sim.pointer.active = true;

        if (propsRef.current.stage === 'STAGE_1_BALLOONS') {
          for (let i = sim.balloons.length - 1; i >= 0; i--) {
            const b = sim.balloons[i];
            const dx = pt.x - b.x;
            const dy = (pt.y - b.y) * 0.88;
            if (dx * dx + dy * dy <= b.r * 1.18 * (b.r * 1.18)) {
              popBalloonAt(i);
              break;
            }
          }
        }
      }

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown);

      let rafId = 0;
      let lastTime = performance.now();
      const FIXED_STEP = 1 / 60;
      let acc = 0;

      function stepPhysics(tSec: number) {
        const curStage = propsRef.current.stage;

        if (curStage === 'STAGE_1_BALLOONS') {
          const bottomSafe = sim.vw < 640 ? 196 : 154;
          for (let i = 0; i < sim.balloons.length; i++) {
            const b = sim.balloons[i];
            const wind = computeBalloonWind(tSec * (0.78 + b.floatSpeed * 0.24), b.x, b.y, b.bobPhase);
            const targetY =
              b.anchorY +
              Math.sin(tSec * b.bobSpeed + b.bobPhase) * b.bobAmp +
              Math.cos(tSec * (b.floatSpeed * 0.52) + b.driftPhase) * (b.bobAmp * 0.38) +
              wind.windY * b.windFactor;
            let targetX =
              b.anchorX +
              Math.cos(tSec * b.driftSpeed + b.driftPhase) * b.driftAmpX +
              wind.windX * b.windFactor;

            if (sim.pointer.active) {
              const dx = b.x - sim.pointer.x;
              const dy = b.y - sim.pointer.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 0.1 && dist < 145) {
                targetX += (dx / dist) * ((145 - dist) / 145) * 32;
              }
            }

            targetX = Math.max(b.r + 16, Math.min(sim.vw - b.r - 16, targetX));
            const clampedTargetY = Math.max(116 + b.r * 1.12, Math.min(sim.vh - bottomSafe - b.r, targetY));

            b.vx += (targetX - b.x) * b.springStiffness;
            b.vy += (clampedTargetY - b.y) * b.springStiffness;
            b.vx *= b.springDamping;
            b.vy *= b.springDamping;
            b.x += b.vx;
            b.y += b.vy;
            b.windTilt += (wind.windX * b.windFactor * 0.005 - b.windTilt) * 0.08;
          }
        }

        if (curStage === 'STAGE_2_CAKE' || curStage === 'STAGE_3_PULLCORD') {
          const gust = blowEnergyRef.current * 18;
          for (const m of sim.dustMotes) {
            m.x += (m.vx + Math.sin(tSec * 0.75 + m.phase) * 4.5 * m.depth) * FIXED_STEP;
            m.y += (m.vy - gust * m.depth) * FIXED_STEP;
            if (m.y < -12) m.y = sim.vh + 12;
            if (m.x < -12) m.x = sim.vw + 12;
            if (m.x > sim.vw + 12) m.x = -12;
          }
        }

        // Particles (confetti cannons + bursts)
        const pointerWindX = sim.pointer.active ? (sim.pointer.x / Math.max(1, sim.vw) - 0.5) * 65 : 0;
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.life += FIXED_STEP;
          if (p.life >= p.maxLife) {
            sim.particles.splice(i, 1);
            continue;
          }
          p.vy += (p.kind === 'sparkle' ? 240 : 410) * FIXED_STEP;
          p.vx = p.vx * 0.982 + pointerWindX * FIXED_STEP;
          p.x += p.vx * FIXED_STEP;
          p.y += p.vy * FIXED_STEP;
          p.rot += p.vRot * FIXED_STEP;
        }

        for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
          const s = sim.shockwaves[i];
          s.life += FIXED_STEP;
          if (s.life >= s.maxLife) sim.shockwaves.splice(i, 1);
        }

        for (let i = sim.smokeWisps.length - 1; i >= 0; i--) {
          const w = sim.smokeWisps[i];
          w.life += FIXED_STEP;
          if (w.life >= w.maxLife) {
            sim.smokeWisps.splice(i, 1);
            continue;
          }
          w.x += (w.vx + Math.sin(tSec * 3.5 + w.phase) * 14) * FIXED_STEP;
          w.y += w.vy * FIXED_STEP;
          w.r += w.grow * FIXED_STEP;
        }

        for (let i = sim.rockets.length - 1; i >= 0; i--) {
          const r = sim.rockets[i];
          r.prevX = r.x;
          r.prevY = r.y;
          r.elapsed += FIXED_STEP;
          r.vy += r.gravity * FIXED_STEP;
          r.x += r.vx * FIXED_STEP;
          r.y += r.vy * FIXED_STEP;
          if (r.elapsed >= r.flightTime) {
            spawnFireworkBurstInternal(r.x, r.y, r.style, r.themeId, r.rainbow);
            sim.rockets.splice(i, 1);
          }
        }

        for (let i = sim.sparks.length - 1; i >= 0; i--) {
          const sp = sim.sparks[i];
          sp.life += FIXED_STEP;
          if (sp.life >= sp.maxLife) {
            sim.sparks.splice(i, 1);
            continue;
          }
          sp.prevX = sp.x;
          sp.prevY = sp.y;
          sp.vx *= sp.drag;
          sp.vy = sp.vy * sp.drag + sp.gravity * FIXED_STEP;
          sp.x += sp.vx * FIXED_STEP;
          sp.y += sp.vy * FIXED_STEP;
        }
      }

      function renderFrame(tSec: number) {
        if (!ctx) return;
        ctx.clearRect(0, 0, sim.vw, sim.vh);
        const curStage = propsRef.current.stage;

        // Ambient dust motes in Cake & Pull-Cord stages
        if (curStage === 'STAGE_2_CAKE' || curStage === 'STAGE_3_PULLCORD') {
          ctx.save();
          for (const m of sim.dustMotes) {
            const twinkle = 0.65 + 0.35 * Math.sin(tSec * 1.4 + m.phase);
            ctx.globalAlpha = m.alpha * twinkle;
            ctx.fillStyle = m.color;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Stage 1 Balloons
        if (curStage === 'STAGE_1_BALLOONS') {
          for (const b of sim.balloons) {
            ctx.save();
            ctx.translate(b.x, b.y);
            const wt = b.windTilt || 0;
            ctx.rotate(b.tilt + wt + Math.max(-0.18, Math.min(0.18, b.vx * 0.015)));

            // Organic swaying S-curve ribbon string anchored cleanly at the knot
            const knotY = b.r * 1.19;
            const sway = wt * 175 + b.vx * 2.8;
            const curlWave = Math.sin(tSec * 2.2 + b.bobPhase) * 9;
            ctx.beginPath();
            ctx.moveTo(0, knotY);
            ctx.bezierCurveTo(
              -sway * 0.4 + curlWave * 0.85,
              knotY + b.stringLen * 0.34,
              -sway * 0.85 - curlWave * 0.7,
              knotY + b.stringLen * 0.72,
              -sway + curlWave * 0.35,
              knotY + b.stringLen
            );
            ctx.strokeStyle = b.isGolden ? 'rgba(214, 174, 88, 0.78)' : 'rgba(176, 164, 198, 0.65)';
            ctx.lineWidth = Math.max(1.4, b.r * 0.022);
            ctx.lineCap = 'round';
            ctx.stroke();

            // Tiny soft air-pressure squish & stretch for buoyant latex feel
            const squashX = 1 + Math.sin(tSec * 1.85 + b.bobPhase) * 0.014;
            const squashY = 1 / squashX;
            ctx.scale(squashX, squashY);

            const sprite = getBalloonSprite(b.colors, b.isGolden, b.faceVariant);
            const sc = b.r / 112;
            const dw = sprite.width * sc;
            const dh = sprite.height * sc;
            ctx.drawImage(sprite, -dw / 2, -sprite.width * 0.51 * sc, dw, dh);
            ctx.restore();
          }
        }

        // Candle smoke wisps
        if (sim.smokeWisps.length > 0) {
          ctx.save();
          for (const w of sim.smokeWisps) {
            const alpha = Math.max(0, 1 - w.life / w.maxLife) * 0.38;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#E6ECF5';
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Shockwave rings
        if (sim.shockwaves.length > 0) {
          ctx.save();
          for (const s of sim.shockwaves) {
            const t = s.life / s.maxLife;
            const rad = s.r + (s.maxR - s.r) * (1 - Math.pow(1 - t, 3));
            ctx.globalAlpha = (1 - t) * 0.55;
            ctx.strokeStyle = s.color;
            ctx.lineWidth = 2.4 * (1 - t);
            ctx.beginPath();
            ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Particles (hearts, stars, 4-point sparkles, ribbons, confetti)
        if (sim.particles.length > 0) {
          for (const p of sim.particles) {
            const t = p.life / p.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - t * t);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;

            if (p.shape === 'heart') {
              const s = p.w * 0.55;
              ctx.beginPath();
              ctx.moveTo(0, s * 0.72);
              ctx.bezierCurveTo(s * 1.25, -s * 0.1, s * 0.75, -s * 1.15, 0, -s * 0.4);
              ctx.bezierCurveTo(-s * 0.75, -s * 1.15, -s * 1.25, -s * 0.1, 0, s * 0.72);
              ctx.closePath();
              ctx.fill();
            } else if (p.shape === 'star') {
              const outer = p.w * 0.65;
              const inner = outer * 0.44;
              ctx.beginPath();
              for (let k = 0; k < 10; k++) {
                const rad = k % 2 === 0 ? outer : inner;
                const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
            } else if (p.shape === 'sparkle') {
              const outer = p.w * 0.82;
              const inner = outer * 0.28;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? outer : inner;
                const a = (k / 8) * Math.PI * 2;
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
            } else if (p.shape === 'ribbon') {
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 2.6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-p.w * 0.4, -p.h * 0.45);
              ctx.quadraticCurveTo(p.w * 0.45, 0, -p.w * 0.35, p.h * 0.45);
              ctx.stroke();
            } else {
              const flip = Math.cos(p.rot * 1.4);
              ctx.fillRect(-p.w / 2, (-p.h * flip) / 2, p.w, Math.max(1.5, Math.abs(p.h * flip)));
            }
            ctx.restore();
          }
        }

        // Fireworks rockets & sparks
        if (sim.rockets.length > 0 || sim.sparks.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (const r of sim.rockets) {
            ctx.strokeStyle = '#FFF5D6';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(r.prevX, r.prevY);
            ctx.lineTo(r.x, r.y);
            ctx.stroke();
          }
          for (const sp of sim.sparks) {
            const t = sp.life / sp.maxLife;
            const twinkle = sp.twinkle ? 0.55 + 0.45 * Math.sin(tSec * 22 + sp.phase) : 1;
            ctx.globalAlpha = Math.max(0, (1 - Math.pow(t, 1.4)) * twinkle);
            ctx.strokeStyle = sp.color;
            ctx.lineWidth = sp.size;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sp.prevX, sp.prevY);
            ctx.lineTo(sp.x, sp.y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      function loop(now: number) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        acc += dt;
        const tSec = now / 1000;
        while (acc >= FIXED_STEP) {
          stepPhysics(tSec);
          acc -= FIXED_STEP;
        }
        renderFrame(tSec);
        rafId = requestAnimationFrame(loop);
      }

      rafId = requestAnimationFrame(loop);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
      };
    }, [blowEnergyRef]);

    return (
      <canvas
        ref={canvasRef}
        id="fx-canvas"
        className="pointer-events-none fixed inset-0 z-20 block h-full w-full"
        aria-hidden="true"
      />
    );
  }
);
