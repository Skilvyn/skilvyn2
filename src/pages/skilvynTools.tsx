// ============================================================
// FILE: src/pages/skilvynTools.tsx
// ============================================================

import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
} from 'react';

import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useInView,
} from 'motion/react';

import {
  Code2,
  Globe2,
  Brain,
  Bot,
  RadioTower,
  ShieldCheck,
  Database,
  ChartNoAxesCombined,
  CircuitBoard,
  GitBranch,
  Wrench,
  Palette,
  Search,
  Filter,
  ChevronDown,
  ExternalLink,
  Star,
  Zap,
  ArrowUpRight,
  Sparkles,
  Layers3,
  Terminal,
  Cpu,
  Boxes,
  Award,
} from 'lucide-react';

// ============================================================
// TYPES
// ============================================================

interface Tool {
  id: string;
  name: string;
  description: string;
  url: string;
  categories: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];
  whyUse: string;
  featured?: boolean;
}

// ============================================================
// CATEGORY CONFIG
// ============================================================

const CATEGORY_CONFIG = {
  coding: {
    label: 'Coding',
    icon: Code2,
    accent: 'from-blue-500 to-cyan-400',
  },
  web: {
    label: 'Web Development',
    icon: Globe2,
    accent: 'from-cyan-400 to-sky-500',
  },
  ai: {
    label: 'AI & Machine Learning',
    icon: Brain,
    accent: 'from-violet-500 to-fuchsia-400',
  },
  robotics: {
    label: 'Robotics',
    icon: Bot,
    accent: 'from-orange-400 to-amber-300',
  },
  iot: {
    label: 'IoT',
    icon: RadioTower,
    accent: 'from-emerald-400 to-cyan-400',
  },
  cybersecurity: {
    label: 'Cybersecurity',
    icon: ShieldCheck,
    accent: 'from-red-500 to-orange-400',
  },
  databases: {
    label: 'Databases',
    icon: Database,
    accent: 'from-indigo-400 to-blue-500',
  },
  datascience: {
    label: 'Data Science',
    icon: ChartNoAxesCombined,
    accent: 'from-pink-400 to-violet-500',
  },
  electronics: {
    label: 'Electronics',
    icon: CircuitBoard,
    accent: 'from-yellow-400 to-orange-400',
  },
  algorithms: {
    label: 'Algorithms',
    icon: GitBranch,
    accent: 'from-green-400 to-emerald-500',
  },
  developer: {
    label: 'Developer Tools',
    icon: Wrench,
    accent: 'from-slate-300 to-blue-400',
  },
  design: {
    label: 'Design',
    icon: Palette,
    accent: 'from-fuchsia-400 to-pink-400',
  },
} as const;

// ============================================================
// TOOL DATA
// ============================================================

const TOOLS: Tool[] = [
  {
    id: 'programiz',
    name: 'Programiz',
    description:
      'Beginner-friendly online compilers for Python, C, C++, Java and other programming languages.',
    url: 'https://www.programiz.com/online-compiler/',
    categories: ['coding'],
    difficulty: 'Beginner',
    tags: ['Coding', 'Compiler'],
    whyUse: 'Start coding instantly without setup.',
    featured: true,
  },
  {
    id: 'jdoodle',
    name: 'JDoodle',
    description:
      'Online compiler and coding environment supporting a wide range of programming languages.',
    url: 'https://www.jdoodle.com/',
    categories: ['coding'],
    difficulty: 'Intermediate',
    tags: ['Coding', 'Compiler'],
    whyUse: 'Quickly test code snippets in dozens of languages.',
  },
  {
    id: 'onlinegdb',
    name: 'OnlineGDB',
    description:
      'Online compiler and debugger for practicing code and understanding how programs execute.',
    url: 'https://www.onlinegdb.com/',
    categories: ['coding'],
    difficulty: 'Intermediate',
    tags: ['Coding', 'Debugger'],
    whyUse: 'Debug your code step by step to understand execution.',
  },
  {
    id: 'replit',
    name: 'Replit',
    description:
      'Build, run and share complete coding projects directly in the browser.',
    url: 'https://replit.com/',
    categories: ['coding'],
    difficulty: 'Beginner',
    tags: ['Coding', 'Projects'],
    whyUse: 'Collaborate and build full-stack projects from anywhere.',
    featured: true,
  },
  {
    id: 'compiler-explorer',
    name: 'Compiler Explorer',
    description:
      'Explore how source code is translated into assembly and machine code.',
    url: 'https://godbolt.org/',
    categories: ['coding'],
    difficulty: 'Advanced',
    tags: ['Compilers', 'Assembly'],
    whyUse: 'See what your code really does at the machine level.',
  },

  {
    id: 'codepen',
    name: 'CodePen',
    description:
      'Experiment with HTML, CSS and JavaScript and instantly see the result.',
    url: 'https://codepen.io/',
    categories: ['web'],
    difficulty: 'Beginner',
    tags: ['HTML', 'CSS', 'JavaScript'],
    whyUse: 'Play with front-end code and share creative demos.',
  },
  {
    id: 'jsfiddle',
    name: 'JSFiddle',
    description:
      'Quickly test and experiment with HTML, CSS and JavaScript in the browser.',
    url: 'https://jsfiddle.net/',
    categories: ['web'],
    difficulty: 'Beginner',
    tags: ['HTML', 'CSS', 'JavaScript'],
    whyUse: 'Isolate and test small web experiments quickly.',
  },
  {
    id: 'stackblitz',
    name: 'StackBlitz',
    description:
      'Build complete modern web applications directly in the browser.',
    url: 'https://stackblitz.com/',
    categories: ['web'],
    difficulty: 'Intermediate',
    tags: ['React', 'JavaScript', 'Projects'],
    whyUse: 'Spin up full-stack web projects instantly.',
  },
  {
    id: 'codesandbox',
    name: 'CodeSandbox',
    description:
      'Create and experiment with web applications and modern JavaScript frameworks.',
    url: 'https://codesandbox.io/',
    categories: ['web'],
    difficulty: 'Intermediate',
    tags: ['React', 'Projects'],
    whyUse: 'Rapidly prototype and share web apps.',
  },

  {
    id: 'colab',
    name: 'Google Colab',
    description:
      'Run Python notebooks in the browser and experiment with data science and machine learning.',
    url: 'https://colab.research.google.com/',
    categories: ['ai', 'datascience'],
    difficulty: 'Beginner',
    tags: ['Python', 'Notebooks'],
    whyUse: 'Access powerful GPUs for ML experiments for free.',
    featured: true,
  },
  {
    id: 'kaggle',
    name: 'Kaggle',
    description:
      'Explore datasets, notebooks, machine learning projects and competitions.',
    url: 'https://www.kaggle.com/',
    categories: ['ai', 'datascience'],
    difficulty: 'Intermediate',
    tags: ['Datasets', 'ML'],
    whyUse: 'Learn from real-world data and compete with peers.',
  },
  {
    id: 'tensorflow-playground',
    name: 'TensorFlow Playground',
    description:
      'Visualize and experiment with neural networks interactively.',
    url: 'https://playground.tensorflow.org/',
    categories: ['ai'],
    difficulty: 'Beginner',
    tags: ['Neural Networks'],
    whyUse: 'See how neural networks learn without writing code.',
  },
  {
    id: 'huggingface-spaces',
    name: 'Hugging Face Spaces',
    description:
      'Explore interactive AI and machine learning applications built with modern models.',
    url: 'https://huggingface.co/spaces',
    categories: ['ai'],
    difficulty: 'Advanced',
    tags: ['ML', 'Models'],
    whyUse: 'Try cutting-edge AI models in a live demo.',
  },

  {
    id: 'wokwi',
    name: 'Wokwi',
    description:
      'Simulate Arduino, ESP32 and electronics projects directly in the browser.',
    url: 'https://wokwi.com/',
    categories: ['robotics', 'iot', 'electronics'],
    difficulty: 'Beginner',
    tags: ['Arduino', 'ESP32', 'Simulation'],
    whyUse: 'Prototype hardware projects before buying components.',
    featured: true,
  },
  {
    id: 'tinkercad',
    name: 'Tinkercad',
    description:
      'Create 3D designs, simulate electronic circuits and experiment with Arduino projects through interactive prototyping.',
    url: 'https://www.tinkercad.com/',
    categories: ['robotics', 'electronics', 'design'],
    difficulty: 'Beginner',
    tags: ['3D Design', 'Arduino', 'Circuits'],
    whyUse: 'Design, code, and simulate — all in one visual platform.',
    featured: true,
  },

  {
    id: 'nodered',
    name: 'Node-RED',
    description:
      'Create visual event-driven flows for IoT and connected-device projects.',
    url: 'https://nodered.org/',
    categories: ['iot'],
    difficulty: 'Intermediate',
    tags: ['Automation', 'Visual Programming'],
    whyUse: 'Build IoT logic visually without deep coding.',
  },
  {
    id: 'hivemq',
    name: 'HiveMQ MQTT Web Client',
    description:
      'Experiment with MQTT messaging and understand how connected devices communicate.',
    url: 'https://www.hivemq.com/demos/websocket-client/',
    categories: ['iot'],
    difficulty: 'Intermediate',
    tags: ['MQTT', 'Networking'],
    whyUse: 'Test MQTT communication in real time.',
  },

  {
    id: 'tryhackme',
    name: 'TryHackMe',
    description:
      'Hands-on cybersecurity learning paths and interactive labs for students and beginners.',
    url: 'https://tryhackme.com/',
    categories: ['cybersecurity'],
    difficulty: 'Beginner',
    tags: ['Labs', 'CTF'],
    whyUse: 'Learn security by solving real challenges.',
    featured: true,
  },
  {
    id: 'portswigger',
    name: 'PortSwigger Web Security Academy',
    description:
      'Free interactive labs for learning web application security.',
    url: 'https://portswigger.net/web-security',
    categories: ['cybersecurity'],
    difficulty: 'Advanced',
    tags: ['Web Security'],
    whyUse: 'Master web vulnerabilities with guided labs.',
  },
  {
    id: 'picoctf',
    name: 'picoCTF',
    description:
      'Capture-the-flag challenges designed to teach practical cybersecurity concepts.',
    url: 'https://picoctf.org/',
    categories: ['cybersecurity'],
    difficulty: 'Beginner',
    tags: ['CTF', 'Challenges'],
    whyUse: 'Compete and learn cybersecurity in a gamified way.',
  },
  {
    id: 'overthewire',
    name: 'OverTheWire',
    description:
      'Security wargames that help students learn Linux and cybersecurity fundamentals.',
    url: 'https://overthewire.org/wargames/',
    categories: ['cybersecurity'],
    difficulty: 'Beginner',
    tags: ['Linux', 'Wargames'],
    whyUse: 'Learn Linux and security by solving real puzzles.',
  },
  {
    id: 'hackthebox',
    name: 'Hack The Box',
    description:
      'Hands-on cybersecurity environments and challenges for developing practical security skills.',
    url: 'https://www.hackthebox.com/',
    categories: ['cybersecurity'],
    difficulty: 'Advanced',
    tags: ['Pentesting', 'Labs'],
    whyUse: 'Practice penetration testing in safe, realistic environments.',
  },
  {
    id: 'cyberdefenders',
    name: 'CyberDefenders',
    description:
      'Practical blue-team, SOC and digital forensics challenges.',
    url: 'https://cyberdefenders.org/',
    categories: ['cybersecurity'],
    difficulty: 'Advanced',
    tags: ['SOC', 'DFIR'],
    whyUse: 'Develop defensive security and forensic skills.',
  },

  {
    id: 'dbfiddle',
    name: 'DB Fiddle',
    description:
      'Experiment with SQL queries and database structures directly in the browser.',
    url: 'https://dbfiddle.uk/',
    categories: ['databases'],
    difficulty: 'Intermediate',
    tags: ['SQL', 'Database'],
    whyUse: 'Test and compare SQL queries on multiple databases.',
  },
  {
    id: 'sqlfiddle',
    name: 'SQL Fiddle',
    description:
      'Practice SQL queries and experiment with relational database concepts.',
    url: 'https://sqlfiddle.com/',
    categories: ['databases'],
    difficulty: 'Beginner',
    tags: ['SQL', 'Database'],
    whyUse: 'Build and query schemas to learn SQL quickly.',
  },
  {
    id: 'sqliteonline',
    name: 'SQLiteOnline',
    description:
      'Browser-based database playground for practicing SQL and working with databases.',
    url: 'https://sqliteonline.com/',
    categories: ['databases'],
    difficulty: 'Beginner',
    tags: ['SQLite', 'Database'],
    whyUse: 'Practice SQL with a lightweight, local database.',
  },

  {
    id: 'falstad',
    name: 'Falstad Circuit Simulator',
    description:
      'Interactively simulate electronic circuits and understand how components behave.',
    url: 'https://www.falstad.com/circuit/',
    categories: ['electronics'],
    difficulty: 'Intermediate',
    tags: ['Circuits', 'Simulation'],
    whyUse: 'Visualise circuit behaviour in real time.',
  },

  {
    id: 'visualgo',
    name: 'VisuAlgo',
    description:
      'Visualize algorithms and data structures to understand how they work step by step.',
    url: 'https://visualgo.net/',
    categories: ['algorithms'],
    difficulty: 'Beginner',
    tags: ['Algorithms', 'Data Structures'],
    whyUse: 'Watch algorithms execute step by step.',
  },
  {
    id: 'algorithm-visualizer',
    name: 'Algorithm Visualizer',
    description:
      'Explore algorithms through interactive visualizations.',
    url: 'https://algorithm-visualizer.org/',
    categories: ['algorithms'],
    difficulty: 'Intermediate',
    tags: ['Algorithms', 'Visualization'],
    whyUse: 'Interact with algorithms to deepen understanding.',
  },
  {
    id: 'learngitbranching',
    name: 'Learn Git Branching',
    description:
      'Learn Git through an interactive visual environment instead of memorizing commands.',
    url: 'https://learngitbranching.js.org/',
    categories: ['algorithms'],
    difficulty: 'Beginner',
    tags: ['Git', 'Version Control'],
    whyUse: 'Master Git branching with a visual sandbox.',
  },

  {
    id: 'jsonlint',
    name: 'JSONLint',
    description:
      'Validate and format JSON while learning how structured data is represented.',
    url: 'https://jsonlint.com/',
    categories: ['developer'],
    difficulty: 'Beginner',
    tags: ['JSON'],
    whyUse: 'Quickly validate and prettify JSON data.',
  },
  {
    id: 'regex101',
    name: 'Regex101',
    description:
      'Test, debug and understand regular expressions interactively.',
    url: 'https://regex101.com/',
    categories: ['developer', 'cybersecurity'],
    difficulty: 'Intermediate',
    tags: ['Regex'],
    whyUse: 'Decode and build regex patterns with real-time feedback.',
  },
  {
    id: 'hoppscotch',
    name: 'Hoppscotch',
    description:
      'Test APIs and experiment with HTTP, GraphQL, WebSocket and other protocols.',
    url: 'https://hoppscotch.com/',
    categories: ['developer'],
    difficulty: 'Intermediate',
    tags: ['API', 'HTTP'],
    whyUse: 'Make API requests without leaving the browser.',
  },
  {
    id: 'postman',
    name: 'Postman',
    description:
      'Build, test and explore APIs using a professional API development environment.',
    url: 'https://www.postman.com/',
    categories: ['developer'],
    difficulty: 'Intermediate',
    tags: ['API', 'Development'],
    whyUse: 'Design and test APIs like a professional developer.',
  },

  {
    id: 'figma',
    name: 'Figma',
    description:
      'Design interfaces, prototypes and collaborative product experiences.',
    url: 'https://www.figma.com/',
    categories: ['design'],
    difficulty: 'Intermediate',
    tags: ['UI/UX', 'Prototyping'],
    whyUse: 'Create high-fidelity prototypes and collaborate with teams.',
    featured: true,
  },
  {
    id: 'canva',
    name: 'Canva',
    description:
      'Create presentations, graphics and visual content quickly.',
    url: 'https://www.canva.com/',
    categories: ['design'],
    difficulty: 'Beginner',
    tags: ['Graphics', 'Design'],
    whyUse: 'Design professional visuals without design experience.',
  },
  {
    id: 'coolors',
    name: 'Coolors',
    description:
      'Generate and explore colour palettes for design projects.',
    url: 'https://coolors.co/',
    categories: ['design'],
    difficulty: 'Beginner',
    tags: ['Colors', 'Design'],
    whyUse: 'Build beautiful colour palettes in seconds.',
  },
  {
    id: 'googlefonts',
    name: 'Google Fonts',
    description:
      'Explore and use a huge library of fonts for digital design and development.',
    url: 'https://fonts.google.com/',
    categories: ['design'],
    difficulty: 'Beginner',
    tags: ['Typography', 'Design'],
    whyUse: 'Find and integrate the perfect typeface for your project.',
  },
];

// ============================================================
// HELPERS
// ============================================================

const getCategoryConfig = (id: string) =>
  CATEGORY_CONFIG[id as keyof typeof CATEGORY_CONFIG];

const getPrimaryCategory = (tool: Tool) =>
  getCategoryConfig(tool.categories[0]);

// ============================================================
// DIFFICULTY BADGE
// ============================================================

const DifficultyBadge: React.FC<{
  level: Tool['difficulty'];
}> = ({ level }) => {
  const styles = {
    Beginner:
      'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    Intermediate:
      'border-amber-400/20 bg-amber-400/10 text-amber-300',
    Advanced:
      'border-rose-400/20 bg-rose-400/10 text-rose-300',
  };

  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${styles[level]}`}
    >
      {level}
    </span>
  );
};

// ============================================================
// BACKGROUND
// ============================================================

const AmbientBackground: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#040812]">
      <motion.div
        className="absolute -left-40 top-0 h-[600px] w-[600px] rounded-full bg-blue-600/10 blur-[130px]"
        animate={{
          x: [0, 90, 0],
          y: [0, 70, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="absolute right-[-220px] top-[25%] h-[550px] w-[550px] rounded-full bg-violet-600/10 blur-[140px]"
        animate={{
          x: [0, -70, 0],
          y: [0, 90, 0],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="absolute bottom-[-300px] left-[30%] h-[600px] w-[600px] rounded-full bg-cyan-500/[0.06] blur-[150px]"
        animate={{
          scale: [1, 1.15, 1],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
    </div>
  );
};

// ============================================================
// HERO ORBIT
// ============================================================

const HeroVisual: React.FC = () => {
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  const springX = useSpring(rotateX, {
    stiffness: 90,
    damping: 20,
  });

  const springY = useSpring(rotateY, {
    stiffness: 90,
    damping: 20,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    rotateY.set((x / rect.width - 0.5) * 12);
    rotateX.set(-(y / rect.height - 0.5) * 12);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <div
      className="relative mx-auto h-[430px] w-full max-w-[540px]"
      style={{ perspective: 1100 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        style={{
          rotateX: springX,
          rotateY: springY,
        }}
        className="absolute inset-8 rounded-[42px]"
      >
        {/* glow */}
        <div className="absolute inset-[-50px] rounded-full bg-blue-500/10 blur-[80px]" />

        {/* main glass block */}
        <div className="absolute inset-0 overflow-hidden rounded-[42px] border border-white/[0.09] bg-white/[0.035] shadow-[0_50px_120px_rgba(0,0,0,.45)] backdrop-blur-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/[0.10] via-transparent to-violet-500/[0.08]" />

          {/* top window */}
          <div className="absolute left-7 right-7 top-7 flex items-center justify-between border-b border-white/[0.07] pb-5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
              <span className="text-xs font-medium text-white/50">
                skilvyn.tools
              </span>
            </div>

            <div className="flex gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
            </div>
          </div>

          {/* central object */}
          <motion.div
            className="absolute left-1/2 top-[52%] h-36 w-36 -translate-x-1/2 -translate-y-1/2"
            animate={{
              y: [-8, 8, -8],
              rotateZ: [-2, 2, -2],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <div className="absolute inset-0 rounded-[32px] border border-blue-300/20 bg-gradient-to-br from-blue-500/25 to-violet-500/10 shadow-[0_25px_70px_rgba(37,99,235,.25)] backdrop-blur-md" />

            <div className="absolute inset-5 rounded-[22px] border border-white/[0.08] bg-[#07101f]/80">
              <div className="flex h-full items-center justify-center">
                <Boxes
                  size={52}
                  strokeWidth={1.3}
                  className="text-blue-300"
                />
              </div>
            </div>

            {/* orbit dots */}
            <motion.span
              className="absolute -right-5 top-4 h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_25px_rgba(103,232,249,.9)]"
              animate={{
                y: [-8, 8, -8],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />

            <motion.span
              className="absolute -bottom-4 left-2 h-2.5 w-2.5 rounded-full bg-violet-300 shadow-[0_0_25px_rgba(196,181,253,.8)]"
              animate={{
                x: [-5, 10, -5],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </motion.div>

          {/* bottom stats */}
          <div className="absolute bottom-7 left-7 right-7 grid grid-cols-3 gap-2">
            {[
              ['12', 'domains'],
              ['40+', 'tools'],
              ['∞', 'practice'],
            ].map(([number, label], index) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.35 + index * 0.12,
                }}
                className="rounded-2xl border border-white/[0.06] bg-white/[0.035] px-3 py-3"
              >
                <div className="text-lg font-semibold text-white">
                  {number}
                </div>
                <div className="mt-0.5 text-[9px] uppercase tracking-wider text-white/35">
                  {label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* floating cards */}
      <motion.div
        className="absolute left-0 top-[18%] rounded-2xl border border-white/[0.08] bg-[#091221]/80 px-4 py-3 shadow-2xl backdrop-blur-xl"
        animate={{
          y: [-8, 8, -8],
          rotate: [-1, 1, -1],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-2 text-blue-300">
            <Terminal size={17} />
          </div>
          {/* <div>
            <p className="text-xs font-semibold text-white">
              Build
            </p>
            <p className="text-[10px] text-white/35">
              real projects
            </p>
          </div> */}
        </div>
      </motion.div>

      <motion.div
        className="absolute bottom-[19%] right-0 rounded-2xl border border-white/[0.08] bg-[#091221]/80 px-4 py-3 shadow-2xl backdrop-blur-xl"
        animate={{
          y: [8, -8, 8],
          rotate: [1, -1, 1],
        }}
        transition={{
          duration: 5.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/10 p-2 text-violet-300">
            <Cpu size={17} />
          </div>
          {/* <div>
            <p className="text-xs font-semibold text-white">
              Experiment
            </p>
            <p className="text-[10px] text-white/35">
              without limits
            </p>
          </div> */}
        </div>
      </motion.div>
    </div>
  );
};

// ============================================================
// SECTION REVEAL
// ============================================================

const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);

  const inView = useInView(ref, {
    once: true,
    amount: 0.12,
  });

  return (
    <motion.div
      ref={ref}
      initial={{
        opacity: 0,
        y: 35,
        filter: 'blur(8px)',
      }}
      animate={
        inView
          ? {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
            }
          : {}
      }
      transition={{
        duration: 0.7,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// ============================================================
// TOOL CARD
// ============================================================

const ToolCard: React.FC<{
  tool: Tool;
  index: number;
}> = ({ tool, index }) => {
  const [hovered, setHovered] = useState(false);

  const primary = getPrimaryCategory(tool);
  const Icon = primary?.icon || Wrench;

  const cardRef = useRef<HTMLAnchorElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const rotateX = useSpring(
    useTransform(my, [-0.5, 0.5], [4, -4]),
    {
      stiffness: 180,
      damping: 22,
    }
  );

  const rotateY = useSpring(
    useTransform(mx, [-0.5, 0.5], [-4, 4]),
    {
      stiffness: 180,
      damping: 22,
    }
  );

  const handleMouseMove = (
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (!cardRef.current) return;

    const rect = cardRef.current.getBoundingClientRect();

    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const resetTilt = () => {
    mx.set(0);
    my.set(0);
    setHovered(false);
  };

  return (
    <motion.a
      ref={cardRef}
      href={tool.url}
      target="_blank"
      rel="noopener noreferrer"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={resetTilt}
      style={{
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
      }}
      initial={{
        opacity: 0,
        y: 30,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.08,
      }}
      transition={{
        duration: 0.55,
        delay: Math.min(index * 0.035, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative block h-full min-h-[315px] overflow-hidden rounded-[28px] border border-white/[0.075] bg-[#07101d]/80 p-[1px] shadow-[0_20px_60px_rgba(0,0,0,.20)] backdrop-blur-xl"
    >
      {/* hover border */}
      <motion.div
        className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-blue-500/30 via-transparent to-violet-500/20"
        animate={{
          opacity: hovered ? 1 : 0,
        }}
      />

      <div className="relative flex h-full flex-col rounded-[27px] bg-[#07101d]/95 p-5">
        {/* shine */}
        <motion.div
          className="pointer-events-none absolute -left-1/2 top-0 h-full w-1/2 rotate-[18deg] bg-gradient-to-r from-transparent via-white/[0.035] to-transparent"
          animate={{
            x: hovered ? '420%' : '-100%',
          }}
          transition={{
            duration: 0.8,
            ease: 'easeOut',
          }}
        />

        <div className="relative z-10 flex items-start justify-between gap-4">
          <motion.div
            animate={{
              y: hovered ? -2 : 0,
              rotate: hovered ? -3 : 0,
            }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.045]"
          >
            <Icon
              size={21}
              strokeWidth={1.7}
              className="text-blue-300"
            />
          </motion.div>

          <DifficultyBadge level={tool.difficulty} />
        </div>

        <div className="relative z-10 mt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="truncate text-lg font-semibold tracking-tight text-white">
              {tool.name}
            </h3>

            <motion.div
              animate={{
                x: hovered ? 2 : 0,
                y: hovered ? -2 : 0,
              }}
              className="text-white/20 transition-colors group-hover:text-blue-300"
            >
              <ArrowUpRight size={18} />
            </motion.div>
          </div>

          <p className="mt-2 line-clamp-3 text-sm leading-6 text-white/45">
            {tool.description}
          </p>
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
          {tool.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/[0.055] bg-white/[0.025] px-2.5 py-1 text-[10px] text-white/35"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="relative z-10 mt-auto pt-5">
          <div className="border-t border-white/[0.055] pt-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/20">
              Why use it
            </p>

            <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-white/45">
              {tool.whyUse}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="truncate text-[10px] text-white/20">
              {tool.categories
                .map((id) => getCategoryConfig(id)?.label)
                .join(' • ')}
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-400/15 bg-blue-500/10 px-3 py-2 text-[11px] font-semibold text-blue-300 transition group-hover:bg-blue-500/15">
              Open
              <ExternalLink size={12} />
            </span>
          </div>
        </div>
      </div>
    </motion.a>
  );
};

// ============================================================
// FEATURED CARD
// ============================================================

const FeaturedCard: React.FC<{
  tool: Tool;
  index: number;
}> = ({ tool, index }) => {
  const primary = getPrimaryCategory(tool);
  const Icon = primary?.icon || Wrench;

  return (
    <motion.a
      href={tool.url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{
        opacity: 0,
        y: 35,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.1,
      }}
      transition={{
        duration: 0.65,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{
        y: -8,
      }}
      className="group relative overflow-hidden rounded-[30px] border border-white/[0.075] bg-[#08111f] p-6 shadow-[0_25px_80px_rgba(0,0,0,.25)]"
    >
      <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-blue-500/[0.08] blur-[55px] transition duration-700 group-hover:bg-blue-500/[0.14]" />

      <div className="relative z-10 flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.04]">
          <Icon
            size={21}
            strokeWidth={1.7}
            className="text-blue-300"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-amber-400/15 bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
          <Star size={10} fill="currentColor" />
          Featured
        </div>
      </div>

      <div className="relative z-10 mt-7">
        <h3 className="text-xl font-semibold tracking-tight text-white">
          {tool.name}
        </h3>

        <p className="mt-2 text-sm leading-6 text-white/45">
          {tool.description}
        </p>
      </div>

      <div className="relative z-10 mt-6 flex items-center justify-between">
        <div className="flex gap-1.5">
          {tool.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/[0.035] px-2.5 py-1 text-[10px] text-white/35"
            >
              {tag}
            </span>
          ))}
        </div>

        <motion.div
          whileHover={{ rotate: 45 }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] text-white/35 transition-colors group-hover:border-blue-400/20 group-hover:text-blue-300"
        >
          <ArrowUpRight size={16} />
        </motion.div>
      </div>
    </motion.a>
  );
};

// ============================================================
// MAIN
// ============================================================

const SkilvynTools: React.FC = () => {
  const [selectedCategory, setSelectedCategory] =
    useState<string>('all');

  const [searchQuery, setSearchQuery] = useState('');

  const [difficultyFilter, setDifficultyFilter] = useState<
    'all' | 'Beginner' | 'Intermediate' | 'Advanced'
  >('all');

  const [showFilters, setShowFilters] = useState(false);

  const categoryIds = Object.keys(
    CATEGORY_CONFIG
  ) as (keyof typeof CATEGORY_CONFIG)[];

  const filteredTools = useMemo(() => {
    let result = TOOLS;

    if (selectedCategory !== 'all') {
      result = result.filter((tool) =>
        tool.categories.includes(selectedCategory)
      );
    }

    if (difficultyFilter !== 'all') {
      result = result.filter(
        (tool) => tool.difficulty === difficultyFilter
      );
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();

      result = result.filter((tool) => {
        const categoryNames = tool.categories
          .map((cat) => getCategoryConfig(cat)?.label || '')
          .join(' ')
          .toLowerCase();

        return (
          tool.name.toLowerCase().includes(query) ||
          tool.description.toLowerCase().includes(query) ||
          categoryNames.includes(query) ||
          tool.tags.some((tag) =>
            tag.toLowerCase().includes(query)
          ) ||
          tool.whyUse.toLowerCase().includes(query)
        );
      });
    }

    return result;
  }, [
    selectedCategory,
    difficultyFilter,
    searchQuery,
  ]);

  const featuredTools = useMemo(
    () => TOOLS.filter((tool) => tool.featured),
    []
  );

  const handleCategoryClick = useCallback(
    (category: string) => {
      setSelectedCategory(category);
    },
    []
  );

  const clearFilters = () => {
    setSelectedCategory('all');
    setDifficultyFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#040812] text-[#e8edf7]">
      <AmbientBackground />

      {/* ======================================================
          HERO
      ====================================================== */}

      <section className="relative overflow-hidden border-b border-white/[0.055]">
        <div className="mx-auto grid min-h-[760px] max-w-7xl items-center gap-8 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:px-10 lg:py-24">
          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/15 bg-blue-400/[0.06] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-300"
            >
              <Sparkles size={12} />
              {/* Practical learning infrastructure */}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.8,
                delay: 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="max-w-4xl text-5xl font-semibold leading-[0.98] tracking-[-0.045em] text-white sm:text-6xl lg:text-[76px]"
            >
              Don't just learn.
              <br />
              <span className="bg-gradient-to-r from-blue-300 via-cyan-200 to-violet-300 bg-clip-text text-transparent">
                Build with it.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.7,
                delay: 0.18,
              }}
              className="mt-7 max-w-2xl text-base leading-7 text-white/45 sm:text-lg"
            >
              A curated collection of compilers, simulators,
              playgrounds, labs and creative tools that turn
              concepts into things you can actually make.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.7,
                delay: 0.28,
              }}
              className="mt-9 flex flex-wrap gap-3"
            >
              <button
                onClick={() =>
                  document
                    .getElementById('tool-library')
                    ?.scrollIntoView({
                      behavior: 'smooth',
                    })
                }
                className="group inline-flex items-center gap-2 rounded-2xl bg-blue-500 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_15px_45px_rgba(37,99,235,.25)] transition hover:bg-blue-400"
              >
                Explore the library
                <ArrowUpRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>

              <button
                onClick={() =>
                  document
                    .getElementById('featured')
                    ?.scrollIntoView({
                      behavior: 'smooth',
                    })
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.035] px-5 py-3.5 text-sm font-semibold text-white/70 backdrop-blur-md transition hover:bg-white/[0.06] hover:text-white"
              >
                <Star size={16} />
                Featured picks
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: 0.8,
                delay: 0.42,
              }}
              className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-white/25"
            >
              <span className="flex items-center gap-2">
                <Layers3 size={14} />
                {TOOLS.length} curated resources
              </span>

              <span className="flex items-center gap-2">
                <Zap size={14} />
                {categoryIds.length} learning domains
              </span>

              <span className="flex items-center gap-2">
                <Award size={14} />
                Beginner → Advanced
              </span>
            </motion.div>
          </div>

          <HeroVisual />
        </div>
      </section>

      {/* ======================================================
          FEATURED
      ====================================================== */}

      <section
        id="featured"
        className="relative border-b border-white/[0.055]"
      >
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
          <Reveal>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-300/70">
                  <Star size={14} fill="currentColor" />
                  Hand-picked
                </div>

                <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Start with the good stuff.
                </h2>

                {/* <p className="mt-3 max-w-xl text-sm leading-6 text-white/35">
                  A few tools worth opening before you even
                  know what you're looking for.
                </p> */}
              </div>

              <span className="text-xs text-white/20">
                {featuredTools.length} featured resources
              </span>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {featuredTools.map((tool, index) => (
              <FeaturedCard
                key={tool.id}
                tool={tool}
                index={index}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          CATEGORY SHOWCASE
      ====================================================== */}

      <section className="relative border-b border-white/[0.055]">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
          <Reveal>
            <div className="max-w-2xl">
              {/* <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/25">
                Explore by discipline
              </div> */}

              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Pick a direction.
              </h2>

              {/* <p className="mt-3 text-sm leading-6 text-white/35">
                Coding, security, AI, electronics, design and
                everything in between — organized so you can
                actually find the right playground.
              </p> */}
            </div>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {categoryIds.map((category, index) => {
              const config = CATEGORY_CONFIG[category];
              const Icon = config.icon;

              const count = TOOLS.filter((tool) =>
                tool.categories.includes(category)
              ).length;

              return (
                <motion.button
                  key={category}
                  onClick={() => {
                    handleCategoryClick(category);
                    document
                      .getElementById('tool-library')
                      ?.scrollIntoView({
                        behavior: 'smooth',
                      });
                  }}
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  whileInView={{
                    opacity: 1,
                    y: 0,
                  }}
                  viewport={{
                    once: true,
                    amount: 0.08,
                  }}
                  transition={{
                    delay: index * 0.035,
                    duration: 0.5,
                  }}
                  whileHover={{
                    y: -5,
                  }}
                  className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition ${
                    selectedCategory === category
                      ? 'border-blue-400/25 bg-blue-500/[0.08]'
                      : 'border-white/[0.065] bg-white/[0.025] hover:border-white/[0.11] hover:bg-white/[0.04]'
                  }`}
                >
                  <div
                    className={`absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${config.accent} opacity-0 transition group-hover:opacity-70`}
                  />

                  <div className="flex items-center justify-between">
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.035] p-2.5 text-white/50 transition group-hover:text-blue-300">
                      <Icon size={17} />
                    </div>

                    <span className="text-[10px] text-white/20">
                      {count}
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-white/65">
                    {config.label}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================================================
          TOOL LIBRARY
      ====================================================== */}

      <section
        id="tool-library"
        className="relative"
      >
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
          <Reveal>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-300/70">
                  <Terminal size={14} />
                  Tool library
                </div>

                <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Find your next playground.
                </h2>

                {/* <p className="mt-3 max-w-xl text-sm leading-6 text-white/35">
                  Search by tool, technology, category, skill
                  level or what you want to build.
                </p> */}
              </div>

              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 text-xs text-white/30">
                Showing{' '}
                <span className="font-semibold text-white/70">
                  {filteredTools.length}
                </span>{' '}
                of {TOOLS.length}
              </div>
            </div>
          </Reveal>

          {/* Search */}
          <div className="mt-10 rounded-[26px] border border-white/[0.065] bg-white/[0.025] p-3 shadow-[0_20px_60px_rgba(0,0,0,.15)] backdrop-blur-xl">
            <div className="flex flex-col gap-3 lg:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20"
                />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) =>
                    setSearchQuery(e.target.value)
                  }
                  placeholder="Search tools, technologies, tags..."
                  className="h-12 w-full rounded-2xl border border-white/[0.055] bg-[#050b15] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-blue-400/25"
                />
              </div>

              <button
                onClick={() =>
                  setShowFilters((current) => !current)
                }
                className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl border px-5 text-sm font-medium transition ${
                  showFilters
                    ? 'border-blue-400/20 bg-blue-500/10 text-blue-300'
                    : 'border-white/[0.055] bg-[#050b15] text-white/45 hover:text-white'
                }`}
              >
                <Filter size={16} />
                Filters
                <ChevronDown
                  size={15}
                  className={`transition-transform ${
                    showFilters ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{
                    height: 0,
                    opacity: 0,
                  }}
                  animate={{
                    height: 'auto',
                    opacity: 1,
                  }}
                  exit={{
                    height: 0,
                    opacity: 0,
                  }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 border-t border-white/[0.055] pt-3">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          'all',
                          'Beginner',
                          'Intermediate',
                          'Advanced',
                        ] as const
                      ).map((level) => (
                        <button
                          key={level}
                          onClick={() =>
                            setDifficultyFilter(level)
                          }
                          className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                            difficultyFilter === level
                              ? 'border-blue-400/20 bg-blue-500/10 text-blue-300'
                              : 'border-white/[0.055] bg-white/[0.02] text-white/35 hover:text-white/60'
                          }`}
                        >
                          {level === 'all'
                            ? 'All levels'
                            : level}
                        </button>
                      ))}

                      {(searchQuery ||
                        selectedCategory !== 'all' ||
                        difficultyFilter !== 'all') && (
                        <button
                          onClick={clearFilters}
                          className="ml-auto rounded-xl px-3 py-2 text-xs text-white/25 transition hover:text-white/60"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* category rail */}
          <div className="mt-7 overflow-x-auto pb-2">
            <div className="flex min-w-max gap-2">
              <button
                onClick={() =>
                  handleCategoryClick('all')
                }
                className={`rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                  selectedCategory === 'all'
                    ? 'border-blue-400/20 bg-blue-500 text-white shadow-[0_8px_25px_rgba(37,99,235,.18)]'
                    : 'border-white/[0.055] bg-white/[0.025] text-white/35 hover:text-white/70'
                }`}
              >
                All tools
              </button>

              {categoryIds.map((category) => {
                const config = CATEGORY_CONFIG[category];
                const Icon = config.icon;

                return (
                  <button
                    key={category}
                    onClick={() =>
                      handleCategoryClick(category)
                    }
                    className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                      selectedCategory === category
                        ? 'border-blue-400/20 bg-blue-500 text-white shadow-[0_8px_25px_rgba(37,99,235,.18)]'
                        : 'border-white/[0.055] bg-white/[0.025] text-white/35 hover:text-white/70'
                    }`}
                  >
                    <Icon size={14} />
                    {config.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* results */}
          <div className="mt-8">
            <AnimatePresence mode="popLayout">
              {filteredTools.length > 0 ? (
                <motion.div
                  layout
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {filteredTools.map((tool, index) => (
                    <ToolCard
                      key={tool.id}
                      tool={tool}
                      index={index}
                    />
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  initial={{
                    opacity: 0,
                    scale: 0.98,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  className="rounded-[30px] border border-white/[0.06] bg-white/[0.02] px-6 py-24 text-center"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.035] text-white/20">
                    <Search size={23} />
                  </div>

                  <h3 className="mt-5 text-lg font-semibold text-white">
                    Nothing matched that search.
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/30">
                    Try a broader keyword, another category,
                    or clear the filters and start exploring.
                  </p>

                  <button
                    onClick={clearFilters}
                    className="mt-6 rounded-xl bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-400"
                  >
                    Reset filters
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ======================================================
          CTA
      ====================================================== */}

      <section className="relative overflow-hidden border-t border-white/[0.055]">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
          <motion.div
            initial={{
              opacity: 0,
              y: 30,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: true,
              amount: 0.15,
            }}
            transition={{
              duration: 0.8,
            }}
            className="relative overflow-hidden rounded-[38px] border border-blue-400/10 bg-gradient-to-br from-blue-500/[0.10] via-white/[0.025] to-violet-500/[0.08] px-7 py-16 text-center shadow-[0_30px_100px_rgba(0,0,0,.25)] sm:px-12"
          >
            <motion.div
              className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/[0.08] blur-[80px]"
              animate={{
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 7,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />

            <div className="relative z-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-blue-300">
                <Zap size={20} />
              </div>

              <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                Knowledge becomes useful
                <span className="text-blue-300">
                  {' '}
                  when you use it.
                </span>
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-white/35">
                Pick a tool. Break something. Build something.
                Figure out why it works. That's where the real
                learning starts.
              </p>

              <button
                onClick={() =>
                  document
                    .getElementById('tool-library')
                    ?.scrollIntoView({
                      behavior: 'smooth',
                    })
                }
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-[#07101d] shadow-xl transition hover:bg-blue-50"
              >
                Explore all tools
                <ArrowUpRight size={16} />
              </button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default SkilvynTools;