import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  Check,
  Compass,
  Lock,
  Map,
  Sparkles,
} from 'lucide-react';
import type {
  RpgUnlockSnapshot,
  StageUnlockState,
} from '../game/progressionEngine';
import type { ColorThemeId } from '../theme/themes';
import { getColorTheme } from '../theme/themes';
import type { ECRStageId, NavSectionId } from '../types/ecr';
import { soundEngine } from '../utils/soundEngine';

interface LockedZoneGateProps {
  gate: StageUnlockState;
  targetStage: StageUnlockState | null;
  unlocks: RpgUnlockSnapshot;
  colorTheme: ColorThemeId;
  soundEnabled: boolean;
  onNavigate: (section: NavSectionId) => void;
}

const ZONE_PREVIEWS: Record<
  ECRStageId,
  {
    napStatus: string;
    icon: React.ComponentType<{ className?: string }>;
    perks: string[];
  }
> = {
  discovery: {
    napStatus: 'Origin Camp · Open Now',
    icon: Sparkles,
    perks: [
      'Share hobbies, subjects & dreams in your own words',
      'Explore the 3D Emotional Mindscape sanctuary',
      'Unlock personalized starter career matches',
    ],
  },
  diagnosis: {
    napStatus: 'Taking a Beach Nap Until Zone 1 Finishes',
    icon: Compass,
    perks: [
      'Explore your interactive 3D Career Village',
      'Try bite-sized hands-on career mini-quests',
      'Pick 1–2 Primary Career Paths matched to your voice',
    ],
  },
  curriculum: {
    napStatus: 'Snoozing by the Shore Until Your Path Is Picked',
    icon: BookOpenCheck,
    perks: [
      'Follow a living 12-month skill quest plan (Q1 → Q4)',
      'Play self-check quizzes, reflections & side projects',
      'Get clear high school subject power-up guidance',
    ],
  },
  checkins: {
    napStatus: 'Resting on the Beach Bench Until Zone 1 Wraps',
    icon: CalendarClock,
    perks: [
      'Log quick stress-free Mood & Confidence Pulse checks',
      'Book calm 30-minute mentor check-in sessions',
      'Track your living roadmap evolution over time',
    ],
  },
  graduation: {
    napStatus: 'Catching Zzz’s Until You Hit Level 5',
    icon: Award,
    perks: [
      'Admire your unlocked badges in the 3D Trophy Vault',
      'Generate & print your personalized student Career CV',
      'Browse matched bursaries, degrees & internships',
    ],
  },
};

const JOURNEY_STEPS: { id: ECRStageId; num: number; label: string }[] = [
  { id: 'discovery', num: 1, label: 'About Me' },
  { id: 'diagnosis', num: 2, label: 'Explorer' },
  { id: 'curriculum', num: 3, label: 'Plan' },
  { id: 'checkins', num: 4, label: 'Mentor' },
  { id: 'graduation', num: 5, label: 'Trophies' },
];

export const LockedZoneGate: React.FC<LockedZoneGateProps> = ({
  gate,
  targetStage,
  unlocks,
  colorTheme,
  soundEnabled,
  onNavigate,
}) => {
  const [birdAwake, setBirdAwake] = useState(false);
  const wakeTimerRef = useRef<number | null>(null);

  const theme = getColorTheme(colorTheme);
  const isDark = theme.isDark;
  const isHalloween = theme.id === 'halloween';
  const preview = ZONE_PREVIEWS[gate.stageId];
  const PreviewIcon = preview.icon;

  useEffect(() => {
    return () => {
      if (wakeTimerRef.current) {
        window.clearTimeout(wakeTimerRef.current);
      }
    };
  }, []);

  const handleTapBird = () => {
    soundEngine.click(soundEnabled);
    setBirdAwake(true);
    if (wakeTimerRef.current) {
      window.clearTimeout(wakeTimerRef.current);
    }
    wakeTimerRef.current = window.setTimeout(() => {
      setBirdAwake(false);
    }, 2400);
  };

  // Theme-adapted beach palette
  const skyTop = isHalloween
    ? '#160d2a'
    : isDark
    ? '#0a1428'
    : '#5cc8f7';
  const skyMid = isHalloween
    ? '#2b1647'
    : isDark
    ? '#142646'
    : '#a5e1fb';
  const skyHorizon = isHalloween
    ? '#5a284e'
    : isDark
    ? '#1c3b5c'
    : '#fef0c7';

  const oceanBack = isHalloween
    ? '#221840'
    : isDark
    ? '#0e3554'
    : '#0ea5e9';
  const oceanFront = isHalloween
    ? '#2e2152'
    : isDark
    ? '#124e6e'
    : '#38bdf8';
  const seafoam = isHalloween
    ? 'rgba(253, 186, 116, 0.35)'
    : isDark
    ? 'rgba(125, 211, 252, 0.36)'
    : 'rgba(255, 255, 255, 0.72)';

  const sandTop = isHalloween
    ? '#4a3538'
    : isDark
    ? '#3d3935'
    : '#fde68a';
  const sandBottom = isHalloween
    ? '#332229'
    : isDark
    ? '#292727'
    : '#f6c86b';

  const woodMain = isDark ? '#7c4f31' : '#a16236';
  const woodDark = isDark ? '#54331d' : '#784421';
  const woodHighlight = isDark ? '#9e6843' : '#c7834e';

  const palmLeafMain = isHalloween
    ? '#2d5a47'
    : isDark
    ? '#16654a'
    : '#16a34a';
  const palmLeafLight = isHalloween
    ? '#3f7a5e'
    : isDark
    ? '#228b63'
    : '#22c55e';

  return (
    <div className="flex min-h-[calc(100dvh-140px)] w-full items-center justify-center py-2 sm:py-4">
      <section className="hud-panel w-full overflow-hidden rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)] shadow-md">
        {/* Full-Width Cartoony Beach-Bench Sleeping Bird Scene */}
        <div className="relative overflow-hidden border-b border-[var(--cb-border)]">
          {/* Top-left floating nap badge */}
          <div className="pointer-events-none absolute left-5 top-5 z-10 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/55 px-3 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
              <Lock className="h-3 w-3 text-amber-300" />
              {gate.zoneName}
            </span>
            <span className="hidden rounded-full border border-white/20 bg-slate-950/45 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md sm:inline-flex">
              {birdAwake ? 'Hoo! Awake for a peek!' : 'Tap the napping owl!'}
            </span>
          </div>

          <svg
            viewBox="0 0 920 320"
            className="block h-[240px] w-full select-none sm:h-[320px] md:h-[380px] xl:h-[430px]"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Cartoon little owl catching Zzz's on a wooden bench at the beach while this quest zone awaits unlock"
          >
            <defs>
              <linearGradient id="cbBeachSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={skyTop} />
                <stop offset="58%" stopColor={skyMid} />
                <stop offset="100%" stopColor={skyHorizon} />
              </linearGradient>

              <linearGradient id="cbBeachSand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={sandTop} />
                <stop offset="100%" stopColor={sandBottom} />
              </linearGradient>

              <radialGradient id="cbCelestialGlow" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={isDark ? (isHalloween ? '#fb923c' : '#fef08a') : '#fef08a'}
                  stopOpacity="0.6"
                />
                <stop
                  offset="100%"
                  stopColor={isDark ? (isHalloween ? '#fb923c' : '#38bdf8') : '#fde047'}
                  stopOpacity="0"
                />
              </radialGradient>

              <radialGradient id="cbLanternGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fde047" stopOpacity="0.72" />
                <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Sky Backdrop */}
            <rect x="0" y="0" width="920" height="225" fill="url(#cbBeachSky)" />

            {/* Subtle Theme Horizon Glow */}
            <ellipse
              cx="460"
              cy="176"
              rx="340"
              ry="42"
              fill="var(--cb-primary)"
              opacity={isDark ? 0.16 : 0.1}
            />

            {/* Day: Sun & Fluffy Clouds | Dark/Halloween: Crescent Moon & Twinkling Stars */}
            {isDark ? (
              <g>
                {/* Twinkling cartoon stars */}
                {[
                  { x: 110, y: 42, r: 2.6, d: '0s' },
                  { x: 245, y: 32, r: 2.1, d: '0.6s' },
                  { x: 350, y: 58, r: 2.9, d: '1.2s' },
                  { x: 468, y: 28, r: 2.2, d: '0.4s' },
                  { x: 580, y: 50, r: 2.8, d: '1.7s' },
                  { x: 665, y: 34, r: 2.0, d: '0.9s' },
                  { x: 838, y: 52, r: 2.5, d: '1.5s' },
                  { x: 295, y: 96, r: 1.9, d: '2.1s' },
                  { x: 620, y: 98, r: 2.2, d: '1.1s' },
                ].map((s, idx) => (
                  <circle
                    key={idx}
                    cx={s.x}
                    cy={s.y}
                    r={s.r}
                    fill={isHalloween && idx % 2 === 0 ? '#fdba74' : '#fef9c3'}
                    className="beach-star-twinkle"
                    style={{ animationDelay: s.d }}
                  />
                ))}

                {/* Crescent Moon */}
                <g className="beach-sun-pulse">
                  <circle cx="755" cy="68" r="56" fill="url(#cbCelestialGlow)" />
                  <path
                    d="M 762 39 A 28 28 0 1 0 781 84 A 22 22 0 1 1 762 39 Z"
                    fill={isHalloween ? '#fdba74' : '#fef3c7'}
                  />
                </g>
              </g>
            ) : (
              <g>
                {/* Warm Cartoon Sun */}
                <g className="beach-sun-pulse">
                  <circle cx="758" cy="68" r="64" fill="url(#cbCelestialGlow)" />
                  <circle cx="758" cy="68" r="28" fill="#fde047" />
                  <circle cx="752" cy="62" r="22" fill="#fef08a" opacity="0.7" />
                </g>

                {/* Drifting Puffy Clouds */}
                <g className="beach-cloud-drift" opacity="0.92">
                  <ellipse cx="268" cy="64" rx="34" ry="15" fill="#ffffff" />
                  <circle cx="250" cy="56" r="16" fill="#ffffff" />
                  <circle cx="274" cy="50" r="20" fill="#ffffff" />
                  <circle cx="295" cy="60" r="13" fill="#ffffff" />
                </g>
                <g
                  className="beach-cloud-drift"
                  style={{ animationDelay: '-4s' }}
                  opacity="0.86"
                >
                  <ellipse cx="568" cy="54" rx="30" ry="13" fill="#ffffff" />
                  <circle cx="552" cy="48" r="14" fill="#ffffff" />
                  <circle cx="574" cy="43" r="17" fill="#ffffff" />
                  <circle cx="592" cy="52" r="11" fill="#ffffff" />
                </g>
              </g>
            )}

            {/* Distant Tiny Sailboat */}
            <g transform="translate(652, 152)" opacity={isDark ? 0.72 : 0.92}>
              <path d="M 0 18 L 28 18 L 23 24 L 5 24 Z" fill={woodDark} />
              <path d="M 14 1 L 14 17 L 26 17 Z" fill="var(--cb-primary)" />
              <path d="M 12 4 L 12 17 L 3 17 Z" fill="#fffbeb" />
            </g>

            {/* Ocean Base */}
            <rect x="0" y="172" width="920" height="62" fill={oceanBack} />

            {/* Rolling Cartoon Waves (Back Layer) */}
            <g className="beach-wave-2">
              <path
                d="M -40 186 Q 10 176 60 186 T 160 186 T 260 186 T 360 186 T 460 186 T 560 186 T 660 186 T 760 186 T 860 186 T 960 186 L 960 236 L -40 236 Z"
                fill={oceanFront}
              />
              <path
                d="M -40 186 Q 10 176 60 186 T 160 186 T 260 186 T 360 186 T 460 186 T 560 186 T 660 186 T 760 186 T 860 186 T 960 186"
                fill="none"
                stroke={seafoam}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>

            {/* Rolling Cartoon Waves (Front Shoreline Foam) */}
            <g className="beach-wave-1">
              <path
                d="M -40 206 Q 20 197 80 206 T 200 206 T 320 206 T 440 206 T 560 206 T 680 206 T 800 206 T 960 206"
                fill="none"
                stroke={seafoam}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </g>

            {/* Curved Sandy Beach Shore */}
            <path
              d="M 0 222 Q 240 206 470 218 T 920 214 L 920 320 L 0 320 Z"
              fill="url(#cbBeachSand)"
            />
            {/* Soft Sand Contour Highlight */}
            <path
              d="M 0 242 Q 250 226 480 238 T 920 232"
              fill="none"
              stroke="#ffffff"
              strokeOpacity={isDark ? 0.08 : 0.35}
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Left Cartoon Palm Tree */}
            <g>
              {/* Sand shadow */}
              <ellipse
                cx="132"
                cy="292"
                rx="48"
                ry="8"
                fill="#000000"
                opacity={isDark ? 0.32 : 0.14}
              />
              {/* Curved Trunk */}
              <path
                d="M 118 292 Q 112 212 156 118 L 166 122 Q 130 214 140 292 Z"
                fill={woodMain}
                stroke={woodDark}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Trunk rings */}
              <path d="M 121 262 Q 130 258 138 263" stroke={woodDark} strokeWidth="2" fill="none" />
              <path d="M 124 232 Q 133 228 140 233" stroke={woodDark} strokeWidth="2" fill="none" />
              <path d="M 129 202 Q 138 198 144 203" stroke={woodDark} strokeWidth="2" fill="none" />
              <path d="M 136 172 Q 145 168 151 173" stroke={woodDark} strokeWidth="2" fill="none" />
              <path d="M 145 144 Q 153 141 159 145" stroke={woodDark} strokeWidth="2" fill="none" />

              {/* Swaying Palm Fronds + Coconuts */}
              <g className="beach-palm-sway">
                <path
                  d="M 158 118 Q 108 82 54 110 Q 98 112 158 122 Z"
                  fill={palmLeafMain}
                />
                <path
                  d="M 158 118 Q 116 62 72 64 Q 116 86 158 118 Z"
                  fill={palmLeafLight}
                />
                <path
                  d="M 160 118 Q 176 58 228 66 Q 190 88 160 118 Z"
                  fill={palmLeafLight}
                />
                <path
                  d="M 160 118 Q 212 88 260 120 Q 208 114 160 122 Z"
                  fill={palmLeafMain}
                />
                <path
                  d="M 158 120 Q 132 132 106 168 Q 140 144 160 124 Z"
                  fill={palmLeafMain}
                />
                <path
                  d="M 160 120 Q 196 134 222 170 Q 186 146 160 124 Z"
                  fill={palmLeafLight}
                />
                {/* Coconuts */}
                <circle cx="151" cy="127" r="7" fill={woodDark} />
                <circle cx="164" cy="129" r="7.5" fill={woodMain} />
                <circle cx="157" cy="135" r="6.5" fill={woodDark} />
              </g>
            </g>

            {/* Right Striped Beach Umbrella (Theme-Synced Primary Stripes) */}
            <g transform="translate(748, 178)">
              <ellipse
                cx="6"
                cy="108"
                rx="42"
                ry="8"
                fill="#000000"
                opacity={isDark ? 0.34 : 0.14}
              />
              {/* Tilted Pole */}
              <line
                x1="12"
                y1="-14"
                x2="-6"
                y2="108"
                stroke="#e2e8f0"
                strokeWidth="6"
                strokeLinecap="round"
              />
              {/* Umbrella Canopy */}
              <g transform="rotate(9 10 -6)">
                <path
                  d="M -68 18 Q 10 -48 88 18 Q 62 6 38 18 Q 10 6 -18 18 Q -42 6 -68 18 Z"
                  fill="var(--cb-primary)"
                  stroke={isDark ? '#0f172a' : '#ffffff'}
                  strokeWidth="2"
                />
                <path
                  d="M -22 14 Q 10 -44 42 14 Q 10 4 -22 14 Z"
                  fill="#fffbeb"
                  opacity="0.95"
                />
                <circle cx="10" cy="-16" r="5" fill="#f59e0b" />
              </g>
            </g>

            {/* Cute Beach Lantern Post Next to Bench */}
            <g transform="translate(606, 206)">
              <rect x="0" y="0" width="8" height="68" rx="3" fill={woodDark} />
              <rect x="-12" y="4" width="22" height="5" rx="2.5" fill={woodDark} />
              <line x1="-8" y1="9" x2="-8" y2="16" stroke={woodDark} strokeWidth="2" />
              {/* Lantern */}
              {isDark && <circle cx="-8" cy="24" r="30" fill="url(#cbLanternGlow)" />}
              <rect
                x="-15"
                y="16"
                width="14"
                height="16"
                rx="4"
                fill={isDark ? '#fde047' : '#fef3c7'}
                stroke={woodDark}
                strokeWidth="2"
              />
              <path d="M -17 16 L -8 10 L 1 16 Z" fill={woodDark} />
            </g>

            {/* Cute Starfish & Seashell in Sand */}
            <g transform="translate(242, 276) rotate(-14)">
              <path
                d="M 0 -12 L 3.5 -3.5 L 12 -3.5 L 5 2 L 8 11 L 0 5.5 L -8 11 L -5 2 L -12 -3.5 L -3.5 -3.5 Z"
                fill="#fb7185"
                stroke="#be123c"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </g>
            <g transform="translate(658, 288) rotate(12)">
              <path
                d="M -11 6 Q 0 -12 11 6 Z"
                fill="#fde68a"
                stroke="#b45309"
                strokeWidth="1.5"
              />
              <line x1="0" y1="-4" x2="0" y2="6" stroke="#b45309" strokeWidth="1.2" />
              <line x1="-5" y1="-1" x2="-4" y2="6" stroke="#b45309" strokeWidth="1.2" />
              <line x1="5" y1="-1" x2="4" y2="6" stroke="#b45309" strokeWidth="1.2" />
            </g>

            {/* ============== CENTERPIECE: WOODEN BEACH BENCH + SLEEPING BIRD ============== */}
            <g>
              {/* Soft Ground Shadow */}
              <ellipse
                cx="450"
                cy="274"
                rx="132"
                ry="13"
                fill="#000000"
                opacity={isDark ? 0.4 : 0.16}
              />

              {/* Bench Back Supports */}
              <rect x="356" y="178" width="10" height="94" rx="4" fill={woodDark} />
              <rect x="534" y="178" width="10" height="94" rx="4" fill={woodDark} />

              {/* Bench Backrest Wooden Slats */}
              <rect
                x="338"
                y="182"
                width="224"
                height="16"
                rx="6"
                fill={woodMain}
                stroke={woodDark}
                strokeWidth="2.5"
              />
              <line x1="354" y1="187" x2="430" y2="187" stroke={woodHighlight} strokeWidth="2" strokeLinecap="round" opacity="0.65" />

              <rect
                x="338"
                y="204"
                width="224"
                height="16"
                rx="6"
                fill={woodMain}
                stroke={woodDark}
                strokeWidth="2.5"
              />
              <line x1="470" y1="209" x2="546" y2="209" stroke={woodHighlight} strokeWidth="2" strokeLinecap="round" opacity="0.65" />

              {/* Bench Bolt Rivets */}
              {[361, 539].map((bx) => (
                <g key={bx}>
                  <circle cx={bx} cy="190" r="2.6" fill="#cbd5e1" />
                  <circle cx={bx} cy="212" r="2.6" fill="#cbd5e1" />
                </g>
              ))}

              {/* Cozy Striped Beach Pillow on Left Side of Bench */}
              <g transform="translate(384, 219) rotate(-14)">
                <rect
                  x="-22"
                  y="-16"
                  width="44"
                  height="32"
                  rx="11"
                  fill="var(--cb-primary)"
                  stroke={woodDark}
                  strokeWidth="2.2"
                />
                <line x1="-10" y1="-15" x2="-10" y2="15" stroke="#fffbeb" strokeWidth="5" opacity="0.85" />
                <line x1="8" y1="-15" x2="8" y2="15" stroke="#fffbeb" strokeWidth="5" opacity="0.85" />
              </g>

              {/* Bench Seat Plank */}
              <rect
                x="330"
                y="230"
                width="240"
                height="16"
                rx="6"
                fill={woodHighlight}
                stroke={woodDark}
                strokeWidth="2.5"
              />

              {/* Front Bench Legs + Curved Armrests */}
              <rect x="346" y="244" width="11" height="30" rx="4" fill={woodDark} />
              <rect x="543" y="244" width="11" height="30" rx="4" fill={woodDark} />
              <path
                d="M 332 232 L 332 212 Q 332 204 342 204 L 362 204"
                fill="none"
                stroke={woodDark}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M 568 232 L 568 212 Q 568 204 558 204 L 538 204"
                fill="none"
                stroke={woodDark}
                strokeWidth="7"
                strokeLinecap="round"
              />

              {/* ============== CARTOONY LITTLE OWL CATCHING ZZZ'S ============== */}
              <g
                onClick={handleTapBird}
                role="button"
                tabIndex={0}
                aria-label="Tap the sleeping owl on the beach bench"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTapBird();
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <g className={birdAwake ? '' : 'beach-bird-breathe'}>
                  {/* Cute Little Feet Perched on Bench Edge */}
                  <g fill="#f59e0b" stroke="#92400e" strokeWidth="1.6">
                    <ellipse cx="436" cy="234" rx="8" ry="4.5" />
                    <ellipse cx="464" cy="234" rx="8" ry="4.5" />
                  </g>

                  {/* Plump Cartoon Owl Body */}
                  <ellipse
                    cx="450"
                    cy="202"
                    rx="39"
                    ry="34"
                    fill="#9a6b47"
                    stroke="#4a2e19"
                    strokeWidth="2.8"
                  />

                  {/* Creamy Soft Belly */}
                  <ellipse cx="450" cy="209" rx="25" ry="22" fill="#fef3c7" />
                  {/* Cute Scallop Belly Feathers */}
                  <path
                    d="M 437 204 Q 441 209 445 204 M 449 204 Q 453 209 457 204 M 442 214 Q 446 219 450 214 M 454 214 Q 458 219 462 214"
                    fill="none"
                    stroke="#d4a373"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />

                  {/* Cozy Tucked Wings */}
                  <path
                    d={
                      birdAwake
                        ? 'M 414 196 Q 394 184 402 212 Q 412 222 422 212 Z'
                        : 'M 414 196 Q 402 212 414 226 Q 424 222 424 206 Z'
                    }
                    fill="#7c5233"
                    stroke="#4a2e19"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d={
                      birdAwake
                        ? 'M 486 196 Q 506 184 498 212 Q 488 222 478 212 Z'
                        : 'M 486 196 Q 498 212 486 226 Q 476 222 476 206 Z'
                    }
                    fill="#7c5233"
                    stroke="#4a2e19"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />

                  {/* Sleepy Bobbing Cartoon Owl Head */}
                  <g className={birdAwake ? '' : 'beach-head-nod'}>
                    {/* Ear Tufts */}
                    <path
                      d="M 424 152 L 414 134 L 438 145 Z"
                      fill="#7c5233"
                      stroke="#4a2e19"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 476 152 L 486 134 L 462 145 Z"
                      fill="#7c5233"
                      stroke="#4a2e19"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />

                    {/* Head Shape */}
                    <ellipse
                      cx="450"
                      cy="166"
                      rx="34"
                      ry="27"
                      fill="#a97852"
                      stroke="#4a2e19"
                      strokeWidth="2.8"
                    />

                    {/* Creamy Twin Facial Discs */}
                    <circle cx="437" cy="168" r="14" fill="#fffbeb" />
                    <circle cx="463" cy="168" r="14" fill="#fffbeb" />

                    {/* Rosy Cheeks */}
                    <ellipse cx="426" cy="176" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.72" />
                    <ellipse cx="474" cy="176" rx="5.5" ry="3.2" fill="#fda4af" opacity="0.72" />

                    {/* Eyes: Peaceful Closed Napping Curves vs Wide Awake Pop */}
                    {birdAwake ? (
                      <g>
                        <circle cx="437" cy="167" r="6.8" fill="#fbbf24" stroke="#4a2e19" strokeWidth="1.8" />
                        <circle cx="437" cy="167" r="3.6" fill="#0f172a" />
                        <circle cx="435" cy="165" r="1.5" fill="#ffffff" />

                        <circle cx="463" cy="167" r="6.8" fill="#fbbf24" stroke="#4a2e19" strokeWidth="1.8" />
                        <circle cx="463" cy="167" r="3.6" fill="#0f172a" />
                        <circle cx="461" cy="165" r="1.5" fill="#ffffff" />
                      </g>
                    ) : (
                      <g
                        fill="none"
                        stroke="#3b2313"
                        strokeWidth="3"
                        strokeLinecap="round"
                      >
                        <path d="M 429 167 Q 437 174 444 167" />
                        <path d="M 456 167 Q 463 174 471 167" />
                      </g>
                    )}

                    {/* Cute Little Orange Beak */}
                    <path
                      d="M 445 172 L 455 172 L 450 181 Z"
                      fill="#f59e0b"
                      stroke="#92400e"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />

                    {/* Tiny Vacation Sunglasses Pushed Up on Forehead */}
                    <g transform="translate(450, 146)">
                      <line x1="-22" y1="0" x2="22" y2="0" stroke="#1e293b" strokeWidth="2.4" />
                      <rect
                        x="-21"
                        y="-5"
                        width="17"
                        height="10"
                        rx="4.5"
                        fill="var(--cb-accent)"
                        stroke="#0f172a"
                        strokeWidth="2"
                      />
                      <rect
                        x="4"
                        y="-5"
                        width="17"
                        height="10"
                        rx="4.5"
                        fill="var(--cb-accent)"
                        stroke="#0f172a"
                        strokeWidth="2"
                      />
                      <line x1="-17" y1="-2" x2="-12" y2="2" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
                      <line x1="8" y1="-2" x2="13" y2="2" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
                    </g>
                  </g>
                </g>

                {/* Floating Z · z · z Bubbles (when napping) OR Cute Wake-Up Speech Bubble */}
                {birdAwake ? (
                  <g transform="translate(486, 94)">
                    <rect
                      x="0"
                      y="0"
                      width="196"
                      height="38"
                      rx="14"
                      fill="#ffffff"
                      stroke="#0f172a"
                      strokeWidth="2.2"
                    />
                    <path
                      d="M 16 37 L 6 48 L 28 37 Z"
                      fill="#ffffff"
                      stroke="#0f172a"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <text
                      x="98"
                      y="23"
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="var(--font-display)"
                    >
                      Hoo? Back to snoozing...
                    </text>
                  </g>
                ) : (
                  <g
                    fontFamily="var(--font-game)"
                    fontWeight="800"
                    fill={isDark ? '#fef08a' : '#ffffff'}
                    stroke={isDark ? '#0f172a' : '#0f766e'}
                    strokeWidth="2"
                    paintOrder="stroke"
                  >
                    <text x="484" y="142" fontSize="18" className="beach-zzz-1">
                      z
                    </text>
                    <text x="492" y="138" fontSize="22" className="beach-zzz-2">
                      Z
                    </text>
                    <text x="488" y="140" fontSize="26" className="beach-zzz-3">
                      Z
                    </text>
                  </g>
                )}
              </g>
            </g>
          </svg>
        </div>

        {/* Bottom Two-Column Spacious Quest Unlock & Preview Area */}
        <div className="grid gap-8 p-6 sm:p-9 xl:p-11 lg:grid-cols-12 lg:items-center">
          {/* Left: Unlock Goal & One Clear Primary CTA */}
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3.5 py-1.5 font-game text-xs font-bold uppercase tracking-wider text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200">
                <Sparkles className="h-3.5 w-3.5" />
                {preview.napStatus}
              </span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl xl:text-4xl">
                Unlock {gate.shortLabel} on Your Quest!
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base xl:text-lg">
                {gate.reason}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(gate.unlockTargetSection)}
                className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-6 py-3.5 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-teal-700 sm:text-sm"
              >
                <span>
                  Go to {targetStage ? targetStage.shortLabel : 'My Active Quest'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-5 py-3.5 font-game text-xs font-bold uppercase tracking-wider text-slate-700 transition hover:border-teal-400 hover:bg-[var(--cb-surface)] dark:hover:bg-[var(--cb-surface-muted)] sm:text-sm"
              >
                <Map className="h-4 w-4" />
                <span>Back to World Map</span>
              </button>
            </div>
          </div>

          {/* Right: Compact "What's Waiting Inside" Preview Card */}
          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-6 xl:p-7 lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-700 ring-1 ring-teal-500/30 dark:text-teal-300">
                <PreviewIcon className="h-4 w-4" />
              </span>
              <div>
                <p className="font-game text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  What&apos;s Waiting Inside
                </p>
                <p className="text-xs text-slate-500">
                  Wakes up the moment you unlock {gate.shortLabel}
                </p>
              </div>
            </div>

            <ul className="mt-4 space-y-2.5">
              {preview.perks.map((perk) => (
                <li
                  key={perk}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-300">
                    <Sparkles className="h-2.5 w-2.5" />
                  </span>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            {/* Compact 5-Zone Quest Trail */}
            <div className="mt-5 border-t border-[var(--cb-border)] pt-3.5">
              <div className="flex items-center justify-between gap-1">
                {JOURNEY_STEPS.map((step) => {
                  const st = unlocks.stages[step.id];
                  const isCurrentLocked = step.id === gate.stageId;
                  return (
                    <div
                      key={step.id}
                      className="flex flex-1 flex-col items-center gap-1 text-center"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full font-game text-[10px] font-bold transition ${
                          st.completed
                            ? 'bg-emerald-500 text-white'
                            : st.unlocked
                            ? 'bg-teal-600 text-white ring-2 ring-teal-400/40'
                            : isCurrentLocked
                            ? 'border-2 border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                            : 'bg-[var(--cb-surface-muted)] text-slate-500'
                        }`}
                      >
                        {st.completed ? (
                          <Check className="h-3 w-3" />
                        ) : st.unlocked ? (
                          step.num
                        ) : (
                          <Lock className="h-2.5 w-2.5" />
                        )}
                      </span>
                      <span
                        className={`truncate text-[10px] font-semibold ${
                          isCurrentLocked
                            ? 'text-teal-700 dark:text-teal-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
