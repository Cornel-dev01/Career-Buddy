import { AgentCard } from './types';

export const A2A_AGENT_CARDS: Record<string, AgentCard> = {
  'ai-career-doctor': {
    id: 'ai-career-doctor',
    name: "Dr Who's-Who · AI Career Doctor",
    description:
      'Lead youth-safe RPG orchestrator and sole student-facing career guide. Gathers independent student answers and delegates specialist analysis via A2A.',
    version: '1.0.0',
    url: '/.well-known/agent.json#ai-career-doctor',
    capabilities: { streaming: false, pushNotifications: false },
    skills: [
      {
        id: 'orchestrate-discovery',
        name: 'Orchestrate Discovery Gather',
        description:
          'Synthesizes independent Zone 1 answers and unlocks Zone 2 Career Village & early Zone 4 support.',
        tags: ['discovery', 'orchestration', 'rpg'],
      },
      {
        id: 'coach-student',
        name: 'Coach Student',
        description:
          'Answers student questions in a calm, encouraging, unlock-aware voice with zero clinical leakage.',
        tags: ['coaching', 'assistant', 'youth-safe'],
      },
    ],
  },
  'intake-wellbeing-analyst': {
    id: 'intake-wellbeing-analyst',
    name: 'Intake & Wellbeing Analyst Agent',
    description:
      'Analyzes verbatim student reflections, hobbies, voice transcripts, and emotional gauges to extract authentic signals and doctor-only safety notes.',
    version: '1.0.0',
    url: '/.well-known/agent.json#intake-wellbeing-analyst',
    capabilities: { streaming: false, pushNotifications: false },
    skills: [
      {
        id: 'analyze-intake-wellbeing',
        name: 'Analyze Intake & Wellbeing',
        description:
          'Extracts core curiosity signals for the learner and isolated risk/pacing observations for human Career Doctors.',
        tags: ['intake', 'wellbeing', 'safety'],
      },
    ],
  },
  'career-diagnostician': {
    id: 'career-diagnostician',
    name: 'Career Diagnostician Agent',
    description:
      'Matches independent student signals to tailored Career Possibility Reports with fresh, uncompleted exploration mini-quests.',
    version: '1.0.0',
    url: '/.well-known/agent.json#career-diagnostician',
    capabilities: { streaming: false, pushNotifications: false },
    skills: [
      {
        id: 'synthesize-career-reports',
        name: 'Synthesize Career Reports',
        description:
          'Builds 3–4 personalized Career Possibility Reports grounded in the student’s own exact words.',
        tags: ['diagnosis', 'career-matching'],
      },
    ],
  },
  'curriculum-architect': {
    id: 'curriculum-architect',
    name: 'Curriculum Architect Agent',
    description:
      'Transforms picked career paths, school grade, and student reflections into a tailored 12-month Skill Academy learning plan.',
    version: '1.0.0',
    url: '/.well-known/agent.json#curriculum-architect',
    capabilities: { streaming: false, pushNotifications: false },
    skills: [
      {
        id: 'tailor-learning-plan',
        name: 'Tailor 12-Month Plan',
        description:
          'Aligns Q1–Q4 modules, subject recommendations, and milestones to the student’s chosen paths.',
        tags: ['curriculum', 'subjects', 'roadmap'],
      },
    ],
  },
  'mentor-opportunity-scout': {
    id: 'mentor-opportunity-scout',
    name: 'Check-In & Opportunity Scout Agent',
    description:
      'Responds to independent Mood Pulse checks, tracks roadmap evolution, and assembles Stage 5 CVs and bursary matches from real student evidence.',
    version: '1.0.0',
    url: '/.well-known/agent.json#mentor-opportunity-scout',
    capabilities: { streaming: false, pushNotifications: false },
    skills: [
      {
        id: 'guide-pulse-checkin',
        name: 'Guide Pulse Check-In',
        description:
          'Generates supportive check-in guidance and optional doctor-only pacing flags.',
        tags: ['checkins', 'pulse', 'wellbeing'],
      },
      {
        id: 'assemble-career-toolkit',
        name: 'Assemble CV & Opportunities',
        description:
          'Drafts a dynamic student CV and matches bursaries/programs strictly from completed quests and profile data.',
        tags: ['graduation', 'cv', 'bursaries'],
      },
    ],
  },
};
