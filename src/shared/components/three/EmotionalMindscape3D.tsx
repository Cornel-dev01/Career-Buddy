import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HeartPulse } from 'lucide-react';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

export interface EmotionalMindscape3DProps {
  selectedMood: string;
  anxietyLevel: number;
  confidenceLevel: number;
  clarityLevel: number;
  fearsCount: number;
  hopesCount: number;
  celebratingFinish?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

export const EmotionalMindscape3D: React.FC<EmotionalMindscape3DProps> = ({
  selectedMood,
  anxietyLevel,
  confidenceLevel,
  clarityLevel,
  fearsCount,
  hopesCount,
  celebratingFinish = false,
  reducedMotion = false,
  className = 'h-full w-full',
}) => {
  const stateRef = useRef({
    selectedMood,
    anxietyLevel,
    confidenceLevel,
    clarityLevel,
    fearsCount,
    hopesCount,
    celebratingFinish,
  });
  stateRef.current = {
    selectedMood,
    anxietyLevel,
    confidenceLevel,
    clarityLevel,
    fearsCount,
    hopesCount,
    celebratingFinish,
  };

  const finaleTimerRef = useRef(0);

  useEffect(() => {
    if (celebratingFinish) {
      finaleTimerRef.current = 1.0;
    }
  }, [celebratingFinish]);

  const handleMount = useCallback(
    ({
      scene,
      camera,
      renderer,
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      let isDark = checkDark();

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;

      const skyColor = new THREE.Color(isDark ? 0x0f172a : 0xbae6fd);
      scene.background = skyColor;
      const fog = new THREE.FogExp2(skyColor.getHex(), 0.018);
      scene.fog = fog;

      camera.fov = 50;
      camera.position.set(0, 5.2, 13.5);
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.target.set(0, 1.6, 0);

      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e3a8a, 1.0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
      sunLight.position.set(12, 18, 10);
      scene.add(sunLight);

      // Calm Sanctuary Ocean
      const waterGeo = new THREE.PlaneGeometry(160, 160, 24, 24);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x0c4a6e : 0x38bdf8,
        roughness: 0.2,
        metalness: 0.5,
      });
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.y = -0.6;
      scene.add(water);

      // Sanctuary Island Base
      const islandGroup = new THREE.Group();
      scene.add(islandGroup);

      const rockBase = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 2.4, 1.4, 9),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, flatShading: true })
      );
      rockBase.position.y = -0.3;
      islandGroup.add(rockBase);

      const grassTop = new THREE.Mesh(
        new THREE.CylinderGeometry(4.35, 4.2, 0.35, 9),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, flatShading: true })
      );
      grassTop.position.y = 0.48;
      islandGroup.add(grassTop);

      // Stone Pedestal & Beacon Crystal
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.4, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6, flatShading: true })
      );
      pedestal.position.y = 0.9;
      islandGroup.add(pedestal);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x14b8a6,
        emissive: 0x0d9488,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        metalness: 0.4,
        flatShading: true,
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
      crystal.position.y = 2.4;
      islandGroup.add(crystal);

      // Confidence Protective Aura Dome
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
      });
      const auraDome = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), auraMat);
      auraDome.position.y = 2.2;
      islandGroup.add(auraDome);

      // Clarity Compass Ring
      const compassMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.55,
      });
      const compassRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.2, 0.06, 8, 40),
        compassMat
      );
      compassRing.rotation.x = Math.PI / 2;
      compassRing.position.y = 0.72;
      islandGroup.add(compassRing);

      // Dynamic Weather Clouds (react to Anxiety)
      const weatherClouds: THREE.Group[] = [];
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      for (let i = 0; i < 6; i++) {
        const cg = new THREE.Group();
        [
          [0, 0, 0, 0.95],
          [-0.75, -0.1, 0, 0.7],
          [0.75, -0.1, 0, 0.75],
        ].forEach(([cx, cy, cz, r]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), cloudMat);
          puff.position.set(cx, cy, cz);
          cg.add(puff);
        });
        const angle = (i / 6) * Math.PI * 2;
        cg.position.set(Math.cos(angle) * 5.2, 4.6 + (i % 2) * 0.6, Math.sin(angle) * 4.2);
        scene.add(cg);
        weatherClouds.push(cg);
      }

      // Rain / Mist Particles (intensity driven by Anxiety)
      const RAIN_COUNT = 80;
      const rainPos = new Float32Array(RAIN_COUNT * 3);
      for (let i = 0; i < RAIN_COUNT; i++) {
        rainPos[i * 3] = (Math.random() - 0.5) * 12;
        rainPos[i * 3 + 1] = Math.random() * 7;
        rainPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
      const rainMat = new THREE.PointsMaterial({
        color: 0x7dd3fc,
        size: 0.14,
        transparent: true,
        opacity: 0,
      });
      const rainPoints = new THREE.Points(rainGeo, rainMat);
      scene.add(rainPoints);

      // Storm Wisps (1 per Fear)
      const wisps: THREE.Mesh[] = [];
      const wispGeo = new THREE.DodecahedronGeometry(0.32, 0);
      const wispMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.7,
        flatShading: true,
      });
      for (let i = 0; i < 10; i++) {
        const w = new THREE.Mesh(wispGeo, wispMat);
        w.visible = false;
        scene.add(w);
        wisps.push(w);
      }

      // Golden Fireflies (1+ per Hope)
      const fireflies: THREE.Mesh[] = [];
      const ffGeo = new THREE.SphereGeometry(0.14, 8, 8);
      const ffMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      for (let i = 0; i < 12; i++) {
        const f = new THREE.Mesh(ffGeo, ffMat);
        f.visible = false;
        scene.add(f);
        fireflies.push(f);
      }

      // Clear-Sky Aurora Finale Ring & Celebration Sparks
      const auroraMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const auroraRing = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.6, 40), auroraMat);
      auroraRing.rotation.x = Math.PI / 2;
      auroraRing.position.y = 2.2;
      scene.add(auroraRing);

      const observer = new MutationObserver(() => {
        isDark = checkDark();
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });

      let frameId = 0;
      const clock = new THREE.Clock();

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.getElapsedTime();
        const st = stateRef.current;

        const isFinale = finaleTimerRef.current > 0;
        if (isFinale) {
          finaleTimerRef.current = Math.max(0, finaleTimerRef.current - dt * 0.45);
          const progress = 1 - finaleTimerRef.current;
          auroraMat.opacity = Math.sin(progress * Math.PI) * 0.85;
          auroraRing.scale.setScalar(1 + progress * 2.4);
          auroraRing.position.y = 2.2 + progress * 2.5;
        } else {
          auroraMat.opacity = 0;
        }

        const effectiveAnxiety = isFinale ? 1 : st.anxietyLevel;
        const effectiveClarity = isFinale ? 10 : st.clarityLevel;
        const effectiveConfidence = isFinale ? 10 : st.confidenceLevel;

        // Sky & Fog Color shift smoothly with Anxiety + Dark Mode
        const calmHex = isDark ? 0x0f172a : 0xbae6fd;
        const stormHex = isDark ? 0x1e1b4b : 0x94a3b8;
        const anxietyRatio = Math.max(0, (effectiveAnxiety - 2) / 8);
        skyColor.setHex(calmHex).lerp(new THREE.Color(stormHex), anxietyRatio * 0.75);
        scene.background = skyColor;
        fog.color.copy(skyColor);
        fog.density = 0.008 + (10 - effectiveClarity) * 0.0028;

        // Beacon Crystal & Confidence Aura Shield
        crystal.rotation.y = t * 0.7;
        crystal.position.y = 2.2 + (effectiveConfidence / 10) * 0.55 + Math.sin(t * 2) * 0.12;
        crystalMat.emissiveIntensity = 0.35 + (effectiveConfidence / 10) * 0.75;

        const auraScale = 0.75 + (effectiveConfidence / 10) * 0.55;
        auraDome.scale.setScalar(auraScale);
        auraDome.rotation.y = -t * 0.35;
        auraMat.opacity = 0.12 + (effectiveConfidence / 10) * 0.28;

        // Clarity Compass Ring
        compassRing.rotation.z = t * 0.25;
        compassMat.opacity = 0.2 + (effectiveClarity / 10) * 0.65;

        // Weather Clouds & Rain
        const cloudTint = new THREE.Color(0xffffff).lerp(
          new THREE.Color(0x64748b),
          anxietyRatio * 0.8
        );
        cloudMat.color.copy(cloudTint);
        cloudMat.opacity = isFinale ? 0.15 : 0.4 + anxietyRatio * 0.5;
        weatherClouds.forEach((c, idx) => {
          const ang = t * 0.12 + (idx / 6) * Math.PI * 2;
          const rad = 5.4 + (isFinale ? 4.5 : 0);
          c.position.x = Math.cos(ang) * rad;
          c.position.z = Math.sin(ang) * rad;
        });

        // Rain falls when Anxiety >= 5
        if (effectiveAnxiety >= 5 && !isFinale) {
          rainMat.opacity = ((effectiveAnxiety - 4) / 6) * 0.65;
          for (let i = 0; i < RAIN_COUNT; i++) {
            rainPos[i * 3 + 1] -= dt * (6 + effectiveAnxiety * 0.6);
            if (rainPos[i * 3 + 1] < 0) rainPos[i * 3 + 1] = 6.8;
          }
          rainGeo.attributes.position.needsUpdate = true;
        } else {
          rainMat.opacity = 0;
        }

        // Storm Wisps (Fears)
        wisps.forEach((w, idx) => {
          w.visible = idx < st.fearsCount && !isFinale;
          if (w.visible) {
            const ang = t * 0.45 + idx * 1.1;
            w.position.set(
              Math.cos(ang) * 4.4,
              1.6 + Math.sin(t * 1.8 + idx) * 0.35,
              Math.sin(ang) * 4.4
            );
            w.rotation.y = t + idx;
          }
        });

        // Golden Fireflies (Hopes)
        const visibleFlies = Math.max(2, Math.min(12, st.hopesCount * 2 + (isFinale ? 4 : 0)));
        fireflies.forEach((f, idx) => {
          f.visible = idx < visibleFlies;
          if (f.visible) {
            const ang = -t * 0.85 + idx * 0.9;
            const rad = 2.0 + (idx % 3) * 0.55;
            f.position.set(
              Math.cos(ang) * rad,
              1.4 + (idx % 4) * 0.45 + Math.sin(t * 2.6 + idx) * 0.3 + (isFinale ? 1.2 : 0),
              Math.sin(ang) * rad
            );
          }
        });

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        controls.dispose();
      };
    },
    []
  );

  if (reducedMotion) {
    const calmness = Math.max(1, 11 - anxietyLevel);
    const mindNodes: TreeNodeItem[] = [
      {
        id: 'mind-confidence',
        meta: 'Signal 1',
        title: `Confidence · ${confidenceLevel}/10`,
        subtitle: confidenceLevel >= 7 ? 'Feeling steady and ready to explore.' : 'Growing one small quest at a time.',
        badge: `${confidenceLevel * 10}%`,
        badgeTone: 'emerald',
        dotColor: '#10b981',
      },
      {
        id: 'mind-calmness',
        meta: 'Signal 2',
        title: `Calmness · ${calmness}/10`,
        subtitle: `Stress level is ${anxietyLevel}/10 — take a breath whenever you need.`,
        badge: `${calmness * 10}%`,
        badgeTone: 'cyan',
        dotColor: '#06b6d4',
      },
      {
        id: 'mind-clarity',
        meta: 'Signal 3',
        title: `Clarity · ${clarityLevel}/10`,
        subtitle: 'How clear your future direction feels right now.',
        badge: `${clarityLevel * 10}%`,
        badgeTone: 'teal',
        dotColor: '#14b8a6',
      },
      ...(hopesCount > 0 || fearsCount > 0
        ? [
            {
              id: 'mind-journal',
              meta: 'Reflections',
              title: `${hopesCount} Hopes · ${fearsCount} Worries Recorded`,
              subtitle: 'Shared safely with your mentor to guide your roadmap.',
              badge: `${hopesCount + fearsCount} Notes`,
              badgeTone: 'amber' as const,
              dotColor: '#f59e0b',
            },
          ]
        : []),
    ];

    return (
      <InteractiveTree2D
        rootTitle={`Mindscape Sanctuary · ${selectedMood}`}
        rootSubtitle="2D Emotional Map — updates live as you adjust your sliders"
        rootBadge="2D Tree"
        rootIcon={<HeartPulse className="h-5 w-5" />}
        nodes={mindNodes}
        className="border-0 shadow-none rounded-none"
      />
    );
  }

  return (
    <ThreeCanvasBase
      className={className}
      reducedMotion={reducedMotion}
      onMountScene={handleMount}
    />
  );
};
