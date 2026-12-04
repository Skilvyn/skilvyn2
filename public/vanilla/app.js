// Skilvyn Vanilla JavaScript Application Logic

// --- Mock Data ---
const COMPETENCIES = [
  {
    id: 'articulation',
    name: 'Articulation & Discourse',
    shortName: 'Articulation',
    color: '#60A5FA',
    description: 'Structure rigorous oral and written arguments, present under pressure, and navigate complex interpersonal discussions.',
    quote: 'Ideas without structured expression remain dormant.',
    highlights: ['Socratic debate frameworks', 'Executive presentation structure', 'Conflict resolution protocols']
  },
  {
    id: 'discernment',
    name: 'Information Discernment',
    shortName: 'Discernment',
    color: '#D4AF37',
    description: 'Deconstruct media narratives, identify cognitive biases, interrogate statistics, and filter information rigorously.',
    quote: 'Clarity is the ultimate competitive advantage in an era of infinite noise.',
    highlights: ['Algorithmic feed deconstruction', 'Primary source forensics', 'Logical fallacy detection']
  },
  {
    id: 'enterprise',
    name: 'Economic Literacy & Enterprise',
    shortName: 'Enterprise',
    color: '#34D399',
    description: 'Demystify capital allocation, market dynamics, compounding, enterprise operations, and personal resource management.',
    quote: 'Understanding incentives is the first step toward genuine agency.',
    highlights: ['Microeconomic simulations', 'Unit economics modeling', 'Compound growth mechanics']
  },
  {
    id: 'computation',
    name: 'Computational Fluency',
    shortName: 'Computation',
    color: '#A78BFA',
    description: 'Harness algorithmic thinking, agentic workflows, systems modeling, and technical leverage responsibly.',
    quote: 'The machine is a cognitive amplifier; your mental model determines the output.',
    highlights: ['Mental models of computing', 'Agentic workflow design', 'Data privacy hygiene']
  },
  {
    id: 'agency',
    name: 'Personal Agency & Metacognition',
    shortName: 'Agency',
    color: '#F472B6',
    description: 'Master time architecture, attention hygiene, self-directed learning methods, and resilience in unstructured problems.',
    quote: 'Mastery over one\'s attention precedes mastery over any craft.',
    highlights: ['Attention debt mitigation', 'Deliberate practice protocols', 'Cognitive load management']
  },
  {
    id: 'civics',
    name: 'Institutional Literacy & Civics',
    shortName: 'Civics',
    color: '#FB923C',
    description: 'Decode how legal frameworks, civic institutions, governance mechanisms, and public policies actually function.',
    quote: 'Civilizations endure when citizens understand the machinery of collective decision-making.',
    highlights: ['Policy drafting workshops', 'Mock regulatory hearings', 'Civic governance mechanics']
  }
];

const STUDENT_NOTES = [
  {
    id: 'note-01',
    competencyId: 'articulation',
    title: 'The Pyramid Principle in High-Stakes Debate',
    author: 'Aria Chen',
    grade: 'Grade 11',
    school: 'St. Jude International Academy',
    date: 'Oct 2024',
    mentalModel: 'Top-down logic structuring developed by Barbara Minto. Start with the core conclusion (the governing thought), group supporting arguments into mutually exclusive and collectively exhaustive categories, and order points chronologically, structurally, or comparatively.',
    scenario: 'During a 3-minute timed school board hearing on student technology policies, starting with background data caused the committee to lose focus. Pivoting to the Pyramid Principle allowed leading with the key policy amendment, followed by 3 grouped pillars.',
    reflection: 'What governing thought summarizes your argument in under 12 words? Are your supporting arguments truly mutually exclusive?'
  },
  {
    id: 'note-02',
    competencyId: 'discernment',
    title: 'Deconstructing Clickbait & Statistical Truncation',
    author: 'Devon Malik',
    grade: 'Grade 10',
    school: 'Oakridge Collegiate',
    date: 'Nov 2024',
    mentalModel: 'Y-Axis Truncation & Denominator Blindness. Visual distortion in line and bar charts designed to exaggerate minor fluctuations, combined with reporting absolute numbers rather than base rates.',
    scenario: 'An article claiming "Student Screen Time Jumps 400%!" used a truncated chart starting at 3.8 hours and ending at 4.2 hours, creating the visual illusion of a four-fold increase when the real shift was 10%.',
    reflection: 'Always inspect the baseline axis. What is the denominator of this statistic? Who funded or published the primary data source?'
  },
  {
    id: 'note-03',
    competencyId: 'enterprise',
    title: 'Unit Economics of a Student-Led Campus Bakery',
    author: 'Sophie Dubois',
    grade: 'Grade 12',
    school: 'Westfield Academy',
    date: 'Jan 2025',
    mentalModel: 'Customer Acquisition Cost (CAC) vs Lifetime Value (LTV) and Contribution Margin. Distinguishing fixed overhead costs (oven lease) from variable costs per unit (flour, butter, packaging).',
    scenario: 'The club generated $1,200 in revenue but lost $140 because packaging and single-use supplies were not factored into the per-unit cost structure. Repricing with full contribution margins restored positive cash flow.',
    reflection: 'What are your direct variable costs per delivered unit? At what volume does your contribution margin cover total fixed overhead?'
  },
  {
    id: 'note-04',
    competencyId: 'agency',
    title: 'Attention Architecture: Managing Cognitive Residue',
    author: 'Liam O\'Connor',
    grade: 'Grade 9',
    school: 'Hillcrest Grammar School',
    date: 'Feb 2025',
    mentalModel: 'Cognitive Residue Theory (Dr. Sophie Leroy). When switching tasks, attention does not immediately follow; a portion remains stuck on the prior task, reducing cognitive bandwidth for up to 20 minutes.',
    scenario: 'Checking notifications every 8 minutes during physics study sessions created chronic attention fragmentation. Implementing 50-minute zero-interruption focus sprints improved problem-set completion speed by 40%.',
    reflection: 'What physical barriers can you put between your workspace and potential attention interrupts? How do you schedule deliberate transition intervals?'
  }
];

// --- SPA Router / Navigation ---
function navigateTo(pageId) {
  // Hide all pages
  document.querySelectorAll('.page-view').forEach(p => {
    p.classList.add('hidden');
  });

  // Show target page
  const target = document.getElementById(`page-${pageId}`);
  if (target) {
    target.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Update active nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('data-page') === pageId) {
      link.classList.add('text-white', 'border-b-2', 'border-[#2563EB]');
      link.classList.remove('text-[#94A3B8]');
    } else {
      link.classList.remove('text-white', 'border-b-2', 'border-[#2563EB]');
      link.classList.add('text-[#94A3B8]');
    }
  });

  // Re-trigger scroll reveal
  initScrollReveal();
}

// --- Note Reader Modal Logic ---
let currentActiveNote = null;

function openNoteModal(noteId) {
  const note = STUDENT_NOTES.find(n => n.id === noteId);
  if (!note) return;
  currentActiveNote = note;

  document.getElementById('modal-note-title').textContent = note.title;
  document.getElementById('modal-note-author').textContent = `${note.author} • ${note.grade} • ${note.school}`;
  document.getElementById('modal-note-content-model').textContent = note.mentalModel;
  document.getElementById('modal-note-content-scenario').textContent = note.scenario;
  document.getElementById('modal-note-content-reflection').textContent = note.reflection;

  switchNoteTab('model');

  const modal = document.getElementById('note-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeNoteModal() {
  const modal = document.getElementById('note-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function switchNoteTab(tab) {
  document.querySelectorAll('.note-tab-btn').forEach(btn => {
    btn.classList.remove('bg-[#2563EB]', 'text-white');
    btn.classList.add('bg-[#0E1A38]', 'text-[#94A3B8]');
  });
  const activeBtn = document.getElementById(`tab-btn-${tab}`);
  if (activeBtn) {
    activeBtn.classList.add('bg-[#2563EB]', 'text-white');
    activeBtn.classList.remove('bg-[#0E1A38]', 'text-[#94A3B8]');
  }

  document.querySelectorAll('.note-tab-pane').forEach(pane => pane.classList.add('hidden'));
  const activePane = document.getElementById(`tab-pane-${tab}`);
  if (activePane) activePane.classList.remove('hidden');
}

// --- 3D Three.js Tony Stark Inverted Möbius Strip (Avengers: Endgame) ---
function initHero3D() {
  const container = document.getElementById('hero-3d-container');
  if (!container || !window.THREE) return;

  const width = container.clientWidth || 500;
  const height = container.clientHeight || 450;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 1000);
  camera.position.set(0, 0, 7.5);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const mainGroup = new THREE.Group();
  mainGroup.position.set(0, 0, 0);
  mainGroup.rotation.x = 0.42;
  mainGroup.rotation.y = -0.28;
  mainGroup.rotation.z = 0.1;
  scene.add(mainGroup);

  // Möbius Strip Parametric Math (Compact scale)
  const ribbonWidth = 0.36;
  const uSegments = 140;
  const vSegments = 4;
  const Rx = 1.38;
  const Ry = 0.88;

  const getMobiusPoint = (u, v) => {
    const halfU = u / 2;
    const cosHalfU = Math.cos(halfU);
    const sinHalfU = Math.sin(halfU);
    const radX = Rx + v * cosHalfU;
    const radY = Ry + v * cosHalfU;
    const x = radX * Math.cos(u);
    const y = radY * Math.sin(u);
    const z = v * sinHalfU + Math.sin(2 * u) * 0.28;
    return new THREE.Vector3(x, y, z);
  };

  // Build Geometry
  const positions = [];
  const uvs = [];
  const indices = [];
  const linePositions = [];

  for (let i = 0; i <= uSegments; i++) {
    const u = (i / uSegments) * Math.PI * 2;
    for (let j = 0; j <= vSegments; j++) {
      const v = -ribbonWidth / 2 + (j / vSegments) * ribbonWidth;
      const p = getMobiusPoint(u, v);
      positions.push(p.x, p.y, p.z);
      uvs.push(i / uSegments, j / vSegments);
    }
  }

  const stride = vSegments + 1;
  for (let i = 0; i < uSegments; i++) {
    for (let j = 0; j < vSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);

      indices.push(a, b, c);
      indices.push(a, c, d);

      const pA = getMobiusPoint((i / uSegments) * Math.PI * 2, -ribbonWidth / 2 + (j / vSegments) * ribbonWidth);
      const pB = getMobiusPoint(((i + 1) / uSegments) * Math.PI * 2, -ribbonWidth / 2 + (j / vSegments) * ribbonWidth);
      const pC = getMobiusPoint(((i + 1) / uSegments) * Math.PI * 2, -ribbonWidth / 2 + ((j + 1) / vSegments) * ribbonWidth);
      const pD = getMobiusPoint((i / uSegments) * Math.PI * 2, -ribbonWidth / 2 + ((j + 1) / vSegments) * ribbonWidth);

      linePositions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
      linePositions.push(pB.x, pB.y, pB.z, pC.x, pC.y, pC.z);
      linePositions.push(pC.x, pC.y, pC.z, pD.x, pD.y, pD.z);
      linePositions.push(pD.x, pD.y, pD.z, pA.x, pA.y, pA.z);
      linePositions.push(pA.x, pA.y, pA.z, pC.x, pC.y, pC.z);
    }
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  ribbonGeo.setIndex(indices);
  ribbonGeo.computeVertexNormals();

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.2,
    metalness: 0.9,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  mainGroup.add(ribbonMesh);

  // Wireframe lattice lines
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  mainGroup.add(lines);

  // Laser Trajectory
  const edgePoints = [];
  const centerPoints = [];
  for (let i = 0; i <= 240; i++) {
    const u = (i / 240) * Math.PI * 4;
    edgePoints.push(getMobiusPoint(u, ribbonWidth / 2));
    centerPoints.push(getMobiusPoint(u, 0));
  }

  const edgeCurve = new THREE.CatmullRomCurve3(edgePoints, true);
  const edgeTubeGeo = new THREE.TubeGeometry(edgeCurve, 200, 0.015, 6, true);
  const laserMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
  const laserRail = new THREE.Mesh(edgeTubeGeo, laserMat);
  mainGroup.add(laserRail);

  const centerCurve = new THREE.CatmullRomCurve3(centerPoints, true);
  const centerTubeGeo = new THREE.TubeGeometry(centerCurve, 200, 0.012, 6, true);
  const laserMatGreen = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.8 });
  const laserRailCenter = new THREE.Mesh(centerTubeGeo, laserMatGreen);
  mainGroup.add(laserRailCenter);

  // Target Node
  const targetGroup = new THREE.Group();
  const reticleGeo = new THREE.RingGeometry(0.1, 0.12, 24);
  const reticleMat = new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide });
  const reticle = new THREE.Mesh(reticleGeo, reticleMat);
  targetGroup.add(reticle);
  mainGroup.add(targetGroup);

  // Ambient Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
  scene.add(ambientLight);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(4, 5, 5);
  scene.add(keyLight);
  const cyanLight = new THREE.PointLight(0x38bdf8, 4, 15);
  cyanLight.position.set(-4, -3, 3);
  scene.add(cyanLight);

  // Animation Loop
  let clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    mainGroup.rotation.y = elapsed * 0.18;
    mainGroup.rotation.x = 0.55 + Math.sin(elapsed * 0.4) * 0.08;

    const travelU = (elapsed * 0.4) % (Math.PI * 4);
    const targetPos = getMobiusPoint(travelU, ribbonWidth / 2);
    targetGroup.position.copy(targetPos);
    targetGroup.lookAt(camera.position);

    renderer.render(scene, camera);
  }
  animate();

  // Resize handler
  window.addEventListener('resize', () => {
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
}

// --- 3D Card Tilt ---
function initCardTilt() {
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const rotX = -(y / (rect.height / 2)) * 6;
      const rotY = (x / (rect.width / 2)) * 6;
      card.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.01, 1.01, 1.01)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  });
}

// --- Scroll Reveal ---
function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal-on-scroll');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, { threshold: 0.1 });

  reveals.forEach(r => observer.observe(r));
}

// --- Init on DOM Ready ---
document.addEventListener('DOMContentLoaded', () => {
  initHero3D();
  initCardTilt();
  initScrollReveal();

  // Mobile menu toggle
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }
});
