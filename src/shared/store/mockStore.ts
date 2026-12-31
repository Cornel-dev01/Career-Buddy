import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';

/**
 * Debounced localStorage adapter so rapid bottom-nav taps, typing, and UI toggles
 * never stall the mobile main thread with synchronous 150–250 KB JSON writes.
 * Pending writes flush immediately when the tab/app hides or unloads.
 */
function createDebouncedLocalStorage(delayMs = 350): StateStorage {
  const pending = new Map<string, string>();
  const timers = new Map<string, number>();

  const flushKey = (key: string) => {
    const t = timers.get(key);
    if (t !== undefined) {
      window.clearTimeout(t);
      timers.delete(key);
    }
    const val = pending.get(key);
    if (val !== undefined) {
      pending.delete(key);
      try {
        window.localStorage.setItem(key, val);
      } catch {
        // Ignore quota / private-browsing storage errors
      }
    }
  };

  const flushAll = () => {
    for (const key of Array.from(pending.keys())) {
      flushKey(key);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flushAll);
    window.addEventListener('beforeunload', flushAll);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushAll();
      }
    });
  }

  return {
    getItem: (name) => {
      if (pending.has(name)) return pending.get(name) ?? null;
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      pending.set(name, value);
      const prev = timers.get(name);
      if (prev !== undefined) {
        window.clearTimeout(prev);
      }
      if (typeof window !== 'undefined') {
        timers.set(
          name,
          window.setTimeout(() => flushKey(name), delayMs)
        );
      } else {
        flushKey(name);
      }
    },
    removeItem: (name) => {
      const prev = timers.get(name);
      if (prev !== undefined) {
        window.clearTimeout(prev);
        timers.delete(name);
      }
      pending.delete(name);
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore storage errors
      }
    },
  };
}

const debouncedLocalStorage = createDebouncedLocalStorage(350);
import { INITIAL_ECR_DATA } from '../data/initialEcrData';
import { CURATED_CAREER_DATABASE } from '../data/careerDatabase';
import {
  AppearancePreferences,
  AuthSession,
  CareerMomentumState,
  CareerPathEffort,
  CareerPossibilityReport,
  CaseloadStudentRecord,
  CompanionCosmeticId,
  ConsultationSession,
  ElectronicCareerRecord,
  EmotionalMapping,
  GameQuest,
  IntakeResponses,
  LearningModule,
  LearningModuleType,
  MentorHandoffStatus,
  MentorProfile,
  MentorRequest,
  MentorSessionMode,
  NavSectionId,
  OnboardingState,
  OwlSpeciesId,
  PrivateClinicalNote,
  PulseCheckRecord,
  QuestPhaseId,
  RoadmapTrack,
  GlassStyleId,
  SidebarAutoCloseMinutes,
  TaskStatus,
  UserRole,
} from '../types/ecr';
import {
  createInitialMentorCaseload,
  createInitialMentorProfile,
  createInitialMentorRequests,
  deriveInitials,
} from '../data/mentorCaseloadData';
import { COLOR_THEME_MAP, ColorThemeId } from '../theme/themes';
import { resolveDeviceDefaultTheme } from '../theme/deviceTheme';
import { FallingEffectId } from '../theme/effects';
import { soundEngine } from '../utils/soundEngine';
import type {
  OwlIntroStage,
  PendingRegistrationPayload,
} from '../../features/intro/owlIntroData';
import {
  getHeartRegenMs,
  normalizeAeroOwlAppearance,
} from '../game/aeroOwlPalette';
import {
  buildStageProgressiveQuests,
  computeRecoveredHearts,
  computeStageUnlocks,
  createFreshLearnerEcr,
  evaluateDynamicAchievements,
  evaluateRankAndBadges,
  formatRegenDuration,
  getLevelFromXp,
  getLevelProgress,
  getRankTitleForLevel,
  getUnifiedCareerTotalXp,
  getUnifiedMicroTaskXp,
  getUnifiedModuleXp,
  GROUNDED_SHIELD_DURATION_MS,
  MAX_FAIL_STREAK,
  MAX_FOCUS_HEARTS,
  PULSE_HEART_COOLDOWN_MS,
  UNIFIED_BOOKING_XP,
  UNIFIED_CONSULTATION_ACTION_XP,
  UNIFIED_DISCOVERY_CARD_XP,
  UNIFIED_FIRST_CONTACT_XP,
  UNIFIED_MICRO_TASK_XP,
  UNIFIED_MILESTONE_XP,
  UNIFIED_MODULE_XP,
  UNIFIED_PULSE_CHECK_XP,
} from '../game/progressionEngine';
import {
  runDiscoveryA2AGather,
  runPathSelectionA2APlan,
  runPulseCheckA2AGuidance,
  runToolkitA2ASynthesis,
  type LearnerEvidenceEntry,
} from '../a2a';

const cloneInitialEcr = (): ElectronicCareerRecord => {
  const cloned = structuredClone(INITIAL_ECR_DATA);
  cloned.curriculum.growthPlanModules = cloned.curriculum.growthPlanModules.map((m) => ({
    ...m,
    xpReward: getUnifiedModuleXp(m.type),
  }));
  cloned.evidenceLedger = cloned.evidenceLedger ?? [];
  cloned.a2aTaskHistory = cloned.a2aTaskHistory ?? [];
  return cloned;
};

export const MODULE_TYPE_POINTS: Record<LearningModuleType, number> =
  UNIFIED_MODULE_XP;
export const MICRO_TASK_POINTS_BY_EFFORT: Record<CareerPathEffort, number> =
  UNIFIED_MICRO_TASK_XP;
export const MILESTONE_POINTS = UNIFIED_MILESTONE_XP;
export const DISCOVERY_FIRST_CONTACT_POINTS = UNIFIED_FIRST_CONTACT_XP;
export const PULSE_CHECK_POINTS = UNIFIED_PULSE_CHECK_XP;
export const BOOKING_POINTS = UNIFIED_BOOKING_XP;
export const CONSULTATION_ACTION_POINTS = UNIFIED_CONSULTATION_ACTION_XP;
export const DISCOVERY_CARD_POINTS = UNIFIED_DISCOVERY_CARD_XP;
export const QUEST_PHASE_CHECKPOINT_COINS = 5;

export const getMicroTaskPoints = getUnifiedMicroTaskXp;
export const getCareerPathTotalPoints = getUnifiedCareerTotalXp;
export { getLevelFromXp, getLevelProgress, getRankTitleForLevel };

export const COMPANION_COSMETICS: {
  id: CompanionCosmeticId;
  name: string;
  description: string;
  cost: number;
  accent: string;
}[] = [
  {
    id: 'default',
    name: "Classic Dr Who's-Who",
    description: 'Standard clinical mentor owl form.',
    cost: 0,
    accent: '#14b8a6',
  },
  {
    id: 'scholar_cap',
    name: 'Scholar Crest',
    description: 'Academic mortarboard with glowing tassel.',
    cost: 30,
    accent: '#38bdf8',
  },
  {
    id: 'cyber_visor',
    name: 'Cyber Visor',
    description: 'Holographic cyan scanner visor for future-tech quests.',
    cost: 60,
    accent: '#22d3ee',
  },
  {
    id: 'golden_halo',
    name: 'Vanguard Crown',
    description: 'Orbiting gold ring of mastery.',
    cost: 100,
    accent: '#f59e0b',
  },
  {
    id: 'nebula_aura',
    name: 'Nebula Aura',
    description: 'Arcane violet energy rings around your companion.',
    cost: 140,
    accent: '#a855f7',
  },
];

export const createInitialQuests = (): GameQuest[] => [
  {
    id: 'q-story-z1',
    title: 'Story Quest: Share Your Origin Story',
    description:
      'Complete Zone 1 (About Me & Emotional Mapping) in your own words to unlock Career Village.',
    category: 'stage',
    target: 1,
    progress: 0,
    rewardXp: 20,
    rewardCoins: 30,
    claimed: false,
    targetSection: 'discovery',
  },
  {
    id: 'q-side-voice',
    title: 'Authentic Voice Explorer',
    description:
      "Fill in your own hobbies, subjects, or dream in About Me so Dr Who's-Who learns your real interests.",
    category: 'daily',
    target: 2,
    progress: 0,
    rewardXp: 15,
    rewardCoins: 20,
    claimed: false,
    targetSection: 'discovery',
  },
  {
    id: 'q-side-customize',
    title: 'Style Your Sanctuary',
    description:
      'Visit your Character Hub to customize your flying owl, colors, or gear.',
    category: 'daily',
    target: 1,
    progress: 0,
    rewardXp: 12,
    rewardCoins: 20,
    claimed: false,
    targetSection: 'character',
  },
];

const isMobileViewport = (): boolean =>
  typeof window !== 'undefined' &&
  (window.innerWidth < 768 ||
    Boolean(window.matchMedia?.('(max-width: 767px)').matches));

export const createInitialMomentumState = (): CareerMomentumState => ({
  totalPoints: 0,
  currentRank: 'Explorer',
  beginnerCapacity: 50,
  challengerCapacity: 100,
  starsEarned: 0,
  unlockedBadges: [],
  rewardedTaskIds: [],
  lastCelebration: null,
  level: 1,
  careerCoins: 25,
  streakDays: 3,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  sessionCombo: 0,
  quests: createInitialQuests(),
  unlockedCosmetics: ['default'],
  equippedCosmetic: 'default',
  soundEnabled: true,
  reducedMotion3D: isMobileViewport(),
  userExplicit3DChoice: false,
  hasCustomizedCharacter: false,
  hearts: MAX_FOCUS_HEARTS,
  maxHearts: MAX_FOCUS_HEARTS,
  heartRegenStartedAt: null,
  failStreak: 0,
  focusedFlowActive: false,
  groundedShieldUntil: null,
  lastPulseHeartAt: null,
  totalModuleFails: 0,
});

function withHeartDefaults(
  raw: Partial<CareerMomentumState> | undefined,
  seed: CareerMomentumState
): CareerMomentumState {
  const maxHearts =
    typeof raw?.maxHearts === 'number' && Number.isFinite(raw.maxHearts) && raw.maxHearts >= 1
      ? Math.round(raw.maxHearts)
      : seed.maxHearts ?? MAX_FOCUS_HEARTS;
  const hearts =
    typeof raw?.hearts === 'number' && Number.isFinite(raw.hearts)
      ? Math.min(maxHearts, Math.max(0, Math.floor(raw.hearts)))
      : maxHearts;
  const heartRegenStartedAt =
    hearts >= maxHearts
      ? null
      : typeof raw?.heartRegenStartedAt === 'number' &&
          Number.isFinite(raw.heartRegenStartedAt) &&
          raw.heartRegenStartedAt > 0
        ? raw.heartRegenStartedAt
        : null;
  const failStreak =
    typeof raw?.failStreak === 'number' && Number.isFinite(raw.failStreak)
      ? Math.min(MAX_FAIL_STREAK, Math.max(0, Math.floor(raw.failStreak)))
      : 0;
  return {
    ...seed,
    ...raw,
    hearts,
    maxHearts,
    heartRegenStartedAt,
    failStreak,
    focusedFlowActive: Boolean(raw?.focusedFlowActive),
    groundedShieldUntil:
      typeof raw?.groundedShieldUntil === 'number' && Number.isFinite(raw.groundedShieldUntil)
        ? raw.groundedShieldUntil
        : null,
    lastPulseHeartAt:
      typeof raw?.lastPulseHeartAt === 'number' && Number.isFinite(raw.lastPulseHeartAt)
        ? raw.lastPulseHeartAt
        : null,
    totalModuleFails:
      typeof raw?.totalModuleFails === 'number' && Number.isFinite(raw.totalModuleFails)
        ? Math.max(0, Math.floor(raw.totalModuleFails))
        : 0,
  };
}

const createInitialAuthSession = (): AuthSession => ({
  isAuthenticated: false,
  displayName: 'Alex Mokoena',
  email: 'alex.mokoena@willowridge.edu',
  isCustomRegistered: false,
});

const createInitialAppearance = (): AppearancePreferences => {
  const deviceDefault = resolveDeviceDefaultTheme();
  return {
    colorTheme: deviceDefault.colorTheme,
    lastLightTheme: deviceDefault.lastLightTheme,
    fallingEffect: 'none',
    effectIntensity: 'gentle',
    sidebarAutoCloseMinutes: 5,
    glassTransparency: 50,
    glassOnAllThemes: true,
    glassStyle: 'frosted',
    glassAmbientGlow: true,
    followDeviceTheme: true,
    hasCustomThemeChoice: false,
  };
};

export const createInitialOnboardingState = (): OnboardingState => ({
  hasCompletedLearnerTour: false,
  hasCompletedCharacterTour: false,
  seenViewHints: [],
  hintsEnabled: true,
});

function withOnboardingDefaults(raw?: Partial<OnboardingState>): OnboardingState {
  const seenRaw = Array.isArray(raw?.seenViewHints) ? raw.seenViewHints : [];
  const seenUnique: string[] = [];
  for (const item of seenRaw) {
    if (typeof item === 'string' && item.trim() && !seenUnique.includes(item)) {
      seenUnique.push(item);
    }
  }
  return {
    hasCompletedLearnerTour: Boolean(raw?.hasCompletedLearnerTour),
    hasCompletedCharacterTour: Boolean(raw?.hasCompletedCharacterTour),
    seenViewHints: seenUnique,
    hintsEnabled: typeof raw?.hintsEnabled === 'boolean' ? raw.hintsEnabled : true,
  };
}

function applyMomentumPoints(
  momentum: CareerMomentumState,
  taskId: string,
  points: number,
  sourceLabel: string
): CareerMomentumState {
  if (points <= 0 || momentum.rewardedTaskIds.includes(taskId)) {
    return momentum;
  }

  const nextCombo = (momentum.sessionCombo ?? 0) + 1;
  const comboMultiplier = nextCombo >= 3 ? 1.5 : nextCombo === 2 ? 1.25 : 1;
  const boostedPoints = Math.round(points * comboMultiplier);
  const coinsEarned = Math.max(5, Math.round(boostedPoints * 1.2));

  const prevLevel = getLevelFromXp(momentum.totalPoints);
  const nextTotal = momentum.totalPoints + boostedPoints;
  const nextLevel = getLevelFromXp(nextTotal);
  const leveledUpTo = nextLevel > prevLevel ? nextLevel : undefined;

  const nextRewardedIds = [...momentum.rewardedTaskIds, taskId];
  const today = new Date().toISOString().slice(0, 10);
  const { currentRank, starsEarned, unlockedBadges, newlyUnlockedBadge } =
    evaluateRankAndBadges(momentum, nextTotal);

  if (leveledUpTo || newlyUnlockedBadge) {
    soundEngine.levelUp(momentum.soundEnabled ?? true);
  } else {
    soundEngine.xpGain(momentum.soundEnabled ?? true);
  }

  return {
    ...momentum,
    totalPoints: nextTotal,
    level: nextLevel,
    careerCoins: (momentum.careerCoins ?? 0) + coinsEarned,
    sessionCombo: nextCombo,
    lastActiveDate: today,
    currentRank,
    starsEarned,
    unlockedBadges,
    rewardedTaskIds: nextRewardedIds,
    lastCelebration: {
      id: `cel-${Date.now()}`,
      pointsAdded: boostedPoints,
      coinsAdded: coinsEarned,
      comboMultiplier: comboMultiplier > 1 ? comboMultiplier : undefined,
      leveledUpTo,
      sourceLabel,
      newlyUnlockedBadge,
    },
  };
}

function deriveCurriculumStatus(modules: LearningModule[]): TaskStatus {
  if (modules.length === 0) return 'not_started';
  const completedCount = modules.filter((m) => m.status === 'completed').length;
  if (completedCount >= modules.length) return 'completed';
  const hasProgress = modules.some(
    (m) =>
      m.status === 'completed' ||
      m.status === 'in_progress' ||
      (m.completedPhases && m.completedPhases.length > 0)
  );
  return hasProgress ? 'in_progress' : 'not_started';
}

const QUEST_PHASE_ORDER: QuestPhaseId[] = ['learn', 'plan', 'practice', 'diy'];

function getNextQuestPhase(phase: QuestPhaseId): QuestPhaseId {
  const idx = QUEST_PHASE_ORDER.indexOf(phase);
  if (idx < 0 || idx >= QUEST_PHASE_ORDER.length - 1) return 'diy';
  return QUEST_PHASE_ORDER[idx + 1];
}

function syncDynamicProgression(
  ecr: ElectronicCareerRecord,
  rewards: CareerMomentumState,
  role: UserRole
): { ecr: ElectronicCareerRecord; rewards: CareerMomentumState } {
  const nextAchievements = evaluateDynamicAchievements(ecr, rewards);
  const unlockedCount = nextAchievements.filter((a) => a.unlocked).length;
  const completedMods = ecr.curriculum.growthPlanModules.filter(
    (m) => m.status === 'completed'
  ).length;
  const totalMods = Math.max(1, ecr.curriculum.growthPlanModules.length);
  const discoveryWeight = ecr.discovery.firstContactCompleted ? 20 : 0;
  const diagnosisWeight = ecr.diagnosis.reports.some((r) => r.isSelectedPath)
    ? 20
    : 0;
  const curriculumWeight = Math.round((completedMods / totalMods) * 40);
  const badgeWeight = Math.round(
    (unlockedCount / Math.max(1, nextAchievements.length)) * 20
  );
  const readinessScore = Math.min(
    100,
    discoveryWeight + diagnosisWeight + curriculumWeight + badgeWeight
  );

  const nextEcr: ElectronicCareerRecord = {
    ...ecr,
    graduation: {
      ...ecr.graduation,
      readinessScore,
      achievements: nextAchievements,
    },
  };

  const unlocks = computeStageUnlocks(nextEcr, rewards, role);
  const nextQuests = buildStageProgressiveQuests(nextEcr, rewards, unlocks);

  return {
    ecr: nextEcr,
    rewards: {
      ...rewards,
      level: getLevelFromXp(rewards.totalPoints),
      quests: nextQuests,
    },
  };
}

export const ECR_STORAGE_KEY = 'career-doctor-ecr-store-v1';

interface MockEcrStoreState {
  role: UserRole;
  activeSection: NavSectionId;
  ecr: ElectronicCareerRecord;
  rewards: CareerMomentumState;
  authSession: AuthSession;
  appearance: AppearancePreferences;
  onboarding: OnboardingState;
  tourActive: boolean;
  characterTourActive: boolean;
  lastSavedAt: string;
  resetCount: number;
  welcomeBannerId: number | null;
  introStage: OwlIntroStage | null;
  introSpecies: OwlSpeciesId;
  pendingRegistration: PendingRegistrationPayload | null;
  introCommitted: boolean;
  aiDoctorSyncing: boolean;
  aiDoctorStatusMessage: string | null;

  // Human Mentor (Career Doctor) Portal State
  mentorProfile: MentorProfile;
  mentorCaseload: CaseloadStudentRecord[];
  activeCaseloadStudentId: string;
  mentorRequests: MentorRequest[];

  // Human Mentor Actions
  updateMentorProfile: (updates: Partial<MentorProfile>) => void;
  selectCaseloadStudent: (studentId: string) => void;
  sendMentorReply: (requestId: string, text: string) => void;
  scheduleMentorSession: (
    requestId: string,
    payload: { date: string; time: string; mode: MentorSessionMode }
  ) => void;
  updateMentorRequestStatus: (
    requestId: string,
    status: MentorHandoffStatus
  ) => void;

  // Onboarding Tour & Contextual Hotspots (learner-only)
  startLearnerTour: () => void;
  completeLearnerTour: () => void;
  skipLearnerTour: () => void;
  replayLearnerTour: () => void;
  startCharacterTour: () => void;
  completeCharacterTour: () => void;
  skipCharacterTour: () => void;
  replayCharacterTour: () => void;
  markViewHintSeen: (viewId: string) => void;
  setHintsEnabled: (enabled: boolean) => void;
  toggleHintsEnabled: () => void;

  // Navigation, Auth & Role
  setRole: (role: UserRole) => void;
  setActiveSection: (section: NavSectionId) => void;
  loginAccount: (payload: {
    email: string;
    role: UserRole;
    displayName?: string;
    targetSection?: NavSectionId;
  }) => void;
  loadDemoHeroAccount: () => void;
  registerAccount: (payload: {
    fullName: string;
    email: string;
    role: UserRole;
    gradeOrCredential?: string;
    school?: string;
    callsign?: string;
    companionName?: string;
    heroMotto?: string;
    avatarDataUrl?: string;
    owlSpecies?: OwlSpeciesId;
    targetSection?: NavSectionId;
    deferWelcomeBanner?: boolean;
  }) => void;
  startOwlIntro: (payload: PendingRegistrationPayload) => void;
  selectIntroSpecies: (species: OwlSpeciesId) => void;
  beginIntroLoader: () => void;
  commitIntroRegistration: () => void;
  beginPartingClouds: () => void;
  finishOwlIntro: () => void;
  cancelOwlIntro: () => void;
  logoutToHome: () => void;
  dismissWelcomeBanner: () => void;

  // Independent Evidence & A2A AI Career Doctor Orchestration
  appendEvidence: (
    entry: Omit<LearnerEvidenceEntry, 'id' | 'capturedAt'>
  ) => void;
  syncDiscoveryWithAiDoctor: () => Promise<void>;
  syncPathPlanWithAiDoctor: (selectedCareerIds?: string[]) => Promise<void>;
  syncPulseWithAiDoctor: (pulse: PulseCheckRecord) => Promise<void>;
  syncToolkitWithAiDoctor: () => Promise<void>;

  // Career Momentum & Growth Milestones
  awardMomentumTask: (taskId: string, points: number, sourceLabel: string) => void;
  dismissRewardCelebration: () => void;
  syncHeartRegen: (nowMs?: number) => void;
  recordModuleFailure: (
    moduleId: string,
    reasonLabel?: string,
    nowMs?: number
  ) => void;
  setChallengerCapacity: (capacity: number) => void;
  claimQuestReward: (questId: string) => void;
  purchaseCosmetic: (cosmeticId: CompanionCosmeticId) => void;
  equipCosmetic: (cosmeticId: CompanionCosmeticId) => void;
  toggleSound: () => void;
  toggleReducedMotion3D: () => void;
  switchingTo3D: boolean;
  commitSwitchTo3D: () => void;
  finishSwitchTo3D: () => void;
  setColorTheme: (colorTheme: ColorThemeId) => void;
  applyPwaDefaultTheme: () => void;
  syncDeviceDefaultTheme: (isPwaMode?: boolean) => void;
  setFollowDeviceTheme: (enabled: boolean, isPwaMode?: boolean) => void;
  toggleDarkTheme: () => void;
  setFallingEffect: (fallingEffect: FallingEffectId) => void;
  setEffectIntensity: (effectIntensity: 'gentle' | 'lively') => void;
  setSidebarAutoCloseMinutes: (minutes: SidebarAutoCloseMinutes) => void;
  setGlassTransparency: (glassTransparency: number) => void;
  toggleGlassOnAllThemes: () => void;
  setGlassStyle: (glassStyle: GlassStyleId) => void;
  toggleGlassAmbientGlow: () => void;
  updateLearnerProfile: (
    updates: Partial<
      Pick<
        ElectronicCareerRecord['learner'],
        | 'name'
        | 'preferredName'
        | 'callsign'
        | 'companionName'
        | 'heroMotto'
        | 'playstyle'
        | 'avatarEmblem'
        | 'owlAppearance'
        | 'grade'
        | 'school'
        | 'age'
        | 'avatarDataUrl'
      >
    >
  ) => void;

  // Stage 1: Discovery
  updateEmotionalMapping: (
    updates: Partial<
      Pick<
        EmotionalMapping,
        | 'anxietyLevel'
        | 'confidenceLevel'
        | 'clarityLevel'
        | 'selectedMood'
        | 'learnerCheckinQuote'
      >
    >
  ) => void;
  saveDiscoveryFirstContact: (payload: {
    intake: Partial<IntakeResponses>;
    emotionalMapping: Partial<EmotionalMapping>;
  }) => void;
  addDiscoveryClinicalNote: (note: {
    category: PrivateClinicalNote['category'];
    riskTag: PrivateClinicalNote['riskTag'];
    content: string;
  }) => void;
  deleteDiscoveryClinicalNote: (noteId: string) => void;
  addEmotionalItem: (type: 'fear' | 'hope', text: string) => void;
  removeEmotionalItem: (type: 'fear' | 'hope', index: number) => void;

  // Stage 2: Diagnosis
  setMicroTaskStatus: (
    reportId: string,
    taskId: string,
    status: TaskStatus
  ) => void;
  cycleMicroTaskStatus: (reportId: string, taskId: string) => void;
  completeMicroTaskWithReflection: (
    reportId: string,
    taskId: string,
    reflection: string
  ) => void;
  toggleCareerShortlist: (reportId: string) => void;
  toggleCareerSelectedPath: (reportId: string) => void;
  publishDiagnosis: (payload: {
    diagnosticSummary: string;
    reports: CareerPossibilityReport[];
  }) => void;

  // Stage 3: Curriculum
  setActiveIsland: (moduleId: string) => void;
  completeQuestPhase: (
    moduleId: string,
    phase: QuestPhaseId,
    payload?: {
      planChoiceIndex?: number;
      practiceScore?: number;
      submittedReflection?: string;
      submittedProjectUrl?: string;
    }
  ) => void;
  setModuleStatus: (moduleId: string, status: TaskStatus) => void;
  completeModuleSubmission: (
    moduleId: string,
    payload: {
      submittedReflection?: string;
      submittedProjectUrl?: string;
      quizScore?: number;
    }
  ) => void;
  toggleRoadmapMilestone: (milestoneId: string) => void;
  addPersonalRoadmapGoal: (payload: {
    monthNumber: number;
    track: RoadmapTrack;
    title: string;
    detail?: string;
  }) => void;
  deletePersonalRoadmapGoal: (milestoneId: string) => void;

  // Stage 4: Check-ins
  bookNextCheckin: (payload: {
    date: string;
    time: string;
    mode: 'Video Clinic' | 'In-Person Lab';
    agendaFocus: string;
  }) => void;
  submitPulseCheck: (payload: {
    moodLabel: string;
    anxiety: number;
    confidence: number;
    note: string;
  }) => void;
  courseCorrectRoadmap: (payload: {
    title: string;
    reason: string;
    swapModuleId?: string;
    replacementTitle?: string;
    replacementCareerTag?: string;
    pivotCareerId?: string;
  }) => void;
  toggleConsultationActionItem: (consultationId: string, actionId: string) => void;
  updateClinicalNote: (
    consultationId: string,
    updates: Partial<ConsultationSession['clinicalNotes']>
  ) => void;
  steerLearnerStory: (payload: {
    title: string;
    reason: string;
    pacingPreference?: 'calm' | 'balanced' | 'explorer_boost';
    pivotCareerId?: string;
    addAsSecondary?: boolean;
    swapModuleId?: string;
    replacementTitle?: string;
  }) => void;
  addLearnerSideQuest: (title: string) => void;
  toggleLearnerSideQuest: (questId: string) => void;
  deleteLearnerSideQuest: (questId: string) => void;

  // Stage 5: Graduation
  toggleBursarySaved: (bursaryId: string) => void;
  setFeaturedAchievement: (achievementId: string) => void;
  addPortfolioItem: (payload: {
    title: string;
    careerPath: string;
    artifactType: string;
    summary: string;
    skillsDemonstrated: string[];
  }) => void;
  deletePortfolioItem: (itemId: string) => void;
  updateCareerToolkitStory: (payload: {
    headline?: string;
    personalStatement?: string;
    heroMotto?: string;
    activitiesAndAwards?: string[];
  }) => void;

  // Demo Reset
  resetDemoData: () => void;
}

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  not_started: 'in_progress',
  in_progress: 'completed',
  completed: 'not_started',
};

const todayIso = () => new Date().toISOString().slice(0, 10);

export const useMockStore = create<MockEcrStoreState>()(
  persist(
    (set, get) => ({
      role: 'learner',
      activeSection: 'home',
      ecr: cloneInitialEcr(),
      rewards: createInitialMomentumState(),
      authSession: createInitialAuthSession(),
      appearance: createInitialAppearance(),
      onboarding: createInitialOnboardingState(),
      mentorProfile: createInitialMentorProfile(),
      mentorCaseload: createInitialMentorCaseload(),
      activeCaseloadStudentId: 'learner-alex-g10',
      mentorRequests: createInitialMentorRequests(),
      tourActive: false,
      characterTourActive: false,
      lastSavedAt: new Date().toISOString(),
      resetCount: 0,
      welcomeBannerId: null,
      introStage: null,
      introSpecies: 'great_horned',
      pendingRegistration: null,
      introCommitted: false,
      switchingTo3D: false,
      aiDoctorSyncing: false,
      aiDoctorStatusMessage: null,

      setRole: (role) =>
        set((state) => ({
          role,
          tourActive: role === 'doctor' ? false : state.tourActive,
        })),

      setActiveSection: (activeSection) =>
        set((state) => ({
          activeSection,
          tourActive: activeSection === 'home' ? false : state.tourActive,
        })),

      startLearnerTour: () =>
        set((state) => {
          if (
            state.role !== 'learner' ||
            !state.authSession.isAuthenticated ||
            state.activeSection === 'home'
          ) {
            return state;
          }
          return { tourActive: true };
        }),

      completeLearnerTour: () =>
        set((state) => ({
          tourActive: false,
          onboarding: {
            ...withOnboardingDefaults(state.onboarding),
            hasCompletedLearnerTour: true,
          },
          lastSavedAt: new Date().toISOString(),
        })),

      skipLearnerTour: () =>
        set((state) => ({
          tourActive: false,
          onboarding: {
            ...withOnboardingDefaults(state.onboarding),
            hasCompletedLearnerTour: true,
          },
          lastSavedAt: new Date().toISOString(),
        })),

      replayLearnerTour: () =>
        set((state) => {
          if (
            state.role !== 'learner' ||
            !state.authSession.isAuthenticated ||
            state.activeSection === 'home'
          ) {
            return state;
          }
          return {
            tourActive: true,
            characterTourActive: false,
            welcomeBannerId: null,
            onboarding: {
              ...withOnboardingDefaults(state.onboarding),
              hasCompletedLearnerTour: false,
              seenViewHints: [],
              hintsEnabled: true,
            },
            lastSavedAt: new Date().toISOString(),
          };
        }),

      startCharacterTour: () =>
        set((state) => {
          if (
            state.role !== 'learner' ||
            !state.authSession.isAuthenticated ||
            state.activeSection !== 'character' ||
            state.tourActive
          ) {
            return state;
          }
          return { characterTourActive: true };
        }),

      completeCharacterTour: () =>
        set((state) => ({
          characterTourActive: false,
          onboarding: {
            ...withOnboardingDefaults(state.onboarding),
            hasCompletedCharacterTour: true,
          },
          lastSavedAt: new Date().toISOString(),
        })),

      skipCharacterTour: () =>
        set((state) => ({
          characterTourActive: false,
          onboarding: {
            ...withOnboardingDefaults(state.onboarding),
            hasCompletedCharacterTour: true,
          },
          lastSavedAt: new Date().toISOString(),
        })),

      replayCharacterTour: () =>
        set((state) => {
          if (
            state.role !== 'learner' ||
            !state.authSession.isAuthenticated ||
            state.activeSection !== 'character'
          ) {
            return state;
          }
          return {
            tourActive: false,
            characterTourActive: true,
            lastSavedAt: new Date().toISOString(),
          };
        }),

      markViewHintSeen: (viewId) =>
        set((state) => {
          const clean = viewId.trim();
          if (!clean) return state;
          const prev = withOnboardingDefaults(state.onboarding);
          if (prev.seenViewHints.includes(clean)) return state;
          return {
            onboarding: {
              ...prev,
              seenViewHints: [...prev.seenViewHints, clean],
            },
            lastSavedAt: new Date().toISOString(),
          };
        }),

      setHintsEnabled: (enabled) =>
        set((state) => ({
          tourActive: enabled ? state.tourActive : false,
          characterTourActive: enabled ? state.characterTourActive : false,
          onboarding: {
            ...withOnboardingDefaults(state.onboarding),
            hintsEnabled: Boolean(enabled),
          },
          lastSavedAt: new Date().toISOString(),
        })),

      toggleHintsEnabled: () =>
        set((state) => {
          const prev = withOnboardingDefaults(state.onboarding);
          const nextEnabled = !prev.hintsEnabled;
          return {
            tourActive: nextEnabled ? state.tourActive : false,
            characterTourActive: nextEnabled ? state.characterTourActive : false,
            onboarding: {
              ...prev,
              hintsEnabled: nextEnabled,
            },
            lastSavedAt: new Date().toISOString(),
          };
        }),

      loginAccount: ({ email, role, displayName, targetSection }) =>
        set((state) => {
          const cleanEmail = email.trim() || state.authSession.email;
          if (role === 'doctor') {
            const mentorName =
              displayName?.trim() ||
              state.mentorProfile?.name ||
              'Dr. Priya Patel';
            const nextMentorProfile: MentorProfile = {
              ...(state.mentorProfile ?? createInitialMentorProfile()),
              name: mentorName,
              email: cleanEmail || state.mentorProfile?.email || 'mentor@careerbuddy.edu',
              avatarInitials: deriveInitials(mentorName, 'CD'),
            };
            const caseload =
              state.mentorCaseload && state.mentorCaseload.length > 0
                ? state.mentorCaseload
                : createInitialMentorCaseload();
            const currentMatchesCaseload = caseload.find(
              (c) => c.id === state.activeCaseloadStudentId
            );
            const hasPopulatedDiscovery =
              (state.ecr.discovery.intake.favoriteSubjects?.length ?? 0) > 0 ||
              (state.ecr.discovery.intake.hobbies?.length ?? 0) > 0;
            const chosenRecord = currentMatchesCaseload ?? caseload[0];
            const nextEcr = hasPopulatedDiscovery
              ? {
                  ...state.ecr,
                  learner: {
                    ...state.ecr.learner,
                    mentorName: nextMentorProfile.name,
                    mentorCredential: nextMentorProfile.credential,
                  },
                }
              : {
                  ...structuredClone(chosenRecord.ecr),
                  learner: {
                    ...chosenRecord.ecr.learner,
                    mentorName: nextMentorProfile.name,
                    mentorCredential: nextMentorProfile.credential,
                  },
                };

            return {
              role: 'doctor',
              activeSection: targetSection ?? 'overview',
              welcomeBannerId: null,
              tourActive: false,
              mentorProfile: nextMentorProfile,
              mentorCaseload: caseload,
              activeCaseloadStudentId: nextEcr.learner.id,
              ecr: nextEcr,
              authSession: {
                isAuthenticated: true,
                email: cleanEmail,
                displayName: mentorName,
                isCustomRegistered: state.authSession.isCustomRegistered,
              },
            };
          }

          const fallbackName = state.ecr.learner.name;
          return {
            role,
            activeSection: targetSection ?? 'overview',
            welcomeBannerId: Date.now(),
            tourActive: false,
            authSession: {
              isAuthenticated: true,
              email: cleanEmail,
              displayName: displayName?.trim() || fallbackName,
              isCustomRegistered: state.authSession.isCustomRegistered,
            },
          };
        }),

      loadDemoHeroAccount: () =>
        set((state) => {
          const demoEcr = cloneInitialEcr();
          demoEcr.discovery.firstContactCompleted = true;
          demoEcr.discovery.status = 'completed';
          const baseRewards = createInitialMomentumState();
          const demoTotalXp = 115; // Level 4 mid-quest hero
          const rankEval = evaluateRankAndBadges(baseRewards, demoTotalXp);
          const demoRewards: CareerMomentumState = {
            ...baseRewards,
            totalPoints: demoTotalXp,
            level: getLevelFromXp(demoTotalXp),
            careerCoins: 145,
            currentRank: rankEval.currentRank,
            starsEarned: rankEval.starsEarned,
            unlockedBadges: rankEval.unlockedBadges,
            hearts: MAX_FOCUS_HEARTS,
            maxHearts: MAX_FOCUS_HEARTS,
            heartRegenStartedAt: null,
            failStreak: 0,
            focusedFlowActive: false,
            groundedShieldUntil: null,
            lastPulseHeartAt: null,
            totalModuleFails: 0,
            reducedMotion3D: state.rewards.reducedMotion3D,
            userExplicit3DChoice: state.rewards.userExplicit3DChoice,
            soundEnabled: state.rewards.soundEnabled,
          };
          const synced = syncDynamicProgression(demoEcr, demoRewards, 'learner');
          return {
            role: 'learner',
            activeSection: 'overview',
            welcomeBannerId: Date.now(),
            tourActive: false,
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
            authSession: {
              isAuthenticated: true,
              displayName: demoEcr.learner.name,
              email: 'alex.mokoena@willowridge.edu',
              isCustomRegistered: false,
            },
          };
        }),

      registerAccount: ({
        fullName,
        email,
        role,
        gradeOrCredential,
        school,
        callsign,
        companionName,
        heroMotto,
        avatarDataUrl,
        owlSpecies,
        targetSection,
        deferWelcomeBanner,
      }) =>
        set((state) => {
          const cleanName = fullName.trim() || 'Explorer';
          if (role === 'learner') {
            const freshEcr = createFreshLearnerEcr({
              fullName: cleanName,
              callsign,
              companionName,
              heroMotto,
              grade: gradeOrCredential,
              school,
              avatarDataUrl,
              owlSpecies,
            });
            const freshRewards: CareerMomentumState = {
              ...createInitialMomentumState(),
              streakDays: 1,
              hearts: MAX_FOCUS_HEARTS,
              maxHearts: MAX_FOCUS_HEARTS,
              heartRegenStartedAt: null,
              failStreak: 0,
              focusedFlowActive: false,
              groundedShieldUntil: null,
              lastPulseHeartAt: null,
              totalModuleFails: 0,
              reducedMotion3D: state.rewards.reducedMotion3D,
              userExplicit3DChoice: state.rewards.userExplicit3DChoice,
              soundEnabled: state.rewards.soundEnabled,
            };
            const synced = syncDynamicProgression(freshEcr, freshRewards, 'learner');
            return {
              role: 'learner',
              activeSection: targetSection ?? 'overview',
              welcomeBannerId: deferWelcomeBanner ? null : Date.now(),
              tourActive: false,
              onboarding: createInitialOnboardingState(),
              lastSavedAt: new Date().toISOString(),
              ecr: synced.ecr,
              rewards: synced.rewards,
              authSession: {
                isAuthenticated: true,
                email: email.trim(),
                displayName: cleanName,
                isCustomRegistered: true,
              },
            };
          }

          const nextMentorProfile: MentorProfile = {
            ...(state.mentorProfile ?? createInitialMentorProfile()),
            name: cleanName,
            credential:
              gradeOrCredential?.trim() ||
              state.mentorProfile?.credential ||
              'Clinical Career Mentor, Ed.D.',
            email: email.trim(),
            avatarInitials: deriveInitials(cleanName, 'CD'),
          };
          const caseload =
            state.mentorCaseload && state.mentorCaseload.length > 0
              ? state.mentorCaseload
              : createInitialMentorCaseload();
          const hasPopulatedDiscovery =
            (state.ecr.discovery.intake.favoriteSubjects?.length ?? 0) > 0 ||
            (state.ecr.discovery.intake.hobbies?.length ?? 0) > 0;
          const seedRecord = hasPopulatedDiscovery
            ? state.ecr
            : structuredClone(caseload[0].ecr);

          return {
            role: 'doctor',
            activeSection: targetSection ?? 'overview',
            welcomeBannerId: null,
            tourActive: false,
            lastSavedAt: new Date().toISOString(),
            mentorProfile: nextMentorProfile,
            mentorCaseload: caseload,
            activeCaseloadStudentId: seedRecord.learner.id,
            authSession: {
              isAuthenticated: true,
              email: email.trim(),
              displayName: cleanName,
              isCustomRegistered: true,
            },
            ecr: {
              ...seedRecord,
              learner: {
                ...seedRecord.learner,
                mentorName: nextMentorProfile.name,
                mentorCredential: nextMentorProfile.credential,
              },
            },
          };
        }),

      startOwlIntro: (payload) =>
        set({
          introStage: 'picking_owl',
          pendingRegistration: payload,
          introCommitted: false,
          tourActive: false,
          welcomeBannerId: null,
        }),

      selectIntroSpecies: (species) =>
        set({
          introSpecies: species,
          introStage: 'cutscene',
        }),

      beginIntroLoader: () =>
        set({
          introStage: 'loading',
        }),

      commitIntroRegistration: () => {
        const state = get();
        if (!state.pendingRegistration || state.introCommitted) {
          return;
        }
        const payload = state.pendingRegistration;
        const species = state.introSpecies;
        set({ introCommitted: true });
        get().registerAccount({
          ...payload,
          owlSpecies: species,
          targetSection: 'discovery',
          deferWelcomeBanner: true,
        });
      },

      beginPartingClouds: () => {
        const state = get();
        if (state.pendingRegistration && !state.introCommitted) {
          state.commitIntroRegistration();
        }
        set({
          introStage: 'parting_clouds',
        });
      },

      finishOwlIntro: () => {
        const state = get();
        if (state.pendingRegistration && !state.introCommitted) {
          state.commitIntroRegistration();
        }
        set({
          introStage: null,
          pendingRegistration: null,
          introCommitted: false,
          welcomeBannerId: Date.now(),
        });
      },

      cancelOwlIntro: () =>
        set({
          introStage: null,
          pendingRegistration: null,
          introCommitted: false,
        }),

      logoutToHome: () =>
        set((state) => ({
          activeSection: 'home',
          welcomeBannerId: null,
          tourActive: false,
          introStage: null,
          pendingRegistration: null,
          introCommitted: false,
          authSession: {
            ...state.authSession,
            isAuthenticated: false,
          },
        })),

      dismissWelcomeBanner: () => set({ welcomeBannerId: null }),

      appendEvidence: (entry) =>
        set((state) => {
          const cleanText = entry.rawText.trim();
          const hasTags = Boolean(entry.tags && entry.tags.length > 0);
          const hasTranscripts = Boolean(
            entry.voiceTranscripts && entry.voiceTranscripts.length > 0
          );
          if (!cleanText && !hasTags && !hasTranscripts) return state;

          const nextEntry: LearnerEvidenceEntry = {
            ...entry,
            rawText: cleanText,
            id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            capturedAt: new Date().toISOString(),
          };
          const prevLedger = state.ecr.evidenceLedger ?? [];
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              evidenceLedger: [nextEntry, ...prevLedger].slice(0, 120),
            },
          };
        }),

      syncDiscoveryWithAiDoctor: async () => {
        const snapshot = get();
        set({
          aiDoctorSyncing: true,
          aiDoctorStatusMessage:
            "Dr Who's-Who · AI Career Doctor is reading your story and crafting your Career Village...",
        });
        try {
          const result = await runDiscoveryA2AGather(
            snapshot.ecr,
            snapshot.ecr.evidenceLedger ?? []
          );
          set((state) => {
            const shouldReplaceReports =
              state.ecr.diagnosis.reports.length === 0 ||
              !state.ecr.diagnosis.publishedToLearner;
            const nextReports = shouldReplaceReports
              ? result.synthesizedReports
              : state.ecr.diagnosis.reports;

            const updatedEcr: ElectronicCareerRecord = {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                aiDoctorGuidance: result.learnerGuidance,
                privateClinicalNotes: [
                  ...result.doctorOnlyNotes,
                  ...state.ecr.discovery.privateClinicalNotes,
                ].slice(0, 40),
              },
              diagnosis: {
                ...state.ecr.diagnosis,
                status:
                  state.ecr.diagnosis.status === 'not_started'
                    ? 'in_progress'
                    : state.ecr.diagnosis.status,
                publishedToLearner: true,
                publishedAt: todayIso(),
                diagnosedAt: todayIso(),
                diagnosticSummary:
                  state.ecr.diagnosis.diagnosticSummary || result.diagnosticSummary,
                reports: nextReports,
              },
              a2aTaskHistory: [
                result.rootTask,
                ...(state.ecr.a2aTaskHistory ?? []),
              ].slice(0, 25),
            };
            const synced = syncDynamicProgression(
              updatedEcr,
              state.rewards,
              state.role
            );
            return {
              aiDoctorSyncing: false,
              aiDoctorStatusMessage: null,
              lastSavedAt: new Date().toISOString(),
              ecr: synced.ecr,
              rewards: synced.rewards,
            };
          });
        } catch {
          set({ aiDoctorSyncing: false, aiDoctorStatusMessage: null });
        }
      },

      syncPathPlanWithAiDoctor: async (selectedCareerIds) => {
        const snapshot = get();
        const ids =
          selectedCareerIds ?? snapshot.ecr.curriculum.selectedCareerIds;
        set({
          aiDoctorSyncing: true,
          aiDoctorStatusMessage:
            "Dr Who's-Who · AI Career Doctor is tailoring your Skill Academy plan...",
        });
        try {
          const result = await runPathSelectionA2APlan(
            snapshot.ecr,
            ids,
            snapshot.ecr.evidenceLedger ?? []
          );
          set((state) => {
            const updatedEcr: ElectronicCareerRecord = {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                status:
                  state.ecr.curriculum.status === 'not_started'
                    ? 'in_progress'
                    : state.ecr.curriculum.status,
                planSubtitle: result.planSubtitle,
                subjectRecommendations:
                  result.subjectRecommendations.length > 0
                    ? result.subjectRecommendations
                    : state.ecr.curriculum.subjectRecommendations,
              },
              a2aTaskHistory: [
                result.task,
                ...(state.ecr.a2aTaskHistory ?? []),
              ].slice(0, 25),
            };
            const synced = syncDynamicProgression(
              updatedEcr,
              state.rewards,
              state.role
            );
            return {
              aiDoctorSyncing: false,
              aiDoctorStatusMessage: null,
              lastSavedAt: new Date().toISOString(),
              ecr: synced.ecr,
              rewards: synced.rewards,
            };
          });
        } catch {
          set({ aiDoctorSyncing: false, aiDoctorStatusMessage: null });
        }
      },

      syncPulseWithAiDoctor: async (pulse) => {
        const snapshot = get();
        set({
          aiDoctorSyncing: true,
          aiDoctorStatusMessage:
            "Dr Who's-Who · AI Career Doctor is reviewing your Mood Pulse...",
        });
        try {
          const result = await runPulseCheckA2AGuidance(
            snapshot.ecr,
            pulse,
            snapshot.ecr.evidenceLedger ?? []
          );
          set((state) => {
            const updatedEcr: ElectronicCareerRecord = {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                privateClinicalNotes: [
                  ...result.doctorOnlyNotes,
                  ...state.ecr.discovery.privateClinicalNotes,
                ].slice(0, 40),
              },
              checkins: {
                ...state.ecr.checkins,
                status:
                  state.ecr.checkins.status === 'not_started'
                    ? 'in_progress'
                    : state.ecr.checkins.status,
                aiCheckinGuidance: result.learnerGuidance,
              },
              a2aTaskHistory: [
                result.task,
                ...(state.ecr.a2aTaskHistory ?? []),
              ].slice(0, 25),
            };
            const synced = syncDynamicProgression(
              updatedEcr,
              state.rewards,
              state.role
            );
            return {
              aiDoctorSyncing: false,
              aiDoctorStatusMessage: null,
              lastSavedAt: new Date().toISOString(),
              ecr: synced.ecr,
              rewards: synced.rewards,
            };
          });
        } catch {
          set({ aiDoctorSyncing: false, aiDoctorStatusMessage: null });
        }
      },

      syncToolkitWithAiDoctor: async () => {
        const snapshot = get();
        try {
          const result = await runToolkitA2ASynthesis(
            snapshot.ecr,
            snapshot.ecr.evidenceLedger ?? []
          );
          if (!result.cvPreview) return;
          set((state) => ({
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              graduation: {
                ...state.ecr.graduation,
                careerToolkit: {
                  ...state.ecr.graduation.careerToolkit,
                  cvPreview: result.cvPreview ?? state.ecr.graduation.careerToolkit.cvPreview,
                },
              },
              a2aTaskHistory: [
                result.task,
                ...(state.ecr.a2aTaskHistory ?? []),
              ].slice(0, 25),
            },
          }));
        } catch {
          // Non-blocking toolkit refresh
        }
      },

      awardMomentumTask: (taskId, points, sourceLabel) =>
        set((state) => {
          const nextRewards = applyMomentumPoints(
            state.rewards,
            taskId,
            points,
            sourceLabel
          );
          const synced = syncDynamicProgression(state.ecr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        }),

      dismissRewardCelebration: () =>
        set((state) => ({
          rewards: {
            ...state.rewards,
            lastCelebration: null,
          },
        })),

      syncHeartRegen: (nowMs = Date.now()) =>
        set((state) => {
          const regenMs = getHeartRegenMs(state.ecr.learner.owlAppearance?.species);
          const recovered = computeRecoveredHearts(state.rewards, nowMs, regenMs);
          const prevHearts = state.rewards.hearts ?? MAX_FOCUS_HEARTS;
          const prevStart = state.rewards.heartRegenStartedAt ?? null;
          const prevMax = state.rewards.maxHearts ?? MAX_FOCUS_HEARTS;
          if (
            recovered.hearts === prevHearts &&
            recovered.heartRegenStartedAt === prevStart &&
            recovered.maxHearts === prevMax
          ) {
            return state;
          }
          if (recovered.recoveredCount > 0 && state.role !== 'doctor') {
            soundEngine.heartRestore(state.rewards.soundEnabled ?? true);
          }
          return {
            rewards: {
              ...state.rewards,
              hearts: recovered.hearts,
              maxHearts: recovered.maxHearts,
              heartRegenStartedAt: recovered.heartRegenStartedAt,
            },
          };
        }),

      recordModuleFailure: (moduleId, reasonLabel, nowMs = Date.now()) =>
        set((state) => {
          // Strict Career Doctor bypass — doctors never lose hearts or trigger learner debuffs
          if (state.role === 'doctor') return state;

          const targetMod = state.ecr.curriculum.growthPlanModules.find(
            (m) => m.id === moduleId
          );
          // Already-completed modules are in calm replay mode — never penalize replays
          if (targetMod?.status === 'completed') return state;

          const regenMs = getHeartRegenMs(state.ecr.learner.owlAppearance?.species);
          const recovered = computeRecoveredHearts(state.rewards, nowMs, regenMs);
          const nextHearts = Math.max(0, recovered.hearts - 1);
          const nextRegenStartedAt =
            nextHearts >= recovered.maxHearts
              ? null
              : recovered.hearts >= recovered.maxHearts
                ? nowMs
                : (recovered.heartRegenStartedAt ?? nowMs);

          const nextFailStreak = Math.min(
            MAX_FAIL_STREAK,
            (state.rewards.failStreak ?? 0) + 1
          );
          const nextTotalFails = (state.rewards.totalModuleFails ?? 0) + 1;

          soundEngine.heartRest(state.rewards.soundEnabled ?? true);

          // Update ONLY game state (`rewards`) and module attempt status.
          // NEVER mutate clinical `ecr.discovery.emotionalMapping`!
          const nextModules = state.ecr.curriculum.growthPlanModules.map((mod) =>
            mod.id === moduleId && mod.status === 'not_started'
              ? { ...mod, status: 'in_progress' as TaskStatus }
              : mod
          );

          const statusNote =
            nextHearts === 0
              ? `Your Owl is resting! Next heart in ~${recovered.regenIntervalLabel} — or check in with Mentor for +1 ♥ free.`
              : `${nextHearts}/${recovered.maxHearts} Focus Hearts left · Calmness & Confidence eased briefly.`;

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: {
              ...state.rewards,
              hearts: nextHearts,
              maxHearts: recovered.maxHearts,
              heartRegenStartedAt: nextRegenStartedAt,
              failStreak: nextFailStreak,
              totalModuleFails: nextTotalFails,
              sessionCombo: 0,
              focusedFlowActive: false,
              lastCelebration: {
                id: `heart-rest-${nowMs}`,
                kind: 'heart_rest',
                pointsAdded: 0,
                sourceLabel:
                  reasonLabel ||
                  `Take a breath on "${targetMod?.title ?? 'this module'}"`,
                statusNote,
              },
            },
            ecr: {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                status: deriveCurriculumStatus(nextModules),
                growthPlanModules: nextModules,
              },
            },
          };
        }),

      setChallengerCapacity: (capacity) =>
        set((state) => ({
          rewards: {
            ...state.rewards,
            challengerCapacity: Math.max(25, Math.round(capacity)),
          },
        })),

      claimQuestReward: (questId) =>
        set((state) => {
          const quests = state.rewards.quests ?? createInitialQuests();
          const target = quests.find((q) => q.id === questId);
          if (!target || target.claimed || target.progress < target.target) {
            return state;
          }
          const prevLevel = getLevelFromXp(state.rewards.totalPoints);
          const nextTotal = state.rewards.totalPoints + target.rewardXp;
          const nextLevel = getLevelFromXp(nextTotal);
          const rankEval = evaluateRankAndBadges(state.rewards, nextTotal);

          soundEngine.questClaim(state.rewards.soundEnabled ?? true);
          const nextRewards: CareerMomentumState = {
            ...state.rewards,
            totalPoints: nextTotal,
            level: nextLevel,
            currentRank: rankEval.currentRank,
            starsEarned: rankEval.starsEarned,
            unlockedBadges: rankEval.unlockedBadges,
            careerCoins: (state.rewards.careerCoins ?? 0) + target.rewardCoins,
            quests: quests.map((q) =>
              q.id === questId ? { ...q, claimed: true } : q
            ),
            lastCelebration: {
              id: `quest-${Date.now()}`,
              pointsAdded: target.rewardXp,
              coinsAdded: target.rewardCoins,
              leveledUpTo: nextLevel > prevLevel ? nextLevel : undefined,
              newlyUnlockedBadge: rankEval.newlyUnlockedBadge,
              sourceLabel: `Quest Claimed: ${target.title}`,
            },
          };
          const synced = syncDynamicProgression(state.ecr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        }),

      purchaseCosmetic: (cosmeticId) =>
        set((state) => {
          const item = COMPANION_COSMETICS.find((c) => c.id === cosmeticId);
          const unlocked = state.rewards.unlockedCosmetics ?? ['default'];
          if (!item || unlocked.includes(cosmeticId)) return state;
          if ((state.rewards.careerCoins ?? 0) < item.cost) return state;
          soundEngine.questClaim(state.rewards.soundEnabled ?? true);
          const nextRewards: CareerMomentumState = {
            ...state.rewards,
            careerCoins: state.rewards.careerCoins - item.cost,
            unlockedCosmetics: [...unlocked, cosmeticId],
            equippedCosmetic: cosmeticId,
            hasCustomizedCharacter: true,
          };
          const synced = syncDynamicProgression(state.ecr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        }),

      equipCosmetic: (cosmeticId) =>
        set((state) => {
          const unlocked = state.rewards.unlockedCosmetics ?? ['default'];
          if (!unlocked.includes(cosmeticId)) return state;
          soundEngine.click(state.rewards.soundEnabled ?? true);
          const nextRewards: CareerMomentumState = {
            ...state.rewards,
            equippedCosmetic: cosmeticId,
            hasCustomizedCharacter: true,
          };
          const synced = syncDynamicProgression(state.ecr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        }),

      toggleSound: () =>
        set((state) => ({
          rewards: {
            ...state.rewards,
            soundEnabled: !(state.rewards.soundEnabled ?? true),
          },
        })),

      toggleReducedMotion3D: () =>
        set((state) => {
          const currently2D = state.rewards.reducedMotion3D ?? false;
          if (currently2D) {
            // Defer heavy WebGL 3D mount behind the animated RegistrationLoader
            return { switchingTo3D: true };
          }
          return {
            rewards: {
              ...state.rewards,
              reducedMotion3D: true,
              userExplicit3DChoice: true,
            },
          };
        }),

      commitSwitchTo3D: () =>
        set((state) => ({
          rewards: {
            ...state.rewards,
            reducedMotion3D: false,
            userExplicit3DChoice: true,
          },
        })),

      finishSwitchTo3D: () => set({ switchingTo3D: false }),

      setColorTheme: (colorTheme) =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          const theme = COLOR_THEME_MAP[colorTheme];
          return {
            appearance: {
              ...state.appearance,
              colorTheme,
              followDeviceTheme: false,
              hasCustomThemeChoice: true,
              lastLightTheme:
                theme && !theme.isDark
                  ? colorTheme
                  : state.appearance.lastLightTheme,
            },
          };
        }),

      syncDeviceDefaultTheme: (isPwaMode) =>
        set((state) => {
          const shouldFollow =
            state.appearance.followDeviceTheme !== false &&
            !state.appearance.hasCustomThemeChoice;
          if (!shouldFollow) {
            return state;
          }
          const resolved = resolveDeviceDefaultTheme({ isPwaMode });
          if (
            state.appearance.colorTheme === resolved.colorTheme &&
            state.appearance.lastLightTheme === resolved.lastLightTheme
          ) {
            return state;
          }
          return {
            appearance: {
              ...state.appearance,
              colorTheme: resolved.colorTheme,
              lastLightTheme: resolved.lastLightTheme,
              followDeviceTheme: true,
            },
          };
        }),

      applyPwaDefaultTheme: () => {
        get().syncDeviceDefaultTheme(true);
      },

      setFollowDeviceTheme: (enabled, isPwaMode) =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          if (!enabled) {
            return {
              appearance: {
                ...state.appearance,
                followDeviceTheme: false,
                hasCustomThemeChoice: true,
              },
            };
          }
          const resolved = resolveDeviceDefaultTheme({ isPwaMode });
          return {
            appearance: {
              ...state.appearance,
              colorTheme: resolved.colorTheme,
              lastLightTheme: resolved.lastLightTheme,
              followDeviceTheme: true,
              hasCustomThemeChoice: false,
            },
          };
        }),

      toggleDarkTheme: () =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          const current = COLOR_THEME_MAP[state.appearance.colorTheme];
          const nextTheme = current?.isDark
            ? state.appearance.lastLightTheme || 'ocean'
            : 'dark';
          return {
            appearance: {
              ...state.appearance,
              colorTheme: nextTheme,
              followDeviceTheme: false,
              hasCustomThemeChoice: true,
            },
          };
        }),

      setFallingEffect: (fallingEffect) =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            appearance: {
              ...state.appearance,
              fallingEffect,
            },
          };
        }),

      setEffectIntensity: (effectIntensity) =>
        set((state) => ({
          appearance: {
            ...state.appearance,
            effectIntensity,
          },
        })),

      setSidebarAutoCloseMinutes: (sidebarAutoCloseMinutes) =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            appearance: {
              ...state.appearance,
              sidebarAutoCloseMinutes,
            },
          };
        }),

      setGlassTransparency: (glassTransparency) =>
        set((state) => ({
          appearance: {
            ...state.appearance,
            glassTransparency: Math.max(
              0,
              Math.min(100, Math.round(glassTransparency))
            ),
          },
        })),

      toggleGlassOnAllThemes: () =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          const current = state.appearance?.glassOnAllThemes ?? true;
          return {
            appearance: {
              ...state.appearance,
              glassOnAllThemes: !current,
            },
          };
        }),

      setGlassStyle: (glassStyle) =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            appearance: {
              ...state.appearance,
              glassStyle,
            },
          };
        }),

      toggleGlassAmbientGlow: () =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          const current = state.appearance?.glassAmbientGlow ?? true;
          return {
            appearance: {
              ...state.appearance,
              glassAmbientGlow: !current,
            },
          };
        }),

      updateLearnerProfile: (updates) =>
        set((state) => {
          const nextName = updates.name?.trim() || state.ecr.learner.name;
          const initials = nextName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase() ?? '')
            .join('') || state.ecr.learner.avatarInitials;
          const normalizedOwl = updates.owlAppearance
            ? normalizeAeroOwlAppearance(updates.owlAppearance)
            : state.ecr.learner.owlAppearance;
          const touchedCharacter =
            state.role === 'learner' &&
            (updates.callsign !== undefined ||
              updates.companionName !== undefined ||
              updates.heroMotto !== undefined ||
              updates.playstyle !== undefined ||
              updates.avatarEmblem !== undefined ||
              updates.owlAppearance !== undefined);
          const nextEcr: ElectronicCareerRecord = {
            ...state.ecr,
            learner: {
              ...state.ecr.learner,
              ...updates,
              name: nextName,
              preferredName:
                updates.preferredName?.trim() ||
                state.ecr.learner.preferredName,
              avatarInitials: initials,
              ...(normalizedOwl ? { owlAppearance: normalizedOwl } : {}),
            },
          };
          if (!touchedCharacter) {
            return {
              lastSavedAt: new Date().toISOString(),
              ecr: nextEcr,
            };
          }
          const prevSpecies = state.ecr.learner.owlAppearance?.species ?? 'great_horned';
          const nextSpecies = normalizedOwl?.species ?? prevSpecies;
          let nextRewards: CareerMomentumState = {
            ...state.rewards,
            hasCustomizedCharacter: true,
          };
          // Fair anti-exploit scaling when switching owl species mid-recharge (preserves % progress)
          if (
            state.role !== 'doctor' &&
            prevSpecies !== nextSpecies &&
            (state.rewards.hearts ?? MAX_FOCUS_HEARTS) < (state.rewards.maxHearts ?? MAX_FOCUS_HEARTS) &&
            typeof state.rewards.heartRegenStartedAt === 'number'
          ) {
            const nowMs = Date.now();
            const oldInterval = getHeartRegenMs(prevSpecies);
            const newInterval = getHeartRegenMs(nextSpecies);
            const settled = computeRecoveredHearts(state.rewards, nowMs, oldInterval);
            if (settled.hearts < settled.maxHearts && settled.heartRegenStartedAt !== null) {
              const oldElapsed = Math.max(0, nowMs - settled.heartRegenStartedAt);
              const progressRatio = Math.min(0.9999, oldElapsed / oldInterval);
              nextRewards = {
                ...nextRewards,
                hearts: settled.hearts,
                maxHearts: settled.maxHearts,
                heartRegenStartedAt: nowMs - Math.round(progressRatio * newInterval),
              };
            } else {
              nextRewards = {
                ...nextRewards,
                hearts: settled.hearts,
                maxHearts: settled.maxHearts,
                heartRegenStartedAt: settled.heartRegenStartedAt,
              };
            }
          }
          const synced = syncDynamicProgression(nextEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        }),

      updateEmotionalMapping: (updates) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              emotionalMapping: {
                ...state.ecr.discovery.emotionalMapping,
                ...updates,
                lastUpdated: todayIso(),
              },
            },
          },
        })),

      saveDiscoveryFirstContact: ({ intake, emotionalMapping }) => {
        set((state) => {
          const nextRewards = applyMomentumPoints(
            state.rewards,
            'discovery-first-contact',
            DISCOVERY_FIRST_CONTACT_POINTS,
            'Zone 1 · Origin Story Complete'
          );
          const mergedIntake = {
            ...state.ecr.discovery.intake,
            ...intake,
            intakeCompletedDate: todayIso(),
          };
          const mergedEm = {
            ...state.ecr.discovery.emotionalMapping,
            ...emotionalMapping,
            lastUpdated: todayIso(),
          };
          const nowIso = new Date().toISOString();
          const newEvidence: LearnerEvidenceEntry[] = [];
          if (mergedIntake.hobbies.length > 0) {
            newEvidence.push({
              id: `ev-hobbies-${Date.now()}`,
              stageId: 'discovery',
              promptId: 'discovery:hobbies',
              promptLabel: 'Hobbies & Energizers',
              rawText: mergedIntake.hobbies.join(', '),
              tags: mergedIntake.hobbies,
              voiceTranscripts: (mergedIntake.voiceNotes?.hobbies ?? [])
                .map((c) => c.transcript || '')
                .filter(Boolean),
              capturedAt: nowIso,
            });
          }
          if (
            mergedIntake.favoriteSubjects.length > 0 ||
            mergedIntake.challengingSubjects.length > 0
          ) {
            newEvidence.push({
              id: `ev-subj-${Date.now() + 1}`,
              stageId: 'discovery',
              promptId: 'discovery:subjects',
              promptLabel: 'Loved vs. Draining Subjects',
              rawText: `Love: ${mergedIntake.favoriteSubjects.join(', ') || 'none'} | Drain: ${mergedIntake.challengingSubjects.join(', ') || 'none'}`,
              tags: mergedIntake.favoriteSubjects,
              voiceTranscripts: (mergedIntake.voiceNotes?.subjects ?? [])
                .map((c) => c.transcript || '')
                .filter(Boolean),
              capturedAt: nowIso,
            });
          }
          if (mergedIntake.farFetchedDreams.trim()) {
            newEvidence.push({
              id: `ev-dream-${Date.now() + 2}`,
              stageId: 'discovery',
              promptId: 'discovery:dreams',
              promptLabel: 'Far-Fetched Dream',
              rawText: mergedIntake.farFetchedDreams.trim(),
              voiceTranscripts: (mergedIntake.voiceNotes?.dreams ?? [])
                .map((c) => c.transcript || '')
                .filter(Boolean),
              capturedAt: nowIso,
            });
          }
          if (
            mergedEm.selectedMood.trim() ||
            mergedEm.recordedFears.length > 0 ||
            mergedEm.recordedHopes.length > 0 ||
            mergedEm.learnerCheckinQuote.trim()
          ) {
            newEvidence.push({
              id: `ev-em-${Date.now() + 3}`,
              stageId: 'discovery',
              promptId: 'discovery:emotional-mapping',
              promptLabel: 'Emotional Mapping Snapshot',
              rawText: [
                mergedEm.selectedMood ? `Mood: ${mergedEm.selectedMood}` : '',
                mergedEm.recordedFears.length
                  ? `Fears: ${mergedEm.recordedFears.join('; ')}`
                  : '',
                mergedEm.recordedHopes.length
                  ? `Hopes: ${mergedEm.recordedHopes.join('; ')}`
                  : '',
                mergedEm.learnerCheckinQuote.trim(),
              ]
                .filter(Boolean)
                .join(' · '),
              voiceTranscripts: [
                ...(mergedEm.voiceNotes?.fears ?? []),
                ...(mergedEm.voiceNotes?.hopes ?? []),
              ]
                .map((c) => c.transcript || '')
                .filter(Boolean),
              capturedAt: nowIso,
            });
          }

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              status: 'completed',
              firstContactCompleted: true,
              intake: mergedIntake,
              emotionalMapping: mergedEm,
            },
            evidenceLedger: [
              ...newEvidence,
              ...(state.ecr.evidenceLedger ?? []),
            ].slice(0, 120),
          };
          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: nowIso,
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        });
        void get().syncDiscoveryWithAiDoctor();
      },

      addDiscoveryClinicalNote: ({ category, riskTag, content }) => {
        const trimmed = content.trim();
        if (!trimmed) return;
        const now = new Date();
        const stamp = `${now.toISOString().slice(0, 10)} ${now
          .toTimeString()
          .slice(0, 5)}`;
        set((state) => ({
          lastSavedAt: now.toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              privateClinicalNotes: [
                {
                  id: `pn-${Date.now()}`,
                  createdAt: stamp,
                  author: state.ecr.learner.mentorName,
                  category,
                  riskTag,
                  content: trimmed,
                },
                ...state.ecr.discovery.privateClinicalNotes,
              ],
            },
          },
        }));
      },

      deleteDiscoveryClinicalNote: (noteId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              privateClinicalNotes:
                state.ecr.discovery.privateClinicalNotes.filter(
                  (n) => n.id !== noteId
                ),
            },
          },
        })),

      addEmotionalItem: (type, text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        set((state) => {
          const em = state.ecr.discovery.emotionalMapping;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                emotionalMapping: {
                  ...em,
                  recordedFears:
                    type === 'fear' ? [...em.recordedFears, trimmed] : em.recordedFears,
                  recordedHopes:
                    type === 'hope' ? [...em.recordedHopes, trimmed] : em.recordedHopes,
                  lastUpdated: todayIso(),
                },
              },
            },
          };
        });
      },

      removeEmotionalItem: (type, index) =>
        set((state) => {
          const em = state.ecr.discovery.emotionalMapping;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                emotionalMapping: {
                  ...em,
                  recordedFears:
                    type === 'fear'
                      ? em.recordedFears.filter((_, i) => i !== index)
                      : em.recordedFears,
                  recordedHopes:
                    type === 'hope'
                      ? em.recordedHopes.filter((_, i) => i !== index)
                      : em.recordedHopes,
                  lastUpdated: todayIso(),
                },
              },
            },
          };
        }),

      setMicroTaskStatus: (reportId, taskId, status) =>
        set((state) => {
          const targetReport = state.ecr.diagnosis.reports.find(
            (r) => r.id === reportId
          );
          const targetTask = targetReport?.assignedExplorationMicroTasks.find(
            (t) => t.id === taskId
          );
          const nextRewards =
            status === 'completed' && targetReport && targetTask
              ? applyMomentumPoints(
                  state.rewards,
                  `microtask:${taskId}`,
                  getMicroTaskPoints(targetReport),
                  targetTask.title
                )
              : state.rewards;

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: nextRewards,
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                reports: state.ecr.diagnosis.reports.map((report) =>
                  report.id !== reportId
                    ? report
                    : {
                        ...report,
                        assignedExplorationMicroTasks:
                          report.assignedExplorationMicroTasks.map((task) =>
                            task.id === taskId ? { ...task, status } : task
                          ),
                      }
                ),
              },
            },
          };
        }),

      cycleMicroTaskStatus: (reportId, taskId) =>
        set((state) => {
          const targetReport = state.ecr.diagnosis.reports.find(
            (r) => r.id === reportId
          );
          const targetTask = targetReport?.assignedExplorationMicroTasks.find(
            (t) => t.id === taskId
          );
          const nextStatus = targetTask ? NEXT_STATUS[targetTask.status] : 'not_started';
          const nextRewards =
            nextStatus === 'completed' && targetReport && targetTask
              ? applyMomentumPoints(
                  state.rewards,
                  `microtask:${taskId}`,
                  getMicroTaskPoints(targetReport),
                  targetTask.title
                )
              : state.rewards;

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: nextRewards,
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                reports: state.ecr.diagnosis.reports.map((report) =>
                  report.id !== reportId
                    ? report
                    : {
                        ...report,
                        assignedExplorationMicroTasks:
                          report.assignedExplorationMicroTasks.map((task) =>
                            task.id === taskId
                              ? { ...task, status: nextStatus }
                              : task
                          ),
                      }
                ),
              },
            },
          };
        }),

      completeMicroTaskWithReflection: (reportId, taskId, reflection) =>
        set((state) => {
          const targetReport = state.ecr.diagnosis.reports.find(
            (r) => r.id === reportId
          );
          const targetTask = targetReport?.assignedExplorationMicroTasks.find(
            (t) => t.id === taskId
          );
          const nextRewards = targetReport && targetTask
            ? applyMomentumPoints(
                state.rewards,
                `microtask:${taskId}`,
                getMicroTaskPoints(targetReport),
                targetTask.title
              )
            : state.rewards;

          const cleanReflection = reflection.trim();
          const newEv: LearnerEvidenceEntry[] =
            cleanReflection && targetTask
              ? [
                  {
                    id: `ev-mt-${Date.now()}`,
                    stageId: 'diagnosis',
                    promptId: `microtask:${taskId}`,
                    promptLabel: `Mini-Quest Reflection · ${targetTask.title}`,
                    rawText: cleanReflection,
                    capturedAt: new Date().toISOString(),
                  },
                ]
              : [];

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            evidenceLedger: [...newEv, ...(state.ecr.evidenceLedger ?? [])].slice(
              0,
              120
            ),
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: state.ecr.diagnosis.reports.map((report) =>
                report.id !== reportId
                  ? report
                  : {
                      ...report,
                      assignedExplorationMicroTasks:
                        report.assignedExplorationMicroTasks.map((task) =>
                          task.id === taskId
                            ? {
                                ...task,
                                status: 'completed',
                                learnerReflection: cleanReflection || undefined,
                                completedAt: todayIso(),
                              }
                            : task
                        ),
                    }
              ),
            },
          };
          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      toggleCareerShortlist: (reportId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: state.ecr.diagnosis.reports.map((report) =>
                report.id === reportId
                  ? { ...report, isShortlisted: !report.isShortlisted }
                  : report
              ),
            },
          },
        })),

      toggleCareerSelectedPath: (reportId) =>
        set((state) => {
          const target = state.ecr.diagnosis.reports.find((r) => r.id === reportId);
          if (!target) return state;

          const currentSelectedCount = state.ecr.diagnosis.reports.filter(
            (r) => r.isSelectedPath
          ).length;

          // Enforce 1-2 primary paths cleanly: if already at 2 and selecting a 3rd, replace the oldest unselected-last or allow up to 2
          const willSelect = !target.isSelectedPath;
          let updatedReports = state.ecr.diagnosis.reports.map((report) => {
            if (report.id === reportId) {
              return {
                ...report,
                isSelectedPath: willSelect,
                isShortlisted: willSelect ? true : report.isShortlisted,
              };
            }
            return report;
          });

          if (willSelect && currentSelectedCount >= 2) {
            // Keep max 2 primary paths by unselecting the earliest previously selected one
            let dropped = false;
            updatedReports = updatedReports.map((report) => {
              if (!dropped && report.id !== reportId && report.isSelectedPath) {
                dropped = true;
                return { ...report, isSelectedPath: false };
              }
              return report;
            });
          }

          const selectedReports = updatedReports.filter((r) => r.isSelectedPath);
          const selectedIds = selectedReports.map((r) => r.id);
          const subtitle =
            selectedReports.length > 0
              ? `Active Primary Path${selectedReports.length > 1 ? 's' : ''}: ${selectedReports
                  .map((r) => r.title)
                  .join(' + ')}`
              : 'Select 1 or 2 Primary Paths in Diagnosis to personalize this plan';

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: updatedReports,
            },
            curriculum: {
              ...state.ecr.curriculum,
              selectedCareerIds: selectedIds,
              planSubtitle: subtitle,
            },
          };
          const synced = syncDynamicProgression(updatedEcr, state.rewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: synced.ecr,
            rewards: synced.rewards,
          };
        }),

      publishDiagnosis: ({ diagnosticSummary, reports }) =>
        set((state) => {
          const selectedReports = reports.filter((r) => r.isSelectedPath);
          const selectedIds = selectedReports.map((r) => r.id);
          const subtitle =
            selectedReports.length > 0
              ? `Active Primary Path${selectedReports.length > 1 ? 's' : ''}: ${selectedReports
                  .map((r) => r.title)
                  .join(' + ')}`
              : state.ecr.curriculum.planSubtitle;

          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                status: 'in_progress',
                publishedToLearner: true,
                publishedAt: todayIso(),
                diagnosedAt: todayIso(),
                diagnosticSummary: diagnosticSummary.trim(),
                reports: structuredClone(reports),
              },
              curriculum: {
                ...state.ecr.curriculum,
                selectedCareerIds: selectedIds,
                planSubtitle: subtitle,
              },
            },
          };
        }),

      setActiveIsland: (moduleId) =>
        set((state) => {
          const exists = state.ecr.curriculum.growthPlanModules.some(
            (m) => m.id === moduleId
          );
          if (!exists) return state;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                lastIslandId: moduleId,
              },
            },
          };
        }),

      completeQuestPhase: (moduleId, phase, payload) =>
        set((state) => {
          const targetMod = state.ecr.curriculum.growthPlanModules.find(
            (m) => m.id === moduleId
          );
          if (!targetMod) return state;

          // Enforce quarter locks for learners (Career Doctor has unrestricted access)
          if (state.role === 'learner') {
            const unlocks = computeStageUnlocks(state.ecr, state.rewards, state.role);
            if (!unlocks.quarterUnlocks[targetMod.quarter]?.unlocked) {
              return state;
            }
          }

          const existingPhases = targetMod.completedPhases ?? [];
          const nextCompletedPhases = existingPhases.includes(phase)
            ? existingPhases
            : [...existingPhases, phase];

          const isDiyCompletion = phase === 'diy';
          const nextStatus: TaskStatus =
            isDiyCompletion || targetMod.status === 'completed'
              ? 'completed'
              : 'in_progress';

          const cleanReflection = payload?.submittedReflection?.trim();
          const cleanProjectUrl = payload?.submittedProjectUrl?.trim();

          let nextRewards = state.rewards;
          if (isDiyCompletion) {
            nextRewards = applyMomentumPoints(
              state.rewards,
              `module:${moduleId}`,
              MODULE_TYPE_POINTS[targetMod.type],
              targetMod.title
            );
            // Editing a reflection on an already-completed module does not wipe failStreak or grant Focused Flow
            if (targetMod.status !== 'completed') {
              const finalPracticeScore =
                payload?.practiceScore ?? targetMod.practiceScore ?? 0;
              const prevFails = nextRewards.failStreak ?? 0;
              nextRewards = {
                ...nextRewards,
                failStreak:
                  finalPracticeScore >= 100 ? 0 : Math.max(0, prevFails - 1),
                focusedFlowActive:
                  finalPracticeScore >= 100
                    ? true
                    : Boolean(nextRewards.focusedFlowActive),
              };
            }
          } else if (targetMod.status !== 'completed') {
            const checkpointKey = `quest-phase:${moduleId}:${phase}`;
            if (!state.rewards.rewardedTaskIds.includes(checkpointKey)) {
              soundEngine.phaseClear(state.rewards.soundEnabled ?? true);
              nextRewards = {
                ...state.rewards,
                careerCoins:
                  (state.rewards.careerCoins ?? 0) + QUEST_PHASE_CHECKPOINT_COINS,
                rewardedTaskIds: [...state.rewards.rewardedTaskIds, checkpointKey],
              };
            }
            if (phase === 'practice' && payload?.practiceScore !== undefined) {
              const prevFails = nextRewards.failStreak ?? 0;
              nextRewards = {
                ...nextRewards,
                failStreak:
                  payload.practiceScore >= 100 ? 0 : Math.max(0, prevFails - 1),
                focusedFlowActive:
                  payload.practiceScore >= 100
                    ? true
                    : Boolean(nextRewards.focusedFlowActive),
              };
            }
          }

          const newEv: LearnerEvidenceEntry[] =
            isDiyCompletion && cleanReflection
              ? [
                  {
                    id: `ev-quest-${Date.now()}`,
                    stageId: 'curriculum',
                    promptId: `module:${moduleId}`,
                    promptLabel: `Skill Academy DIY Mission · ${targetMod.title}`,
                    rawText: cleanReflection,
                    capturedAt: new Date().toISOString(),
                  },
                ]
              : [];

          const nextModules = state.ecr.curriculum.growthPlanModules.map((mod) => {
            if (mod.id !== moduleId) return mod;
            const candidateNext: QuestPhaseId =
              isDiyCompletion || mod.status === 'completed'
                ? 'diy'
                : getNextQuestPhase(phase);
            const currentIdx = mod.questPhase
              ? QUEST_PHASE_ORDER.indexOf(mod.questPhase)
              : 0;
            const candidateIdx = QUEST_PHASE_ORDER.indexOf(candidateNext);
            const nextQuestPhase =
              QUEST_PHASE_ORDER[Math.max(currentIdx, candidateIdx)] ?? 'diy';

            return {
              ...mod,
              status: nextStatus,
              questPhase: nextQuestPhase,
              completedPhases:
                isDiyCompletion || mod.status === 'completed'
                  ? Array.from(
                      new Set([
                        ...nextCompletedPhases,
                        'learn',
                        'plan',
                        'practice',
                        'diy',
                      ] as QuestPhaseId[])
                    )
                  : nextCompletedPhases,
              planChoiceIndex:
                payload?.planChoiceIndex !== undefined
                  ? payload.planChoiceIndex
                  : mod.planChoiceIndex,
              practiceScore:
                payload?.practiceScore !== undefined
                  ? payload.practiceScore
                  : mod.practiceScore,
              quizScore:
                payload?.practiceScore !== undefined
                  ? payload.practiceScore
                  : mod.quizScore,
              diyVerified: isDiyCompletion ? true : mod.diyVerified,
              submittedReflection:
                cleanReflection !== undefined && cleanReflection.length > 0
                  ? cleanReflection
                  : mod.submittedReflection,
              submittedProjectUrl:
                cleanProjectUrl !== undefined && cleanProjectUrl.length > 0
                  ? cleanProjectUrl
                  : mod.submittedProjectUrl,
            };
          });

          const nextMilestones = isDiyCompletion
            ? state.ecr.curriculum.roadmapMilestones.map((ms) =>
                ms.linkedModuleId === moduleId ? { ...ms, completed: true } : ms
              )
            : state.ecr.curriculum.roadmapMilestones;

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            evidenceLedger: [...newEv, ...(state.ecr.evidenceLedger ?? [])].slice(
              0,
              120
            ),
            curriculum: {
              ...state.ecr.curriculum,
              status: deriveCurriculumStatus(nextModules),
              lastIslandId: moduleId,
              growthPlanModules: nextModules,
              roadmapMilestones: nextMilestones,
            },
          };

          // Great Horned Owl (Speed & Power build): +2 bonus Career Coins on first-time DIY completion!
          const isGreatHorned =
            (state.ecr.learner.owlAppearance?.species ?? 'great_horned') === 'great_horned';
          if (
            state.role !== 'doctor' &&
            isDiyCompletion &&
            targetMod.status !== 'completed' &&
            isGreatHorned
          ) {
            nextRewards = {
              ...nextRewards,
              careerCoins: (nextRewards.careerCoins ?? 0) + 2,
            };
          }

          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      setModuleStatus: (moduleId, status) =>
        set((state) => {
          const targetMod = state.ecr.curriculum.growthPlanModules.find(
            (m) => m.id === moduleId
          );
          if (!targetMod) return state;

          if (state.role === 'learner') {
            const unlocks = computeStageUnlocks(state.ecr, state.rewards, state.role);
            if (!unlocks.quarterUnlocks[targetMod.quarter]?.unlocked) {
              return state;
            }
          }

          const nextRewards =
            status === 'completed'
              ? applyMomentumPoints(
                  state.rewards,
                  `module:${moduleId}`,
                  MODULE_TYPE_POINTS[targetMod.type],
                  targetMod.title
                )
              : state.rewards;

          const nextModules = state.ecr.curriculum.growthPlanModules.map((mod) =>
            mod.id === moduleId
              ? {
                  ...mod,
                  status,
                  ...(status === 'completed'
                    ? {
                        questPhase: 'diy' as QuestPhaseId,
                        completedPhases: [
                          'learn',
                          'plan',
                          'practice',
                          'diy',
                        ] as QuestPhaseId[],
                        diyVerified: true,
                      }
                    : {}),
                }
              : mod
          );

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              status: deriveCurriculumStatus(nextModules),
              growthPlanModules: nextModules,
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                ms.linkedModuleId === moduleId
                  ? { ...ms, completed: status === 'completed' }
                  : ms
              ),
            },
          };

          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      completeModuleSubmission: (moduleId, payload) =>
        set((state) => {
          const targetMod = state.ecr.curriculum.growthPlanModules.find(
            (m) => m.id === moduleId
          );
          if (!targetMod) return state;

          if (state.role === 'learner') {
            const unlocks = computeStageUnlocks(state.ecr, state.rewards, state.role);
            if (!unlocks.quarterUnlocks[targetMod.quarter]?.unlocked) {
              return state;
            }
          }

          const basePassRewards = applyMomentumPoints(
            state.rewards,
            `module:${moduleId}`,
            MODULE_TYPE_POINTS[targetMod.type],
            targetMod.title
          );
          const nextRewards: CareerMomentumState =
            targetMod.status !== 'completed'
              ? (() => {
                  const prevFails = basePassRewards.failStreak ?? 0;
                  const isPerfectQuiz =
                    payload.quizScore !== undefined && payload.quizScore >= 100;
                  return {
                    ...basePassRewards,
                    failStreak: isPerfectQuiz ? 0 : Math.max(0, prevFails - 1),
                    focusedFlowActive: isPerfectQuiz
                      ? true
                      : Boolean(basePassRewards.focusedFlowActive),
                  };
                })()
              : basePassRewards;

          const cleanReflection = payload.submittedReflection?.trim();
          const newEv: LearnerEvidenceEntry[] =
            cleanReflection
              ? [
                  {
                    id: `ev-mod-${Date.now()}`,
                    stageId: 'curriculum',
                    promptId: `module:${moduleId}`,
                    promptLabel: `Learning Plan Reflection · ${targetMod.title}`,
                    rawText: cleanReflection,
                    capturedAt: new Date().toISOString(),
                  },
                ]
              : [];

          const nextModules = state.ecr.curriculum.growthPlanModules.map((mod) =>
            mod.id === moduleId
              ? {
                  ...mod,
                  status: 'completed' as TaskStatus,
                  questPhase: 'diy' as QuestPhaseId,
                  completedPhases: [
                    'learn',
                    'plan',
                    'practice',
                    'diy',
                  ] as QuestPhaseId[],
                  diyVerified: true,
                  ...payload,
                  submittedReflection: cleanReflection || undefined,
                }
              : mod
          );

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            evidenceLedger: [...newEv, ...(state.ecr.evidenceLedger ?? [])].slice(
              0,
              120
            ),
            curriculum: {
              ...state.ecr.curriculum,
              status: deriveCurriculumStatus(nextModules),
              lastIslandId: moduleId,
              growthPlanModules: nextModules,
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                ms.linkedModuleId === moduleId ? { ...ms, completed: true } : ms
              ),
            },
          };
          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      toggleRoadmapMilestone: (milestoneId) =>
        set((state) => {
          const target = state.ecr.curriculum.roadmapMilestones.find(
            (m) => m.id === milestoneId
          );
          if (!target) return state;

          const linkedMod = target.linkedModuleId
            ? state.ecr.curriculum.growthPlanModules.find(
                (m) => m.id === target.linkedModuleId
              )
            : undefined;

          // Prevent learners from bypassing locked quarters via linked roadmap milestones
          if (state.role === 'learner' && linkedMod) {
            const unlocks = computeStageUnlocks(state.ecr, state.rewards, state.role);
            if (!unlocks.quarterUnlocks[linkedMod.quarter]?.unlocked) {
              return state;
            }
          }

          const nextCompleted = !target.completed;

          const nextRewards = nextCompleted
            ? linkedMod
              ? applyMomentumPoints(
                  state.rewards,
                  `module:${linkedMod.id}`,
                  MODULE_TYPE_POINTS[linkedMod.type],
                  linkedMod.title
                )
              : applyMomentumPoints(
                  state.rewards,
                  `milestone:${target.id}`,
                  MILESTONE_POINTS,
                  target.title
                )
            : state.rewards;

          const nextModules = target.linkedModuleId
            ? state.ecr.curriculum.growthPlanModules.map((mod) =>
                mod.id === target.linkedModuleId
                  ? {
                      ...mod,
                      status: (nextCompleted ? 'completed' : 'in_progress') as TaskStatus,
                      ...(nextCompleted
                        ? {
                            questPhase: 'diy' as QuestPhaseId,
                            completedPhases: [
                              'learn',
                              'plan',
                              'practice',
                              'diy',
                            ] as QuestPhaseId[],
                            diyVerified: true,
                          }
                        : {}),
                    }
                  : mod
              )
            : state.ecr.curriculum.growthPlanModules;

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              status: deriveCurriculumStatus(nextModules),
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                ms.id === milestoneId ? { ...ms, completed: nextCompleted } : ms
              ),
              growthPlanModules: nextModules,
            },
          };

          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      addPersonalRoadmapGoal: ({ monthNumber, track, title, detail }) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              roadmapMilestones: [
                ...state.ecr.curriculum.roadmapMilestones,
                {
                  id: `rm-personal-${Date.now()}`,
                  monthNumber,
                  track,
                  title: trimmed,
                  detail:
                    detail?.trim() ||
                    `Personal mini-goal added by ${state.ecr.learner.preferredName}`,
                  completed: false,
                  isPersonalGoal: true,
                },
              ],
            },
          },
        }));
      },

      deletePersonalRoadmapGoal: (milestoneId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            curriculum: {
              ...state.ecr.curriculum,
              roadmapMilestones: state.ecr.curriculum.roadmapMilestones.filter(
                (ms) => ms.id !== milestoneId
              ),
            },
          },
        })),

      bookNextCheckin: ({ date, time, mode, agendaFocus }) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          rewards: applyMomentumPoints(
            state.rewards,
            'booking:next-checkin',
            BOOKING_POINTS,
            '30-Min Consultation Booking'
          ),
          ecr: {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              nextScheduledSession: {
                date,
                time,
                mode,
                agendaFocus:
                  agendaFocus.trim() ||
                  state.ecr.checkins.nextScheduledSession.agendaFocus,
                bookedByLearner: true,
              },
            },
          },
        })),

      submitPulseCheck: ({ moodLabel, anxiety, confidence, note }) => {
        const today = todayIso();
        const pulseRecord: PulseCheckRecord = {
          moodLabel: moodLabel.trim() || 'Checked In',
          anxiety,
          confidence,
          note: note.trim(),
          submittedAt: today,
        };
        set((state) => {
          const currentTrend = state.ecr.checkins.trendHistory;
          const monthLabel = new Date().toLocaleString('en-US', { month: 'short' });
          const nextPoint = {
            month: monthLabel,
            anxiety,
            confidence,
            moodLabel: pulseRecord.moodLabel,
            milestone: 'Pre-Session Pulse Check',
          };
          const updatedTrend = currentTrend.some((p) => p.month === monthLabel)
            ? currentTrend.map((p) => (p.month === monthLabel ? nextPoint : p))
            : [...currentTrend, nextPoint];

          const awardedRewards = applyMomentumPoints(
            state.rewards,
            'pulse-check:pre-session',
            PULSE_CHECK_POINTS,
            'Pre-Session Pulse Check'
          );

          let nextRewards: CareerMomentumState = awardedRewards;
          if (state.role !== 'doctor') {
            const nowMs = Date.now();
            const regenMs = getHeartRegenMs(state.ecr.learner.owlAppearance?.species);
          const recovered = computeRecoveredHearts(state.rewards, nowMs, regenMs);
            const lastPulseHeartAt = state.rewards.lastPulseHeartAt ?? null;
            const cooldownLeftMs = lastPulseHeartAt
              ? Math.max(0, PULSE_HEART_COOLDOWN_MS - (nowMs - lastPulseHeartAt))
              : 0;
            const offPulseCooldown = cooldownLeftMs === 0;
            const shouldRestoreHeart =
              recovered.hearts < recovered.maxHearts && offPulseCooldown;

            const nextHearts = shouldRestoreHeart
              ? Math.min(recovered.maxHearts, recovered.hearts + 1)
              : recovered.hearts;
            const nextRegenStartedAt =
              nextHearts >= recovered.maxHearts
                ? null
                : recovered.heartRegenStartedAt;

            if (shouldRestoreHeart) {
              soundEngine.heartRestore(state.rewards.soundEnabled ?? true);
            }

            const shieldUntil = nowMs + GROUNDED_SHIELD_DURATION_MS;
            const prevFailStreak = state.rewards.failStreak ?? 0;
            const easedFailStreak = Math.max(0, prevFailStreak - 1);
            const noteParts = ['Grounded Shield active (+15 DEF for 2h)'];
            if (prevFailStreak > 0) {
              noteParts.push('Fatigue eased');
            }
            if (shouldRestoreHeart) {
              noteParts.push('+1 Focus Heart restored!');
            } else if (
              recovered.hearts < recovered.maxHearts &&
              cooldownLeftMs > 0
            ) {
              noteParts.push(
                `Next Pulse heart ready in ${formatRegenDuration(cooldownLeftMs)}`
              );
            }
            const pulseNote = noteParts.join(' · ');

            nextRewards = {
              ...awardedRewards,
              hearts: nextHearts,
              maxHearts: recovered.maxHearts,
              heartRegenStartedAt: nextRegenStartedAt,
              failStreak: easedFailStreak,
              groundedShieldUntil: shieldUntil,
              lastPulseHeartAt: shouldRestoreHeart
                ? nowMs
                : state.rewards.lastPulseHeartAt ?? null,
              lastCelebration:
                awardedRewards.lastCelebration !== state.rewards.lastCelebration &&
                awardedRewards.lastCelebration
                  ? {
                      ...awardedRewards.lastCelebration,
                      statusNote: pulseNote,
                    }
                  : {
                      id: `pulse-shield-${nowMs}`,
                      kind: 'heart_restore',
                      pointsAdded: 0,
                      sourceLabel: shouldRestoreHeart
                        ? 'Grounded Shield & +1 Focus Heart!'
                        : 'Grounded Shield Active!',
                      statusNote: pulseNote,
                    },
            };
          }

          const newEv: LearnerEvidenceEntry = {
            id: `ev-pulse-${Date.now()}`,
            stageId: 'checkins',
            promptId: 'checkins:pulse',
            promptLabel: 'Mood Pulse Check-In',
            rawText: [
              `Mood: ${pulseRecord.moodLabel}`,
              `Anxiety: ${anxiety}/10`,
              `Confidence: ${confidence}/10`,
              pulseRecord.note,
            ]
              .filter(Boolean)
              .join(' · '),
            capturedAt: new Date().toISOString(),
          };

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            evidenceLedger: [newEv, ...(state.ecr.evidenceLedger ?? [])].slice(
              0,
              120
            ),
            discovery: {
              ...state.ecr.discovery,
              emotionalMapping: {
                ...state.ecr.discovery.emotionalMapping,
                anxietyLevel: anxiety,
                confidenceLevel: confidence,
                selectedMood: pulseRecord.moodLabel,
                lastUpdated: today,
              },
            },
            checkins: {
              ...state.ecr.checkins,
              latestPulseCheck: pulseRecord,
              trendHistory: updatedTrend,
            },
          };
          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        });
        void get().syncPulseWithAiDoctor(pulseRecord);
      },

      courseCorrectRoadmap: ({
        title,
        reason,
        swapModuleId,
        replacementTitle,
        replacementCareerTag,
        pivotCareerId,
      }) =>
        set((state) => {
          const today = todayIso();
          let updatedReports = structuredClone(state.ecr.diagnosis.reports);

          if (pivotCareerId) {
            const existsInReports = updatedReports.some(
              (r) => r.id === pivotCareerId
            );
            if (!existsInReports) {
              const fromDb = CURATED_CAREER_DATABASE.find(
                (c) => c.id === pivotCareerId
              );
              if (fromDb) {
                updatedReports = [...updatedReports, structuredClone(fromDb)];
              }
            }
            updatedReports = updatedReports.map((r) => ({
              ...r,
              isSelectedPath: r.id === pivotCareerId,
              isShortlisted: r.id === pivotCareerId ? true : r.isShortlisted,
            }));
          }

          const selectedReports = updatedReports.filter((r) => r.isSelectedPath);
          const selectedCareerIds = selectedReports.map((r) => r.id);
          const activeCareerTitles = selectedReports.map((r) => r.title);

          const updatedModules = state.ecr.curriculum.growthPlanModules.map(
            (mod) => {
              if (swapModuleId && mod.id === swapModuleId && replacementTitle?.trim()) {
                return {
                  ...mod,
                  title: replacementTitle.trim(),
                  careerTag:
                    replacementCareerTag?.trim() ||
                    activeCareerTitles[0] ||
                    mod.careerTag,
                  description: `Course-corrected by ${state.ecr.learner.mentorName}: ${reason.trim()}`,
                  status: 'in_progress' as const,
                };
              }
              return mod;
            }
          );

          const existingVersions = state.ecr.checkins.roadmapVersions;
          const nextMinor = existingVersions.length;
          const nextVersionLabel = `v1.${nextMinor}`;

          const nextVersionEntry = {
            version: nextVersionLabel,
            date: today,
            author: state.ecr.learner.mentorName,
            title: title.trim() || 'Clinical Roadmap Course Correction',
            summary: reason.trim(),
            activeCareerTitles,
            changeType: 'course_correction' as const,
          };

          const subtitle =
            activeCareerTitles.length > 0
              ? `Course-Corrected (${nextVersionLabel}): ${activeCareerTitles.join(
                  ' + '
                )}`
              : state.ecr.curriculum.planSubtitle;

          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              diagnosis: {
                ...state.ecr.diagnosis,
                reports: updatedReports,
              },
              curriculum: {
                ...state.ecr.curriculum,
                selectedCareerIds,
                planSubtitle: subtitle,
                growthPlanModules: updatedModules,
              },
              checkins: {
                ...state.ecr.checkins,
                roadmapVersions: [...existingVersions, nextVersionEntry],
              },
            },
          };
        }),

      toggleConsultationActionItem: (consultationId, actionId) =>
        set((state) => {
          const session = state.ecr.checkins.consultations.find(
            (c) => c.id === consultationId
          );
          const item = session?.actionItems.find((a) => a.id === actionId);
          const willComplete = item ? !item.done : false;
          const nextRewards =
            willComplete && item
              ? applyMomentumPoints(
                  state.rewards,
                  `action:${actionId}`,
                  CONSULTATION_ACTION_POINTS,
                  item.text
                )
              : state.rewards;

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: nextRewards,
            ecr: {
              ...state.ecr,
              checkins: {
                ...state.ecr.checkins,
                consultations: state.ecr.checkins.consultations.map((c) =>
                  c.id !== consultationId
                    ? c
                    : {
                        ...c,
                        actionItems: c.actionItems.map((ai) =>
                          ai.id === actionId ? { ...ai, done: !ai.done } : ai
                        ),
                      }
                ),
              },
            },
          };
        }),

      updateClinicalNote: (consultationId, updates) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              consultations: state.ecr.checkins.consultations.map((c) =>
                c.id !== consultationId
                  ? c
                  : {
                      ...c,
                      clinicalNotes: {
                        ...c.clinicalNotes,
                        ...updates,
                      },
                    }
              ),
            },
          },
        })),

      steerLearnerStory: ({
        title,
        reason,
        pacingPreference,
        pivotCareerId,
        addAsSecondary,
        swapModuleId,
        replacementTitle,
      }) =>
        set((state) => {
          const today = todayIso();
          let updatedReports = structuredClone(state.ecr.diagnosis.reports);

          if (pivotCareerId) {
            const existsInReports = updatedReports.some(
              (r) => r.id === pivotCareerId
            );
            if (!existsInReports) {
              const fromDb = CURATED_CAREER_DATABASE.find(
                (c) => c.id === pivotCareerId
              );
              if (fromDb) {
                updatedReports = [...updatedReports, structuredClone(fromDb)];
              }
            }

            if (addAsSecondary) {
              const currentSelected = updatedReports.filter((r) => r.isSelectedPath);
              const alreadySelected = currentSelected.some((r) => r.id === pivotCareerId);
              if (!alreadySelected) {
                let droppedOne = currentSelected.length < 2;
                updatedReports = updatedReports.map((r) => {
                  if (r.id === pivotCareerId) {
                    return { ...r, isSelectedPath: true, isShortlisted: true };
                  }
                  if (!droppedOne && r.isSelectedPath) {
                    droppedOne = true;
                    return { ...r, isSelectedPath: false };
                  }
                  return r;
                });
              }
            } else {
              updatedReports = updatedReports.map((r) => ({
                ...r,
                isSelectedPath: r.id === pivotCareerId,
                isShortlisted: r.id === pivotCareerId ? true : r.isShortlisted,
              }));
            }
          }

          const selectedReports = updatedReports.filter((r) => r.isSelectedPath);
          const selectedCareerIds = selectedReports.map((r) => r.id);
          const activeCareerTitles = selectedReports.map((r) => r.title);

          const updatedModules = state.ecr.curriculum.growthPlanModules.map(
            (mod) => {
              if (
                swapModuleId &&
                mod.id === swapModuleId &&
                mod.status !== 'completed' &&
                replacementTitle?.trim()
              ) {
                return {
                  ...mod,
                  title: replacementTitle.trim(),
                  description: `Remixed by ${state.ecr.learner.preferredName}: ${reason.trim() || 'Tailored to my current curiosity.'}`,
                  status: 'in_progress' as const,
                };
              }
              return mod;
            }
          );

          const existingVersions = state.ecr.checkins.roadmapVersions;
          const nextVersionLabel = `v1.${existingVersions.length}`;
          const nextVersionEntry = {
            version: nextVersionLabel,
            date: today,
            author: state.ecr.learner.preferredName,
            title: title.trim() || 'My Story Chapter Update',
            summary:
              reason.trim() ||
              `Updated my quest direction (${activeCareerTitles.join(' + ') || 'exploring'}).`,
            activeCareerTitles,
            changeType: 'learner_pivot' as const,
          };

          const subtitle =
            activeCareerTitles.length > 0
              ? `Player Choice (${nextVersionLabel}): ${activeCareerTitles.join(' + ')}`
              : state.ecr.curriculum.planSubtitle;

          const nextRewards = applyMomentumPoints(
            state.rewards,
            'story-chapter:first',
            10,
            'Steered My Own Career Story'
          );
          soundEngine.questClaim(state.rewards.soundEnabled ?? true);

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            diagnosis: {
              ...state.ecr.diagnosis,
              reports: updatedReports,
            },
            curriculum: {
              ...state.ecr.curriculum,
              selectedCareerIds,
              planSubtitle: subtitle,
              growthPlanModules: updatedModules,
            },
            checkins: {
              ...state.ecr.checkins,
              pacingPreference:
                pacingPreference ?? state.ecr.checkins.pacingPreference ?? 'balanced',
              roadmapVersions: [...existingVersions, nextVersionEntry],
            },
          };

          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      addLearnerSideQuest: (title) => {
        const clean = title.trim();
        if (!clean) return;
        set((state) => {
          const existing = state.ecr.checkins.learnerSideQuests ?? [];
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              checkins: {
                ...state.ecr.checkins,
                learnerSideQuests: [
                  {
                    id: `lsq-${Date.now()}`,
                    title: clean,
                    done: false,
                    createdAt: todayIso(),
                  },
                  ...existing,
                ],
              },
            },
          };
        });
      },

      toggleLearnerSideQuest: (questId) =>
        set((state) => {
          const list = state.ecr.checkins.learnerSideQuests ?? [];
          const target = list.find((q) => q.id === questId);
          if (!target) return state;
          const willDone = !target.done;
          const nextRewards = willDone
            ? applyMomentumPoints(
                state.rewards,
                `sidequest:${questId}`,
                CONSULTATION_ACTION_POINTS,
                `Side Quest: ${target.title}`
              )
            : state.rewards;

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              learnerSideQuests: list.map((q) =>
                q.id === questId ? { ...q, done: willDone } : q
              ),
            },
          };
          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      deleteLearnerSideQuest: (questId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            checkins: {
              ...state.ecr.checkins,
              learnerSideQuests: (state.ecr.checkins.learnerSideQuests ?? []).filter(
                (q) => q.id !== questId
              ),
            },
          },
        })),

      toggleBursarySaved: (bursaryId) =>
        set((state) => {
          const target = state.ecr.graduation.careerToolkit.bursaryMatches.find(
            (b) => b.id === bursaryId
          );
          const willSave = target ? !target.saved : false;
          const firstSaveKey = 'opportunity:first-save-coins';
          const grantFirstBonus =
            willSave && !state.rewards.rewardedTaskIds.includes(firstSaveKey);

          let nextRewards = state.rewards;
          if (grantFirstBonus) {
            soundEngine.questClaim(state.rewards.soundEnabled ?? true);
            nextRewards = {
              ...state.rewards,
              careerCoins: (state.rewards.careerCoins ?? 0) + 10,
              rewardedTaskIds: [...state.rewards.rewardedTaskIds, firstSaveKey],
              lastCelebration: {
                id: `opp-${Date.now()}`,
                pointsAdded: 0,
                coinsAdded: 10,
                sourceLabel: 'First Opportunity Saved!',
              },
            };
          }

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            graduation: {
              ...state.ecr.graduation,
              careerToolkit: {
                ...state.ecr.graduation.careerToolkit,
                bursaryMatches:
                  state.ecr.graduation.careerToolkit.bursaryMatches.map((b) =>
                    b.id === bursaryId ? { ...b, saved: !b.saved } : b
                  ),
              },
            },
          };

          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        }),

      setFeaturedAchievement: (achievementId) =>
        set((state) => {
          const ach = state.ecr.graduation.achievements.find(
            (a) => a.id === achievementId && a.unlocked
          );
          if (!ach) return state;
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              graduation: {
                ...state.ecr.graduation,
                featuredAchievementId: achievementId,
              },
            },
          };
        }),

      addPortfolioItem: ({
        title,
        careerPath,
        artifactType,
        summary,
        skillsDemonstrated,
      }) => {
        const cleanTitle = title.trim();
        const cleanSummary = summary.trim();
        if (!cleanTitle || !cleanSummary) return;

        set((state) => {
          const id = `port-${Date.now()}`;
          const newItem = {
            id,
            title: cleanTitle,
            careerPath: careerPath.trim() || 'Personal Exploration',
            artifactType: artifactType.trim() || 'Personal Build',
            completedDate: todayIso(),
            summary: cleanSummary,
            skillsDemonstrated:
              skillsDemonstrated.length > 0
                ? skillsDemonstrated
                : ['Creativity', 'Initiative'],
            mentorFeedback: `Created by ${state.ecr.learner.preferredName} — ready to showcase on your Career CV!`,
          };

          const nextRewards = applyMomentumPoints(
            state.rewards,
            `portfolio:first-build`,
            12,
            `Added Portfolio Build: ${cleanTitle}`
          );

          const updatedEcr: ElectronicCareerRecord = {
            ...state.ecr,
            graduation: {
              ...state.ecr.graduation,
              portfolioItems: [newItem, ...state.ecr.graduation.portfolioItems],
            },
          };
          const synced = syncDynamicProgression(updatedEcr, nextRewards, state.role);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: synced.rewards,
            ecr: synced.ecr,
          };
        });
      },

      deletePortfolioItem: (itemId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
            ...state.ecr,
            graduation: {
              ...state.ecr.graduation,
              portfolioItems: state.ecr.graduation.portfolioItems.filter(
                (p) => p.id !== itemId
              ),
            },
          },
        })),

      updateCareerToolkitStory: ({
        headline,
        personalStatement,
        heroMotto,
        activitiesAndAwards,
      }) =>
        set((state) => {
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              learner: {
                ...state.ecr.learner,
                heroMotto:
                  heroMotto !== undefined ? heroMotto.trim() : state.ecr.learner.heroMotto,
              },
              graduation: {
                ...state.ecr.graduation,
                careerToolkit: {
                  ...state.ecr.graduation.careerToolkit,
                  cvPreview: {
                    ...state.ecr.graduation.careerToolkit.cvPreview,
                    headline:
                      headline !== undefined
                        ? headline.trim()
                        : state.ecr.graduation.careerToolkit.cvPreview.headline,
                    personalStatement:
                      personalStatement !== undefined
                        ? personalStatement.trim()
                        : state.ecr.graduation.careerToolkit.cvPreview.personalStatement,
                    activitiesAndAwards:
                      activitiesAndAwards !== undefined
                        ? activitiesAndAwards
                        : state.ecr.graduation.careerToolkit.cvPreview.activitiesAndAwards,
                  },
                },
              },
            },
          };
        }),

      updateMentorProfile: (updates) =>
        set((state) => {
          const prev = state.mentorProfile ?? createInitialMentorProfile();
          const nextName =
            updates.name !== undefined && updates.name.trim()
              ? updates.name.trim()
              : prev.name;
          const nextProfile: MentorProfile = {
            ...prev,
            ...updates,
            name: nextName,
            credential:
              updates.credential !== undefined && updates.credential.trim()
                ? updates.credential.trim()
                : prev.credential,
            email:
              updates.email !== undefined && updates.email.trim()
                ? updates.email.trim()
                : prev.email,
            avatarInitials: deriveInitials(nextName, 'CD'),
          };
          return {
            lastSavedAt: new Date().toISOString(),
            mentorProfile: nextProfile,
            authSession:
              state.role === 'doctor'
                ? {
                    ...state.authSession,
                    displayName: nextProfile.name,
                    email: nextProfile.email,
                  }
                : state.authSession,
            ecr: {
              ...state.ecr,
              learner: {
                ...state.ecr.learner,
                mentorName: nextProfile.name,
                mentorCredential: nextProfile.credential,
              },
            },
          };
        }),

      selectCaseloadStudent: (studentId) =>
        set((state) => {
          const baseCaseload =
            state.mentorCaseload && state.mentorCaseload.length > 0
              ? state.mentorCaseload
              : createInitialMentorCaseload();

          const currentId = state.ecr.learner.id;
          const hasCurrentInList = baseCaseload.some((c) => c.id === currentId);
          const syncedCaseload = hasCurrentInList
            ? baseCaseload.map((c) =>
                c.id === currentId ? { ...c, ecr: structuredClone(state.ecr) } : c
              )
            : [{ id: currentId, ecr: structuredClone(state.ecr) }, ...baseCaseload];

          const target = syncedCaseload.find((c) => c.id === studentId);
          if (!target) {
            return { mentorCaseload: syncedCaseload };
          }
          const mentor = state.mentorProfile ?? createInitialMentorProfile();
          return {
            lastSavedAt: new Date().toISOString(),
            mentorCaseload: syncedCaseload,
            activeCaseloadStudentId: target.id,
            ecr: {
              ...structuredClone(target.ecr),
              learner: {
                ...target.ecr.learner,
                mentorName: mentor.name,
                mentorCredential: mentor.credential,
              },
            },
          };
        }),

      sendMentorReply: (requestId, text) =>
        set((state) => {
          const trimmed = text.trim();
          if (!trimmed) return state;
          const mentorName =
            state.mentorProfile?.name || state.authSession.displayName || 'Career Mentor';
          const timestamp = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });
          return {
            lastSavedAt: new Date().toISOString(),
            mentorRequests: (state.mentorRequests ?? []).map((req) =>
              req.id !== requestId
                ? req
                : {
                    ...req,
                    status: req.status === 'pending' ? 'in_conversation' : req.status,
                    messages: [
                      ...req.messages,
                      {
                        id: `msg-mentor-${Date.now()}`,
                        sender: 'mentor',
                        authorName: mentorName,
                        text: trimmed,
                        timestamp: `Just now · ${timestamp}`,
                      },
                    ],
                  }
            ),
          };
        }),

      scheduleMentorSession: (requestId, payload) =>
        set((state) => {
          const targetReq = (state.mentorRequests ?? []).find((r) => r.id === requestId);
          if (!targetReq) return state;
          const mentorName =
            state.mentorProfile?.name || state.authSession.displayName || 'Career Mentor';

          const nextRequests = (state.mentorRequests ?? []).map((req) =>
            req.id !== requestId
              ? req
              : {
                  ...req,
                  status: 'scheduled' as MentorHandoffStatus,
                  scheduledSession: { ...payload },
                  messages: [
                    ...req.messages,
                    {
                      id: `msg-sched-${Date.now()}`,
                      sender: 'mentor' as const,
                      authorName: mentorName,
                      text: `Session scheduled for ${payload.date} at ${payload.time} (${payload.mode}). Looking forward to talking through "${req.topic}" together!`,
                      timestamp: 'Just now',
                    },
                  ],
                }
          );

          const updateNextSession = (record: ElectronicCareerRecord): ElectronicCareerRecord => ({
            ...record,
            checkins: {
              ...record.checkins,
              nextScheduledSession: {
                date: payload.date,
                time: payload.time,
                mode: 'Video Clinic',
                agendaFocus: `Human Mentor Session (${payload.mode}): ${targetReq.topic}`,
              },
            },
          });

          const nextCaseload = (state.mentorCaseload ?? []).map((entry) =>
            entry.id === targetReq.studentId
              ? { ...entry, ecr: updateNextSession(entry.ecr) }
              : entry
          );
          const nextEcr =
            state.ecr.learner.id === targetReq.studentId
              ? updateNextSession(state.ecr)
              : state.ecr;

          return {
            lastSavedAt: new Date().toISOString(),
            mentorRequests: nextRequests,
            mentorCaseload: nextCaseload,
            ecr: nextEcr,
          };
        }),

      updateMentorRequestStatus: (requestId, status) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          mentorRequests: (state.mentorRequests ?? []).map((req) =>
            req.id === requestId ? { ...req, status } : req
          ),
        })),

      resetDemoData: () => {
        try {
          localStorage.removeItem(ECR_STORAGE_KEY);
        } catch {
          // Ignore storage unavailability
        }
        const freshEcr = cloneInitialEcr();
        set((state) => ({
          activeSection: 'home',
          welcomeBannerId: null,
          ecr: freshEcr,
          rewards: createInitialMomentumState(),
          authSession: createInitialAuthSession(),
          onboarding: createInitialOnboardingState(),
          mentorProfile: createInitialMentorProfile(),
          mentorCaseload: createInitialMentorCaseload(),
          activeCaseloadStudentId: 'learner-alex-g10',
          mentorRequests: createInitialMentorRequests(),
          tourActive: false,
          characterTourActive: false,
          introStage: null,
          pendingRegistration: null,
          introCommitted: false,
          lastSavedAt: new Date().toISOString(),
          resetCount: state.resetCount + 1,
        }));
      },
    }),
    {
      name: ECR_STORAGE_KEY,
      version: 12,
      migrate: (persistedState) => {
        const raw = (persistedState ?? {}) as Partial<MockEcrStoreState>;
        return {
          ...raw,
          onboarding: withOnboardingDefaults(raw.onboarding),
        } as MockEcrStoreState;
      },
      storage: createJSONStorage(() => debouncedLocalStorage),
      partialize: (state) => ({
        role: state.role,
        activeSection: state.activeSection,
        ecr: state.ecr,
        rewards: state.rewards,
        authSession: state.authSession,
        appearance: state.appearance,
        onboarding: state.onboarding,
        mentorProfile: state.mentorProfile,
        mentorCaseload: state.mentorCaseload,
        activeCaseloadStudentId: state.activeCaseloadStudentId,
        mentorRequests: state.mentorRequests,
        lastSavedAt: state.lastSavedAt,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<MockEcrStoreState>;
        const seed = cloneInitialEcr();
        const seedRewards = createInitialMomentumState();
        const seedAuth = createInitialAuthSession();
        const seedAppearance = createInitialAppearance();
        const persistedEcr = persisted.ecr;
        const normalizeMigratedQuests = (quests?: GameQuest[]): GameQuest[] =>
          (quests ?? seedRewards.quests).map((q) =>
            q.id === 'q-side-customize'
              ? {
                  ...q,
                  description:
                    'Visit your Character Hub to customize your flying owl, colors, or gear.',
                  targetSection: 'character',
                  progress: q.claimed
                    ? q.target
                    : persisted.rewards?.hasCustomizedCharacter
                    ? 1
                    : 0,
                }
              : q
          );
        const mergedAppearance: AppearancePreferences = (() => {
          const base = {
            ...seedAppearance,
            ...persisted.appearance,
          };
          const hasExplicitCustom =
            Boolean(persisted.appearance?.hasCustomThemeChoice) ||
            persisted.appearance?.followDeviceTheme === false;
          if (hasExplicitCustom) {
            return {
              ...base,
              followDeviceTheme: false,
              hasCustomThemeChoice: true,
            };
          }
          return {
            ...base,
            colorTheme: seedAppearance.colorTheme,
            lastLightTheme: seedAppearance.lastLightTheme,
            followDeviceTheme: true,
            hasCustomThemeChoice: false,
          };
        })();
        if (!persistedEcr) {
          return {
            ...currentState,
            ...persisted,
            ecr: seed,
            rewards: {
              ...withHeartDefaults(persisted.rewards, seedRewards),
              hasCustomizedCharacter: Boolean(
                persisted.rewards?.hasCustomizedCharacter
              ),
              quests: normalizeMigratedQuests(persisted.rewards?.quests),
            },
            authSession: persisted.authSession ?? seedAuth,
            appearance: mergedAppearance,
            onboarding: withOnboardingDefaults(persisted.onboarding),
            tourActive: false,
            characterTourActive: false,
          };
        }
        const mergedReports = (
          persistedEcr.diagnosis?.reports ?? seed.diagnosis.reports
        ).map((rep) => {
          const fallback = CURATED_CAREER_DATABASE.find((c) => c.id === rep.id);
          return {
            ...fallback,
            ...rep,
            industryOutlook: rep.industryOutlook ??
              fallback?.industryOutlook ?? {
                growthRate: '+10% projected growth',
                demandLevel: 'Fast Growing' as const,
                summary: 'Consistent demand across emerging interdisciplinary teams.',
                trends: ['Cross-functional collaboration'],
              },
          };
        });

        const mergedBursaries = (
          persistedEcr.graduation?.careerToolkit?.bursaryMatches ??
          seed.graduation.careerToolkit.bursaryMatches
        ).map((b) => {
          const fallback = seed.graduation.careerToolkit.bursaryMatches.find(
            (sb) => sb.id === b.id
          );
          return {
            ...fallback,
            ...b,
            category: b.category ?? fallback?.category ?? 'bursary',
            alignedCareerIds:
              b.alignedCareerIds ?? fallback?.alignedCareerIds ?? [],
            location: b.location ?? fallback?.location ?? 'National / Remote',
          };
        });

        const LEGACY_DEMO_HOBBIES = new Set([
          'Building Arduino sensor gadgets',
          'Sketching UI layouts & comic storyboards',
          'Long-distance trail running',
          'Playing narrative indie games',
        ]);
        const LEGACY_DEMO_SUBJECTS = new Set([
          'Life Sciences (Biology)',
          'Physical Sciences',
          'Visual Arts & Design',
          'Mathematics',
          'Timed essays under exam pressure',
          'Memorizing isolated historical dates',
        ]);
        const LEGACY_DEMO_ROLE_MODELS = new Set([
          'Dr. Hugh Herr',
          'Don Norman',
          'Amy Hennig',
        ]);
        const LEGACY_DEMO_FEARS = new Set([
          'Choosing the wrong degree',
          'Financial pressure',
          "Not knowing what I'm good at",
          'Closing off Grade 11 subject doors',
        ]);
        const LEGACY_DEMO_HOPES = new Set([
          'Finding a career where analytical thinking and creativity work together',
          'Building tangible projects I feel proud to show on university or bursary applications',
          'Feeling calm and prepared before Grade 11 subject lock-in',
        ]);
        const LEGACY_DEMO_DREAM =
          'Design a lightweight bionic running sleeve that also tracks recovery calmly on an app—or write the world for a cozy sci-fi game studio.';
        const LEGACY_DEMO_WORK_STYLE =
          'Hands-on prototyping mixed with quiet research sprints and small collaborative teams.';
        const LEGACY_DEMO_QUOTE =
          'I used to feel stressed that I liked Biology AND storytelling. Seeing them overlap feels like a relief.';

        const rawIntake = persistedEcr.discovery?.intake;
        const rawEm = persistedEcr.discovery?.emotionalMapping;
        const normalizedVoiceNotes: Record<string, { audioUrl: string; durationSec: number; transcript?: string }[]> = {};
        if (rawIntake?.voiceNotes) {
          for (const [k, v] of Object.entries(rawIntake.voiceNotes as Record<string, unknown>)) {
            if (Array.isArray(v)) {
              normalizedVoiceNotes[k] = v;
            } else if (v && typeof v === 'object' && 'audioUrl' in v) {
              normalizedVoiceNotes[k] = [v as { audioUrl: string; durationSec: number; transcript?: string }];
            }
          }
        }

        const cleanedHobbies = (rawIntake?.hobbies ?? []).filter((h) => !LEGACY_DEMO_HOBBIES.has(h));
        const cleanedFavSubjects = (rawIntake?.favoriteSubjects ?? []).filter((s) => !LEGACY_DEMO_SUBJECTS.has(s));
        const cleanedChallenging = (rawIntake?.challengingSubjects ?? []).filter((s) => !LEGACY_DEMO_SUBJECTS.has(s));
        const cleanedRoleModels = (rawIntake?.roleModels ?? []).filter((r) => !LEGACY_DEMO_ROLE_MODELS.has(r.name));
        const cleanedDream =
          rawIntake?.farFetchedDreams === LEGACY_DEMO_DREAM
            ? ''
            : rawIntake?.farFetchedDreams ?? '';
        const cleanedWorkStyle =
          rawIntake?.preferredWorkStyle === LEGACY_DEMO_WORK_STYLE
            ? ''
            : rawIntake?.preferredWorkStyle ?? '';
        const cleanedFears = (rawEm?.recordedFears ?? []).filter((f) => !LEGACY_DEMO_FEARS.has(f));
        const cleanedHopes = (rawEm?.recordedHopes ?? []).filter((h) => !LEGACY_DEMO_HOPES.has(h));
        const cleanedQuote =
          rawEm?.learnerCheckinQuote === LEGACY_DEMO_QUOTE
            ? ''
            : rawEm?.learnerCheckinQuote ?? '';
        const hasAnyCustomDiscovery =
          cleanedHobbies.length > 0 ||
          cleanedFavSubjects.length > 0 ||
          cleanedChallenging.length > 0 ||
          cleanedRoleModels.length > 0 ||
          cleanedDream.trim().length > 0 ||
          cleanedFears.length > 0 ||
          cleanedHopes.length > 0 ||
          cleanedQuote.trim().length > 0;

        return {
          ...currentState,
          ...persisted,
          rewards: {
            ...withHeartDefaults(persisted.rewards, seedRewards),
            reducedMotion3D: persisted.rewards?.userExplicit3DChoice
              ? Boolean(persisted.rewards.reducedMotion3D)
              : isMobileViewport(),
            userExplicit3DChoice: Boolean(persisted.rewards?.userExplicit3DChoice),
            hasCustomizedCharacter: Boolean(persisted.rewards?.hasCustomizedCharacter),
            unlockedBadges:
              persisted.rewards?.unlockedBadges ?? seedRewards.unlockedBadges,
            rewardedTaskIds:
              persisted.rewards?.rewardedTaskIds ?? seedRewards.rewardedTaskIds,
            quests: normalizeMigratedQuests(persisted.rewards?.quests),
            unlockedCosmetics:
              persisted.rewards?.unlockedCosmetics ?? seedRewards.unlockedCosmetics,
          },
          authSession: {
            ...seedAuth,
            ...persisted.authSession,
          },
          appearance: mergedAppearance,
          onboarding: withOnboardingDefaults(persisted.onboarding),
          mentorProfile: {
            ...createInitialMentorProfile(),
            ...persisted.mentorProfile,
          },
          mentorCaseload:
            persisted.mentorCaseload && persisted.mentorCaseload.length > 0
              ? persisted.mentorCaseload
              : createInitialMentorCaseload(),
          activeCaseloadStudentId:
            persisted.activeCaseloadStudentId ?? 'learner-alex-g10',
          mentorRequests:
            persisted.mentorRequests && persisted.mentorRequests.length > 0
              ? persisted.mentorRequests
              : createInitialMentorRequests(),
          tourActive: false,
          characterTourActive: false,
          ecr: {
            ...seed,
            ...persistedEcr,
            learner: {
              ...seed.learner,
              ...persistedEcr.learner,
              companionName:
                persistedEcr.learner?.companionName === 'Dr. Hoot'
                  ? "Dr Who's-Who"
                  : persistedEcr.learner?.companionName ?? seed.learner.companionName,
              mentorName:
                persistedEcr.learner?.mentorName === 'Dr. Hoot · AI Career Doctor'
                  ? "Dr Who's-Who · AI Career Doctor"
                  : persistedEcr.learner?.mentorName ?? seed.learner.mentorName,
              owlAppearance: normalizeAeroOwlAppearance(
                persistedEcr.learner?.owlAppearance ?? seed.learner.owlAppearance
              ),
            },
            discovery: {
              ...seed.discovery,
              ...persistedEcr.discovery,
              status: hasAnyCustomDiscovery
                ? persistedEcr.discovery?.status ?? 'in_progress'
                : 'not_started',
              firstContactCompleted: hasAnyCustomDiscovery
                ? Boolean(persistedEcr.discovery?.firstContactCompleted)
                : false,
              intake: {
                ...seed.discovery.intake,
                ...rawIntake,
                hobbies: cleanedHobbies,
                favoriteSubjects: cleanedFavSubjects,
                challengingSubjects: cleanedChallenging,
                farFetchedDreams: cleanedDream,
                preferredWorkStyle: cleanedWorkStyle,
                roleModels: cleanedRoleModels,
                voiceNotes: normalizedVoiceNotes,
              },
              emotionalMapping: {
                ...seed.discovery.emotionalMapping,
                ...rawEm,
                selectedMood: hasAnyCustomDiscovery ? rawEm?.selectedMood ?? '' : '',
                recordedFears: cleanedFears,
                recordedHopes: cleanedHopes,
                learnerCheckinQuote: cleanedQuote,
              },
              privateClinicalNotes:
                persistedEcr.discovery?.privateClinicalNotes ??
                seed.discovery.privateClinicalNotes,
            },
            diagnosis: {
              ...seed.diagnosis,
              ...persistedEcr.diagnosis,
              reports: mergedReports,
            },
            curriculum: {
              ...seed.curriculum,
              ...persistedEcr.curriculum,
              growthPlanModules: (
                persistedEcr.curriculum?.growthPlanModules ??
                seed.curriculum.growthPlanModules
              ).map((m) => ({
                ...m,
                xpReward: getUnifiedModuleXp(m.type),
              })),
              roadmapMilestones:
                persistedEcr.curriculum?.roadmapMilestones ??
                seed.curriculum.roadmapMilestones,
            },
            evidenceLedger: persistedEcr.evidenceLedger ?? [],
            a2aTaskHistory: persistedEcr.a2aTaskHistory ?? [],
            checkins: {
              ...seed.checkins,
              ...persistedEcr.checkins,
              nextScheduledSession: {
                ...seed.checkins.nextScheduledSession,
                ...persistedEcr.checkins?.nextScheduledSession,
              },
              latestPulseCheck:
                persistedEcr.checkins?.latestPulseCheck ??
                seed.checkins.latestPulseCheck,
              roadmapVersions:
                persistedEcr.checkins?.roadmapVersions ??
                seed.checkins.roadmapVersions,
            },
            graduation: {
              ...seed.graduation,
              ...persistedEcr.graduation,
              careerToolkit: {
                ...seed.graduation.careerToolkit,
                ...persistedEcr.graduation?.careerToolkit,
                bursaryMatches: mergedBursaries,
              },
            },
          },
        };
      },
    }
  )
);

export function computeEcrMetrics(ecr: ElectronicCareerRecord) {
  const modules = ecr.curriculum.growthPlanModules;
  const completedModules = modules.filter((m) => m.status === 'completed').length;
  const inProgressModules = modules.filter((m) => m.status === 'in_progress').length;
  const curriculumPercent = Math.round((completedModules / Math.max(modules.length, 1)) * 100);

  const allMicroTasks = ecr.diagnosis.reports.flatMap(
    (r) => r.assignedExplorationMicroTasks
  );
  const completedMicroTasks = allMicroTasks.filter((t) => t.status === 'completed').length;

  const earnedXp = modules
    .filter((m) => m.status === 'completed')
    .reduce((sum, m) => sum + getUnifiedModuleXp(m.type), 0);

  const unlockedBadges = ecr.graduation.achievements.filter((a) => a.unlocked).length;

  return {
    completedModules,
    inProgressModules,
    totalModules: modules.length,
    curriculumPercent,
    completedMicroTasks,
    totalMicroTasks: allMicroTasks.length,
    earnedXp,
    unlockedBadges,
    totalBadges: ecr.graduation.achievements.length,
  };
}

export function computeMomentumProgress(rewards: CareerMomentumState) {
  const beginnerCap = rewards.beginnerCapacity;
  const challengerCap = rewards.challengerCapacity;
  const isExplorerUnlocked =
    rewards.unlockedBadges.some((b) => b.id === 'explorer') ||
    rewards.totalPoints >= beginnerCap;
  const isChallengerUnlocked =
    rewards.unlockedBadges.some((b) => b.id === 'challenger') ||
    rewards.totalPoints >= beginnerCap + challengerCap;

  const activeRankId = isExplorerUnlocked ? ('challenger' as const) : ('explorer' as const);
  const activeRankLabel = isExplorerUnlocked ? 'Challenger' : 'Beginner';
  const activeRankDisplay = isExplorerUnlocked
    ? 'Rank 2 · Challenger'
    : 'Rank 1 · Explorer (Beginner)';

  const rankPoints = isExplorerUnlocked
    ? Math.min(Math.max(0, rewards.totalPoints - beginnerCap), challengerCap)
    : Math.min(rewards.totalPoints, beginnerCap);
  const rankCapacity = isExplorerUnlocked ? challengerCap : beginnerCap;
  const rankPercent = Math.min(
    100,
    Math.round((rankPoints / Math.max(rankCapacity, 1)) * 100)
  );
  const pointsRemaining = Math.max(0, rankCapacity - rankPoints);

  return {
    activeRankId,
    activeRankLabel,
    activeRankDisplay,
    rankPoints,
    rankCapacity,
    rankPercent,
    pointsRemaining,
    totalPoints: rewards.totalPoints,
    starsEarned: rewards.starsEarned,
    isExplorerUnlocked,
    isChallengerUnlocked,
    unlockedBadges: rewards.unlockedBadges,
    rewardedTaskIds: rewards.rewardedTaskIds,
  };
}
