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
  locked?: boolean;
  unlockHint?: string;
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

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453123;
  return x - Math.floor(x);
};

// Base continent & major island polygons on a 2048x1024 equirectangular projection
const RAW_LANDMASSES: { poly: [number, number][]; biome: string }[] = [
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

/** Fractal coastline subdivision turning low-poly outlines into organic geographic shorelines. */
function subdivideCoastline(poly: [number, number][], seed: number, iterations = 3): [number, number][] {
  let pts = poly;
  for (let iter = 0; iter < iterations; iter++) {
    const next: [number, number][] = [];
    const amp = iter === 0 ? 11 : iter === 1 ? 5.5 : 2.6;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push(a);
      const mx = (a[0] + b[0]) * 0.5;
      const my = (a[1] + b[1]) * 0.5;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const jitter = (hash(seed * 31 + iter * 101 + i * 17.3) - 0.5) * 2 * Math.min(amp, len * 0.22);
      next.push([mx + nx * jitter, my + ny * jitter]);
    }
    pts = next;
  }
  return pts;
}

const LANDMASSES = RAW_LANDMASSES.map((m, idx) => ({
  biome: m.biome,
  poly: subdivideCoastline(m.poly, idx + 1, 3),
}));

function createRealisticEarthMaps(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
} {
  const W = 2048;
  const H = 1024;

  // 1. Satellite-Style Color Map
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d')!;

  // Deep realistic ocean bathymetry
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, '#06192e');
  oceanGrad.addColorStop(0.22, '#0a294a');
  oceanGrad.addColorStop(0.5, '#0d3761');
  oceanGrad.addColorStop(0.78, '#0a2a4d');
  oceanGrad.addColorStop(1, '#051528');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle oceanic trenches & bathymetry depth variation
  for (let i = 0; i < 90; i++) {
    const ox = hash(i * 19.3) * W;
    const oy = hash(i * 29.7) * H;
    const or = 45 + hash(i * 7.1) * 120;
    const og = ctx.createRadialGradient(ox, oy, 8, ox, oy, or);
    og.addColorStop(0, i % 2 === 0 ? 'rgba(18, 82, 130, 0.16)' : 'rgba(3, 14, 30, 0.22)');
    og.addColorStop(1, 'rgba(10, 40, 70, 0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft natural turquoise continental shelf glow around coastlines
  ctx.save();
  LANDMASSES.forEach(({ poly }) => {
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 28;
    ctx.strokeStyle = 'rgba(20, 134, 166, 0.22)';
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(42, 174, 196, 0.28)';
    ctx.stroke();
  });
  ctx.restore();

  // Fill realistic natural satellite biomes per landmass
  LANDMASSES.forEach(({ poly, biome }, lIdx) => {
    ctx.save();
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 70, 0, 890);
    if (biome === 'ice') {
      grad.addColorStop(0, '#eef4f8');
      grad.addColorStop(1, '#cfdce6');
    } else if (biome === 'tropical') {
      grad.addColorStop(0, '#23572f');
      grad.addColorStop(0.55, '#346d3a');
      grad.addColorStop(1, '#5d7c49');
    } else if (biome === 'arid_savanna') {
      grad.addColorStop(0.26, '#cfa974');
      grad.addColorStop(0.45, '#be955c');
      grad.addColorStop(0.56, '#396839');
      grad.addColorStop(0.8, '#7a8a4b');
    } else if (biome === 'outback') {
      grad.addColorStop(0, '#4d7343');
      grad.addColorStop(0.52, '#be7f4a');
      grad.addColorStop(1, '#597445');
    } else if (biome === 'eurasia') {
      grad.addColorStop(0.12, '#627866');
      grad.addColorStop(0.3, '#3c6b3d');
      grad.addColorStop(0.5, '#c2a26d');
      grad.addColorStop(0.76, '#2d6338');
    } else {
      grad.addColorStop(0.14, '#56735d');
      grad.addColorStop(0.44, '#36693c');
      grad.addColorStop(0.84, '#6d8a4b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Organic terrain relief mottling (forests, valleys, arid plateaus)
    for (let s = 0; s < 220; s++) {
      const rx = hash(lIdx * 500 + s * 17.3) * W;
      const ry = hash(lIdx * 500 + s * 29.1) * H;
      const rr = 10 + hash(lIdx * 500 + s * 7.7) * 32;
      ctx.fillStyle =
        s % 3 === 0
          ? 'rgba(220, 198, 152, 0.14)'
          : s % 3 === 1
          ? 'rgba(22, 54, 28, 0.18)'
          : 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Regional golden desert overlays (Sahara, Arabian, Gobi) & snow-dusted mountain ridges
  [
    { x: 1030, y: 382, rx: 145, ry: 54, color: 'rgba(216, 179, 122, 0.52)' }, // Sahara
    { x: 1245, y: 392, rx: 64, ry: 42, color: 'rgba(212, 174, 118, 0.55)' }, // Arabian
    { x: 1480, y: 292, rx: 95, ry: 34, color: 'rgba(198, 168, 120, 0.42)' }, // Gobi
    { x: 1435, y: 356, rx: 86, ry: 22, color: 'rgba(236, 242, 248, 0.55)' }, // Himalayas snow
    { x: 505, y: 690, rx: 24, ry: 120, color: 'rgba(226, 234, 242, 0.36)' }, // Andes ridge
    { x: 318, y: 295, rx: 32, ry: 95, color: 'rgba(214, 224, 232, 0.32)' }, // Rockies ridge
  ].forEach((reg) => {
    const rg = ctx.createRadialGradient(reg.x, reg.y, 4, reg.x, reg.y, Math.max(reg.rx, reg.ry));
    rg.addColorStop(0, reg.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(reg.x, reg.y);
    ctx.scale(reg.rx / Math.max(reg.rx, reg.ry), reg.ry / Math.max(reg.rx, reg.ry));
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(reg.rx, reg.ry), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Subtle warm golden city-light clusters near major global hubs
  [
    [330, 305], [478, 295], [1022, 226], [1058, 252],
    [1228, 518], [1465, 438], [1612, 504], [1748, 312],
  ].forEach(([cx, cy], ci) => {
    for (let j = 0; j < 18; j++) {
      const gx = cx + (hash(ci * 41 + j * 7.3) - 0.5) * 44;
      const gy = cy + (hash(ci * 41 + j * 13.7) - 0.5) * 26;
      ctx.fillStyle = 'rgba(254, 226, 138, 0.38)';
      ctx.beginPath();
      ctx.arc(gx, gy, 1.4 + hash(j * 3.1) * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Polar ice caps
  const northCap = ctx.createLinearGradient(0, 0, 0, 74);
  northCap.addColorStop(0, '#f1f6fa');
  northCap.addColorStop(0.55, 'rgba(226, 236, 245, 0.72)');
  northCap.addColorStop(1, 'rgba(226, 236, 245, 0)');
  ctx.fillStyle = northCap;
  ctx.fillRect(0, 0, W, 74);

  const southCap = ctx.createLinearGradient(0, H - 78, 0, H);
  southCap.addColorStop(0, 'rgba(226, 236, 245, 0)');
  southCap.addColorStop(0.45, 'rgba(226, 236, 245, 0.75)');
  southCap.addColorStop(1, '#f1f6fa');
  ctx.fillStyle = southCap;
  ctx.fillRect(0, H - 78, W, 78);

  // 2. Terrain Relief Bump Map & Ocean/Land Roughness Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, 1024, 512);
  bCtx.scale(0.5, 0.5);
  LANDMASSES.forEach(({ poly }) => {
    bCtx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? bCtx.moveTo(px, py) : bCtx.lineTo(px, py)));
    bCtx.closePath();
    bCtx.fillStyle = '#8e8e8e';
    bCtx.fill();
  });
  // Bright mountain ridges on bump map for crisp 3D relief
  [
    [1435, 356, 75, 24],
    [505, 690, 22, 115],
    [318, 295, 28, 90],
    [1045, 248, 45, 18],
  ].forEach(([mx, my, rx, ry]) => {
    bCtx.fillStyle = '#e5e5e5';
    bCtx.beginPath();
    bCtx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
  });

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 1024;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#383838'; // Glossy specular sunlit oceans
  rCtx.fillRect(0, 0, 1024, 512);
  rCtx.scale(0.5, 0.5);
  LANDMASSES.forEach(({ poly }) => {
    rCtx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? rCtx.moveTo(px, py) : rCtx.lineTo(px, py)));
    rCtx.closePath();
    rCtx.fillStyle = '#dcdcdc'; // Matte land
    rCtx.fill();
  });

  // 3. Swirled Atmospheric Cloud Cover Layer (1024x512)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cCtx = cloudCanvas.getContext('2d')!;
  cCtx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 240; i++) {
    const cx = hash(i * 17.3 + 9) * 1024;
    const cy = 42 + hash(i * 29.7 + 4) * 428;
    const rw = 24 + hash(i * 7.1) * 84;
    const rh = 6 + hash(i * 11.3) * 18;
    const g = cCtx.createRadialGradient(cx, cy, 2, cx, cy, rw);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
    g.addColorStop(0.55, 'rgba(241, 248, 255, 0.16)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cCtx.fillStyle = g;
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.rotate((hash(i * 5.9) - 0.5) * 0.45);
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

function createOrbitalSkyTexture(isDark: boolean, isHalloween: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isHalloween) {
    grad.addColorStop(0, '#070412');
    grad.addColorStop(0.55, '#160c2b');
    grad.addColorStop(1, '#261240');
  } else if (isDark) {
    grad.addColorStop(0, '#030710');
    grad.addColorStop(0.55, '#071224');
    grad.addColorStop(1, '#0c1c33');
  } else {
    // Deep cinematic studio twilight so the realistic Earth, golden arcs & hologram pedestal pop cleanly
    grad.addColorStop(0, '#071426');
    grad.addColorStop(0.55, '#0c2540');
    grad.addColorStop(1, '#123659');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle distant starfield
  for (let i = 0; i < 180; i++) {
    const x = hash(i * 17.3) * 512;
    const y = hash(i * 23.9) * 410;
    const r = 0.4 + hash(i * 5.7) * 1.1;
    ctx.fillStyle = `rgba(224, 242, 254, ${0.18 + hash(i * 11.1) * 0.55})`;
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

  for (let i = 0; i < 16; i++) {
    const mx = hash(i * 19.1) * W;
    const my = 40 + hash(i * 31.3) * (H - 80);
    const mr = 24 + hash(i * 7.7) * 48;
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

  for (let i = 0; i < 95; i++) {
    const cx = hash(i * 13.7 + 2) * W;
    const cy = 18 + hash(i * 23.1 + 5) * (H - 36);
    const cr = 3 + hash(i * 5.3) * 14;

    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.48)';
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
      isVisibleRef,
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      container: HTMLDivElement;
      isVisibleRef: React.MutableRefObject<boolean>;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      const checkHalloween = () => document.documentElement.dataset.theme === 'halloween';
      let isDark = checkDark();
      let isHalloween = checkHalloween();

      let skyTex = createOrbitalSkyTexture(isDark, isHalloween);
      scene.background = skyTex;
      const getFogHex = (dk: boolean, hw: boolean) =>
        hw ? 0x120824 : dk ? 0x050c18 : 0x0b223a;
      const fog = new THREE.FogExp2(getFogHex(isDark, isHalloween), 0.02);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;

      camera.fov = 44;
      camera.position.set(-0.4, 2.25, 8.2);
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.target.set(0, -0.15, 0);
      const lockedDist = camera.position.distanceTo(controls.target);
      controls.minDistance = lockedDist;
      controls.maxDistance = lockedDist;
      controls.maxPolarAngle = Math.PI * 0.58;
      controls.minPolarAngle = Math.PI * 0.18;

      const disposableGeos: THREE.BufferGeometry[] = [];
      const disposableMats: THREE.Material[] = [];
      const disposableTexs: THREE.Texture[] = [];
      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        disposableGeos.push(g);
        return g;
      };
      const trackMat = <T extends THREE.Material>(m: T): T => {
        disposableMats.push(m);
        return m;
      };
      const trackTex = <T extends THREE.Texture>(t: T): T => {
        disposableTexs.push(t);
        return t;
      };

      // Cinematic Orbital & Hologram Lighting
      const hemi = new THREE.HemisphereLight(
        isHalloween ? 0xd8b4fe : 0xdbeafe,
        0x071426,
        0.92
      );
      scene.add(hemi);

      const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.55);
      sunLight.position.set(10, 12, 11);
      sunLight.castShadow = true;
      scene.add(sunLight);

      const rimFill = new THREE.DirectionalLight(0x38bdf8, 0.72);
      rimFill.position.set(-10, -4, -8);
      scene.add(rimFill);

      const cyanUnderLight = new THREE.PointLight(0x22d3ee, 10, 11, 1.5);
      cyanUnderLight.position.set(0, -2.75, 0);
      scene.add(cyanUnderLight);

      // ---------- Undulating Holographic Particle-Wave Studio Floor (Inspired by Reference!) ----------
      const WAVE_COLS = 52;
      const WAVE_ROWS = 52;
      const waveCount = WAVE_COLS * WAVE_ROWS;
      const wavePos = new Float32Array(waveCount * 3);
      const waveBaseX = new Float32Array(waveCount);
      const waveBaseZ = new Float32Array(waveCount);
      let wi = 0;
      for (let r = 0; r < WAVE_ROWS; r++) {
        for (let c = 0; c < WAVE_COLS; c++) {
          const x = (c / (WAVE_COLS - 1) - 0.5) * 44;
          const z = (r / (WAVE_ROWS - 1) - 0.5) * 44;
          waveBaseX[wi] = x;
          waveBaseZ[wi] = z;
          wavePos[wi * 3] = x;
          wavePos[wi * 3 + 1] = -3.95;
          wavePos[wi * 3 + 2] = z;
          wi++;
        }
      }
      const waveGeo = trackGeo(new THREE.BufferGeometry());
      waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
      const waveMat = trackMat(
        new THREE.PointsMaterial({
          color: 0x38bdf8,
          size: 0.085,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      scene.add(new THREE.Points(waveGeo, waveMat));

      // ---------- Sleek High-Tech Holographic Projection Pedestal ----------
      const baseGroup = new THREE.Group();
      baseGroup.position.y = -3.55;
      scene.add(baseGroup);

      const plinthMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x141e2e,
          roughness: 0.25,
          metalness: 0.85,
        })
      );
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.36, 5.6)), plinthMat);
      plinth.position.y = -0.22;
      baseGroup.add(plinth);

      const plinthSub = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.05, 0.14, 6.05)), plinthMat);
      plinthSub.position.y = -0.36;
      baseGroup.add(plinthSub);

      const plinthTrimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x06b6d4,
          emissiveIntensity: 2.1,
        })
      );
      const plinthTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.74, 0.055, 5.74)),
        plinthTrimMat
      );
      plinthTrim.position.y = -0.04;
      baseGroup.add(plinthTrim);

      // Translucent vertical holographic projection curtain panes along pedestal perimeter
      const curtainMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.09,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const curtainGeo = trackGeo(new THREE.PlaneGeometry(5.5, 1.35));
      [
        [0, 0.65, 2.75, 0],
        [0, 0.65, -2.75, 0],
        [2.75, 0.65, 0, Math.PI / 2],
        [-2.75, 0.65, 0, Math.PI / 2],
      ].forEach(([cx, cy, cz, ry]) => {
        const pane = new THREE.Mesh(curtainGeo, curtainMat);
        pane.position.set(cx, cy, cz);
        pane.rotation.y = ry;
        baseGroup.add(pane);
      });

      // 3 Counter-Rotating Concentric HUD Projection Rings
      const outerRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(2.22, 2.38, 72)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
          })
        )
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.02;
      baseGroup.add(outerRing);

      const midRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.78, 1.88, 64, 1, 0, Math.PI * 1.65)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x67e8f9,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          })
        )
      );
      midRing.rotation.x = -Math.PI / 2;
      midRing.position.y = 0.03;
      baseGroup.add(midRing);

      const innerRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.32, 1.44, 48, 1, 0, Math.PI * 1.35)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
          })
        )
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.04;
      baseGroup.add(innerRing);

      // Soft upward holographic projection light beam cradling the Earth
      const beamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const beamCone = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.65, 1.6, 2.15, 36, 1, true)),
        beamMat
      );
      beamCone.position.y = 1.05;
      baseGroup.add(beamCone);

      // ---------- Realistic Procedural Satellite Earth Globe ----------
      const globeGroup = new THREE.Group();
      globeGroup.position.y = 0.08;
      scene.add(globeGroup);

      const GLOBE_RADIUS = 3.05;
      const { colorMap, bumpMap, roughnessMap, cloudMap } = createRealisticEarthMaps();
      trackTex(colorMap);
      trackTex(bumpMap);
      trackTex(roughnessMap);
      trackTex(cloudMap);

      const earthMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(GLOBE_RADIUS, 72, 54)),
        trackMat(
          new THREE.MeshStandardMaterial({
            map: colorMap,
            bumpMap,
            bumpScale: 0.085,
            roughnessMap,
            roughness: 0.88,
            metalness: 0.14,
          })
        )
      );
      earthMesh.castShadow = true;
      earthMesh.receiveShadow = true;
      globeGroup.add(earthMesh);

      const cloudsMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(GLOBE_RADIUS + 0.045, 56, 40)),
        trackMat(
          new THREE.MeshStandardMaterial({
            map: cloudMap,
            transparent: true,
            opacity: 0.82,
            roughness: 0.92,
            depthWrite: false,
          })
        )
      );
      globeGroup.add(cloudsMesh);

      // Custom Fresnel Atmospheric Limb Glow Shader (NASA-style luminous blue horizon!)
      const fresnelMat = trackMat(
        new THREE.ShaderMaterial({
          uniforms: {
            glowColor: { value: new THREE.Color(0x4fc3f7) },
          },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vNormal = normalize(normalMatrix * normal);
              vViewDir = normalize(-mvPos.xyz);
              gl_Position = projectionMatrix * mvPos;
            }
          `,
          fragmentShader: `
            uniform vec3 glowColor;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
              float rim = pow(1.0 - ndotv, 3.1);
              gl_FragColor = vec4(glowColor, rim * 0.78);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const atmosphereFresnel = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(GLOBE_RADIUS + 0.12, 56, 40)),
        fresnelMat
      );
      globeGroup.add(atmosphereFresnel);

      const outerHalo = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(GLOBE_RADIUS + 0.28, 40, 32)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.11,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      globeGroup.add(outerHalo);

      // 3D Procedural Moon + subtle orbital track
      const lunarMaps = createLunarMaps();
      trackTex(lunarMaps.colorMap);
      trackTex(lunarMaps.bumpMap);
      const moonMesh = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.62, 36, 28)),
        trackMat(
          new THREE.MeshStandardMaterial({
            map: lunarMaps.colorMap,
            bumpMap: lunarMaps.bumpMap,
            bumpScale: 0.04,
            roughness: 0.88,
            metalness: 0.04,
          })
        )
      );
      moonMesh.position.set(-4.35, 1.85, -1.65);
      scene.add(moonMesh);

      const lunarOrbitRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(4.92, 4.95, 96)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
          })
        )
      );
      lunarOrbitRing.rotation.x = Math.PI / 2 - 0.34;
      lunarOrbitRing.rotation.y = 0.22;
      scene.add(lunarOrbitRing);

      // ---------- Refined Holographic Career Hub Beacons + Projected Labels ----------
      const labelsEl = labelsContainerRef.current;
      if (labelsEl) labelsEl.innerHTML = '';

      const hubObjects: {
        idx: number;
        status: TaskStatus;
        localPos: THREE.Vector3;
        pinGroup: THREE.Group;
        beaconRing: THREE.Mesh;
        diamond: THREE.Mesh;
        labelEl: HTMLButtonElement;
      }[] = [];

      const interactiveMeshes: THREE.Object3D[] = [];
      const spireGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.045, 0.44, 8));
      const diamondGeo = trackGeo(new THREE.OctahedronGeometry(0.095, 0));
      const ringInnerGeo = trackGeo(new THREE.RingGeometry(0.08, 0.125, 24));
      const ringOuterGeo = trackGeo(new THREE.RingGeometry(0.15, 0.19, 24));

      hubData.forEach((hub, idx) => {
        const pos = latLonToVector3(hub.lat, hub.lon, GLOBE_RADIUS);
        const normal = pos.clone().normalize();

        const pinGroup = new THREE.Group();
        pinGroup.position.copy(pos);
        pinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
        globeGroup.add(pinGroup);

        const pinColor = hub.style.color;
        const ringMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: pinColor,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
          })
        );

        const baseRing = new THREE.Mesh(ringInnerGeo, ringMat);
        baseRing.rotation.x = -Math.PI / 2;
        baseRing.position.y = 0.025;
        pinGroup.add(baseRing);

        const beaconRing = new THREE.Mesh(ringOuterGeo, ringMat);
        beaconRing.rotation.x = -Math.PI / 2;
        beaconRing.position.y = 0.03;
        pinGroup.add(beaconRing);

        const spireMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: pinColor,
            emissive: pinColor,
            emissiveIntensity: 1.15,
            roughness: 0.25,
          })
        );
        const spire = new THREE.Mesh(spireGeo, spireMat);
        spire.position.y = 0.23;
        spire.userData = { idx };
        pinGroup.add(spire);
        interactiveMeshes.push(spire);

        const diamond = new THREE.Mesh(diamondGeo, spireMat);
        diamond.position.y = 0.52;
        diamond.userData = { idx };
        pinGroup.add(diamond);
        interactiveMeshes.push(diamond);

        const labelBtn = document.createElement('button');
        labelBtn.type = 'button';
        labelBtn.className =
          'pointer-events-auto absolute -translate-x-1/2 -translate-y-[145%] rounded-lg border border-cyan-400/45 bg-slate-950/85 px-2.5 py-1 text-left text-slate-100 shadow-lg backdrop-blur-md transition-transform hover:scale-105 hover:border-amber-400/80 whitespace-nowrap';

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
          diamond,
          labelEl: labelBtn,
        });
      });

      // ---------- Luminous Golden & Cyan 3D Tube Flight Arcs + Traveling Data Pulses ----------
      const pulses: {
        curve: THREE.QuadraticBezierCurve3;
        mesh: THREE.Mesh;
        progress: number;
        speed: number;
      }[] = [];

      const arcPairs: [number, number, number][] = [];
      for (let i = 0; i < hubObjects.length; i++) {
        arcPairs.push([i, (i + 1) % hubObjects.length, i % 2 === 0 ? 0xfbbf24 : 0x38bdf8]);
      }
      if (hubObjects.length >= 4) {
        arcPairs.push([0, 2, 0xfbbf24]);
        arcPairs.push([1, 3, 0x38bdf8]);
      }

      const pulseGeo = trackGeo(new THREE.SphereGeometry(0.06, 10, 10));
      arcPairs.forEach(([aIdx, bIdx, arcHex], idx) => {
        const p1 = hubObjects[aIdx].localPos.clone();
        const p2 = hubObjects[bIdx].localPos.clone();
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        mid.normalize().multiplyScalar(GLOBE_RADIUS + p1.distanceTo(p2) * 0.28);

        const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
        const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 44, 0.017, 6, false));
        const tubeMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: arcHex,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        globeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

        const pulseMesh = new THREE.Mesh(
          pulseGeo,
          trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }))
        );
        globeGroup.add(pulseMesh);

        pulses.push({
          curve,
          mesh: pulseMesh,
          progress: (idx * 0.17) % 1,
          speed: 0.2 + (idx % 3) * 0.045,
        });
      });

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

      // Theme Observer (Light, Dark & Halloween)
      const themeObserver = new MutationObserver(() => {
        isDark = checkDark();
        isHalloween = checkHalloween();
        skyTex.dispose();
        skyTex = createOrbitalSkyTexture(isDark, isHalloween);
        scene.background = skyTex;
        fog.color.setHex(getFogHex(isDark, isHalloween));
        hemi.color.setHex(isHalloween ? 0xd8b4fe : 0xdbeafe);
        waveMat.color.setHex(isHalloween ? 0xc084fc : 0x38bdf8);
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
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
        if (!isVisibleRef.current) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;

        if (autoRotateRef.current && !reducedMotion) {
          globeGroup.rotation.y += dt * 0.11;
        }
        if (!reducedMotion) {
          cloudsMesh.rotation.y += dt * 0.022;
          moonMesh.rotation.y += dt * 0.07;
          moonMesh.position.y = 1.85 + Math.sin(elapsed * 0.8) * 0.1;
          outerRing.rotation.z += dt * 0.28;
          midRing.rotation.z -= dt * 0.42;
          innerRing.rotation.z += dt * 0.58;

          pulses.forEach((p) => {
            p.progress = (p.progress + dt * p.speed) % 1;
            p.mesh.position.copy(p.curve.getPoint(p.progress));
          });

          // Gentle undulating particle-wave floor animation
          const wp = waveGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < waveCount; i++) {
            const x = waveBaseX[i];
            const z = waveBaseZ[i];
            const y =
              -3.95 +
              Math.sin(x * 0.22 + elapsed * 0.85) * 0.22 +
              Math.cos(z * 0.2 - elapsed * 0.7) * 0.22;
            wp.setY(i, y);
          }
          wp.needsUpdate = true;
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
            hub.beaconRing.scale.setScalar(1 + Math.sin(elapsed * 3.6 + hub.idx) * 0.18);
            hub.diamond.rotation.y = elapsed * 1.4 + hub.idx;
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
        skyTex.dispose();
        disposableTexs.forEach((tx) => tx.dispose());
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      };
    },
    [handleSelectHub, hubData, reducedMotion]
  );

  if (reducedMotion) {
    const visibleHubs = hubData.filter(
      (h) => filter === 'ALL' || h.stage.status === filter
    );
    const treeNodes: TreeNodeItem[] = visibleHubs.map((h) => {
      const isLocked = Boolean(h.stage.locked);
      const style = STATUS_STYLE[h.stage.status];
      return {
        id: h.stage.id,
        meta: `${h.stage.step} · ${h.city}`,
        title: isLocked ? `🔒 ${h.stage.label}` : h.stage.label,
        subtitle: isLocked
          ? h.stage.unlockHint || h.stage.highlight
          : h.stage.highlight,
        badge: isLocked ? 'LOCKED' : style.label,
        badgeTone: isLocked
          ? 'slate'
          : h.stage.status === 'completed'
          ? 'emerald'
          : h.stage.status === 'in_progress'
          ? 'cyan'
          : 'amber',
        dotColor: isLocked ? '#94a3b8' : style.hex,
        actionLabel: isLocked ? 'View Unlock Goal →' : 'Open Stage →',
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
    <div className="relative h-[310px] w-full overflow-hidden rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] shadow-xl sm:h-[460px] lg:h-[520px]">
      <ThreeCanvasBase onMountScene={handleMount} className="h-full w-full" />

      {/* Projected 2D Hub Labels */}
      <div
        ref={labelsContainerRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
      />

      {/* World Map Menu */}
      <div className="absolute right-2.5 top-2.5 z-10 sm:right-4 sm:top-4">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close world map menu' : 'Open world map menu'}
          aria-expanded={menuOpen}
          aria-controls="career-world-map-menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900 sm:h-11 sm:w-11"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div
          id="career-world-map-menu"
          hidden={!menuOpen}
          className="hud-panel absolute right-0 top-12 max-h-[calc(100dvh-8rem)] w-[min(295px,calc(100vw-2rem))] overflow-y-auto p-3.5 shadow-xl sm:top-14 sm:p-4"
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
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-14 z-10 truncate rounded-full border border-white/25 bg-slate-950/60 px-2.5 py-1 text-[10px] text-white backdrop-blur-sm sm:bottom-3 sm:left-4 sm:right-auto sm:px-3 sm:text-[11px]">
        Drag to rotate globe &bull; Tap any hub pin to jump to its stage
      </div>
    </div>
  );
};
