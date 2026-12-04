import { Competency, ProgramModule, StudentNote, ResearchPaper, SchoolCohort, StudentProfile } from '../types';

export const COMPETENCIES: Competency[] = [
  {
    id: 'communication-articulation',
    name: 'Communication & Articulation',
    shortName: 'Communication',
    tagline: 'Translating complex thought into clear, persuasive, human expression.',
    description: 'Going beyond grammar tests and essay prompts to master the art of verbal poise, concise structuring, nuanced active listening, and audience awareness in high-stakes human environments.',
    realWorldChallenge: 'Presenting a proposal to a skeptical room, defending an idea without defensiveness, and clarifying ambiguous instructions.',
    academicBridge: 'Language exams test syntax and memory; Skilvyn develops persuasive conviction, vocal confidence, and real-time articulation.',
    coreSkills: ['Concise Thesis Framing', 'Impromptu Speaking & Poise', 'Non-Verbal Congruence', 'Active De-escalation', 'Audience Empathy'],
    sampleTopics: ['Structuring 2-Minute Pitches', 'Disagreeing Agreeably in Meetings', 'Writing Executive Summaries', 'Moderating Group Debates'],
    iconName: 'MessageSquare',
    accentColor: '#3B82F6',
  },
  {
    id: 'critical-thinking-logic',
    name: 'Critical Thinking & Logic',
    shortName: 'Critical Thinking',
    tagline: 'Navigating ambiguity when there is no predetermined answer key.',
    description: 'Equipping students to dissect cognitive biases, verify causal chains, identify logical fallacies, and make sound decisions in complex scenarios with incomplete information.',
    realWorldChallenge: 'Evaluating conflicting news reports, detecting statistical manipulation, and deciding between two imperfect tradeoffs.',
    academicBridge: 'Science and Math exams test step-by-step memorization; Skilvyn tests unstructured problem deconstruction and bias detection.',
    coreSkills: ['First-Principles Deconstruction', 'Fallacy Detection', 'Probabilistic Thinking', 'Trade-off Matrix Analysis', 'Cognitive Bias Auditing'],
    sampleTopics: ['Correlation vs. Causation in Daily Media', 'Second-Order Thinking in Policy', 'Constructing Syllogisms', 'Root Cause Tree Mapping'],
    iconName: 'Compass',
    accentColor: '#60A5FA',
  },
  {
    id: 'financial-literacy-wisdom',
    name: 'Financial Literacy & Wisdom',
    shortName: 'Financial Wisdom',
    tagline: 'Demystifying the mechanics of capital, value creation, and long-term stewardship.',
    description: 'Moving beyond theoretical arithmetic to understand compounding growth, cash flow mechanics, risk assessment, debt hazards, budget allocation, and the psychology of spending.',
    realWorldChallenge: 'Managing student cash flow, understanding taxation slips, evaluating contract terms, and resisting impulsive consumer psychology.',
    academicBridge: 'Math classes teach abstract interest equations; Skilvyn teaches real budgeting systems, inflationary erosion, and emotional impulse regulation.',
    coreSkills: ['Cash Flow Architecture', 'Risk-Adjusted Decision Making', 'Compound Growth Intuition', 'Understanding Taxes & Contracts', 'Behavioral Spending Audits'],
    sampleTopics: ['Building a Zero-Based Personal Ledger', 'The Real Cost of Consumer Debt', 'Index Investing Fundamentals', 'Negotiating Fair Remuneration'],
    iconName: 'Coins',
    accentColor: '#D4AF37',
  },
  {
    id: 'applied-research-inquiry',
    name: 'Applied Research & Inquiry',
    shortName: 'Applied Inquiry',
    tagline: 'Formulating precise questions and extracting truth from information chaos.',
    description: 'Teaching young minds how to interrogate primary sources, conduct structured interviews, synthesize disparate datasets, and detect algorithmic echo chambers.',
    realWorldChallenge: 'Finding reliable answers when search engines return conflicting sponsored results and AI summaries hallucinate.',
    academicBridge: 'History tests memorized dates; Skilvyn teaches source triangulation, cross-referencing corroboration, and data skepticism.',
    coreSkills: ['Primary Source Triangulation', 'Structured Field Interviews', 'Boolean & Archive Excavation', 'Literature Synthesis', 'Data Hygiene'],
    sampleTopics: ['Fact-Checking Viral Claims', 'Designing Unbiased Survey Instruments', 'Synthesizing 10 Sources into 1 Page', 'Reading Academic Abstracts'],
    iconName: 'Search',
    accentColor: '#38BDF8',
  },
  {
    id: 'leadership-teamwork',
    name: 'Leadership & Teamwork',
    shortName: 'Leadership',
    tagline: 'Orchestrating diverse strengths toward a shared, meaningful outcome.',
    description: 'Fostering the maturity to delegate with clarity, hold peers accountable with kindness, manage interpersonal friction, and lead through service rather than title.',
    realWorldChallenge: 'Leading a peer group where no one is obligated to follow you, resolving conflicting priorities, and delivering on deadlines.',
    academicBridge: 'Traditional group projects often leave one student doing all the work; Skilvyn establishes clear role agreements, peer retro protocols, and distributed ownership.',
    coreSkills: ['RACI Responsibility Mapping', 'Psychological Safety Cultivation', 'Constructive Feedback Delivery', 'Conflict Resolution Frameworks', 'Delegation Clarity'],
    sampleTopics: ['Running a 15-Minute Daily Standup', 'The 4-Step Nonviolent Critique', 'Mapping Team Complementary Strengths', 'Conducting Project Post-Mortems'],
    iconName: 'Users',
    accentColor: '#818CF8',
  },
  {
    id: 'digital-technology-literacy',
    name: 'Digital & Technology Literacy',
    shortName: 'Digital Agency',
    tagline: 'Wielding modern computational tools with ethical mastery and creative agency.',
    description: 'Transforming passive consumers of algorithms into deliberate creators who understand digital privacy, data footprints, automation ethics, and generative tools as cognitive prosthetics.',
    realWorldChallenge: 'Protecting personal digital identity, managing screen attention deliberate limits, and orchestrating digital tools without cognitive dependence.',
    academicBridge: 'Computer science classes focus on syntax rote learning; Skilvyn covers data architecture, workflow automation, privacy hygiene, and ethical technological stewardship.',
    coreSkills: ['Digital Footprint Auditing', 'Workflow Automation Logic', 'Prompt Engineering Precision', 'Cybersecurity Hygiene', 'Attention Economy Defense'],
    sampleTopics: ['Auditing Your Digital Identity', 'Constructing Personal Automation Pipelines', 'Evaluating Generative AI Truthfulness', 'Encryption & Personal Security'],
    iconName: 'Cpu',
    accentColor: '#93C5FD',
  },
];

export const PROGRAM_MODULES: ProgramModule[] = [
  {
    id: 'articulation-mastery',
    title: 'Executive Articulation & Public Poise',
    level: 'Intermediate (Grades 9–10)',
    competencyId: 'communication-articulation',
    summary: 'A structured 8-week immersion into concise spoken reasoning, vocal projection, impromptu structured answers (PREP method), and delivering presentations without reliance on slide reading.',
    durationWeeks: 8,
    learningOutcomes: [
      'Master the Point-Reason-Example-Point (PREP) structure under 60 seconds pressure',
      'Deliver complex academic insights to non-specialist audiences with clarity',
      'Neutralize public speaking anxiety through physiological self-regulation techniques'
    ],
    practicalProjects: [
      'The 3-Minute Research Briefing: Presenting a science topic to a mock town hall',
      'The Impromptu Clarification Challenge: Answering unannounced ambiguous questions on stage'
    ],
    sampleNotesCount: 12
  },
  {
    id: 'first-principles-reasoning',
    title: 'First-Principles Thinking & Ambiguity Navigation',
    level: 'Advanced (Grades 11–12)',
    competencyId: 'critical-thinking-logic',
    summary: 'Moving beyond memorized textbook equations to deconstruct real problems into their fundamental truths, identifying hidden assumptions and validating hypotheses through empirical logic.',
    durationWeeks: 10,
    learningOutcomes: [
      'Differentiate between deductive validity, inductive strength, and rhetorical persuasion',
      'Construct second-order decision trees assessing unintended systemic consequences',
      'Perform cognitive bias audits on peer proposals and media narratives'
    ],
    practicalProjects: [
      'The Policy Dilemma Case Study: Balancing municipal water rationing with industrial output',
      'Fallacy Forensic Report: Dissecting 5 corporate advertisements for deceptive statistical framing'
    ],
    sampleNotesCount: 14
  },
  {
    id: 'applied-financial-mechanics',
    title: 'Personal Capital Architecture & Real Economics',
    level: 'Intermediate (Grades 9–10)',
    competencyId: 'financial-literacy-wisdom',
    summary: 'Hands-on simulation of cash flows, personal budgeting, the mathematics of compounding interest over decades, evaluating debt instruments, and understanding the purchasing power of money.',
    durationWeeks: 6,
    learningOutcomes: [
      'Construct a resilient personal balance sheet and 50/30/20 cash allocation model',
      'Calculate the true multi-year cost of consumer loans versus equity preservation',
      'Understand inflation indices and real return metrics across asset classes'
    ],
    practicalProjects: [
      'The First Apartment Budget Simulation: Factoring utilities, deposits, groceries, and buffer funds',
      'The 40-Year Compounding Model: Comparing early disciplined investing against delayed lump sums'
    ],
    sampleNotesCount: 10
  },
  {
    id: 'source-triangulation-inquiry',
    title: 'Information Verification & Applied Field Inquiry',
    level: 'Foundational (Grades 6–8)',
    competencyId: 'applied-research-inquiry',
    summary: 'Training young students to question internet search results, cross-verify claims across multiple independent archives, conduct respectful community interviews, and organize field notes.',
    durationWeeks: 6,
    learningOutcomes: [
      'Identify sponsored bias, author conflict of interest, and publisher affiliations',
      'Conduct a structured 10-minute field interview with open-ended diagnostic questioning',
      'Synthesize conflicting qualitative viewpoints into a neutral synthesis brief'
    ],
    practicalProjects: [
      'Local History Investigation: Reconstructing a neighborhood event using 3 distinct archival sources',
      'The Fact-Checker Dossier: Verifying 3 viral social media claims with peer-reviewed research'
    ],
    sampleNotesCount: 8
  },
  {
    id: 'collaborative-orchestration',
    title: 'Distributed Teamwork & Project Stewardship',
    level: 'Intermediate (Grades 9–10)',
    competencyId: 'leadership-teamwork',
    summary: 'Eliminating the classic frustration of uneven group projects through explicit role contracts, agile sprint standups, constructive feedback rubrics, and shared accountability protocols.',
    durationWeeks: 8,
    learningOutcomes: [
      'Design clear RACI responsibility matrices for team deliverables',
      'Facilitate effective 15-minute group retrospectives using the "Start, Stop, Continue" framework',
      'Deliver constructive feedback focused on behavioral evidence rather than personal attributes'
    ],
    practicalProjects: [
      'The School Initiative Sprint: Designing and executing a student campaign with distributed tasks',
      'Crisis Simulation: Re-allocating team responsibilities when an essential member is unavailable'
    ],
    sampleNotesCount: 11
  },
  {
    id: 'ethical-digital-agency',
    title: 'Digital Footprint, Privacy & Computational Agency',
    level: 'Foundational (Grades 6–8)',
    competencyId: 'digital-technology-literacy',
    summary: 'Instilling lifelong habits of data privacy hygiene, algorithmic awareness, intentional screen focus, and creative tool utilization rather than passive digital consumption.',
    durationWeeks: 6,
    learningOutcomes: [
      'Audit personal app permissions, tracking telemetry, and digital behavioral breadcrumbs',
      'Implement multi-factor authentication hygiene and password manager vaults',
      'Craft precise prompt logic for generative cognitive assistants without unquestioning acceptance'
    ],
    practicalProjects: [
      'Personal Privacy Audit: Mapping where personal data resides across current device ecosystems',
      'Attention Architecture Plan: Designing a customized distraction-free device environment'
    ],
    sampleNotesCount: 9
  }
];

export const STUDENT_NOTES: StudentNote[] = [
  {
    id: 'note-prep-framework',
    title: 'The PREP Framework for Real-Time Articulation',
    competencyId: 'communication-articulation',
    gradeLevel: 'Grade 9–10',
    readTime: '6 min read',
    lastUpdated: 'Updated this week',
    summary: 'How to structure clear, confident answers in 30 seconds when asked an unexpected question in a meeting, presentation, or discussion.',
    isAssigned: true,
    isRead: false,
    content: {
      coreConcept: 'In conventional oral exams, students often ramble while trying to remember facts. In the real world, clarity and conciseness create immediate trust. The PREP framework (Point, Reason, Example, Point) creates an instant mental spine for your thoughts.',
      whyAcademicsArentEnough: 'School essays reward length and vocabulary density. Professional environments reward brevity and structured insight. If you cannot explain your main point in the first 10 seconds, your listener will disconnect.',
      realWorldScenario: 'You are in a project review and someone asks: "Why should we spend our budget on a local field study instead of an online survey?" Instead of saying "Um, because field studies are really cool and we can see people...", you use PREP.',
      practicalFramework: [
        {
          step: 1,
          name: 'Point (P)',
          description: 'State your bottom-line conclusion in one clear sentence without qualifiers.'
        },
        {
          step: 2,
          name: 'Reason (R)',
          description: 'Provide the single strongest rationale that supports your conclusion.'
        },
        {
          step: 3,
          name: 'Example (E)',
          description: 'Give a concrete, tangible observation, data point, or brief mini-story.'
        },
        {
          step: 4,
          name: 'Point Reiteration (P)',
          description: 'Restate your core recommendation with forward-looking momentum.'
        }
      ],
      exercisePrompt: 'Pick a current school topic (e.g. "Should homework be replaced with project labs?"). Record a 60-second voice note using PREP. Notice how ending with a strong restated Point prevents awkward trailing off.',
      reflectionQuestion: 'When was the last time you rambled in front of a teacher or peer group? What caused you to lose structure?'
    }
  },
  {
    id: 'note-first-principles',
    title: 'Dissecting Assumptions with First-Principles Reasoning',
    competencyId: 'critical-thinking-logic',
    gradeLevel: 'Grade 10–12',
    readTime: '8 min read',
    lastUpdated: 'Assigned for Term 2',
    summary: 'Breaking complex problems down to their most fundamental, unquestionable truths and reasoning upward from there.',
    isAssigned: true,
    isRead: true,
    content: {
      coreConcept: 'Reasoning by analogy means copying what others do with slight variations. First-principles reasoning strips away convention, identifies the irreducible physical or logical constraints, and builds novel solutions from the ground up.',
      whyAcademicsArentEnough: 'Textbook problems have predetermined steps: standard exercises assume one method to reach one fixed outcome. Real-world challenges rarely specify the method, and standard practices often carry obsolete baggage.',
      realWorldScenario: 'Your school club wants to organize a charity book drive, but everyone says: "We must rent a truck and print 500 paper posters because that is how last year\'s team did it." A first-principles approach asks: What is the true objective? (Collecting books). What are the true physical constraints? (Storage and transport). Can we achieve this without the poster and truck cost?',
      practicalFramework: [
        {
          step: 1,
          name: 'Identify the Underlying Assumption',
          description: 'Write down what everyone assumes "must" be done to solve this problem.'
        },
        {
          step: 2,
          name: 'Deconstruct to Fundamental Realities',
          description: 'Ask: What do we know to be indisputably true? What is purely historical habit?'
        },
        {
          step: 3,
          name: 'Synthesize a Bottom-Up Path',
          description: 'Assemble a solution using only the essential truths without relying on precedent.'
        }
      ],
      exercisePrompt: 'Take a daily school routine that feels inefficient (e.g., student council voting or cafeteria queueing). List 3 assumptions that cause the friction. Draft an alternative using first-principles constraints.',
      reflectionQuestion: 'Where in your academic life are you following methods simply because "that is how it is always done"?'
    }
  },
  {
    id: 'note-cashflow-architecture',
    title: 'The Psychology of Money & Cash Flow Architecture',
    competencyId: 'financial-literacy-wisdom',
    gradeLevel: 'Grade 9–12',
    readTime: '7 min read',
    lastUpdated: 'Recommended',
    summary: 'Understanding cash flow mechanics, automated savings barriers, and emotional purchasing triggers before you earn your first real income.',
    isAssigned: false,
    isRead: false,
    content: {
      coreConcept: 'Financial peace is not determined by how much you earn, but by the gap between what you produce and what you consume. Creating automated structural barriers against impulse spending is far more effective than relying on willpower.',
      whyAcademicsArentEnough: 'Mathematics teaches you how to calculate interest on $10,000. It does not teach you the psychological dopamine loop of social comparison, micro-transactions, or the invisible erosion of recurring digital subscriptions.',
      realWorldScenario: 'You receive your first stipend or allowance of $200. Without a system, it vanishes across 14 small purchases within 10 days, leaving you with zero savings and no clear memory of where the funds went.',
      practicalFramework: [
        {
          step: 1,
          name: 'The 24-Hour Cooling Rule',
          description: 'For any non-essential purchase over $30, enforce an obligatory 24-hour waiting buffer.'
        },
        {
          step: 2,
          name: 'Pay Yourself First (50/30/20 Baseline)',
          description: 'Immediately route 20% to an untouchable reserve before budgeting for daily living.'
        },
        {
          step: 3,
          name: 'Subscription Audit Protocol',
          description: 'Review monthly bank statements quarterly to cancel dormant recurring charges.'
        }
      ],
      exercisePrompt: 'Track every transaction you make over the next 7 days in a simple two-column notebook: Need vs. Impulse. Calculate the percentage of funds driven by transient emotional states.',
      reflectionQuestion: 'What is one purchase you made in the last 6 months that you regretted within 48 hours?'
    }
  },
  {
    id: 'note-constructive-feedback',
    title: 'Delivering Constructive Feedback Without Ruining Relationships',
    competencyId: 'leadership-teamwork',
    gradeLevel: 'Grade 8–12',
    readTime: '5 min read',
    lastUpdated: 'Assigned for Term 2',
    summary: 'The 4-step framework for addressing non-performance in team projects while maintaining mutual respect and psychological safety.',
    isAssigned: true,
    isRead: false,
    content: {
      coreConcept: 'Criticism attacks character ("You are being lazy"). Feedback describes observable behavior and measurable impact ("When the slides were not submitted by 8 PM, the team could not rehearse before the presentation").',
      whyAcademicsArentEnough: 'Schools evaluate individual output. In professional organizations, 90% of outcomes depend on coordinating with peers and correcting course collaboratively without personal drama.',
      realWorldScenario: 'A teammate missed their assigned research deadline for the second time in a week. You need the work completed by tomorrow morning.',
      practicalFramework: [
        {
          step: 1,
          name: 'Observable Fact',
          description: 'State the specific date, time, and deliverable without emotional adjectives.'
        },
        {
          step: 2,
          name: 'Direct Impact',
          description: 'Explain clearly how this affected the shared project timeline or team members.'
        },
        {
          step: 3,
          name: 'Pause & Inquire',
          description: 'Ask: "Is something blocking you that I can help clear out?"'
        },
        {
          step: 4,
          name: 'Agreed Next Commitment',
          description: 'Establish a specific, realistic mutual time for the revised submission.'
        }
      ],
      exercisePrompt: 'Roleplay a 2-minute conversation with a peer where you deliver feedback using the 4-step structure. Notice how removing words like "always" and "never" changes the listener\'s defensiveness.',
      reflectionQuestion: 'How do you typically react when someone gives you critical feedback? What phrasing helps you stay receptive?'
    }
  },
  {
    id: 'note-attention-economy',
    title: 'Defending Your Attention in the Algorithmic Economy',
    competencyId: 'digital-technology-literacy',
    gradeLevel: 'Grade 8–12',
    readTime: '7 min read',
    lastUpdated: 'Recommended',
    summary: 'How recommender algorithms are engineered to capture human focus, and how to configure your devices as deliberate instruments rather than slot machines.',
    isAssigned: false,
    isRead: false,
    content: {
      coreConcept: 'Your sustained attention is the rarest and most valuable cognitive asset you possess. Modern platforms employ variable reward schedules and notification engineering to fragment deep focus into 30-second fragments.',
      whyAcademicsArentEnough: 'Schools tell students to "study harder" and "put your phone away," but do not explain how notification psychology works or teach systemic friction strategies.',
      realWorldScenario: 'You sit down to study chemistry for 90 minutes. A single red notification badge appears. You check it, spend 22 minutes scrolling short-form video, and experience cognitive residue that impairs deep reading for the next hour.',
      practicalFramework: [
        {
          step: 1,
          name: 'Notification Sanitization',
          description: 'Disable all banner notifications except direct human communication (messages from family/colleagues).'
        },
        {
          step: 2,
          name: 'Grayscale Mode Activation',
          description: 'Switch screen color to grayscale during work hours to remove high-saturation visual triggers.'
        },
        {
          step: 3,
          name: 'Physical Spatial Separation',
          description: 'Place phones in a separate room during deep study blocks to eliminate unconscious reach reflexes.'
        }
      ],
      exercisePrompt: 'Set your smartphone display to grayscale for 48 hours. Observe how your urge to endlessly refresh feeds diminishes when the color stimulation is removed.',
      reflectionQuestion: 'How many times per hour do you reflexively reach for a screen without a clear intentional purpose?'
    }
  }
];

export const RESEARCH_BRIEFS: ResearchPaper[] = [
  {
    id: 'competency-gap-analysis',
    title: 'The Post-Exam Transition Dilemma: Mapping the Competency Gap in Secondary Education',
    category: 'Competency Gap',
    publishedDate: 'Educational Research Brief • Vol. 1',
    readingTime: '12 min read',
    abstract: 'An inquiry into why high academic achievers frequently experience cognitive paralysis when encountering unstructured real-world problems, highlighting the structural divergence between exam-based evaluation and workplace problem architecture.',
    keyInsights: [
      'Standardized examinations train convergent thinking (finding the single predetermined correct answer), while real-world problems require divergent evaluation (navigating competing trade-offs with missing data).',
      'Verbal articulation in unstructured situations cannot be developed through written essay tests alone; it requires frequent low-stakes impromptu spoken practice.',
      'Financial behaviors formed in secondary school years are overwhelmingly shaped by emotional impulses rather than theoretical interest calculation mastery.'
    ],
    methodologyOverview: 'Systematic qualitative review of educational outcome literature and structured longitudinal interviews with school leaders, university admissions mentors, and early-career managers.',
    institutionalImplications: 'Schools do not need to replace academic syllabi; rather, dedicating 60–90 minutes weekly to structured practical capability modules significantly increases student confidence and post-school adaptability.'
  },
  {
    id: 'school-integration-framework',
    title: 'Zero-Burnout Implementation: Embedding Practical Competencies in Existing School Timetables',
    category: 'Institutional Integration',
    publishedDate: 'Institutional Whitepaper • Vol. 2',
    readingTime: '9 min read',
    abstract: 'A pragmatic institutional blueprint demonstrating how educational institutions can integrate competency-based learning without overburdening existing teaching faculty or compromising examination preparation calendars.',
    keyInsights: [
      'Teacher workload increases when external programs require new grading rubrics; Skilvyn provides self-guided student notes and structured activity plans with turnkey facilitation.',
      'Cohort-based weekly reflection sessions (45 minutes) create lasting peer norms around communication, teamwork, and critical inquiry.',
      'Progressive tracking works best when framed as competency mastery stages rather than competitive rank percentiles.'
    ],
    methodologyOverview: 'Pilot implementation tracking across multiple institutional structures, evaluating faculty hours, student engagement, and timetable compatibility.',
    institutionalImplications: 'Institutional adoption succeeds when the partner organization respects the sanctity of the academic calendar and provides turnkey pedagogical resources.'
  },
  {
    id: 'adolescent-digital-agency',
    title: 'From Algorithmic Consumers to Computational Stewards: Pedagogical Models for Digital Agency',
    category: 'Adolescent Development',
    publishedDate: 'Pedagogical Synthesis • Vol. 3',
    readingTime: '11 min read',
    abstract: 'Evaluating the impact of passive algorithmic content consumption on adolescent attention spans and outlining pedagogical interventions that rebuild intentional cognitive agency.',
    keyInsights: [
      'Passive digital consumption degrades working memory consolidation and deep reading comprehension over 12-month periods.',
      'Teaching students how recommender algorithms function psychologically dramatically increases their willingness to set self-enforced device boundaries.',
      'Generative tools should be introduced as cognitive sparring partners and draft synthesizers, not shortcut answer generators.'
    ],
    methodologyOverview: 'Cognitive behavioral observations and classroom implementation studies measuring attention endurance and source skepticism across student cohorts.',
    institutionalImplications: 'Schools must move past punitive "ban the phone" policies toward proactive mental models of digital sovereignty and attention architecture.'
  }
];

export const DEMO_STUDENT_PROFILE: StudentProfile = {
  name: 'Maya Chen',
  grade: 'Grade 10 — Section B',
  school: 'St. Jude International Academy',
  studentId: 'SKV-2026-0841',
  competencyScores: [
    { competencyId: 'communication-articulation', level: 4, completedExercises: 8 },
    { competencyId: 'critical-thinking-logic', level: 3, completedExercises: 6 },
    { competencyId: 'financial-literacy-wisdom', level: 2, completedExercises: 3 },
    { competencyId: 'applied-research-inquiry', level: 4, completedExercises: 7 },
    { competencyId: 'leadership-teamwork', level: 3, completedExercises: 5 },
    { competencyId: 'digital-technology-literacy', level: 4, completedExercises: 9 }
  ],
  recentNotes: ['note-prep-framework', 'note-first-principles', 'note-constructive-feedback']
};

export const DEMO_SCHOOL_COHORTS: SchoolCohort[] = [
  {
    grade: 'Grade 8 (Junior Cohort)',
    totalStudents: 142,
    activeModules: ['source-triangulation-inquiry', 'ethical-digital-agency'],
    completionRate: 88,
    topCompetencyGrowth: 'Digital Agency & Source Skepticism'
  },
  {
    grade: 'Grade 9 (Middle Cohort)',
    totalStudents: 156,
    activeModules: ['articulation-mastery', 'applied-financial-mechanics'],
    completionRate: 84,
    topCompetencyGrowth: 'Spoken Articulation & Cash Flow Architecture'
  },
  {
    grade: 'Grade 10 (Senior Cohort)',
    totalStudents: 138,
    activeModules: ['first-principles-reasoning', 'collaborative-orchestration'],
    completionRate: 91,
    topCompetencyGrowth: 'Team Accountability & Bias Auditing'
  },
  {
    grade: 'Grade 11 & 12 (Leadership Cohort)',
    totalStudents: 110,
    activeModules: ['first-principles-reasoning', 'articulation-mastery'],
    completionRate: 79,
    topCompetencyGrowth: 'Ambiguity Navigation & Public Poise'
  }
];
