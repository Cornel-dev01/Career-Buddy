import {
  CaseloadStudentRecord,
  ElectronicCareerRecord,
  MentorProfile,
  MentorRequest,
} from '../types/ecr';
import { INITIAL_ECR_DATA } from './initialEcrData';
import { CURATED_CAREER_DATABASE } from './careerDatabase';

export function deriveInitials(fullName: string, fallback = 'CD'): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && !/^dr\.?$/i.test(p));
  const src = parts.length > 0 ? parts : fullName.trim().split(/\s+/).filter(Boolean);
  return (
    src
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || fallback
  );
}

export function createInitialMentorProfile(): MentorProfile {
  return {
    name: 'Dr. Priya Patel',
    credential: 'Clinical Career Mentor, Ed.D.',
    email: 'mentor@careerbuddy.edu',
    avatarInitials: 'PP',
    specialties: [
      'STEM & Design Pathways',
      'Grade 9–12 Subject Alignment',
      'Exam & Career Anxiety Coaching',
    ],
    bio: 'Supporting high school and senior primary learners who want a calm, human conversation beyond AI exploration — turning curiosity into practical subject and career plans.',
    sessionModes: ['Video Call', 'Audio Call', 'Async Message'],
    availabilitySlots: [
      'Tue · 15:00 – 17:30',
      'Thu · 15:00 – 17:30',
      'Sat · 09:30 – 12:00',
    ],
  };
}

function buildAlexCaseloadEcr(): ElectronicCareerRecord {
  const base = structuredClone(INITIAL_ECR_DATA);
  base.learner.mentorName = 'Dr. Priya Patel';
  base.learner.mentorCredential = 'Clinical Career Mentor, Ed.D.';
  base.discovery.status = 'completed';
  base.discovery.firstContactCompleted = true;
  base.discovery.intake = {
    hobbies: [
      'Sketching prosthetic concepts',
      'Arduino & simple circuits',
      'Long-distance running',
      'Digital illustration',
    ],
    favoriteSubjects: ['Life Sciences (Biology)', 'Visual Arts', 'Physical Sciences'],
    challengingSubjects: ['Core Mathematics (timed algebra tests)'],
    farFetchedDreams:
      'Designing lightweight bionic limbs that look like wearable art and cost a fraction of standard prosthetics.',
    roleModels: [
      {
        name: 'Hugh Herr',
        field: 'Biomechatronics',
        whyAdmired: 'Blends engineering precision with real human empathy and movement.',
      },
      {
        name: 'Neri Oxman',
        field: 'Material Ecology & Design',
        whyAdmired: 'Treats biology and visual design as one creative language.',
      },
    ],
    preferredWorkStyle:
      'Hands-on prototyping mixed with quiet research and small-team collaboration.',
    energyBoosters: ['Building prototypes', 'Drawing systems', 'Solving real human problems'],
    energyDrainers: ['Rote memorization without context', 'High-pressure timed drills'],
    intakeCompletedDate: '2026-04-04',
  };
  base.discovery.emotionalMapping = {
    anxietyLevel: 6,
    confidenceLevel: 7,
    clarityLevel: 7,
    selectedMood: 'Curious but stretched',
    recordedFears: [
      'Worrying Core Mathematics marks might close Engineering doors before Grade 11.',
      'Not knowing whether to lean toward pure science or visual design.',
    ],
    recordedHopes: [
      'Finding a career where creativity and science belong in the same room.',
      'Building a small Grade 10 prototype I can actually show at the school expo.',
    ],
    learnerCheckinQuote:
      'I love Biology and drawing, and Dr Who’s-Who helped me see Biomedical Engineering — I just want to talk through my Term 4 Math nerves with a real mentor.',
    lastUpdated: '2026-10-12',
  };
  base.discovery.privateClinicalNotes = base.discovery.privateClinicalNotes.map((n) => ({
    ...n,
    author: 'Dr. Priya Patel',
  }));
  base.checkins.consultations = base.checkins.consultations.map((c) => ({
    ...c,
    sharedSummary: c.sharedSummary.replace(/Dr\.\s*Sarah(\s+Chen)?/gi, 'Dr. Priya Patel'),
    learnerReflection: c.learnerReflection.replace(/Dr\.\s*Sarah(\s+Chen)?/gi, 'Dr. Priya Patel'),
  }));
  return base;
}

function buildThaboCaseloadEcr(): ElectronicCareerRecord {
  const base = structuredClone(INITIAL_ECR_DATA);
  base.learner = {
    id: 'learner-thabo-g11',
    name: 'Thabo Ndlovu',
    preferredName: 'Thabo',
    grade: 'Grade 11',
    school: 'Highveld Technical College',
    age: 17,
    mentorName: 'Dr. Priya Patel',
    mentorCredential: 'Clinical Career Mentor, Ed.D.',
    avatarInitials: 'TN',
    owlAppearance: { presetId: 'theme', species: 'great_horned' },
    ecrCode: 'ECR-2026-1184',
    academicTerm: 'Term 4 · Grade 11 Cohort',
  };
  base.discovery = {
    status: 'completed',
    firstContactCompleted: true,
    intake: {
      hobbies: [
        '3D CAD modeling',
        'Restoring vintage bicycles',
        'Urban architecture photography',
      ],
      favoriteSubjects: [
        'Engineering Graphics & Design (EGD)',
        'Physical Sciences',
        'Mathematics (Core)',
      ],
      challengingSubjects: ['English Essay Writing'],
      farFetchedDreams:
        'Creating low-cost solar micro-transit vehicles and modular community hubs for growing towns.',
      roleModels: [
        {
          name: 'Dieter Rams',
          field: 'Industrial Design',
          whyAdmired: 'Clean, honest functional design built to last decades.',
        },
        {
          name: 'Francis Kéré',
          field: 'Architecture & Structural Engineering',
          whyAdmired: 'Uses local materials to engineer extraordinary community spaces.',
        },
      ],
      preferredWorkStyle: 'Workshop drafting, iterative testing, and site visits.',
      energyBoosters: ['Sketching mechanisms', 'Tinkering with tools', 'Spatial puzzles'],
      energyDrainers: ['Long unstructured essays', 'Pressure to decide university degree immediately'],
      intakeCompletedDate: '2026-08-19',
    },
    emotionalMapping: {
      anxietyLevel: 8,
      confidenceLevel: 6,
      clarityLevel: 5,
      selectedMood: 'Pressured about Grade 12',
      recordedFears: [
        'My parents strongly want Civil Engineering, but I keep getting pulled toward Industrial Design.',
        'Running out of time to lock in Grade 12 university application streams.',
      ],
      recordedHopes: [
        'Finding a degree or hybrid path that respects both engineering stability and design craft.',
        'Having a calm conversation to help explain my options to my family.',
      ],
      learnerCheckinQuote:
        'The AI guide gave good facts, but this feels like a real family decision — I’d really like to talk it through with a human mentor.',
      lastUpdated: '2026-12-27',
    },
    privateClinicalNotes: [
      {
        id: 'pn-thabo-1',
        createdAt: '2026-12-27 14:20',
        author: 'Dr. Priya Patel',
        category: 'Parent Alignment',
        riskTag: 'watch',
        content:
          'Elevated Grade 11 family-expectation stress (Anxiety 8/10). Prepare side-by-side employability and bursary comparison for Industrial Design Engineering vs. Civil Engineering so Thabo feels equipped for a constructive family chat.',
      },
    ],
  };

  const thaboReports = structuredClone(CURATED_CAREER_DATABASE.slice(1, 5));
  if (thaboReports[0]) thaboReports[0].isSelectedPath = true;
  if (thaboReports[1]) thaboReports[1].isSelectedPath = true;
  base.diagnosis = {
    status: 'in_progress',
    publishedToLearner: true,
    publishedAt: '2026-09-02',
    diagnosticSummary:
      'Thabo shows exceptional spatial reasoning and mechanical synthesis across EGD and Physical Sciences. Exploring structured engineering-design hybrids will help bridge family stability goals with hands-on product design.',
    diagnosedAt: '2026-09-02',
    reports: thaboReports,
  };
  base.curriculum.planTitle = 'Grade 11 → 12 Engineering & Design Bridge Plan';
  base.curriculum.planSubtitle =
    'Balancing Core Maths, Physical Sciences, and an EGD Portfolio for Dual Applications';
  base.curriculum.selectedCareerIds = thaboReports.slice(0, 2).map((r) => r.id);
  base.curriculum.growthPlanModules = base.curriculum.growthPlanModules.map((m, idx) => ({
    ...m,
    status: idx < 4 ? 'completed' : idx === 4 ? 'in_progress' : 'not_started',
  }));
  base.checkins.nextScheduledSession = {
    date: 'Awaiting Confirmation',
    time: 'Flexible (Tue/Thu Afternoon)',
    mode: 'Video Clinic',
    agendaFocus: 'Human Mentor Handoff · Engineering vs. Industrial Design & Family Alignment',
  };
  base.checkins.latestPulseCheck = {
    submittedAt: '2026-12-27',
    moodLabel: 'Pressured about Grade 12',
    anxiety: 8,
    confidence: 6,
    note: 'Applications open next year and I feel stuck between making my parents proud with Engineering and following my love for Design.',
  };
  base.checkins.consultations = [
    {
      id: 'cons-thabo-1',
      monthLabel: 'Month 3 · Nov',
      date: '2026-11-18',
      sessionTitle: 'Balancing Engineering Rigor with Product Design Craft',
      durationMinutes: 30,
      mode: 'Video Clinic',
      sharedSummary:
        'Reviewed Thabo’s EGD technical drawings alongside Civil and Industrial Design Engineering degree brochures. Agreed to build one modular bicycle-rack CAD concept over the holidays.',
      learnerReflection:
        'Seeing that Industrial Design Engineering is an actual university degree took a lot of pressure off.',
      actionItems: [
        { id: 'ai-thabo-1', text: 'Complete CAD sketch of modular solar bike dock', done: true },
        { id: 'ai-thabo-2', text: 'Share 1-page hybrid degree comparison with parents', done: false },
      ],
      clinicalNotes: {
        riskFlag: 'watch',
        emotionalReadout: 'Anxious about Grade 12 family expectations (8/10) · Enthusiastic about hands-on design',
        observation:
          'Thabo lights up immediately when talking about functional prototyping, but grows tense whenever university prestige comes up.',
        nextSessionPlan:
          'Co-draft calm talking points for his parent conversation and verify Grade 12 Core Maths target marks.',
      },
    },
  ];
  base.graduation.portfolioItems = [
    {
      id: 'port-thabo-1',
      title: 'Modular Solar Bicycle Rack (CAD Concept)',
      careerPath: 'Industrial Design Engineering',
      artifactType: '3D CAD Prototype',
      completedDate: '2026-11-15',
      summary:
        'Designed a weatherproof aluminum frame with integrated solar charging strip for school commuters.',
      skillsDemonstrated: ['EGD Drafting', '3D CAD', 'Structural Load Basics'],
      mentorFeedback:
        'Excellent balance of structural practicality and user-friendly form — strong evidence for hybrid engineering-design applications.',
    },
  ];
  base.graduation.careerToolkit.cvPreview = {
    ...base.graduation.careerToolkit.cvPreview,
    headline: 'Grade 11 Technical Design & Engineering Student · CAD Builder',
    personalStatement:
      'Hands-on Grade 11 student combining Engineering Graphics & Design, Physical Sciences, and Core Mathematics to prototype sustainable mobility and community structures.',
  };
  return base;
}

function buildZaneleCaseloadEcr(): ElectronicCareerRecord {
  const base = structuredClone(INITIAL_ECR_DATA);
  base.learner = {
    id: 'learner-zanele-g9',
    name: 'Zanele Khumalo',
    preferredName: 'Zanele',
    grade: 'Grade 9',
    school: 'Oakridge Academy',
    age: 15,
    mentorName: 'Dr. Priya Patel',
    mentorCredential: 'Clinical Career Mentor, Ed.D.',
    avatarInitials: 'ZK',
    owlAppearance: { presetId: 'theme', species: 'barn_owl' },
    ecrCode: 'ECR-2026-0917',
    academicTerm: 'Term 4 · Grade 9 Subject Choice',
  };
  base.discovery = {
    status: 'completed',
    firstContactCompleted: true,
    intake: {
      hobbies: [
        'School eco-club & gardening',
        'Science podcasting',
        'Microscopy & nature journaling',
      ],
      favoriteSubjects: ['Natural Sciences', 'Geography', 'Mathematics'],
      challengingSubjects: ['Accounting'],
      farFetchedDreams:
        'Developing drought-resilient crops and clean-water biosensors for rural communities.',
      roleModels: [
        {
          name: 'Wangari Maathai',
          field: 'Environmental Science',
          whyAdmired: 'Turned ecological science into practical community impact.',
        },
      ],
      preferredWorkStyle: 'Fieldwork mixed with lab experiments and storytelling.',
      energyBoosters: ['Outdoor sampling', 'Explaining science simply', 'Lab observations'],
      energyDrainers: ['Pure desk bookkeeping'],
      intakeCompletedDate: '2026-09-10',
    },
    emotionalMapping: {
      anxietyLevel: 4,
      confidenceLevel: 8,
      clarityLevel: 8,
      selectedMood: 'Motivated & Curious',
      recordedFears: ['Dropping a Grade 10 subject I might accidentally need for Biotech later.'],
      recordedHopes: [
        'Picking a strong Grade 10 subject combination that keeps both Medicine and Environmental Science open.',
      ],
      learnerCheckinQuote:
        'I’m excited about Grade 10 subject selection and want a quick real-mentor double check before submitting my school form!',
      lastUpdated: '2026-12-26',
    },
    privateClinicalNotes: [
      {
        id: 'pn-zanele-1',
        createdAt: '2026-12-26 11:10',
        author: 'Dr. Priya Patel',
        category: 'Subject Strategy',
        riskTag: 'low',
        content:
          'High intrinsic curiosity and steady confidence (8/10). Recommend Core Maths + Physical Sciences + Life Sciences + Geography for Grade 10 to keep Biotechnology, Medicine, and Environmental Science all wide open.',
      },
    ],
  };
  const zaneleReports = structuredClone(CURATED_CAREER_DATABASE.slice(0, 3));
  if (zaneleReports[0]) zaneleReports[0].isSelectedPath = true;
  base.diagnosis = {
    status: 'completed',
    publishedToLearner: true,
    publishedAt: '2026-10-01',
    diagnosticSummary:
      'Zanele blends strong Natural Sciences mastery with clear environmental stewardship. Locking in Core Maths, Life Sciences, and Physical Sciences in Grade 10 keeps all Biotech, Health, and Climate pathways open.',
    diagnosedAt: '2026-10-01',
    reports: zaneleReports,
  };
  base.curriculum.planTitle = 'Grade 9 → 10 Subject Selection & Eco-Science Plan';
  base.curriculum.planSubtitle = 'Keeping Biotechnology, HealthTech & Climate Science Open';
  base.curriculum.selectedCareerIds = [zaneleReports[0]?.id ?? 'career-biomed-eng'];
  base.curriculum.growthPlanModules = base.curriculum.growthPlanModules.map((m, idx) => ({
    ...m,
    status: idx < 6 ? 'completed' : idx === 6 ? 'in_progress' : 'not_started',
  }));
  base.checkins.nextScheduledSession = {
    date: '2027-01-08',
    time: '15:30',
    mode: 'Video Clinic',
    agendaFocus: 'Grade 10 Subject Confirmation (Maths, Life Sciences, Physical Sciences, Geography)',
  };
  base.checkins.latestPulseCheck = {
    submittedAt: '2026-12-26',
    moodLabel: 'Motivated & Curious',
    anxiety: 4,
    confidence: 8,
    note: 'Feeling good — just want a mentor to sanity-check my Grade 10 subject form with me before term starts.',
  };
  base.checkins.consultations = [
    {
      id: 'cons-zanele-1',
      monthLabel: 'Month 2 · Oct',
      date: '2026-10-22',
      sessionTitle: 'Grade 10 Subject Selection Alignment (Biotech & Ecology)',
      durationMinutes: 30,
      mode: 'Video Clinic',
      sharedSummary:
        'Mapped Grade 10 elective combinations against BSc Biotechnology, Medicine, and Environmental Science prerequisites. Confirmed Core Maths + Life Sciences + Physical Sciences + Geography.',
      learnerReflection:
        'I feel super relieved knowing I do not have to choose between Biotech and Environmental Science yet.',
      actionItems: [
        { id: 'ai-zanele-1', text: 'Collect Grade 10 subject selection sheet from school', done: true },
        { id: 'ai-zanele-2', text: 'Record 2-minute eco-club water sample audio log', done: false },
      ],
      clinicalNotes: {
        riskFlag: 'low',
        emotionalReadout: 'Calm & motivated (Confidence 8/10, Anxiety 4/10)',
        observation:
          'Strong intrinsic curiosity and healthy self-pacing. Family is supportive and simply wants confirmation on university prerequisites.',
        nextSessionPlan:
          'Sign off on final Grade 10 subject form and encourage entering the district Science Expo.',
      },
    },
  ];
  base.graduation.portfolioItems = [
    {
      id: 'port-zanele-1',
      title: 'School Rainwater pH & Soil Moisture Journal',
      careerPath: 'Environmental & Biotechnology Science',
      artifactType: 'Field Science Log',
      completedDate: '2026-10-18',
      summary:
        'Tracked 6 weeks of rainwater pH and drought-tolerant herb growth across the school eco-garden.',
      skillsDemonstrated: ['Field Sampling', 'Data Logging', 'Science Communication'],
      mentorFeedback:
        'Consistent observation methodology and clear visual charts — great early scientific record.',
    },
  ];
  base.graduation.careerToolkit.cvPreview = {
    ...base.graduation.careerToolkit.cvPreview,
    headline: 'Grade 9 Natural Sciences Explorer · Eco-Club Organizer',
    personalStatement:
      'Curious Grade 9 learner focused on life sciences, climate resilience, and practical community science projects.',
  };
  return base;
}

export function createInitialMentorCaseload(): CaseloadStudentRecord[] {
  return [
    { id: 'learner-alex-g10', ecr: buildAlexCaseloadEcr() },
    { id: 'learner-thabo-g11', ecr: buildThaboCaseloadEcr() },
    { id: 'learner-zanele-g9', ecr: buildZaneleCaseloadEcr() },
  ];
}

export function createInitialMentorRequests(): MentorRequest[] {
  return [
    {
      id: 'req-thabo-01',
      studentId: 'learner-thabo-g11',
      studentName: 'Thabo Ndlovu',
      grade: 'Grade 11',
      school: 'Highveld Technical College',
      avatarInitials: 'TN',
      requestedAt: 'Today · 14:15',
      topic: 'Torn between Civil Engineering & Industrial Design',
      reasonForHumanMentor:
        'Switched from Dr Who’s-Who AI because this involves family expectations for Grade 12 applications.',
      aiHandoffSummary:
        'Dr Who’s-Who AI completed Zone 1–2 discovery with Thabo (EGD + Physical Sciences + Core Maths). Anxiety rose to 8/10 while comparing Industrial Design vs. Civil Engineering university requirements. Thabo asked to speak with a human mentor to weigh hybrid options and prepare for a calm parent conversation.',
      priority: 'attention',
      status: 'pending',
      preferredMode: 'Video Call',
      messages: [
        {
          id: 'msg-thabo-ai',
          sender: 'ai_handoff',
          authorName: "Dr Who's-Who AI · Handoff Summary",
          text: 'Thabo explored Engineering & Product Design tracks, logged strong spatial/CAD evidence, and requested a human mentor to navigate family expectations before Grade 12 applications.',
          timestamp: 'Today · 14:14',
        },
        {
          id: 'msg-thabo-1',
          sender: 'student',
          authorName: 'Thabo Ndlovu',
          text: 'Hi! Dr Who’s-Who helped me narrow down my career ideas, but my parents really want me to apply for Civil Engineering while I love Industrial Design. Could I talk through realistic hybrid paths with an actual mentor?',
          timestamp: 'Today · 14:15',
        },
      ],
    },
    {
      id: 'req-alex-02',
      studentId: 'learner-alex-g10',
      studentName: 'Alex Mokoena',
      grade: 'Grade 10',
      school: 'Willowridge STEM & Arts High',
      avatarInitials: 'AM',
      requestedAt: 'Yesterday · 16:40',
      topic: 'Term 4 Core Maths stress & Biomedical Engineering pace',
      reasonForHumanMentor:
        'Wanted human reassurance on whether a 74% Maths average still keeps Biomedical Engineering realistic.',
      aiHandoffSummary:
        'Alex loves Biology + Visual Arts and completed 2 micro-tasks in Biomedical Engineering & UX Research. Latest Mood Pulse showed Anxiety 6/10 tied to timed algebra tests. Requested a brief async check-in with a real mentor.',
      priority: 'standard',
      status: 'in_conversation',
      preferredMode: 'Async Message',
      messages: [
        {
          id: 'msg-alex-ai',
          sender: 'ai_handoff',
          authorName: "Dr Who's-Who AI · Handoff Summary",
          text: 'Alex has strong Life Sciences & Visual Arts momentum and asked for a human mentor perspective on keeping Core Maths steady without burning out.',
          timestamp: 'Yesterday · 16:38',
        },
        {
          id: 'msg-alex-1',
          sender: 'student',
          authorName: 'Alex Mokoena',
          text: 'I got 74% on my last Core Maths test and got worried I’m not "engineering smart" enough. Should I drop one of my art electives to drill more Maths?',
          timestamp: 'Yesterday · 16:40',
        },
        {
          id: 'msg-alex-2',
          sender: 'mentor',
          authorName: 'Dr. Priya Patel',
          text: 'Hi Alex — 74% in Grade 10 Core Maths is a genuinely solid foundation, and your Visual Arts eye is a huge advantage in Biomedical Design. Let’s keep Visual Arts and use short 25-minute calm Maths practice blocks instead of cramming.',
          timestamp: 'Yesterday · 18:05',
        },
      ],
    },
    {
      id: 'req-zanele-03',
      studentId: 'learner-zanele-g9',
      studentName: 'Zanele Khumalo',
      grade: 'Grade 9',
      school: 'Oakridge Academy',
      avatarInitials: 'ZK',
      requestedAt: '2 days ago',
      topic: 'Grade 10 Subject Selection Double-Check (Biotech vs. Env. Science)',
      reasonForHumanMentor:
        'Prefers a 15-minute live human review before submitting final Grade 10 subject forms.',
      aiHandoffSummary:
        'Zanele has high clarity (8/10) and confidence (8/10), targeting Biotechnology and Environmental Science. AI guide drafted a subject mix (Core Maths, Life Sciences, Physical Sciences, Geography) and Zanele booked a human confirmation session.',
      priority: 'standard',
      status: 'scheduled',
      preferredMode: 'Video Call',
      scheduledSession: {
        date: '2027-01-08',
        time: '15:30',
        mode: 'Video Call',
      },
      messages: [
        {
          id: 'msg-zanele-ai',
          sender: 'ai_handoff',
          authorName: "Dr Who's-Who AI · Handoff Summary",
          text: 'Zanele finished Grade 9 discovery with clear Biotech & Climate Science goals and requested a quick human sign-off on her Grade 10 subject sheet.',
          timestamp: '2 days ago',
        },
        {
          id: 'msg-zanele-1',
          sender: 'student',
          authorName: 'Zanele Khumalo',
          text: 'Hello! I want to keep both Biotechnology and Environmental Science open in Grade 10. Can we review my four elective choices together on our call?',
          timestamp: '2 days ago',
        },
      ],
    },
  ];
}
