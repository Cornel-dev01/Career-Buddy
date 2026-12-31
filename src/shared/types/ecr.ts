import type { ColorThemeId } from '../theme/themes';
import type { FallingEffectId } from '../theme/effects';
import type {
  A2ATask,
  AiDoctorGuidanceCard,
  LearnerEvidenceEntry,
} from '../a2a/types';

export type UserRole = 'learner' | 'doctor';

export type ECRStageId =
  | 'discovery'
  | 'diagnosis'
  | 'curriculum'
  | 'checkins'
  | 'graduation';

export type NavSectionId = 'home' | 'overview' | 'inbox' | 'character' | 'profile' | ECRStageId;

export type TaskStatus = 'not_started' | 'in_progress' | 'completed';

export type LearningModuleType =
  | 'video'
  | 'quiz'
  | 'reflection_log'
  | 'side_project';

export type QuestPhaseId = 'learn' | 'plan' | 'practice' | 'diy';

export type HeroPlaystyleId = 'builder' | 'explorer' | 'creator' | 'helper';

export type HeroAvatarEmblemId =
  | 'owl_crest'
  | 'compass_star'
  | 'circuit_spark'
  | 'palette_prism'
  | 'bio_leaf'
  | 'rocket_wing';

export type OwlSpeciesId = 'great_horned' | 'barn_owl';

export type OwlModuleStyleId = 'standard' | 'thruster' | 'sonar_dish';

export type OwlWingPatternId = 'barred' | 'minimal' | 'stealth_edge';

export type AeroOwlColorPresetId =
  | 'theme'
  | 'azure_sky'
  | 'emerald_wind'
  | 'solar_flare'
  | 'nebula_glow'
  | 'arctic_frost'
  | 'sunset_drift'
  | 'midnight_plum'
  | 'moonlight_silver'
  | 'phantom_stealth'
  | 'amber_ghost'
  | 'frost_recon'
  | 'night_specter';

export interface AeroOwlCustomColors {
  body?: string;
  wingtips?: string;
  accent?: string;
  coreGlow?: string;
  trailPrimary?: string;
  trailSecondary?: string;
}

export interface AeroOwlAppearance {
  species?: OwlSpeciesId;
  presetId: AeroOwlColorPresetId;
  customColors?: AeroOwlCustomColors;
  naturalMode?: boolean;
  moduleStyle?: OwlModuleStyleId;
  wingPattern?: OwlWingPatternId;
}

export interface LearnerProfile {
  id: string;
  name: string;
  preferredName: string;
  callsign?: string;
  companionName?: string;
  heroMotto?: string;
  playstyle?: HeroPlaystyleId;
  avatarEmblem?: HeroAvatarEmblemId;
  owlAppearance?: AeroOwlAppearance;
  grade: string;
  school: string;
  age: number;
  mentorName: string;
  mentorCredential: string;
  avatarInitials: string;
  avatarDataUrl?: string;
  ecrCode: string;
  academicTerm: string;
}

export interface VoiceNoteClip {
  audioUrl: string;
  durationSec: number;
  transcript?: string;
}

export interface IntakeResponses {
  hobbies: string[];
  favoriteSubjects: string[];
  challengingSubjects: string[];
  farFetchedDreams: string;
  roleModels: {
    name: string;
    field: string;
    whyAdmired: string;
  }[];
  preferredWorkStyle: string;
  energyBoosters: string[];
  energyDrainers: string[];
  intakeCompletedDate: string;
  voiceNotes?: Record<string, VoiceNoteClip[]>;
}

export interface EmotionalMapping {
  anxietyLevel: number; // 1-10
  confidenceLevel: number; // 1-10
  clarityLevel: number; // 1-10
  selectedMood: string;
  recordedFears: string[];
  recordedHopes: string[];
  learnerCheckinQuote: string;
  lastUpdated: string;
  voiceNotes?: Record<'fears' | 'hopes', VoiceNoteClip[]>;
}

export interface PrivateClinicalNote {
  id: string;
  createdAt: string;
  author: string;
  category:
    | 'Discovery Intake'
    | 'Emotional Safety'
    | 'Subject Strategy'
    | 'Parent Alignment';
  riskTag: 'low' | 'watch' | 'moderate';
  content: string;
}

export interface DiscoveryStageData {
  status: TaskStatus;
  firstContactCompleted: boolean;
  intake: IntakeResponses;
  emotionalMapping: EmotionalMapping;
  /** Learner-safe guidance synthesized by Dr Who's-Who · AI Career Doctor via A2A */
  aiDoctorGuidance?: AiDoctorGuidanceCard;
  /** Strictly visible only in Career Doctor View */
  privateClinicalNotes: PrivateClinicalNote[];
}

export interface RequiredSubject {
  subject: string;
  recommendedTier: string;
  targetGrade: string;
  importance: 'core' | 'recommended';
}

export interface ExplorationMicroTask {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  weekLabel?: 'Week 1' | 'Week 2';
  status: TaskStatus;
  learnerReflection?: string;
  completedAt?: string;
}

export interface IndustryOutlook {
  growthRate: string;
  demandLevel: 'High Demand' | 'Fast Growing' | 'Emerging Niche';
  summary: string;
  trends: string[];
}

export type CareerPathEffort = 'light' | 'moderate' | 'challenging';

export interface CareerPossibilityReport {
  id: string;
  title: string;
  cluster: string;
  explorationEffort?: CareerPathEffort;
  matchScore: number; // percentage 0-100
  tagline: string;
  clinicalFitRationale: string;
  salaryBands: {
    entry: string;
    mid: string;
    senior: string;
    currencyNote: string;
  };
  industryOutlook: IndustryOutlook;
  requiredHighSchoolSubjects: RequiredSubject[];
  dayInTheLifeSummary: string;
  keySkills: string[];
  assignedExplorationMicroTasks: ExplorationMicroTask[];
  isShortlisted: boolean;
  isSelectedPath: boolean;
}

export interface DiagnosisStageData {
  status: TaskStatus;
  publishedToLearner: boolean;
  publishedAt: string;
  diagnosticSummary: string;
  diagnosedAt: string;
  reports: CareerPossibilityReport[];
}

export interface SubjectRecommendation {
  id: string;
  subject: string;
  currentGrade: string;
  targetGrade: string;
  stream: string;
  linkedCareers: string[];
  doctorGuidance: string;
  priority: 'essential' | 'high_value' | 'enrichment';
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningModule {
  id: string;
  monthNumber: number; // 1 - 12
  quarter: 'Q1: Foundation' | 'Q2: Exploration' | 'Q3: Skill Building' | 'Q4: Portfolio & Readiness';
  title: string;
  type: LearningModuleType;
  careerTag: string;
  description: string;
  estimatedMinutes: number;
  xpReward: number;
  status: TaskStatus;
  dueLabel: string;
  studyGuide?: string[];
  videoChapters?: string[];
  quizQuestions?: QuizQuestion[];
  reflectionPrompt?: string;
  submittedReflection?: string;
  submittedProjectUrl?: string;
  quizScore?: number;
  /** Optional RPG 4-step quest progression fields (backwards-compatible) */
  questPhase?: QuestPhaseId;
  completedPhases?: QuestPhaseId[];
  planChoiceIndex?: number;
  practiceScore?: number;
  diyVerified?: boolean;
}

export type RoadmapTrack = 'academic' | 'skills' | 'experiences';

export interface RoadmapMilestone {
  id: string;
  monthNumber: number; // 1 - 12
  track: RoadmapTrack;
  title: string;
  detail: string;
  completed: boolean;
  isPersonalGoal?: boolean;
  linkedModuleId?: string;
}

export interface CurriculumStageData {
  status: TaskStatus;
  planTitle: string;
  planSubtitle: string;
  selectedCareerIds: string[];
  subjectRecommendations: SubjectRecommendation[];
  growthPlanModules: LearningModule[];
  roadmapMilestones: RoadmapMilestone[];
  /** Last visited Skill Academy sky island module ID */
  lastIslandId?: string;
}

export interface ConsultationSession {
  id: string;
  monthLabel: string;
  date: string;
  durationMinutes: number;
  sessionTitle: string;
  mode: 'Video Clinic' | 'In-Person Lab';
  sharedSummary: string;
  actionItems: {
    id: string;
    text: string;
    done: boolean;
  }[];
  learnerReflection: string;
  /** Strictly visible only in Career Doctor View */
  clinicalNotes: {
    observation: string;
    emotionalReadout: string;
    riskFlag: 'low' | 'moderate' | 'watch';
    nextSessionPlan: string;
  };
}

export interface MoodConfidencePoint {
  month: string;
  anxiety: number; // 1-10
  confidence: number; // 1-10
  moodLabel: string;
  milestone: string;
}

export interface PulseCheckRecord {
  moodLabel: string;
  anxiety: number; // 1-10
  confidence: number; // 1-10
  note: string;
  submittedAt: string;
}

export interface LearnerSideQuest {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export type StoryPacingId = 'calm' | 'balanced' | 'explorer_boost';

export interface RoadmapVersionEntry {
  version: string;
  date: string;
  author: string;
  title: string;
  summary: string;
  activeCareerTitles: string[];
  changeType: 'baseline' | 'refinement' | 'course_correction' | 'learner_pivot';
}

export interface CheckinsStageData {
  status: TaskStatus;
  pacingPreference?: StoryPacingId;
  learnerSideQuests?: LearnerSideQuest[];
  nextScheduledSession: {
    date: string;
    time: string;
    mode: 'Video Clinic' | 'In-Person Lab';
    agendaFocus: string;
    bookedByLearner?: boolean;
  };
  latestPulseCheck: PulseCheckRecord;
  aiCheckinGuidance?: AiDoctorGuidanceCard;
  roadmapVersions: RoadmapVersionEntry[];
  consultations: ConsultationSession[];
  trendHistory: MoodConfidencePoint[];
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'Emotional Growth' | 'Career Discovery' | 'Academic Mastery' | 'Portfolio';
  unlocked: boolean;
  unlockedAt?: string;
  iconName: 'Compass' | 'HeartHandshake' | 'Sparkles' | 'Microscope' | 'Award' | 'Rocket';
}

export interface PortfolioProjectItem {
  id: string;
  title: string;
  careerPath: string;
  artifactType: string;
  completedDate: string;
  summary: string;
  skillsDemonstrated: string[];
  mentorFeedback: string;
}

export type OpportunityCategory =
  | 'bursary'
  | 'university_program'
  | 'internship_gap_year';

export interface BursaryMatch {
  id: string;
  name: string;
  provider: string;
  field: string;
  category: OpportunityCategory;
  alignedCareerIds: string[];
  location: string;
  awardValue: string;
  matchPercentage: number;
  deadline: string;
  eligibilityHighlight: string;
  saved: boolean;
}

export interface CareerToolkit {
  cvPreview: {
    headline: string;
    personalStatement: string;
    education: {
      school: string;
      grade: string;
      focusSubjects: string[];
    };
    coreCompetencies: string[];
    activitiesAndAwards: string[];
  };
  bursaryMatches: BursaryMatch[];
}

export interface GraduationStageData {
  status: TaskStatus;
  readinessScore: number;
  featuredAchievementId?: string;
  achievements: AchievementBadge[];
  portfolioItems: PortfolioProjectItem[];
  careerToolkit: CareerToolkit;
}

export interface ElectronicCareerRecord {
  learner: LearnerProfile;
  discovery: DiscoveryStageData;
  diagnosis: DiagnosisStageData;
  curriculum: CurriculumStageData;
  checkins: CheckinsStageData;
  graduation: GraduationStageData;
  /** Verbatim, untampered student answers + transcripts for A2A AI Doctor analysis */
  evidenceLedger?: LearnerEvidenceEntry[];
  /** A2A Specialist task audit trail — strictly visible only in Career Doctor Mode */
  a2aTaskHistory?: A2ATask[];
}

export type GrowthRankId = 'explorer' | 'challenger';

export type GrowthRankName = 'Explorer' | 'Challenger';

export interface GrowthMilestoneBadge {
  id: GrowthRankId;
  title: GrowthRankName;
  stars: number;
  thresholdPoints: number;
  unlockedAt?: string;
}

export type CompanionCosmeticId =
  | 'default'
  | 'scholar_cap'
  | 'cyber_visor'
  | 'golden_halo'
  | 'nebula_aura';

export interface GameQuest {
  id: string;
  title: string;
  description: string;
  category: 'daily' | 'stage' | 'mastery';
  target: number;
  progress: number;
  rewardXp: number;
  rewardCoins: number;
  claimed: boolean;
  targetSection?: NavSectionId;
}

export interface MomentumCelebration {
  id: string;
  kind?: 'reward' | 'heart_rest' | 'heart_restore';
  pointsAdded: number;
  coinsAdded?: number;
  comboMultiplier?: number;
  leveledUpTo?: number;
  sourceLabel: string;
  statusNote?: string;
  newlyUnlockedBadge?: GrowthMilestoneBadge;
  unlockedZoneLabel?: string;
  unlockedAchievementTitle?: string;
}

export interface CareerMomentumState {
  totalPoints: number;
  currentRank: GrowthRankName;
  beginnerCapacity: number; // Rank 1 (Explorer / Beginner): 50 pts
  challengerCapacity: number; // Rank 2 (Challenger): 100 pts
  starsEarned: number;
  unlockedBadges: GrowthMilestoneBadge[];
  rewardedTaskIds: string[];
  claimedQuestIds?: string[];
  lastCelebration: MomentumCelebration | null;
  // RPG Game Engine extensions
  level: number;
  careerCoins: number;
  streakDays: number;
  lastActiveDate: string;
  sessionCombo: number;
  quests: GameQuest[];
  unlockedCosmetics: CompanionCosmeticId[];
  equippedCosmetic: CompanionCosmeticId;
  soundEnabled: boolean;
  reducedMotion3D: boolean;
  userExplicit3DChoice?: boolean;
  /** True once a learner actually customizes their owl/identity/gear in Character Hub */
  hasCustomizedCharacter?: boolean;
  // Focus Hearts & Reactive RPG Stats (strictly game-state; never mutates clinical emotionalMapping)
  hearts?: number; // 0..5, default 5
  maxHearts?: number; // default 5
  heartRegenStartedAt?: number | null; // epoch ms when regen timer started for next heart
  failStreak?: number; // 0..3 consecutive failed module attempts
  focusedFlowActive?: boolean; // earned on 100% pass (+10 INT)
  groundedShieldUntil?: number | null; // epoch ms until Grounded Shield (+15 DEF) expires
  lastPulseHeartAt?: number | null; // epoch ms cooldown guard for Mood Pulse +1 heart
  totalModuleFails?: number; // recovery tracking
}

export interface AuthSession {
  isAuthenticated: boolean;
  displayName: string;
  email: string;
  isCustomRegistered: boolean;
}

export type SidebarAutoCloseMinutes = 0 | 3 | 5 | 8;

export type GlassStyleId = 'frosted' | 'crystal' | 'matte';

export interface AppearancePreferences {
  colorTheme: ColorThemeId;
  lastLightTheme: ColorThemeId;
  fallingEffect: FallingEffectId;
  effectIntensity: 'gentle' | 'lively';
  sidebarAutoCloseMinutes: SidebarAutoCloseMinutes;
  /** Glassiness intensity from 0 (solid / less glassy) to 100 (ultra glassy). Defaults to 50. */
  glassTransparency?: number;
  /** Whether to apply frosted glass styling to all color themes (Sunset, Rose, Forest, Ocean, Dark, etc.). */
  glassOnAllThemes?: boolean;
  /** Visual finish of frosted glass surfaces. */
  glassStyle?: GlassStyleId;
  /** Soft theme-tinted ambient backdrop behind frosted glass cards. */
  glassAmbientGlow?: boolean;
  /** When true, automatically follows device OS Dark/Light mode and Mobile/Desktop form factor. */
  followDeviceTheme?: boolean;
  hasCustomThemeChoice?: boolean;
}

export interface OnboardingState {
  hasCompletedLearnerTour: boolean;
  hasCompletedCharacterTour: boolean;
  seenViewHints: string[];
  hintsEnabled: boolean;
}

export type MentorSessionMode = 'Video Call' | 'Audio Call' | 'Async Message';

export interface MentorProfile {
  name: string;
  credential: string;
  email: string;
  avatarInitials: string;
  specialties: string[];
  bio: string;
  sessionModes: MentorSessionMode[];
  availabilitySlots: string[];
}

export type MentorHandoffStatus =
  | 'pending'
  | 'in_conversation'
  | 'scheduled'
  | 'resolved';

export interface MentorMessage {
  id: string;
  sender: 'student' | 'mentor' | 'ai_handoff';
  authorName: string;
  text: string;
  timestamp: string;
}

export interface MentorRequest {
  id: string;
  studentId: string;
  studentName: string;
  grade: string;
  school: string;
  avatarInitials: string;
  requestedAt: string;
  topic: string;
  reasonForHumanMentor: string;
  aiHandoffSummary: string;
  priority: 'attention' | 'standard';
  status: MentorHandoffStatus;
  preferredMode: MentorSessionMode;
  scheduledSession?: {
    date: string;
    time: string;
    mode: MentorSessionMode;
  };
  messages: MentorMessage[];
}

export interface CaseloadStudentRecord {
  id: string;
  ecr: ElectronicCareerRecord;
}
