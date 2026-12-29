import { NavSectionId, UserRole } from '../shared/types/ecr';

export const VALID_STAGES: NavSectionId[] = [
  'home',
  'overview',
  'inbox',
  'character',
  'profile',
  'discovery',
  'diagnosis',
  'curriculum',
  'checkins',
  'graduation',
];

export function parseAppPath(pathname: string): {
  role?: UserRole;
  section?: NavSectionId;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') {
    return { section: 'home' };
  }
  if (clean === '/doctor/inbox') {
    return { role: 'doctor', section: 'inbox' };
  }
  if (clean === '/doctor/patient/alex') {
    return { role: 'doctor', section: 'discovery' };
  }
  if (clean === '/doctor/diagnosis') {
    return { role: 'doctor', section: 'diagnosis' };
  }
  if (clean === '/doctor/check-ins' || clean === '/doctor/checkins') {
    return { role: 'doctor', section: 'checkins' };
  }
  if (clean === '/doctor/toolkit' || clean === '/doctor/graduation') {
    return { role: 'doctor', section: 'graduation' };
  }
  if (clean.startsWith('/doctor/patient/alex/')) {
    const seg = clean.replace('/doctor/patient/alex/', '') as NavSectionId;
    if (seg === 'character') {
      return { role: 'doctor', section: 'profile' };
    }
    if (VALID_STAGES.includes(seg) && seg !== 'home') {
      return { role: 'doctor', section: seg };
    }
    return { role: 'doctor', section: 'discovery' };
  }
  if (clean === '/check-ins') {
    return { role: 'learner', section: 'checkins' };
  }
  if (clean === '/toolkit') {
    return { role: 'learner', section: 'graduation' };
  }
  const learnerSeg = clean.slice(1) as NavSectionId;
  if (VALID_STAGES.includes(learnerSeg) && learnerSeg !== 'inbox') {
    return { role: 'learner', section: learnerSeg };
  }
  return {};
}

export function buildAppPath(role: UserRole, section: NavSectionId): string {
  if (section === 'home') {
    return '/';
  }
  if (role === 'doctor') {
    if (section === 'inbox') return '/doctor/inbox';
    if (section === 'character') return '/doctor/patient/alex/profile';
    if (section === 'discovery') return '/doctor/patient/alex';
    if (section === 'diagnosis') return '/doctor/diagnosis';
    if (section === 'checkins') return '/doctor/check-ins';
    if (section === 'graduation') return '/doctor/toolkit';
    return `/doctor/patient/alex/${section}`;
  }
  if (section === 'overview') return '/overview';
  if (section === 'checkins') return '/check-ins';
  if (section === 'graduation') return '/toolkit';
  return `/${section}`;
}
