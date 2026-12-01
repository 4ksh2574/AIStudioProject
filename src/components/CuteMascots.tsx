import React from 'react';

export interface KawaiiCompanionProps {
  variant?: 'bunny' | 'bear';
  mood?: 'happy' | 'cheering' | 'excited';
  message?: string;
  size?: 'sm' | 'md';
  isLightWorld?: boolean;
  className?: string;
}

export const KawaiiCompanion: React.FC<KawaiiCompanionProps> = ({
  variant = 'bunny',
  mood = 'happy',
  message,
  size = 'md',
  isLightWorld = true,
  className = '',
}) => {
  const dim = size === 'sm' ? 'h-12 w-12' : 'h-16 w-16';
  const bubbleClass = isLightWorld
    ? 'border-[#f2cfe0] bg-[#fffaf8]/95 text-[#3b2a38] shadow-[0_8px_22px_rgba(140,86,120,0.14)]'
    : 'border-white/15 bg-[#12192b]/92 text-[#f8f5f0] shadow-[0_8px_22px_rgba(0,0,0,0.45)]';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div className={`shrink-0 ${dim}`} aria-hidden="true">
        {variant === 'bunny' ? (
          <svg viewBox="0 0 88 88" className="h-full w-full drop-shadow-[0_6px_12px_rgba(140,80,115,0.2)]">
            {/* Bunny Ears */}
            <ellipse cx="30" cy="22" rx="8" ry="18" transform="rotate(-12 30 22)" fill="#FFFDFB" stroke="#EBC4D8" strokeWidth="1.5" />
            <ellipse cx="30" cy="23" rx="4.2" ry="11.5" transform="rotate(-12 30 23)" fill="#FFB3CE" />
            <ellipse cx="58" cy="22" rx="8" ry="18" transform="rotate(12 58 22)" fill="#FFFDFB" stroke="#EBC4D8" strokeWidth="1.5" />
            <ellipse cx="58" cy="23" rx="4.2" ry="11.5" transform="rotate(12 58 23)" fill="#FFB3CE" />
            {/* Mini Star Party Hat */}
            <polygon points="44,12 37,28 51,28" fill="#F48FB1" stroke="#FFE4EE" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="44" cy="11" r="3" fill="#FFE082" />
            {/* Chubby Head/Body */}
            <ellipse cx="44" cy="54" rx="25" ry="22" fill="#FFFDFB" stroke="#EBC4D8" strokeWidth="1.5" />
            {/* Cheeks */}
            <ellipse cx="27" cy="57" rx="5" ry="3" fill="#FF9EBB" opacity="0.6" />
            <ellipse cx="61" cy="57" rx="5" ry="3" fill="#FF9EBB" opacity="0.6" />
            {/* Eyes */}
            {mood === 'excited' ? (
              <>
                <path d="M30 51 Q34 46 38 51" fill="none" stroke="#3B2A38" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M50 51 Q54 46 58 51" fill="none" stroke="#3B2A38" strokeWidth="2.4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="34" cy="50" r="3.2" fill="#3B2A38" />
                <circle cx="32.8" cy="48.8" r="1.1" fill="#FFFFFF" />
                <circle cx="54" cy="50" r="3.2" fill="#3B2A38" />
                <circle cx="52.8" cy="48.8" r="1.1" fill="#FFFFFF" />
              </>
            )}
            {/* Nose + Smile */}
            <ellipse cx="44" cy="54" rx="2.3" ry="1.6" fill="#FF7EA8" />
            <path d="M39.5 57.5 Q42 60.5 44 57.5 Q46 60.5 48.5 57.5" fill="none" stroke="#3B2A38" strokeWidth="2" strokeLinecap="round" />
            {/* Cheering Paws */}
            <ellipse
              cx={mood === 'cheering' || mood === 'excited' ? '18' : '22'}
              cy={mood === 'cheering' || mood === 'excited' ? '50' : '64'}
              rx="5.5"
              ry="4.2"
              fill="#FFFDFB"
              stroke="#EBC4D8"
              strokeWidth="1.4"
            />
            <ellipse
              cx={mood === 'cheering' || mood === 'excited' ? '70' : '66'}
              cy={mood === 'cheering' || mood === 'excited' ? '50' : '64'}
              rx="5.5"
              ry="4.2"
              fill="#FFFDFB"
              stroke="#EBC4D8"
              strokeWidth="1.4"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 88 88" className="h-full w-full drop-shadow-[0_6px_12px_rgba(140,80,115,0.2)]">
            {/* Bear Round Ears */}
            <circle cx="24" cy="34" r="9.5" fill="#F8DFBA" stroke="#DFBD8C" strokeWidth="1.5" />
            <circle cx="24" cy="34" r="5" fill="#FFB3CE" />
            <circle cx="64" cy="34" r="9.5" fill="#F8DFBA" stroke="#DFBD8C" strokeWidth="1.5" />
            <circle cx="64" cy="34" r="5" fill="#FFB3CE" />
            {/* Bear Head */}
            <ellipse cx="44" cy="54" rx="25" ry="22" fill="#F8DFBA" stroke="#DFBD8C" strokeWidth="1.5" />
            {/* Cream Muzzle */}
            <ellipse cx="44" cy="58" rx="9" ry="6.8" fill="#FFFDF7" />
            {/* Cheeks */}
            <ellipse cx="27" cy="57" rx="4.8" ry="2.8" fill="#FF9EBB" opacity="0.58" />
            <ellipse cx="61" cy="57" rx="4.8" ry="2.8" fill="#FF9EBB" opacity="0.58" />
            {/* Eyes */}
            <circle cx="34" cy="50" r="3.1" fill="#3B2A38" />
            <circle cx="32.9" cy="48.8" r="1.1" fill="#FFFFFF" />
            <circle cx="54" cy="50" r="3.1" fill="#3B2A38" />
            <circle cx="52.9" cy="48.8" r="1.1" fill="#FFFFFF" />
            {/* Nose + Smile */}
            <ellipse cx="44" cy="55.2" rx="2.6" ry="1.8" fill="#3B2A38" />
            <path d="M40 59.2 Q44 62.5 48 59.2" fill="none" stroke="#3B2A38" strokeWidth="2" strokeLinecap="round" />
            {/* Mint Bow Tie */}
            <polygon points="44,74 35,69 35,79" fill="#7CE8C1" stroke="#3AA882" strokeWidth="1" />
            <polygon points="44,74 53,69 53,79" fill="#7CE8C1" stroke="#3AA882" strokeWidth="1" />
            <circle cx="44" cy="74" r="2.6" fill="#A6F2D6" />
          </svg>
        )}
      </div>

      {message ? (
        <div className={`rounded-xl border px-3 py-1.5 text-xs font-medium leading-snug ${bubbleClass}`}>
          {message}
        </div>
      ) : null}
    </div>
  );
};

export interface KawaiiStickerProps {
  kind: 'heart-sparkle' | 'strawberry-star' | 'mini-bunny' | 'cloud-bow';
  className?: string;
}

export const KawaiiSticker: React.FC<KawaiiStickerProps> = ({ kind, className = 'h-8 w-8' }) => {
  if (kind === 'heart-sparkle') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path
          d="M20 33 C11 26 5 20 5 13 C5 8.5 8.5 5 13 5 C16.2 5 18.8 6.8 20 9.2 C21.2 6.8 23.8 5 27 5 C31.5 5 35 8.5 35 13 C35 20 29 26 20 33 Z"
          fill="#FF8FB8"
          stroke="#FFFDF9"
          strokeWidth="2.4"
        />
        <circle cx="14.5" cy="14" r="2" fill="#FFFFFF" opacity="0.8" />
        <path d="M31 6 L32.2 9.2 L35.5 10.4 L32.2 11.6 L31 14.8 L29.8 11.6 L26.5 10.4 L29.8 9.2 Z" fill="#FFE082" />
      </svg>
    );
  }

  if (kind === 'strawberry-star') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <polygon
          points="20,4 24.8,14 35.8,15.5 27.8,23.2 29.8,34 20,28.8 10.2,34 12.2,23.2 4.2,15.5 15.2,14"
          fill="#FFE082"
          stroke="#FFFDF9"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="16.5" cy="19" r="1.4" fill="#3B2A38" />
        <circle cx="23.5" cy="19" r="1.4" fill="#3B2A38" />
        <path d="M18 22.5 Q20 24.5 22 22.5" fill="none" stroke="#3B2A38" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'cloud-bow') {
    return (
      <svg viewBox="0 0 44 36" className={className} aria-hidden="true">
        <path
          d="M12 27 H33 C37.4 27 40 24 40 20.5 C40 17.2 37.5 14.7 34.4 14.4 C33.5 9.8 29.5 6.5 24.6 6.5 C20.4 6.5 16.8 9.1 15.4 12.8 C14.5 12.4 13.5 12.2 12.4 12.2 C8.2 12.2 5 15.5 5 19.6 C5 23.7 8.1 27 12 27 Z"
          fill="#FFFDF9"
          stroke="#EFC4DA"
          strokeWidth="2"
        />
        <circle cx="19" cy="19" r="1.3" fill="#3B2A38" />
        <circle cx="27" cy="19" r="1.3" fill="#3B2A38" />
        <path d="M21.5 21.5 Q23 23 24.5 21.5" fill="none" stroke="#3B2A38" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <ellipse cx="14" cy="12" rx="3.4" ry="8" transform="rotate(-10 14 12)" fill="#FFFDFB" stroke="#EBC4D8" strokeWidth="1.5" />
      <ellipse cx="26" cy="12" rx="3.4" ry="8" transform="rotate(10 26 12)" fill="#FFFDFB" stroke="#EBC4D8" strokeWidth="1.5" />
      <circle cx="20" cy="24" r="11" fill="#FFFDFB" stroke="#EBC4D8" strokeWidth="1.6" />
      <circle cx="16" cy="23" r="1.4" fill="#3B2A38" />
      <circle cx="24" cy="23" r="1.4" fill="#3B2A38" />
      <path d="M18 26.2 Q20 28 22 26.2" fill="none" stroke="#3B2A38" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};
