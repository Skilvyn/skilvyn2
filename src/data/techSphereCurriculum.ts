export interface TechSphereModule {
  id: string;
  number: number;
  title: string;
  dayRange: string;
  durationDays: number;
  objective: string;
  topics: string[];
  practicalActivities: string[];
  miniProject: {
    title: string;
    description: string;
  };
  note?: string;
}

export interface TechSphereDay {
  day: number;
  moduleId: string;
  moduleNumber: number;
  title: string;
  objective: string;
  activity: string;
  assignment: string;
  pdfName: string;
}

export interface LiveDoubtSession {
  sessionNumber: number;
  title: string;
  covers: string;
  timing: string;
  focus: string;
}

export const TECHSPHERE_META = {
  brand: 'Skilvyn',
  productName: 'Skilvyn TechSphere',
  tagline: 'Tech for Everyone',
  company: 'Heliophania Anamorphe Private Limited',
  duration: '30 Days',
  difficulty: 'Beginner to Advanced',
  language: 'Hinglish (Hindi + English)',
  delivery: 'Hybrid Learning (Pre-recorded HD Videos + 4 Live Doubt Sessions + WhatsApp Support)',
  access: 'Lifetime access to course materials',
  certification: 'Verified Course Completion Certificate',
  batchCap: 100,
  positioning:
    "Technology is no longer limited to engineers and computer professionals. It is a part of everyone's life. Skilvyn TechSphere helps you understand, explore, and practically use technology — from computers and electronics to Artificial Intelligence and Cybersecurity.",
  targetAudience: [
    'School students (Class 6–12)',
    'College students',
    'Working professionals',
    'Entrepreneurs & business owners',
    'Complete beginners (no prior tech background needed)',
  ],
  dailyMethod: [
    {
      part: 'Part A',
      title: 'Learn',
      desc: 'Conversational Hinglish recorded video lectures with everyday real-world examples and visual walkthroughs.',
    },
    {
      part: 'Part B',
      title: 'Practice',
      desc: 'Hands-on exercises, browser simulations (no paid hardware required), and guided step-by-step activities.',
    },
    {
      part: 'Part C',
      title: 'Apply',
      desc: 'Daily practical assignment and problem-solving challenge to cement real understanding.',
    },
    {
      part: 'Part D',
      title: 'Revise',
      desc: 'Downloadable Skilvyn PDF notes, key terminology glossary, and quick conceptual knowledge checks.',
    },
  ],
};

export const TECHSPHERE_MODULES: TechSphereModule[] = [
  {
    id: 'domain-1',
    number: 1,
    title: 'Digital Foundations & Computer Fundamentals',
    dayRange: 'Days 1–3',
    durationDays: 3,
    objective: 'Understand the fundamentals of computers, operating systems, and modern digital ecosystems.',
    topics: [
      'Introduction to Technology & Evolution of Computers',
      'Types of Computers, Hardware & Software',
      'CPU, RAM, ROM, Storage & Motherboard Components',
      'Input and Output Devices',
      'Operating Systems: Windows, Linux & Android',
      'Files, Folders & Smart File Management',
      'Binary Number System & Data Representation',
      'Introduction to Cloud Computing & Digital Ecosystems',
    ],
    practicalActivities: [
      'Identify computer components & explore system specifications',
      'Create and organize structured files and folders',
      'Install and explore essential software safely',
      'Inspect live storage and memory usage',
    ],
    miniProject: {
      title: 'Digital Workspace Setup',
      description: 'Create a complete digital workspace and document your computer’s full specifications.',
    },
  },
  {
    id: 'domain-2',
    number: 2,
    title: 'Hardware, Electronics & Internet of Things (IoT)',
    dayRange: 'Days 4–7',
    durationDays: 4,
    objective: 'Explore the physical world of technology — circuits, microcontrollers, sensors, and smart systems.',
    topics: [
      'Introduction to Electronics: Voltage, Current & Resistance',
      'AC & DC Fundamentals',
      'Resistors, LEDs, Diodes & Capacitors',
      'Breadboards & Circuit Connections',
      'Microcontrollers: Arduino & ESP32 Fundamentals',
      'Sensors & Actuators (Temperature, Humidity, Motion, Distance)',
      'Introduction to Robotics & Embedded Systems',
      'Internet of Things (IoT), Smart Homes & Industrial IoT',
    ],
    practicalActivities: [
      'Build a simple LED circuit in simulation',
      'Practice breadboard connections',
      'Run microcontroller simulations & read virtual sensor values',
      'Design a basic trigger-action automation loop',
    ],
    miniProject: {
      title: 'Smart Monitoring System Simulation',
      description: 'Build a simulated smart monitoring system using virtual sensors and a microcontroller.',
    },
    note: 'Physical hardware kits are completely optional — browser-based simulation alternatives are provided for every activity.',
  },
  {
    id: 'domain-3',
    number: 3,
    title: 'Digital Productivity & Office Technology',
    dayRange: 'Days 8–10',
    durationDays: 3,
    objective: 'Become confident and productive with essential office, cloud, and workplace communication tools.',
    topics: [
      'Professional Computer Usage & Digital Documentation',
      'Microsoft Word / Google Docs & Formatting',
      'Microsoft Excel / Google Sheets: Formulas, Functions & Charts',
      'PowerPoint / Google Slides & Presentation Design',
      'PDF Management & Workflow Utilities',
      'Email Etiquette & Professional Communication',
      'Cloud Storage, Sharing & Real-Time Collaboration',
      'Smart Online Research Techniques',
    ],
    practicalActivities: [
      'Format a clean professional document',
      'Build a personal expense tracker spreadsheet with formulas & charts',
      'Design a structured presentation deck',
      'Write and organize professional emails & cloud folders',
    ],
    miniProject: {
      title: 'Professional Digital Portfolio',
      description: 'Prepare a cohesive digital portfolio containing a formatted document, spreadsheet, and presentation.',
    },
  },
  {
    id: 'domain-4',
    number: 4,
    title: 'Artificial Intelligence & Automation',
    dayRange: 'Days 11–14',
    durationDays: 4,
    objective: 'Understand how modern AI works and use generative AI & automation tools responsibly and effectively.',
    topics: [
      'What is AI? History, Evolution & AI vs ML vs Deep Learning',
      'Generative AI & How Large Language Models Work',
      'ChatGPT & Modern AI Assistants',
      'Prompt Engineering Fundamentals & Effective AI Communication',
      'AI for Education, Business & Personal Productivity',
      'AI Image, Audio & Video Generation Tools',
      'AI Research Assistants & Workflow Automation',
      'Introduction to Machine Learning & Neural Networks',
      'AI Ethics, Responsible AI, Limitations & Hallucinations',
    ],
    practicalActivities: [
      'Craft structured high-accuracy prompts',
      'Use AI assistants for research, study notes & presentations',
      'Explore AI image and media tools responsibly',
      'Automate a simple repetitive daily task',
    ],
    miniProject: {
      title: 'AI Productivity Workflow',
      description: 'Design and test an AI-powered productivity workflow that solves a real-world personal or study problem.',
    },
  },
  {
    id: 'domain-5',
    number: 5,
    title: 'Cybersecurity & Ethical Hacking Fundamentals',
    dayRange: 'Days 15–18',
    durationDays: 4,
    objective: 'Build strong cybersecurity awareness, personal digital defense habits, and ethical security foundations.',
    topics: [
      'Introduction to Cybersecurity & CIA Triad (Confidentiality, Integrity, Availability)',
      'Cyber Threats: Malware, Viruses, Worms & Trojans',
      'Phishing, Social Engineering & Safe Browsing Practices',
      'Password Security & Multi-Factor Authentication (MFA)',
      'Encryption, Decryption & Hashing Fundamentals',
      'Authentication, Authorization & Data Privacy',
      'Network Security, Firewalls, Antivirus & VPNs',
      'Digital Identity, Online Safety & Responsible Disclosure',
      'Introduction to Ethical Hacking & Vulnerability Assessment',
      'Cybersecurity Career Pathways',
    ],
    practicalActivities: [
      'Spot real-world phishing patterns & social engineering traps',
      'Audit password strength and configure MFA properly',
      'Explore interactive encryption & hashing demos',
      'Run beginner-safe security checks in authorized educational labs',
    ],
    miniProject: {
      title: 'Personal Cybersecurity Audit',
      description: 'Create a personal cybersecurity audit checklist and evaluate a controlled educational lab setup.',
    },
    note: 'All security exercises are strictly legal, ethical, and performed only on authorized educational lab environments.',
  },
  {
    id: 'domain-6',
    number: 6,
    title: 'Networking & Internet Technology',
    dayRange: 'Days 19–21',
    durationDays: 3,
    objective: 'Demystify how devices communicate, how Wi-Fi works, and what happens behind every website visit.',
    topics: [
      'Computer Networks: LAN, WAN, MAN & PAN',
      'Network Topologies & Devices (Router, Switch, Hub, Modem)',
      'IP Addressing (IPv4 & IPv6) and MAC Addresses',
      'DNS, DHCP, Ports & Protocols',
      'TCP vs UDP and HTTP vs HTTPS',
      'OSI Model & TCP/IP Model (Simplified)',
      'Wi-Fi, Wireless Networking & Network Security Basics',
      'How Websites Connect to Servers, Cloud & Hosting',
    ],
    practicalActivities: [
      'Inspect local IP configurations & basic network commands',
      'Trace how DNS resolves a domain name to a server',
      'Map out a simple home or office network topology',
      'Simulate basic device-to-server networking scenarios',
    ],
    miniProject: {
      title: 'Small Office Network Architecture',
      description: 'Design and document a clean network architecture diagram for a small office or educational institution.',
    },
  },
  {
    id: 'domain-7',
    number: 7,
    title: 'Programming, Web Development & Databases',
    dayRange: 'Days 22–26',
    durationDays: 5,
    objective: 'Develop computational thinking and hands-on foundations in Python, HTML/CSS/JS, and databases.',
    topics: [
      'Programming Fundamentals: Algorithms, Flowcharts, Variables & Data Types',
      'Operators, Conditionals, Loops, Functions & Debugging',
      'Introduction to Python & Writing Basic Python Programs',
      'How Websites Work: HTML Structure, CSS Styling & JavaScript Interactivity',
      'Frontend vs Backend & Introduction to APIs',
      'Database Fundamentals: SQL vs NoSQL, Tables, Rows & Columns',
      'Primary & Foreign Keys, Basic SQL Queries & MongoDB Intro',
    ],
    practicalActivities: [
      'Write and debug beginner Python scripts',
      'Build a structured HTML page and style it with CSS',
      'Add basic interactive behavior using JavaScript',
      'Create a sample table and run basic SQL queries',
    ],
    miniProject: {
      title: 'Interactive Portfolio Website',
      description: 'Build your own personal portfolio webpage with clean styling and a basic interactive feature.',
    },
  },
  {
    id: 'domain-8',
    number: 8,
    title: 'Digital Life, Career & Future Technology',
    dayRange: 'Days 27–30',
    durationDays: 4,
    objective: 'Connect technical understanding with digital India, emerging tech, portfolios, and your Capstone project.',
    topics: [
      'Digital Payments, UPI & Digital Banking Safety',
      'E-Governance, Digital Identity & Cloud in Daily Life',
      'Smart Cities, Robotics, AR/VR, Blockchain & Crypto Awareness',
      'Big Data, Data Science & Future of Artificial Intelligence',
      'Technology Careers, Entrepreneurship & Freelancing Basics',
      'GitHub, Open-Source, Technical Portfolio, Resume & LinkedIn',
      'Responsible Technology Usage & Final Capstone Presentation',
    ],
    practicalActivities: [
      'Explore official e-governance & digital safety tools',
      'Create a clean GitHub profile & explore open-source repos',
      'Draft your personal 12-month technology learning roadmap',
      'Build & present your Final Capstone Project proposal/prototype',
    ],
    miniProject: {
      title: 'Final Capstone Project',
      description: 'Identify an everyday real-world problem and propose or build a technology-based solution combining what you learned.',
    },
  },
];

export const LIVE_DOUBT_SESSIONS: LiveDoubtSession[] = [
  {
    sessionNumber: 1,
    title: 'Live Session 01: Digital Foundations, Hardware & IoT',
    covers: 'Modules 1 & 2 (Days 1–7)',
    timing: 'End of Week 1 · Live on Google Meet',
    focus: 'Live hardware walkthrough, circuit simulation demo, and open student Q&A.',
  },
  {
    sessionNumber: 2,
    title: 'Live Session 02: Digital Productivity & Artificial Intelligence',
    covers: 'Modules 3 & 4 (Days 8–14)',
    timing: 'End of Week 2 · Live on Google Meet',
    focus: 'Live prompt engineering lab, workflow demos, and resolving AI & Excel doubts.',
  },
  {
    sessionNumber: 3,
    title: 'Live Session 03: Cybersecurity & Networking',
    covers: 'Modules 5 & 6 (Days 15–21)',
    timing: 'End of Week 3 · Live on Google Meet',
    focus: 'Phishing & security audit walkthrough, network architecture review, and live Q&A.',
  },
  {
    sessionNumber: 4,
    title: 'Live Session 04: Programming, Capstone Projects & Career Guidance',
    covers: 'Modules 7 & 8 (Days 22–30)',
    timing: 'End of Week 4 · Live on Google Meet',
    focus: 'Portfolio website review, Capstone mentoring, GitHub & tech career guidance.',
  },
];

export const TECHSPHERE_30_DAYS: TechSphereDay[] = [
  { day: 1, moduleId: 'domain-1', moduleNumber: 1, title: 'Introduction to Technology & Computer Architecture', objective: 'Understand evolution of computers, hardware vs software, and core components.', activity: 'Inspect your PC/phone specs & list CPU, RAM, storage.', assignment: 'Prepare a 1-page hardware specification summary.', pdfName: 'Day-01-Digital-Foundations.pdf' },
  { day: 2, moduleId: 'domain-1', moduleNumber: 1, title: 'Operating Systems & Smart File Management', objective: 'Compare Windows, Linux & Android and master clean folder architecture.', activity: 'Organize a structured digital workspace.', assignment: 'Document your folder taxonomy and shortcut sheet.', pdfName: 'Day-02-OS-File-Management.pdf' },
  { day: 3, moduleId: 'domain-1', moduleNumber: 1, title: 'Binary, Data Representation & Cloud Ecosystems', objective: 'Understand binary, bits/bytes, and how cloud storage works.', activity: 'Convert everyday numbers to binary & set up cloud sync.', assignment: 'Mini Project 1: Digital Workspace Setup.', pdfName: 'Day-03-Binary-Cloud-Basics.pdf' },
  { day: 4, moduleId: 'domain-2', moduleNumber: 2, title: 'Electronics Basics: Voltage, Current, Resistance & AC/DC', objective: 'Grasp core electrical principles using everyday analogies.', activity: 'Identify common electronic components & power ratings.', assignment: 'Complete the electrical concepts worksheet.', pdfName: 'Day-04-Electronics-Fundamentals.pdf' },
  { day: 5, moduleId: 'domain-2', moduleNumber: 2, title: 'Resistors, LEDs, Diodes, Capacitors & Breadboards', objective: 'Learn how breadboards connect components safely.', activity: 'Build a simulated LED circuit in browser.', assignment: 'Submit screenshot of your working LED circuit.', pdfName: 'Day-05-Circuits-Breadboards.pdf' },
  { day: 6, moduleId: 'domain-2', moduleNumber: 2, title: 'Microcontrollers: Arduino & ESP32 Fundamentals', objective: 'Understand how microcontrollers control physical devices.', activity: 'Explore an Arduino/ESP32 online simulator.', assignment: 'Run a blink + input simulation.', pdfName: 'Day-06-Microcontrollers-Intro.pdf' },
  { day: 7, moduleId: 'domain-2', moduleNumber: 2, title: 'Sensors, Actuators, Robotics & IoT Smart Systems', objective: 'Connect sensors and automation to smart homes and industry.', activity: 'Read simulated temperature/motion sensor values.', assignment: 'Mini Project 2: Smart Monitoring System Simulation.', pdfName: 'Day-07-IoT-Sensors-Robotics.pdf' },
  { day: 8, moduleId: 'domain-3', moduleNumber: 3, title: 'Professional Documents, PDFs & Email Etiquette', objective: 'Format clean documents and communicate professionally online.', activity: 'Create a formatted report and export clean PDF.', assignment: 'Draft a professional inquiry email + PDF summary.', pdfName: 'Day-08-Docs-Email-PDFs.pdf' },
  { day: 9, moduleId: 'domain-3', moduleNumber: 3, title: 'Spreadsheets: Formulas, Functions & Data Charts', objective: 'Use Excel/Google Sheets for real calculations and charts.', activity: 'Build a monthly budget sheet with SUM, AVERAGE & charts.', assignment: 'Submit your automated expense tracker sheet.', pdfName: 'Day-09-Spreadsheets-Charts.pdf' },
  { day: 10, moduleId: 'domain-3', moduleNumber: 3, title: 'Presentation Design, Cloud Collaboration & Online Research', objective: 'Design crisp slide decks and collaborate in the cloud.', activity: 'Build a 6-slide topic deck with clean visuals.', assignment: 'Mini Project 3: Professional Digital Portfolio.', pdfName: 'Day-10-Presentations-Cloud.pdf' },
  { day: 11, moduleId: 'domain-4', moduleNumber: 4, title: 'What is AI? AI vs Machine Learning vs Deep Learning', objective: 'Demystify AI buzzwords with clear everyday examples.', activity: 'Map 5 AI systems you already use daily.', assignment: 'Short conceptual check on AI/ML/DL differences.', pdfName: 'Day-11-AI-Fundamentals.pdf' },
  { day: 12, moduleId: 'domain-4', moduleNumber: 4, title: 'Generative AI, LLMs & Prompt Engineering', objective: 'Learn how LLMs work and how to write high-signal prompts.', activity: 'Test structured prompt frameworks on a study/work task.', assignment: 'Create a 5-prompt reusable toolkit.', pdfName: 'Day-12-Prompt-Engineering.pdf' },
  { day: 13, moduleId: 'domain-4', moduleNumber: 4, title: 'AI for Education, Business, Media & Research', objective: 'Use AI assistants for research, slides, images & audio.', activity: 'Generate an AI-assisted study guide & visual asset.', assignment: 'Compare AI outputs and fact-check hallucinations.', pdfName: 'Day-13-AI-Tools-Media.pdf' },
  { day: 14, moduleId: 'domain-4', moduleNumber: 4, title: 'AI Automation, Neural Networks & Responsible AI Ethics', objective: 'Automate repetitive tasks while respecting AI safety & limits.', activity: 'Design a simple no-code AI workflow.', assignment: 'Mini Project 4: AI Productivity Workflow.', pdfName: 'Day-14-AI-Automation-Ethics.pdf' },
  { day: 15, moduleId: 'domain-5', moduleNumber: 5, title: 'Cybersecurity Foundations, CIA Triad & Cyber Threats', objective: 'Understand malware, viruses, worms, trojans and why security matters.', activity: 'Classify real-world cyber incident examples.', assignment: 'Complete the threat awareness quiz.', pdfName: 'Day-15-Cybersecurity-Basics.pdf' },
  { day: 16, moduleId: 'domain-5', moduleNumber: 5, title: 'Phishing, Social Engineering, Passwords & MFA', objective: 'Defend personal accounts against everyday attacks.', activity: 'Spot phishing emails & audit password strength + 2FA.', assignment: 'Secure your primary accounts checklist.', pdfName: 'Day-16-Phishing-Passwords-MFA.pdf' },
  { day: 17, moduleId: 'domain-5', moduleNumber: 5, title: 'Encryption, Hashing, Firewalls, VPNs & Data Privacy', objective: 'Understand how data stays private in transit and at rest.', activity: 'Try interactive encryption & hashing demonstrations.', assignment: 'Document safe browsing & privacy rules.', pdfName: 'Day-17-Encryption-Privacy-VPN.pdf' },
  { day: 18, moduleId: 'domain-5', moduleNumber: 5, title: 'Ethical Hacking Intro, Vulnerability Basics & Careers', objective: 'Distinguish ethical security testing from illegal hacking.', activity: 'Complete an authorized educational lab exercise.', assignment: 'Mini Project 5: Personal Cybersecurity Audit.', pdfName: 'Day-18-Ethical-Hacking-Intro.pdf' },
  { day: 19, moduleId: 'domain-6', moduleNumber: 6, title: 'Computer Networks: LAN, WAN, Topologies & Devices', objective: 'Understand routers, switches, modems, and network layouts.', activity: 'Sketch your home/school network devices.', assignment: 'Label devices and topology in a diagram.', pdfName: 'Day-19-Networks-Devices.pdf' },
  { day: 20, moduleId: 'domain-6', moduleNumber: 6, title: 'IP Addressing (IPv4/IPv6), MAC, DNS & DHCP', objective: 'Learn how devices find each other on local networks and the internet.', activity: 'Run basic IP & DNS lookup commands.', assignment: 'Explain step-by-step how a domain name resolves.', pdfName: 'Day-20-IP-DNS-DHCP.pdf' },
  { day: 21, moduleId: 'domain-6', moduleNumber: 6, title: 'TCP/UDP, HTTP/HTTPS, OSI Model & Web Hosting', objective: 'Understand how browsers connect securely to cloud servers.', activity: 'Inspect HTTPS certificates & request flow in browser.', assignment: 'Mini Project 6: Small Office Network Architecture.', pdfName: 'Day-21-Protocols-Hosting.pdf' },
  { day: 22, moduleId: 'domain-7', moduleNumber: 7, title: 'Programming Logic: Algorithms, Flowcharts & Variables', objective: 'Think like a problem solver before writing code.', activity: 'Draw flowcharts for 3 everyday decisions.', assignment: 'Write pseudocode for a simple calculator.', pdfName: 'Day-22-Algorithms-Logic.pdf' },
  { day: 23, moduleId: 'domain-7', moduleNumber: 7, title: 'Python Fundamentals: Loops, Conditionals & Functions', objective: 'Write and debug clean beginner Python programs.', activity: 'Build a mini quiz or converter in Python.', assignment: 'Submit 3 working Python exercises.', pdfName: 'Day-23-Python-Basics.pdf' },
  { day: 24, moduleId: 'domain-7', moduleNumber: 7, title: 'Web Development: HTML Structure & CSS Styling', objective: 'Create and style your first responsive webpage.', activity: 'Build a personal bio page with HTML & CSS.', assignment: 'Style your page with clean typography and layout.', pdfName: 'Day-24-HTML-CSS.pdf' },
  { day: 25, moduleId: 'domain-7', moduleNumber: 7, title: 'JavaScript Interactivity, Frontend/Backend & APIs', objective: 'Add interactive behavior and understand how APIs connect apps.', activity: 'Add a button/theme toggle or interactive form with JS.', assignment: 'Mini Project 7: Interactive Portfolio Website.', pdfName: 'Day-25-JavaScript-APIs.pdf' },
  { day: 26, moduleId: 'domain-7', moduleNumber: 7, title: 'Database Fundamentals: SQL, Keys & MongoDB Intro', objective: 'Understand tables, primary/foreign keys, SQL queries & NoSQL.', activity: 'Design a student/store table and run SELECT/INSERT queries.', assignment: 'Write 5 basic SQL queries on a sample schema.', pdfName: 'Day-26-Databases-SQL.pdf' },
  { day: 27, moduleId: 'domain-8', moduleNumber: 8, title: 'Digital India: UPI, Banking Safety & E-Governance', objective: 'Navigate digital payments, identity and public portals safely.', activity: 'Explore key e-governance & UPI safety practices.', assignment: 'Create a family digital banking safety guide.', pdfName: 'Day-27-Digital-Life-UPI.pdf' },
  { day: 28, moduleId: 'domain-8', moduleNumber: 8, title: 'Emerging Tech: Smart Cities, AR/VR, Blockchain & Big Data', objective: 'Understand where major future technologies are headed.', activity: 'Research one emerging tech case study in India.', assignment: 'Write a 1-page summary of an emerging tech application.', pdfName: 'Day-28-Future-Technologies.pdf' },
  { day: 29, moduleId: 'domain-8', moduleNumber: 8, title: 'Tech Careers, GitHub, Open-Source, Resume & LinkedIn', objective: 'Turn your new tech awareness into a visible portfolio and roadmap.', activity: 'Set up your GitHub profile & LinkedIn outline.', assignment: 'Draft your personal tech career & learning roadmap.', pdfName: 'Day-29-Careers-GitHub-Portfolio.pdf' },
  { day: 30, moduleId: 'domain-8', moduleNumber: 8, title: 'Final Capstone Project & Course Review', objective: 'Apply all 8 modules to propose or build a real-world tech solution.', activity: 'Finalize & present your Capstone Project.', assignment: 'Final Capstone Submission + Completion Certificate Review.', pdfName: 'Day-30-Capstone-Guidelines.pdf' },
];
