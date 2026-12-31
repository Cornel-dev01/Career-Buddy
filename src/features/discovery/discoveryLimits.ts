/**
 * Step 1 ("Interests & Story") item & input limits for Stage 1 Discovery.
 * - Subjects (Checkpoint 02) is a mandatory 6–8 total rule (Love + Drain).
 * - Hobbies, Dream, and Role Models use silent upper caps to prevent UI clutter.
 */
export const DISCOVERY_STEP1_LIMITS = {
  maxHobbies: 6,
  minSubjects: 6,
  maxSubjects: 8,
  maxDreamChars: 300,
  maxRoleModels: 5,
} as const;
