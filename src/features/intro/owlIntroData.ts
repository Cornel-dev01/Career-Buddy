import { OWL_SPECIES_PROFILES, type OwlSpeciesProfile } from '../../shared/game/aeroOwlPalette';
import type { OwlSpeciesId } from '../../shared/types/ecr';

export type OwlIntroStage =
  | 'picking_owl'
  | 'cutscene'
  | 'loading'
  | 'parting_clouds';

export interface PendingRegistrationPayload {
  fullName: string;
  email: string;
  role: 'learner';
  gradeOrCredential?: string;
  school?: string;
  callsign?: string;
  companionName?: string;
  heroMotto?: string;
  avatarDataUrl?: string;
}

export const OWL_ARTWORK_URLS: Record<OwlSpeciesId, string> = {
  great_horned: '/assets/Great-Horned-Owls.jpeg',
  barn_owl: '/assets/BarnOwls.jpeg',
};

export interface OwlPickerOption {
  profile: OwlSpeciesProfile;
  imageUrl: string;
  imageAlt: string;
  flavorLine: string;
  buttonLabel: string;
  perkPills: { label: string; kind: 'speed' | 'coin' | 'radar' | 'insight' | 'heart' }[];
  badgeColor: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  buttonBg: string;
  buttonHover: string;
}

export const OWL_PICKER_OPTIONS: OwlPickerOption[] = [
  {
    profile: OWL_SPECIES_PROFILES.great_horned,
    imageUrl: OWL_ARTWORK_URLS.great_horned,
    imageAlt:
      'Watercolor storybook illustration of a Great Horned Owl parent gently hugging its crying baby owl on an autumn oak branch.',
    flavorLine: 'Bold feathered tufts, strong wings, and a heart built for soaring forward.',
    buttonLabel: 'Choose Great Horned Owl',
    perkPills: [
      {
        label: `+${Math.round((OWL_SPECIES_PROFILES.great_horned.flightSpeedMult - 1) * 100)}% Flight Speed`,
        kind: 'speed',
      },
      {
        label: `+${OWL_SPECIES_PROFILES.great_horned.missionCoinBonus} Quest Coins`,
        kind: 'coin',
      },
      {
        label: `${OWL_SPECIES_PROFILES.great_horned.heartRegenMinutes}m / ♥ Regen`,
        kind: 'heart',
      },
    ],
    badgeColor: '#0c4a6e',
    accentSoft: '#e0f2fe',
    accentBorder: '#38bdf8',
    accentText: '#0369a1',
    buttonBg: '#0284c7',
    buttonHover: '#0369a1',
  },
  {
    profile: OWL_SPECIES_PROFILES.barn_owl,
    imageUrl: OWL_ARTWORK_URLS.barn_owl,
    imageAlt:
      'Watercolor storybook illustration of a Barn Owl parent gently hugging its crying baby owl on an autumn oak branch.',
    flavorLine: 'Heart-shaped face, silent silver wings, and sharp eyes for hidden paths.',
    buttonLabel: 'Choose Barn Owl',
    perkPills: [
      { label: 'Sonar Radar', kind: 'radar' },
      { label: '1 Free Owl Insight', kind: 'insight' },
      {
        label: `${OWL_SPECIES_PROFILES.barn_owl.heartRegenMinutes}m / ♥ Regen`,
        kind: 'heart',
      },
    ],
    badgeColor: '#4c1d95',
    accentSoft: '#f3e8ff',
    accentBorder: '#c084fc',
    accentText: '#6d28d9',
    buttonBg: '#7c3aed',
    buttonHover: '#6d28d9',
  },
];

export type ComicBubbleSpeaker = 'baby' | 'parent';

export interface ComicSpeechBubble {
  speaker: ComicBubbleSpeaker;
  speakerLabel: string;
  text: string;
  tone: 'sad' | 'warm' | 'wise' | 'hopeful' | 'bold';
}

export interface OwlStoryPage {
  id: string;
  chapterCode: string;
  title: string;
  sfx: string;
  sfxTone: 'soft' | 'warm' | 'breeze' | 'spark';
  narration: string;
  bubbles: ComicSpeechBubble[];
  closingNote?: string;
  moodClass: 'mood-dusk' | 'mood-hug' | 'mood-hearth' | 'mood-dawn' | 'mood-sky';
  cameraClass: 'cam-branch' | 'cam-hug' | 'cam-close' | 'cam-horizon' | 'cam-soar';
  soundCue: 'gentleHint' | 'heartRest' | 'heartRestore' | 'phaseClear' | 'takeoff';
  showGiftBadge?: boolean;
  ctaLabel?: string;
}

export function getOwlStoryPages(
  species: OwlSpeciesId,
  rawHeroName: string,
  rawCompanionName?: string
): OwlStoryPage[] {
  const heroName = rawHeroName.trim() || 'little explorer';
  const companionName = rawCompanionName?.trim() || "Dr Who's-Who";
  const isBarn = species === 'barn_owl';

  const parentNick = isBarn ? 'little moon-feather' : 'little storm-wing';
  const speciesGiftLine = isBarn
    ? `And you, ${parentNick}, carry quiet eyes that notice the secret paths everyone else flies right past.`
    : `And you, ${parentNick}, carry a brave heart built for bold leaps, fast winds, and bright momentum.`;
  const giftNote = isBarn
    ? 'Barn Owl Gift · Sonar Radar & 1 Free Owl Insight Hint'
    : 'Great Horned Gift · +20% Flight Speed & +2 Quest Coins';

  return [
    {
      id: 'page-1',
      chapterCode: 'PAGE 01',
      title: 'The Quiet Branch',
      sfx: 'rustle...',
      sfxTone: 'soft',
      narration: `Autumn painted the great oak gold. High above the valley, ${heroName}'s wings felt tiny—and the sky felt way too big.`,
      bubbles: [
        {
          speaker: 'baby',
          speakerLabel: `Little ${heroName}`,
          text: "Everyone else seems to know where they're going... I don't know what I want to be when I grow up.",
          tone: 'sad',
        },
      ],
      closingNote: 'Two shiny tears slipped onto the mossy bark.',
      moodClass: 'mood-dusk',
      cameraClass: 'cam-branch',
      soundCue: 'gentleHint',
    },
    {
      id: 'page-2',
      chapterCode: 'PAGE 02',
      title: 'A Wing Around You',
      sfx: 'hush...',
      sfxTone: 'warm',
      narration: `Without a word, Parent Owl stepped close and folded a warm feathered wing around the shaking little shoulders.`,
      bubbles: [
        {
          speaker: 'parent',
          speakerLabel: isBarn ? 'Barn Owl Parent' : 'Great Horned Parent',
          text: "Come here, little one. It's okay to cry when the future feels loud and huge.",
          tone: 'warm',
        },
      ],
      closingNote: 'The oak hollow felt quieter, warmer, and safe.',
      moodClass: 'mood-hug',
      cameraClass: 'cam-hug',
      soundCue: 'heartRest',
    },
    {
      id: 'page-3',
      chapterCode: 'PAGE 03',
      title: 'No Map Required Yet',
      sfx: 'glow',
      sfxTone: 'warm',
      narration: 'Parent Owl leaned closer until the golden afternoon light warmed them both.',
      bubbles: [
        {
          speaker: 'parent',
          speakerLabel: isBarn ? 'Barn Owl Parent' : 'Great Horned Parent',
          text: `Nobody hatches with a whole map in their pocket. ${speciesGiftLine}`,
          tone: 'wise',
        },
      ],
      closingNote: '"Your future is not a test you guess today—it is a sky you get to explore."',
      moodClass: 'mood-hearth',
      cameraClass: 'cam-close',
      soundCue: 'heartRestore',
    },
    {
      id: 'page-4',
      chapterCode: 'PAGE 04',
      title: 'One Branch, One Wind',
      sfx: 'shimmer!',
      sfxTone: 'spark',
      narration: `Little ${heroName} blinked away a tear. Through the oak leaves, sunlight broke across a line of drifting clouds.`,
      bubbles: [
        {
          speaker: 'baby',
          speakerLabel: `Little ${heroName}`,
          text: 'So... I only have to try one small gust at a time?',
          tone: 'hopeful',
        },
        {
          speaker: 'parent',
          speakerLabel: isBarn ? 'Barn Owl Parent' : 'Great Horned Parent',
          text: `That's the secret. Everything will be alright. And ${companionName} will fly right beside you.`,
          tone: 'warm',
        },
      ],
      showGiftBadge: true,
      closingNote: giftNote,
      moodClass: 'mood-dawn',
      cameraClass: 'cam-horizon',
      soundCue: 'phaseClear',
    },
    {
      id: 'page-5',
      chapterCode: 'PAGE 05',
      title: 'The First Wind',
      sfx: 'whoosh!',
      sfxTone: 'breeze',
      narration: `The breeze lifted every autumn leaf off the branch. Little ${heroName} stood tall, smiled wide, and felt the wind catch both wings.`,
      bubbles: [
        {
          speaker: 'baby',
          speakerLabel: `Little ${heroName}`,
          text: "I don't know my whole story yet—and that makes it an adventure!",
          tone: 'bold',
        },
      ],
      showGiftBadge: true,
      closingNote: 'Next stop: Origin Camp · About Me (Step 1)',
      moodClass: 'mood-sky',
      cameraClass: 'cam-soar',
      soundCue: 'takeoff',
      ctaLabel: 'Take My First Flight!',
    },
  ];
}
