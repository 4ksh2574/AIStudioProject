import React from 'react';
import { GiftId } from '../core/wishCore';

export type PlushMood = 'idle' | 'squished' | 'bliss' | 'nom' | 'twirl';

interface PlushGiftCharacterProps {
  giftId: GiftId;
  mood?: PlushMood;
  size?: 'sm' | 'lg';
  isBlinking?: boolean;
  animateIdle?: boolean;
  className?: string;
}

export const PlushGiftCharacter: React.FC<PlushGiftCharacterProps> = ({
  giftId,
  mood = 'idle',
  size = 'lg',
  isBlinking = false,
  animateIdle = size === 'lg',
  className = '',
}) => {
  const isRaisedPaws = mood === 'bliss' || mood === 'twirl';
  const isHappyArcEyes = mood === 'bliss' || mood === 'twirl' || mood === 'nom';
  const isSquintEyes = mood === 'squished';

  const dimClass = size === 'sm' ? 'h-12 w-12' : 'h-56 w-56 sm:h-64 sm:w-64';

  const renderEyes = (lx: number, rx: number, y: number) => {
    if (isSquintEyes) {
      return (
        <>
          <path
            d={`M${lx - 5} ${y - 4} L${lx + 4} ${y} L${lx - 5} ${y + 4}`}
            fill="none"
            stroke="#3B2535"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M${rx + 5} ${y - 4} L${rx - 4} ${y} L${rx + 5} ${y + 4}`}
            fill="none"
            stroke="#3B2535"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    }
    if (isHappyArcEyes) {
      return (
        <>
          <path
            d={`M${lx - 6} ${y + 2} Q${lx} ${y - 7} ${lx + 6} ${y + 2}`}
            fill="none"
            stroke="#3B2535"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d={`M${rx - 6} ${y + 2} Q${rx} ${y - 7} ${rx + 6} ${y + 2}`}
            fill="none"
            stroke="#3B2535"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      );
    }
    if (isBlinking && mood === 'idle') {
      return (
        <>
          <path
            d={`M${lx - 5.8} ${y + 0.5} Q${lx} ${y + 4.8} ${lx + 5.8} ${y + 0.5}`}
            fill="none"
            stroke="#3B2535"
            strokeWidth="2.9"
            strokeLinecap="round"
          />
          <path
            d={`M${rx - 5.8} ${y + 0.5} Q${rx} ${y + 4.8} ${rx + 5.8} ${y + 0.5}`}
            fill="none"
            stroke="#3B2535"
            strokeWidth="2.9"
            strokeLinecap="round"
          />
        </>
      );
    }
    return (
      <>
        <circle cx={lx} cy={y} r="5.2" fill="#3B2535" />
        <circle cx={lx - 1.8} cy={y - 1.8} r="1.9" fill="#FFFFFF" />
        <circle cx={lx + 1.5} cy={y + 1.6} r="0.9" fill="#FFFFFF" opacity="0.8" />
        <circle cx={rx} cy={y} r="5.2" fill="#3B2535" />
        <circle cx={rx - 1.8} cy={y - 1.8} r="1.9" fill="#FFFFFF" />
        <circle cx={rx + 1.5} cy={y + 1.6} r="0.9" fill="#FFFFFF" opacity="0.8" />
      </>
    );
  };

  const renderMouth = (cx: number, y: number) => {
    if (mood === 'nom') {
      return (
        <ellipse cx={cx} cy={y + 2} rx="5.2" ry="4.4" fill="#FF739B" stroke="#3B2535" strokeWidth="2.2" />
      );
    }
    if (mood === 'twirl' || mood === 'bliss') {
      return (
        <path
          d={`M${cx - 7} ${y} Q${cx} ${y + 8} ${cx + 7} ${y} Z`}
          fill="#FF82A8"
          stroke="#3B2535"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    }
    return (
      <path
        d={`M${cx - 6.5} ${y} Q${cx - 3.2} ${y + 4.5} ${cx} ${y} Q${cx + 3.2} ${y + 4.5} ${cx + 6.5} ${y}`}
        fill="none"
        stroke="#3B2535"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    );
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${dimClass} ${
        animateIdle ? 'plush-idle-active' : ''
      } ${className}`}
    >
      <svg
        viewBox="0 0 180 190"
        className="h-full w-full drop-shadow-[0_14px_24px_rgba(120,62,96,0.22)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`belly-${giftId}-${size}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#FFF0F6" />
          </radialGradient>
        </defs>

        {/* Ground Shadow Oval */}
        <ellipse
          cx="90"
          cy="176"
          rx="46"
          ry="8"
          fill="rgba(78, 42, 66, 0.14)"
          className="plush-shadow-breathe"
        />

        {/* === CHARACTER EARS & TOP FEATURES === */}
        {giftId === 'mochi-bunny' ? (
          <>
            {/* Floppy & tall stitched plush bunny ears */}
            <g className="plush-ear-left">
              <g transform={mood === 'squished' ? 'rotate(-14 66 56)' : 'rotate(-9 66 56)'}>
                <ellipse cx="64" cy="36" rx="13" ry="30" fill="#FFFDFB" stroke="#E8BBD2" strokeWidth="2.5" />
                <ellipse cx="64" cy="37" rx="6.8" ry="20" fill="#FFB5D0" />
              </g>
              {/* Strawberry Bow on Left Ear */}
              <path d="M56 54 L43 47 L46 60 Z" fill="#FF73A1" stroke="#FFFDF9" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M56 54 L67 45 L68 58 Z" fill="#FF73A1" stroke="#FFFDF9" strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="56" cy="54" r="4" fill="#FFE082" stroke="#FFFDF9" strokeWidth="1.2" />
            </g>
            <g className="plush-ear-right">
              <g transform={mood === 'squished' ? 'rotate(20 114 56)' : 'rotate(11 114 56)'}>
                <ellipse cx="116" cy="36" rx="13" ry="30" fill="#FFFDFB" stroke="#E8BBD2" strokeWidth="2.5" />
                <ellipse cx="116" cy="37" rx="6.8" ry="20" fill="#FFB5D0" />
              </g>
            </g>
          </>
        ) : null}

        {giftId === 'pudding-bear' ? (
          <>
            <g className="plush-ear-left">
              <circle cx="52" cy="52" r="16" fill="#F5D3A6" stroke="#D5A670" strokeWidth="2.5" />
              <circle cx="52" cy="52" r="8.5" fill="#FFB8CF" />
            </g>
            <g className="plush-ear-right">
              <circle cx="128" cy="52" r="16" fill="#F5D3A6" stroke="#D5A670" strokeWidth="2.5" />
              <circle cx="128" cy="52" r="8.5" fill="#FFB8CF" />
            </g>
          </>
        ) : null}

        {giftId === 'berry-kitty' ? (
          <>
            <g className="plush-ear-left">
              <polygon
                points="46,66 54,28 80,52"
                fill="#FFEFF4"
                stroke="#E7B3C9"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <polygon points="52,60 57,37 73,53" fill="#FFA6C5" />
            </g>
            <g className="plush-ear-right">
              <polygon
                points="134,66 126,28 100,52"
                fill="#FFD1A8"
                stroke="#DFA37A"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <polygon points="128,60 123,37 107,53" fill="#FFA6C5" />
            </g>
          </>
        ) : null}

        {giftId === 'cloud-puppy' ? (
          <>
            {/* Fluffy droopy puppy ears */}
            <g className="plush-ear-left">
              <ellipse
                cx="44"
                cy="82"
                rx="13"
                ry="24"
                transform={mood === 'twirl' ? 'rotate(24 44 82)' : 'rotate(14 44 82)'}
                fill="#D9CEFA"
                stroke="#B5A4EA"
                strokeWidth="2.5"
              />
            </g>
            <g className="plush-ear-right">
              <ellipse
                cx="136"
                cy="82"
                rx="13"
                ry="24"
                transform={mood === 'twirl' ? 'rotate(-24 136 82)' : 'rotate(-14 136 82)'}
                fill="#D9CEFA"
                stroke="#B5A4EA"
                strokeWidth="2.5"
              />
            </g>
            {/* Top Cloud Curl */}
            <circle cx="84" cy="43" r="9" fill="#FFFDFB" stroke="#CFC4F2" strokeWidth="2" />
            <circle cx="96" cy="45" r="7.5" fill="#FFFDFB" stroke="#CFC4F2" strokeWidth="2" />
          </>
        ) : null}

        {/* === PLUSH BODY & FEET === */}
        {(() => {
          const bodyFill =
            giftId === 'pudding-bear'
              ? '#F5D3A6'
              : giftId === 'berry-kitty'
                ? '#FFF7FA'
                : giftId === 'cloud-puppy'
                  ? '#F8F5FF'
                  : '#FFFDFB';
          const bodyStroke =
            giftId === 'pudding-bear'
              ? '#D5A670'
              : giftId === 'cloud-puppy'
                ? '#C6B8EE'
                : '#E8BBD2';
          return (
            <>
              {/* Plump Torso */}
              <ellipse
                cx="90"
                cy="138"
                rx="38"
                ry="32"
                fill={bodyFill}
                stroke={bodyStroke}
                strokeWidth="2.6"
              />
              {/* Stitched Belly Patch */}
              <ellipse
                cx="90"
                cy="141"
                rx="22"
                ry="19"
                fill={`url(#belly-${giftId}-${size})`}
                stroke={bodyStroke}
                strokeWidth="1.4"
                strokeDasharray="4 3"
                className="plush-belly-breathe"
              />

              {/* Cute Chubby Feet */}
              <ellipse cx="66" cy="166" rx="13" ry="9" fill={bodyFill} stroke={bodyStroke} strokeWidth="2.4" />
              <ellipse cx="66" cy="166" rx="6.5" ry="4.5" fill="#FFB5D0" opacity="0.7" />
              <ellipse cx="114" cy="166" rx="13" ry="9" fill={bodyFill} stroke={bodyStroke} strokeWidth="2.4" />
              <ellipse cx="114" cy="166" rx="6.5" ry="4.5" fill="#FFB5D0" opacity="0.7" />

              {/* Paws (raised cheerfully on Bliss / Twirl) */}
              <ellipse
                cx={isRaisedPaws ? '47' : '52'}
                cy={isRaisedPaws ? '118' : '132'}
                rx="11"
                ry="8.5"
                transform={isRaisedPaws ? 'rotate(-32 47 118)' : 'rotate(20 52 132)'}
                fill={bodyFill}
                stroke={bodyStroke}
                strokeWidth="2.4"
              />
              <ellipse
                cx={isRaisedPaws ? '133' : '128'}
                cy={isRaisedPaws ? '118' : '132'}
                rx="11"
                ry="8.5"
                transform={isRaisedPaws ? 'rotate(32 133 118)' : 'rotate(-20 128 132)'}
                fill={bodyFill}
                stroke={bodyStroke}
                strokeWidth="2.4"
              />

              {/* Plush Head */}
              <ellipse
                cx="90"
                cy="84"
                rx="46"
                ry="38"
                fill={bodyFill}
                stroke={bodyStroke}
                strokeWidth="2.6"
              />
            </>
          );
        })()}

        {/* Calico Patch for Berry Kitty */}
        {giftId === 'berry-kitty' ? (
          <path
            d="M110 51 C124 54 134 65 135 76 C125 78 113 72 110 51 Z"
            fill="#FFD1A8"
            opacity="0.88"
          />
        ) : null}

        {/* Cream Muzzle for Bear & Puppy */}
        {giftId === 'pudding-bear' || giftId === 'cloud-puppy' ? (
          <ellipse cx="90" cy="95" rx="16" ry="11.5" fill="#FFFDF7" />
        ) : null}

        {/* Rosy Cheeks */}
        <ellipse cx="59" cy="91" rx="8.5" ry="5" fill="#FF94B8" opacity="0.62" className="plush-cheek-pulse" />
        <ellipse cx="121" cy="91" rx="8.5" ry="5" fill="#FF94B8" opacity="0.62" className="plush-cheek-pulse" />

        {/* Whiskers for Berry Kitty */}
        {giftId === 'berry-kitty' ? (
          <g stroke="#8E6C82" strokeWidth="1.8" strokeLinecap="round" opacity="0.7">
            <line x1="40" y1="86" x2="52" y2="88" />
            <line x1="39" y1="94" x2="52" y2="93" />
            <line x1="140" y1="86" x2="128" y2="88" />
            <line x1="141" y1="94" x2="128" y2="93" />
          </g>
        ) : null}

        {/* Eyes */}
        {renderEyes(72, 108, 81)}

        {/* Nose + Mouth */}
        <ellipse
          cx="90"
          cy="89.5"
          rx="4.2"
          ry="2.9"
          fill={giftId === 'pudding-bear' || giftId === 'cloud-puppy' ? '#4C3344' : '#FF7EA8'}
        />
        {renderMouth(90, 95.5)}

        {/* Neck Accessory */}
        {giftId === 'mochi-bunny' ? (
          <g className="plush-accessory-sway">
            <path d="M68 118 Q90 124 112 118" fill="none" stroke="#FF82AE" strokeWidth="4.5" strokeLinecap="round" />
            <polygon points="90,122 79,115 79,129" fill="#FF73A1" stroke="#FFFDF9" strokeWidth="1.3" />
            <polygon points="90,122 101,115 101,129" fill="#FF73A1" stroke="#FFFDF9" strokeWidth="1.3" />
            <circle cx="90" cy="122" r="4" fill="#FFE082" />
          </g>
        ) : null}

        {giftId === 'pudding-bear' ? (
          <g className="plush-accessory-sway">
            <polygon points="90,121 77,114 77,128" fill="#7CE8C1" stroke="#39A37E" strokeWidth="1.5" />
            <polygon points="90,121 103,114 103,128" fill="#7CE8C1" stroke="#39A37E" strokeWidth="1.5" />
            <circle cx="90" cy="121" r="4.2" fill="#B6F7E2" stroke="#39A37E" strokeWidth="1.2" />
          </g>
        ) : null}

        {giftId === 'berry-kitty' ? (
          <g className="plush-accessory-sway">
            <path d="M68 118 Q90 124 112 118" fill="none" stroke="#FF73A1" strokeWidth="4" strokeLinecap="round" />
            <circle cx="90" cy="125" r="6" fill="#FFE082" stroke="#D89D24" strokeWidth="1.5" />
            <line x1="87" y1="126" x2="93" y2="126" stroke="#9C6A0B" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        ) : null}

        {giftId === 'cloud-puppy' ? (
          <g className="plush-accessory-sway">
            <path d="M68 118 Q90 124 112 118" fill="none" stroke="#A78BFA" strokeWidth="4" strokeLinecap="round" />
            <path
              d="M92 121 A5.5 5.5 0 1 0 92 131 A4 4 0 1 1 92 121 Z"
              fill="#FFE082"
              stroke="#D89D24"
              strokeWidth="1.2"
            />
          </g>
        ) : null}

        {/* Extra Snack Prop held during 'nom' mood */}
        {mood === 'nom' ? (
          <g transform="translate(106, 98)">
            <rect x="0" y="8" width="22" height="14" rx="4" fill="#FFFDF9" stroke="#E69DB8" strokeWidth="1.8" />
            <path d="M0 13 H22" stroke="#FF8FB8" strokeWidth="3.5" />
            <circle cx="11" cy="5" r="5" fill="#FF5D8F" />
            <path d="M9 1 L13 1" stroke="#4BB885" strokeWidth="2" strokeLinecap="round" />
          </g>
        ) : null}

        {/* Floating Mini-Hearts on Happy Moods */}
        {mood === 'bliss' || mood === 'twirl' || mood === 'squished' ? (
          <g>
            <path
              d="M28 42 C24 38 20 34 20 30 C20 27.5 22 25.5 24.5 25.5 C26.3 25.5 27.5 26.8 28 28.2 C28.5 26.8 29.7 25.5 31.5 25.5 C34 25.5 36 27.5 36 30 C36 34 32 38 28 42 Z"
              fill="#FF7AA8"
            />
            <path
              d="M150 38 C147 35 144 32 144 29 C144 27.2 145.4 25.8 147.2 25.8 C148.4 25.8 149.4 26.7 150 27.8 C150.6 26.7 151.6 25.8 152.8 25.8 C154.6 25.8 156 27.2 156 29 C156 32 153 35 150 38 Z"
              fill="#FFB3CE"
            />
          </g>
        ) : null}
      </svg>
    </div>
  );
};
