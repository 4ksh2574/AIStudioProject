import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SoundFX } from './audio/soundEngine';
import { CakeStage } from './components/CakeStage';
import { CardRevealStage } from './components/CardRevealStage';
import { CreatorStudio } from './components/CreatorStudio';
import { KawaiiCompanion } from './components/CuteMascots';
import { GiftStage } from './components/GiftStage';
import { LanternRushGame } from './components/LanternRushGame';
import { PartyCanvas2D, PartyCanvasHandle } from './components/PartyCanvas2D';
import { PartyDock } from './components/PartyDock';
import { PinataGame } from './components/PinataGame';
import { PlushUnboxingStage } from './components/PlushUnboxingStage';
import { PullCordStage } from './components/PullCordStage';
import {
  DEFAULT_SECRET_GIFT,
  StageId,
  WishPayload,
  applyThemeCssVariables,
  extractWishFromUrl,
  extractWishIdFromUrl,
  getNextStage,
  getWorld,
} from './core/wishCore';
import { loadWishFromFirestore } from './services/wishStorage';
import { WorldController, mountCelebrationWorld3D } from './webgl/CelebrationWorld3D';

const DEFAULT_WISH: WishPayload = {
  name: 'Aria',
  age: 24,
  theme: 'cotton-candy',
  msg: 'Wishing you the sweetest birthday filled with sunshine, warm hugs, cotton-candy skies, and sparkly wishes!',
  from: 'Elena',
  world: 'cloudland',
  sound: 'music-box',
  intensity: 'festive',
  gift: 'mochi-bunny',
  secret: DEFAULT_SECRET_GIFT,
  games: true,
};

const KONAMI_SEQ = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

export default function App() {
  const initialUrlWish =
    typeof window !== 'undefined'
      ? extractWishFromUrl(window.location.search, window.location.hash)
      : null;
  const initialUrlWishId =
    typeof window !== 'undefined' && !initialUrlWish
      ? extractWishIdFromUrl(window.location.search, window.location.hash)
      : null;

  const [wish, setWish] = useState<WishPayload>(initialUrlWish ?? DEFAULT_WISH);
  const [stage, setStage] = useState<StageId>(
    initialUrlWish ? 'STAGE_1_BALLOONS' : 'STAGE_0_CREATOR'
  );
  const [loadingWishId, setLoadingWishId] = useState<string | null>(initialUrlWishId);
  const [wishLoadStatus, setWishLoadStatus] = useState<'idle' | 'loading' | 'error'>(
    initialUrlWishId ? 'loading' : 'idle'
  );
  const [wishLoadError, setWishLoadError] = useState('');
  const [wishRetryNonce, setWishRetryNonce] = useState(0);
  const [balloonsLeft, setBalloonsLeft] = useState<number>(
    (initialUrlWish ?? DEFAULT_WISH).age
  );
  const [balloonPreludeVisible, setBalloonPreludeVisible] = useState<boolean>(
    Boolean(initialUrlWish)
  );
  const [discoActive, setDiscoActive] = useState(false);
  const [candleBlackout, setCandleBlackout] = useState<'none' | 'darkening' | 'handoff'>('none');
  const [toastMsg, setToastMsg] = useState('');

  const worldContainerRef = useRef<HTMLDivElement | null>(null);
  const worldCtrlRef = useRef<WorldController | null>(null);
  const canvasRef = useRef<PartyCanvasHandle | null>(null);
  const blowEnergyRef = useRef<number>(0);
  const toastTimerRef = useRef<number>(0);
  const blackoutTimerRef = useRef<number>(0);
  const konamiProgressRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
    }, 2600);
  }, []);

  const handleShockwave = useCallback((strength = 1) => {
    worldCtrlRef.current?.pulseShockwave(strength);
  }, []);

  const toggleDiscoBall = useCallback(
    (force?: boolean) => {
      if (!worldCtrlRef.current) return;
      const active = worldCtrlRef.current.toggleDiscoBall(force);
      setDiscoActive(active);
      if (active) {
        SoundFX.goldenChime();
        showToast('Disco Mirror-Ball Activated!');
      } else {
        showToast('Disco Mirror-Ball Stowed');
      }
    },
    [showToast]
  );

  // Mount persistent Three.js 3D Celebration World
  useEffect(() => {
    const el = worldContainerRef.current;
    if (!el) return;

    const ctrl = mountCelebrationWorld3D(
      el,
      {
        theme: wish.theme,
        world: wish.world,
        stage,
        intensity: wish.intensity,
      },
      (label) => {
        showToast(`${label} chimed!`);
      }
    );
    worldCtrlRef.current = ctrl;

    return () => {
      ctrl.dispose();
      worldCtrlRef.current = null;
    };
  }, []);

  // Sync theme CSS custom properties & 3D world palette
  useEffect(() => {
    applyThemeCssVariables(wish.theme);
    worldCtrlRef.current?.setTheme(wish.theme);
  }, [wish.theme]);

  // Sync 3D world preset, light/dark polarity, & FX intensity
  const isLightWorld = getWorld(wish.world).isLight;

  useEffect(() => {
    worldCtrlRef.current?.setWorld(wish.world);
    document.documentElement.dataset.lightWorld = String(isLightWorld);
    document.body.dataset.lightWorld = String(isLightWorld);
  }, [wish.world, isLightWorld]);

  useEffect(() => {
    worldCtrlRef.current?.setIntensity(wish.intensity);
  }, [wish.intensity]);

  // Sync stage state with DOM attributes, 3D camera, and audio mix
  useEffect(() => {
    document.body.dataset.stage = stage;
    const interactive = stage !== 'STAGE_0_CREATOR';
    document.body.dataset.interactive = String(interactive);
    document.documentElement.classList.toggle('is-interactive', interactive);

    worldCtrlRef.current?.setStage(stage);
    if (stage !== 'STAGE_2_CAKE') {
      worldCtrlRef.current?.setDarknessFactor(0);
    }
    if (stage !== 'STAGE_2_CAKE' && stage !== 'STAGE_3_PULLCORD') {
      window.clearTimeout(blackoutTimerRef.current);
      setCandleBlackout('none');
    }

    SoundFX.setStageLevel(stage);
  }, [stage]);

  useEffect(() => {
    return () => window.clearTimeout(blackoutTimerRef.current);
  }, []);

  // Spawn balloons when entering Stage 1
  useEffect(() => {
    if (stage !== 'STAGE_1_BALLOONS') return;
    setBalloonsLeft(wish.age);
    setBalloonPreludeVisible(true);
    canvasRef.current?.spawnBalloons(wish.age, wish.theme);
    const t = window.setTimeout(() => {
      setBalloonPreludeVisible(false);
    }, 1050);
    return () => clearTimeout(t);
  }, [stage, wish.age, wish.theme]);

  // Unlock & start recipient soundtrack on first gesture if entered directly via shared URL
  useEffect(() => {
    if (stage === 'STAGE_0_CREATOR') return;
    const unlockAndPlay = () => {
      SoundFX.setSoundPreset(wish.sound);
      SoundFX.unlock();
      SoundFX.setStageLevel(stage);
    };
    window.addEventListener('pointerdown', unlockAndPlay, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAndPlay);
  }, [stage, wish.sound]);

  // Load wish from Firestore when opened via ?id= link
  useEffect(() => {
    if (!loadingWishId) return;
    let cancelled = false;
    setWishLoadStatus('loading');
    setWishLoadError('');

    loadWishFromFirestore(loadingWishId)
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setWishLoadStatus('error');
          setWishLoadError('We couldn’t find this birthday wish link. It may be invalid or expired.');
          return;
        }
        setWish(loaded);
        setBalloonsLeft(loaded.age);
        setBalloonPreludeVisible(true);
        setWishLoadStatus('idle');
        setStage('STAGE_1_BALLOONS');
      })
      .catch(() => {
        if (cancelled) return;
        setWishLoadStatus('error');
        setWishLoadError(
          'We couldn’t open this birthday wish right now. Please check your connection and try again.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [loadingWishId, wishRetryNonce]);

  // Support navigating directly via ?id=, ?w=, or #w= links in an already-open tab
  useEffect(() => {
    const syncFromUrl = () => {
      const hashWish = extractWishFromUrl(window.location.search, window.location.hash);
      if (hashWish) {
        setLoadingWishId(null);
        setWishLoadStatus('idle');
        setWishLoadError('');
        setWish(hashWish);
        setBalloonsLeft(hashWish.age);
        setBalloonPreludeVisible(true);
        setStage('STAGE_1_BALLOONS');
        return;
      }
      const nextId = extractWishIdFromUrl(window.location.search, window.location.hash);
      if (nextId) {
        setLoadingWishId(nextId);
        setWishRetryNonce((n) => n + 1);
      }
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  // Global pointer parallax tilt + raycast 3D crystals on open sky clicks
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      worldCtrlRef.current?.setPointerTilt(nx, ny);
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // Only raycast 3D chime objects when clicking open canvas / background stage space
      const isInteractiveControl = Boolean(
        target.closest('button, input, textarea, select, a, form, article, #card-3d-wrap, #gift-box-3d')
      );
      if (!isInteractiveControl && stage !== 'STAGE_0_CREATOR' && stage !== 'STAGE_3_PULLCORD') {
        worldCtrlRef.current?.raycastClick(e.clientX, e.clientY);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [stage]);

  // Global Easter Egg shortcuts: 'D' key or Konami code toggles Disco Mirror-Ball
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'd') {
        SoundFX.unlock();
        toggleDiscoBall();
        return;
      }

      const expected = KONAMI_SEQ[konamiProgressRef.current];
      if (k === expected.toLowerCase() || e.key === expected) {
        konamiProgressRef.current += 1;
        if (konamiProgressRef.current >= KONAMI_SEQ.length) {
          konamiProgressRef.current = 0;
          SoundFX.unlock();
          toggleDiscoBall(true);
        }
      } else {
        konamiProgressRef.current = e.key === 'ArrowUp' ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleDiscoBall]);

  function handleLaunchFromStudio(builtWish: WishPayload) {
    window.clearTimeout(toastTimerRef.current);
    setToastMsg('');
    setWish(builtWish);
    SoundFX.setSoundPreset(builtWish.sound);
    SoundFX.unlock();
    SoundFX.setStageLevel('STAGE_1_BALLOONS');
    setStage('STAGE_1_BALLOONS');
  }

  function handleResetToCreator() {
    window.clearTimeout(toastTimerRef.current);
    window.clearTimeout(blackoutTimerRef.current);
    setCandleBlackout('none');
    setToastMsg('');
    setLoadingWishId(null);
    setWishLoadStatus('idle');
    setWishLoadError('');
    canvasRef.current?.clearStageEntities();
    worldCtrlRef.current?.setDarknessFactor(0);
    if (discoActive) {
      worldCtrlRef.current?.toggleDiscoBall(false);
      setDiscoActive(false);
    }
    if (window.location.search || window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setStage('STAGE_0_CREATOR');
  }

  return (
    <div
      className={`relative w-full ${
        isLightWorld ? 'bg-[#f7ebf6] text-[#342231]' : 'bg-[#070a14] text-[#f8f5f0]'
      } ${
        stage === 'STAGE_0_CREATOR'
          ? 'min-h-dvh overflow-x-hidden overflow-y-auto'
          : 'h-dvh overflow-hidden'
      }`}
    >
      {/* Persistent Three.js 3D Floating World */}
      <div ref={worldContainerRef} className="fixed inset-0 z-0" aria-hidden="true" />

      {/* 60fps 2D Canvas Overlay (Balloons, Confetti Cannons, Fireworks, Dust, Smoke) */}
      <PartyCanvas2D
        ref={canvasRef}
        stage={stage}
        themeId={wish.theme}
        intensity={wish.intensity}
        blowEnergyRef={blowEnergyRef}
        onBalloonCountChange={(rem) => setBalloonsLeft(rem)}
        onGoldenStarPopped={() => showToast('Golden Star Bonus! Surprise burst unlocked!')}
        onAllBalloonsPopped={() => {
          window.setTimeout(() => {
            setStage(getNextStage('STAGE_1_BALLOONS', wish.games));
          }, 520);
        }}
        onShockwave={handleShockwave}
      />

      {/* Global Toast Banner */}
      <div
        id="toast-banner"
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed top-3 left-1/2 z-50 -translate-x-1/2 rounded-xl border-2 px-4 py-1.5 text-xs font-semibold shadow-2xl transition-all duration-200 whitespace-nowrap ${
          isLightWorld
            ? 'border-[var(--accent-trim)] bg-[#fffaf8]/95 text-[#342231]'
            : 'border-[var(--accent)] bg-[#0e1424]/95 text-[#f8f5f0]'
        } ${toastMsg ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}
      >
        {toastMsg}
      </div>

      {/* Shared Wish Loading / Error Overlay */}
      {wishLoadStatus === 'loading' ? (
        <section
          id="stage-loading-wish"
          className="relative z-30 flex min-h-dvh w-full items-center justify-center px-6"
          aria-label="Loading birthday wish"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-[var(--accent-trim)] bg-[#fffaf8]/95 p-7 text-center text-[#342231] shadow-[0_20px_48px_rgba(116,74,104,0.2)]">
            <KawaiiCompanion
              variant="bunny"
              mood="cheering"
              message="Unwrapping your birthday surprise..."
              size="sm"
              isLightWorld
              className="mx-auto mb-4"
            />
            <h1 className="font-display text-xl font-semibold">Opening your birthday wish</h1>
            <p className="mt-2 text-sm text-[#6b5064]">
              Gathering your balloons, music, and photos...
            </p>
          </div>
        </section>
      ) : null}

      {wishLoadStatus === 'error' ? (
        <section
          id="stage-load-error"
          className="relative z-30 flex min-h-dvh w-full items-center justify-center px-6"
          aria-label="Could not open birthday wish"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-[var(--accent-trim)] bg-[#fffaf8]/95 p-7 text-center text-[#342231] shadow-[0_20px_48px_rgba(116,74,104,0.2)]">
            <h1 className="font-display text-xl font-semibold">Birthday link unavailable</h1>
            <p className="mt-2 text-sm text-[#6b5064]">{wishLoadError}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {loadingWishId ? (
                <button
                  type="button"
                  id="btn-retry-load-wish"
                  onClick={() => setWishRetryNonce((n) => n + 1)}
                  className="cursor-pointer rounded-xl bg-[var(--accent-deep)] px-4 py-2 text-xs font-semibold text-white"
                >
                  Try Again
                </button>
              ) : null}
              <button
                type="button"
                id="btn-error-go-creator"
                onClick={handleResetToCreator}
                className="cursor-pointer rounded-xl border border-[var(--accent-trim)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[#342231]"
              >
                Create Your Own Wish
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* STAGE 0: Expanded Creator Studio */}
      {stage === 'STAGE_0_CREATOR' && wishLoadStatus === 'idle' ? (
        <CreatorStudio
          wish={wish}
          onWishChange={setWish}
          onLaunch={handleLaunchFromStudio}
          onShowToast={showToast}
        />
      ) : null}

      {/* STAGE 1: Wind-Swaying Balloon Field HUD */}
      {stage === 'STAGE_1_BALLOONS' ? (
        <section
          id="stage-balloons"
          className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-6 pb-44 pt-12 sm:pb-32 sm:pt-14"
          aria-label="Birthday balloon celebration"
        >
          <div
            className={`balloon-veil ${balloonPreludeVisible ? '' : 'hidden'}`}
            aria-hidden="true"
          >
            <p id="balloon-prelude" className="balloon-prelude">
              A sweet surprise awaits, {wish.name}...
            </p>
          </div>

          <header className="text-center">
            <p
              className={`text-xs font-semibold tracking-[0.14em] uppercase ${
                isLightWorld ? 'text-[var(--accent-deep)]' : 'text-[#f2d593]'
              }`}
            >
              Happy Birthday, {wish.name}
            </p>
            <h2
              className={`font-display mt-1 text-2xl font-semibold sm:text-3xl ${
                isLightWorld
                  ? 'text-[#342231] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]'
                  : 'text-[#f8f5f0] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]'
              }`}
            >
              Pop{' '}
              <span
                id="balloon-count-num"
                className={`tabular-nums ${
                  isLightWorld ? 'text-[var(--accent-deep)]' : 'text-[var(--accent-highlight)]'
                }`}
              >
                {balloonsLeft}
              </span>{' '}
              {balloonsLeft === 1 ? 'Balloon' : 'Balloons'}
            </h2>
          </header>

          {/* Non-blocking Cheering Mochi Bunny in Corner */}
          <div className="pointer-events-none fixed bottom-28 left-5 z-30 hidden sm:block">
            <KawaiiCompanion
              variant="bunny"
              mood="cheering"
              message="Tap the smiling balloons!"
              size="sm"
              isLightWorld={isLightWorld}
            />
          </div>

          <p
            className={`text-center text-xs font-semibold ${
              isLightWorld
                ? 'text-[#4f384a] drop-shadow-[0_2px_8px_rgba(255,255,255,0.9)]'
                : 'text-[#cfd6e3] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]'
            }`}
          >
            Tap balloons to pop — catch the shimmering Golden Star Balloon!
          </p>
        </section>
      ) : null}

      {/* INTERLUDE MINI-GAME 1: Smiling Star Piñata Smash */}
      {stage === 'MINIGAME_PINATA' ? (
        <PinataGame
          recipientName={wish.name}
          themeId={wish.theme}
          isLightWorld={isLightWorld}
          onSpawnBurst={(x, y, colors, count) => canvasRef.current?.spawnBurst(x, y, colors, count)}
          onShockwave={handleShockwave}
          onComplete={() => setStage(getNextStage('MINIGAME_PINATA', wish.games))}
        />
      ) : null}

      {/* STAGE 2: 4-Tier Kawaii Cake & Candle Wish */}
      {stage === 'STAGE_2_CAKE' ? (
        <CakeStage
          recipientName={wish.name}
          age={wish.age}
          themeId={wish.theme}
          isLightWorld={isLightWorld}
          blowEnergyRef={blowEnergyRef}
          onDarknessChange={(d) => worldCtrlRef.current?.setDarknessFactor(d)}
          onCandleSmoke={(x, y) => canvasRef.current?.spawnCandleSmoke(x, y)}
          onCandleEmbers={(x, y, tId) => canvasRef.current?.spawnCandleEmbers(x, y, tId)}
          onLastCandleBlown={() => {
            window.clearTimeout(blackoutTimerRef.current);
            setCandleBlackout('darkening');
          }}
          onAllCandlesOut={() => {
            setCandleBlackout('handoff');
            setStage(getNextStage('STAGE_2_CAKE', wish.games));
            window.clearTimeout(blackoutTimerRef.current);
            blackoutTimerRef.current = window.setTimeout(() => {
              setCandleBlackout('none');
            }, 420);
          }}
        />
      ) : null}

      {/* STAGE 3: Blackout & Spring Pull-Cord Switch */}
      {stage === 'STAGE_3_PULLCORD' ? (
        <PullCordStage
          onLightsOn={() => setStage(getNextStage('STAGE_3_PULLCORD', wish.games))}
        />
      ) : null}

      {/* INTERLUDE MINI-GAME 2: Cloud Lantern Rush */}
      {stage === 'MINIGAME_LANTERNS' ? (
        <LanternRushGame
          recipientName={wish.name}
          themeId={wish.theme}
          isLightWorld={isLightWorld}
          onSpawnBurst={(x, y, colors, count) => canvasRef.current?.spawnBurst(x, y, colors, count)}
          onShockwave={handleShockwave}
          onComplete={() => setStage(getNextStage('MINIGAME_LANTERNS', wish.games))}
        />
      ) : null}

      {/* STAGE 4: Pink Heart Wax Seal Crack & 3D Gift Box */}
      {stage === 'STAGE_4_GIFT' ? (
        <GiftStage
          recipientName={wish.name}
          themeId={wish.theme}
          isLightWorld={isLightWorld}
          onSpawnBurst={(x, y, colors, count) => canvasRef.current?.spawnBurst(x, y, colors, count)}
          onShockwave={handleShockwave}
          onComplete={() => setStage(getNextStage('STAGE_4_GIFT', wish.games))}
        />
      ) : null}

      {/* STAGE 4B: Unboxed Adorable Plush Toy & Playful Reactions */}
      {stage === 'STAGE_4B_PLUSH' ? (
        <PlushUnboxingStage
          recipientName={wish.name}
          giftId={wish.gift || 'mochi-bunny'}
          themeId={wish.theme}
          isLightWorld={isLightWorld}
          onSpawnBurst={(x, y, colors, count) => canvasRef.current?.spawnBurst(x, y, colors, count)}
          onShockwave={handleShockwave}
          onContinueToCard={() => setStage(getNextStage('STAGE_4B_PLUSH', wish.games))}
        />
      ) : null}

      {/* STAGE 5: Unfolding 3D Card & Pastel-Foil Scratch-Off Secret */}
      {stage === 'STAGE_5_CARD' ? (
        <CardRevealStage
          wish={wish}
          isLightWorld={isLightWorld}
          onLaunchFinale={(rainbow) =>
            canvasRef.current?.launchFinaleBarage(wish.theme, wish.intensity, rainbow)
          }
          onLaunchFireworkAt={(x, y, style) =>
            canvasRef.current?.launchFirework(x, y, style, wish.theme)
          }
          onShowToast={showToast}
          onResetToCreator={handleResetToCreator}
        />
      ) : null}

      {/* Collapsible Bottom-Center Party Dock */}
      <PartyDock
        stage={stage}
        worldId={wish.world}
        soundId={wish.sound}
        discoActive={discoActive}
        onFireCannon={(side) => canvasRef.current?.fireCannon(side, wish.theme, wish.intensity)}
        onToggleDisco={() => toggleDiscoBall()}
      />

      {/* Whole-Screen Soft Gradual Darkening Curtain After Last Candle Blown */}
      <div
        id="whole-screen-blackout"
        aria-hidden="true"
        className={`whole-screen-blackout ${
          candleBlackout === 'darkening'
            ? 'is-darkening'
            : candleBlackout === 'handoff'
              ? 'is-handoff'
              : ''
        }`}
      />
    </div>
  );
}
