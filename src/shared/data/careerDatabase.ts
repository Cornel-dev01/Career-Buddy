import { CareerPossibilityReport } from '../types/ecr';

export const CURATED_CAREER_DATABASE: CareerPossibilityReport[] = [
  {
    id: 'career-biomed-eng',
    title: 'Biomedical Engineer',
    cluster: 'HealthTech & Applied Science',
    explorationEffort: 'challenging',
    matchScore: 93,
    tagline: 'Design prosthetics, wearable diagnostics, and life-improving medical devices.',
    clinicalFitRationale:
      'Directly bridges Alex’s love for Life Sciences, Physical Sciences, and hands-on Arduino prototyping while satisfying a strong desire to help people visibly.',
    salaryBands: {
      entry: 'R420k – R560k / yr ($58k – $74k)',
      mid: 'R680k – R980k / yr ($88k – $118k)',
      senior: 'R1.1M – R1.6M+ / yr ($130k – $165k+)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+10% projected 10-year growth',
      demandLevel: 'Fast Growing',
      summary:
        'Rapid demand across wearable health monitors, affordable point-of-care diagnostics, and 3D-printed rehabilitation prosthetics.',
      trends: [
        'Low-cost wearable recovery sensors',
        '3D-printed custom orthotics & prosthetics',
        'Human-factors clinical usability testing',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'Mathematics (Core)',
        recommendedTier: '75%+ Target',
        targetGrade: '80%',
        importance: 'core',
      },
      {
        subject: 'Physical Sciences',
        recommendedTier: '75%+ Target',
        targetGrade: '78%',
        importance: 'core',
      },
      {
        subject: 'Life Sciences',
        recommendedTier: '75%+ Target',
        targetGrade: '82%',
        importance: 'recommended',
      },
      {
        subject: 'Information Technology / Robotics',
        recommendedTier: 'Elective',
        targetGrade: '75%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Morning CAD modeling of a lightweight wrist orthotic, midday lab testing of heart-rate sensor accuracy, and afternoon usability interviews with physiotherapists and patients.',
    keySkills: ['Biomechanics', 'Prototyping & CAD', 'Embedded Sensors', 'Clinical Empathy'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-bio-1',
        title: 'Deconstruct a Wearable Pulse Oximeter',
        description:
          'Watch a 12-min teardown video and sketch the signal flow from LED sensor to patient screen.',
        estimatedMinutes: 25,
        weekLabel: 'Week 1',
        status: 'completed',
        learnerReflection:
          'Surprised that red and infrared LED absorption ratios can estimate blood oxygen without needles.',
        completedAt: '2026-05-20',
      },
      {
        id: 'mt-bio-2',
        title: '3D-Grip Accessibility Challenge',
        description:
          'Prototype an ergonomic pen or utensil grip using clay or Tinkercad for someone with wrist fatigue.',
        estimatedMinutes: 45,
        weekLabel: 'Week 2',
        status: 'in_progress',
      },
      {
        id: 'mt-bio-3',
        title: 'Interview Questions for a Clinical Engineer',
        description:
          'Draft 4 thoughtful questions ahead of next month’s mentor guest Q&A.',
        estimatedMinutes: 15,
        weekLabel: 'Week 2',
        status: 'not_started',
      },
    ],
    isShortlisted: true,
    isSelectedPath: true,
  },
  {
    id: 'career-ux-researcher',
    title: 'UX Researcher',
    cluster: 'Human-Centered Technology & Psychology',
    explorationEffort: 'moderate',
    matchScore: 89,
    tagline: 'Uncover how real people think and feel so digital tools reduce friction and stress.',
    clinicalFitRationale:
      'Channels Alex’s high emotional intelligence, visual layout sketching, and curiosity about why people struggle with confusing systems.',
    salaryBands: {
      entry: 'R360k – R500k / yr ($55k – $72k)',
      mid: 'R620k – R920k / yr ($90k – $125k)',
      senior: 'R1.05M – R1.55M / yr ($135k – $175k)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+14% projected 10-year growth',
      demandLevel: 'High Demand',
      summary:
        'Healthcare portals, EdTech platforms, and AI products urgently need researchers who understand real human behavior and accessibility.',
      trends: [
        'Digital health & teen wellbeing interfaces',
        'AI interaction & trust research',
        'Inclusive & accessible design audits',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'English Home Language',
        recommendedTier: '75%+ Target',
        targetGrade: '80%',
        importance: 'core',
      },
      {
        subject: 'Mathematics (Core)',
        recommendedTier: 'Core Math preferred for Tech degrees',
        targetGrade: '72%',
        importance: 'core',
      },
      {
        subject: 'Visual Arts & Design',
        recommendedTier: 'Elective',
        targetGrade: '80%',
        importance: 'recommended',
      },
      {
        subject: 'Life Sciences (Biology)',
        recommendedTier: 'Helpful Behavioral Foundation',
        targetGrade: '75%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Facilitating 30-minute student usability tests on a health app, tagging recurring confusion patterns on a synthesis board, and presenting wireframes with product designers.',
    keySkills: ['Qualitative Interviewing', 'Usability Testing', 'Journey Mapping', 'Synthesis'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-ux-1',
        title: 'Watch a 12-min UX Design Documentary & Log 3 Takeaways',
        description:
          'Observe how designers spot hidden friction in everyday products and log 3 takeaways.',
        estimatedMinutes: 20,
        weekLabel: 'Week 1',
        status: 'completed',
        learnerReflection:
          'Good design feels invisible—when users blame themselves, it is usually a layout problem.',
        completedAt: '2026-06-04',
      },
      {
        id: 'mt-ux-2',
        title: 'Redesign a School Timetable Card',
        description:
          'Sketch a calmer mobile layout that lowers Monday morning overwhelm.',
        estimatedMinutes: 35,
        weekLabel: 'Week 2',
        status: 'completed',
        learnerReflection:
          'Color-coding only the next 2 classes reduced clutter compared to showing the full week at once.',
        completedAt: '2026-06-14',
      },
    ],
    isShortlisted: true,
    isSelectedPath: true,
  },
  {
    id: 'career-renewable-analyst',
    title: 'Renewable Energy Analyst',
    cluster: 'Climate Systems & Quantitative Strategy',
    explorationEffort: 'challenging',
    matchScore: 81,
    tagline: 'Model solar, wind, and battery microgrids to power communities cleanly and reliably.',
    clinicalFitRationale:
      'Matches Alex’s Physical Sciences strength and outdoor trail-running appreciation for nature, offering a structured systems-modeling path.',
    salaryBands: {
      entry: 'R390k – R520k / yr ($56k – $70k)',
      mid: 'R650k – R940k / yr ($85k – $115k)',
      senior: 'R1.0M – R1.45M / yr ($120k – $155k)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+18% projected 10-year growth',
      demandLevel: 'High Demand',
      summary:
        'Grid transition, solar-battery microgrids, and municipal energy resilience are creating sustained analyst openings locally and globally.',
      trends: [
        'Community solar + battery storage sizing',
        'Smart grid load forecasting',
        'Clean energy access for schools & clinics',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'Mathematics (Core)',
        recommendedTier: '75%+ Target',
        targetGrade: '78%',
        importance: 'core',
      },
      {
        subject: 'Physical Sciences',
        recommendedTier: '75%+ Target',
        targetGrade: '75%',
        importance: 'core',
      },
      {
        subject: 'Geography',
        recommendedTier: 'Spatial & Climate Context',
        targetGrade: '75%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Analyzing school rooftop solar generation curves, estimating battery storage payback for a rural clinic, and writing concise feasibility briefs for engineers.',
    keySkills: ['Energy Modeling', 'Spreadsheet Analytics', 'Environmental Systems', 'Data Storytelling'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-ren-1',
        title: 'Calculate Your Home Peak Wattage',
        description:
          'Log 5 household appliances and estimate how large a solar battery would cover an evening.',
        estimatedMinutes: 30,
        weekLabel: 'Week 1',
        status: 'not_started',
      },
      {
        id: 'mt-ren-2',
        title: 'Compare Solar vs Wind Capacity Factors',
        description:
          'Review two regional clean-energy charts and note why storage matters.',
        estimatedMinutes: 15,
        weekLabel: 'Week 2',
        status: 'not_started',
      },
    ],
    isShortlisted: false,
    isSelectedPath: false,
  },
  {
    id: 'career-game-narrative',
    title: 'Game Narrative Designer',
    cluster: 'Interactive Media & Storytelling',
    explorationEffort: 'moderate',
    matchScore: 78,
    tagline: 'Craft branching stories, dialogue systems, and world lore that respond to player agency.',
    clinicalFitRationale:
      'Honors Alex’s comic storyboarding and love for indie narrative games, while testing whether creative writing feels sustainable as a primary career or enriching side discipline.',
    salaryBands: {
      entry: 'R280k – R410k / yr ($48k – $64k)',
      mid: 'R490k – R760k / yr ($74k – $102k)',
      senior: 'R820k – R1.25M / yr ($108k – $145k)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+9% projected 10-year growth',
      demandLevel: 'Emerging Niche',
      summary:
        'Independent studios, serious health/education games, and interactive simulations increasingly hire narrative designers who understand systems.',
      trends: [
        'Cozy & empathetic indie storytelling',
        'Serious games for youth mental health',
        'Branching state-machine dialogue tools',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'English Home Language',
        recommendedTier: '80%+ Target',
        targetGrade: '82%',
        importance: 'core',
      },
      {
        subject: 'Visual Arts & Design',
        recommendedTier: 'Story & Visual Craft',
        targetGrade: '78%',
        importance: 'recommended',
      },
      {
        subject: 'Information Technology / Robotics',
        recommendedTier: 'Scripting & Twine Logic',
        targetGrade: '72%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Mapping branching dialogue trees in Twine, collaborating with level designers so environmental props tell a story without heavy text, and playtesting emotional pacing.',
    keySkills: ['Branching Narrative', 'Player Empathy', 'Worldbuilding', 'Interactive Scripting'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-game-1',
        title: 'Build a 5-Node Twine Choice Scene',
        description:
          'Write a short hospital-robot encounter where two dialogue choices shift trust.',
        estimatedMinutes: 40,
        weekLabel: 'Week 1',
        status: 'completed',
        learnerReflection:
          'Loved seeing how one empathetic choice changes the whole mood of the scene.',
        completedAt: '2026-06-22',
      },
      {
        id: 'mt-game-2',
        title: 'Analyze Silent Storytelling in Indie Games',
        description:
          'Record 3 ways a favorite game teaches rules visually with zero tutorial text.',
        estimatedMinutes: 20,
        weekLabel: 'Week 2',
        status: 'not_started',
      },
    ],
    isShortlisted: false,
    isSelectedPath: false,
  },
  {
    id: 'career-industrial-prosthetics',
    title: 'Industrial & Assistive Product Designer',
    cluster: 'Physical Product & Bio-Design',
    explorationEffort: 'moderate',
    matchScore: 86,
    tagline: 'Shape everyday ergonomic tools, adaptive sports gear, and calming physical hardware.',
    clinicalFitRationale:
      'Combines Alex’s love for sketching, trail running, and tactile hardware prototyping without forcing pure lab-coat theoretical work.',
    salaryBands: {
      entry: 'R340k – R470k / yr ($52k – $68k)',
      mid: 'R580k – R860k / yr ($80k – $110k)',
      senior: 'R920k – R1.35M / yr ($115k – $150k)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+11% projected 10-year growth',
      demandLevel: 'Fast Growing',
      summary:
        'Aging populations, adaptive sports, and wearable hardware startups are driving demand for human-centered industrial designers.',
      trends: [
        'Sustainable bio-polymers & lightweight fabrics',
        'Adaptive sports & mobility hardware',
        'Rapid 3D-printed iterative prototyping',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'Visual Arts & Design',
        recommendedTier: 'Portfolio Subject',
        targetGrade: '80%',
        importance: 'core',
      },
      {
        subject: 'Mathematics (Core)',
        recommendedTier: '70%+ Target',
        targetGrade: '74%',
        importance: 'core',
      },
      {
        subject: 'Physical Sciences',
        recommendedTier: 'Materials & Mechanics',
        targetGrade: '72%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Sketching 12 thumbnail silhouettes for an adaptive running brace, sanding foam test models in the workshop, and measuring comfort feedback with athletes.',
    keySkills: ['Industrial Sketching', 'Ergonomics', 'CAD & 3D Printing', 'User Testing'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-ind-1',
        title: 'Ergonomic Study of 3 Everyday Objects',
        description:
          'Sketch 3 objects in your backpack and annotate one small grip improvement on each.',
        estimatedMinutes: 25,
        weekLabel: 'Week 1',
        status: 'not_started',
      },
    ],
    isShortlisted: false,
    isSelectedPath: false,
  },
  {
    id: 'career-clinical-data',
    title: 'Health & Clinical Data Scientist',
    cluster: 'Bio-Statistics & Digital Health',
    explorationEffort: 'challenging',
    matchScore: 76,
    tagline: 'Turn wearable and clinic health data into early-warning insights that help doctors.',
    clinicalFitRationale:
      'A strong quantitative option if Alex discovers a deeper appetite for Mathematics and Python data exploration alongside Biology.',
    salaryBands: {
      entry: 'R450k – R600k / yr ($65k – $82k)',
      mid: 'R750k – R1.1M / yr ($98k – $135k)',
      senior: 'R1.2M – R1.75M / yr ($140k – $185k)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+22% projected 10-year growth',
      demandLevel: 'High Demand',
      summary:
        'One of the fastest-growing health careers globally as hospitals adopt predictive analytics and sensor monitoring.',
      trends: [
        'Preventive health & sports recovery analytics',
        'Ethical & explainable medical AI',
        'Public health trend dashboards',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'Mathematics (Core)',
        recommendedTier: '80%+ Target',
        targetGrade: '82%',
        importance: 'core',
      },
      {
        subject: 'Information Technology / Robotics',
        recommendedTier: 'Python / Logic',
        targetGrade: '78%',
        importance: 'core',
      },
      {
        subject: 'Life Sciences (Biology)',
        recommendedTier: 'Domain Literacy',
        targetGrade: '75%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Cleaning anonymized heart-rate recovery datasets, plotting clear visual charts for clinicians, and validating whether an algorithm works fairly across age groups.',
    keySkills: ['Statistical Thinking', 'Data Visualization', 'Python/SQL', 'Bio-Ethics'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-cds-1',
        title: 'Track & Graph 5 Days of Resting Heart Rate',
        description:
          'Record your morning pulse vs. sleep hours for 5 days and spot one visual trend.',
        estimatedMinutes: 20,
        weekLabel: 'Week 1',
        status: 'not_started',
      },
    ],
    isShortlisted: false,
    isSelectedPath: false,
  },
  {
    id: 'career-edtech-communicator',
    title: 'Science Communicator & EdTech Designer',
    cluster: 'Visual Learning & Public Science',
    explorationEffort: 'moderate',
    matchScore: 80,
    tagline: 'Transform complex biology and physics concepts into interactive visual stories.',
    clinicalFitRationale:
      'Taps directly into Alex’s comic storyboarding, dislike of dry memorization, and talent for making systems visual.',
    salaryBands: {
      entry: 'R310k – R430k / yr ($48k – $64k)',
      mid: 'R520k – R790k / yr ($75k – $105k)',
      senior: 'R840k – R1.2M / yr ($108k – $142k)',
      currencyNote: 'Local ZAR & Global USD benchmarks',
    },
    industryOutlook: {
      growthRate: '+12% projected 10-year growth',
      demandLevel: 'Fast Growing',
      summary:
        'Interactive science platforms, medical museums, and biotech companies rely on visual communicators to make science accessible.',
      trends: [
        'Interactive web simulations & animations',
        'Patient-friendly medical explainers',
        'Visual STEM learning tools for teens',
      ],
    },
    requiredHighSchoolSubjects: [
      {
        subject: 'Life Sciences (Biology)',
        recommendedTier: '75%+ Target',
        targetGrade: '78%',
        importance: 'core',
      },
      {
        subject: 'Visual Arts & Design',
        recommendedTier: 'Visual Storytelling',
        targetGrade: '80%',
        importance: 'core',
      },
      {
        subject: 'English Home Language',
        recommendedTier: 'Clear Writing',
        targetGrade: '78%',
        importance: 'recommended',
      },
    ],
    dayInTheLifeSummary:
      'Storyboarding a 3-minute animated explainer on how neural signals travel, interviewing a biologist for accuracy, and testing comprehension with Grade 9 students.',
    keySkills: ['Visual Storyboarding', 'Scientific Literacy', 'Scriptwriting', 'Learning Design'],
    assignedExplorationMicroTasks: [
      {
        id: 'mt-edt-1',
        title: 'Draw a 4-Panel Comic Explaining Osmosis or Circuits',
        description:
          'Turn a textbook diagram you found confusing into a clear 4-panel visual story.',
        estimatedMinutes: 30,
        weekLabel: 'Week 1',
        status: 'not_started',
      },
    ],
    isShortlisted: false,
    isSelectedPath: false,
  },
];
