import { QuizQuestion, RoadmapMilestone } from '../types/ecr';

export interface ModuleRichContent {
  studyGuide: string[];
  videoChapters?: string[];
  quizQuestions?: QuizQuestion[];
  reflectionPrompt?: string;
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
  },
  'mod-m3': {
    studyGuide: [
      'Notice moments where analytical science and visual empathy reinforce each other.',
      'Reflect honestly: which part felt energizing, and which part felt draining?',
    ],
    reflectionPrompt:
      'Describe one moment this term when understanding human feelings made a science or design problem click for you.',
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
  },
  'mod-m5': {
    studyGuide: [
      'Start with a real beneficiary (family member, coach, or classmate) who writes or holds utensils daily.',
      'Capture 2 iterations: v1 clay/foam mold -> comfort feedback -> v2 thumb-rest adjustment.',
    ],
    reflectionPrompt:
      'Summarize your ergonomic grip prototype and paste a link (Drive/Figma/Tinkercad) or describe the iteration you are proudest of.',
  },
  'mod-m6': {
    studyGuide: [
      'Compare energy scores across hardware tinkering vs. user interviewing.',
      'Remember: liking two complementary tracks is a superpower in HealthTech.',
    ],
    reflectionPrompt:
      'After testing both tracks in Q1–Q2, how has your confidence about Grade 11 subject choices shifted?',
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
  },
  'mod-m9': {
    studyGuide: [
      'Design 4 calm mobile screens: Morning Check-in, Recovery Pulse, Gentle Stretch Prompt, Weekly Trend.',
      'Use generous whitespace, clear status badges, and zero guilt-inducing red streaks.',
    ],
    reflectionPrompt:
      'Paste your Figma / Google Drive wireframe link (or describe your 4 calm screens) and list 1 insight from a peer test.',
  },
  'mod-m10': {
    studyGuide: [
      'Audit your Term 3–4 marks against Grade 11 university pathway targets without panic.',
      'Identify one subject where weekly 25-min practice blocks give the highest peace of mind.',
    ],
    reflectionPrompt:
      'Which Grade 11 subject feels strongest right now, and what small weekly habit will protect your target mark?',
  },
  'mod-m11': {
    studyGuide: [
      'Structure your case study as Problem -> Human Insight -> Prototype -> What I Learned.',
      'Keep your 2-minute demo pitch focused on the human story first and the technical build second.',
    ],
    reflectionPrompt:
      'Share your Capstone Case Study link and write your 2-sentence elevator pitch for bursary reviewers.',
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
  },
};

export const INITIAL_ROADMAP_MILESTONES: RoadmapMilestone[] = [
  {
    id: 'rm-1',
    monthNumber: 1,
    track: 'academic',
    title: 'Baseline Subject Audit (Math, Bio, Phys Sci, Design)',
    detail: 'Confirm Grade 10 subject stream preserves Engineering & Design routes.',
    completed: true,
  },
  {
    id: 'rm-2',
    monthNumber: 1,
    track: 'skills',
    title: 'Complete BioMed Empathy Walkthrough',
    detail: 'Module 1: Clinical studio video lesson.',
    completed: true,
    linkedModuleId: 'mod-m1',
  },
  {
    id: 'rm-3',
    monthNumber: 2,
    track: 'experiences',
    title: 'Join School Makerspace & Arduino Club',
    detail: 'Attend weekly hands-on electronics prototyping sessions.',
    completed: true,
  },
  {
    id: 'rm-4',
    monthNumber: 3,
    track: 'academic',
    title: 'Term 1 Algebra & Circuits Mastery Check',
    detail: 'Hit 74%+ benchmark in Core Math and Physical Sciences.',
    completed: true,
  },
  {
    id: 'rm-5',
    monthNumber: 4,
    track: 'skills',
    title: 'UX 5-Why Interviewing Techniques',
    detail: 'Module 4: Learn non-leading user observation.',
    completed: true,
    linkedModuleId: 'mod-m4',
  },
  {
    id: 'rm-6',
    monthNumber: 5,
    track: 'skills',
    title: 'Build Ergonomic Assistive Grip (v1)',
    detail: 'Module 5: Sculpt & test adaptive utensil/pen grip.',
    completed: true,
    linkedModuleId: 'mod-m5',
  },
  {
    id: 'rm-7',
    monthNumber: 6,
    track: 'experiences',
    title: '30-Min Q&A Shadow Chat with Physiotherapist',
    detail: 'Ask how wrist ergonomics affects teen athletes and patients.',
    completed: true,
  },
  {
    id: 'rm-8',
    monthNumber: 7,
    track: 'skills',
    title: 'Sensors & Signals 101: Optical Pulse Filtering',
    detail: 'Module 7: Clean noisy Arduino heart-rate data.',
    completed: false,
    linkedModuleId: 'mod-m7',
  },
  {
    id: 'rm-9',
    monthNumber: 8,
    track: 'academic',
    title: 'Grade 11 Subject Lock-In Confirmation',
    detail: 'Lock Core Math, Physical Sciences, Life Sciences & Design.',
    completed: false,
  },
  {
    id: 'rm-10',
    monthNumber: 9,
    track: 'experiences',
    title: 'Enter Regional Youth STEM & Design Expo',
    detail: 'Submit Ergonomic Grip + Calm-UI Companion concept.',
    completed: false,
  },
  {
    id: 'rm-11',
    monthNumber: 10,
    track: 'academic',
    title: 'Term 4 Core Math 80% Target Sprint',
    detail: 'Two calm 25-min past-paper blocks per week.',
    completed: false,
  },
  {
    id: 'rm-12',
    monthNumber: 11,
    track: 'skills',
    title: 'Publish Capstone Case Study & 2-Min Demo',
    detail: 'Module 11: Package dual-track portfolio artifact.',
    completed: false,
    linkedModuleId: 'mod-m11',
  },
  {
    id: 'rm-13',
    monthNumber: 12,
    track: 'experiences',
    title: 'Shortlist Grade 11 Bursaries & Summer Shadowing',
    detail: 'Prepare Allan Gray & BioDesign Youth Grant timelines.',
    completed: false,
  },
];
