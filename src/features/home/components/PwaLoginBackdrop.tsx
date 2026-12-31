import React from 'react';
import type { ColorThemeDefinition } from '../../../shared/theme/themes';

interface PwaLoginBackdropProps {
  theme: ColorThemeDefinition;
}

const STARS = [
  { x: 11, y: 8, r: 1.5, delay: '0s', dur: '3.2s' },
  { x: 24, y: 15, r: 1.1, delay: '0.8s', dur: '2.7s' },
  { x: 38, y: 7, r: 1.8, delay: '1.4s', dur: '3.8s' },
  { x: 64, y: 9, r: 1.4, delay: '0.4s', dur: '2.9s' },
  { x: 78, y: 14, r: 1.7, delay: '1.9s', dur: '3.5s' },
  { x: 89, y: 8, r: 1.2, delay: '1.1s', dur: '2.6s' },
  { x: 16, y: 26, r: 1.0, delay: '2.2s', dur: '3.4s' },
  { x: 85, y: 25, r: 1.3, delay: '0.6s', dur: '3.1s' },
  { x: 52, y: 5, r: 1.6, delay: '1.6s', dur: '4.0s' },
  { x: 31, y: 22, r: 1.0, delay: '2.5s', dur: '2.8s' },
  { x: 71, y: 21, r: 1.2, delay: '0.3s', dur: '3.6s' },
  { x: 93, y: 34, r: 1.1, delay: '1.2s', dur: '3.0s' },
] as const;

const MOTES = [
  { left: '10%', bottom: '18%', size: 6, delay: '0s', dur: '7.5s' },
  { left: '22%', bottom: '28%', size: 4, delay: '1.6s', dur: '8.8s' },
  { left: '78%', bottom: '22%', size: 5, delay: '0.9s', dur: '7.2s' },
  { left: '88%', bottom: '34%', size: 6, delay: '2.4s', dur: '9.2s' },
  { left: '14%', bottom: '56%', size: 4, delay: '3.1s', dur: '8.1s' },
  { left: '84%', bottom: '58%', size: 4, delay: '1.2s', dur: '7.9s' },
] as const;

/**
 * Creative, youth-friendly "Sky Quest Horizon" layered vector backdrop for PwaLoginView.
 * Automatically shifts mood across Light/Transparent (sunlit sky islands),
 * Dark Midnight (starlit aurora), and Halloween (enchanted harvest moon).
 */
export const PwaLoginBackdrop: React.FC<PwaLoginBackdropProps> = ({ theme }) => {
  const isDark = theme.isDark;
  const isHalloween = theme.id === 'halloween';
  const primary = theme.tokens.primary;
  const accent = theme.tokens.accent;
  const bg = theme.tokens.bg;

  const skyGradient = isHalloween
    ? 'linear-gradient(180deg, #0d0718 0%, #1d1035 36%, #2f184d 68%, #471d3f 100%)'
    : isDark
    ? 'linear-gradient(180deg, #060b18 0%, #0d1a33 38%, #102845 72%, #133650 100%)'
    : theme.id === 'sunset'
    ? 'linear-gradient(180deg, #fff1e4 0%, #fde1cc 42%, #fbd2b6 76%, #fff6ee 100%)'
    : theme.id === 'rose'
    ? 'linear-gradient(180deg, #fff0f6 0%, #fce1ee 44%, #f7d5ea 78%, #fef7fa 100%)'
    : theme.id === 'forest'
    ? 'linear-gradient(180deg, #e7f8ef 0%, #d4f1e1 44%, #e5f7ec 78%, #f4faf6 100%)'
    : theme.id === 'aurora'
    ? 'linear-gradient(180deg, #efeafd 0%, #e1d8fb 42%, #d8f4ee 78%, #f6f4fc 100%)'
    : theme.id === 'classic'
    ? 'linear-gradient(180deg, #fbf3e6 0%, #f5e6d0 44%, #f8ece0 78%, #fcf8f2 100%)'
    : `linear-gradient(180deg, #cfe8ff 0%, #e1f1ff 38%, #eaf7ff 70%, ${bg} 100%)`;

  const mountainFar = isHalloween
    ? '#23133b'
    : isDark
    ? '#0c1b33'
    : 'color-mix(in srgb, var(--cb-primary) 18%, var(--cb-bg))';
  const mountainMid = isHalloween
    ? '#2d184a'
    : isDark
    ? '#112543'
    : 'color-mix(in srgb, var(--cb-primary) 28%, var(--cb-bg))';
  const mountainNear = isHalloween
    ? '#190e2c'
    : isDark
    ? '#0a162a'
    : 'color-mix(in srgb, var(--cb-accent) 20%, var(--cb-surface))';

  const islandRock = isHalloween
    ? '#3a225c'
    : isDark
    ? '#1d3252'
    : 'color-mix(in srgb, var(--cb-primary) 34%, #64748b)';
  const islandRockDark = isHalloween
    ? '#25143d'
    : isDark
    ? '#13223b'
    : 'color-mix(in srgb, var(--cb-primary) 46%, #334155)';
  const islandGrass = isHalloween
    ? '#f97316'
    : isDark
    ? '#14b8a6'
    : primary;
  const islandCanopy = isHalloween
    ? '#a855f7'
    : isDark
    ? '#22d3ee'
    : accent;

  const cloudFill = isHalloween
    ? 'rgba(192, 132, 252, 0.14)'
    : isDark
    ? 'rgba(125, 211, 252, 0.11)'
    : 'rgba(255, 255, 255, 0.72)';

  const moteColor = isHalloween
    ? '#fdba74'
    : isDark
    ? '#67e8f9'
    : '#ffffff';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
      style={{ background: skyGradient }}
    >
      {/* Atmospheric Radiant Orbs & Aurora Glow */}
      <div
        className="pwa-aurora-drift absolute -top-24 left-1/2 h-[340px] w-[520px] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background: isHalloween
            ? 'radial-gradient(circle, rgba(249,115,22,0.32) 0%, rgba(168,85,247,0.22) 48%, transparent 74%)'
            : isDark
            ? `radial-gradient(circle, ${accent}40 0%, ${primary}2e 45%, transparent 74%)`
            : `radial-gradient(circle, rgba(255,255,255,0.92) 0%, ${accent}38 45%, transparent 75%)`,
        }}
      />

      <div
        className="pwa-aurora-drift absolute top-[26%] -left-24 h-72 w-72 rounded-full blur-3xl"
        style={{
          animationDelay: '-4s',
          background: isHalloween
            ? 'radial-gradient(circle, rgba(168,85,247,0.28) 0%, transparent 70%)'
            : isDark
            ? `radial-gradient(circle, ${primary}33 0%, transparent 70%)`
            : `radial-gradient(circle, ${primary}28 0%, transparent 70%)`,
        }}
      />

      <div
        className="pwa-aurora-drift absolute top-[34%] -right-24 h-80 w-80 rounded-full blur-3xl"
        style={{
          animationDelay: '-7s',
          background: isHalloween
            ? 'radial-gradient(circle, rgba(249,115,22,0.24) 0%, transparent 70%)'
            : isDark
            ? `radial-gradient(circle, ${accent}2e 0%, transparent 70%)`
            : `radial-gradient(circle, ${accent}2e 0%, transparent 70%)`,
        }}
      />

      {/* Dark / Halloween Flowing Aurora Borealis Ribbons */}
      {isDark && (
        <svg
          viewBox="0 0 430 340"
          preserveAspectRatio="none"
          className="pwa-aurora-drift absolute inset-x-0 top-0 h-[44vh] w-full opacity-75"
        >
          <defs>
            <linearGradient id="pwaAuroraGradA" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={primary} stopOpacity="0" />
              <stop offset="35%" stopColor={primary} stopOpacity="0.45" />
              <stop offset="68%" stopColor={accent} stopOpacity="0.38" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="pwaAuroraGradB" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accent} stopOpacity="0" />
              <stop offset="50%" stopColor={isHalloween ? '#fb923c' : '#38bdf8'} stopOpacity="0.3" />
              <stop offset="100%" stopColor={primary} stopOpacity="0" />
            </linearGradient>
            <filter id="pwaAuroraBlur">
              <feGaussianBlur stdDeviation="12" />
            </filter>
          </defs>
          <path
            d="M -20 115 Q 95 45 215 95 T 450 65 L 450 140 Q 320 175 215 130 T -20 165 Z"
            fill="url(#pwaAuroraGradA)"
            filter="url(#pwaAuroraBlur)"
          />
          <path
            d="M -20 170 Q 130 120 260 155 T 450 125 L 450 190 Q 310 215 200 185 T -20 210 Z"
            fill="url(#pwaAuroraGradB)"
            filter="url(#pwaAuroraBlur)"
          />
        </svg>
      )}

      {/* Upper Sky: Celestial Compass Halo, Constellation Arcs, Moon/Sun & Soaring Owl */}
      <svg
        viewBox="0 0 430 340"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 h-[48vh] w-full"
      >
        <defs>
          <radialGradient id="pwaCelestialHalo" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isHalloween ? '#fde68a' : isDark ? '#e0f2fe' : '#ffffff'}
              stopOpacity={isDark ? '0.92' : '0.95'}
            />
            <stop
              offset="45%"
              stopColor={isHalloween ? '#f97316' : isDark ? accent : '#fde68a'}
              stopOpacity={isDark ? '0.32' : '0.38'}
            />
            <stop offset="100%" stopColor={primary} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Twinkling Starfield & Constellation Lines */}
        <g opacity={isDark ? 0.92 : 0.45}>
          <path
            d="M 48 52 L 104 34 L 164 46 M 275 38 L 336 56 L 382 32"
            fill="none"
            stroke={isDark ? '#bae6fd' : primary}
            strokeWidth="0.7"
            strokeDasharray="2 4"
            opacity="0.45"
          />
          {STARS.map((s, idx) => (
            <circle
              key={idx}
              cx={`${s.x}%`}
              cy={`${s.y}%`}
              r={s.r}
              fill={isHalloween && idx % 3 === 0 ? '#fdba74' : isDark ? '#e0f2fe' : '#ffffff'}
              className="pwa-twinkle"
              style={{
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </g>

        {/* Celestial Sun / Harvest Moon Orb */}
        <g transform="translate(342, 74)">
          <circle cx="0" cy="0" r="54" fill="url(#pwaCelestialHalo)" />
          {isHalloween ? (
            <circle cx="0" cy="0" r="22" fill="#fed7aa" opacity="0.92" />
          ) : isDark ? (
            <>
              <circle cx="0" cy="0" r="17" fill="#e0f2fe" opacity="0.9" />
              <circle cx="7" cy="-4" r="15" fill="#0d1a33" />
            </>
          ) : (
            <circle cx="0" cy="0" r="19" fill="#fffbeb" opacity="0.95" />
          )}
        </g>

        {/* Delicate Rotating Compass Rings Behind Center Brand Emblem */}
        <g transform="translate(215, 118)" opacity={isDark ? 0.34 : 0.28}>
          <g className="pwa-compass-spin">
            <circle
              cx="0"
              cy="0"
              r="76"
              fill="none"
              stroke={isDark ? accent : primary}
              strokeWidth="1"
              strokeDasharray="4 7"
            />
            <circle
              cx="0"
              cy="0"
              r="108"
              fill="none"
              stroke={isDark ? '#e0f2fe' : primary}
              strokeWidth="0.75"
              strokeDasharray="2 10"
            />
            {/* 4 Cardinal Compass Ticks */}
            <path
              d="M 0 -84 L 0 -68 M 0 68 L 0 84 M -84 0 L -68 0 M 68 0 L 84 0"
              stroke={isDark ? '#67e8f9' : primary}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* Dotted Stardust Flight Trail + Soaring Owl Silhouette */}
        <path
          d="M -10 150 Q 95 68 205 112 T 445 86"
          fill="none"
          stroke={isDark ? '#67e8f9' : primary}
          strokeWidth="1.35"
          strokeDasharray="3 6"
          opacity={isDark ? 0.42 : 0.34}
        />
        <g className="pwa-owl-soar" transform="translate(76, 86)">
          <path
            d="M -18 4 Q -9 -9 0 -2 Q 9 -9 18 4 Q 9 -1 0 3 Q -9 -1 -18 4 Z"
            fill={isHalloween ? '#fed7aa' : isDark ? '#bae6fd' : primary}
            opacity={isDark ? 0.85 : 0.72}
          />
          <circle
            cx="0"
            cy="-2"
            r="2.4"
            fill={isHalloween ? '#fdba74' : isDark ? '#ffffff' : accent}
            opacity="0.9"
          />
        </g>
      </svg>

      {/* Left Floating Sky Island (Echoing Skill Academy) */}
      <svg
        viewBox="0 0 180 180"
        className="pwa-float-a absolute top-[22%] -left-10 h-36 w-36 opacity-85 sm:left-4 sm:h-44 sm:w-44 lg:left-[8%] lg:h-52 lg:w-52"
      >
        {/* Soft Waterfall Mist Ribbon */}
        <path
          d="M 114 78 Q 118 112 110 150"
          fill="none"
          stroke={isDark ? '#67e8f9' : '#ffffff'}
          strokeWidth="5"
          strokeLinecap="round"
          opacity={isDark ? 0.38 : 0.65}
        />
        {/* Tapered Floating Island Rock Underbelly */}
        <path
          d="M 28 74 L 146 74 L 122 114 L 94 146 L 68 116 L 44 102 Z"
          fill={islandRock}
        />
        <path
          d="M 88 74 L 146 74 L 122 114 L 94 146 Z"
          fill={islandRockDark}
          opacity="0.58"
        />
        {/* Lush Top Turf Cap */}
        <ellipse cx="87" cy="74" rx="60" ry="12" fill={islandGrass} />
        {/* Stylized Trees & Glowing Beacon Lantern */}
        <circle cx="56" cy="56" r="14" fill={islandCanopy} opacity="0.9" />
        <circle cx="74" cy="50" r="18" fill={islandGrass} />
        <circle cx="102" cy="58" r="12" fill={islandCanopy} opacity="0.85" />
        {/* Glowing Quest Lantern */}
        <circle
          cx="124"
          cy="56"
          r="9"
          fill={isHalloween ? '#fb923c' : '#fde68a'}
          opacity="0.35"
        />
        <circle
          cx="124"
          cy="56"
          r="3.2"
          fill={isHalloween ? '#fed7aa' : '#fef9c3'}
        />
        {/* Tiny Floating Pebble */}
        <polygon points="46,126 56,124 51,134" fill={islandRock} opacity="0.75" />
      </svg>

      {/* Right Floating Sky Island */}
      <svg
        viewBox="0 0 180 180"
        className="pwa-float-b absolute top-[46%] -right-12 h-36 w-36 opacity-80 sm:right-4 sm:h-44 sm:w-44 lg:right-[8%] lg:h-52 lg:w-52"
      >
        <path
          d="M 36 74 L 148 74 L 128 106 L 92 142 L 62 108 Z"
          fill={islandRock}
        />
        <path
          d="M 92 74 L 148 74 L 128 106 L 92 142 Z"
          fill={islandRockDark}
          opacity="0.55"
        />
        <ellipse cx="92" cy="74" rx="56" ry="11" fill={islandGrass} />
        <circle cx="116" cy="52" r="16" fill={islandCanopy} opacity="0.88" />
        <circle cx="94" cy="58" r="13" fill={islandGrass} />
        {/* Mini Crystal Spire */}
        <polygon
          points="66,40 73,66 59,66"
          fill={isHalloween ? '#c084fc' : '#67e8f9'}
          opacity="0.9"
        />
        <circle
          cx="66"
          cy="48"
          r="10"
          fill={isHalloween ? '#c084fc' : '#67e8f9'}
          opacity="0.28"
        />
        <polygon points="134,118 142,116 138,125" fill={islandRock} opacity="0.75" />
      </svg>

      {/* Soft Drifting Mid-Sky Cloud Ribbons */}
      <svg
        viewBox="0 0 600 120"
        preserveAspectRatio="none"
        className="pwa-cloud-slow absolute bottom-[15%] left-0 h-24 w-[125%] max-w-none"
      >
        <path
          d="M 0 92 Q 55 56 120 76 Q 175 40 245 72 Q 310 54 375 78 Q 450 42 520 74 Q 565 60 600 84 L 600 120 L 0 120 Z"
          fill={cloudFill}
        />
      </svg>

      {/* Layered Horizon Mountains Anchoring the Bottom */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[28vh] min-h-[170px] w-full"
      >
        <path
          d="M 0 190 L 180 118 L 360 176 L 590 96 L 820 172 L 1060 106 L 1280 168 L 1440 126 L 1440 320 L 0 320 Z"
          fill={mountainFar}
          opacity={isDark ? 0.78 : 0.65}
        />
        <path
          d="M 0 232 Q 210 154 440 218 T 940 202 T 1440 220 L 1440 320 L 0 320 Z"
          fill={mountainMid}
          opacity={isDark ? 0.85 : 0.58}
        />
        <path
          d="M 0 264 Q 320 224 720 262 T 1440 248 L 1440 320 L 0 320 Z"
          fill={mountainNear}
          opacity={isDark ? 0.92 : 0.78}
        />
      </svg>

      {/* Subtle Rising Stardust / Sunbeam Motes */}
      {MOTES.map((mote, idx) => (
        <span
          key={idx}
          className="pwa-mote-rise absolute rounded-full"
          style={{
            left: mote.left,
            bottom: mote.bottom,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            backgroundColor: moteColor,
            boxShadow: `0 0 10px ${moteColor}`,
            opacity: isDark ? 0.55 : 0.65,
            animationDelay: mote.delay,
            animationDuration: mote.dur,
          }}
        />
      ))}
    </div>
  );
};
