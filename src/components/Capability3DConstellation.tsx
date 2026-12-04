import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { COMPETENCIES } from '../data/mockData';
import { Competency } from '../types';
import { Link } from 'react-router-dom';

export const Capability3DConstellation: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedComp, setSelectedComp] = useState<Competency>(COMPETENCIES[0]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const selectedIndexRef = useRef(0);

  useEffect(() => {
    const idx = COMPETENCIES.findIndex((c) => c.id === selectedComp.id);
    selectedIndexRef.current = idx >= 0 ? idx : 0;
  }, [selectedComp]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Central Core Sphere
    const coreGeo = new THREE.IcosahedronGeometry(0.7, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: 0x0f2766,
      roughness: 0.2,
      metalness: 0.9,
      wireframe: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    worldGroup.add(coreMesh);

    const coreWireMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const coreWire = new THREE.Mesh(coreGeo, coreWireMat);
    coreWire.scale.setScalar(1.05);
    worldGroup.add(coreWire);

    // 6 Orbital Nodes for the 6 Competencies
    const nodeCount = 6;
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeHitboxes: THREE.Mesh[] = [];
    const radius = 2.6;

    const colors = [
      0x3b82f6, // Communication
      0x60a5fa, // Logic
      0xd4af37, // Finance
      0x818cf8, // Research
      0xf59e0b, // Leadership
      0x38bdf8, // Digital
    ];

    const nodePositions: THREE.Vector3[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const angle = (i * Math.PI * 2) / nodeCount;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle * 2) * 0.4;
      const z = Math.sin(angle) * radius;
      const pos = new THREE.Vector3(x, y, z);
      nodePositions.push(pos);

      // Node Mesh
      const geo = new THREE.DodecahedronGeometry(0.3, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: 0.4,
        roughness: 0.1,
        metalness: 0.8,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.userData = { index: i };
      worldGroup.add(mesh);
      nodeMeshes.push(mesh);

      // Invisible larger click target
      const hitGeo = new THREE.SphereGeometry(0.5, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(pos);
      hitMesh.userData = { index: i };
      worldGroup.add(hitMesh);
      nodeHitboxes.push(hitMesh);
    }

    // Connect Nodes with 3D Lines
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.35,
    });
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      ...nodePositions,
      nodePositions[0],
    ]);
    const line = new THREE.Line(lineGeo, lineMat);
    worldGroup.add(line);

    // Orbital Ring
    const orbitRingGeo = new THREE.TorusGeometry(radius, 0.015, 16, 100);
    const orbitRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
    });
    const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
    orbitRing.rotation.x = Math.PI / 2;
    worldGroup.add(orbitRing);

    // Floating Stardust Particles
    const starGeo = new THREE.BufferGeometry();
    const starCount = 350;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPos[i] = (Math.random() - 0.5) * 12;
      starPos[i + 1] = (Math.random() - 0.5) * 8;
      starPos[i + 2] = (Math.random() - 0.5) * 10;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.03,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.6,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambient);

    const light1 = new THREE.PointLight(0x3b82f6, 3, 10);
    light1.position.set(3, 4, 3);
    scene.add(light1);

    const light2 = new THREE.PointLight(0xd4af37, 2, 10);
    light2.position.set(-3, -3, 3);
    scene.add(light2);

    // Interaction Variables
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(nodeHitboxes);

      if (intersects.length > 0) {
        const idx = intersects[0].object.userData.index;
        setHoveredIndex(idx);
        container.style.cursor = 'pointer';
      } else {
        setHoveredIndex(null);
        container.style.cursor = isDragging ? 'grabbing' : 'grab';
      }

      if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;

        worldGroup.rotation.y += deltaX * 0.008;
        worldGroup.rotation.x += deltaY * 0.008;

        previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (isDragging) {
        const deltaX = Math.abs(e.clientX - previousMousePosition.x);
        const deltaY = Math.abs(e.clientY - previousMousePosition.y);
        
        // If it was a click rather than drag
        if (deltaX < 5 && deltaY < 5) {
          raycaster.setFromCamera(mouse, camera);
          const intersects = raycaster.intersectObjects(nodeHitboxes);
          if (intersects.length > 0) {
            const idx = intersects[0].object.userData.index;
            setSelectedComp(COMPETENCIES[idx]);
          }
        }
      }
      isDragging = false;
    };

    container.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // Animation loop
    let reqId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      reqId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smooth auto rotation if not dragging
      if (!isDragging) {
        worldGroup.rotation.y += 0.003;
        worldGroup.rotation.x = Math.sin(elapsed * 0.3) * 0.15;
      }

      coreMesh.rotation.y = elapsed * 0.2;
      coreMesh.rotation.x = elapsed * 0.1;
      coreWire.rotation.y = -elapsed * 0.2;

      // Pulse and animate nodes
      nodeMeshes.forEach((mesh, i) => {
        mesh.rotation.x += 0.015;
        mesh.rotation.y += 0.02;

        const isCurrent = i === selectedIndexRef.current;
        const targetScale = isCurrent ? 1.4 : 1.0;
        mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(reqId);
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center" id="capability-3d-universe">
      
      {/* 3D Interactive Canvas Area */}
      <div className="lg:col-span-7 relative">
        <div className="w-full h-[400px] sm:h-[480px] rounded-3xl bg-[#060B18] border border-[#162343] relative overflow-hidden flex items-center justify-center shadow-2xl">
          <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Clean Node Selector */}
          <div className="absolute bottom-4 left-4 flex flex-wrap gap-1.5 max-w-sm">
            {COMPETENCIES.map((comp) => (
              <button
                key={comp.id}
                onClick={() => setSelectedComp(comp)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                  selectedComp.id === comp.id
                    ? 'bg-[#2563EB] text-white shadow-md'
                    : 'bg-[#0A1226]/80 text-[#94A3B8] hover:text-white border border-[#16223B]'
                }`}
              >
                {comp.shortName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Selected Competency Sleek Minimalist Showcase */}
      <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-[#080E1E] border border-[#172545] space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#60A5FA] font-mono text-xs font-semibold">
              Dimension {selectedComp.id.toUpperCase()}
            </span>
            <span className="text-[#94A3B8] text-xs">
              Grades 6–12
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-bold text-white font-sans-main">
            {selectedComp.name}
          </h3>

          <p className="text-sm text-[#94A3B8] leading-relaxed">
            {selectedComp.tagline}
          </p>
        </div>

        {/* 3 Core Highlights */}
        <div className="space-y-2.5 pt-2 border-t border-[#142038]">
          <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold block">
            Core Applied Capabilities
          </span>
          {(selectedComp.coreSkills || []).slice(0, 3).map((skill, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs text-[#CBD5E1]">
              <CheckCircle2 className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              <span>{skill}</span>
            </div>
          ))}
        </div>

        {/* Action Link */}
        <div className="pt-4 border-t border-[#142038] flex items-center justify-between">
          <span className="text-xs text-[#64748B]">Practical Simulation Labs</span>
          <Link
            to="/why-skilvyn"
            className="px-4 py-2 rounded-lg bg-[#0E1D3F] hover:bg-[#1E3A8A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span>Learn Philosophy</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#D4AF37]" />
          </Link>
        </div>

      </div>

    </div>
  );
};
