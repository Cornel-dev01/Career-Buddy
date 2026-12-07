import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Globe2, Menu, X } from 'lucide-react';
import { ECRStageId, TaskStatus } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

export interface WorldStageNode {
  id: ECRStageId;
  step: string;
  label: string;
  status: TaskStatus;
  highlight: string;
}

interface CareerWorldMap3DProps {
  stages: WorldStageNode[];
  onSelectStage: (id: ECRStageId) => void;
  onHighlightStage?: (id: ECRStageId) => void;
  reducedMotion?: boolean;
}

interface GlobalHubConfig {
  id: string;
  city: string;
  lat: number;
  lon: number;
}

const GLOBAL_HUBS: GlobalHubConfig[] = [
  { id: 'sf', city: 'SILICON VALLEY, USA', lat: 37.77, lon: -122.41 },
  { id: 'lon', city: 'LONDON, UK', lat: 51.5, lon: -0.12 },
  { id: 'nbo', city: 'NAIROBI, KENYA', lat: -1.29, lon: 36.82 },
  { id: 'blr', city: 'BANGALORE, INDIA', lat: 12.97, lon: 77.59 },
  { id: 'sg', city: 'SINGAPORE', lat: 1.35, lon: 103.81 },
];

const STATUS_STYLE: Record<
  TaskStatus,
  { color: number; hex: string; label: string }
> = {
  completed: { color: 0x10b981, hex: '#10b981', label: 'DONE' },
  in_progress: { color: 0x22d3ee, hex: '#22d3ee', label: 'ACTIVE' },
  not_started: { color: 0xf59e0b, hex: '#f59e0b', label: 'UP NEXT' },
};

// Detailed multi-point continent & major island polygons on a 2048x1024 equirectangular projection
const LANDMASSES: { poly: [number, number][]; biome: string }[] = [
  // North America
  {
    biome: 'temperate',
    poly: [
      [130, 175], [195, 130], [285, 118], [360, 145], [435, 130], [505, 168],
      [545, 225], [585, 240], [555, 295], [515, 345], [485, 395], [438, 428],
      [415, 475], [448, 510], [420, 520], [372, 465], [338, 415], [298, 355],
      [272, 275], [205, 245], [148, 225],
    ],
  },
  // Greenland
  {
    biome: 'ice',
    poly: [
      [575, 58], [675, 46], [738, 86], [712, 165], [648, 196], [595, 145],
    ],
  },
  // South America
  {
    biome: 'tropical',
    poly: [
      [452, 512], [518, 508], [585, 545], [652, 595], [648, 668], [602, 748],
      [552, 832], [515, 895], [492, 875], [498, 780], [472, 685], [445, 595],
    ],
  },
  // Europe + Scandinavia
  {
    biome: 'temperate',
    poly: [
      [925, 232], [952, 188], [1005, 155], [1065, 132], [1135, 148], [1165, 195],
      [1145, 255], [1102, 285], [1055, 295], [1025, 315], [992, 295], [945, 308],
      [912, 292],
    ],
  },
  // UK & Ireland
  {
    biome: 'temperate',
    poly: [[898, 205], [924, 198], [932, 245], [902, 252]],
  },
  // Africa
  {
    biome: 'arid_savanna',
    poly: [
      [922, 326], [1015, 318], [1105, 336], [1152, 368], [1195, 445], [1238, 495],
      [1215, 575], [1168, 665], [1135, 745], [1085, 765], [1048, 705], [1028, 615],
      [998, 545], [935, 505], [898, 448], [895, 385],
    ],
  },
  // Madagascar
  {
    biome: 'tropical',
    poly: [[1218, 635], [1244, 628], [1238, 708], [1212, 702]],
  },
  // Asia + Middle East + India + SE Asia
  {
    biome: 'eurasia',
    poly: [
      [1145, 165], [1245, 128], [1385, 118], [1545, 132], [1715, 155], [1815, 195],
      [1765, 245], [1695, 295], [1675, 355], [1625, 405], [1575, 465], [1545, 515],
      [1505, 495], [1465, 445], [1425, 512], [1395, 525], [1365, 455], [1315, 425],
      [1255, 435], [1195, 425], [1165, 355], [1142, 285],
    ],
  },
  // Japan
  {
    biome: 'temperate',
    poly: [[1725, 285], [1758, 268], [1772, 315], [1738, 355], [1718, 335]],
  },
  // Indonesia / Maritime SE Asia
  {
    biome: 'tropical',
    poly: [[1515, 535], [1625, 545], [1665, 578], [1545, 572]],
  },
  // Australia
  {
    biome: 'outback',
    poly: [
      [1625, 635], [1705, 618], [1775, 645], [1805, 715], [1765, 775],
      [1695, 765], [1615, 745], [1595, 685],
    ],
  },
  // New Zealand
  {
    biome: 'temperate',
    poly: [[1855, 755], [1882, 745], [1872, 805], [1845, 795]],
  },
];

function createRealisticEarthMaps(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
} {
  const W = 2048;
  const H = 1024;

  // 1. Color Map
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d')!;

  // Deep ocean bathymetry gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, '#0b2b48');
  oceanGrad.addColorStop(0.25, '#0e416b');
  oceanGrad.addColorStop(0.5, '#114d7d');
  oceanGrad.addColorStop(0.75, '#0d3b62');
  oceanGrad.addColorStop(1, '#082038');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle holographic lat/lon grid
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.10)';
  ctx.lineWidth = 1.2;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Continental shelf turquoise halo
  ctx.save();
  LANDMASSES.forEach(({ poly }) => {
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 24;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.stroke();
  });
  ctx.restore();

  // Fill realistic biome gradients per landmass
  LANDMASSES.forEach(({ poly, biome }) => {
    ctx.save();
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 80, 0, 880);
    if (biome === 'ice') {
      grad.addColorStop(0, '#e2e8f0');
      grad.addColorStop(1, '#cbd5e1');
    } else if (biome === 'tropical') {
      grad.addColorStop(0, '#2e6f40');
      grad.addColorStop(0.6, '#3d7a47');
      grad.addColorStop(1, '#6b8e57');
    } else if (biome === 'arid_savanna') {
      grad.addColorStop(0.25, '#c2a36b');
      grad.addColorStop(0.48, '#537d46');
      grad.addColorStop(0.78, '#7a8f52');
    } else if (biome === 'outback') {
      grad.addColorStop(0, '#4f7a47');
      grad.addColorStop(0.55, '#b87d4b');
      grad.addColorStop(1, '#587b49');
    } else if (biome === 'eurasia') {
      grad.addColorStop(0.12, '#6c8270');
      grad.addColorStop(0.32, '#4a7a48');
      grad.addColorStop(0.52, '#b99b68');
      grad.addColorStop(0.75, '#3b7343');
    } else {
      grad.addColorStop(0.15, '#5f7d65');
      grad.addColorStop(0.45, '#3f7545');
      grad.addColorStop(0.85, '#688c4e');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle terrain noise/mountain texture inside land
    for (let s = 0; s < 140; s++) {
      const rx = Math.random() * W;
      const ry = Math.random() * H;
      ctx.fillStyle =
        s % 2 === 0 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.09)';
      ctx.beginPath();
      ctx.arc(rx, ry, 8 + Math.random() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp holographic cyan shoreline
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
    ctx.stroke();
  });

  // Polar ice caps
  const northCap = ctx.createLinearGradient(0, 0, 0, 68);
  northCap.addColorStop(0, '#f1f5f9');
  northCap.addColorStop(1, 'rgba(226, 232, 240, 0)');
  ctx.fillStyle = northCap;
  ctx.fillRect(0, 0, W, 68);

  const southCap = ctx.createLinearGradient(0, H - 72, 0, H);
  southCap.addColorStop(0, 'rgba(226, 232, 240, 0)');
  southCap.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = southCap;
  ctx.fillRect(0, H - 72, W, 72);

  // 2. Bump & Roughness Maps
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, 1024, 512);
  bCtx.scale(0.5, 0.5);
  LANDMASSES.forEach(({ poly }) => {
    bCtx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? bCtx.moveTo(px, py) : bCtx.lineTo(px, py)));
    bCtx.closePath();
    bCtx.fillStyle = '#9e9e9e';
    bCtx.fill();
  });

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 1024;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#484848'; // Smooth specular ocean
  rCtx.fillRect(0, 0, 1024, 512);
  rCtx.scale(0.5, 0.5);
  LANDMASSES.forEach(({ poly }) => {
    rCtx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? rCtx.moveTo(px, py) : rCtx.lineTo(px, py)));
    rCtx.closePath();
    rCtx.fillStyle = '#d4d4d4'; // Matte continents
    rCtx.fill();
  });

  // 3. Soft Atmospheric Cloud Layer
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cCtx = cloudCanvas.getContext('2d')!;
  cCtx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 190; i++) {
    const cx = Math.random() * 1024;
    const cy = 45 + Math.random() * 422;
    const rw = 26 + Math.random() * 75;
    const rh = 7 + Math.random() * 16;
    const g = cCtx.createRadialGradient(cx, cy, 2, cx, cy, rw);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cCtx.fillStyle = g;
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.scale(1, rh / rw);
    cCtx.beginPath();
    cCtx.arc(0, 0, rw, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const cloudMap = new THREE.CanvasTexture(cloudCanvas);

  return { colorMap, bumpMap, roughnessMap, cloudMap };
}

function createOrbitalSkyTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isDark) {
    grad.addColorStop(0, '#040811');
    grad.addColorStop(0.55, '#091528');
    grad.addColorStop(1, '#0f172a');
  } else {
    grad.addColorStop(0, '#0c4a6e');
    grad.addColorStop(0.55, '#0284c7');
    grad.addColorStop(1, '#7dd3fc');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle starlight dust
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 440;
    const r = Math.random() * 1.4;
    ctx.fillStyle = isDark
      ? `rgba(224, 242, 254, ${0.25 + Math.random() * 0.6})`
      : `rgba(255, 255, 255, ${0.15 + Math.random() * 0.35})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLunarMaps(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 256;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = W;
  cCanvas.height = H;
  const ctx = cCanvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, W, H);

  // Dark lunar maria patches
  for (let i = 0; i < 16; i++) {
    const mx = Math.random() * W;
    const my = 40 + Math.random() * (H - 80);
    const mr = 24 + Math.random() * 48;
    const g = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
    g.addColorStop(0, 'rgba(100, 116, 139, 0.55)');
    g.addColorStop(1, 'rgba(100, 116, 139, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  const bCanvas = document.createElement('canvas');
  bCanvas.width = W;
  bCanvas.height = H;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);

  // Craters on both color and bump maps
  for (let i = 0; i < 95; i++) {
    const cx = Math.random() * W;
    const cy = 18 + Math.random() * (H - 36);
    const cr = 3 + Math.random() * 14;

    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    bCtx.fillStyle = '#4a4a4a';
    bCtx.beginPath();
    bCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.strokeStyle = '#bcbcbc';
    bCtx.lineWidth = 1.2;
    bCtx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  return { colorMap, bumpMap };
}

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

type StatusFilter = 'ALL' | TaskStatus;

export const CareerWorldMap3D: React.FC<CareerWorldMap3DProps> = ({
  stages,
  onSelectStage,
  onHighlightStage,
  reducedMotion = false,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(() => {
    const active = stages.findIndex((s) => s.status === 'in_progress');
    return active >= 0 ? active : 0;
  });
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [menuOpen, setMenuOpen] = useState(false);

  const filterRef = useRef<StatusFilter>('ALL');
  const autoRotateRef = useRef<boolean>(true);
  const labelsContainerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectStage);
  const onHighlightStageRef = useRef(onHighlightStage);
  const stagesRef = useRef(stages);
  onSelectRef.current = onSelectStage;
  onHighlightStageRef.current = onHighlightStage;
  stagesRef.current = stages;

  const hubData = useMemo(
    () =>
      stages.map((stage, idx) => {
        const hub = GLOBAL_HUBS[idx % GLOBAL_HUBS.length];
        return {
          ...hub,
          stage,
          style: STATUS_STYLE[stage.status],
        };
      }),
    [stages]
  );

  const selectedHub = hubData[selectedIdx] ?? hubData[0];

  const handleFilterChange = useCallback((next: StatusFilter) => {
    filterRef.current = next;
    setFilter(next);
  }, []);

  const handleSelectHub = useCallback((idx: number) => {
    autoRotateRef.current = false;
    setSelectedIdx(idx);
    const stage = stagesRef.current[idx];
    if (stage) onHighlightStageRef.current?.(stage.id);
  }, []);

  const counts = useMemo(
    () => ({
      ALL: stages.length,
      completed: stages.filter((s) => s.status === 'completed').length,
      in_progress: stages.filter((s) => s.status === 'in_progress').length,
      not_started: stages.filter((s) => s.status === 'not_started').length,
    }),
    [stages]
  );

  const handleMount = useCallback(
    ({
      scene,
      camera,
      renderer,
      container,
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      container: HTMLDivElement;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      let isDark = checkDark();

      let skyTex = createOrbitalSkyTexture(isDark);
      scene.background = skyTex;
      const fog = new THREE.FogExp2(isDark ? 0x060b14 : 0x0284c7, isDark ? 0.022 : 0.012);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.15 : 1.08;

      // Closer framing so Earth, Moon & pedestal fill the viewport cleanly
      camera.position.set(-0.6, 2.1, 7.35);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false; // Keep page scrolling smooth
      controls.target.set(0, 0, 0);
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.minPolarAngle = Math.PI * 0.18;

      // Studio & Hologram Lighting
      const hemi = new THREE.HemisphereLight(
        isDark ? 0xbae6fd : 0xe0f2fe,
        isDark ? 0x09111e : 0x0c4a6e,
        isDark ? 0.9 : 1.15
      );
      scene.add(hemi);

      const sunLight = new THREE.DirectionalLight(0xfffbeb, isDark ? 2.4 : 2.3);
      sunLight.position.set(8, 12, 10);
      sunLight.castShadow = true;
      scene.add(sunLight);

      const cyanUnderLight = new THREE.PointLight(0x22d3ee, isDark ? 14 : 8, 12);
      cyanUnderLight.position.set(0, -2.6, 0);
      scene.add(cyanUnderLight);

      // Floor Particle Grid
      let gridHelper = new THREE.GridHelper(
        48,
        36,
        isDark ? 0x164e63 : 0x38bdf8,
        isDark ? 0x0c2438 : 0x0369a1
      );
      gridHelper.position.y = -3.85;
      scene.add(gridHelper);

      // Holographic Pedestal Base
      const baseGroup = new THREE.Group();
      baseGroup.position.y = -3.5;
      scene.add(baseGroup);

      const plinthMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1e293b : 0x1e293b,
        roughness: 0.28,
        metalness: 0.82,
      });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 5.8), plinthMat);
      plinth.position.y = -0.22;
      baseGroup.add(plinth);

      const plinthTrimMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: isDark ? 2.0 : 1.6,
      });
      const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(5.92, 0.07, 5.92), plinthTrimMat);
      plinthTrim.position.y = -0.22;
      baseGroup.add(plinthTrim);

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(2.25, 2.42, 64),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: isDark ? 0.65 : 0.72,
          side: THREE.DoubleSide,
        })
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.03;
      baseGroup.add(outerRing);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 1.65, 48, 1, 0, Math.PI * 1.45),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.04;
      baseGroup.add(innerRing);

      // Realistic Procedural Earth Globe
      const globeGroup = new THREE.Group();
      scene.add(globeGroup);

      const GLOBE_RADIUS = 3.05;
      const { colorMap, bumpMap, roughnessMap, cloudMap } = createRealisticEarthMaps();

      const earthMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48),
        new THREE.MeshStandardMaterial({
          map: colorMap,
          bumpMap,
          bumpScale: 0.06,
          roughnessMap,
          roughness: 0.85,
          metalness: 0.12,
        })
      );
      earthMesh.castShadow = true;
      earthMesh.receiveShadow = true;
      globeGroup.add(earthMesh);

      const cloudsMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS + 0.045, 48, 36),
        new THREE.MeshStandardMaterial({
          map: cloudMap,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );
      globeGroup.add(cloudsMesh);

      const wireShell = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS + 0.06, 28, 20),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          wireframe: true,
          transparent: true,
          opacity: isDark ? 0.08 : 0.06,
        })
      );
      globeGroup.add(wireShell);

      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS + 0.22, 36, 28),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: isDark ? 0.15 : 0.18,
          side: THREE.BackSide,
        })
      );
      globeGroup.add(atmosphere);

      // 3D Procedural Moon on the side + tilted lunar orbit ring
      const lunarMaps = createLunarMaps();
      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 36, 28),
        new THREE.MeshStandardMaterial({
          map: lunarMaps.colorMap,
          bumpMap: lunarMaps.bumpMap,
          bumpScale: 0.04,
          roughness: 0.88,
          metalness: 0.04,
        })
      );
      moonMesh.position.set(-4.15, 1.75, -1.35);
      moonMesh.castShadow = true;
      moonMesh.receiveShadow = true;
      scene.add(moonMesh);

      const lunarOrbitRing = new THREE.Mesh(
        new THREE.RingGeometry(4.68, 4.72, 96),
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: isDark ? 0.2 : 0.28,
          side: THREE.DoubleSide,
        })
      );
      lunarOrbitRing.rotation.x = Math.PI / 2 - 0.34;
      lunarOrbitRing.rotation.y = 0.22;
      scene.add(lunarOrbitRing);

      // Career Hub Pins + Projected 2D Labels
      const labelsEl = labelsContainerRef.current;
      if (labelsEl) labelsEl.innerHTML = '';

      const hubObjects: {
        idx: number;
        status: TaskStatus;
        localPos: THREE.Vector3;
        pinGroup: THREE.Group;
        beaconRing: THREE.Mesh;
        labelEl: HTMLButtonElement;
      }[] = [];

      const interactiveMeshes: THREE.Object3D[] = [];

      hubData.forEach((hub, idx) => {
        const pos = latLonToVector3(hub.lat, hub.lon, GLOBE_RADIUS);
        const normal = pos.clone().normalize();

        const pinGroup = new THREE.Group();
        pinGroup.position.copy(pos);
        pinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
        globeGroup.add(pinGroup);

        const beaconRing = new THREE.Mesh(
          new THREE.RingGeometry(0.11, 0.18, 24),
          new THREE.MeshBasicMaterial({ color: hub.style.color, side: THREE.DoubleSide })
        );
        beaconRing.rotation.x = -Math.PI / 2;
        beaconRing.position.y = 0.03;
        pinGroup.add(beaconRing);

        const spire = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.44, 0.11),
          new THREE.MeshStandardMaterial({
            color: hub.style.color,
            emissive: hub.style.color,
            emissiveIntensity: 0.75,
          })
        );
        spire.position.y = 0.23;
        spire.userData = { idx };
        pinGroup.add(spire);
        interactiveMeshes.push(spire);

        const labelBtn = document.createElement('button');
        labelBtn.type = 'button';
        labelBtn.className =
          'pointer-events-auto absolute -translate-x-1/2 -translate-y-[135%] rounded-md border px-2 py-1 text-left shadow-sm backdrop-blur-md transition-transform hover:scale-105 whitespace-nowrap ' +
          (isDark
            ? 'border-cyan-400/45 bg-slate-950/85 text-slate-100'
            : 'border-sky-500/45 bg-white/90 text-slate-900');

        const tagSpan = document.createElement('span');
        tagSpan.className = 'block text-[9px] font-bold tracking-wider uppercase';
        tagSpan.style.color = hub.style.hex;
        tagSpan.textContent = `${hub.stage.step} • ${hub.style.label}`;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'block text-[11px] font-semibold';
        nameSpan.textContent = hub.stage.label;

        labelBtn.appendChild(tagSpan);
        labelBtn.appendChild(nameSpan);
        labelBtn.addEventListener('click', () => handleSelectHub(idx));
        labelsEl?.appendChild(labelBtn);

        hubObjects.push({
          idx,
          status: hub.stage.status,
          localPos: pos,
          pinGroup,
          beaconRing,
          labelEl: labelBtn,
        });
      });

      // Curved Flight-Path Arcs & Traveling Pulses
      const pulses: {
        curve: THREE.QuadraticBezierCurve3;
        mesh: THREE.Mesh;
        progress: number;
        speed: number;
      }[] = [];

      for (let i = 0; i < hubObjects.length; i++) {
        const nextIdx = (i + 1) % hubObjects.length;
        const p1 = hubObjects[i].localPos.clone();
        const p2 = hubObjects[nextIdx].localPos.clone();
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        mid.normalize().multiplyScalar(GLOBE_RADIUS + p1.distanceTo(p2) * 0.3);

        const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(44));
        const lineMat = new THREE.LineBasicMaterial({
          color: hubData[i].style.color,
          transparent: true,
          opacity: 0.6,
        });
        globeGroup.add(new THREE.Line(lineGeo, lineMat));

        const pulseMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        globeGroup.add(pulseMesh);

        pulses.push({
          curve,
          mesh: pulseMesh,
          progress: i * 0.2,
          speed: 0.22 + (i % 3) * 0.05,
        });
      }

      // Raycasting for 3D Pin clicks
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0 && typeof hits[0].object.userData.idx === 'number') {
          handleSelectHub(hits[0].object.userData.idx);
        }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointerup', onPointerUp);

      // Theme Observer
      const themeObserver = new MutationObserver(() => {
        isDark = checkDark();
        skyTex.dispose();
        skyTex = createOrbitalSkyTexture(isDark);
        scene.background = skyTex;
        fog.color.setHex(isDark ? 0x060b14 : 0x0284c7);
        fog.density = isDark ? 0.022 : 0.012;
        renderer.toneMappingExposure = isDark ? 1.15 : 1.08;

        hemi.color.setHex(isDark ? 0xbae6fd : 0xe0f2fe);
        hemi.groundColor.setHex(isDark ? 0x09111e : 0x0c4a6e);
        hemi.intensity = isDark ? 0.9 : 1.15;
        sunLight.intensity = isDark ? 2.4 : 2.3;
        cyanUnderLight.intensity = isDark ? 14 : 8;
        plinthTrimMat.emissiveIntensity = isDark ? 2.0 : 1.6;
        (outerRing.material as THREE.MeshBasicMaterial).opacity = isDark ? 0.65 : 0.72;
        (lunarOrbitRing.material as THREE.MeshBasicMaterial).opacity = isDark ? 0.2 : 0.28;

        scene.remove(gridHelper);
        gridHelper.geometry.dispose();
        gridHelper = new THREE.GridHelper(
          48,
          36,
          isDark ? 0x164e63 : 0x38bdf8,
          isDark ? 0x0c2438 : 0x0369a1
        );
        gridHelper.position.y = -3.85;
        scene.add(gridHelper);

        hubObjects.forEach((h) => {
          h.labelEl.className =
            'pointer-events-auto absolute -translate-x-1/2 -translate-y-[135%] rounded-md border px-2 py-1 text-left shadow-sm backdrop-blur-md transition-transform hover:scale-105 whitespace-nowrap ' +
            (isDark
              ? 'border-cyan-400/45 bg-slate-950/85 text-slate-100'
              : 'border-sky-500/45 bg-white/90 text-slate-900');
        });
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });

      // Animation Loop
      globeGroup.rotation.y = -0.55;
      globeGroup.rotation.x = 0.12;

      const clock = new THREE.Clock();
      const worldPos = new THREE.Vector3();
      const camDir = new THREE.Vector3();
      let animId = 0;

      const animate = () => {
        animId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        if (autoRotateRef.current && !reducedMotion) {
          globeGroup.rotation.y += dt * 0.12;
        }
        if (!reducedMotion) {
          cloudsMesh.rotation.y += dt * 0.025;
          moonMesh.rotation.y += dt * 0.08;
          moonMesh.position.y = 1.75 + Math.sin(elapsed * 0.8) * 0.1;
          outerRing.rotation.z += dt * 0.35;
          innerRing.rotation.z -= dt * 0.65;
          pulses.forEach((p) => {
            p.progress = (p.progress + dt * p.speed) % 1;
            p.mesh.position.copy(p.curve.getPoint(p.progress));
          });
        }

        const w = container.clientWidth || 800;
        const h = container.clientHeight || 420;
        const activeFilter = filterRef.current;

        hubObjects.forEach((hub) => {
          const visible = activeFilter === 'ALL' || hub.status === activeFilter;
          hub.pinGroup.visible = visible;
          if (!visible) {
            hub.labelEl.style.display = 'none';
            return;
          }

          if (!reducedMotion) {
            hub.beaconRing.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.15);
          }

          hub.pinGroup.getWorldPosition(worldPos);
          camDir.copy(camera.position).sub(worldPos).normalize();
          const isFrontFacing = worldPos.clone().normalize().dot(camDir) > 0.12;

          if (!isFrontFacing) {
            hub.labelEl.style.display = 'none';
            return;
          }

          const projected = worldPos.clone().project(camera);
          hub.labelEl.style.display = 'block';
          hub.labelEl.style.left = `${(projected.x * 0.5 + 0.5) * w}px`;
          hub.labelEl.style.top = `${(-projected.y * 0.5 + 0.5) * h}px`;
        });

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 420;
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
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
      };
    },
    [handleSelectHub, hubData, reducedMotion]
  );

  if (reducedMotion) {
    const visibleHubs = hubData.filter(
      (h) => filter === 'ALL' || h.stage.status === filter
    );
    const treeNodes: TreeNodeItem[] = visibleHubs.map((h) => {
      const style = STATUS_STYLE[h.stage.status];
      return {
        id: h.stage.id,
        meta: `${h.stage.step} · ${h.city}`,
        title: h.stage.label,
        subtitle: h.stage.highlight,
        badge: style.label,
        badgeTone:
          h.stage.status === 'completed'
            ? 'emerald'
            : h.stage.status === 'in_progress'
            ? 'cyan'
            : 'amber',
        dotColor: style.hex,
        actionLabel: 'Open Stage →',
        onAction: () => onSelectRef.current(h.stage.id),
      };
    });

    return (
      <InteractiveTree2D
        rootTitle="Career Quest World Map"
        rootSubtitle="2D Global Hub Tree — drag hubs to prioritize or click to open"
        rootBadge={`${counts.completed}/${counts.ALL} Done`}
        rootIcon={<Globe2 className="h-5 w-5" />}
        nodes={treeNodes}
        selectedId={selectedHub?.stage.id ?? null}
        onSelect={(id) => {
          const idx = hubData.findIndex((h) => h.stage.id === id);
          if (idx >= 0) handleSelectHub(idx);
        }}
        filters={[
          { key: 'ALL', label: 'All Hubs', dotClass: 'bg-teal-500', count: counts.ALL },
          { key: 'completed', label: 'Completed', dotClass: 'bg-emerald-500', count: counts.completed },
          { key: 'in_progress', label: 'In Progress', dotClass: 'bg-cyan-400', count: counts.in_progress },
          { key: 'not_started', label: 'Up Next', dotClass: 'bg-amber-400', count: counts.not_started },
        ]}
        activeFilter={filter}
        onFilterChange={(key) => handleFilterChange(key as 'ALL' | TaskStatus)}
        emptyMessage="No quest hubs match this filter."
      />
    );
  }

  return (
    <div className="relative h-[460px] sm:h-[500px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#0284c7] shadow-xl dark:border-cyan-500/30 dark:bg-[#060b14]">
      <ThreeCanvasBase onMountScene={handleMount} className="h-full w-full" />

      {/* Projected 2D Hub Labels */}
      <div
        ref={labelsContainerRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
      />

      {/* World Map Menu */}
      <div className="absolute right-4 top-4 z-10">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close world map menu' : 'Open world map menu'}
          aria-expanded={menuOpen}
          aria-controls="career-world-map-menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div
          id="career-world-map-menu"
          hidden={!menuOpen}
          className="hud-panel absolute right-0 top-14 max-h-[calc(100vh-8rem)] w-[min(295px,calc(100vw-2rem))] overflow-y-auto p-4 shadow-xl"
        >
          <h2 className="font-game text-base font-bold leading-tight tracking-wider text-teal-600 dark:text-teal-400">
            CAREER QUEST WORLD MAP
          </h2>
          <p className="mt-1 border-b border-slate-200 pb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:border-slate-700/70 dark:text-slate-400">
            Explore Global Quest Hubs
          </p>

          {/* Sector / Status Filters */}
          <div className="mt-3 flex flex-col gap-1.5">
            {(
              [
                { key: 'ALL', label: 'All Hubs', dot: 'bg-teal-500', count: counts.ALL },
                { key: 'completed', label: 'Completed', dot: 'bg-emerald-500', count: counts.completed },
                { key: 'in_progress', label: 'In Progress', dot: 'bg-cyan-400', count: counts.in_progress },
                { key: 'not_started', label: 'Up Next', dot: 'bg-amber-400', count: counts.not_started },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleFilterChange(item.key)}
                className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold tracking-wide transition-colors ${
                  filter === item.key
                    ? 'border-teal-500 bg-teal-500/15 text-teal-800 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-200'
                    : 'border-slate-200/80 bg-slate-50 text-slate-600 hover:border-teal-400/60 dark:border-slate-700/70 dark:bg-slate-900/60 dark:text-slate-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  {item.label}
                </span>
                <span className="font-mono text-[10px]">0{item.count}</span>
              </button>
            ))}
          </div>

          {/* Active Quest Card */}
          {selectedHub && (
            <div className="mt-3 rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 dark:border-teal-500/25 dark:bg-slate-900/85">
              <div className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                {selectedHub.city}
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {selectedHub.stage.step}: {selectedHub.stage.label}
              </div>
              <div className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                {selectedHub.stage.highlight}
              </div>
              <button
                type="button"
                onClick={() => onSelectRef.current(selectedHub.stage.id)}
                className="mt-2.5 w-full rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 py-2 font-game text-[11px] font-bold uppercase tracking-wider text-slate-950 shadow-sm transition hover:brightness-110"
              >
                Open Stage →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-Left Hint */}
      <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-full border border-white/25 bg-slate-950/55 px-3 py-1 text-[11px] text-white backdrop-blur-sm">
        Drag to rotate globe &bull; Click any hub pin to inspect
      </div>
    </div>
  );
};
