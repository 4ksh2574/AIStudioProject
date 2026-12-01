import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Disc3, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { SoundFX } from '../audio/soundEngine';
import { SOUNDS, SoundId, StageId, WORLDS, WorldId, getWorld } from '../core/wishCore';

interface PartyDockProps {
  stage: StageId;
  worldId: WorldId;
  soundId: SoundId;
  discoActive: boolean;
  onFireCannon: (side: 'left' | 'right') => void;
  onToggleDisco: () => void;
}

const STAGE_LABEL: Record<StageId, string> = {
  STAGE_0_CREATOR: 'Studio',
  STAGE_1_BALLOONS: 'Balloons',
  MINIGAME_PINATA: 'Star Piñata',
  STAGE_2_CAKE: 'Make a Wish',
  STAGE_3_PULLCORD: 'Lights Out',
  MINIGAME_LANTERNS: 'Cloud Lanterns',
  STAGE_4_GIFT: 'Gift Box',
  STAGE_4B_PLUSH: 'Plush Gift',
  STAGE_5_CARD: 'Keepsake Card',
};

export const PartyDock: React.FC<PartyDockProps> = ({
  stage,
  worldId,
  soundId,
  discoActive,
  onFireCannon,
  onToggleDisco,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [muted, setMuted] = useState(SoundFX.getMuted());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (stage === 'STAGE_0_CREATOR') return null;

  const isLightWorld = getWorld(worldId).isLight && stage !== 'STAGE_3_PULLCORD';
  const shellClass = isLightWorld
    ? 'border-[var(--accent-trim)] bg-[#fffaf8]/95 text-[#3b2a38] shadow-[0_12px_32px_rgba(116,74,104,0.2)]'
    : 'border-white/15 bg-[#0c1220]/95 text-[#f8f5f0] shadow-2xl';
  const toggleBtnClass = isLightWorld
    ? 'border-[var(--accent-trim)] bg-[#fffaf8]/95 text-[#6b4f64] hover:text-[#342231]'
    : 'border-white/15 bg-[#0c1220]/95 text-[#a8b2c5] hover:text-[#f8f5f0]';
  const metaMutedClass = isLightWorld ? 'text-[#7c5e74]' : 'text-[#a8b2c5]';
  const metaStrongClass = isLightWorld ? 'font-semibold text-[#342231]' : 'font-medium text-[#f8f5f0]';
  const cannonBtnClass = isLightWorld
    ? 'border-[var(--accent)] bg-[var(--accent-highlight)] text-[var(--accent-deep)] hover:brightness-95'
    : 'border-[#d4af6a]/45 bg-[#d4af6a]/15 text-[#f2d593] hover:bg-[#d4af6a]/25';
  const neutralBtnClass = isLightWorld
    ? 'border-[var(--accent-trim)] bg-[var(--accent-soft)] text-[#6b4f64] hover:text-[#342231]'
    : 'border-white/15 bg-white/5 text-[#a8b2c5] hover:text-[#f8f5f0]';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 mx-auto flex w-fit max-w-[94vw] flex-col items-center sm:bottom-4"
    >
      {/* Collapsible Zen Mode Toggle */}
      <button
        type="button"
        id="btn-dock-toggle"
        onClick={() => setCollapsed((v) => !v)}
        className={`pointer-events-auto mb-1.5 flex cursor-pointer items-center gap-1.5 rounded-t-xl border px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${toggleBtnClass}`}
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {collapsed ? 'Show Controls' : 'Hide Controls'}
      </button>

      {!collapsed ? (
        <div
          className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-1.5 sm:gap-2 sm:px-3.5 sm:py-2 ${shellClass}`}
        >
          <div className={`hidden items-center gap-2 pr-2 text-xs sm:flex ${metaMutedClass}`}>
            <span className={metaStrongClass}>{STAGE_LABEL[stage]}</span>
            <span aria-hidden="true">·</span>
            <span>{WORLDS[worldId].label}</span>
            <span aria-hidden="true">·</span>
            <span>{SOUNDS[soundId].label}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
            <button
              type="button"
              id="btn-cannon-left"
              onClick={() => {
                SoundFX.unlock();
                onFireCannon('left');
              }}
              className={`flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl border px-2 text-[11px] font-semibold transition-colors sm:min-h-[36px] sm:gap-1.5 sm:px-3 sm:text-xs whitespace-nowrap ${cannonBtnClass}`}
            >
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Left Cannon
            </button>

            <button
              type="button"
              id="btn-cannon-right"
              onClick={() => {
                SoundFX.unlock();
                onFireCannon('right');
              }}
              className={`flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl border px-2 text-[11px] font-semibold transition-colors sm:min-h-[36px] sm:gap-1.5 sm:px-3 sm:text-xs whitespace-nowrap ${cannonBtnClass}`}
            >
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Right Cannon
            </button>

            <button
              type="button"
              id="btn-disco-egg"
              onClick={() => {
                SoundFX.unlock();
                onToggleDisco();
              }}
              title="Toggle Disco Mirror-Ball (Key: D)"
              className={`flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl border px-2 text-[11px] font-semibold transition-colors sm:min-h-[36px] sm:gap-1.5 sm:px-2.5 sm:text-xs whitespace-nowrap ${
                discoActive
                  ? isLightWorld
                    ? 'border-[var(--accent-deep)] bg-[var(--accent-deep)] text-white'
                    : 'border-[var(--accent)] bg-[var(--accent)]/20 text-[#f8f5f0]'
                  : neutralBtnClass
              }`}
            >
              <Disc3 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Disco
            </button>

            <button
              type="button"
              id="btn-mute-audio"
              onClick={() => {
                SoundFX.unlock();
                const next = !muted;
                SoundFX.setMuted(next);
                setMuted(next);
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className={`flex min-h-[34px] cursor-pointer items-center justify-center rounded-xl border px-2 text-xs transition-colors sm:min-h-[36px] sm:px-2.5 ${neutralBtnClass}`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
