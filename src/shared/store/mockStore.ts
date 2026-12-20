import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { INITIAL_ECR_DATA } from '../data/initialEcrData';
import { CURATED_CAREER_DATABASE } from '../data/careerDatabase';
import {
  AppearancePreferences,
  AuthSession,
  CareerMomentumState,
  CareerPathEffort,
  CareerPossibilityReport,
  CompanionCosmeticId,
  ConsultationSession,
  ElectronicCareerRecord,
  EmotionalMapping,
  GameQuest,
  GrowthMilestoneBadge,
  IntakeResponses,
  LearningModuleType,
  NavSectionId,
  PrivateClinicalNote,
  RoadmapTrack,
  SidebarAutoCloseMinutes,
  TaskStatus,
  UserRole,
} from '../types/ecr';
import { COLOR_THEME_MAP, ColorThemeId } from '../theme/themes';
import { FallingEffectId } from '../theme/effects';
import { soundEngine } from '../utils/soundEngine';

const cloneInitialEcr = (): ElectronicCareerRecord =>
  structuredClone(INITIAL_ECR_DATA);

export const MODULE_TYPE_POINTS: Record<LearningModuleType, number> = {
  video: 10,
  quiz: 12,
  reflection_log: 12,
  side_project: 15,
};
export const MICRO_TASK_POINTS_BY_EFFORT: Record<CareerPathEffort, number> = {
  light: 8,
  moderate: 12,
  challenging: 16,
};
export const MILESTONE_POINTS = 5;
export const DISCOVERY_FIRST_CONTACT_POINTS = 10;
export const PULSE_CHECK_POINTS = 10;
export const BOOKING_POINTS = 5;
export const CONSULTATION_ACTION_POINTS = 5;

export const DISCOVERY_CARD_POINTS = {
  hobbies: 6,
  subjects: 4,
  dreams: 5,
  roleModels: 5,
  mood: 5,
  gauges: 5,
  fears: 5,
  hopes: 5,
  completeFirstContact: 10,
} as const;

export const getMicroTaskPoints = (
  report: Pick<CareerPossibilityReport, 'explorationEffort'>
): number =>
  MICRO_TASK_POINTS_BY_EFFORT[report.explorationEffort ?? 'moderate'];

export const getCareerPathTotalPoints = (
  report: Pick<
    CareerPossibilityReport,
    'explorationEffort' | 'assignedExplorationMicroTasks'
  >
): number =>
  report.assignedExplorationMicroTasks.length * getMicroTaskPoints(report);

export const COMPANION_COSMETICS: {
  id: CompanionCosmeticId;
  name: string;
  description: string;
  cost: number;
  accent: string;
}[] = [
  {
    id: 'default',
    name: 'Classic Dr. Hoot',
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

export const getLevelFromXp = (xp: number): number => {
  // Smooth RPG curve: Lv1 = 0, Lv2 = 25, Lv3 = 60, Lv4 = 105...
  let level = 1;
  let threshold = 0;
  while (level < 20) {
    const nextStep = 25 + (level - 1) * 15;
    if (xp < threshold + nextStep) break;
    threshold += nextStep;
    level += 1;
  }
  return level;
};

export const getLevelProgress = (xp: number) => {
  let level = 1;
  let threshold = 0;
  let step = 25;
  while (level < 20) {
    step = 25 + (level - 1) * 15;
    if (xp < threshold + step) break;
    threshold += step;
    level += 1;
  }
  const currentLevelXp = xp - threshold;
  const percent = Math.min(100, Math.round((currentLevelXp / step) * 100));
  return {
    level,
    currentLevelXp,
    nextLevelXp: step,
    percent,
    title: getRankTitleForLevel(level),
  };
};

export const getRankTitleForLevel = (level: number): string => {
  if (level >= 15) return 'Career Vanguard';
  if (level >= 10) return 'Future Architect';
  if (level >= 6) return 'Pathfinder Strategist';
  if (level >= 3) return 'Quest Challenger';
  return 'Rookie Explorer';
};

export const createInitialQuests = (): GameQuest[] => [
  {
    id: 'q-daily-pulse',
    title: 'Mindset Check-In',
    description: 'Log a mood & confidence pulse or complete any Discovery card.',
    category: 'daily',
    target: 1,
    progress: 0,
    rewardXp: 15,
    rewardCoins: 20,
    claimed: false,
    targetSection: 'checkins',
  },
  {
    id: 'q-stage-micro',
    title: 'Field Explorer',
    description: 'Complete 2 career exploration tasks or modules.',
    category: 'stage',
    target: 2,
    progress: 0,
    rewardXp: 25,
    rewardCoins: 35,
    claimed: false,
    targetSection: 'diagnosis',
  },
  {
    id: 'q-mastery-streak',
    title: 'Momentum Builder',
    description: 'Earn points from 3 learning activities in your workspace.',
    category: 'mastery',
    target: 3,
    progress: 0,
    rewardXp: 40,
    rewardCoins: 50,
    claimed: false,
    targetSection: 'curriculum',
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
});

const createInitialAuthSession = (): AuthSession => ({
  isAuthenticated: false,
  displayName: 'Alex Mokoena',
  email: 'alex.mokoena@willowridge.edu',
  isCustomRegistered: false,
});

const createInitialAppearance = (): AppearancePreferences => {
  const legacyDark =
    typeof window !== 'undefined' &&
    window.localStorage.getItem('career-buddy-theme') === 'dark';
  return {
    colorTheme: legacyDark ? 'dark' : 'ocean',
    lastLightTheme: 'ocean',
    fallingEffect: 'none',
    effectIntensity: 'gentle',
    sidebarAutoCloseMinutes: 5,
  };
};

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
  const nextBadges = [...momentum.unlockedBadges];
  let nextStars = momentum.starsEarned;
  let newlyUnlockedBadge: GrowthMilestoneBadge | undefined;
  const today = new Date().toISOString().slice(0, 10);

  const hasExplorer = nextBadges.some((b) => b.id === 'explorer');
  if (!hasExplorer && nextTotal >= momentum.beginnerCapacity) {
    const explorerBadge: GrowthMilestoneBadge = {
      id: 'explorer',
      title: 'Explorer',
      stars: 1,
      thresholdPoints: momentum.beginnerCapacity,
      unlockedAt: today,
    };
    nextBadges.push(explorerBadge);
    nextStars += 1;
    newlyUnlockedBadge = explorerBadge;
  }

  const hasChallenger = nextBadges.some((b) => b.id === 'challenger');
  const challengerTarget = momentum.beginnerCapacity + momentum.challengerCapacity;
  if (!hasChallenger && nextTotal >= challengerTarget) {
    const challengerBadge: GrowthMilestoneBadge = {
      id: 'challenger',
      title: 'Challenger',
      stars: 2,
      thresholdPoints: challengerTarget,
      unlockedAt: today,
    };
    nextBadges.push(challengerBadge);
    nextStars += 2;
    newlyUnlockedBadge = challengerBadge;
  }

  const nextRank =
    nextTotal >= momentum.beginnerCapacity ? 'Challenger' : 'Explorer';

  const nextQuests = (momentum.quests ?? createInitialQuests()).map((q) => {
    if (q.claimed || q.progress >= q.target) return q;
    const isPulseOrDiscovery =
      taskId.includes('pulse') || taskId.includes('discovery');
    if (q.id === 'q-daily-pulse' && !isPulseOrDiscovery) {
      return q;
    }
    return {
      ...q,
      progress: Math.min(q.target, q.progress + 1),
    };
  });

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
    quests: nextQuests,
    currentRank: nextRank,
    starsEarned: nextStars,
    unlockedBadges: nextBadges,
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

export const ECR_STORAGE_KEY = 'career-doctor-ecr-store-v1';

interface MockEcrStoreState {
  role: UserRole;
  activeSection: NavSectionId;
  ecr: ElectronicCareerRecord;
  rewards: CareerMomentumState;
  authSession: AuthSession;
  appearance: AppearancePreferences;
  lastSavedAt: string;
  resetCount: number;
  welcomeBannerId: number | null;

  // Navigation, Auth & Role
  setRole: (role: UserRole) => void;
  setActiveSection: (section: NavSectionId) => void;
  loginAccount: (payload: {
    email: string;
    role: UserRole;
    displayName?: string;
    targetSection?: NavSectionId;
  }) => void;
  registerAccount: (payload: {
    fullName: string;
    email: string;
    role: UserRole;
    gradeOrCredential?: string;
    school?: string;
  }) => void;
  logoutToHome: () => void;
  dismissWelcomeBanner: () => void;

  // Career Momentum & Growth Milestones
  awardMomentumTask: (taskId: string, points: number, sourceLabel: string) => void;
  dismissRewardCelebration: () => void;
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
  toggleDarkTheme: () => void;
  setFallingEffect: (fallingEffect: FallingEffectId) => void;
  setEffectIntensity: (effectIntensity: 'gentle' | 'lively') => void;
  setSidebarAutoCloseMinutes: (minutes: SidebarAutoCloseMinutes) => void;
  updateLearnerProfile: (
    updates: Partial<
      Pick<
        ElectronicCareerRecord['learner'],
        'name' | 'preferredName' | 'grade' | 'school' | 'age' | 'avatarDataUrl'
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

  // Stage 5: Graduation
  toggleBursarySaved: (bursaryId: string) => void;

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
    (set) => ({
      role: 'learner',
      activeSection: 'home',
      ecr: cloneInitialEcr(),
      rewards: createInitialMomentumState(),
      authSession: createInitialAuthSession(),
      appearance: createInitialAppearance(),
      lastSavedAt: new Date().toISOString(),
      resetCount: 0,
      welcomeBannerId: null,
      switchingTo3D: false,

      setRole: (role) => set({ role }),

      setActiveSection: (activeSection) => set({ activeSection }),

      loginAccount: ({ email, role, displayName, targetSection }) =>
        set((state) => {
          const fallbackName =
            role === 'doctor' ? state.ecr.learner.mentorName : state.ecr.learner.name;
          return {
            role,
            activeSection: targetSection ?? 'overview',
            welcomeBannerId: Date.now(),
            authSession: {
              isAuthenticated: true,
              email: email.trim() || state.authSession.email,
              displayName: displayName?.trim() || fallbackName,
              isCustomRegistered: state.authSession.isCustomRegistered,
            },
          };
        }),

      registerAccount: ({ fullName, email, role, gradeOrCredential, school }) =>
        set((state) => {
          const cleanName = fullName.trim() || 'Alex Mokoena';
          const firstName = cleanName.split(/\s+/)[0] || cleanName;
          const initials = cleanName
            .split(/\s+/)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase() ?? '')
            .join('');

          return {
            role,
            activeSection: 'overview',
            welcomeBannerId: Date.now(),
            lastSavedAt: new Date().toISOString(),
            authSession: {
              isAuthenticated: true,
              email: email.trim(),
              displayName: cleanName,
              isCustomRegistered: true,
            },
            ecr: {
              ...state.ecr,
              learner:
                role === 'learner'
                  ? {
                      ...state.ecr.learner,
                      name: cleanName,
                      preferredName: firstName,
                      grade: gradeOrCredential?.trim() || state.ecr.learner.grade,
                      school: school?.trim() || state.ecr.learner.school,
                      avatarInitials: initials || state.ecr.learner.avatarInitials,
                    }
                  : {
                      ...state.ecr.learner,
                      mentorName: cleanName,
                      mentorCredential:
                        gradeOrCredential?.trim() ||
                        state.ecr.learner.mentorCredential,
                    },
            },
          };
        }),

      logoutToHome: () =>
        set((state) => ({
          activeSection: 'home',
          welcomeBannerId: null,
          authSession: {
            ...state.authSession,
            isAuthenticated: false,
          },
        })),

      dismissWelcomeBanner: () => set({ welcomeBannerId: null }),

      awardMomentumTask: (taskId, points, sourceLabel) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          rewards: applyMomentumPoints(state.rewards, taskId, points, sourceLabel),
        })),

      dismissRewardCelebration: () =>
        set((state) => ({
          rewards: {
            ...state.rewards,
            lastCelebration: null,
          },
        })),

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
          soundEngine.questClaim(state.rewards.soundEnabled ?? true);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: {
              ...state.rewards,
              totalPoints: nextTotal,
              level: nextLevel,
              careerCoins: (state.rewards.careerCoins ?? 0) + target.rewardCoins,
              quests: quests.map((q) =>
                q.id === questId ? { ...q, claimed: true } : q
              ),
              lastCelebration: {
                id: `quest-${Date.now()}`,
                pointsAdded: target.rewardXp,
                coinsAdded: target.rewardCoins,
                leveledUpTo: nextLevel > prevLevel ? nextLevel : undefined,
                sourceLabel: `Quest Claimed: ${target.title}`,
              },
            },
          };
        }),

      purchaseCosmetic: (cosmeticId) =>
        set((state) => {
          const item = COMPANION_COSMETICS.find((c) => c.id === cosmeticId);
          const unlocked = state.rewards.unlockedCosmetics ?? ['default'];
          if (!item || unlocked.includes(cosmeticId)) return state;
          if ((state.rewards.careerCoins ?? 0) < item.cost) return state;
          soundEngine.questClaim(state.rewards.soundEnabled ?? true);
          return {
            lastSavedAt: new Date().toISOString(),
            rewards: {
              ...state.rewards,
              careerCoins: state.rewards.careerCoins - item.cost,
              unlockedCosmetics: [...unlocked, cosmeticId],
              equippedCosmetic: cosmeticId,
            },
          };
        }),

      equipCosmetic: (cosmeticId) =>
        set((state) => {
          const unlocked = state.rewards.unlockedCosmetics ?? ['default'];
          if (!unlocked.includes(cosmeticId)) return state;
          soundEngine.click(state.rewards.soundEnabled ?? true);
          return {
            rewards: {
              ...state.rewards,
              equippedCosmetic: cosmeticId,
            },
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
              lastLightTheme:
                theme && !theme.isDark
                  ? colorTheme
                  : state.appearance.lastLightTheme,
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

      updateLearnerProfile: (updates) =>
        set((state) => {
          const nextName = updates.name?.trim() || state.ecr.learner.name;
          const initials = nextName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase() ?? '')
            .join('') || state.ecr.learner.avatarInitials;
          return {
            lastSavedAt: new Date().toISOString(),
            ecr: {
              ...state.ecr,
              learner: {
                ...state.ecr.learner,
                ...updates,
                name: nextName,
                preferredName:
                  updates.preferredName?.trim() ||
                  state.ecr.learner.preferredName,
                avatarInitials: initials,
              },
            },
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

      saveDiscoveryFirstContact: ({ intake, emotionalMapping }) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          rewards: applyMomentumPoints(
            state.rewards,
            'discovery-first-contact',
            DISCOVERY_FIRST_CONTACT_POINTS,
            'First Contact Baseline Profile'
          ),
          ecr: {
            ...state.ecr,
            discovery: {
              ...state.ecr.discovery,
              status: 'completed',
              firstContactCompleted: true,
              intake: {
                ...state.ecr.discovery.intake,
                ...intake,
                intakeCompletedDate: todayIso(),
              },
              emotionalMapping: {
                ...state.ecr.discovery.emotionalMapping,
                ...emotionalMapping,
                lastUpdated: todayIso(),
              },
            },
          },
        })),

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
                              ? {
                                  ...task,
                                  status: 'completed',
                                  learnerReflection: reflection.trim(),
                                  completedAt: todayIso(),
                                }
                              : task
                          ),
                      }
                ),
              },
            },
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
                selectedCareerIds: selectedIds,
                planSubtitle: subtitle,
              },
            },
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

      setModuleStatus: (moduleId, status) =>
        set((state) => {
          const targetMod = state.ecr.curriculum.growthPlanModules.find(
            (m) => m.id === moduleId
          );
          const nextRewards =
            status === 'completed' && targetMod
              ? applyMomentumPoints(
                  state.rewards,
                  `module:${moduleId}`,
                  MODULE_TYPE_POINTS[targetMod.type],
                  targetMod.title
                )
              : state.rewards;

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: nextRewards,
            ecr: {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                growthPlanModules: state.ecr.curriculum.growthPlanModules.map((mod) =>
                  mod.id === moduleId ? { ...mod, status } : mod
                ),
                roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                  ms.linkedModuleId === moduleId
                    ? { ...ms, completed: status === 'completed' }
                    : ms
                ),
              },
            },
          };
        }),

      completeModuleSubmission: (moduleId, payload) =>
        set((state) => {
          const targetMod = state.ecr.curriculum.growthPlanModules.find(
            (m) => m.id === moduleId
          );
          const nextRewards = targetMod
            ? applyMomentumPoints(
                state.rewards,
                `module:${moduleId}`,
                MODULE_TYPE_POINTS[targetMod.type],
                targetMod.title
              )
            : state.rewards;

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: nextRewards,
            ecr: {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                growthPlanModules: state.ecr.curriculum.growthPlanModules.map((mod) =>
                  mod.id === moduleId
                    ? {
                        ...mod,
                        status: 'completed',
                        ...payload,
                      }
                    : mod
                ),
                roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                  ms.linkedModuleId === moduleId ? { ...ms, completed: true } : ms
                ),
              },
            },
          };
        }),

      toggleRoadmapMilestone: (milestoneId) =>
        set((state) => {
          const target = state.ecr.curriculum.roadmapMilestones.find(
            (m) => m.id === milestoneId
          );
          if (!target) return state;
          const nextCompleted = !target.completed;
          const linkedMod = target.linkedModuleId
            ? state.ecr.curriculum.growthPlanModules.find(
                (m) => m.id === target.linkedModuleId
              )
            : undefined;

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

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: nextRewards,
            ecr: {
              ...state.ecr,
              curriculum: {
                ...state.ecr.curriculum,
                roadmapMilestones: state.ecr.curriculum.roadmapMilestones.map((ms) =>
                  ms.id === milestoneId ? { ...ms, completed: nextCompleted } : ms
                ),
                growthPlanModules: target.linkedModuleId
                  ? state.ecr.curriculum.growthPlanModules.map((mod) =>
                      mod.id === target.linkedModuleId
                        ? {
                            ...mod,
                            status: nextCompleted ? 'completed' : 'in_progress',
                          }
                        : mod
                    )
                  : state.ecr.curriculum.growthPlanModules,
              },
            },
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
                  detail: detail?.trim() || 'Personal mini-goal added by Alex',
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

      submitPulseCheck: ({ moodLabel, anxiety, confidence, note }) =>
        set((state) => {
          const today = todayIso();
          const currentTrend = state.ecr.checkins.trendHistory;
          const nextPoint = {
            month: 'Dec',
            anxiety,
            confidence,
            moodLabel,
            milestone: 'Pre-Session Pulse Check',
          };
          const updatedTrend = currentTrend.some((p) => p.month === 'Dec')
            ? currentTrend.map((p) => (p.month === 'Dec' ? nextPoint : p))
            : [...currentTrend, nextPoint];

          return {
            lastSavedAt: new Date().toISOString(),
            rewards: applyMomentumPoints(
              state.rewards,
              'pulse-check:pre-session',
              PULSE_CHECK_POINTS,
              'Pre-Session Pulse Check'
            ),
            ecr: {
              ...state.ecr,
              discovery: {
                ...state.ecr.discovery,
                emotionalMapping: {
                  ...state.ecr.discovery.emotionalMapping,
                  anxietyLevel: anxiety,
                  confidenceLevel: confidence,
                  selectedMood: moodLabel,
                  lastUpdated: today,
                },
              },
              checkins: {
                ...state.ecr.checkins,
                latestPulseCheck: {
                  moodLabel,
                  anxiety,
                  confidence,
                  note: note.trim(),
                  submittedAt: today,
                },
                trendHistory: updatedTrend,
              },
            },
          };
        }),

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
                  description: `Course-corrected by Dr. Sarah: ${reason.trim()}`,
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

      toggleBursarySaved: (bursaryId) =>
        set((state) => ({
          lastSavedAt: new Date().toISOString(),
          ecr: {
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
          },
        })),

      resetDemoData: () => {
        try {
          localStorage.removeItem(ECR_STORAGE_KEY);
        } catch {
          // Ignore storage unavailability
        }
        const freshEcr = cloneInitialEcr();
        set((state) => ({
          ecr: freshEcr,
          rewards: createInitialMomentumState(),
          authSession: createInitialAuthSession(),
          lastSavedAt: new Date().toISOString(),
          resetCount: state.resetCount + 1,
        }));
      },
    }),
    {
      name: ECR_STORAGE_KEY,
      version: 7,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        role: state.role,
        activeSection: state.activeSection,
        ecr: state.ecr,
        rewards: state.rewards,
        authSession: state.authSession,
        appearance: state.appearance,
        lastSavedAt: state.lastSavedAt,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<MockEcrStoreState>;
        const seed = cloneInitialEcr();
        const seedRewards = createInitialMomentumState();
        const seedAuth = createInitialAuthSession();
        const seedAppearance = createInitialAppearance();
        const persistedEcr = persisted.ecr;
        if (!persistedEcr) {
          return {
            ...currentState,
            ...persisted,
            ecr: seed,
            rewards: persisted.rewards ?? seedRewards,
            authSession: persisted.authSession ?? seedAuth,
            appearance: {
              ...seedAppearance,
              ...persisted.appearance,
            },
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
            ...seedRewards,
            ...persisted.rewards,
            reducedMotion3D: persisted.rewards?.userExplicit3DChoice
              ? Boolean(persisted.rewards.reducedMotion3D)
              : isMobileViewport(),
            userExplicit3DChoice: Boolean(persisted.rewards?.userExplicit3DChoice),
            unlockedBadges:
              persisted.rewards?.unlockedBadges ?? seedRewards.unlockedBadges,
            rewardedTaskIds:
              persisted.rewards?.rewardedTaskIds ?? seedRewards.rewardedTaskIds,
            quests: persisted.rewards?.quests ?? seedRewards.quests,
            unlockedCosmetics:
              persisted.rewards?.unlockedCosmetics ?? seedRewards.unlockedCosmetics,
          },
          authSession: {
            ...seedAuth,
            ...persisted.authSession,
          },
          appearance: {
            ...seedAppearance,
            ...persisted.appearance,
          },
          ecr: {
            ...seed,
            ...persistedEcr,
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
              roadmapMilestones:
                persistedEcr.curriculum?.roadmapMilestones ??
                seed.curriculum.roadmapMilestones,
            },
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
    .reduce((sum, m) => sum + m.xpReward, 0);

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
