import React, { useEffect, useRef, useState } from 'react';
import { SoundFX } from '../audio/soundEngine';
import { computePullTension, stepSpring } from '../core/wishCore';

interface PullCordStageProps {
  onLightsOn: () => void;
}

export const PullCordStage: React.FC<PullCordStageProps> = ({ onLightsOn }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dropped, setDropped] = useState(false);
  const [triggered, setTriggered] = useState(false);
  const [spotOpacity, setSpotOpacity] = useState(0);
  const [spotPos, setSpotPos] = useState({ x: '50%', y: '38%' });
  const [floodActive, setFloodActive] = useState(false);

  const cordRef = useRef({
    spring: { current: -160, velocity: 0 },
    sway: { current: 0, velocity: 0 },
    restY: typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.38) : 280,
    targetY: -160,
    dragging: false,
    grabStartY: 0,
    dropped: false,
    triggered: false,
    snapOut: false,
  });

  useEffect(() => {
    const c = cordRef.current;
    const dropTimer = window.setTimeout(() => {
      c.dropped = true;
      c.restY = Math.round(window.innerHeight * 0.38);
      c.targetY = c.restY;
      setDropped(true);
    }, 850);
    return () => clearTimeout(dropTimer);
  }, []);

  function fireLightsOn() {
    const c = cordRef.current;
    if (c.triggered) return;
    c.triggered = true;
    c.dragging = false;
    c.snapOut = true;
    c.targetY = -200;
    setTriggered(true);
    SoundFX.click();
    setFloodActive(true);
    window.setTimeout(() => {
      SoundFX.chime();
      onLightsOn();
    }, 680);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      vw = Math.max(1, rect.width || window.innerWidth);
      vh = Math.max(1, rect.height || window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cordRef.current.restY = Math.round(vh * 0.36);
      if (cordRef.current.dropped && !cordRef.current.dragging && !cordRef.current.snapOut) {
        cordRef.current.targetY = cordRef.current.restY;
      }
    }
    resize();
    window.addEventListener('resize', resize);

    function onPointerDown(e: PointerEvent) {
      const c = cordRef.current;
      if (!c.dropped || c.triggered || !canvas) return;
      SoundFX.unlock();
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const cordX = vw / 2 + c.sway.current;
      const tasselY = c.spring.current;
      const nearTassel = Math.hypot(px - cordX, py - (tasselY + 22)) < 88;
      const nearCord = Math.abs(px - cordX) < 50 && py <= tasselY + 64;
      if (nearTassel || nearCord) {
        c.dragging = true;
        c.grabStartY = py;
      }
    }

    function onPointerMove(e: PointerEvent) {
      const c = cordRef.current;
      if (!c.dragging || c.triggered || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const rawDelta = py - c.grabStartY;
      c.targetY = c.restY + computePullTension(rawDelta);
      const swayTarget = Math.max(-35, Math.min(35, (px - vw / 2) * 0.18));
      stepSpring(c.sway, swayTarget, 0.14, 0.85);

      const pullDist = Math.max(0, c.spring.current - c.restY);
      const norm = Math.min(1, pullDist / 160);
      setSpotOpacity(norm * 0.65);
      setSpotPos({
        x: `${(((vw * 0.5 + c.sway.current) / Math.max(1, vw)) * 100).toFixed(1)}%`,
        y: `${((Math.max(0, c.spring.current) / Math.max(1, vh)) * 100).toFixed(1)}%`,
      });
    }

    function onPointerUp() {
      const c = cordRef.current;
      if (!c.dragging || c.triggered) return;
      c.dragging = false;
      const pullDist = c.spring.current - c.restY;
      if (pullDist >= 140) {
        fireLightsOn();
      } else {
        c.targetY = c.restY;
        setSpotOpacity(0);
      }
    }

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let raf = 0;
    const render = (now: number) => {
      const tSec = now / 1000;
      const c = cordRef.current;
      const stiff = c.snapOut ? 0.24 : c.dragging ? 0.22 : 0.085;
      const damp = c.snapOut ? 0.72 : c.dragging ? 0.76 : 0.83;
      stepSpring(c.spring, c.targetY, stiff, damp);
      if (!c.dragging) stepSpring(c.sway, 0, 0.07, 0.88);

      ctx.clearRect(0, 0, vw, vh);
      if (c.dropped || c.spring.current > -140) {
        const anchorX = vw / 2;
        const endX = anchorX + c.sway.current;
        const endY = c.spring.current;
        const ctrlX = anchorX + c.sway.current * 0.45;
        const ctrlY = endY * 0.55;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(anchorX, -10);
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        ctx.strokeStyle = '#ff9ebb';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -tSec * 6;
        ctx.strokeStyle = '#fff5f9';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing Pastel Star Charm Handle
        ctx.translate(endX, endY);
        ctx.rotate(-c.sway.current * 0.008);
        ctx.shadowColor = 'rgba(255, 175, 204, 0.75)';
        ctx.shadowBlur = 14;
        const grad = ctx.createRadialGradient(-3, 14, 2, 0, 18, 22);
        grad.addColorStop(0, '#FFFDF5');
        grad.addColorStop(0.55, '#FFE082');
        grad.addColorStop(1, '#F48FB1');
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const rad = k % 2 === 0 ? 19 : 9.5;
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = 18 + Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 1, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFE082';
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  return (
    <section
      id="stage-pullcord"
      className="fixed inset-0 z-30 flex flex-col items-center justify-end px-6 pb-36"
      aria-label="Pull cord light switch"
    >
      <div className="pointer-events-none fixed inset-0 -z-20 bg-[#05060c]/95" aria-hidden="true" />
      <div
        className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-150"
        style={{
          opacity: spotOpacity,
          background: `radial-gradient(circle at ${spotPos.x} ${spotPos.y}, rgba(255, 240, 205, 0.85) 0%, rgba(255, 225, 165, 0.25) 28%, transparent 65%)`,
        }}
        aria-hidden="true"
      />
      <div
        className={`pointer-events-none fixed inset-0 z-50 transition-opacity duration-700 ${
          floodActive ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #fff8fb 0%, #ffddec 48%, rgba(247,235,246,0) 92%)',
        }}
        aria-hidden="true"
      />

      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-20 block h-full w-full"
        aria-hidden="true"
      />

      {dropped && !triggered ? (
        <div className="relative z-40 flex flex-col items-center gap-3 text-center">
          <p id="cord-whisper" className="text-xs font-medium tracking-[0.04em] text-[#ffddec]">
            Pull the glowing star ribbon downward to turn on the lights
          </p>
          <button
            type="button"
            id="btn-cord-pull"
            onClick={() => {
              SoundFX.unlock();
              fireLightsOn();
            }}
            className="min-h-[40px] cursor-pointer rounded-xl border border-[#ffa8c5]/60 bg-[#25172a]/90 px-4 py-2 text-xs font-semibold text-[#ffe4ee] transition-colors hover:border-[#ffa8c5]"
          >
            Pull Star Ribbon
          </button>
        </div>
      ) : null}
    </section>
  );
};
