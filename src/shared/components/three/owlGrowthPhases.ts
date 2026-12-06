export interface OwlGrowthPhase {
  index: number;
  num: number;
  name: string;
  levelRange: string;
  minLevel: number;
  maxLevel: number;
  title: string;
  desc: string;
}

export const OWL_GROWTH_PHASES: OwlGrowthPhase[] = [
  {
    index: 0,
    num: 1,
    name: 'Egg',
    levelRange: 'Lv 1–3',
    minLevel: 1,
    maxLevel: 3,
    title: 'Phase 1: Egg in Nest',
    desc: 'Your journey begins! Resting safely in a cosy nest, ready to hatch as you earn XP.',
  },
  {
    index: 1,
    num: 2,
    name: 'Hatchling',
    levelRange: 'Lv 4–6',
    minLevel: 4,
    maxLevel: 6,
    title: 'Phase 2: Hatchling',
    desc: 'Freshly hatched in soft white down, curious and eager to explore your first quests.',
  },
  {
    index: 2,
    num: 3,
    name: 'Nestling',
    levelRange: 'Lv 7–10',
    minLevel: 7,
    maxLevel: 10,
    title: 'Phase 3: Nestling',
    desc: 'Growing stronger with fluffy grey down as your owl face starts to form.',
  },
  {
    index: 3,
    num: 4,
    name: 'Fledgling',
    levelRange: 'Lv 11–14',
    minLevel: 11,
    maxLevel: 14,
    title: 'Phase 4: Fledgling',
    desc: 'Golden-brown flight feathers appear as you hop onto the branch and test your skills.',
  },
  {
    index: 4,
    num: 5,
    name: 'Juvenile',
    levelRange: 'Lv 15–18',
    minLevel: 15,
    maxLevel: 18,
    title: 'Phase 5: Juvenile',
    desc: 'Full feathers are in! You are flying through challenges with growing confidence.',
  },
  {
    index: 5,
    num: 6,
    name: 'Adult',
    levelRange: 'Lv 19–20+',
    minLevel: 19,
    maxLevel: 99,
    title: 'Phase 6: Adult Barn Owl',
    desc: 'Fully grown Career Vanguard! Wise, confident, and ready to chart your future.',
  },
];

export function getOwlGrowthPhase(level: number): OwlGrowthPhase {
  return (
    OWL_GROWTH_PHASES.find((p) => level >= p.minLevel && level <= p.maxLevel) ??
    OWL_GROWTH_PHASES[0]
  );
}
