import { ElectronicCareerRecord } from '../types/ecr';
import { CURATED_CAREER_DATABASE } from './careerDatabase';
import { INITIAL_ROADMAP_MILESTONES } from './curriculumContent';

export const INITIAL_ECR_DATA: ElectronicCareerRecord = {
  learner: {
    id: 'learner-alex-g10',
    name: 'Alex Mokoena',
    preferredName: 'Alex',
    grade: 'Grade 10',
    school: 'Willowridge STEM & Arts High',
    age: 16,
    mentorName: 'Dr. Sarah Chen',
    mentorCredential: 'Clinical Career Mentor, Ed.D.',
    avatarInitials: 'AM',
    ecrCode: 'ECR-2026-1042',
    academicTerm: 'Term 4 · Grade 10 Cohort',
  },

  discovery: {
    status: 'completed',
    firstContactCompleted: true,
    intake: {
      hobbies: [
        'Building Arduino sensor gadgets',
        'Sketching UI layouts & comic storyboards',
        'Long-distance trail running',
        'Playing narrative indie games',
      ],
      favoriteSubjects: [
        'Life Sciences (Biology)',
        'Physical Sciences',
        'Visual Arts & Design',
        'Mathematics',
      ],
      challengingSubjects: [
        'Timed essays under exam pressure',
        'Memorizing isolated historical dates',
      ],
      farFetchedDreams:
        'Design a lightweight bionic running sleeve that also tracks recovery calmly on an app—or write the world for a cozy sci-fi game studio.',
      roleModels: [
        {
          name: 'Dr. Hugh Herr',
          field: 'Bionics & Biomechatronics',
          whyAdmired:
            'Combines engineering precision with human empathy to restore mobility.',
        },
        {
          name: 'Don Norman',
          field: 'Human-Centered Design',
          whyAdmired:
            'Shows how understanding psychology makes everyday technology calmer and easier.',
        },
        {
          name: 'Amy Hennig',
          field: 'Interactive Narrative & Games',
          whyAdmired:
            'Builds emotional worlds where player choices genuinely matter.',
        },
      ],
      preferredWorkStyle:
        'Hands-on prototyping mixed with quiet research sprints and small collaborative teams.',
      energyBoosters: [
        'Solving real human problems with science or design',
        'Visualizing complex systems clearly',
        'Encouraging feedback from mentors',
      ],
      energyDrainers: [
        'Rote memorization without knowing why it matters',
        'Comparing myself to peers who already seem decided',
      ],
      intakeCompletedDate: '2026-03-14',
    },
    emotionalMapping: {
      anxietyLevel: 6,
      confidenceLevel: 7,
      clarityLevel: 7,
      selectedMood: 'Quietly Hopeful',
      recordedFears: [
        'Choosing the wrong degree',
        'Financial pressure',
        "Not knowing what I'm good at",
        'Closing off Grade 11 subject doors',
      ],
      recordedHopes: [
        'Finding a career where analytical thinking and creativity work together',
        'Building tangible projects I feel proud to show on university or bursary applications',
        'Feeling calm and prepared before Grade 11 subject lock-in',
      ],
      learnerCheckinQuote:
        'I used to feel stressed that I liked Biology AND storytelling. Seeing them overlap feels like a relief.',
      lastUpdated: '2026-11-18',
    },
    privateClinicalNotes: [
      {
        id: 'pn-1',
        createdAt: '2026-11-12 16:05',
        author: 'Dr. Sarah Chen',
        category: 'Discovery Intake',
        riskTag: 'low',
        content:
          'Alex responded very positively to reframing "split interests" (Biology + Visual Art) as an asset rather than indecisiveness. Keep framing Grade 10 as low-stakes hypothesis testing.',
      },
      {
        id: 'pn-2',
        createdAt: '2026-09-17 15:45',
        author: 'Dr. Sarah Chen',
        category: 'Emotional Safety',
        riskTag: 'watch',
        content:
          'Mild perfectionism around Core Mathematics marks and peer comparison at school. Revisit financial bursary options early in Grade 11 to ease unspoken family cost worries.',
      },
    ],
  },

  diagnosis: {
    status: 'in_progress',
    publishedToLearner: true,
    publishedAt: '2026-04-08',
    diagnosticSummary:
      'Alex demonstrates a strong Hybrid Analytical-Empathy profile: high curiosity across biological systems, human behavior, and visual storytelling. Rather than narrowing prematurely into a single rigid track, 4 high-fit Career Possibility Reports have been prescribed for structured 2-week micro-testing.',
    diagnosedAt: '2026-04-08',
    reports: structuredClone(CURATED_CAREER_DATABASE.slice(0, 4)),
  },

  curriculum: {
    status: 'in_progress',
    planTitle: '12-Month Living Career Growth Plan',
    planSubtitle:
      'Dual-Track Exploration: Biomedical Engineering (Primary) + UX Research (Human-Tech Bridge)',
    selectedCareerIds: ['career-biomed-eng', 'career-ux-researcher'],
    subjectRecommendations: [
      {
        id: 'subj-math',
        subject: 'Mathematics (Core)',
        currentGrade: '74%',
        targetGrade: '80%',
        stream: 'STEM Foundation',
        linkedCareers: ['Biomedical Engineer', 'Renewable Energy Analyst', 'UX Researcher'],
        doctorGuidance:
          'Keep Core Mathematics through Grade 12 — it preserves eligibility for both Engineering and BSc/HealthTech degrees.',
        priority: 'essential',
      },
      {
        id: 'subj-phys',
        subject: 'Physical Sciences',
        currentGrade: '72%',
        targetGrade: '76%',
        stream: 'STEM Foundation',
        linkedCareers: ['Biomedical Engineer', 'Renewable Energy Analyst'],
        doctorGuidance:
          'Focus on electricity & circuits in Term 1; this connects directly to medical sensor prototyping.',
        priority: 'essential',
      },
      {
        id: 'subj-life',
        subject: 'Life Sciences',
        currentGrade: '81%',
        targetGrade: '84%',
        stream: 'Bio-Human Systems',
        linkedCareers: ['Biomedical Engineer', 'UX Researcher'],
        doctorGuidance:
          'Already a clear strength! Leverage human physiology units for your wearable assistive project.',
        priority: 'high_value',
      },
      {
        id: 'subj-design',
        subject: 'Visual Arts / Design',
        currentGrade: '84%',
        targetGrade: '85%',
        stream: 'Creative & Human-Centered',
        linkedCareers: ['UX Researcher', 'Biomedical Engineer', 'Game Narrative Designer'],
        doctorGuidance:
          'Do not drop Design! Visual prototyping sets biomedical and UX portfolios apart from purely theoretical peers.',
        priority: 'high_value',
      },
    ],
    growthPlanModules: [
      {
        id: 'mod-m1',
        monthNumber: 1,
        quarter: 'Q1: Foundation',
        title: 'How Biomedical Engineers Think: Empathy Meets Hardware',
        type: 'video',
        careerTag: 'Biomedical Engineer',
        description:
          '15-minute clinical studio walkthrough showing how engineers observe hospital workflows before touching CAD.',
        estimatedMinutes: 20,
        xpReward: 100,
        status: 'completed',
        dueLabel: 'Month 1 · Done',
      },
      {
        id: 'mod-m2',
        monthNumber: 2,
        quarter: 'Q1: Foundation',
        title: 'Subject Lock-In Readiness Check & Career Myth Quiz',
        type: 'quiz',
        careerTag: 'Core Navigation',
        description:
          '10-question diagnostic quiz separating real university entry rules from high school rumors.',
        estimatedMinutes: 15,
        xpReward: 120,
        status: 'completed',
        dueLabel: 'Month 2 · Done',
      },
      {
        id: 'mod-m3',
        monthNumber: 3,
        quarter: 'Q1: Foundation',
        title: 'Reflection Log: Where Science & Empathy Overlap for Me',
        type: 'reflection_log',
        careerTag: 'Emotional Clarity',
        description:
          'Guided journal prompt unpacking your first micro-tasks and tracking changes in decision anxiety.',
        estimatedMinutes: 20,
        xpReward: 110,
        status: 'completed',
        dueLabel: 'Month 3 · Done',
      },
      {
        id: 'mod-m4',
        monthNumber: 4,
        quarter: 'Q2: Exploration',
        title: 'UX Research Basics: Observing Users Without Leading Them',
        type: 'video',
        careerTag: 'UX Researcher',
        description:
          'Learn the 5-Why interview technique and how clinical empathy improves medical and consumer apps.',
        estimatedMinutes: 22,
        xpReward: 120,
        status: 'completed',
        dueLabel: 'Month 4 · Done',
      },
      {
        id: 'mod-m5',
        monthNumber: 5,
        quarter: 'Q2: Exploration',
        title: 'Side Project: Ergonomic Assistive Grip Prototype (v1)',
        type: 'side_project',
        careerTag: 'Biomedical Engineer',
        description:
          'Interview one person with hand strain or sports soreness and sculpt/3D-design an adaptive grip.',
        estimatedMinutes: 90,
        xpReward: 250,
        status: 'completed',
        dueLabel: 'Month 5 · Done',
      },
      {
        id: 'mod-m6',
        monthNumber: 6,
        quarter: 'Q2: Exploration',
        title: 'Mid-Year Pulse: Testing My Top 2 Career Hypotheses',
        type: 'reflection_log',
        careerTag: 'Core Navigation',
        description:
          'Compare energy levels during hardware prototyping vs. user interviewing.',
        estimatedMinutes: 25,
        xpReward: 130,
        status: 'completed',
        dueLabel: 'Month 6 · Done',
      },
      {
        id: 'mod-m7',
        monthNumber: 7,
        quarter: 'Q3: Skill Building',
        title: 'Sensors & Signals 101: Reading Pulse Data Cleanly',
        type: 'video',
        careerTag: 'Biomedical Engineer',
        description:
          'Understand noise filtering and simple Arduino optical pulse readings in plain language.',
        estimatedMinutes: 28,
        xpReward: 140,
        status: 'in_progress',
        dueLabel: 'Month 7 · Active',
      },
      {
        id: 'mod-m8',
        monthNumber: 8,
        quarter: 'Q3: Skill Building',
        title: 'Usability Testing & Bias Check Quiz',
        type: 'quiz',
        careerTag: 'UX Researcher',
        description:
          'Spot leading questions and small-sample pitfalls in 8 real-world student scenarios.',
        estimatedMinutes: 18,
        xpReward: 130,
        status: 'in_progress',
        dueLabel: 'Month 8 · Active',
      },
      {
        id: 'mod-m9',
        monthNumber: 9,
        quarter: 'Q3: Skill Building',
        title: 'Side Project: Calm-UI Health Companion Wireframes',
        type: 'side_project',
        careerTag: 'UX Researcher',
        description:
          'Create a 4-screen Figma/paper prototype helping teen athletes track recovery without stress.',
        estimatedMinutes: 75,
        xpReward: 240,
        status: 'not_started',
        dueLabel: 'Month 9 · Upcoming',
      },
      {
        id: 'mod-m10',
        monthNumber: 10,
        quarter: 'Q4: Portfolio & Readiness',
        title: 'Reflection Log: Pre-Grade 11 Subject Confidence Audit',
        type: 'reflection_log',
        careerTag: 'Emotional Clarity',
        description:
          'Verify academic comfort across Math, Physical Sciences, Life Sciences, and Design.',
        estimatedMinutes: 20,
        xpReward: 120,
        status: 'not_started',
        dueLabel: 'Month 10 · Upcoming',
      },
      {
        id: 'mod-m11',
        monthNumber: 11,
        quarter: 'Q4: Portfolio & Readiness',
        title: 'Side Project: Case Study Write-Up & 2-Min Demo Pitch',
        type: 'side_project',
        careerTag: 'Portfolio Capstone',
        description:
          'Package your assistive grip + health UI case study into a clean PDF & Career Toolkit card.',
        estimatedMinutes: 80,
        xpReward: 260,
        status: 'not_started',
        dueLabel: 'Month 11 · Upcoming',
      },
      {
        id: 'mod-m12',
        monthNumber: 12,
        quarter: 'Q4: Portfolio & Readiness',
        title: 'Bursary & Mentorship Readiness Assessment',
        type: 'quiz',
        careerTag: 'Graduation Readiness',
        description:
          'Final check of CV narrative, subject alignment, and early Grade 11 bursary timelines.',
        estimatedMinutes: 20,
        xpReward: 150,
        status: 'not_started',
        dueLabel: 'Month 12 · Upcoming',
      },
    ],
    roadmapMilestones: structuredClone(INITIAL_ROADMAP_MILESTONES),
  },

  checkins: {
    status: 'in_progress',
    nextScheduledSession: {
      date: '2026-12-03',
      time: '15:30 – 16:00',
      mode: 'Video Clinic',
      agendaFocus:
        'Review Arduino pulse-sensor experiment & finalize Calm-UI wireframe scope',
      bookedByLearner: true,
    },
    latestPulseCheck: {
      moodLabel: 'Grounded',
      anxiety: 6,
      confidence: 7,
      note: 'Excited about the optical pulse video lesson, slightly nervous about Term 4 Core Math Functions test.',
      submittedAt: '2026-11-24',
    },
    roadmapVersions: [
      {
        version: 'v1.0',
        date: '2026-04-08',
        author: 'Dr. Sarah Chen',
        title: 'Initial 4-Report Exploration Baseline',
        summary:
          'Prescribed 4 Career Possibility Reports and Q1 STEM + Design foundation modules.',
        activeCareerTitles: [
          'Biomedical Engineer',
          'UX Researcher',
          'Renewable Energy Analyst',
          'Game Narrative Designer',
        ],
        changeType: 'baseline',
      },
      {
        version: 'v1.1',
        date: '2026-07-16',
        author: 'Dr. Sarah Chen',
        title: 'Anxiety Reset & Micro-Block Pacing',
        summary:
          'Broke Q3 study targets into calm 25-minute blocks and added Ergonomic Grip v1 side project.',
        activeCareerTitles: ['Biomedical Engineer', 'UX Researcher'],
        changeType: 'refinement',
      },
      {
        version: 'v1.2',
        date: '2026-11-12',
        author: 'Dr. Sarah Chen',
        title: 'Dual-Track HealthTech + Calm-UI Capstone',
        summary:
          'Paired Sensors & Signals 101 with Calm-UI Health Companion wireframes to unify Biology and Design.',
        activeCareerTitles: ['Biomedical Engineer', 'UX Researcher'],
        changeType: 'course_correction',
      },
    ],
    consultations: [
      {
        id: 'chk-oct',
        monthLabel: 'November Check-In',
        date: '2026-11-12',
        durationMinutes: 30,
        sessionTitle: 'Bridging Sensors & Calm UX Design',
        mode: 'Video Clinic',
        sharedSummary:
          'Reviewed Alex’s Ergonomic Grip v1 feedback and discussed how Biomedical Engineering and UX Research reinforce each other instead of competing.',
        actionItems: [
          {
            id: 'ai-nov-1',
            text: 'Finish Sensors & Signals 101 video module before Dec 3',
            done: false,
          },
          {
            id: 'ai-nov-2',
            text: 'Log 2 practice math past-paper sessions on algebraic functions',
            done: true,
          },
        ],
        learnerReflection:
          'Seeing my Design mark actually strengthen my engineering story took a huge weight off my shoulders.',
        clinicalNotes: {
          observation:
            'Alex’s posture and vocal affect were noticeably calmer than in April. No longer frames arts vs. STEM as a binary failure risk.',
          emotionalReadout:
            'Anxiety dropped from 8 -> 6; subtle perfectionism still surfaces before Math assessments.',
          riskFlag: 'low',
          nextSessionPlan:
            'Reinforce low-stakes prototyping mindset; preview Grade 11 Math tutoring buffer with parents if Term 4 target dips below 75%.',
        },
      },
      {
        id: 'chk-sep',
        monthLabel: 'September Check-In',
        date: '2026-09-17',
        durationMinutes: 30,
        sessionTitle: 'Mid-Year Hypothesis Check & Subject Security',
        mode: 'Video Clinic',
        sharedSummary:
          'Evaluated results from the App Friction Audit and Ergonomic Grip sketches. Confirmed dual-track curriculum focus.',
        actionItems: [
          {
            id: 'ai-sep-1',
            text: 'Document 3 photos of the clay/CAD assistive grip iteration',
            done: true,
          },
          {
            id: 'ai-sep-2',
            text: 'Share Term 3 Life Sciences project brief with Dr. Sarah',
            done: true,
          },
        ],
        learnerReflection:
          'Testing the grip with my uncle who has wrist pain made science feel real for the first time.',
        clinicalNotes: {
          observation:
            'Strong intrinsic motivation spike once project had a real human beneficiary (uncle).',
          emotionalReadout:
            'Confidence jumped to 7/10 after completing first tangible artifact.',
          riskFlag: 'low',
          nextSessionPlan:
            'Introduce Biomedical + UX crossover case studies to deepen identity coherence.',
        },
      },
      {
        id: 'chk-jul',
        monthLabel: 'July Check-In',
        date: '2026-07-16',
        durationMinutes: 30,
        sessionTitle: 'De-escalating Exam Comparison Anxiety',
        mode: 'In-Person Lab',
        sharedSummary:
          'Addressed mid-year peer comparison stress and broke Term 3 study goals into calm 25-minute blocks.',
        actionItems: [
          {
            id: 'ai-jul-1',
            text: 'Use 2-minute emotional check-in before weekly study plan',
            done: true,
          },
        ],
        learnerReflection:
          'Helpful to hear that even university seniors switch specialties without wasting their subjects.',
        clinicalNotes: {
          observation:
            'Peer comparison around classmate already claiming "I am going to med school" triggered temporary spike in anxiety (7/10).',
          emotionalReadout:
            'Needs periodic normalization that Grade 10 exploration is clinically healthy.',
          riskFlag: 'watch',
          nextSessionPlan:
            'Check parent messaging at home to ensure Grade 11 subject conversation stays supportive.',
        },
      },
      {
        id: 'chk-apr',
        monthLabel: 'April Intake & Diagnosis',
        date: '2026-04-08',
        durationMinutes: 30,
        sessionTitle: 'Presenting the 4 Career Possibility Reports',
        mode: 'Video Clinic',
        sharedSummary:
          'Walked through Alex’s Emotional Mapping baseline and unveiled 4 curated possibilities instead of forcing a single lifetime choice.',
        actionItems: [
          {
            id: 'ai-apr-1',
            text: 'Complete 1 micro-task from at least two Career Reports',
            done: true,
          },
        ],
        learnerReflection:
          'Relieved I don’t have to pick one box today—having 4 real options feels exciting.',
        clinicalNotes: {
          observation:
            'Baseline intake showed high cognitive breadth paired with fear of making an irreversible Grade 11 mistake.',
          emotionalReadout:
            'Initial anxiety 8/10, confidence 4/10. Responded immediately to structured experimentation framing.',
          riskFlag: 'moderate',
          nextSessionPlan:
            'Keep early micro-tasks under 30 minutes to build quick mastery momentum.',
        },
      },
    ],
    trendHistory: [
      {
        month: 'Apr',
        anxiety: 8,
        confidence: 4,
        moodLabel: 'Uncertain',
        milestone: 'Intake & 4 Possibility Reports',
      },
      {
        month: 'May',
        anxiety: 7,
        confidence: 5,
        moodLabel: 'Curious',
        milestone: 'First UX & BioMed Micro-Tasks',
      },
      {
        month: 'Jul',
        anxiety: 7,
        confidence: 6,
        moodLabel: 'Reassured',
        milestone: 'Exam Anxiety Reset',
      },
      {
        month: 'Sep',
        anxiety: 6,
        confidence: 7,
        moodLabel: 'Engaged',
        milestone: 'Assistive Grip v1 Built',
      },
      {
        month: 'Nov',
        anxiety: 6,
        confidence: 7,
        moodLabel: 'Grounded',
        milestone: 'Dual-Track Clarity',
      },
    ],
  },

  graduation: {
    status: 'in_progress',
    readinessScore: 68,
    achievements: [
      {
        id: 'ach-1',
        title: 'Self-Awareness Pioneer',
        description: 'Completed full Clinical Intake & Emotional Mapping baseline.',
        category: 'Emotional Growth',
        unlocked: true,
        unlockedAt: '2026-04-08',
        iconName: 'HeartHandshake',
      },
      {
        id: 'ach-2',
        title: 'Multi-Path Explorer',
        description: 'Tested micro-tasks across 3 distinct Career Possibility Reports.',
        category: 'Career Discovery',
        unlocked: true,
        unlockedAt: '2026-06-19',
        iconName: 'Compass',
      },
      {
        id: 'ach-3',
        title: 'First Tangible Prototype',
        description: 'Built and user-tested the Ergonomic Assistive Grip v1.',
        category: 'Portfolio',
        unlocked: true,
        unlockedAt: '2026-09-15',
        iconName: 'Microscope',
      },
      {
        id: 'ach-4',
        title: 'Halfway Living Plan',
        description: 'Completed 6 of 12 modules in the Living Career Growth Plan.',
        category: 'Academic Mastery',
        unlocked: true,
        unlockedAt: '2026-10-28',
        iconName: 'Sparkles',
      },
      {
        id: 'ach-5',
        title: 'Capstone Storyteller',
        description: 'Publish final dual-track portfolio case study & 2-min demo.',
        category: 'Portfolio',
        unlocked: false,
        iconName: 'Award',
      },
      {
        id: 'ach-6',
        title: 'Grade 11 Launch Ready',
        description: 'Complete all 12 growth modules & Career Toolkit readiness check.',
        category: 'Academic Mastery',
        unlocked: false,
        iconName: 'Rocket',
      },
    ],
    portfolioItems: [
      {
        id: 'port-1',
        title: 'Ergonomic Assistive Pen & Utensil Grip (v1)',
        careerPath: 'Biomedical Engineer',
        artifactType: 'Physical + CAD Prototype',
        completedDate: '2026-09-14',
        summary:
          'Conducted an empathy interview with a family member experiencing wrist strain, iterated 3 grip geometries, and documented comfort gains.',
        skillsDemonstrated: ['Needfinding', 'Ergonomic Prototyping', 'Iteration Log'],
        mentorFeedback:
          'Strong clinical instinct — your observation notes directly drove the thumb-rest angle change.',
      },
      {
        id: 'port-2',
        title: 'Calm School Timetable & Friction Audit',
        careerPath: 'UX Researcher',
        artifactType: 'Usability Case Study',
        completedDate: '2026-08-03',
        summary:
          'Audited 3 confusing steps in a booking workflow and sketched a calmer student schedule card prioritizing clarity over clutter.',
        skillsDemonstrated: ['Usability Observation', 'Information Hierarchy', 'Wireframing'],
        mentorFeedback:
          'Clean visual synthesis. Great candidate to expand into your Month 9 Health Companion UI.',
      },
      {
        id: 'port-3',
        title: 'Pulse Oximeter Signal Flow Teardown',
        careerPath: 'Biomedical Engineer',
        artifactType: 'Technical Diagram',
        completedDate: '2026-05-22',
        summary:
          'Mapped how red/infrared light absorption translates into blood-oxygen readings for non-technical readers.',
        skillsDemonstrated: ['Science Communication', 'Sensor Literacy'],
        mentorFeedback:
          'Clear visual breakdown — shows you can translate dense physiology into readable diagrams.',
      },
    ],
    careerToolkit: {
      cvPreview: {
        headline:
          'Grade 10 STEM & Human-Centered Design Explorer · Aspiring Biomedical & UX Innovator',
        personalStatement:
          'Curious Grade 10 learner combining Core Mathematics, Physical & Life Sciences, and Design to build human-friendly health prototypes. Passionate about translating biological insight and user empathy into calm, practical tools.',
        education: {
          school: 'Willowridge STEM & Arts High',
          grade: 'Grade 10 (Class of 2028)',
          focusSubjects: [
            'Mathematics (Core)',
            'Physical Sciences',
            'Life Sciences',
            'Visual Arts & Design',
          ],
        },
        coreCompetencies: [
          'Human-Centered Prototyping',
          'Basic Arduino & Sensor Circuits',
          'Usability Testing & Synthesis',
          'Scientific Diagramming',
        ],
        activitiesAndAwards: [
          'School Makerspace & Arduino Club (2025–2026)',
          'Cross-Country Trail Running Squad',
          'Career Doctor Living Growth Plan — 50% Milestone Honors',
        ],
      },
      bursaryMatches: [
        {
          id: 'bur-1',
          name: 'Allan Gray Orbis Foundation Fellowship (Early Track)',
          provider: 'Allan Gray Orbis Foundation',
          field: 'Entrepreneurial STEM & Innovation',
          category: 'bursary',
          alignedCareerIds: ['career-biomed-eng', 'career-ux-researcher', 'career-renewable-analyst'],
          location: 'South Africa · National',
          awardValue: 'Full High School / University Tuition + Mentorship',
          matchPercentage: 91,
          deadline: '2027-04-30 (Prep in Grade 11)',
          eligibilityHighlight:
            'Values entrepreneurial mindset, Math/Science strength, and real-world initiative projects.',
          saved: true,
        },
        {
          id: 'bur-2',
          name: 'MedTech Future Builders Youth Grant',
          provider: 'Southern Africa BioDesign Initiative',
          field: 'Biomedical & Health Engineering',
          category: 'bursary',
          alignedCareerIds: ['career-biomed-eng', 'career-industrial-prosthetics'],
          location: 'Cape Town & Remote Hybrid',
          awardValue: 'R35,000 Hardware Lab & University Bridge Stipend',
          matchPercentage: 88,
          deadline: '2027-02-15',
          eligibilityHighlight:
            'Requires Life Sciences + Physical Sciences 75%+ and a documented assistive prototype.',
          saved: true,
        },
        {
          id: 'bur-3',
          name: 'Youth Digital Design & Research Scholarship',
          provider: 'Inclusive Tech Collective',
          field: 'UX Research & Product Design',
          category: 'bursary',
          alignedCareerIds: ['career-ux-researcher', 'career-edtech-communicator', 'career-game-narrative'],
          location: 'Johannesburg / Hybrid',
          awardValue: 'R25,000 + Summer Studio Shadowing',
          matchPercentage: 84,
          deadline: '2027-03-20',
          eligibilityHighlight:
            'Open to Grades 10–12 presenting a UX case study focused on accessibility or wellbeing.',
          saved: false,
        },
        {
          id: 'uni-1',
          name: 'BSc / BEng Biomedical Engineering Early Open Lab',
          provider: 'University of Cape Town · Health Innovation Hub',
          field: 'Biomedical Engineering & Medical Devices',
          category: 'university_program',
          alignedCareerIds: ['career-biomed-eng', 'career-clinical-data'],
          location: 'Cape Town · Grade 11/12 Pathway',
          awardValue: 'Early University Admission Guidance + Winter Lab Tour',
          matchPercentage: 92,
          deadline: '2027-06-15',
          eligibilityHighlight:
            'Requires Core Mathematics 75%+ and Physical Sciences 70%+ by Grade 11.',
          saved: true,
        },
        {
          id: 'uni-2',
          name: 'BA / BSc Human-Centered Computing & Design Track',
          provider: 'Stellenbosch & Wits Digital Arts / CS',
          field: 'UX Research & Interactive Systems',
          category: 'university_program',
          alignedCareerIds: ['career-ux-researcher', 'career-game-narrative', 'career-edtech-communicator'],
          location: 'Western Cape / Gauteng',
          awardValue: 'Portfolio + Core Math Interdisciplinary Pathway',
          matchPercentage: 87,
          deadline: '2027-07-31',
          eligibilityHighlight:
            'Combines Visual Arts/Design portfolio with English 75%+ and Core Mathematics.',
          saved: false,
        },
        {
          id: 'int-1',
          name: 'MedLab & Rehab Tech Winter Shadowing Week',
          provider: 'Groote Schuur Assistive Technology Clinic',
          field: 'Clinical Engineering & Patient Ergonomics',
          category: 'internship_gap_year',
          alignedCareerIds: ['career-biomed-eng', 'career-industrial-prosthetics'],
          location: '5-Day School Holiday Placement',
          awardValue: 'Stipend + Clinical Mentor Letter of Reference',
          matchPercentage: 90,
          deadline: '2027-05-05',
          eligibilityHighlight:
            'Ideal for Grade 11 learners with a completed assistive prototype case study.',
          saved: false,
        },
        {
          id: 'int-2',
          name: 'Youth Clean-Tech & Civic UX Summer Micro-Fellowship',
          provider: 'OpenCivic & GreenGrid Africa',
          field: 'UX Research / Renewable Systems',
          category: 'internship_gap_year',
          alignedCareerIds: ['career-ux-researcher', 'career-renewable-analyst', 'career-clinical-data'],
          location: '4-Week Virtual Gap / Holiday Sprint',
          awardValue: 'Certificate + Real-World Team Project',
          matchPercentage: 82,
          deadline: '2027-08-10',
          eligibilityHighlight:
            'Teams high schoolers with product mentors to test solar & health community apps.',
          saved: false,
        },
      ],
    },
  },
};
