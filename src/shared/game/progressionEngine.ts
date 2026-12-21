import { INITIAL_ECR_DATA } from '../data/initialEcrData';
import type {
  AchievementBadge,
  CareerMomentumState,
  CareerPathEffort,
  CareerPossibilityReport,
  ECRStageId,
  ElectronicCareerRecord,
  GameQuest,
  GrowthMilestoneBadge,
  LearningModule,
  LearningModuleType,
  NavSectionId,
  UserRole,
} from '../types/ecr';

export const MAX_HERO_LEVEL = 20;

export const UNIFIED_MODULE_XP: Record<LearningModuleType, number> = {
  video: 15,
  quiz: 18,
  reflection_log: 18,
  side_project: 25,
};

export const UNIFIED_MICRO_TASK_XP: Record<CareerPathEffort, number> = {
  light: 10,
  moderate: 14,
  challenging: 18,
};

export const UNIFIED_MILESTONE_XP = 8;
export const UNIFIED_FIRST_CONTACT_XP = 20;
export const UNIFIED_PULSE_CHECK_XP = 12;
export const UNIFIED_BOOKING_XP = 8;
export const UNIFIED_CONSULTATION_ACTION_XP = 6;

export const UNIFIED_DISCOVERY_CARD_XP = {
  hobbies: 6,
  subjects: 5,
  dreams: 6,
  roleModels: 5,
  mood: 5,
  gauges: 5,
  fears: 5,
  hopes: 5,
  completeFirstContact: UNIFIED_FIRST_CONTACT_XP,
} as const;

export const getUnifiedModuleXp = (type: LearningModuleType): number =>
  UNIFIED_MODULE_XP[type] ?? 15;

export const getUnifiedMicroTaskXp = (
  report: Pick<CareerPossibilityReport, 'explorationEffort'>
): number => UNIFIED_MICRO_TASK_XP[report.explorationEffort ?? 'moderate'];

export const getUnifiedCareerTotalXp = (
  report: Pick<
    CareerPossibilityReport,
    'explorationEffort' | 'assignedExplorationMicroTasks'
  >
): number =>
  report.assignedExplorationMicroTasks.length * getUnifiedMicroTaskXp(report);

export const getRankTitleForLevel = (level: number): string => {
  if (level >= 15) return 'Career Vanguard';
  if (level >= 10) return 'Future Architect';
  if (level >= 6) return 'Pathfinder Strategist';
  if (level >= 3) return 'Quest Challenger';
  return 'Rookie Explorer';
};

export const getLevelFromXp = (xp: number): number => {
  let level = 1;
  let threshold = 0;
  while (level < MAX_HERO_LEVEL) {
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
  while (level < MAX_HERO_LEVEL) {
    step = 25 + (level - 1) * 15;
    if (xp < threshold + step) break;
    threshold += step;
    level += 1;
  }
  const isMaxLevel = level >= MAX_HERO_LEVEL;
  const currentLevelXp = isMaxLevel ? step : Math.max(0, xp - threshold);
  const xpToNext = isMaxLevel ? 0 : Math.max(0, step - currentLevelXp);
  const percent = isMaxLevel
    ? 100
    : Math.min(100, Math.round((currentLevelXp / step) * 100));

  return {
    level,
    isMaxLevel,
    currentLevelXp,
    nextLevelXp: step,
    xpToNext,
    percent,
    title: getRankTitleForLevel(level),
  };
};

/**
 * Shared rank, star, and Explorer/Challenger badge evaluator used by BOTH
 * task XP awards and quest claims so ranks/stars never drift out of sync.
 */
export function evaluateRankAndBadges(
  momentum: CareerMomentumState,
  nextTotal: number
): {
  currentRank: CareerMomentumState['currentRank'];
  starsEarned: number;
  unlockedBadges: GrowthMilestoneBadge[];
  newlyUnlockedBadge?: GrowthMilestoneBadge;
} {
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
  const challengerTarget =
    momentum.beginnerCapacity + momentum.challengerCapacity;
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

  const currentRank =
    nextTotal >= momentum.beginnerCapacity ? 'Challenger' : 'Explorer';

  return {
    currentRank,
    starsEarned: nextStars,
    unlockedBadges: nextBadges,
    newlyUnlockedBadge,
  };
}

export type QuarterId = LearningModule['quarter'];

export interface StageUnlockState {
  stageId: ECRStageId;
  zoneNumber: number;
  zoneName: string;
  shortLabel: string;
  unlocked: boolean;
  completed: boolean;
  reason: string;
  unlockTargetSection: NavSectionId;
  badgeText: string;
}

export interface RpgUnlockSnapshot {
  stages: Record<ECRStageId, StageUnlockState>;
  unlockedStages: ECRStageId[];
  nextActiveStage: ECRStageId;
  nextUnlockGoal: string;
  quarterUnlocks: Record<QuarterId, { unlocked: boolean; reason: string }>;
  roadmapEvolutionUnlocked: boolean;
}

export function computeStageUnlocks(
  ecr: ElectronicCareerRecord,
  rewards: CareerMomentumState,
  role: UserRole
): RpgUnlockSnapshot {
  const isDoctor = role === 'doctor';
  const level = getLevelFromXp(rewards.totalPoints);

  const discoveryDone =
    ecr.discovery.firstContactCompleted || ecr.discovery.status === 'completed';

  const pickedPaths = ecr.diagnosis.reports.filter((r) => r.isSelectedPath);
  const completedMicroTasks = ecr.diagnosis.reports
    .flatMap((r) => r.assignedExplorationMicroTasks)
    .filter((t) => t.status === 'completed').length;

  const modules = ecr.curriculum.growthPlanModules;
  const completedModules = modules.filter((m) => m.status === 'completed').length;

  const hasPulseOrCheckin =
    Boolean(ecr.checkins.latestPulseCheck?.submittedAt) ||
    ecr.checkins.consultations.length > 0 ||
    ecr.checkins.trendHistory.length > 0;

  const zone1Unlocked = true;
  const zone2Unlocked = isDoctor || discoveryDone;
  // Early emotional safety access: Zone 4 opens right after Zone 1!
  const zone4Unlocked = isDoctor || discoveryDone;
  const zone3Unlocked =
    isDoctor ||
    (zone2Unlocked &&
      pickedPaths.length >= 1 &&
      (completedMicroTasks >= 1 || level >= 3));
  const zone5Unlocked =
    isDoctor ||
    (zone3Unlocked &&
      (level >= 5 || (completedModules >= 3 && hasPulseOrCheckin)));

  const roadmapEvolutionUnlocked = isDoctor || zone3Unlocked;

  const q1Done = modules.filter(
    (m) => m.quarter === 'Q1: Foundation' && m.status === 'completed'
  ).length;
  const q2Done = modules.filter(
    (m) => m.quarter === 'Q2: Exploration' && m.status === 'completed'
  ).length;
  const q3Done = modules.filter(
    (m) => m.quarter === 'Q3: Skill Building' && m.status === 'completed'
  ).length;

  const quarterUnlocks: Record<QuarterId, { unlocked: boolean; reason: string }> = {
    'Q1: Foundation': {
      unlocked: zone3Unlocked,
      reason: 'Unlocked when you enter Skill Academy!',
    },
    'Q2: Exploration': {
      unlocked: isDoctor || (zone3Unlocked && q1Done >= 2),
      reason: `Complete ${Math.max(0, 2 - q1Done)} more Q1 Foundation quest${2 - q1Done === 1 ? '' : 's'} to unlock Q2.`,
    },
    'Q3: Skill Building': {
      unlocked: isDoctor || (zone3Unlocked && q2Done >= 2),
      reason: `Complete ${Math.max(0, 2 - q2Done)} more Q2 Exploration quest${2 - q2Done === 1 ? '' : 's'} to unlock Q3.`,
    },
    'Q4: Portfolio & Readiness': {
      unlocked: isDoctor || (zone3Unlocked && q3Done >= 2),
      reason: `Complete ${Math.max(0, 2 - q3Done)} more Q3 Skill Building quest${2 - q3Done === 1 ? '' : 's'} to unlock Q4.`,
    },
  };

  const stages: Record<ECRStageId, StageUnlockState> = {
    discovery: {
      stageId: 'discovery',
      zoneNumber: 1,
      zoneName: 'Zone 1 · Origin Camp',
      shortLabel: 'About Me',
      unlocked: zone1Unlocked,
      completed: discoveryDone,
      reason: 'Unlocked from Level 1 — start your adventure here!',
      unlockTargetSection: 'discovery',
      badgeText: discoveryDone ? 'Done' : 'Active',
    },
    diagnosis: {
      stageId: 'diagnosis',
      zoneNumber: 2,
      zoneName: 'Zone 2 · Career Village',
      shortLabel: 'Career Explorer',
      unlocked: zone2Unlocked,
      completed: pickedPaths.length >= 1 && completedMicroTasks >= 1,
      reason:
        'Complete Zone 1 (About Me & Emotional Mapping) so Dr. Hoot · AI Career Doctor can craft your Career Village.',
      unlockTargetSection: 'discovery',
      badgeText: !zone2Unlocked
        ? 'Locked'
        : pickedPaths.length >= 1 && completedMicroTasks >= 1
        ? 'Done'
        : `${pickedPaths.length} Picked`,
    },
    curriculum: {
      stageId: 'curriculum',
      zoneNumber: 3,
      zoneName: 'Zone 3 · Skill Academy',
      shortLabel: 'My Learning Plan',
      unlocked: zone3Unlocked,
      completed: completedModules >= Math.max(1, modules.length),
      reason:
        'Pick at least 1 Primary Career Path and finish 1 Mini-Quest in Zone 2 (Career Explorer) to unlock Skill Academy.',
      unlockTargetSection: zone2Unlocked ? 'diagnosis' : 'discovery',
      badgeText: !zone3Unlocked
        ? 'Locked'
        : `${completedModules}/${modules.length}`,
    },
    checkins: {
      stageId: 'checkins',
      zoneNumber: 4,
      zoneName: 'Zone 4 · Mentor Tower',
      shortLabel: 'Mentor Check-In',
      unlocked: zone4Unlocked,
      completed: hasPulseOrCheckin && roadmapEvolutionUnlocked,
      reason:
        'Complete Zone 1 (About Me) to unlock early Mood Pulse checks and Mentor Booking.',
      unlockTargetSection: 'discovery',
      badgeText: !zone4Unlocked
        ? 'Locked'
        : roadmapEvolutionUnlocked
        ? 'Live'
        : 'Support Open',
    },
    graduation: {
      stageId: 'graduation',
      zoneNumber: 5,
      zoneName: 'Zone 5 · Hall of Vanguards',
      shortLabel: 'Trophy Case',
      unlocked: zone5Unlocked,
      completed: ecr.graduation.status === 'completed',
      reason:
        'Reach Level 5 (or finish 3 Learning Plan modules + 1 Check-In) to unlock your 3D Trophy Vault, CV & Bursaries.',
      unlockTargetSection: zone3Unlocked
        ? 'curriculum'
        : zone2Unlocked
        ? 'diagnosis'
        : 'discovery',
      badgeText: !zone5Unlocked ? 'Lv 5 Lock' : 'Open',
    },
  };

  const ordered: ECRStageId[] = [
    'discovery',
    'diagnosis',
    'curriculum',
    'checkins',
    'graduation',
  ];
  const unlockedStages = ordered.filter((id) => stages[id].unlocked);

  // First unlocked incomplete stage — NEVER skips Stage 1!
  const nextActiveStage =
    ordered.find((id) => stages[id].unlocked && !stages[id].completed) ??
    'discovery';

  let nextUnlockGoal = 'All 5 Career Buddy zones are unlocked — keep growing your Great Horned Owl!';
  if (!zone2Unlocked) {
    nextUnlockGoal =
      'Finish Zone 1 (About Me + Emotional Mapping) to reach Level 2 and unlock Career Village + Mentor Support.';
  } else if (!zone3Unlocked) {
    nextUnlockGoal =
      'Pick 1 Primary Career Path and complete 1 Mini-Quest in Zone 2 (Career Explorer) to unlock Skill Academy.';
  } else if (!zone5Unlocked) {
    nextUnlockGoal =
      'Reach Level 5 (or finish 3 Skill Academy modules + 1 Mood Pulse) to unlock Zone 5 (Trophy Case & CV).';
  }

  return {
    stages,
    unlockedStages,
    nextActiveStage,
    nextUnlockGoal,
    quarterUnlocks,
    roadmapEvolutionUnlocked,
  };
}

/**
 * Dynamically unlocks milestone achievements from real ECR progress.
 */
export function evaluateDynamicAchievements(
  ecr: ElectronicCareerRecord,
  rewards: CareerMomentumState
): AchievementBadge[] {
  const today = new Date().toISOString().slice(0, 10);
  const completedMicro = ecr.diagnosis.reports
    .flatMap((r) => r.assignedExplorationMicroTasks)
    .filter((t) => t.status === 'completed').length;
  const completedMods = ecr.curriculum.growthPlanModules.filter(
    (m) => m.status === 'completed'
  ).length;
  const hasMoodCheck =
    Boolean(ecr.discovery.emotionalMapping.selectedMood) ||
    Boolean(ecr.checkins.latestPulseCheck.submittedAt);
  const hasPickedPath = ecr.diagnosis.reports.some((r) => r.isSelectedPath);
  const level = getLevelFromXp(rewards.totalPoints);

  const conditions: Record<string, boolean> = {
    'ach-1': ecr.discovery.firstContactCompleted,
    'ach-2': hasMoodCheck && ecr.discovery.firstContactCompleted,
    'ach-3': hasPickedPath && completedMicro >= 1,
    'ach-4': completedMods >= 2,
    'ach-5': completedMods >= 4 || Boolean(ecr.checkins.latestPulseCheck.submittedAt),
    'ach-6': level >= 5 || completedMods >= 6,
  };

  return ecr.graduation.achievements.map((ach) => {
    const shouldUnlock = ach.unlocked || Boolean(conditions[ach.id]);
    return {
      ...ach,
      unlocked: shouldUnlock,
      unlockedAt: shouldUnlock ? ach.unlockedAt || today : undefined,
    };
  });
}

/**
 * Clean RPG quest board: 1 Main Story Quest aligned to current unlocked zone + 2 optional Side Quests.
 */
export function buildStageProgressiveQuests(
  ecr: ElectronicCareerRecord,
  rewards: CareerMomentumState,
  unlocks: RpgUnlockSnapshot
): GameQuest[] {
  const existingMap = new Map(
    (rewards.quests ?? []).map((q) => [q.id, q])
  );
  const keepClaimed = (id: string, fresh: GameQuest): GameQuest => {
    const prev = existingMap.get(id);
    if (prev?.claimed) {
      return { ...fresh, progress: fresh.target, claimed: true };
    }
    return fresh;
  };

  const discoveryCardsDone =
    (ecr.discovery.intake.hobbies.length > 0 ? 1 : 0) +
    (ecr.discovery.intake.favoriteSubjects.length > 0 ||
    ecr.discovery.intake.challengingSubjects.length > 0
      ? 1
      : 0) +
    (ecr.discovery.intake.farFetchedDreams.trim().length > 0 ? 1 : 0) +
    (ecr.discovery.firstContactCompleted ? 1 : 0);

  const completedMicro = ecr.diagnosis.reports
    .flatMap((r) => r.assignedExplorationMicroTasks)
    .filter((t) => t.status === 'completed').length;
  const pickedCount = ecr.diagnosis.reports.filter((r) => r.isSelectedPath).length;
  const completedMods = ecr.curriculum.growthPlanModules.filter(
    (m) => m.status === 'completed'
  ).length;
  const pulseDone = ecr.checkins.latestPulseCheck?.submittedAt ? 1 : 0;

  let mainQuest: GameQuest;
  if (!unlocks.stages.diagnosis.unlocked) {
    mainQuest = keepClaimed('q-story-z1', {
      id: 'q-story-z1',
      title: 'Story Quest: Share Your Origin Story',
      description:
        'Complete Zone 1 (About Me & Emotional Mapping) in your own words to unlock Career Village.',
      category: 'stage',
      target: 1,
      progress: ecr.discovery.firstContactCompleted ? 1 : 0,
      rewardXp: 20,
      rewardCoins: 30,
      claimed: false,
      targetSection: 'discovery',
    });
  } else if (!unlocks.stages.curriculum.unlocked) {
    mainQuest = keepClaimed('q-story-z2', {
      id: 'q-story-z2',
      title: 'Story Quest: Pick a Path & Try a Mini-Quest',
      description:
        'Pick 1 Primary Career Path and finish 1 Mini-Quest in Zone 2 to unlock Skill Academy.',
      category: 'stage',
      target: 2,
      progress: Math.min(2, (pickedCount >= 1 ? 1 : 0) + (completedMicro >= 1 ? 1 : 0)),
      rewardXp: 25,
      rewardCoins: 35,
      claimed: false,
      targetSection: 'diagnosis',
    });
  } else if (!unlocks.stages.graduation.unlocked) {
    mainQuest = keepClaimed('q-story-z3', {
      id: 'q-story-z3',
      title: 'Story Quest: Unlock the Hall of Vanguards',
      description:
        'Finish 3 Skill Academy modules (or reach Level 5) to open your 3D Trophy Vault & CV.',
      category: 'stage',
      target: 3,
      progress: Math.min(3, completedMods),
      rewardXp: 35,
      rewardCoins: 45,
      claimed: false,
      targetSection: 'curriculum',
    });
  } else {
    mainQuest = keepClaimed('q-story-z5', {
      id: 'q-story-z5',
      title: 'Story Quest: Master Your Roadmap',
      description:
        'Complete 6 Skill Academy modules to grow your Great Horned Owl toward Adult Vanguard!',
      category: 'mastery',
      target: 6,
      progress: Math.min(6, completedMods),
      rewardXp: 45,
      rewardCoins: 60,
      claimed: false,
      targetSection: 'curriculum',
    });
  }

  const sideQuest1 = keepClaimed('q-side-voice', {
    id: 'q-side-voice',
    title: 'Authentic Voice Explorer',
    description:
      'Fill in your own hobbies, subjects, or dream in About Me so Dr. Hoot learns your real interests.',
    category: 'daily',
    target: 2,
    progress: Math.min(2, discoveryCardsDone),
    rewardXp: 15,
    rewardCoins: 20,
    claimed: false,
    targetSection: 'discovery',
  });

  const sideQuest2 = unlocks.stages.checkins.unlocked
    ? keepClaimed('q-side-pulse', {
        id: 'q-side-pulse',
        title: 'Mindset Pulse Check',
        description:
          'Log a quick Mood Pulse in Mentor Check-In so your AI Career Doctor can pace your week.',
        category: 'daily',
        target: 1,
        progress: pulseDone,
        rewardXp: 15,
        rewardCoins: 25,
        claimed: false,
        targetSection: 'checkins',
      })
    : keepClaimed('q-side-customize', {
        id: 'q-side-customize',
        title: 'Style Your Sanctuary',
        description:
          'Visit My Profile to pick a Color Theme or check on your growing Great Horned Owl.',
        category: 'daily',
        target: 1,
        progress: rewards.rewardedTaskIds.length > 0 ? 1 : 0,
        rewardXp: 12,
        rewardCoins: 20,
        claimed: false,
        targetSection: 'profile',
      });

  return [mainQuest, sideQuest1, sideQuest2];
}

/**
 * Clean Level 1 Hero Save Factory — ZERO Alex / Dr. Sarah / preloaded demo contamination.
 */
export function createFreshLearnerEcr(params: {
  fullName: string;
  callsign?: string;
  companionName?: string;
  heroMotto?: string;
  grade?: string;
  school?: string;
  avatarDataUrl?: string;
}): ElectronicCareerRecord {
  const cleanName = params.fullName.trim() || 'Explorer';
  const firstName = cleanName.split(/\s+/)[0] || cleanName;
  const initials =
    cleanName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CB';
  const grade = params.grade?.trim() || 'High School';
  const school = params.school?.trim() || '';
  const codeSuffix = String(Math.floor(1000 + Math.random() * 9000));

  const template = structuredClone(INITIAL_ECR_DATA);
  const cleanModules: LearningModule[] = template.curriculum.growthPlanModules.map(
    (mod) => ({
      ...mod,
      status: 'not_started',
      xpReward: getUnifiedModuleXp(mod.type),
      submittedReflection: undefined,
      submittedProjectUrl: undefined,
      quizScore: undefined,
      questPhase: undefined,
      completedPhases: undefined,
      planChoiceIndex: undefined,
      practiceScore: undefined,
      diyVerified: undefined,
    })
  );

  const cleanMilestones = template.curriculum.roadmapMilestones.map((ms) => ({
    ...ms,
    completed: false,
  }));

  const cleanAchievements: AchievementBadge[] = template.graduation.achievements.map(
    (ach) => ({
      ...ach,
      unlocked: false,
      unlockedAt: undefined,
    })
  );

  const cleanBursaries = template.graduation.careerToolkit.bursaryMatches.map(
    (b) => ({
      ...b,
      saved: false,
    })
  );

  return {
    learner: {
      id: `learner-${Date.now()}`,
      name: cleanName,
      preferredName: params.callsign?.trim() || firstName,
      callsign: params.callsign?.trim() || undefined,
      companionName: params.companionName?.trim() || 'Dr. Hoot',
      heroMotto: params.heroMotto?.trim() || undefined,
      grade,
      school,
      age: 15,
      mentorName: 'Dr. Hoot · AI Career Doctor',
      mentorCredential: 'AI Career Mentor (A2A Guided)',
      avatarInitials: initials,
      avatarDataUrl: params.avatarDataUrl,
      ecrCode: `ECR-2026-${codeSuffix}`,
      academicTerm: `${grade} · Career Quest Season`,
    },
    discovery: {
      status: 'not_started',
      firstContactCompleted: false,
      intake: {
        hobbies: [],
        favoriteSubjects: [],
        challengingSubjects: [],
        farFetchedDreams: '',
        roleModels: [],
        preferredWorkStyle: '',
        energyBoosters: [],
        energyDrainers: [],
        intakeCompletedDate: '',
        voiceNotes: {},
      },
      emotionalMapping: {
        anxietyLevel: 5,
        confidenceLevel: 5,
        clarityLevel: 5,
        selectedMood: '',
        recordedFears: [],
        recordedHopes: [],
        learnerCheckinQuote: '',
        lastUpdated: '',
        voiceNotes: { fears: [], hopes: [] },
      },
      aiDoctorGuidance: undefined,
      privateClinicalNotes: [],
    },
    diagnosis: {
      status: 'not_started',
      publishedToLearner: false,
      publishedAt: '',
      diagnosticSummary: '',
      diagnosedAt: '',
      reports: [],
    },
    curriculum: {
      status: 'not_started',
      planTitle: '12-Month Skill Academy Plan',
      planSubtitle: 'Complete Zone 2 (Career Explorer) to tailor your Skill Academy.',
      selectedCareerIds: [],
      subjectRecommendations: [],
      growthPlanModules: cleanModules,
      roadmapMilestones: cleanMilestones,
      lastIslandId: 'mod-m1',
    },
    checkins: {
      status: 'not_started',
      nextScheduledSession: {
        date: '',
        time: '',
        mode: 'Video Clinic',
        agendaFocus: '',
        bookedByLearner: false,
      },
      latestPulseCheck: {
        moodLabel: '',
        anxiety: 5,
        confidence: 5,
        note: '',
        submittedAt: '',
      },
      aiCheckinGuidance: undefined,
      roadmapVersions: [],
      consultations: [],
      trendHistory: [],
    },
    graduation: {
      status: 'not_started',
      readinessScore: 0,
      achievements: cleanAchievements,
      portfolioItems: [],
      careerToolkit: {
        cvPreview: {
          headline: `${grade} Career Buddy Explorer`,
          personalStatement: '',
          education: {
            school: school || 'Add your school in Profile',
            grade,
            focusSubjects: [],
          },
          coreCompetencies: [],
          activitiesAndAwards: [],
        },
        bursaryMatches: cleanBursaries,
      },
    },
    evidenceLedger: [],
    a2aTaskHistory: [],
  };
}
