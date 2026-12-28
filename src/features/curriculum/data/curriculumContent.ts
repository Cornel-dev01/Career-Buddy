import { QuizQuestion } from '../../../shared/types/ecr';

export interface QuestBriefingCard {
  title: string;
  summary: string;
  takeaway: string;
}

export interface QuestBlueprintOption {
  id: string;
  title: string;
  summary: string;
  badge: string;
  isBest: boolean;
  hootFeedback: string;
}

export interface QuestPracticeStep {
  id: string;
  kind: 'scenario' | 'myth_buster' | 'order_check';
  prompt: string;
  options: string[];
  correctIndex: number;
  hootHint: string;
  hootSuccess: string;
}

export interface QuestDiyMission {
  title: string;
  challengePrompt: string;
  checklist: string[];
  placeholder: string;
  supportsProjectLink?: boolean;
  minChars?: number;
}

export interface QuestMissionConfig {
  islandName: string;
  missionCodename: string;
  citizen: {
    name: string;
    role: string;
    avatarEmoji: string;
    greeting: string;
    problemStatement: string;
  };
  briefingCards: QuestBriefingCard[];
  blueprint: {
    prompt: string;
    options: QuestBlueprintOption[];
  };
  practice: QuestPracticeStep[];
  diy: QuestDiyMission;
}

export interface ModuleRichContent {
  studyGuide: string[];
  videoChapters?: string[];
  quizQuestions?: QuizQuestion[];
  reflectionPrompt?: string;
  questMission: QuestMissionConfig;
}

/**
 * Replaces `{careerPath}` tokens with the learner's selected primary career path(s)
 * so every citizen quest feels personally tailored.
 */
export function personalizeQuestText(
  text: string,
  selectedCareerNames: string[]
): string {
  const label =
    selectedCareerNames.length > 0
      ? selectedCareerNames.join(' & ')
      : 'your dream career path';
  return text.replace(/\{careerPath\}/g, label);
}

export const MODULE_RICH_CONTENT: Record<string, ModuleRichContent> = {
  'mod-m1': {
    studyGuide: [
      'Clinical engineering always begins with observing workflow friction—never jumping straight to CAD.',
      'Ask 3 questions before prototyping: Who feels physical discomfort? What step takes too long? What fails when hands are tired?',
      'Documenting patient constraints in plain language makes technical sketches dramatically stronger.',
    ],
    videoChapters: [
      '00:00 · Morning rounds with a hospital rehabilitation team',
      '04:20 · Translating patient discomfort into measurable engineering specs',
      '09:45 · Rapid cardboard & clay mockups before 3D printing',
    ],
    questMission: {
      islandName: 'Empathy Harbor',
      missionCodename: 'Operation First-Look',
      citizen: {
        name: 'Nurse Thabo',
        role: 'Rehab Clinic Coordinator',
        avatarEmoji: '🩺',
        greeting: 'Welcome to Empathy Harbor, Pilot! So glad your owl landed here.',
        problemStatement:
          'Our clinic got a shiny new water bottle grip, but patients with tired wrists keep dropping it. As an explorer eyeing {careerPath}, can you help us spot what the designers missed?',
      },
      briefingCards: [
        {
          title: 'Watch Before You Build',
          summary:
            'Great builders in {careerPath} never start by guessing. They watch real people try an everyday task and notice tiny moments of frustration.',
          takeaway: 'Observation turns guesses into real clues.',
        },
        {
          title: 'The 3 Empathy Questions',
          summary:
            'Ask: (1) Where does it feel awkward or tiring? (2) Which step takes too long? (3) What slips when someone is in a hurry?',
          takeaway: 'Plain-language notes make every blueprint stronger.',
        },
        {
          title: 'Start With Cardboard, Not Code',
          summary:
            'Testing a 5-minute clay or paper model saves hours later and helps people show you what feels comfortable in their hands.',
          takeaway: 'Fast mockups invite honest feedback.',
        },
      ],
      blueprint: {
        prompt:
          'Nurse Thabo wants to fix the slippery grip this week. Which blueprint plan should we choose first?',
        options: [
          {
            id: 'm1-bp-a',
            title: '3D-Print a Fancy Handle Tonight',
            summary: 'Skip talking to patients and print a cool futuristic grip right away.',
            badge: 'Fast Guess',
            isBest: false,
            hootFeedback:
              "Good energy! Dr Who's-Who tip: jumping straight to 3D printing can repeat the same comfort bug. Let’s gather real clues from users first!",
          },
          {
            id: 'm1-bp-b',
            title: 'Observe 3 Patients & Sketch Friction Points',
            summary: 'Watch how patients hold the bottle, note pain points, then mold a quick clay mockup.',
            badge: 'Empathy First',
            isBest: true,
            hootFeedback:
              'Spot on! Watching real hands in action before molding a quick mockup is classic human-centered problem solving.',
          },
          {
            id: 'm1-bp-c',
            title: 'Write a 10-Page Instruction Manual',
            summary: 'Keep the slippery handle and ask tired patients to read rules on how to hold it.',
            badge: 'Manual Heavy',
            isBest: false,
            hootFeedback:
              'Nice try! If a tool needs a long manual just to hold comfortably, the tool should change—not the person.',
          },
        ],
      },
      practice: [
        {
          id: 'm1-p1',
          kind: 'scenario',
          prompt:
            'You notice a patient switching the bottle to their left hand after 10 seconds. What is your best next move?',
          options: [
            'Tell them they are holding it wrong',
            'Gently ask what felt tiring or slippery in their right hand',
            'Ignore it and finish your sketch quickly',
          ],
          correctIndex: 1,
          hootHint:
            'Think like a friendly detective: asking calmly about what felt uncomfortable uncovers the real design clue!',
          hootSuccess:
            'Awesome instinct! Curious, judgment-free questions reveal insights you would never spot alone.',
        },
        {
          id: 'm1-p2',
          kind: 'order_check',
          prompt:
            'Which order shows the calmest, smartest prototyping workflow?',
          options: [
            'Observe real friction -> Write 3 plain constraints -> Build quick clay mockup',
            'Buy expensive parts -> Build final version -> Ask if anyone likes it',
            'Guess the problem -> Write a report -> Never test it',
          ],
          correctIndex: 0,
          hootHint:
            'Always start by seeing the real human need before shaping your first quick mockup.',
          hootSuccess:
            'Nailed it! Observe -> Define -> Quick Mockup is your superpower loop.',
        },
      ],
      diy: {
        title: 'Spot 1 Everyday Friction Point',
        challengePrompt:
          'Look around your desk, kitchen, or backpack right now. Name 1 everyday object (like a pen, lunchbox, or app button) that feels slightly annoying to use—and suggest 1 small human-friendly tweak.',
        checklist: [
          'I named a real everyday object or screen I noticed',
          'I explained who gets frustrated by it and 1 simple improvement',
        ],
        placeholder:
          'Example: My water bottle cap is hard to twist open when my hands are sweaty after sport. Adding soft ridges around the lid would make it effortless.',
        minChars: 12,
      },
    },
  },

  'mod-m2': {
    studyGuide: [
      'Keeping Core Mathematics in Grade 11–12 preserves access to Engineering, HealthTech, and Data programs.',
      'Many UX and Interdisciplinary Design degrees value a portfolio of real problem-solving alongside English and Design.',
    ],
    quizQuestions: [
      {
        id: 'q-m2-1',
        question:
          'Which Grade 11 subject combination keeps BOTH Biomedical Engineering and UX/HealthTech doors open?',
        options: [
          'Core Mathematics + Physical Sciences + Life Sciences + Visual Arts/Design',
          'Mathematical Literacy + History + Dramatic Arts',
          'Dropping all sciences in favor of a single elective',
        ],
        correctIndex: 0,
        explanation:
          'Core Math and Physical Sciences keep engineering degrees open, while Life Sciences and Design elevate human-centered HealthTech & UX portfolios.',
      },
      {
        id: 'q-m2-2',
        question: 'When is the best time to test whether you enjoy a career?',
        options: [
          'Only after graduating university',
          'In short 2-week Grade 10 micro-projects before locking in subjects',
          'Never—just pick the highest salary title',
        ],
        correctIndex: 1,
        explanation:
          'Low-stakes micro-experiments in Grade 10 reveal what gives you energy without lock-in anxiety.',
      },
    ],
    questMission: {
      islandName: 'Mythbreaker Ridge',
      missionCodename: 'Operation Open Doors',
      citizen: {
        name: 'Coach Maya',
        role: 'School Guidance Navigator',
        avatarEmoji: '🧭',
        greeting: 'Hey there! Rumors about school subjects are flying all over Mythbreaker Ridge.',
        problemStatement:
          'Students here feel stressed because someone told them they have to pick ONE lifetime job at age 15! Help us separate real {careerPath} subject rules from hallway myths.',
      },
      briefingCards: [
        {
          title: 'Subjects Are Keys, Not Cages',
          summary:
            'Keeping Core Maths and Sciences (when you enjoy STEM or {careerPath}) keeps dozens of future doors wide open without forcing one narrow job.',
          takeaway: 'Good subject choices buy you freedom later.',
        },
        {
          title: 'Portfolios Tell Your Story',
          summary:
            'Universities and bursaries love seeing curiosity: small real-world projects paired with steady grades beat memorizing career titles.',
          takeaway: 'Mini-projects let you test-drive careers safely.',
        },
      ],
      blueprint: {
        prompt:
          'A Grade 10 learner likes BOTH science and creative design. Which subject blueprint keeps the most doors open?',
        options: [
          {
            id: 'm2-bp-a',
            title: 'Keep Core Math + Sciences + a Creative Elective',
            summary: 'Balances technical entry rules with visual/human problem solving.',
            badge: 'Open-Doors Plan',
            isBest: true,
            hootFeedback:
              'Brilliant blueprint! This keeps STEM, HealthTech, and Design routes wide open together.',
          },
          {
            id: 'm2-bp-b',
            title: 'Drop All Sciences Immediately',
            summary: 'Avoid hard subjects now even if STEM careers still sound interesting.',
            badge: 'Early Lock-Out',
            isBest: false,
            hootFeedback:
              "Dr Who's-Who check: dropping sciences early can close doors you might still want in Grade 11. Look for the plan that keeps options open!",
          },
          {
            id: 'm2-bp-c',
            title: 'Copy Whatever Your Best Friend Picks',
            summary: 'Choose subjects purely so you sit in the same classroom.',
            badge: 'Friend Copy',
            isBest: false,
            hootFeedback:
              'Friends are awesome, yet your strengths are unique! Pick the blueprint that fits YOUR interests and keeps doors open.',
          },
        ],
      },
      practice: [
        {
          id: 'm2-p1',
          kind: 'myth_buster',
          prompt:
            'Myth or Fact: "You must know your exact lifetime job title in Grade 10 or you will fall behind."',
          options: [
            'Fact — nobody ever changes careers',
            'Myth — short Grade 10 micro-projects help you explore calmly while keeping flexible subjects',
            'Fact — only pick the highest salary title immediately',
          ],
          correctIndex: 1,
          hootHint:
            'Remember: career exploration is a series of small experiments, never a single high-pressure guess!',
          hootSuccess:
            'Myth busted! Calm micro-projects beat panic every single time.',
        },
        {
          id: 'm2-p2',
          kind: 'scenario',
          prompt:
            'Which subject combination keeps BOTH Biomedical/STEM Engineering and UX/HealthTech doors open?',
          options: [
            'Core Mathematics + Physical Sciences + Life Sciences + Visual Arts/Design',
            'Dropping Mathematics and all sciences completely',
            'Choosing only one elective and skipping portfolios',
          ],
          correctIndex: 0,
          hootHint:
            'Core Maths + Sciences protect engineering eligibility, while Design/Life Sciences boost human-centered tech.',
          hootSuccess:
            'You unlocked the Open-Doors key! Coach Maya is thrilled.',
        },
      ],
      diy: {
        title: 'Your Subject Superpower Check',
        challengePrompt:
          'Write 1 school subject you want to keep strong for {careerPath}, and 1 hallway myth about careers that you no longer worry about.',
        checklist: [
          'I named 1 subject that keeps doors open for me',
          'I named 1 stress-causing myth I am letting go of',
        ],
        placeholder:
          'Example: I want to keep Core Maths steady for my future options, and I am letting go of the myth that I have to choose one job forever this year.',
        minChars: 12,
      },
    },
  },

  'mod-m3': {
    studyGuide: [
      'Notice moments where analytical science and visual empathy reinforce each other.',
      'Reflect honestly: which part felt energizing, and which part felt draining?',
    ],
    reflectionPrompt:
      'Describe one moment this term when understanding human feelings made a science or design problem click for you.',
    questMission: {
      islandName: 'Harmony Hollow',
      missionCodename: 'Operation Energy Map',
      citizen: {
        name: 'Sora the Archivist',
        role: 'Keeper of Skill Journals',
        avatarEmoji: '🦉',
        greeting: 'Peaceful winds at Harmony Hollow! Your owl looks right at home.',
        problemStatement:
          'Many explorers think "logic" and "creativity" live on opposite planets. Can you help us map where your science brain and empathy heart work together for {careerPath}?',
      },
      briefingCards: [
        {
          title: 'Track Your Energy, Not Just Marks',
          summary:
            'Sometimes you can be good at a task that drains you—and love a task that makes time fly. Both clues matter!',
          takeaway: 'Energy clues point toward careers you will enjoy long-term.',
        },
        {
          title: 'Overlap Is a Superpower',
          summary:
            'Fields like {careerPath} thrive on people who combine analytical curiosity with genuine care for humans.',
          takeaway: 'You never have to shrink yourself into one box.',
        },
      ],
      blueprint: {
        prompt:
          'How should we review our Q1 adventures so we actually learn from them?',
        options: [
          {
            id: 'm3-bp-a',
            title: 'Only Look at Test Percentages',
            summary: 'Ignore what felt exciting or stressful and only list numbers.',
            badge: 'Marks Only',
            isBest: false,
            hootFeedback:
              'Marks are one piece of the puzzle, but they don’t tell you what sparks your curiosity. Try pairing facts with how you felt!',
          },
          {
            id: 'm3-bp-b',
            title: 'Compare Energy Boosters vs. Energy Drainers',
            summary: 'Notice which tasks made you curious and where logic + creativity clicked.',
            badge: 'Balanced Reflection',
            isBest: true,
            hootFeedback:
              'Wisdom unlocked! Tracking energy boosters alongside strengths builds real self-clarity.',
          },
          {
            id: 'm3-bp-c',
            title: 'Skip Reflection & Rush Ahead',
            summary: 'Never pause to check in with yourself.',
            badge: 'No Pause',
            isBest: false,
            hootFeedback:
              'Even owls perch to scan the valley! A 2-minute reflection saves months of second-guessing.',
          },
        ],
      },
      practice: [
        {
          id: 'm3-p1',
          kind: 'scenario',
          prompt:
            'You enjoyed sketching a friendly app screen AND measuring pulse data cleanly. What does that mean?',
          options: [
            'You are confused and must drop one interest forever',
            'You have a rare hybrid strength connecting empathy and technical thinking',
            'You cannot enter any STEM career',
          ],
          correctIndex: 1,
          hootHint:
            'Hybrid skills (mixing empathy + tech) are among the most valued superpowers in modern teams!',
          hootSuccess:
            'Yes! Blending two worlds makes your future toolkit uniquely yours.',
        },
        {
          id: 'm3-p2',
          kind: 'myth_buster',
          prompt:
            'If a topic feels tricky at first, what is the healthiest way to log it in your journal?',
          options: [
            '"I am bad at this forever"',
            '"This felt challenging today, and breaking it into smaller steps helped"',
            'Hide the feeling and pretend everything was easy',
          ],
          correctIndex: 1,
          hootHint:
            'Growth mindset language turns hard days into useful strategy notes.',
          hootSuccess:
            'Kind, honest reflection builds unstoppable confidence!',
        },
      ],
      diy: {
        title: 'Log Your Science + Empathy Overlap',
        challengePrompt:
          'Describe one moment recently when caring about how a person feels made a school subject, project, or {careerPath} idea click for you.',
        checklist: [
          'I shared a real moment that gave me energy',
          'I noted how logic and empathy worked together',
        ],
        placeholder:
          'Example: When helping my younger cousin organize study flashcards, turning science definitions into color-coded comics made both of us understand it faster.',
        minChars: 12,
      },
    },
  },

  'mod-m4': {
    studyGuide: [
      'Avoid leading questions like "Don’t you think this button is easy?" Instead ask "Walk me through what you’d tap next."',
      'Silence for 3 seconds after a user pauses often reveals their real mental model.',
    ],
    videoChapters: [
      '00:00 · Why teens abandon stressful health & study apps',
      '05:10 · Live 5-Why interview with a first-time user',
      '12:30 · Synthesizing sticky notes into 3 calm UI fixes',
    ],
    questMission: {
      islandName: 'Listening Bluff',
      missionCodename: 'Operation Five Whys',
      citizen: {
        name: 'Tessa the App Maker',
        role: 'Youth Wellness App Builder',
        avatarEmoji: '🎧',
        greeting: 'Welcome to Breeze Canyon! The view from Listening Bluff is amazing.',
        problemStatement:
          'Students keep closing our study-break app after two minutes, yet everyone politely says "It looks nice!" when I ask them. Can you teach me neutral interviewing for {careerPath}?',
      },
      briefingCards: [
        {
          title: 'Ditch Leading Questions',
          summary:
            'Asking "Don’t you love this menu?" makes people say yes just to be polite. Ask open questions like "Walk me through what you’d tap next."',
          takeaway: 'Neutral questions unlock honest truth.',
        },
        {
          title: 'The 3-Second Golden Pause',
          summary:
            'When someone pauses while testing your idea, count silently to 3 before speaking. Their next sentence is usually pure gold!',
          takeaway: 'Calm listening beats rushing in to explain.',
        },
      ],
      blueprint: {
        prompt:
          'Tessa is about to interview 4 classmates about her wellness app. Which interview blueprint will uncover real issues?',
        options: [
          {
            id: 'm4-bp-a',
            title: 'Give a Simple Task & Watch Silently First',
            summary: 'Ask testers to "find a 5-minute break" and share what they expect each button to do.',
            badge: 'Observational Gold',
            isBest: true,
            hootFeedback:
              'Pro UX move! Watching real navigation without hinting reveals friction in seconds.',
          },
          {
            id: 'm4-bp-b',
            title: 'Explain Every Button Before They Touch It',
            summary: 'Walk them through every screen first so they never get confused.',
            badge: 'Over-Guided',
            isBest: false,
            hootFeedback:
              'Good heart, yet explaining everything hides where new users would actually get stuck. Let them explore first!',
          },
          {
            id: 'm4-bp-c',
            title: 'Ask "Rate My App 10 Out of 10, Right?"',
            summary: 'Collect quick compliments from friends at lunch.',
            badge: 'Polite Bias',
            isBest: false,
            hootFeedback:
              'Compliments feel nice, but they won’t tell Tessa why learners close the app! Pick the neutral observation plan.',
          },
        ],
      },
      practice: [
        {
          id: 'm4-p1',
          kind: 'scenario',
          prompt: 'Which interview question is genuinely neutral (non-leading)?',
          options: [
            '"Isn’t this green streak icon super motivating?"',
            '"What do you think happens if you tap that icon?"',
            '"You don’t find this screen confusing, do you?"',
          ],
          correctIndex: 1,
          hootHint:
            'Look for the question that doesn’t push the person toward "yes" or "no".',
          hootSuccess:
            'Spot on! Open-ended questions let the user share their real mental model.',
        },
        {
          id: 'm4-p2',
          kind: 'scenario',
          prompt:
            'During a test, a student frowns and pauses for two seconds. What should you do?',
          options: [
            'Immediately grab the phone and tap the right button for them',
            'Wait 3 calm seconds, then ask "What are you looking for right now?"',
            'End the interview right away',
          ],
          correctIndex: 1,
          hootHint:
            'The 3-second pause gives testers safe space to voice what they expected to find.',
          hootSuccess:
            'Master listener! Tessa just found 3 calm UI fixes thanks to you.',
        },
      ],
      diy: {
        title: 'Write 2 Neutral Interview Questions',
        challengePrompt:
          'Imagine testing a school homework planner or {careerPath} tool with a classmate. Write 2 friendly, non-leading questions you would ask them.',
        checklist: [
          'Neither question pushes them to say "yes" politely',
          'Both invite them to show or explain their own thinking',
        ],
        placeholder:
          '1. Walk me through how you check what homework is due tonight.\n2. What part of this screen felt surprising or unclear?',
        minChars: 12,
      },
    },
  },

  'mod-m5': {
    studyGuide: [
      'Start with a real beneficiary (family member, coach, or classmate) who writes or holds utensils daily.',
      'Capture 2 iterations: v1 clay/foam mold -> comfort feedback -> v2 thumb-rest adjustment.',
    ],
    reflectionPrompt:
      'Summarize your ergonomic grip prototype and paste a link (Drive/Figma/Tinkercad) or describe the iteration you are proudest of.',
    questMission: {
      islandName: 'Tinker Forge',
      missionCodename: 'Operation Grip v2',
      citizen: {
        name: 'Uncle Sipho',
        role: 'Community Woodcarver & Runner',
        avatarEmoji: '🛠️',
        greeting: 'Hoots and hammers! Welcome to Tinker Forge!',
        problemStatement:
          'My wrist gets sore holding skinny pens and tools for long stretches. Can you help prototype an ergonomic v1 -> v2 grip tailored to real comfort in {careerPath}?',
      },
      briefingCards: [
        {
          title: 'Build FOR One Real Person',
          summary:
            'Designing for one real beneficiary—like a family member, coach, or classmate—makes your measurements specific and meaningful.',
          takeaway: 'Real people beat imaginary averages.',
        },
        {
          title: 'Version 1 Is Supposed to Be Rough',
          summary:
            'Use clay, foam, tape, or Tinkercad to make a fast v1, test it for 2 minutes, then sculpt v2 with one clear comfort upgrade.',
          takeaway: 'v1 -> Feedback -> v2 is real engineering!',
        },
      ],
      blueprint: {
        prompt: 'What is the smartest prototyping sequence at Tinker Forge?',
        options: [
          {
            id: 'm5-bp-a',
            title: 'Sketch -> Quick Foam/Clay v1 -> Comfort Test -> Thumb-Rest v2',
            summary: 'Test grip width early and refine shape based on real hand feedback.',
            badge: 'Iterative Craft',
            isBest: true,
            hootFeedback:
              'Classic maker brilliance! Fast v1 feedback makes v2 dramatically more comfortable.',
          },
          {
            id: 'm5-bp-b',
            title: 'Spend 3 Weeks Polishing v1 Before Anyone Holds It',
            summary: 'Keep the design secret until it looks museum-ready.',
            badge: 'Late Feedback',
            isBest: false,
            hootFeedback:
              'If nobody holds v1 early, you might polish the wrong shape! Test early and iterate calmly.',
          },
          {
            id: 'm5-bp-c',
            title: 'Copy a Random Grip Photo Online Without Measuring',
            summary: 'Skip hand measurements and guess the size.',
            badge: 'Unmeasured',
            isBest: false,
            hootFeedback:
              'Every hand is different! Measuring and testing with your real beneficiary makes the project shine.',
          },
        ],
      },
      practice: [
        {
          id: 'm5-p1',
          kind: 'scenario',
          prompt:
            'Uncle Sipho tries your v1 foam grip and says "The width feels great, but my thumb slides forward." What should v2 change?',
          options: [
            'Throw away the whole width design and start over',
            'Keep the comfy width and add a gentle contoured thumb-rest ridge',
            'Paint it a brighter color without changing the shape',
          ],
          correctIndex: 1,
          hootHint:
            'Keep what worked (the width!) and solve the exact spot that slipped.',
          hootSuccess:
            'Smart iteration! Targeted tweaks are how real assistive devices evolve.',
        },
        {
          id: 'm5-p2',
          kind: 'order_check',
          prompt: 'Which documentation proves your project best in a future portfolio?',
          options: [
            'Only a photo of the final object with zero explanation',
            'Before/after notes showing v1, the human feedback you heard, and what changed in v2',
            'Deleting all rough sketches so nobody sees you iterated',
          ],
          correctIndex: 1,
          hootHint:
            'Bursary and university reviewers LOVE seeing how you improved from v1 to v2!',
          hootSuccess:
            'Portfolio gold! Showing your iteration story proves true engineering thinking.',
        },
      ],
      diy: {
        title: 'Log Your Ergonomic Grip Concept (or Prototype Link)',
        challengePrompt:
          'Describe your v1 -> v2 ergonomic grip idea (for a pen, brush, controller, or utensil), who it helps, and what comfort tweak you would test in v2. Optionally attach a Tinkercad/Figma/Drive link!',
        checklist: [
          'I named who the ergonomic grip helps',
          'I described a v1 shape and 1 comfort upgrade for v2',
        ],
        placeholder:
          'Example: Built a soft foam wrap around a pen for my grandma’s art sketching. In v2 I added a flat thumb groove so her fingers stay relaxed.',
        supportsProjectLink: true,
        minChars: 12,
      },
    },
  },

  'mod-m6': {
    studyGuide: [
      'Compare energy scores across hardware tinkering vs. user interviewing.',
      'Remember: liking two complementary tracks is a superpower in HealthTech.',
    ],
    reflectionPrompt:
      'After testing both tracks in Q1–Q2, how has your confidence about Grade 11 subject choices shifted?',
    questMission: {
      islandName: 'Compass Clearing',
      missionCodename: 'Operation Mid-Year Compass',
      citizen: {
        name: 'Ranger Kofi',
        role: 'Trail Cartographer',
        avatarEmoji: '🗺️',
        greeting: 'Halfway across the Sky Archipelago! Take a breath at Compass Clearing.',
        problemStatement:
          'Explorers halfway through the year often wonder: "Am I on the right trail for {careerPath}?" Help us run a calm mid-year check so we head into Q3 with confidence.',
      },
      briefingCards: [
        {
          title: 'Two Hypotheses Are Better Than One',
          summary:
            'Comparing hands-on building against human research gives you real evidence instead of guesswork.',
          takeaway: 'Every mini-experiment sharpens your compass.',
        },
        {
          title: 'Confidence Grows From Trying',
          summary:
            'Clarity doesn’t arrive before you start—it grows each time you test a small skill and reflect on it.',
          takeaway: 'Progress beats perfection every time.',
        },
      ],
      blueprint: {
        prompt: 'What is the calmest way to compare your top 2 career interests mid-year?',
        options: [
          {
            id: 'm6-bp-a',
            title: 'Score Both on Curiosity, Energy & Real-World Fit',
            summary: 'Look at what energized you most in Q1–Q2 and keep complementary strengths together.',
            badge: 'Evidence Compass',
            isBest: true,
            hootFeedback:
              'Spot on! Evidence from your own experiences is way more accurate than guessing.',
          },
          {
            id: 'm6-bp-b',
            title: 'Flip a Coin and Delete the Other Option',
            summary: 'Force a random choice just to feel done.',
            badge: 'Coin Toss',
            isBest: false,
            hootFeedback:
              'No coin tosses needed! You have real clues from your quests—use them to steer calmly.',
          },
          {
            id: 'm6-bp-c',
            title: 'Worry Until Midnight',
            summary: 'Overthink every possible future without writing anything down.',
            badge: 'Stress Loop',
            isBest: false,
            hootFeedback:
              "Dr Who's-Who hug: writing 2 honest lines beats hours of spinning worries. Try the Evidence Compass!",
          },
        ],
      },
      practice: [
        {
          id: 'm6-p1',
          kind: 'scenario',
          prompt:
            'You loved talking to users AND enjoyed tinkering with simple hardware. What should you do next in Q3?',
          options: [
            'Combine them in interdisciplinary Skill Building projects',
            'Quit both because you liked more than one thing',
            'Stop exploring until Grade 12',
          ],
          correctIndex: 0,
          hootHint:
            'Many exciting fields sit right at the intersection of two interests!',
          hootSuccess:
            'Exactly! Combining your strengths unlocks unique Skill Building quests in Q3.',
        },
        {
          id: 'm6-p2',
          kind: 'myth_buster',
          prompt:
            'True or False: Changing your mind slightly after a micro-project means you wasted your time.',
          options: [
            'True — every test must be permanent',
            'False — learning what you do OR do not enjoy is valuable data!',
          ],
          correctIndex: 1,
          hootHint:
            'Even discovering "I prefer design over wiring" saves you years later—that’s a huge win!',
          hootSuccess:
            'Compass calibrated! You are ready to soar into Starlight Spires (Q3).',
        },
      ],
      diy: {
        title: 'Your Mid-Year Confidence Snapshot',
        challengePrompt:
          'After exploring Q1 & Q2, share 1 thing that feels clearer about {careerPath} or your school subjects right now.',
        checklist: [
          'I compared what gave me the most energy so far',
          'I named 1 thing I feel more confident about heading into Q3',
        ],
        placeholder:
          'Example: Testing both prototyping and interviewing showed me I love designing helpful tools for real people, and I feel much calmer about keeping Maths + Design.',
        minChars: 12,
      },
    },
  },

  'mod-m7': {
    studyGuide: [
      'Optical pulse sensors shine green/IR light into capillaries and read tiny reflection changes as blood pulses.',
      'Motion noise is the #1 enemy of wearable readings—simple moving-average smoothing stabilizes noisy Arduino graphs.',
      'Good sensor UX shows users a calm "hold steady for 5s" prompt instead of flashing scary raw spikes.',
    ],
    videoChapters: [
      '00:00 · How PPG optical pulse sensors work in wearables',
      '07:15 · Filtering motion noise with a 5-point moving average',
      '14:40 · Designing calm, trustworthy feedback screens for patients',
    ],
    questMission: {
      islandName: 'Signal Spire',
      missionCodename: 'Operation Steady Pulse',
      citizen: {
        name: 'Dr. Lin',
        role: 'Wearable Sensor Engineer',
        avatarEmoji: '📡',
        greeting: 'Welcome to Starlight Spires! Our pulse beacon is jittering like crazy.',
        problemStatement:
          'When teen runners wiggle their fingers on our optical pulse sensor, the graph spikes wildly and scares them! Help us smooth the signal cleanly for {careerPath}.',
      },
      briefingCards: [
        {
          title: 'How Optical Pulse Sensors See Heartbeats',
          summary:
            'A tiny green LED shines into your skin. Each heartbeat changes how much light bounces back—that’s called PPG!',
          takeaway: 'Light reflections turn blood flow into data.',
        },
        {
          title: 'Smoothing Noisy Spikes',
          summary:
            'Wiggling causes sudden fake jumps. Averaging the last 5 readings (a moving average) smooths out jitters cleanly.',
          takeaway: 'Simple math tames noisy sensors.',
        },
        {
          title: 'Calm Screens Build Trust',
          summary:
            'Instead of flashing alarming red spikes while a sensor settles, show a friendly "Hold steady for 5 seconds..." guide.',
          takeaway: 'Great tech cares about human calm.',
        },
      ],
      blueprint: {
        prompt:
          'How should we upgrade Dr. Lin’s wearable pulse reader so runners get trustworthy, calm readings?',
        options: [
          {
            id: 'm7-bp-a',
            title: 'Show Raw Spiky Numbers With Flashing Red Alerts',
            summary: 'Display every motion glitch immediately on screen.',
            badge: 'Raw Noise',
            isBest: false,
            hootFeedback:
              'Whoa, scary spikes! Motion glitches aren’t real heart emergencies—let’s smooth the data and guide the user calmly.',
          },
          {
            id: 'm7-bp-b',
            title: '5-Point Moving Average + "Hold Steady 5s" Prompt',
            summary: 'Filter out hand-wiggle noise AND reassure the user while locking in the beat.',
            badge: 'Clean Signal + Calm UX',
            isBest: true,
            hootFeedback:
              'Signal locked! Combining smart signal smoothing with gentle UX is pure engineering magic.',
          },
          {
            id: 'm7-bp-c',
            title: 'Make Up a Constant Number (72 BPM) Always',
            summary: 'Fake the reading so the graph never moves.',
            badge: 'Fake Data',
            isBest: false,
            hootFeedback:
              'Haha, nice try! Honest sensors measure real data cleanly—they never fake health readings.',
          },
        ],
      },
      practice: [
        {
          id: 'm7-p1',
          kind: 'scenario',
          prompt:
            'Your sensor reads [72, 74, 145 (hand bump!), 73, 75]. What is the biggest cause of that sudden 145 spike?',
          options: [
            'Motion noise from moving the finger on the LED',
            'The battery changed color',
            'The runner teleported',
          ],
          correctIndex: 0,
          hootHint:
            'Optical sensors are super sensitive to tiny finger shifts—what happens when a hand bumps the LED?',
          hootSuccess:
            'Spot on! Motion artifacts are the #1 challenge in wearable sensors.',
        },
        {
          id: 'm7-p2',
          kind: 'scenario',
          prompt:
            'Which UI message feels best while the sensor warms up for 5 seconds?',
          options: [
            '"CRITICAL ERROR: SIGNAL LOST!!"',
            '"Resting your finger gently... reading steady in 5s"',
            'A blank frozen screen with no hint',
          ],
          correctIndex: 1,
          hootHint:
            'Choose the prompt that keeps the runner relaxed and tells them exactly what to do.',
          hootSuccess:
            'Signal Spire’s beacon is glowing steady! Awesome work.',
        },
      ],
      diy: {
        title: 'Design a Calm Sensor Check-In',
        challengePrompt:
          'In 1–2 sentences, explain in your own plain words how moving-average smoothing OR a calm screen message makes wearable tech better for everyday people.',
        checklist: [
          'I explained noise smoothing or calm sensor UX in plain language',
          'I connected it to helping real users feel safe and informed',
        ],
        placeholder:
          'Example: Averaging 5 readings cancels out quick hand wiggles, and showing a calm "hold steady" progress bar stops athletes from worrying about glitchy spikes.',
        minChars: 12,
      },
    },
  },

  'mod-m8': {
    studyGuide: [
      'Good usability tests watch behavior first and ask open questions second.',
      'Small sample sizes (5 users) uncover ~80% of major navigation friction when tasks are realistic.',
    ],
    quizQuestions: [
      {
        id: 'q-m8-1',
        question:
          'A teammate asks a student tester: "You like the green recovery button, right?" What is the risk?',
        options: [
          'It is a leading question that biases the tester toward agreeing politely',
          'It tests color blindness accurately',
          'It speeds up quantitative statistics',
        ],
        correctIndex: 0,
        explanation:
          'Leading questions pressure testers to be polite. Ask neutrally: "What do you expect happens if you tap that?"',
      },
      {
        id: 'q-m8-2',
        question:
          'If 4 out of 5 students hesitate on the same timetable screen, what should you conclude?',
        options: [
          'Students didn’t read the instructions carefully enough',
          'There is a clear information-hierarchy friction point to redesign',
          'You need 500 more tests before changing the label',
        ],
        correctIndex: 1,
        explanation:
          'Consistent hesitation across 4/5 users is strong qualitative evidence that the interface—not the user—needs clarity.',
      },
    ],
    questMission: {
      islandName: 'Clarity Bridge',
      missionCodename: 'Operation Bias Buster',
      citizen: {
        name: 'Devon the Researcher',
        role: 'Usability Lab Lead',
        avatarEmoji: '🔍',
        greeting: 'Watch your step on Clarity Bridge—foggy bias traps are everywhere!',
        problemStatement:
          'Our student testing team accidentally asked biased questions and blamed testers when a screen was confusing. Help us fix our testing playbook for {careerPath}!',
      },
      briefingCards: [
        {
          title: '5 Real Testers Reveal ~80% of Big Snags',
          summary:
            'You don’t need 500 surveys to spot confusing buttons. Watching 5 realistic testers quickly highlights the biggest roadblocks.',
          takeaway: 'Small, focused tests create huge clarity.',
        },
        {
          title: 'Never Blame the Tester',
          summary:
            'If 4 out of 5 learners hesitate on the same screen, the layout—not the learner—needs a cleaner hierarchy.',
          takeaway: 'Hesitation is a signpost pointing to a better design.',
        },
      ],
      blueprint: {
        prompt:
          '4 out of 5 student testers got stuck on your timetable screen. Which blueprint action should the team take?',
        options: [
          {
            id: 'm8-bp-a',
            title: 'Redesign the Screen Hierarchy & Retest With 5 Learners',
            summary: 'Simplify labels, highlight the main button, and verify the fix.',
            badge: 'Evidence Fix',
            isBest: true,
            hootFeedback:
              'Yes! Turning tester hesitation into a cleaner screen is the heart of UX excellence.',
          },
          {
            id: 'm8-bp-b',
            title: 'Add a Giant Warning Popup Telling Users to Read Harder',
            summary: 'Keep the confusing screen and blame students for rushing.',
            badge: 'User Blame',
            isBest: false,
            hootFeedback:
              'Good catch to avoid this! Clear interfaces work effortlessly without scolding popups.',
          },
          {
            id: 'm8-bp-c',
            title: 'Wait Until 500 People Get Stuck First',
            summary: 'Delay any improvement even though 4/5 already hesitated.',
            badge: 'Too Slow',
            isBest: false,
            hootFeedback:
              'When 4 out of 5 hit the same snag, you already have strong evidence to improve clarity right now!',
          },
        ],
      },
      practice: [
        {
          id: 'm8-p1',
          kind: 'scenario',
          prompt:
            'A teammate asks: "You like the green recovery button, right?" What is the risk?',
          options: [
            'It is a leading question that pressures the tester to agree politely',
            'It accurately measures accessibility contrast',
            'It replaces the need for prototypes',
          ],
          correctIndex: 0,
          hootHint:
            'Notice how "...right?" nudges the tester toward saying yes even if they felt unsure.',
          hootSuccess:
            'Bias spotted! Ask "What do you expect that button to do?" instead.',
        },
        {
          id: 'm8-p2',
          kind: 'myth_buster',
          prompt:
            'If 4 out of 5 students pause on the same screen, what is the smartest conclusion?',
          options: [
            'The testers didn’t try hard enough',
            'The screen layout has a clear friction point we should simplify',
            'Usability testing doesn’t work',
          ],
          correctIndex: 1,
          hootHint:
            'Consistent hesitation across multiple testers is a gift—it shows exactly what to make clearer!',
          hootSuccess:
            'Clarity Bridge is crystal clear! Devon salutes your Owl.',
        },
      ],
      diy: {
        title: 'Fix One Biased Test Question',
        challengePrompt:
          'Rewrite this biased question into a calm, neutral usability prompt: "Don’t you think our study dashboard is super easy to use?" Also name 1 clue you would watch for during the test.',
        checklist: [
          'I rewrote the question so it is neutral and open-ended',
          'I named 1 behavior clue (like pausing or mis-clicking) to observe',
        ],
        placeholder:
          'Neutral prompt: "Try finding today’s practice task and tell me what you notice along the way." Clue to watch: whether they hesitate before finding the main button.',
        minChars: 12,
      },
    },
  },

  'mod-m9': {
    studyGuide: [
      'Design 4 calm mobile screens: Morning Check-in, Recovery Pulse, Gentle Stretch Prompt, Weekly Trend.',
      'Use generous whitespace, clear status badges, and zero guilt-inducing red streaks.',
    ],
    reflectionPrompt:
      'Paste your Figma / Google Drive wireframe link (or describe your 4 calm screens) and list 1 insight from a peer test.',
    questMission: {
      islandName: 'Calm Studio',
      missionCodename: 'Operation Calm-UI',
      citizen: {
        name: 'Zara the Track Captain',
        role: 'High School Athletics Leader',
        avatarEmoji: '🎨',
        greeting: 'Welcome to Calm Studio! Let’s build something gentle and genuinely helpful.',
        problemStatement:
          'Most fitness apps scream with angry red countdowns when teen athletes take a rest day. Can you sketch a 4-screen Calm-UI Recovery Companion inspired by {careerPath}?',
      },
      briefingCards: [
        {
          title: 'One Obvious Action Per Screen',
          summary:
            'Great youth-friendly apps avoid crowded dashboards. Give each screen generous breathing room and 1 clear main button.',
          takeaway: 'Less clutter = calmer minds.',
        },
        {
          title: 'Zero Guilt Streaks or Anxiety Timers',
          summary:
            'Celebrate rest and steady progress with soft encouraging badges—never punishing red warnings.',
          takeaway: 'Kind gamification builds lasting habits.',
        },
      ],
      blueprint: {
        prompt:
          'Which 4-screen blueprint best supports teen athletes without causing stress?',
        options: [
          {
            id: 'm9-bp-a',
            title: 'Morning Check-In -> Recovery Pulse -> Gentle Stretch -> Weekly Trend',
            summary: '4 clean screens with generous spacing and encouraging milestone pills.',
            badge: 'Calm Flow',
            isBest: true,
            hootFeedback:
              'Design mastery! Each screen has one clear purpose and supports healthy recovery.',
          },
          {
            id: 'm9-bp-b',
            title: '1 Packed Screen With 25 Charts & a Flashing Countdown Clock',
            summary: 'Cram every metric onto the home screen at once.',
            badge: 'Overwhelm Alert',
            isBest: false,
            hootFeedback:
              'Too noisy! Progressive disclosure keeps learners calm and focused on one step at a time.',
          },
          {
            id: 'm9-bp-c',
            title: 'Delete All Progress If You Miss One Day',
            summary: 'Reset the athlete’s level to zero after a rest day.',
            badge: 'Punishing FOMO',
            isBest: false,
            hootFeedback:
              'Rest days are part of growing stronger! Youth-safe design celebrates momentum without harsh lockouts.',
          },
        ],
      },
      practice: [
        {
          id: 'm9-p1',
          kind: 'scenario',
          prompt:
            'A friend testing your Recovery Companion says: "There are too many buttons on Screen 1—I don’t know what to tap first." What fixes this best?',
          options: [
            'Make one obvious primary button and tuck secondary details behind a clean tab',
            'Shrink the text so you can fit even more buttons',
            'Add popups explaining all 12 buttons',
          ],
          correctIndex: 0,
          hootHint:
            'Less is more: one clear hero action makes any screen feel effortless!',
          hootSuccess:
            'Crisp UI craft! Your Calm Studio wireframes feel effortless to navigate.',
        },
        {
          id: 'm9-p2',
          kind: 'myth_buster',
          prompt:
            'Which visual cue feels most encouraging on a Weekly Trend screen?',
          options: [
            'A bright red "YOU FAILED TUESDAY" banner',
            'A gentle green/teal progress wave highlighting days you listened to your body',
            'A blinking alarm siren',
          ],
          correctIndex: 1,
          hootHint:
            'Positive, supportive feedback keeps young learners motivated long-term.',
          hootSuccess:
            'Zara and the track team love it! Ready for your wireframe turn-in.',
        },
      ],
      diy: {
        title: 'Share Your 4-Screen Calm-UI Concept',
        challengePrompt:
          'Outline your 4 calm screens (or paste a Figma/Drive wireframe link) and share 1 kindness-first design rule you included.',
        checklist: [
          'I described my calm screens (or linked my wireframe)',
          'I made sure each screen has 1 clear primary action and zero guilt traps',
        ],
        placeholder:
          'Example: Screen 1 asks "How do your legs feel today?" with 3 big mood pills; Screen 2 shows a smooth recovery pulse; Screen 3 offers a 3-min stretch; Screen 4 celebrates weekly consistency.',
        supportsProjectLink: true,
        minChars: 12,
      },
    },
  },

  'mod-m10': {
    studyGuide: [
      'Audit your Term 3–4 marks against Grade 11 university pathway targets without panic.',
      'Identify one subject where weekly 25-min practice blocks give the highest peace of mind.',
    ],
    reflectionPrompt:
      'Which Grade 11 subject feels strongest right now, and what small weekly habit will protect your target mark?',
    questMission: {
      islandName: 'Horizon Terrace',
      missionCodename: 'Operation Calm Cadence',
      citizen: {
        name: 'Professor Naledi',
        role: 'Academic Rhythm Mentor',
        avatarEmoji: '🌄',
        greeting: 'Welcome to Vanguard Summit! Look how high your Owl has climbed.',
        problemStatement:
          'Before Grade 11 begins, students often panic and try cramming 5 hours at midnight. Help us design a calm, sustainable weekly rhythm for {careerPath}.',
      },
      briefingCards: [
        {
          title: '25-Minute Calm Sprints Beat Cramming',
          summary:
            'Two focused 25-minute practice blocks per week build real mastery without draining your joy or sleep.',
          takeaway: 'Small weekly habits protect big future targets.',
        },
        {
          title: 'Audit Without Panic',
          summary:
            'Check which subjects already feel solid and pick just ONE priority subject to boost gently this term.',
          takeaway: 'Focus on one small lever at a time.',
        },
      ],
      blueprint: {
        prompt:
          'You want to protect your Core Math or Science target mark before Grade 11. Which study blueprint works best?',
        options: [
          {
            id: 'm10-bp-a',
            title: 'Two Calm 25-Min Practice Blocks Each Week',
            summary: 'Practice 3 past questions twice a week and ask a teacher early if stuck.',
            badge: 'Steady Rhythm',
            isBest: true,
            hootFeedback:
              'Champion habit! Short, steady rhythm beats last-minute cramming every single time.',
          },
          {
            id: 'm10-bp-b',
            title: 'Ignore It Until 11 PM the Night Before Exams',
            summary: 'Hope adrenaline carries you through a 4-hour cram.',
            badge: 'Cram Stress',
            isBest: false,
            hootFeedback:
              'Ouch, sleepy owls don’t soar well! Try the calm weekly 25-minute rhythm instead.',
          },
          {
            id: 'm10-bp-c',
            title: 'Study 6 Hours Every Single Day With Zero Breaks',
            summary: 'Drop all hobbies and rest until burnout hits.',
            badge: 'Burnout Risk',
            isBest: false,
            hootFeedback:
              'Balance keeps your brain sharp! Sustainable 25-minute sprints leave room for hobbies and rest.',
          },
        ],
      },
      practice: [
        {
          id: 'm10-p1',
          kind: 'scenario',
          prompt:
            'You check your marks and see 3 strong subjects and 1 subject sitting 5% below your goal. What is the calmest reaction?',
          options: [
            'Celebrate the 3 strong subjects and give the 1 tricky subject two 25-min practice slots a week',
            'Decide all your hard work failed',
            'Never look at your marks again',
          ],
          correctIndex: 0,
          hootHint:
            'Notice your wins first, then aim a tiny steady habit at the one subject that needs a boost!',
          hootSuccess:
            'Grounded and wise! That calm clarity is true Vanguard energy.',
        },
        {
          id: 'm10-p2',
          kind: 'order_check',
          prompt: 'When you hit a confusing problem during a 25-minute practice block, what is the smartest move?',
          options: [
            "Circle the exact step that felt confusing and ask a teacher, mentor, or Dr Who's-Who next day",
            'Stare at the same line angrily for 2 hours',
            'Skip the topic completely',
          ],
          correctIndex: 0,
          hootHint:
            'Pinpointing the exact question makes getting help super fast and stress-free.',
          hootSuccess:
            'Horizon Terrace’s beacon shines bright! Time for your quick habit audit.',
        },
      ],
      diy: {
        title: 'Lock In Your Calm Weekly Habit',
        challengePrompt:
          'Name 1 subject you already feel proud of AND 1 small 25-minute weekly habit that will protect your target mark for {careerPath}.',
        checklist: [
          'I celebrated 1 subject strength',
          'I picked a realistic, stress-free weekly study habit',
        ],
        placeholder:
          'Example: I feel strong in Life Sciences and Design. Every Tuesday and Thursday after snack, I will do one calm 25-min Core Math practice block.',
        minChars: 12,
      },
    },
  },

  'mod-m11': {
    studyGuide: [
      'Structure your case study as Problem -> Human Insight -> Prototype -> What I Learned.',
      'Keep your 2-minute demo pitch focused on the human story first and the technical build second.',
    ],
    reflectionPrompt:
      'Share your Capstone Case Study link and write your 2-sentence elevator pitch for bursary reviewers.',
    questMission: {
      islandName: 'Vanguard Stage',
      missionCodename: 'Operation Spotlight Pitch',
      citizen: {
        name: 'Aria the Showcase Host',
        role: 'Youth Innovation Expo MC',
        avatarEmoji: '🎤',
        greeting: 'The spotlights are warming up on Vanguard Stage!',
        problemStatement:
          'Students built awesome projects this year, yet get nervous explaining them in 2 minutes. Help us structure a clear, human-first Capstone pitch for {careerPath}!',
      },
      briefingCards: [
        {
          title: 'The 4-Beat Case Study Arc',
          summary:
            'Tell your story in 4 crisp beats: (1) Real Human Problem -> (2) Key Insight -> (3) Prototype Built -> (4) What I Learned.',
          takeaway: 'Structure makes public speaking calm and natural.',
        },
        {
          title: 'Lead With the Human Story',
          summary:
            'Judges and bursary reviewers remember WHY your project matters to a real person even more than technical jargon.',
          takeaway: 'Heart first, specs second.',
        },
      ],
      blueprint: {
        prompt:
          'You have 2 minutes on Vanguard Stage to pitch your capstone project. Which story blueprint grabs hearts and minds?',
        options: [
          {
            id: 'm11-bp-a',
            title: 'Human Story -> Insight -> Prototype Demo -> What I Learned',
            summary: 'Opens with who you helped, shows your v1->v2 build, and ends with authentic growth.',
            badge: 'Storyteller Pro',
            isBest: true,
            hootFeedback:
              'Standing ovation! That 4-beat arc works for school expos, bursaries, and real-world startups.',
          },
          {
            id: 'm11-bp-b',
            title: 'Read 14 Paragraphs of Tiny Text Off a Slide',
            summary: 'Turn away from the audience and read every technical spec quickly.',
            badge: 'Wall of Text',
            isBest: false,
            hootFeedback:
              'Too dense! Keep slides light and talk like you’re sharing an exciting discovery with a friend.',
          },
          {
            id: 'm11-bp-c',
            title: 'Say "It’s Just a Small Thing" and Rush Off Stage',
            summary: 'Downplay your own hard work before anyone understands what you built.',
            badge: 'Shy Rush',
            isBest: false,
            hootFeedback:
              'Be proud of every step you built! A simple 4-beat structure lets your work shine calmly.',
          },
        ],
      },
      practice: [
        {
          id: 'm11-p1',
          kind: 'order_check',
          prompt: 'Which opening sentence hooks a bursary reviewer best?',
          options: [
            '"Hello, today I will list 18 technical components in alphabetical order."',
            '"After watching my uncle struggle with wrist soreness, I prototyped a cushioned grip and calm tracker to help."',
            '"I didn’t really know what to build so here are some slides."',
          ],
          correctIndex: 1,
          hootHint:
            'Lead with the real human moment that inspired your project!',
          hootSuccess:
            'Instant hook! Listeners immediately care about your solution.',
        },
        {
          id: 'm11-p2',
          kind: 'scenario',
          prompt:
            'What makes the final beat ("What I Learned") so powerful in a student portfolio?',
          options: [
            'It shows maturity, honest iteration, and real growth—even if v1 wasn’t perfect',
            'It proves you never made a single mistake',
            'It fills extra time',
          ],
          correctIndex: 0,
          hootHint:
            'Mentors love learners who reflect openly on what testing taught them!',
          hootSuccess:
            'Vanguard Stage is yours! Let’s draft your crisp 2-sentence pitch.',
        },
      ],
      diy: {
        title: 'Draft Your 2-Sentence Capstone Pitch',
        challengePrompt:
          'Write a friendly 2-sentence elevator pitch for a project you built (or plan to build) for {careerPath}, using Human Problem -> Solution -> Impact. Optionally paste your portfolio/project link!',
        checklist: [
          'Sentence 1 explains the real human problem',
          'Sentence 2 shares what I built/tested and what I learned',
        ],
        placeholder:
          'Example: Many students feel anxious tracking health and study habits on cluttered apps. I designed a 4-screen Calm-UI prototype and tested it with 5 classmates to make daily check-ins effortless.',
        supportsProjectLink: true,
        minChars: 12,
      },
    },
  },

  'mod-m12': {
    studyGuide: [
      'Early Grade 11 bursary readiness means having verified projects, steady Core Math/Science grades, and a clear story.',
      'Celebrate how far your clarity has come since April!',
    ],
    quizQuestions: [
      {
        id: 'q-m12-1',
        question:
          'What makes a Grade 10–11 bursary or university application stand out most alongside strong marks?',
        options: [
          'Listing 20 unrelated clubs with no depth',
          'A cohesive portfolio of 1–2 real projects showing initiative and reflection',
          'Waiting until the final week of Grade 12 to start exploring',
        ],
        correctIndex: 1,
        explanation:
          'Bursary committees look for authentic initiative—documented prototypes and clear reflection show real momentum.',
      },
    ],
    questMission: {
      islandName: 'Summit Beacon',
      missionCodename: 'Operation Vanguard Launch',
      citizen: {
        name: "Dr Who's-Who · Summit Keeper",
        role: 'Chief Career Navigator',
        avatarEmoji: '🏆',
        greeting: 'You made it to the highest sky island—Summit Beacon!',
        problemStatement:
          'Before we light the final beacon and unlock your full Vanguard readiness for {careerPath}, let’s run one joyful check on bursary, CV, and portfolio strategy.',
      },
      briefingCards: [
        {
          title: 'Depth Beats a Long Checklist',
          summary:
            '1 or 2 real, well-documented mini-projects showing curiosity and reflection shine brighter than 20 random club names.',
          takeaway: 'Authentic initiative stands out everywhere.',
        },
        {
          title: 'Starting Early Removes Pressure',
          summary:
            'Shortlisting bursaries and keeping your Career Toolkit fresh in Grade 10–11 gives you huge peace of mind later.',
          takeaway: 'Your future self is cheering for you today!',
        },
      ],
      blueprint: {
        prompt:
          'What is the strongest Vanguard Readiness blueprint for Grade 11 bursaries and university pathways?',
        options: [
          {
            id: 'm12-bp-a',
            title: 'Steady Core Subjects + 1–2 Documented Projects + Early Bursary Shortlist',
            summary: 'Combines academic readiness, hands-on proof, and calm early timelines.',
            badge: 'Vanguard Masterplan',
            isBest: true,
            hootFeedback:
              'Pure perfection! That trio puts you miles ahead—calmly and authentically.',
          },
          {
            id: 'm12-bp-b',
            title: 'Sign Up for 20 Random Clubs With Zero Reflection',
            summary: 'Chase a crowded list instead of building anything meaningful.',
            badge: 'Spread Thin',
            isBest: false,
            hootFeedback:
              'Quality beats quantity! 1–2 projects you genuinely care about tell a much stronger story.',
          },
          {
            id: 'm12-bp-c',
            title: 'Wait Until the Final Week of High School',
            summary: 'Ignore bursary deadlines until the last minute.',
            badge: 'Last-Minute Rush',
            isBest: false,
            hootFeedback:
              'Checking timelines early turns scary deadlines into easy milestones!',
          },
        ],
      },
      practice: [
        {
          id: 'm12-p1',
          kind: 'scenario',
          prompt:
            'What makes a Grade 10–11 bursary or university application stand out most alongside steady marks?',
          options: [
            'Listing 20 unrelated clubs with no depth',
            'A cohesive portfolio of 1–2 real projects showing initiative and reflection',
            'Copying a generic template with zero personal story',
          ],
          correctIndex: 1,
          hootHint:
            'Selection panels look for real curiosity, initiative, and your authentic voice!',
          hootSuccess:
            'Bullseye! Your authentic projects and reflections are your golden ticket.',
        },
        {
          id: 'm12-p2',
          kind: 'myth_buster',
          prompt:
            'Now that you’ve explored all 4 Sky Districts, what is the biggest win of your Career Buddy journey?',
          options: [
            'You built calm clarity, real skills, and a living toolkit you can keep growing',
            'You are never allowed to learn anything new again',
          ],
          correctIndex: 0,
          hootHint:
            'Career growth is a lifelong adventure—and now you have wings and a compass!',
          hootSuccess:
            'The Summit Beacon is ready to ignite! Write your Vanguard celebration note.',
        },
      ],
      diy: {
        title: 'Light the Summit Beacon · Your Vanguard Pledge',
        challengePrompt:
          'Write 1 proud sentence celebrating how far your clarity for {careerPath} has grown, and 1 exciting next step you want to explore in your Career Toolkit or Trophy Case.',
        checklist: [
          'I celebrated my growth across the Skill Academy',
          'I named 1 clear next step for my future toolkit',
        ],
        placeholder:
          'Example: I am proud that I no longer feel anxious about choosing Grade 11 subjects, and next I want to shortlist 2 bursaries and polish my portfolio CV in Trophy Case!',
        minChars: 12,
      },
    },
  },
};
