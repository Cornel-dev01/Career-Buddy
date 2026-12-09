export type FallingEffectId =
  | 'none'
  | 'snow'
  | 'flowers'
  | 'dev-icons'
  | 'halloween'
  | 'starlight';

export interface FallingEffectDefinition {
  id: FallingEffectId;
  name: string;
  description: string;
  badgeText: string;
  badgeColor: string;
}

export const FALLING_EFFECTS: FallingEffectDefinition[] = [
  {
    id: 'none',
    name: 'None',
    description: 'No falling animation',
    badgeText: 'Ø',
    badgeColor: '#64748B',
  },
  {
    id: 'snow',
    name: 'Snow',
    description: 'Gentle snowflakes',
    badgeText: '❄',
    badgeColor: '#0EA5E9',
  },
  {
    id: 'flowers',
    name: 'Flowers',
    description: 'Blossoms and petals',
    badgeText: '✿',
    badgeColor: '#EC4899',
  },
  {
    id: 'dev-icons',
    name: 'Dev icons',
    description: 'Little software symbols',
    badgeText: '{ }',
    badgeColor: '#6366F1',
  },
  {
    id: 'halloween',
    name: 'Halloween spiders',
    description: 'Spiders sliding down silk webs',
    badgeText: '🕷',
    badgeColor: '#F97316',
  },
  {
    id: 'starlight',
    name: 'Starlight',
    description: 'Twinkling owl stardust',
    badgeText: '✦',
    badgeColor: '#F59E0B',
  },
];

export function getFallingEffect(id?: string): FallingEffectDefinition {
  return (
    FALLING_EFFECTS.find((effect) => effect.id === id) ?? FALLING_EFFECTS[0]
  );
}
