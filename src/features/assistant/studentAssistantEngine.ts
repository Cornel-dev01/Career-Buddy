import { getLevelProgress } from '../../shared/store/mockStore';
import {
  computeStageUnlocks,
  getUnifiedModuleXp,
} from '../../shared/game/progressionEngine';
import { getOwlGrowthPhase } from '../../shared/components/three/owlGrowthPhases';
import { COLOR_THEMES } from '../../shared/theme/themes';
import {
  CareerMomentumState,
  ECRStageId,
  ElectronicCareerRecord,
  NavSectionId,
} from '../../shared/types/ecr';

export interface AssistantActionLink {
  label: string;
  section: NavSectionId;
}

export interface ChatMessage {
  id: string;
  sender: 'student' | 'assistant';
  text: string;
  timestamp: string;
  action?: AssistantActionLink;
}

export interface QuickPromptChip {
  label: string;
  prompt: string;
}

/**
 * Strictly learner-safe snapshot of progress.
 * NEVER includes privateClinicalNotes, consultation clinicalNotes, riskTag, or unpublished doctor drafts.
 */
export interface SafeLearnerContext {
  preferredName: string;
  companionName: string;
  grade: string;
  mentorName: string;
  activeSection: NavSectionId;
  unlockedStages: ECRStageId[];
  nextActiveStage: ECRStageId;
  nextUnlockGoal: string;
  level: number;
  isMaxLevel: boolean;
  levelTitle: string;
  xp: number;
  xpToNext: number;
  owlPhaseName: string;
  owlPhaseNum: number;
  hobbies: string[];
  favoriteSubjects: string[];
  challengingSubjects: string[];
  discoveryCompleted: boolean;
  publishedCareers: {
    title: string;
    matchScore: number;
    tagline: string;
    subjects: string[];
    pendingMicroTasks: number;
  }[];
  nextLearningModule?: {
    title: string;
    type: string;
    dueLabel: string;
    xpReward: number;
  };
  completedModulesCount: number;
  totalModulesCount: number;
  nextCheckin?: {
    date: string;
    time: string;
    mode: string;
    agendaFocus: string;
  };
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  savedOpportunitiesCount: number;
  totalOpportunitiesCount: number;
}

export function buildSafeLearnerContext(
  ecr: ElectronicCareerRecord,
  rewards: CareerMomentumState,
  activeSection: NavSectionId
): SafeLearnerContext {
  const xp = rewards.totalPoints;
  const levelInfo = getLevelProgress(xp);
  const owlPhase = getOwlGrowthPhase(levelInfo.level);
  const unlocks = computeStageUnlocks(ecr, rewards, 'learner');

  const publishedCareers = ecr.diagnosis.publishedToLearner
    ? ecr.diagnosis.reports.map((r) => ({
        title: r.title,
        matchScore: r.matchScore,
        tagline: r.tagline,
        subjects: r.requiredHighSchoolSubjects.map((s) => s.subject),
        pendingMicroTasks: r.assignedExplorationMicroTasks.filter(
          (t) => t.status !== 'completed'
        ).length,
      }))
    : [];

  const modules = ecr.curriculum.growthPlanModules;
  const nextMod = modules.find(
    (m) => unlocks.quarterUnlocks[m.quarter].unlocked && m.status !== 'completed'
  );
  const completedModulesCount = modules.filter((m) => m.status === 'completed').length;

  const unlockedBadgesCount = ecr.graduation.achievements.filter((a) => a.unlocked).length;
  const bursaries = ecr.graduation.careerToolkit.bursaryMatches;

  return {
    preferredName: ecr.learner.preferredName || 'Explorer',
    companionName: ecr.learner.companionName || "Dr Who's-Who",
    grade: ecr.learner.grade || 'High School',
    mentorName: ecr.learner.mentorName || 'your AI Career Doctor',
    activeSection,
    unlockedStages: unlocks.unlockedStages,
    nextActiveStage: unlocks.nextActiveStage,
    nextUnlockGoal: unlocks.nextUnlockGoal,
    level: levelInfo.level,
    isMaxLevel: levelInfo.isMaxLevel,
    levelTitle: levelInfo.title,
    xp,
    xpToNext: levelInfo.xpToNext,
    owlPhaseName: owlPhase.name,
    owlPhaseNum: owlPhase.num,
    hobbies: ecr.discovery.intake.hobbies.filter(Boolean),
    favoriteSubjects: ecr.discovery.intake.favoriteSubjects.filter(Boolean),
    challengingSubjects: ecr.discovery.intake.challengingSubjects.filter(Boolean),
    discoveryCompleted: ecr.discovery.firstContactCompleted,
    publishedCareers,
    nextLearningModule: nextMod
      ? {
          title: nextMod.title,
          type: nextMod.type.replace('_', ' '),
          dueLabel: nextMod.dueLabel,
          xpReward: getUnifiedModuleXp(nextMod.type),
        }
      : undefined,
    completedModulesCount,
    totalModulesCount: modules.length,
    nextCheckin: ecr.checkins.nextScheduledSession?.date
      ? {
          date: ecr.checkins.nextScheduledSession.date,
          time: ecr.checkins.nextScheduledSession.time,
          mode: ecr.checkins.nextScheduledSession.mode,
          agendaFocus: ecr.checkins.nextScheduledSession.agendaFocus,
        }
      : undefined,
    unlockedBadgesCount,
    totalBadgesCount: ecr.graduation.achievements.length,
    savedOpportunitiesCount: bursaries.filter((b) => b.saved).length,
    totalOpportunitiesCount: bursaries.length,
  };
}

export function getQuickPromptsForSection(section: NavSectionId): QuickPromptChip[] {
  switch (section) {
    case 'home':
      return [
        { label: 'What is Career Buddy?', prompt: 'What is Career Buddy and how does it work?' },
        { label: 'How do the 5 stages work?', prompt: 'Explain the 5 career quest stages.' },
        { label: 'How do I grow my owl?', prompt: 'How do I level up my Great Horned Owl?' },
      ];
    case 'discovery':
      return [
        { label: 'Help me brainstorm hobbies', prompt: 'I am not sure what hobbies to write in About Me.' },
        { label: 'Feeling a bit nervous', prompt: 'I feel nervous about picking a career.' },
        { label: 'What are voice notes for?', prompt: 'How can I use voice notes in About Me?' },
      ];
    case 'diagnosis':
      return [
        { label: 'Compare my career matches', prompt: 'Can you summarize my top career matches?' },
        { label: 'What subjects do I need?', prompt: 'Which school subjects matter most for my career paths?' },
        { label: 'How do quests work?', prompt: 'How do career exploration quests help me?' },
      ];
    case 'curriculum':
      return [
        { label: "What's my next lesson?", prompt: 'What should I work on next in my learning plan?' },
        { label: 'Give me a study tip', prompt: 'Give me a simple study tip for challenging subjects.' },
        { label: 'How do roadmap goals work?', prompt: 'How do I add my own roadmap goals?' },
      ];
    case 'checkins':
      return [
        { label: 'Prep for my check-in', prompt: 'How should I prepare for my next mentor check-in?' },
        { label: 'When is my next session?', prompt: 'When is my next mentor check-in scheduled?' },
        { label: 'What if I feel stressed?', prompt: 'What should I do if I feel stressed about school?' },
      ];
    case 'graduation':
      return [
        { label: 'How do I polish my CV?', prompt: 'How can I make my student CV stand out?' },
        { label: 'Tell me about bursaries', prompt: 'How do bursaries and opportunities work here?' },
        { label: 'Check my badges', prompt: 'How many achievement badges have I unlocked?' },
      ];
    case 'character':
      return [
        { label: 'How do I grow my owl?', prompt: 'How do I level up my Great Horned Owl?' },
        { label: 'Customize owl colors', prompt: 'How can I customize my flying owl and trail colors?' },
        { label: 'What should I do next?', prompt: 'What is the best next quest for me right now?' },
      ];
    case 'profile':
      return [
        { label: 'Customize my theme', prompt: 'How can I customize my colors and animations?' },
        { label: 'Open Character Hub', prompt: 'Where can I customize my flying owl and gear?' },
        { label: 'What should I do next?', prompt: 'What is the best next quest for me right now?' },
      ];
    default:
      return [
        { label: 'What should I do next?', prompt: 'What should I do next on my career quest?' },
        { label: 'How do I grow my owl?', prompt: 'How do I level up my Great Horned Owl?' },
        { label: 'Compare my career matches', prompt: 'Can you summarize my top career matches?' },
      ];
  }
}

export function createWelcomeMessage(ctx: SafeLearnerContext): ChatMessage {
  const isHome = ctx.activeSection === 'home';
  return {
    id: `welcome-${Date.now()}`,
    sender: 'assistant',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: isHome
      ? "Hoo-hoo! I'm Dr Who's-Who AI, your friendly Career Buddy guide. Ask me how the 5 career stages work, how your owl grows, or anything you're curious about!"
      : `Hoo-hoo, ${ctx.preferredName}! I'm Dr Who's-Who AI. You're currently Level ${ctx.level} (Phase ${ctx.owlPhaseNum}: ${ctx.owlPhaseName}). Ask me anything about your quests, subjects, careers, or what to try next!`,
  };
}

interface AssistantReply {
  text: string;
  action?: AssistantActionLink;
}

function safeActionIfUnlocked(
  ctx: SafeLearnerContext,
  action?: AssistantActionLink
): AssistantActionLink | undefined {
  if (!action || ctx.activeSection === 'home') return undefined;
  const stageIds: NavSectionId[] = [
    'discovery',
    'diagnosis',
    'curriculum',
    'checkins',
    'graduation',
  ];
  if (
    stageIds.includes(action.section) &&
    !ctx.unlockedStages.includes(action.section as ECRStageId)
  ) {
    return {
      label: 'Go to Active Quest',
      section: ctx.nextActiveStage,
    };
  }
  return action;
}

function generateLocalYouthSafeReply(
  rawQuestion: string,
  ctx: SafeLearnerContext
): AssistantReply {
  const q = rawQuestion.toLowerCase().trim();

  // 1. Emotional support & stress / nervousness (warm, reassuring, youth-safe)
  if (
    /nervous|anxious|anxiety|scared|stress|stressed|worried|worry|overwhelm|sad|confused|lost|pressure|afraid/.test(
      q
    )
  ) {
    const canCheckin = ctx.unlockedStages.includes('checkins');
    return {
      text: `Take a slow breath, ${ctx.preferredName} — it's completely normal to feel unsure about the future! You don't have to pick one forever-job today. Career Buddy is a safe playground to test ideas in your own words, one tiny step at a time.${
        canCheckin
          ? ' You can log a quick Mood Pulse in Mentor Check-In anytime.'
          : ' Share how you feel in About Me (Emotional Mapping) and I will open Mentor Check-In support right away.'
      }`,
      action: safeActionIfUnlocked(
        ctx,
        canCheckin && ctx.activeSection === 'discovery'
          ? { label: 'Open Mentor Check-In', section: 'checkins' }
          : { label: 'Open About Me', section: 'discovery' }
      ),
    };
  }

  // 2. Unlocking zones / RPG progression
  if (/lock|unlock|zone|next stage|how do i open/.test(q)) {
    return {
      text: `${ctx.nextUnlockGoal} You currently have ${ctx.unlockedStages.length} of 5 RPG zones unlocked!`,
      action: safeActionIfUnlocked(ctx, {
        label: 'Continue Active Quest',
        section: ctx.nextActiveStage,
      }),
    };
  }

  // 3. Owl growth, XP, leveling, avatar, gear & customization
  if (/owl|level|xp|grow|phase|hatch|gear|shop|cosmetic|trail|wing|stats|hearts|character|avatar/.test(q)) {
    const xpLine = ctx.isMaxLevel
      ? `You've reached Level 20 · MAX Vanguard (${ctx.xp} XP) — incredible journey!`
      : `You're at Level ${ctx.level} (${ctx.xp} XP) — just ${ctx.xpToNext} more XP to reach Level ${ctx.level + 1}!`;
    return {
      text: `${ctx.companionName} is currently in Phase ${ctx.owlPhaseNum}: ${ctx.owlPhaseName}. ${xpLine} Open your Character Hub to customize your flying Aero-Owl's colors & flight trail, equip Buddy Shop gear, and check your live stats, Focus Hearts, and badges!`,
      action:
        ctx.activeSection !== 'character'
          ? { label: 'Open Character Hub', section: 'character' }
          : undefined,
    };
  }

  // 3b. App themes, animations, profile photo
  if (/theme|color|spider|snow|profile|picture|photo|transparent|frost|glass/.test(q)) {
    return {
      text: `You can switch between all ${COLOR_THEMES.length} color themes, pick falling background animations, and update your profile photo in Profile & Settings anytime. For your flying owl's colors and gear, hop into your Character Hub!`,
      action:
        ctx.activeSection !== 'profile'
          ? { label: 'Go to Profile & Settings', section: 'profile' }
          : undefined,
    };
  }

  // 4. What to do next / next step / stuck
  if (/next|what should i do|start|todo|to do|recommend|suggest|quest/.test(q)) {
    if (ctx.activeSection === 'home') {
      return {
        text: 'Start by creating your Level 1 Hero in Character Creation Mode, then share your hobbies, subjects, and dreams in your own words in Zone 1 (About Me)!',
      };
    }
    if (!ctx.discoveryCompleted) {
      return {
        text: `Your best next step is Zone 1 (About Me), ${ctx.preferredName}! Share your hobbies, subjects, dreams, or voice notes in your own words so I can craft your Zone 2 Career Village and unlock Mentor Check-In.`,
        action: { label: 'Open About Me', section: 'discovery' },
      };
    }
    if (!ctx.unlockedStages.includes('curriculum')) {
      return {
        text: `Head into Zone 2 (Career Explorer), pick at least 1 Primary Path that sparks your curiosity, and try 1 short Mini-Quest to unlock Zone 3 (Skill Academy)!`,
        action: safeActionIfUnlocked(ctx, {
          label: 'Open Career Explorer',
          section: 'diagnosis',
        }),
      };
    }
    if (ctx.nextLearningModule) {
      return {
        text: `Your next Skill Academy quest is "${ctx.nextLearningModule.title}" (${ctx.nextLearningModule.type}, +${ctx.nextLearningModule.xpReward} XP, ${ctx.nextLearningModule.dueLabel}). Knock that out to grow ${ctx.companionName}!`,
        action: safeActionIfUnlocked(ctx, {
          label: 'Open My Learning Plan',
          section: 'curriculum',
        }),
      };
    }
    return {
      text: `${ctx.nextUnlockGoal}`,
      action: safeActionIfUnlocked(ctx, {
        label: 'Open Trophy Case',
        section: 'graduation',
      }),
    };
  }

  // 4. Hobbies / About Me / Voice notes / Brainstorming
  if (/hobby|hobbies|voice|record|dream|about me|discovery|brainstorm/.test(q)) {
    return {
      text: `In About Me, there are no right or wrong answers! Think about what makes time fly for you — gaming, drawing, fixing gadgets, sports, helping friends, cooking, or making videos. You can type freely or record up to 4 short voice notes if talking feels easier than writing.`,
      action:
        ctx.activeSection !== 'discovery'
          ? { label: 'Open About Me', section: 'discovery' }
          : undefined,
    };
  }

  // 5. Career matches & Career Explorer
  if (/career|match|job|explore|compare|path|village/.test(q)) {
    if (ctx.publishedCareers.length > 0) {
      const topList = ctx.publishedCareers
        .slice(0, 3)
        .map((c) => `${c.title} (${c.matchScore}% match)`)
        .join(', ');
      return {
        text: `Your current tailored career matches are: ${topList}. Click any pavilion in Career Explorer to inspect a day-in-the-life, salary outlook, required subjects, and short hands-on mini-quests!`,
        action: safeActionIfUnlocked(
          ctx,
          ctx.activeSection !== 'diagnosis'
            ? { label: 'Open Career Explorer', section: 'diagnosis' }
            : undefined
        ),
      };
    }
    return {
      text: `Once you share your own interests in Zone 1 (About Me), I will craft your personalized Career Village matches with hands-on mini-quests!`,
      action: { label: 'Open About Me', section: 'discovery' },
    };
  }

  // 6. Subjects / Study tips / Learning Plan / Roadmap
  if (/subject|study|math|science|lesson|module|learn|roadmap|plan|grade|homework/.test(q)) {
    const reqSubjects = Array.from(
      new Set(ctx.publishedCareers.flatMap((c) => c.subjects))
    ).slice(0, 4);
    const subjNote =
      reqSubjects.length > 0
        ? ` Key subjects linked to your career paths include ${reqSubjects.join(', ')}.`
        : '';
    const modNote = ctx.nextLearningModule
      ? ` Up next in your plan: "${ctx.nextLearningModule.title}" (${ctx.completedModulesCount}/${ctx.totalModulesCount} done).`
      : '';
    return {
      text: `Here's a quick study trick: study in focused 20-minute bursts, explain one concept out loud in your own words, then take a 5-minute stretch break.${subjNote}${modNote}`,
      action: safeActionIfUnlocked(
        ctx,
        ctx.activeSection !== 'curriculum'
          ? { label: 'Open My Learning Plan', section: 'curriculum' }
          : undefined
      ),
    };
  }

  // 7. Mentor Check-In / Schedule / Session prep
  if (/check-?in|mentor|session|appointment|book|schedule|doctor|prep/.test(q)) {
    const sched = ctx.nextCheckin
      ? `Your next session with ${ctx.mentorName} is set for ${ctx.nextCheckin.date} at ${ctx.nextCheckin.time} (${ctx.nextCheckin.mode}) — focus: "${ctx.nextCheckin.agendaFocus}".`
      : `You can log a Mood Pulse or book a session anytime in Mentor Check-In once Zone 1 is complete.`;
    return {
      text: `${sched} To prep in 2 minutes: share how you're feeling in your own words plus 1 win or question from this week.`,
      action: safeActionIfUnlocked(
        ctx,
        ctx.activeSection !== 'checkins'
          ? { label: 'Open Mentor Check-In', section: 'checkins' }
          : undefined
      ),
    };
  }

  // 8. CV / Bursaries / Badges / Trophy Case / Graduation
  if (/cv|resume|bursar|scholar|opportunit|badge|troph|graduat|portfolio/.test(q)) {
    if (!ctx.unlockedStages.includes('graduation')) {
      return {
        text: `Your Trophy Case & CV Toolkit (Zone 5) unlocks at Level 5 (or after 3 Skill Academy modules + 1 Check-In). ${ctx.nextUnlockGoal}`,
        action: safeActionIfUnlocked(ctx, {
          label: 'Continue Active Quest',
          section: ctx.nextActiveStage,
        }),
      };
    }
    return {
      text: `You've unlocked ${ctx.unlockedBadgesCount} of ${ctx.totalBadgesCount} milestone badges and saved ${ctx.savedOpportunitiesCount} of ${ctx.totalOpportunitiesCount} opportunities! In your Trophy Case, you can preview and print a clean student CV built from your quests and bookmark bursaries or programs that match your paths.`,
      action: safeActionIfUnlocked(
        ctx,
        ctx.activeSection !== 'graduation'
          ? { label: 'Open Trophy Case', section: 'graduation' }
          : undefined
      ),
    };
  }

  // 9. How Career Buddy / 5 stages work
  if (/how|stage|5 stage|work|career buddy|what is/.test(q)) {
    return {
      text: `Career Buddy guides you through 5 fun stages: 1) About Me (your interests & feelings), 2) Career Explorer (tailored career paths & mini-quests), 3) My Learning Plan (12-month lessons & goals), 4) Mentor Check-In (staying on track with ${ctx.mentorName}), and 5) Trophy Case (your badges, CV & bursaries).`,
      action:
        ctx.activeSection === 'home'
          ? undefined
          : { label: 'Open My World Map', section: 'overview' },
    };
  }

  // 10. Friendly general fallback
  return {
    text: `Great question, ${ctx.preferredName}! I can help you figure out your next quest, compare career matches, plan school subjects, prep for your check-in with ${ctx.mentorName}, polish your CV, or customize your owl & themes. Try tapping one of the quick prompts below or ask me about any stage!`,
  };
}

/**
 * Ask Dr Who's-Who AI.
 * Supports an optional backend LLM proxy via VITE_STUDENT_AI_ENDPOINT while working 100% offline out-of-the-box.
 */
export async function askDrHootAssistant(
  question: string,
  context: SafeLearnerContext,
  history: ChatMessage[]
): Promise<AssistantReply> {
  const endpoint = import.meta.env.VITE_STUDENT_AI_ENDPOINT as string | undefined;

  if (endpoint && endpoint.trim().length > 0) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context,
          recentHistory: history.slice(-6).map((m) => ({
            role: m.sender === 'student' ? 'user' : 'assistant',
            content: m.text,
          })),
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          text?: string;
          action?: AssistantActionLink;
        };
        if (typeof data.text === 'string' && data.text.trim().length > 0) {
          return {
            text: data.text.trim(),
            action: context.activeSection === 'home' ? undefined : data.action,
          };
        }
      }
    } catch {
      // Gracefully fall back to the built-in youth-safe engine if proxy is unreachable
    }
  }

  // Gentle natural typing delay so replies feel calm and conversational
  await new Promise((resolve) => window.setTimeout(resolve, 360));
  const reply = generateLocalYouthSafeReply(question, context);
  return context.activeSection === 'home' ? { text: reply.text } : reply;
}
