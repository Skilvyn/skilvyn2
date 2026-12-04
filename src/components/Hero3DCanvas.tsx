import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Exact Tony Stark "Inverted Möbius Strip" Holographic Time-GPS Simulation (Avengers: Endgame)
 * Scaled and centered with ample viewport padding to prevent any edge clipping.
 */
export const Hero3DCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || 550;
    let height = container.clientHeight || 500;

    // 1. Scene, Camera & High-Precision Renderer
    const scene = new THREE.Scene();
    // Centered camera looking straight at origin (0, 0, 0)
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Root Group - Centered at Origin
    const mainGroup = new THREE.Group();
    mainGroup.position.set(0, 0, 0);
    // Cinematic tilt angle matching the movie
    mainGroup.rotation.x = 0.42;
    mainGroup.rotation.y = -0.28;
    mainGroup.rotation.z = 0.1;
    scene.add(mainGroup);

    // 2. Parametric Inverted Möbius Strip Math (Comfortably scaled to stay well inside viewport)
    const ribbonWidth = 0.36; // Refined ribbon width
    const uSegments = 140;    // Ring subdivisions
    const vSegments = 4;      // Cross-width subdivisions
    const Rx = 1.38;          // Scaled X radius
    const Ry = 0.88;          // Scaled Y radius

    const getMobiusPoint = (u: number, v: number, target = new THREE.Vector3()) => {
      // u: 0 to 2*PI, v: -ribbonWidth/2 to ribbonWidth/2
      const halfU = u / 2;
      const cosHalfU = Math.cos(halfU);
      const sinHalfU = Math.sin(halfU);
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);

      // Inverted Möbius spatial coordinates with smooth saddle elevation
      const radX = Rx + v * cosHalfU;
      const radY = Ry + v * cosHalfU;

      const x = radX * cosU;
      const y = radY * sinU;
      const z = v * sinHalfU + Math.sin(2 * u) * 0.28;

      return target.set(x, y, z);
    };

    // 3. Build Triangulated Lattice Ribbon Geometry (Movie Truss Grid)
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const linePositions: number[] = [];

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

        // Two triangles with diagonal cross-brace for Stark truss look
        indices.push(a, b, c);
        indices.push(a, c, d);

        // Structural lattice wireframe edges
        const pA = getMobiusPoint((i / uSegments) * Math.PI * 2, -ribbonWidth / 2 + (j / vSegments) * ribbonWidth);
        const pB = getMobiusPoint(((i + 1) / uSegments) * Math.PI * 2, -ribbonWidth / 2 + (j / vSegments) * ribbonWidth);
        const pC = getMobiusPoint(((i + 1) / uSegments) * Math.PI * 2, -ribbonWidth / 2 + ((j + 1) / vSegments) * ribbonWidth);
        const pD = getMobiusPoint((i / uSegments) * Math.PI * 2, -ribbonWidth / 2 + ((j + 1) / vSegments) * ribbonWidth);

        // Quad border + diagonal brace
        linePositions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
        linePositions.push(pB.x, pB.y, pB.z, pC.x, pC.y, pC.z);
        linePositions.push(pC.x, pC.y, pC.z, pD.x, pD.y, pD.z);
        linePositions.push(pD.x, pD.y, pD.z, pA.x, pA.y, pA.z);
        linePositions.push(pA.x, pA.y, pA.z, pC.x, pC.y, pC.z); // Diagonal internal truss
      }
    }

    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    ribbonGeo.setIndex(indices);
    ribbonGeo.computeVertexNormals();

    // Translucent Metallic Silver / Titanium Facet Material
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      emissive: 0x0f172a,
      roughness: 0.15,
      metalness: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    mainGroup.add(ribbonMesh);

    // Silver / Cyan Structural Lattice Truss Lines
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.45,
    });
    const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
    mainGroup.add(lineSegments);

    // 4. Laser Energy Trajectory (Continuous Möbius Edge Beams)
    const edgePointsCount = 360;
    const edgePointsA: THREE.Vector3[] = [];
    const edgePointsB: THREE.Vector3[] = [];
    const centerPoints: THREE.Vector3[] = [];

    for (let i = 0; i <= edgePointsCount; i++) {
      const u = (i / edgePointsCount) * Math.PI * 4; // 2 full revolutions for complete closed edge
      edgePointsA.push(getMobiusPoint(u, ribbonWidth / 2));
      edgePointsB.push(getMobiusPoint(u, -ribbonWidth / 2));
      centerPoints.push(getMobiusPoint(u, 0));
    }

    // Glowing Neon Cyan Trajectory Rails
    const edgeCurveA = new THREE.CatmullRomCurve3(edgePointsA, true);
    const edgeTubeGeoA = new THREE.TubeGeometry(edgeCurveA, 280, 0.013, 8, true);
    const laserMatCyan = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const laserRailA = new THREE.Mesh(edgeTubeGeoA, laserMatCyan);
    mainGroup.add(laserRailA);

    // Center Laser Conduit (Neon Aqua / Greenish-Cyan as in the film)
    const centerCurve = new THREE.CatmullRomCurve3(centerPoints, true);
    const centerTubeGeo = new THREE.TubeGeometry(centerCurve, 280, 0.01, 8, true);
    const laserMatGreen = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const laserRailCenter = new THREE.Mesh(centerTubeGeo, laserMatGreen);
    mainGroup.add(laserRailCenter);

    // 5. Traveling Quantum Navigation Node (The Target Reticle Tracker)
    const targetGroup = new THREE.Group();
    
    // Outer Target Ring
    const reticleGeo = new THREE.RingGeometry(0.07, 0.085, 32);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const reticleMesh = new THREE.Mesh(reticleGeo, reticleMat);
    targetGroup.add(reticleMesh);

    // Inner Glowing Core Point
    const nodeCoreGeo = new THREE.SphereGeometry(0.025, 16, 16);
    const nodeCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    const nodeCoreMesh = new THREE.Mesh(nodeCoreGeo, nodeCoreMat);
    targetGroup.add(nodeCoreMesh);

    mainGroup.add(targetGroup);

    // 6. Deep Cosmic Background Stars (Fixed in World Space - Independent of Object Rotation)
    const particleCount = 60;
    const particleGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);

    const cCyan = new THREE.Color(0x38bdf8);
    const cSilver = new THREE.Color(0xe2e8f0);

    for (let i = 0; i < particleCount; i++) {
      // Scatter in wider background space
      pPositions[i * 3] = (Math.random() - 0.5) * 12;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pPositions[i * 3 + 2] = -2 - Math.random() * 4; // Keep behind the object in depth

      const col = Math.random() > 0.5 ? cCyan : cSilver;
      pColors[i * 3] = col.r;
      pColors[i * 3 + 1] = col.g;
      pColors[i * 3 + 2] = col.b;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.022,
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, pMat);
    scene.add(particles); // Added directly to scene, NOT mainGroup

    // 7. Multi-Angle Studio Lighting for Metallic Luster
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const cyanLight = new THREE.PointLight(0x38bdf8, 4.5, 18);
    cyanLight.position.set(-4, -3, 3);
    scene.add(cyanLight);

    const topRimLight = new THREE.DirectionalLight(0xd4af37, 1.2);
    topRimLight.position.set(0, 6, -3);
    scene.add(topRimLight);

    // 8. Interactive Pointer Orbit Controls
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let velocityX = 0;
    let velocityY = 0;
    let rotX = 0.42;
    let rotY = -0.28;
    let targetRotX = 0;
    let targetRotY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
      velocityX = 0;
      velocityY = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) {
        const rect = container.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        targetRotX = ny * 0.25;
        targetRotY = nx * 0.35;
        return;
      }

      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      velocityX = dx * 0.006;
      velocityY = dy * 0.006;

      rotY += velocityX;
      rotX += velocityY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for reliable dimension tracking across any screen / layout reflow
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    // 9. Fluid Hologram Animation Loop
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Inertia & Continuous cinematic orbit
      if (!isDragging) {
        velocityX *= 0.94;
        velocityY *= 0.94;
        rotY += velocityX;
        rotX += velocityY;

        rotY += 0.0035; // Gentle continuous spin
      }

      mainGroup.rotation.y = rotY + targetRotY;
      mainGroup.rotation.x = rotX + targetRotX;

      // Animate Quantum Target Reticle traversing along the continuous Möbius edge
      const travelU = (elapsed * 0.35) % (Math.PI * 4);
      const targetPos = getMobiusPoint(travelU, ribbonWidth / 2);
      targetGroup.position.copy(targetPos);
      targetGroup.lookAt(camera.position);

      // Subtle breathing luminescence on laser trajectories
      laserMatCyan.opacity = 0.75 + Math.sin(elapsed * 3.5) * 0.22;
      laserMatGreen.opacity = 0.7 + Math.cos(elapsed * 2.8) * 0.2;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);

      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      edgeTubeGeoA.dispose();
      laserMatCyan.dispose();
      centerTubeGeo.dispose();
      laserMatGreen.dispose();
      reticleGeo.dispose();
      reticleMat.dispose();
      nodeCoreGeo.dispose();
      nodeCoreMat.dispose();
      particleGeo.dispose();
      pMat.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[440px] sm:h-[480px] lg:h-[520px] flex items-center justify-center select-none">
      {/* Background Soft Stark Hologram Glow */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.08) 0%, rgba(45, 212, 191, 0.03) 35%, transparent 70%)',
        }}
      />

      {/* Pure 3D WebGL Canvas - Centered, no edge clipping */}
      <div 
        ref={containerRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none z-10 flex items-center justify-center"
      />
    </div>
  );
};
