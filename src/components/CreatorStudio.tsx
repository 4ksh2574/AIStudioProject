import React, { useState } from 'react';
import { Volume2, Copy, Play, Check, Sparkles, Heart } from 'lucide-react';
import { SoundFX } from '../audio/soundEngine';
import {
  DEFAULT_SECRET_GIFT,
  GIFTS,
  GiftId,
  INTENSITIES,
  IntensityId,
  SOUNDS,
  SoundId,
  THEMES,
  ThemeId,
  WORLDS,
  WorldId,
  WishPayload,
  applyThemeCssVariables,
  clampAge,
  encodeWishPayload,
} from '../core/wishCore';
import { KawaiiCompanion, KawaiiSticker } from './CuteMascots';
import { PlushGiftCharacter } from './PlushGiftCharacter';

interface CreatorStudioProps {
  wish: WishPayload;
  onWishChange: (next: WishPayload) => void;
  onLaunch: (wish: WishPayload) => void;
  onShowToast: (msg: string) => void;
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({
  wish,
  onWishChange,
  onLaunch,
  onShowToast,
}) => {
  const [name, setName] = useState(wish.name === 'Aria' ? '' : wish.name);
  const [ageInput, setAgeInput] = useState(wish.name === 'Aria' ? '' : String(wish.age));
  const [msg, setMsg] = useState(wish.name === 'Aria' ? '' : wish.msg);
  const [from, setFrom] = useState(wish.name === 'Aria' ? '' : wish.from);
  const [secret, setSecret] = useState(
    wish.secret === DEFAULT_SECRET_GIFT ? '' : wish.secret
  );
  const [theme, setTheme] = useState<ThemeId>(wish.theme);
  const [world, setWorld] = useState<WorldId>(wish.world);
  const [sound, setSound] = useState<SoundId>(wish.sound);
  const [intensity, setIntensity] = useState<IntensityId>(wish.intensity);
  const [gift, setGift] = useState<GiftId>(wish.gift || 'mochi-bunny');
  const [games, setGames] = useState<boolean>(wish.games);

  const [error, setError] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [auditioning, setAuditioning] = useState<SoundId | null>(null);

  const parsedAge = clampAge(ageInput);

  function syncDraft(partial: Partial<WishPayload>) {
    onWishChange({
      ...wish,
      theme,
      world,
      sound,
      intensity,
      gift,
      games,
      ...partial,
    });
  }

  function buildValidWish(): WishPayload | null {
    const cleanName = name.trim();
    const cleanAge = clampAge(ageInput);
    const cleanMsg = msg.trim();
    const cleanFrom = from.trim();

    if (!cleanName) {
      setError('Please enter the recipient’s name.');
      return null;
    }
    if (!cleanAge) {
      setError('Please enter a valid age between 1 and 99.');
      return null;
    }
    if (!cleanMsg) {
      setError('Please write a personal message for the birthday card.');
      return null;
    }
    if (!cleanFrom) {
      setError('Please enter your name in the sender field.');
      return null;
    }

    setError('');
    return {
      name: cleanName,
      age: cleanAge,
      theme,
      msg: cleanMsg,
      from: cleanFrom,
      world,
      sound,
      intensity,
      gift,
      secret: secret.trim() || DEFAULT_SECRET_GIFT,
      games,
    };
  }

  function fillSample() {
    SoundFX.unlock();
    setName('Aria');
    setAgeInput('24');
    setMsg(
      'Wishing you the sweetest birthday filled with sunshine, warm hugs, cotton-candy skies, and sparkly wishes!'
    );
    setFrom('Elena');
    setSecret('Two tickets to the strawberry tea picnic & dessert bar this Saturday!');
    setError('');
  }

  async function copyShareText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    SoundFX.unlock();
    const built = buildValidWish();
    if (!built) return;
    onWishChange(built);
    const encoded = encodeWishPayload(built);
    const url = `${window.location.origin}${window.location.pathname}?w=${encoded}`;
    setShareUrl(url);
    const copied = await copyShareText(url);
    onShowToast(copied ? 'Shareable link copied to clipboard' : 'Shareable link ready below');
  }

  function handleLaunchClick() {
    SoundFX.unlock();
    const built = buildValidWish();
    if (!built) return;
    onWishChange(built);
    onLaunch(built);
  }

  function handleSoundSelect(id: SoundId) {
    setSound(id);
    setAuditioning(id);
    SoundFX.auditionSound(id);
    syncDraft({ sound: id });
  }

  return (
    <section
      id="stage-creator"
      className="relative z-30 flex min-h-dvh w-full items-center justify-center px-4 py-8 sm:px-6 md:px-10 md:py-10"
      aria-label="Atelier Wish Creator Studio"
    >
      <div className="mx-auto grid w-full max-w-[1160px] grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
        {/* Left: Cozy Kawaii Editorial Intro & Companion Greeting */}
        <div className="flex flex-col justify-center gap-4 lg:col-span-5">
          <div className="relative rounded-2xl border-2 border-[var(--accent-trim)] bg-[#fffaf8]/95 p-6 text-[#3b2a38] shadow-[0_20px_48px_rgba(116,74,104,0.16)] md:p-7">
            <KawaiiSticker
              kind="heart-sparkle"
              className="pointer-events-none absolute -right-3 -top-3 h-10 w-10 rotate-12"
            />
            <KawaiiSticker
              kind="strawberry-star"
              className="pointer-events-none absolute -bottom-3 -left-2 h-9 w-9 -rotate-12"
            />

            <KawaiiCompanion
              variant="bunny"
              mood="cheering"
              message="Let’s wrap something adorable!"
              size="sm"
              isLightWorld
              className="mb-4"
            />

            <p className="text-xs font-semibold tracking-[0.12em] text-[var(--accent-deep)] uppercase">
              Atelier Wish · Cozy Party Studio
            </p>
            <h1 className="font-display mt-2 text-balance text-3xl font-semibold tracking-tight text-[#342231] md:text-4xl">
              Craft an adorable 3D birthday surprise
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#6b5064]">
              Pick a dreamy 3D world, music-box chimes, playful party mini-games, and a secret
              scratch-off treat — bundled into one sweet shareable link.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[var(--accent-trim)] pt-3.5 text-xs font-medium text-[#7c5c74]">
              <span>{WORLDS[world].label}</span>
              <span aria-hidden="true">·</span>
              <span>{SOUNDS[sound].label}</span>
              <span aria-hidden="true">·</span>
              <span>{GIFTS[gift].shortLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{INTENSITIES[intensity].label} FX</span>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[var(--accent-trim)] bg-[#fffaf8]/95 p-5 text-[#3b2a38] shadow-[0_14px_34px_rgba(116,74,104,0.12)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#342231]">Interactive Party Mini-Games</p>
                <p className="mt-0.5 text-xs text-[#73566c]">
                  Includes Smiling Star Piñata Smash and Cloud Lantern Rush between stages
                </p>
              </div>
              <button
                type="button"
                id="toggle-games"
                role="switch"
                aria-checked={games}
                onClick={() => {
                  const next = !games;
                  setGames(next);
                  syncDraft({ games: next });
                }}
                className={`flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  games
                    ? 'border-[var(--accent)] bg-[var(--accent-highlight)] text-[var(--accent-deep)]'
                    : 'border-[#e4d5df] bg-[#f8eff4] text-[#6d5467]'
                }`}
              >
                {games ? <Check className="h-3.5 w-3.5" /> : null}
                {games ? 'Enabled' : 'Classic Flow'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Complete Studio Configuration Form */}
        <div className="rounded-2xl border-2 border-[var(--accent-trim)] bg-[#fffaf8]/95 p-6 text-[#3b2a38] shadow-[0_24px_60px_rgba(116,74,104,0.2)] md:p-8 lg:col-span-7">
          <form id="creator-form" onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="input-name"
                  className="mb-1.5 block text-xs font-semibold text-[#6b4f64]"
                >
                  Recipient Name
                </label>
                <input
                  id="input-name"
                  type="text"
                  maxLength={48}
                  placeholder="e.g. Aria"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#ebd2df] bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm text-[#342231] placeholder-[#a5889c] outline-none transition-colors focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="input-age"
                  className="mb-1.5 block text-xs font-semibold text-[#6b4f64]"
                >
                  Age (1–99)
                </label>
                <input
                  id="input-age"
                  type="number"
                  min={1}
                  max={99}
                  placeholder="24"
                  value={ageInput}
                  onChange={(e) => setAgeInput(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[#ebd2df] bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm text-[#342231] placeholder-[#a5889c] outline-none transition-colors focus:border-[var(--accent)]"
                />
                {parsedAge && parsedAge > 60 ? (
                  <p id="age-helper" className="mt-1 text-[11px] font-medium text-[var(--accent-deep)]">
                    Shows {parsedAge} · Renders 60 kawaii balloons
                  </p>
                ) : null}
              </div>
            </div>

            {/* 3D Floating World Selector (4 Worlds) */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#6b4f64]">
                3D Floating World
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.keys(WORLDS) as WorldId[]).map((wId) => {
                  const spec = WORLDS[wId];
                  const active = world === wId;
                  return (
                    <button
                      key={wId}
                      type="button"
                      data-world={wId}
                      onClick={() => {
                        setWorld(wId);
                        syncDraft({ world: wId });
                      }}
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-highlight)] text-[#342231]'
                          : 'border-[#edd7e3] bg-[var(--accent-soft)]/75 text-[#6e5268] hover:border-[var(--accent-trim)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#342231]">{spec.label}</span>
                        {wId === 'cloudland' ? (
                          <span className="text-[10px] font-semibold text-[var(--accent-deep)]">Cute</span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#7c5e74]">
                        {spec.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Soundtrack & Audio-Reactive Mood (4 Presets) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6b4f64]">
                  Soundtrack & Audio Chimes
                </span>
                {auditioning ? (
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-deep)]">
                    <Volume2 className="h-3.5 w-3.5" />
                    Playing {SOUNDS[auditioning].label}
                  </span>
                ) : null}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.keys(SOUNDS) as SoundId[]).map((sId) => {
                  const spec = SOUNDS[sId];
                  const active = sound === sId;
                  return (
                    <button
                      key={sId}
                      type="button"
                      data-sound={sId}
                      onClick={() => handleSoundSelect(sId)}
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-highlight)] text-[#342231]'
                          : 'border-[#edd7e3] bg-[var(--accent-soft)]/75 text-[#6e5268] hover:border-[var(--accent-trim)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#342231]">{spec.label}</span>
                        <span className="tabular-nums text-[10px] font-medium text-[#8b6b82]">
                          {spec.bpm} BPM
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[#7c5e74]">
                        {spec.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Palette & Intensity Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#6b4f64]">
                  Accent Palette
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(THEMES) as ThemeId[]).map((tId) => {
                    const spec = THEMES[tId];
                    const active = theme === tId;
                    return (
                      <button
                        key={tId}
                        type="button"
                        data-theme={tId}
                        onClick={() => {
                          applyThemeCssVariables(tId);
                          setTheme(tId);
                          syncDraft({ theme: tId });
                        }}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-highlight)] text-[#342231]'
                            : 'border-[#edd7e3] bg-[var(--accent-soft)]/75 text-[#6e5268] hover:border-[var(--accent-trim)]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: spec.accent }}
                        />
                        <span className="truncate">{spec.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#6b4f64]">
                  Sparkle & Burst Intensity
                </span>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#edd7e3] bg-[var(--accent-soft)]/85 p-1">
                  {(Object.keys(INTENSITIES) as IntensityId[]).map((intId) => {
                    const spec = INTENSITIES[intId];
                    const active = intensity === intId;
                    return (
                      <button
                        key={intId}
                        type="button"
                        data-intensity={intId}
                        onClick={() => {
                          setIntensity(intId);
                          syncDraft({ intensity: intId });
                        }}
                        className={`cursor-pointer rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent-deep)] text-white'
                            : 'text-[#6e5268] hover:text-[#342231]'
                        }`}
                      >
                        {spec.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-[#7c5e74]">
                  {INTENSITIES[intensity].subtitle}
                </p>
              </div>
            </div>

            {/* Adorable Plush Gift Inside the Box (4 Selectable Plushies) */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#6b4f64]">
                Plush Gift Inside the Box
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(Object.keys(GIFTS) as GiftId[]).map((gId) => {
                  const spec = GIFTS[gId];
                  const active = gift === gId;
                  return (
                    <button
                      key={gId}
                      type="button"
                      data-gift={gId}
                      onClick={() => {
                        setGift(gId);
                        SoundFX.unlock();
                        SoundFX.plushSqueak(Object.keys(GIFTS).indexOf(gId));
                        syncDraft({ gift: gId });
                      }}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-highlight)] text-[#342231]'
                          : 'border-[#edd7e3] bg-[var(--accent-soft)]/75 text-[#6e5268] hover:border-[var(--accent-trim)]'
                      }`}
                    >
                      <PlushGiftCharacter
                        giftId={gId}
                        mood={active ? 'bliss' : 'idle'}
                        size="sm"
                        className="shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#342231]">
                          {spec.label}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#7c5e74]">
                          {spec.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Messages */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-msg"
                  className="mb-1.5 block text-xs font-semibold text-[#6b4f64]"
                >
                  Personal Card Message
                </label>
                <textarea
                  id="input-msg"
                  rows={3}
                  maxLength={480}
                  placeholder="Write a sweet birthday note..."
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  className="w-full resize-none rounded-xl border border-[#ebd2df] bg-[var(--accent-soft)] px-3.5 py-2.5 text-sm text-[#342231] placeholder-[#a5889c] outline-none transition-colors focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="input-secret"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-deep)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Secret Scratch-Off Gift Reveal
                  </label>
                  <input
                    id="input-secret"
                    type="text"
                    maxLength={160}
                    placeholder="Hidden under pastel foil (optional)..."
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    className="w-full rounded-xl border border-[var(--accent-trim)] bg-[var(--accent-soft)] px-3.5 py-2 text-sm text-[#342231] placeholder-[#a5889c] outline-none transition-colors focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="input-from"
                    className="mb-1.5 block text-xs font-semibold text-[#6b4f64]"
                  >
                    From (Your Name)
                  </label>
                  <input
                    id="input-from"
                    type="text"
                    maxLength={48}
                    placeholder="e.g. Elena"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="w-full rounded-xl border border-[#ebd2df] bg-[var(--accent-soft)] px-3.5 py-2 text-sm text-[#342231] placeholder-[#a5889c] outline-none transition-colors focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            </div>

            {error ? (
              <p id="form-error" role="alert" className="text-xs font-semibold text-[#c93460]">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                id="btn-create-link"
                className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent-deep)] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_var(--accent-glow)] transition-transform hover:brightness-105 active:scale-[0.99] whitespace-nowrap"
              >
                <Copy className="h-4 w-4" />
                Create & Copy Shareable Link
              </button>

              <button
                type="button"
                id="btn-fill-sample"
                onClick={fillSample}
                className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--accent-trim)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-deep)] transition-colors hover:border-[var(--accent)] hover:text-[#342231] whitespace-nowrap"
              >
                <Heart className="h-3.5 w-3.5 text-[var(--accent-deep)]" />
                Fill Sample
              </button>
            </div>

            {shareUrl ? (
              <div
                id="share-result"
                className="space-y-3 rounded-xl border border-[var(--accent-trim)] bg-[var(--accent-soft)] p-4"
              >
                <div className="flex items-center gap-2">
                  <input
                    id="share-url-output"
                    readOnly
                    value={shareUrl}
                    aria-label="Shareable wish link"
                    className="flex-1 rounded-lg border border-[var(--accent-trim)] bg-white px-3 py-2 font-mono text-xs text-[var(--accent-deep)] outline-none"
                  />
                  <button
                    type="button"
                    id="btn-copy-again"
                    onClick={async () => {
                      const ok = await copyShareText(shareUrl);
                      onShowToast(ok ? 'Copied to clipboard' : 'Select and copy link');
                    }}
                    className="min-h-[38px] cursor-pointer rounded-lg border border-[var(--accent-trim)] bg-white px-3 text-xs font-semibold text-[#5b3d53] hover:bg-[var(--accent-soft)] whitespace-nowrap"
                  >
                    Copy
                  </button>
                </div>

                <button
                  type="button"
                  id="btn-launch-preview"
                  onClick={handleLaunchClick}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-highlight)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-deep)] transition-colors hover:brightness-95"
                >
                  <Play className="h-4 w-4" />
                  Launch Celebration Preview
                </button>
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
};
