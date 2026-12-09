import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Award } from 'lucide-react';
import type { AchievementBadge } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

interface TrophyVault3DProps {
  achievements: AchievementBadge[];
  reducedMotion?: boolean;
}

interface TrophyMaterials {
  obsidian: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  silver: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  crystal: THREE.MeshPhysicalMaterial;
  parchment: THREE.MeshStandardMaterial;
  coreGlow: THREE.MeshStandardMaterial;
}

function createMaterials(unlocked: boolean): TrophyMaterials {
  if (!unlocked) {
    const ghostMetal = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.45,
      roughness: 0.55,
      transparent: true,
      opacity: 0.38,
    });
    const ghostCrystal = new THREE.MeshPhysicalMaterial({
      color: 0x475569,
      metalness: 0.1,
      roughness: 0.35,
      transparent: true,
      opacity: 0.25,
    });
    const ghostGlow = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x1e293b,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      transparent: true,
      opacity: 0.4,
    });
    return {
      obsidian: new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.3,
        roughness: 0.6,
        transparent: true,
        opacity: 0.55,
      }),
      gold: ghostMetal,
      silver: ghostMetal,
      bronze: ghostMetal,
      crystal: ghostCrystal,
      parchment: ghostMetal,
      coreGlow: ghostGlow,
    };
  }

  return {
    obsidian: new THREE.MeshStandardMaterial({
      color: 0x121822,
      metalness: 0.45,
      roughness: 0.28,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xf7c948,
      metalness: 0.92,
      roughness: 0.18,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.94,
      roughness: 0.15,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xb87333,
      metalness: 0.85,
      roughness: 0.28,
    }),
    crystal: new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.65,
      transparent: true,
      opacity: 0.9,
      ior: 1.5,
      thickness: 0.8,
    }),
    parchment: new THREE.MeshStandardMaterial({
      color: 0xf3e5ab,
      metalness: 0.05,
      roughness: 0.72,
    }),
    coreGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffd166,
      emissiveIntensity: 2.2,
      roughness: 0.1,
    }),
  };
}

function createPlaqueMesh(title: string, subtitle: string, unlocked: boolean): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = unlocked ? 'rgba(15, 28, 46, 0.92)' : 'rgba(15, 23, 36, 0.78)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = unlocked ? '#67e8f9' : '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = unlocked ? '#f8fafc' : '#94a3b8';
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const clipped = title.length > 24 ? `${title.slice(0, 22)}…` : title;
    ctx.fillText(clipped.toUpperCase(), canvas.width / 2, 72);

    ctx.fillStyle = unlocked ? '#67e8f9' : '#64748b';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: unlocked ? 0.96 : 0.72,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.66), mat);
  mesh.position.set(0, 0.42, 1.02);
  mesh.rotation.x = -0.35;
  return mesh;
}

function addBaseTier(
  group: THREE.Group,
  mats: TrophyMaterials,
  w = 1.6,
  h = 0.24,
  d = 1.2,
  accentColor = 0x38bdf8,
  unlocked = true
) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.obsidian);
  base.position.y = h / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, 0.035, d + 0.04),
    new THREE.MeshStandardMaterial({
      color: unlocked ? accentColor : 0x475569,
      emissive: unlocked ? accentColor : 0x000000,
      emissiveIntensity: unlocked ? 0.85 : 0,
      metalness: 0.7,
      roughness: 0.2,
    })
  );
  trim.position.y = h;
  group.add(trim);
}

// 1. Star Spire Trophy
function buildStarTrophy(mats: TrophyMaterials, unlocked: boolean): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, 1.5, 0.26, 1.1, 0x38bdf8, unlocked);

  const spireGeo = new THREE.ConeGeometry(0.42, 1.9, 4);
  const spire = new THREE.Mesh(spireGeo, mats.obsidian);
  spire.position.y = 1.2;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  g.add(spire);

  const starGroup = new THREE.Group();
  starGroup.position.y = 2.45;
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 4), mats.silver);
    const angle = (i / 6) * Math.PI * 2;
    ray.position.set(Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0);
    ray.rotation.z = angle - Math.PI / 2;
    ray.castShadow = true;
    starGroup.add(ray);
  }
  const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.silver);
  centerGem.castShadow = true;
  starGroup.add(centerGem);
  g.add(starGroup);

  return g;
}

// 2. Crystal Winged Eagle Trophy
function buildEagleTrophy(mats: TrophyMaterials, unlocked: boolean): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, 1.55, 0.24, 1.15, 0x94a3b8, unlocked);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.65, 6), mats.crystal);
  col.position.y = 1.08;
  col.castShadow = true;
  g.add(col);

  const eagleBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.45, 6, 10), mats.silver);
  eagleBody.position.set(0, 2.25, 0);
  eagleBody.rotation.x = 0.2;
  eagleBody.castShadow = true;
  g.add(eagleBody);

  const eagleHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), mats.silver);
  eagleHead.position.set(0, 2.6, 0.08);
  g.add(eagleHead);

  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const feather = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.72 + f * 0.14, 0.06),
        mats.silver
      );
      feather.position.set(side * (0.28 + f * 0.14), 2.35 + f * 0.12, -0.05);
      feather.rotation.z = -side * (0.35 + f * 0.1);
      feather.castShadow = true;
      wing.add(feather);
    }
    g.add(wing);
  }

  return g;
}

// 3. Gold Elysian Cup
function buildElysianCup(mats: TrophyMaterials, unlocked: boolean): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, 1.7, 0.3, 1.3, 0xfbbf24, unlocked);

  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.18, 0.45),
    new THREE.Vector2(0.14, 0.95),
    new THREE.Vector2(0.28, 1.2),
    new THREE.Vector2(0.68, 1.75),
    new THREE.Vector2(0.75, 2.35),
    new THREE.Vector2(0.62, 2.35),
    new THREE.Vector2(0.55, 1.8),
    new THREE.Vector2(0.1, 1.3),
    new THREE.Vector2(0.0, 1.25),
  ];
  const cupGeo = new THREE.LatheGeometry(points, 28);
  const cup = new THREE.Mesh(cupGeo, mats.gold);
  cup.position.y = 0.3;
  cup.castShadow = true;
  g.add(cup);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), mats.coreGlow);
  core.position.set(0, 2.05, 0.44);
  g.add(core);

  if (unlocked) {
    const cupLight = new THREE.PointLight(0xffcf56, 2.4, 4.5);
    cupLight.position.set(0, 2.05, 0.7);
    g.add(cupLight);
  }

  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, 2.45, 0),
      new THREE.Vector3(side * 1.05, 2.55, 0),
      new THREE.Vector3(side * 1.0, 1.85, 0),
      new THREE.Vector3(side * 0.52, 1.6, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.065, 8, false), mats.gold);
    handle.castShadow = true;
    g.add(handle);
  }

  const lid = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 24), mats.gold);
  lid.position.y = 2.82;
  g.add(lid);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.gold);
  finial.position.y = 3.22;
  g.add(finial);

  return g;
}

// 4. Bronze Guild Shield
function buildGuildShield(mats: TrophyMaterials, unlocked: boolean): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, 1.55, 0.24, 1.15, 0xd97706, unlocked);

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 1.05);
  shieldShape.lineTo(0.75, 0.72);
  shieldShape.lineTo(0.66, -0.35);
  shieldShape.quadraticCurveTo(0.42, -0.85, 0, -1.05);
  shieldShape.quadraticCurveTo(-0.42, -0.85, -0.66, -0.35);
  shieldShape.lineTo(-0.75, 0.72);
  shieldShape.closePath();

  const extrudeSettings = {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  };
  const shieldMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shieldShape, extrudeSettings), mats.bronze);
  shieldMesh.position.set(0, 1.48, -0.08);
  shieldMesh.castShadow = true;
  g.add(shieldMesh);

  for (const angle of [0.58, -0.58]) {
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.45, 0.04), mats.silver);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.08), mats.gold);
    guard.position.y = -0.5;
    sword.add(blade, guard);
    sword.position.set(0, 1.48, 0.14);
    sword.rotation.z = angle;
    g.add(sword);
  }

  return g;
}

// 5. Loremaster Scroll
function buildLoremasterScroll(mats: TrophyMaterials, unlocked: boolean): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, 1.55, 0.24, 1.15, 0xfbbf24, unlocked);

  const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.2, 0.06), mats.parchment);
  sheet.position.set(0, 1.05, 0);
  sheet.rotation.x = -0.45;
  sheet.castShadow = true;
  g.add(sheet);

  for (const offsetY of [-0.55, 0.55]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.38, 16), mats.gold);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, 1.05 + offsetY * 0.88, -offsetY * 0.42);
    roller.castShadow = true;
    g.add(roller);
  }

  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), mats.coreGlow);
  seal.rotation.x = Math.PI / 2 - 0.45;
  seal.position.set(0, 1.06, 0.05);
  g.add(seal);

  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.05, 5), mats.silver);
  quill.position.set(0.42, 1.48, 0.12);
  quill.rotation.z = -0.52;
  quill.castShadow = true;
  g.add(quill);

  return g;
}

type TrophyBuilder = (mats: TrophyMaterials, unlocked: boolean) => THREE.Group;

const TROPHY_BUILDERS: TrophyBuilder[] = [
  buildStarTrophy,
  buildEagleTrophy,
  buildElysianCup,
  buildGuildShield,
  buildLoremasterScroll,
];

function getBuilderForBadge(badge: AchievementBadge, index: number): TrophyBuilder {
  const id = badge.id.toLowerCase();
  if (id.includes('star') || id.includes('story')) return buildStarTrophy;
  if (id.includes('mind') || id.includes('eagle') || id.includes('emotion')) return buildEagleTrophy;
  if (id.includes('grad') || id.includes('cup') || id.includes('master')) return buildElysianCup;
  if (id.includes('shield') || id.includes('career') || id.includes('quest')) return buildGuildShield;
  if (id.includes('scroll') || id.includes('reflection') || id.includes('journal')) return buildLoremasterScroll;
  return TROPHY_BUILDERS[index % TROPHY_BUILDERS.length];
}

export const TrophyVault3D: React.FC<TrophyVault3DProps> = ({
  achievements,
  reducedMotion = false,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [vaultFilter, setVaultFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const selectedIndexRef = React.useRef<number>(-1);

  const selectTrophy = useCallback((idx: number) => {
    selectedIndexRef.current = idx;
    setSelectedIndex(idx);
  }, []);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements]
  );

  const activeBadge = selectedIndex >= 0 ? achievements[selectedIndex] : null;

  const onMountScene = useCallback(
    ({
      scene,
      camera,
      renderer,
      container,
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      container: HTMLElement;
    }) => {
      const count = Math.max(achievements.length, 1);
      const spacing = 3.1;
      const plinthWidth = Math.max(15.6, count * spacing + 1.8);

      const checkDark = () => document.documentElement.classList.contains('dark');
      let isDark = checkDark();

      // Studio gallery atmosphere (adapts to Light / Dark site theme)
      const lightBg = new THREE.Color(0xeef4f9);
      const darkBg = new THREE.Color(0x0b1017);
      scene.background = (isDark ? darkBg : lightBg).clone();
      const fog = new THREE.FogExp2(isDark ? 0x0b1017 : 0xeef4f9, isDark ? 0.02 : 0.014);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.15 : 1.05;

      const overviewPos = new THREE.Vector3(0, 4.4, Math.max(13.2, count * 2.15));
      const overviewTarget = new THREE.Vector3(0, 1.5, 0);
      camera.position.copy(overviewPos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false; // Keep page scrolling smooth inside /toolkit
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.minPolarAngle = Math.PI * 0.16;
      controls.target.copy(overviewTarget);

      // Lighting
      const ambient = new THREE.AmbientLight(
        isDark ? 0xb8c7e0 : 0xffffff,
        isDark ? 0.42 : 1.05
      );
      scene.add(ambient);

      const hemi = new THREE.HemisphereLight(
        isDark ? 0x93c5fd : 0xffffff,
        isDark ? 0x0f172a : 0xcbd5e1,
        isDark ? 0.25 : 0.75
      );
      scene.add(hemi);

      const keySpot = new THREE.SpotLight(0xfff5e4, isDark ? 150 : 120);
      keySpot.position.set(0, 12, 8);
      keySpot.angle = Math.PI / 3.4;
      keySpot.penumbra = 0.55;
      keySpot.decay = 1.6;
      keySpot.castShadow = true;
      keySpot.shadow.mapSize.set(1024, 1024);
      keySpot.shadow.bias = -0.0005;
      scene.add(keySpot);

      const rimLeft = new THREE.PointLight(0x38bdf8, isDark ? 18 : 10, 26);
      rimLeft.position.set(-plinthWidth * 0.6, 5, -5);
      scene.add(rimLeft);

      const rimRight = new THREE.PointLight(0xfbbf24, isDark ? 14 : 8, 26);
      rimRight.position.set(plinthWidth * 0.6, 5, -5);
      scene.add(rimRight);

      // Floor & gallery backdrop
      const floorMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x0d131d : 0xdbe4ef,
        roughness: isDark ? 0.26 : 0.34,
        metalness: isDark ? 0.42 : 0.14,
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wallMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x0e1522 : 0xe4ecf5,
        roughness: 0.72,
        metalness: isDark ? 0.2 : 0.05,
      });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(54, 22), wallMat);
      backWall.position.set(0, 10, -8);
      scene.add(backWall);

      // Main Obsidian / Slate Showcase Plinth with Cyan LED Strip
      const plinthGroup = new THREE.Group();
      const plinthBaseMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x161f2d : 0x334155,
        metalness: isDark ? 0.65 : 0.48,
        roughness: 0.28,
      });
      const plinthBase = new THREE.Mesh(
        new THREE.BoxGeometry(plinthWidth, 0.85, 3.6),
        plinthBaseMat
      );
      plinthBase.position.y = 0.425;
      plinthBase.receiveShadow = true;
      plinthBase.castShadow = true;
      plinthGroup.add(plinthBase);

      const plinthTopMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1f2b3d : 0x475569,
        metalness: isDark ? 0.75 : 0.55,
        roughness: 0.18,
      });
      const plinthTop = new THREE.Mesh(
        new THREE.BoxGeometry(plinthWidth + 0.2, 0.08, 3.8),
        plinthTopMat
      );
      plinthTop.position.y = 0.89;
      plinthTop.receiveShadow = true;
      plinthGroup.add(plinthTop);

      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: isDark ? 2.0 : 1.35,
        roughness: 0.1,
      });
      const ledFront = new THREE.Mesh(
        new THREE.BoxGeometry(plinthWidth + 0.22, 0.045, 0.06),
        ledMat
      );
      ledFront.position.set(0, 0.45, 1.82);
      plinthGroup.add(ledFront);
      scene.add(plinthGroup);

      // Sync theme changes dynamically
      const themeObserver = new MutationObserver(() => {
        isDark = checkDark();
        const bg = isDark ? darkBg : lightBg;
        scene.background = bg.clone();
        fog.color.copy(bg);
        fog.density = isDark ? 0.02 : 0.014;
        renderer.toneMappingExposure = isDark ? 1.15 : 1.05;

        ambient.color.setHex(isDark ? 0xb8c7e0 : 0xffffff);
        ambient.intensity = isDark ? 0.42 : 1.05;
        hemi.color.setHex(isDark ? 0x93c5fd : 0xffffff);
        hemi.groundColor.setHex(isDark ? 0x0f172a : 0xcbd5e1);
        hemi.intensity = isDark ? 0.25 : 0.75;
        keySpot.intensity = isDark ? 150 : 120;
        rimLeft.intensity = isDark ? 18 : 10;
        rimRight.intensity = isDark ? 14 : 8;

        floorMat.color.setHex(isDark ? 0x0d131d : 0xdbe4ef);
        floorMat.roughness = isDark ? 0.26 : 0.34;
        floorMat.metalness = isDark ? 0.42 : 0.14;
        wallMat.color.setHex(isDark ? 0x0e1522 : 0xe4ecf5);
        wallMat.metalness = isDark ? 0.2 : 0.05;
        plinthBaseMat.color.setHex(isDark ? 0x161f2d : 0x334155);
        plinthTopMat.color.setHex(isDark ? 0x1f2b3d : 0x475569);
        ledMat.emissiveIntensity = isDark ? 2.0 : 1.35;
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });

      // Populate Trophies & Plaques
      const trophyGroups: THREE.Group[] = [];
      const startX = -((count - 1) * spacing) / 2;

      achievements.forEach((badge, idx) => {
        const xPos = startX + idx * spacing;
        const mats = createMaterials(badge.unlocked);
        const builder = getBuilderForBadge(badge, idx);
        const trophyGroup = builder(mats, badge.unlocked);
        trophyGroup.position.set(xPos, 0.93, 0);
        trophyGroup.userData = { index: idx };

        const plaque = createPlaqueMesh(
          badge.title,
          badge.unlocked ? 'UNLOCKED' : 'LOCKED',
          badge.unlocked
        );
        trophyGroup.add(plaque);

        scene.add(trophyGroup);
        trophyGroups.push(trophyGroup);
      });

      // Raycasting for direct 3D click selection
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const handlePointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const handlePointerUp = (e: PointerEvent) => {
        // Ignore orbit drags
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(trophyGroups, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && obj.userData.index === undefined) {
            obj = obj.parent;
          }
          if (obj && typeof obj.userData.index === 'number') {
            selectTrophy(obj.userData.index);
          }
        }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', handlePointerDown);
      dom.addEventListener('pointerup', handlePointerUp);

      // Animation loop
      const clock = new THREE.Clock();
      const targetCamPos = new THREE.Vector3().copy(overviewPos);
      const targetLookAt = new THREE.Vector3().copy(overviewTarget);
      let animId = 0;

      const animate = () => {
        animId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const activeIdx = selectedIndexRef.current;

        if (activeIdx >= 0 && trophyGroups[activeIdx]) {
          const targetTrophy = trophyGroups[activeIdx];
          targetCamPos.set(targetTrophy.position.x, 2.75, 5.1);
          targetLookAt.set(targetTrophy.position.x, 2.05, 0);
          if (!reducedMotion) {
            targetTrophy.rotation.y += dt * 0.55;
          }
        } else {
          targetCamPos.copy(overviewPos);
          targetLookAt.copy(overviewTarget);
        }

        // Smooth camera glide when focusing or resetting
        const lerpAlpha = reducedMotion ? 0.14 : 0.06;
        camera.position.lerp(targetCamPos, lerpAlpha);
        controls.target.lerp(targetLookAt, lerpAlpha);

        // Gently reset non-selected trophy rotations
        trophyGroups.forEach((tg, i) => {
          if (i !== activeIdx) {
            tg.rotation.y = THREE.MathUtils.lerp(tg.rotation.y, 0, 0.08);
          }
        });

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      // Resize observer for crisp canvas sizing inside container
      const handleResize = () => {
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 400;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

      return () => {
        cancelAnimationFrame(animId);
        themeObserver.disconnect();
        ro.disconnect();
        dom.removeEventListener('pointerdown', handlePointerDown);
        dom.removeEventListener('pointerup', handlePointerUp);
        controls.dispose();
      };
    },
    [achievements, reducedMotion, selectTrophy]
  );

  if (reducedMotion) {
    const filteredBadges = achievements.filter((b) =>
      vaultFilter === 'all'
        ? true
        : vaultFilter === 'unlocked'
        ? b.unlocked
        : !b.unlocked
    );
    const trophyNodes: TreeNodeItem[] = filteredBadges.map((badge) => ({
      id: badge.id,
      meta: badge.category,
      title: badge.title,
      subtitle: badge.description,
      badge: badge.unlocked ? 'Unlocked ★' : 'Locked',
      badgeTone: badge.unlocked ? 'emerald' : 'slate',
      dotColor: badge.unlocked ? '#10b981' : '#94a3b8',
    }));

    return (
      <InteractiveTree2D
        rootTitle="Hall of Champions"
        rootSubtitle="2D Trophy Tree — drag trophies to arrange your shelf"
        rootBadge={`${unlockedCount} / ${achievements.length} Unlocked`}
        rootIcon={<Award className="h-5 w-5" />}
        nodes={trophyNodes}
        selectedId={activeBadge?.id ?? null}
        onSelect={(id) => {
          const idx = achievements.findIndex((a) => a.id === id);
          if (idx >= 0) selectTrophy(selectedIndex === idx ? -1 : idx);
        }}
        filters={[
          { key: 'all', label: 'All Trophies', count: achievements.length },
          { key: 'unlocked', label: 'Unlocked', dotClass: 'bg-emerald-500', count: unlockedCount },
          { key: 'locked', label: 'Locked', dotClass: 'bg-slate-400', count: achievements.length - unlockedCount },
        ]}
        activeFilter={vaultFilter}
        onFilterChange={(key) => setVaultFilter(key as 'all' | 'unlocked' | 'locked')}
        emptyMessage="No trophies in this category yet."
      />
    );
  }

  return (
    <div className="relative h-[380px] sm:h-[430px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#eef4f9] shadow-xl dark:border-slate-800 dark:bg-[#0b1017]">
      <ThreeCanvasBase onMountScene={onMountScene} className="h-full w-full" />

      {/* Top-Left Inspect Card */}
      <div className="pointer-events-none absolute left-4 top-4 max-w-[270px] rounded-xl border border-slate-200/90 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-slate-950/80">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold tracking-wide text-sky-600 dark:text-sky-400">
            {activeBadge ? activeBadge.title : 'Hall of Champions'}
          </h3>
          {activeBadge && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                activeBadge.unlocked
                  ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'border border-slate-300 bg-slate-200/80 text-slate-600 dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-300'
              }`}
            >
              {activeBadge.unlocked ? 'Unlocked' : 'Locked'}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {activeBadge
            ? activeBadge.description
            : 'Click any trophy on the plinth or use the bar below to inspect and spin it. Drag to orbit.'}
        </p>
      </div>

      {/* Top-Right Counter Pill */}
      <div className="pointer-events-none absolute right-4 top-4 rounded-xl border border-sky-500/30 bg-white/85 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-700 shadow-sm backdrop-blur-md dark:border-cyan-400/35 dark:bg-slate-950/80 dark:text-slate-300">
        Trophies:{' '}
        <span className="text-sky-600 dark:text-cyan-300">
          {unlockedCount} / {achievements.length}
        </span>
      </div>

      {/* Bottom Pill Selector */}
      <div className="absolute bottom-3.5 left-1/2 flex max-w-[94%] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-1.5 shadow-sm backdrop-blur-md dark:border-white/15 dark:bg-slate-950/85">
        <button
          type="button"
          onClick={() => selectTrophy(-1)}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            selectedIndex === -1
              ? 'border border-sky-500 bg-sky-500/15 text-sky-700 dark:border-sky-400 dark:bg-sky-500/25 dark:text-white'
              : 'border border-slate-300/80 text-slate-600 hover:border-sky-500/60 hover:text-slate-900 dark:border-slate-700/70 dark:text-slate-300 dark:hover:border-sky-400/60 dark:hover:text-white'
          }`}
        >
          Overview
        </button>
        {achievements.map((badge, idx) => (
          <button
            key={badge.id}
            type="button"
            onClick={() => selectTrophy(idx)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedIndex === idx
                ? 'border border-sky-500 bg-sky-500/15 text-sky-700 dark:border-sky-400 dark:bg-sky-500/25 dark:text-white'
                : badge.unlocked
                ? 'border border-slate-300/80 text-slate-700 hover:border-sky-500/60 hover:text-slate-900 dark:border-slate-700/70 dark:text-slate-200 dark:hover:border-sky-400/60 dark:hover:text-white'
                : 'border border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-600 dark:border-slate-800 dark:text-slate-500 dark:hover:border-slate-600 dark:hover:text-slate-300'
            }`}
          >
            {badge.title}
          </button>
        ))}
      </div>
    </div>
  );
};
