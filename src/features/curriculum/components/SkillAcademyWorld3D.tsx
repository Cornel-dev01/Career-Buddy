import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { QuarterId } from '../../../shared/game/progressionEngine';
import type {
  AeroOwlAppearance,
  CompanionCosmeticId,
  LearningModule,
} from '../../../shared/types/ecr';
import {
  getAeroOwlPaletteKey,
  resolveAeroOwlColors,
} from '../../../shared/game/aeroOwlPalette';
import { ThreeCanvasBase } from '../../../shared/components/three/ThreeCanvasBase';
import {
  attachCosmeticToOwl,
  createFlyingOwlRig,
  type FlyingOwlRig,
} from '../../../shared/components/three/owlCharacterBuilders';
import { getOwlGrowthPhase } from '../../../shared/components/three/owlGrowthPhases';
import { readThemePalette } from '../../../shared/theme/readThemePalette';
import { soundEngine } from '../../../shared/utils/soundEngine';
import {
  SKY_BRIDGES,
  SKY_ISLANDS,
  SKY_ISLAND_MAP,
  SKY_WORLD_BOUNDS,
  type SkyIslandNode,
} from '../data/skyAcademyMap';

export interface VirtualFlightInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  glide: boolean;
}

export interface SkillAcademyFlightController {
  flyToModule: (moduleId: string, openOnArrival?: boolean) => void;
  snapToModule: (moduleId: string) => void;
  setVirtualInput: (input: Partial<VirtualFlightInput>) => void;
  focusCameraOnOwl: () => void;
}

export interface SkillAcademyWorld3DProps {
  modules: LearningModule[];
  activeModuleId: string;
  quarterUnlocks: Record<QuarterId, { unlocked: boolean; reason: string }>;
  equippedCosmetic: CompanionCosmeticId;
  owlAppearance?: AeroOwlAppearance;
  level: number;
  soundEnabled: boolean;
  isQuestDrawerOpen: boolean;
  controllerRef: React.MutableRefObject<SkillAcademyFlightController | null>;
  onOwlPositionFrame: (
    x: number,
    z: number,
    headingRad: number,
    isFlying: boolean
  ) => void;
  onArriveAtIsland: (moduleId: string, openQuest: boolean) => void;
  onSelectLockedIsland: (moduleId: string, reason: string) => void;
  onProximityChange: (moduleId: string | null) => void;
  fallback?: React.ReactNode;
}

function isEditableElementActive(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return false;
}

function createSkyBackdropTexture(
  primaryHex: string,
  accentHex: string,
  isDark: boolean,
  isHalloween: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isHalloween) {
    grad.addColorStop(0, '#0f0720');
    grad.addColorStop(0.5, '#22113e');
    grad.addColorStop(1, '#4c1d4b');
  } else if (isDark) {
    grad.addColorStop(0, '#050c1d');
    grad.addColorStop(0.5, '#0c203e');
    grad.addColorStop(1, '#193b60');
  } else {
    grad.addColorStop(0, '#2b8ce0');
    grad.addColorStop(0.45, '#72c2f5');
    grad.addColorStop(0.78, '#c7e9fc');
    grad.addColorStop(1, '#f4f9fc');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Warm coastal horizon glow harmonized with theme
  const tintGrad = ctx.createRadialGradient(256, 370, 24, 256, 370, 290);
  tintGrad.addColorStop(0, isDark ? `${accentHex}36` : `${primaryHex}22`);
  tintGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tintGrad;
  ctx.fillRect(0, 0, 512, 512);

  if (isDark || isHalloween) {
    for (let i = 0; i < 180; i++) {
      const s = Math.sin(i * 19.7 + 3.1) * 43758.5453;
      const sx = (s - Math.floor(s)) * 512;
      const s2 = Math.sin(i * 31.3 + 7.7) * 43758.5453;
      const sy = (s2 - Math.floor(s2)) * 370;
      const r = 0.6 + ((i * 7) % 10) * 0.14;
      ctx.fillStyle =
        isHalloween && i % 5 === 0
          ? 'rgba(253, 186, 116, 0.8)'
          : `rgba(224, 242, 254, ${0.32 + (i % 5) * 0.14})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 16; i++) {
      const cx = (i * 97) % 512;
      const cy = 270 + ((i * 37) % 180);
      const cw = 75 + (i % 4) * 35;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cw);
      g.addColorStop(0, 'rgba(255,255,255,0.48)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - cw, cy - cw * 0.35, cw * 2, cw * 0.7);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOceanRippleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b8ec2';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle repeating stylized ocean caustics & sparkling wavelets
  for (let i = 0; i < 140; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 512;
    const w = 18 + (i % 5) * 12;
    const g = ctx.createRadialGradient(px, py, 1, px, py, w);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(186, 230, 253, 0.32)' : 'rgba(14, 116, 144, 0.24)');
    g.addColorStop(1, 'rgba(59, 142, 194, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, w, w * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp sunlit shimmer strokes
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 73) % 480) + 16;
    const sy = ((i * 47) % 480) + 16;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + 12, sy - 3, sx + 24, sy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createBuildingWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d8e3ee';
  ctx.fillRect(0, 0, 128, 256);

  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 4; c++) {
      const lit = (r * 7 + c * 13) % 5 !== 0;
      ctx.fillStyle = lit ? '#6ec4e8' : '#8da5bd';
      ctx.fillRect(10 + c * 28, 10 + r * 17, 20, 11);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Renders reference-style floating quest medallion (top glowing circle with ✓ / ! / ★ / 🔒)
 * over a crisp dark-glass title pill (`QUEST: ...`).
 */
function createQuestMedallionTexture(
  monthNum: number,
  islandName: string,
  state: 'completed' | 'active' | 'ready' | 'locked',
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 560, 200);
  ctx.scale(2, 2); // 280 x 100 logical px

  const primaryCol =
    state === 'completed'
      ? '#10b981'
      : state === 'active'
      ? '#f59e0b'
      : state === 'locked'
      ? '#64748b'
      : accentHex;

  const badgeBg =
    state === 'completed'
      ? 'rgba(6, 78, 59, 0.92)'
      : state === 'active'
      ? 'rgba(120, 53, 15, 0.94)'
      : state === 'locked'
      ? 'rgba(30, 41, 59, 0.86)'
      : 'rgba(12, 42, 68, 0.92)';

  const subText =
    state === 'completed'
      ? 'QUEST COMPLETE'
      : state === 'active'
      ? `ACTIVE QUEST · M${monthNum}`
      : state === 'locked'
      ? `LOCKED · M${monthNum}`
      : `QUEST · M${monthNum}`;

  // Top floating circular icon medallion (just like the reference!)
  const cx = 140;
  const cy = 24;
  ctx.save();
  ctx.shadowColor = primaryCol;
  ctx.shadowBlur = 14;
  ctx.fillStyle = primaryCol;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    state === 'completed'
      ? '✓'
      : state === 'active'
      ? '★'
      : state === 'locked'
      ? '🔒'
      : '!',
    cx,
    cy + 1
  );

  // Sleek rounded banner pill below medallion
  const px = 14;
  const py = 46;
  const pw = 252;
  const ph = 46;
  const r = 13;

  ctx.beginPath();
  ctx.moveTo(px + r, py);
  ctx.lineTo(px + pw - r, py);
  ctx.quadraticCurveTo(px + pw, py, px + pw, py + r);
  ctx.lineTo(px + pw, py + ph - r);
  ctx.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
  ctx.lineTo(px + r, py + ph);
  ctx.quadraticCurveTo(px, py + ph, px, py + ph - r);
  ctx.lineTo(px, py + r);
  ctx.quadraticCurveTo(px, py, px + r, py);
  ctx.closePath();

  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.lineWidth = state === 'active' ? 2.6 : 1.8;
  ctx.strokeStyle = primaryCol;
  ctx.stroke();

  ctx.fillStyle =
    state === 'completed'
      ? '#6ee7b7'
      : state === 'active'
      ? '#fde68a'
      : state === 'locked'
      ? '#cbd5e1'
      : '#7dd3fc';
  ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(subText, 140, 61);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(islandName.toUpperCase(), 140, 79);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds a smooth rounded organic 2D THREE.Shape from normalized coastline points. */
function buildCoastShape(
  points: [number, number][],
  scale: number
): THREE.Shape {
  const shape = new THREE.Shape();
  const pts = points.map(([dx, dz]) => new THREE.Vector2(dx * scale, -dz * scale));
  const len = pts.length;
  const midStart = pts[len - 1].clone().add(pts[0]).multiplyScalar(0.5);
  shape.moveTo(midStart.x, midStart.y);
  for (let i = 0; i < len; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % len];
    const mid = curr.clone().add(next).multiplyScalar(0.5);
    shape.quadraticCurveTo(curr.x, curr.y, mid.x, mid.y);
  }
  shape.closePath();
  return shape;
}

interface IslandVisualHandles {
  moduleId: string;
  quarter: QuarterId;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  grassMat: THREE.MeshStandardMaterial;
  padRingMat: THREE.MeshBasicMaterial;
  padInnerRing: THREE.Mesh;
  padOuterRing: THREE.Mesh;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  cloudVeilGroup: THREE.Group;
  labelSprite: THREE.Sprite;
  labelMat: THREE.SpriteMaterial;
  lastStateKey: string;
}

interface RouteVisualHandle {
  fromModuleId: string;
  toQuarter: QuarterId;
  mat: THREE.MeshBasicMaterial;
  curve: THREE.CatmullRomCurve3;
  moteMesh: THREE.Mesh;
  motePhase: number;
}

export const SkillAcademyWorld3D: React.FC<SkillAcademyWorld3DProps> = ({
  modules,
  activeModuleId,
  quarterUnlocks,
  equippedCosmetic,
  owlAppearance,
  level,
  soundEnabled,
  isQuestDrawerOpen,
  controllerRef,
  onOwlPositionFrame,
  onArriveAtIsland,
  onSelectLockedIsland,
  onProximityChange,
  fallback,
}) => {
  const liveRef = useRef({
    modules,
    activeModuleId,
    quarterUnlocks,
    equippedCosmetic,
    owlAppearance,
    level,
    soundEnabled,
    isQuestDrawerOpen,
    onOwlPositionFrame,
    onArriveAtIsland,
    onSelectLockedIsland,
    onProximityChange,
  });

  liveRef.current = {
    modules,
    activeModuleId,
    quarterUnlocks,
    equippedCosmetic,
    owlAppearance,
    level,
    soundEnabled,
    isQuestDrawerOpen,
    onOwlPositionFrame,
    onArriveAtIsland,
    onSelectLockedIsland,
    onProximityChange,
  };

  useEffect(() => {
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef]);

  const handleMountScene = useCallback(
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

      // Expand camera clip plane & tighten near plane for rock-solid depth precision
      camera.fov = 46;
      camera.near = 1.2;
      camera.far = 540;
      camera.updateProjectionMatrix();

      let palette = readThemePalette();
      let skyTex = createSkyBackdropTexture(
        palette.primaryHex,
        palette.accentHex,
        palette.isDark,
        palette.isHalloween
      );
      scene.background = skyTex;
      scene.fog = new THREE.FogExp2(
        palette.isHalloween
          ? 0x1e1036
          : palette.isDark
          ? 0x0b1d36
          : 0xbfe4fa,
        palette.isDark ? 0.0044 : 0.0032
      );

      // Sunlit Coastal Lighting
      const hemiLight = new THREE.HemisphereLight(
        palette.isDark ? 0x8cc8ff : 0xf4fbff,
        palette.isDark ? 0x142642 : 0x4b7b9e,
        palette.isDark ? 1.05 : 1.32
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        palette.isHalloween ? 0xffb36b : palette.isDark ? 0xa5d8ff : 0xfff8e6,
        palette.isDark ? 1.25 : 1.4
      );
      sunLight.position.set(78, 115, 64);
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(
        palette.accentHex,
        palette.isDark ? 0.95 : 0.55
      );
      rimLight.position.set(-84, 52, -72);
      scene.add(rimLight);

      // ==================== EXPANSIVE SPARKLING COASTAL OCEAN ====================
      const oceanTex = trackTex(createOceanRippleTexture());
      const oceanMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: palette.isHalloween
            ? 0x2a1f4a
            : palette.isDark
            ? 0x103c5e
            : 0x2c89c9,
          map: oceanTex,
          roughness: 0.84,
          metalness: 0.04,
          emissive: new THREE.Color(
            palette.isHalloween
              ? 0x1a0e32
              : palette.isDark
              ? 0x061b30
              : 0x0b4c78
          ),
          emissiveIntensity: palette.isDark ? 0.42 : 0.2,
        })
      );
      const oceanMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(760, 760)),
        oceanMat
      );
      oceanMesh.rotation.x = -Math.PI * 0.5;
      oceanMesh.position.y = 0;
      scene.add(oceanMesh);

      // Shared Architectural Materials (dynamic night window glow!)
      const windowTex = trackTex(createBuildingWindowTexture());
      const seawallMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xb7aa9a,
          roughness: 0.86,
          metalness: 0.04,
        })
      );
      const promenadeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe6dfd5,
          roughness: 0.78,
        })
      );
      const roadMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.84,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      const woodMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x9a6338,
          roughness: 0.82,
        })
      );
      const whiteWallMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf4f7fb,
          roughness: 0.52,
          metalness: 0.08,
        })
      );
      const skyscraperMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xeaf2f9,
          map: windowTex,
          emissive: new THREE.Color(palette.isHalloween ? 0xf59e0b : 0x38bdf8),
          emissiveMap: windowTex,
          emissiveIntensity: palette.isDark ? 0.55 : 0.12,
          roughness: 0.34,
          metalness: 0.28,
        })
      );
      const warmBuildingMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe8cfb8,
          roughness: 0.74,
        })
      );
      const roofCoralMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xc26a52,
          roughness: 0.68,
        })
      );
      const glassDomeMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x7dd3fc,
          emissive: new THREE.Color(0x0284c7),
          emissiveIntensity: 0.24,
          transparent: true,
          opacity: 0.56,
          roughness: 0.12,
          metalness: 0.1,
          transmission: 0.2,
        })
      );
      const domeFrameMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          wireframe: true,
          transparent: true,
          opacity: 0.55,
        })
      );
      const solarMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e3a8a,
          emissive: new THREE.Color(0x0ea5e9),
          emissiveIntensity: 0.18,
          roughness: 0.25,
          metalness: 0.55,
        })
      );
      const goldTrimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: new THREE.Color(0xd97706),
          emissiveIntensity: 0.35,
          roughness: 0.3,
          metalness: 0.55,
        })
      );
      const foliageLightMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
      );
      const foliageDeepMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.86 })
      );
      const blossomMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.82 })
      );
      const foamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0f7ff,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      const waterFeatureMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x0ea5e9),
          emissiveIntensity: 0.48,
          transparent: true,
          opacity: 0.85,
          roughness: 0.15,
        })
      );
      const bridgeDeckMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xdbe4ee,
          roughness: 0.62,
          metalness: 0.18,
        })
      );
      const bridgePylonMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          roughness: 0.45,
          metalness: 0.35,
        })
      );
      const bridgeCableMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.72,
        })
      );
      const cloudPuffMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: palette.isHalloween ? 0x6b4b8a : palette.isDark ? 0x334e70 : 0xffffff,
          roughness: 0.92,
          transparent: true,
          opacity: palette.isDark ? 0.62 : 0.9,
        })
      );

      // Shared primitive geometries for crisp high-FPS city dressing
      const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
      const cylGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 12));
      const coneGeo = trackGeo(new THREE.ConeGeometry(1, 1, 8));
      const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10));
      const domeGeo = trackGeo(
        new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)
      );
      const ringGeo = trackGeo(new THREE.RingGeometry(0.76, 1.0, 32));
      const beamGeo = trackGeo(new THREE.CylinderGeometry(0.42, 1.35, 10.5, 20, 1, true));

      const addTree = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        scale = 1,
        blossom = false
      ) => {
        const trunk = new THREE.Mesh(cylGeo, woodMat);
        trunk.scale.set(0.14 * scale, 0.8 * scale, 0.14 * scale);
        trunk.position.set(x, y + 0.4 * scale, z);
        parent.add(trunk);

        const crown = new THREE.Mesh(
          sphereGeo,
          blossom ? blossomMat : scale > 1.05 ? foliageDeepMat : foliageLightMat
        );
        crown.scale.set(0.66 * scale, 0.72 * scale, 0.66 * scale);
        crown.position.set(x, y + 1.08 * scale, z);
        parent.add(crown);
      };

      const addPier = (
        parent: THREE.Group,
        angle: number,
        radius: number,
        length = 3.2
      ) => {
        const pierGroup = new THREE.Group();
        pierGroup.rotation.y = angle;
        const deck = new THREE.Mesh(boxGeo, woodMat);
        deck.scale.set(1.4, 0.24, length);
        deck.position.set(0, 0.48, radius + length * 0.35);
        pierGroup.add(deck);
        [-0.55, 0.55].forEach((px) => {
          const post = new THREE.Mesh(cylGeo, woodMat);
          post.scale.set(0.1, 0.9, 0.1);
          post.position.set(px, 0.3, radius + length * 0.78);
          pierGroup.add(post);
        });
        parent.add(pierGroup);
      };

      const addSolarArray = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number,
        rotY = 0
      ) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const p = new THREE.Mesh(boxGeo, solarMat);
            p.scale.set(0.95, 0.08, 0.65);
            p.rotation.x = 0.28;
            p.position.set((c - 1) * 1.15, 0.35, (r - 0.5) * 0.95);
            g.add(p);
          }
        }
        parent.add(g);
      };

      const addCloudPavilion = (
        parent: THREE.Group,
        x: number,
        y: number,
        z: number
      ) => {
        const base = new THREE.Mesh(boxGeo, skyscraperMat);
        base.scale.set(2.1, 1.5, 1.8);
        base.position.set(x, y + 0.75, z);
        parent.add(base);

        // Fluffy sculpted Cloud Emblem sitting atop the server hub!
        const cloudOffs: [number, number, number, number][] = [
          [0, 1.85, 0, 0.82],
          [-0.72, 1.72, 0.06, 0.58],
          [0.72, 1.72, -0.06, 0.58],
          [0.25, 2.1, 0.1, 0.54],
        ];
        cloudOffs.forEach(([ox, oy, oz, rad]) => {
          const puff = new THREE.Mesh(sphereGeo, whiteWallMat);
          puff.scale.setScalar(rad);
          puff.position.set(x + ox, y + oy, z + oz);
          parent.add(puff);
        });
      };

      // Animated props arrays
      const spinningTurbines: THREE.Group[] = [];
      const animatedWaterfalls: THREE.Mesh[] = [];
      const lighthouseBeams: THREE.Group[] = [];
      const foamRings: THREE.Mesh[] = [];

      // ==================== BUILD ALL 12 UNIQUE COASTAL ISLANDS ====================
      const islandHandles: IslandVisualHandles[] = [];
      const interactiveMeshes: THREE.Object3D[] = [];

      SKY_ISLANDS.forEach((node: SkyIslandNode, idx: number) => {
        const group = new THREE.Group();
        group.position.set(node.position[0], 0, node.position[2]);
        scene.add(group);

        const deckY = node.position[1];
        const r = node.islandRadius;

        // 1. Shoreline seafoam collar hugging the organic coastline
        const foamShape = buildCoastShape(node.coastShape, r * 1.11);
        const foamGeo = trackGeo(new THREE.ShapeGeometry(foamShape));
        foamGeo.rotateX(-Math.PI * 0.5);
        const foamMesh = new THREE.Mesh(foamGeo, foamMat);
        foamMesh.position.y = 0.08;
        group.add(foamMesh);
        foamRings.push(foamMesh);

        // 2. Extruded stone coastal seawall foundation (top strictly at deckY - 0.13)
        const wallShape = buildCoastShape(node.coastShape, r * 1.02);
        const wallGeo = trackGeo(
          new THREE.ExtrudeGeometry(wallShape, {
            depth: deckY + 0.44,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.16,
            bevelSegments: 2,
          })
        );
        wallGeo.rotateX(-Math.PI * 0.5);
        const wallMesh = new THREE.Mesh(wallGeo, seawallMat);
        wallMesh.position.y = -0.65;
        group.add(wallMesh);

        // 3. Light stone coastal promenade rim (top strictly at deckY + 0.04)
        const rimShape = buildCoastShape(node.coastShape, r * 0.99);
        const rimGeo = trackGeo(
          new THREE.ExtrudeGeometry(rimShape, {
            depth: 0.18,
            bevelEnabled: false,
          })
        );
        rimGeo.rotateX(-Math.PI * 0.5);
        const rimMesh = new THREE.Mesh(rimGeo, promenadeMat);
        rimMesh.position.y = deckY - 0.14;
        group.add(rimMesh);

        // 4. Lush green coastal grass plateau (top strictly at deckY + 0.22 — zero z-fighting!)
        const grassMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: idx % 3 === 0 ? 0x57b96b : idx % 3 === 1 ? 0x4ead68 : 0x64be70,
            roughness: 0.88,
          })
        );
        const grassShape = buildCoastShape(node.coastShape, r * 0.92);
        const grassGeo = trackGeo(
          new THREE.ExtrudeGeometry(grassShape, {
            depth: 0.18,
            bevelEnabled: false,
          })
        );
        grassGeo.rotateX(-Math.PI * 0.5);
        const grassMesh = new THREE.Mesh(grassGeo, grassMat);
        grassMesh.position.y = deckY + 0.04;
        group.add(grassMesh);

        // 5. Central Quest Landing Plaza Disk (clean open pad above grass deck)
        const y0 = deckY + 0.22;
        const plazaBase = new THREE.Mesh(cylGeo, promenadeMat);
        plazaBase.scale.set(2.85, 0.18, 2.85);
        plazaBase.position.set(0, y0 + 0.09, 0);
        group.add(plazaBase);

        const roadLoop = new THREE.Mesh(
          trackGeo(new THREE.RingGeometry(3.1, 3.85, 28)),
          roadMat
        );
        roadLoop.rotation.x = -Math.PI * 0.5;
        roadLoop.position.y = y0 + 0.05;
        group.add(roadLoop);

        // 6. UNIQUE HANDCRAFTED ARCHITECTURE PER ISLAND (12 Distinct Vibes!)
        switch (node.archStyle) {
          case 'cloud_nest_harbor': {
            // M1: Cloud Nest Park + Wooden Marina Piers + Solar Panels + Cozy Coastal Buildings
            addPier(group, 0.5, r * 0.94, 3.6);
            addPier(group, -1.8, r * 0.92, 3.0);
            addSolarArray(group, 4.4, y0, 3.4, 0.4);
            // Coastal terraced townhouses
            [
              [-5.2, -2.5, 2.0, 2.8, 1.8],
              [-3.6, -5.0, 2.2, 4.2, 2.0],
              [-5.8, 1.6, 1.9, 2.4, 2.0],
              [4.8, -3.2, 2.1, 3.8, 2.1],
            ].forEach(([bx, bz, bw, bh, bd], bi) => {
              const b = new THREE.Mesh(
                boxGeo,
                bi % 2 === 0 ? skyscraperMat : warmBuildingMat
              );
              b.scale.set(bw, bh, bd);
              b.position.set(bx, y0 + bh * 0.5, bz);
              group.add(b);
              if (bi % 2 === 1) {
                const rf = new THREE.Mesh(coneGeo, roofCoralMat);
                rf.scale.set(bw * 0.78, 1.0, bd * 0.78);
                rf.rotation.y = Math.PI * 0.25;
                rf.position.set(bx, y0 + bh + 0.5, bz);
                group.add(rf);
              }
            });
            addTree(group, -2.5, y0, 5.2, 1.25);
            addTree(group, 1.2, y0, -5.6, 1.15);
            addTree(group, -6.2, y0, -0.4, 1.0);
            addTree(group, 5.8, y0, 0.4, 1.1);
            break;
          }

          case 'cloud_data_plaza': {
            // M2: 3 Iconic Cloud-Roof Server Pavilions + Tech Sky-Towers + Solar Grid
            addCloudPavilion(group, -4.6, y0, 2.2);
            addCloudPavilion(group, 4.4, y0, 2.8);
            addCloudPavilion(group, 0.2, y0, -5.2);
            addSolarArray(group, -3.4, y0, -4.4, -0.3);
            addPier(group, 2.3, r * 0.93, 3.2);
            [
              [-5.2, -2.2, 1.8, 5.2, 1.8],
              [5.2, -2.4, 1.9, 4.6, 1.8],
            ].forEach(([bx, bz, bw, bh, bd]) => {
              const t = new THREE.Mesh(boxGeo, skyscraperMat);
              t.scale.set(bw, bh, bd);
              t.position.set(bx, y0 + bh * 0.5, bz);
              group.add(t);
            });
            addTree(group, 2.8, y0, 5.2, 1.0);
            addTree(group, -1.8, y0, 5.5, 1.1);
            break;
          }

          case 'botanical_canal': {
            // M3: Vaulted Glass Botanical Conservatory + Tranquil Lagoon Pond + Blossom Trees
            const pond = new THREE.Mesh(cylGeo, waterFeatureMat);
            pond.scale.set(3.2, 0.14, 2.4);
            pond.position.set(-4.2, y0 + 0.04, 1.8);
            group.add(pond);

            // Arched Glass Greenhouse Conservatory
            const ghBase = new THREE.Mesh(boxGeo, whiteWallMat);
            ghBase.scale.set(4.6, 1.0, 2.8);
            ghBase.position.set(3.2, y0 + 0.5, -3.2);
            group.add(ghBase);
            const ghRoof = new THREE.Mesh(cylGeo, glassDomeMat);
            ghRoof.rotation.z = Math.PI * 0.5;
            ghRoof.scale.set(1.38, 4.5, 1.38);
            ghRoof.position.set(3.2, y0 + 1.05, -3.2);
            group.add(ghRoof);

            addPier(group, -0.6, r * 0.92, 3.0);
            [
              [-4.8, -3.2, 1.3, true],
              [-2.2, -5.0, 1.15, true],
              [5.2, 1.8, 1.25, false],
              [2.6, 4.6, 1.1, true],
              [-5.6, 4.0, 1.05, false],
            ].forEach(([tx, tz, sc, pink]) => {
              addTree(group, tx as number, y0, tz as number, sc as number, pink as boolean);
            });
            break;
          }

          case 'acoustic_cove': {
            // M4: Stepped Circular Amphitheater + Acoustic Sails + Coastal Headland Lighthouse
            for (let step = 0; step < 3; step++) {
              const arc = new THREE.Mesh(
                trackGeo(
                  new THREE.TorusGeometry(2.6 + step * 0.85, 0.34, 8, 22, Math.PI * 1.15)
                ),
                promenadeMat
              );
              arc.rotation.x = Math.PI * 0.5;
              arc.rotation.z = 0.5;
              arc.position.set(-3.2, y0 + 0.25 + step * 0.42, -2.2);
              group.add(arc);
            }
            // Coastal Lighthouse with warm spinning beam
            const lhTower = new THREE.Mesh(cylGeo, whiteWallMat);
            lhTower.scale.set(0.82, 5.4, 0.82);
            lhTower.position.set(5.2, y0 + 2.7, 2.2);
            group.add(lhTower);
            const lhStripe = new THREE.Mesh(cylGeo, roofCoralMat);
            lhStripe.scale.set(0.86, 1.1, 0.86);
            lhStripe.position.set(5.2, y0 + 3.2, 2.2);
            group.add(lhStripe);
            const lhLantern = new THREE.Mesh(sphereGeo, goldTrimMat);
            lhLantern.scale.setScalar(0.65);
            lhLantern.position.set(5.2, y0 + 5.7, 2.2);
            group.add(lhLantern);
            const beamPivot = new THREE.Group();
            beamPivot.position.set(5.2, y0 + 5.7, 2.2);
            const lhBeam = new THREE.Mesh(
              coneGeo,
              trackMat(
                new THREE.MeshBasicMaterial({
                  color: 0xfef08a,
                  transparent: true,
                  opacity: 0.25,
                  side: THREE.DoubleSide,
                  depthWrite: false,
                })
              )
            );
            lhBeam.scale.set(1.4, 7.2, 1.4);
            lhBeam.rotation.z = Math.PI * 0.5;
            lhBeam.position.x = 3.6;
            beamPivot.add(lhBeam);
            group.add(beamPivot);
            lighthouseBeams.push(beamPivot);

            addPier(group, 1.4, r * 0.9, 3.4);
            addTree(group, 2.8, y0, -5.0, 1.2);
            addTree(group, -5.2, y0, 3.5, 1.1);
            break;
          }

          case 'biodome_waterfall': {
            // M5: Twin Shimmering Glass Geodesic Bio-Domes + Live Cliff Waterfall (Reference Highlight!)
            const buildBioDome = (dx: number, dz: number, rad: number) => {
              const base = new THREE.Mesh(cylGeo, whiteWallMat);
              base.scale.set(rad * 1.05, 0.45, rad * 1.05);
              base.position.set(dx, y0 + 0.22, dz);
              group.add(base);
              const glass = new THREE.Mesh(domeGeo, glassDomeMat);
              glass.scale.setScalar(rad);
              glass.position.set(dx, y0 + 0.4, dz);
              group.add(glass);
              const lattice = new THREE.Mesh(domeGeo, domeFrameMat);
              lattice.scale.setScalar(rad * 1.015);
              lattice.position.set(dx, y0 + 0.4, dz);
              group.add(lattice);
              addTree(group, dx - rad * 0.25, y0 + 0.35, dz, rad * 0.38);
              addTree(group, dx + rad * 0.3, y0 + 0.35, dz + 0.2, rad * 0.32);
            };
            buildBioDome(-4.4, -3.2, 2.75);
            buildBioDome(3.8, -4.4, 2.1);

            // Live Cascading Turquoise Waterfall tumbling off South-West cliff into ocean!
            const wfPool = new THREE.Mesh(cylGeo, waterFeatureMat);
            wfPool.scale.set(2.4, 0.16, 1.9);
            wfPool.position.set(3.8, y0 + 0.05, 4.6);
            group.add(wfPool);

            const wfStream = new THREE.Mesh(boxGeo, waterFeatureMat);
            wfStream.scale.set(2.1, deckY + 0.5, 0.48);
            wfStream.position.set(5.4, deckY * 0.5 + 0.1, 7.6);
            wfStream.rotation.y = 0.55;
            group.add(wfStream);
            animatedWaterfalls.push(wfStream);

            const wfSplash = new THREE.Mesh(sphereGeo, foamMat);
            wfSplash.scale.set(2.2, 0.65, 1.6);
            wfSplash.position.set(5.9, 0.22, 8.2);
            group.add(wfSplash);

            addSolarArray(group, -4.8, y0, 4.2, -0.5);
            addTree(group, 6.2, y0, -0.5, 1.25);
            addTree(group, -6.8, y0, 1.4, 1.15);
            break;
          }

          case 'compass_atoll': {
            // M6: Giant Brass & Crystal Compass Rose + Palm Groves + Stargazer Dome
            for (let a = 0; a < 4; a++) {
              const arm = new THREE.Mesh(coneGeo, goldTrimMat);
              arm.scale.set(0.55, 4.4, 0.22);
              arm.rotation.x = Math.PI * 0.5;
              arm.rotation.z = (a * Math.PI) / 2;
              const ang = (a * Math.PI) / 2;
              arm.position.set(Math.sin(ang) * 4.5, y0 + 0.16, Math.cos(ang) * 4.5);
              group.add(arm);
            }
            const obsBase = new THREE.Mesh(cylGeo, whiteWallMat);
            obsBase.scale.set(1.8, 2.2, 1.8);
            obsBase.position.set(-4.2, y0 + 1.1, -3.4);
            group.add(obsBase);
            const obsDome = new THREE.Mesh(domeGeo, skyscraperMat);
            obsDome.scale.setScalar(1.85);
            obsDome.position.set(-4.2, y0 + 2.2, -3.4);
            group.add(obsDome);

            addPier(group, -2.4, r * 0.93, 3.6);
            addTree(group, 4.8, y0, 2.8, 1.25);
            addTree(group, 3.2, y0, 5.2, 1.1);
            addTree(group, -4.6, y0, 4.0, 1.15);
            addTree(group, 4.5, y0, -4.0, 1.2);
            break;
          }

          case 'wind_telemetry': {
            // M7: 4 Tall Spinning 3-Blade Wind Turbines + Telemetry Control Hub (Reference Highlight!)
            [
              [-5.4, -3.6],
              [-1.4, -6.2],
              [3.6, -5.0],
              [5.8, -0.6],
            ].forEach(([tx, tz]) => {
              const mast = new THREE.Mesh(cylGeo, whiteWallMat);
              mast.scale.set(0.22, 6.2, 0.22);
              mast.position.set(tx, y0 + 3.1, tz);
              group.add(mast);

              const hub = new THREE.Group();
              hub.position.set(tx, y0 + 6.1, tz + 0.28);
              const nose = new THREE.Mesh(sphereGeo, whiteWallMat);
              nose.scale.setScalar(0.32);
              hub.add(nose);

              for (let b = 0; b < 3; b++) {
                const bladePivot = new THREE.Group();
                bladePivot.rotation.z = (b * Math.PI * 2) / 3;
                const blade = new THREE.Mesh(boxGeo, whiteWallMat);
                blade.scale.set(0.24, 2.55, 0.06);
                blade.position.y = 1.3;
                bladePivot.add(blade);
                hub.add(bladePivot);
              }
              group.add(hub);
              spinningTurbines.push(hub);
            });

            // Sleek Telemetry Control Hub
            const ctrl = new THREE.Mesh(boxGeo, skyscraperMat);
            ctrl.scale.set(3.4, 2.2, 2.4);
            ctrl.position.set(-4.2, y0 + 1.1, 4.0);
            group.add(ctrl);
            addSolarArray(group, 3.8, y0, 4.4, 0.35);
            addTree(group, 0.6, y0, 5.6, 1.1);
            break;
          }

          case 'migration_bridge': {
            // M8: Central Maritime Bridge Hub with Golden Halo Archways & Twin Beacon Towers
            [-4.6, 4.6].forEach((px) => {
              const tower = new THREE.Mesh(boxGeo, bridgePylonMat);
              tower.scale.set(1.1, 6.0, 1.1);
              tower.position.set(px, y0 + 3.0, -3.8);
              group.add(tower);
              const cap = new THREE.Mesh(sphereGeo, goldTrimMat);
              cap.scale.setScalar(0.55);
              cap.position.set(px, y0 + 6.2, -3.8);
              group.add(cap);
            });
            const crossBeam = new THREE.Mesh(boxGeo, bridgePylonMat);
            crossBeam.scale.set(10.2, 0.55, 0.9);
            crossBeam.position.set(0, y0 + 5.1, -3.8);
            group.add(crossBeam);

            addPier(group, 0, r * 0.94, 3.6);
            addPier(group, Math.PI, r * 0.94, 3.6);
            addTree(group, -5.4, y0, 2.8, 1.1);
            addTree(group, 5.4, y0, 2.6, 1.1);
            break;
          }

          case 'calm_studio': {
            // M9: Modern White-and-Glass Design Studio Campus + Sky Reflecting Pools
            const pool = new THREE.Mesh(boxGeo, waterFeatureMat);
            pool.scale.set(4.8, 0.14, 2.2);
            pool.position.set(0, y0 + 0.05, 5.2);
            group.add(pool);

            const wingA = new THREE.Mesh(boxGeo, whiteWallMat);
            wingA.scale.set(4.2, 2.6, 2.4);
            wingA.position.set(-4.2, y0 + 1.3, -2.6);
            group.add(wingA);
            const wingAGlass = new THREE.Mesh(boxGeo, glassDomeMat);
            wingAGlass.scale.set(4.35, 1.4, 2.52);
            wingAGlass.position.set(-4.2, y0 + 1.7, -2.6);
            group.add(wingAGlass);

            const wingB = new THREE.Mesh(boxGeo, skyscraperMat);
            wingB.scale.set(2.8, 4.4, 2.6);
            wingB.position.set(4.6, y0 + 2.2, -2.2);
            group.add(wingB);

            addTree(group, 5.2, y0, 3.4, 1.2, true);
            addTree(group, -5.2, y0, 3.6, 1.15, false);
            addTree(group, 0.4, y0, -5.4, 1.25, true);
            break;
          }

          case 'horizon_spire': {
            // M10: Futuristic Sky-Saucer Observation Spire (Upper-Right Reference Highlight!)
            const spireShaft = new THREE.Mesh(cylGeo, whiteWallMat);
            spireShaft.scale.set(0.95, 8.6, 0.95);
            spireShaft.position.set(4.2, y0 + 4.3, -3.4);
            group.add(spireShaft);

            const saucerRing = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(2.65, 0.42, 12, 28)),
              glassDomeMat
            );
            saucerRing.rotation.x = Math.PI * 0.5;
            saucerRing.position.set(4.2, y0 + 7.2, -3.4);
            group.add(saucerRing);

            const saucerHalo = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(2.9, 0.12, 8, 28)),
              goldTrimMat
            );
            saucerHalo.rotation.x = Math.PI * 0.5;
            saucerHalo.position.set(4.2, y0 + 7.2, -3.4);
            group.add(saucerHalo);

            // Flanking sleek glass towers
            [
              [-4.8, -3.6, 2.0, 5.8, 2.0],
              [-5.6, 2.4, 2.2, 3.8, 2.0],
            ].forEach(([bx, bz, bw, bh, bd]) => {
              const t = new THREE.Mesh(boxGeo, skyscraperMat);
              t.scale.set(bw, bh, bd);
              t.position.set(bx, y0 + bh * 0.5, bz);
              group.add(t);
            });
            addSolarArray(group, 3.6, y0, 4.4, 0.25);
            addTree(group, -1.2, y0, 5.6, 1.15);
            break;
          }

          case 'vanguard_metropolis': {
            // M11: Bold Coastal Skyscraper Downtown (Upper-Left Reference Highlight!)
            const skyline: [number, number, number, number, number][] = [
              [-5.6, -4.0, 2.1, 8.4, 2.1],
              [-3.0, -5.8, 2.0, 10.6, 2.0],
              [0.2, -6.2, 2.2, 6.8, 2.0],
              [3.8, -5.2, 2.1, 9.2, 2.1],
              [5.8, -1.8, 1.9, 6.2, 2.0],
              [-6.2, 0.6, 2.0, 5.6, 2.2],
              [-4.4, 4.8, 2.2, 4.8, 2.0],
              [4.6, 4.4, 2.0, 5.4, 2.0],
            ];
            skyline.forEach(([bx, bz, bw, bh, bd], si) => {
              const b = new THREE.Mesh(boxGeo, skyscraperMat);
              b.scale.set(bw, bh, bd);
              b.position.set(bx, y0 + bh * 0.5, bz);
              group.add(b);
              if (si === 1 || si === 3) {
                // Rooftop spire antenna
                const spire = new THREE.Mesh(cylGeo, whiteWallMat);
                spire.scale.set(0.12, 2.6, 0.12);
                spire.position.set(bx, y0 + bh + 1.3, bz);
                group.add(spire);
              }
            });
            addPier(group, 0.9, r * 0.94, 3.8);
            addTree(group, 0.4, y0, 6.2, 1.15);
            break;
          }

          case 'summit_citadel': {
            // M12: Majestic Vanguard Crown Citadel + Stepped Plazas + Twin Guardian Towers
            const pedestal = new THREE.Mesh(cylGeo, whiteWallMat);
            pedestal.scale.set(4.2, 1.1, 4.2);
            pedestal.position.set(0, y0 + 0.55, -4.4);
            group.add(pedestal);

            const crownSpire = new THREE.Mesh(coneGeo, goldTrimMat);
            crownSpire.scale.set(1.6, 7.6, 1.6);
            crownSpire.position.set(0, y0 + 4.9, -4.4);
            group.add(crownSpire);

            [-5.2, 5.2].forEach((gx) => {
              const gt = new THREE.Mesh(boxGeo, skyscraperMat);
              gt.scale.set(2.0, 6.2, 2.0);
              gt.position.set(gx, y0 + 3.1, -1.8);
              group.add(gt);
              const orb = new THREE.Mesh(sphereGeo, goldTrimMat);
              orb.scale.setScalar(0.65);
              orb.position.set(gx, y0 + 6.65, -1.8);
              group.add(orb);
            });
            addPier(group, -1.1, r * 0.94, 3.6);
            addTree(group, -4.8, y0, 4.6, 1.2, true);
            addTree(group, 4.8, y0, 4.6, 1.2, true);
            break;
          }
        }

        // 7. Holographic Launchpad Concentric Rings + Vertical Quest Light Column
        const padRingMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          })
        );
        const padInnerRing = new THREE.Mesh(ringGeo, padRingMat);
        padInnerRing.rotation.x = -Math.PI * 0.5;
        padInnerRing.scale.setScalar(2.45);
        padInnerRing.position.y = y0 + 0.21;
        group.add(padInnerRing);

        const padOuterRing = new THREE.Mesh(ringGeo, padRingMat);
        padOuterRing.rotation.x = -Math.PI * 0.5;
        padOuterRing.scale.setScalar(3.35);
        padOuterRing.position.y = y0 + 0.19;
        group.add(padOuterRing);

        const beamMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        beamMesh.position.set(0, y0 + 5.2, 0);
        group.add(beamMesh);

        // 8. Soft Atmospheric Cloud Veil for Locked Quarters
        const cloudVeilGroup = new THREE.Group();
        cloudVeilGroup.position.set(0, y0 + 3.6, 0);
        for (let c = 0; c < 6; c++) {
          const ang = (c / 6) * Math.PI * 2;
          const puff = new THREE.Mesh(sphereGeo, cloudPuffMat);
          puff.scale.set(2.8, 1.4, 2.4);
          puff.position.set(Math.cos(ang) * (r * 0.52), (c % 2) * 0.7, Math.sin(ang) * (r * 0.52));
          cloudVeilGroup.add(puff);
        }
        group.add(cloudVeilGroup);

        // 9. Reference-Style Floating Quest Medallion & Banner Sprite (Clickable!)
        const initialLabelTex = createQuestMedallionTexture(
          node.monthNumber,
          node.islandName,
          'ready',
          palette.primaryHex
        );
        const labelMat = new THREE.SpriteMaterial({
          map: initialLabelTex,
          transparent: true,
          depthTest: false,
        });
        const labelSprite = new THREE.Sprite(labelMat);
        labelSprite.position.set(0, y0 + 11.4, 0);
        labelSprite.scale.set(9.4, 3.35, 1);
        labelSprite.userData = { moduleId: node.moduleId };
        group.add(labelSprite);
        interactiveMeshes.push(labelSprite);

        // 10. Generous Raycast Hitbox covering the full coastal island
        const hitMesh = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(r * 1.04, r * 1.04, 4.2, 16)),
          trackMat(new THREE.MeshBasicMaterial({ visible: false }))
        );
        hitMesh.position.y = y0 + 1.5;
        hitMesh.userData = { moduleId: node.moduleId };
        group.add(hitMesh);
        interactiveMeshes.push(hitMesh);

        islandHandles.push({
          moduleId: node.moduleId,
          quarter: node.quarter,
          group,
          hitMesh,
          grassMat,
          padRingMat,
          padInnerRing,
          padOuterRing,
          beamMesh,
          beamMat,
          cloudVeilGroup,
          labelSprite,
          labelMat,
          lastStateKey: '',
        });
      });

      // ==================== 10 GRACEFUL INTER-ISLAND SUSPENSION & ARCH BRIDGES ====================
      SKY_BRIDGES.forEach((br) => {
        const from = SKY_ISLAND_MAP[br.fromModuleId];
        const to = SKY_ISLAND_MAP[br.toModuleId];
        if (!from || !to) return;

        const dir = new THREE.Vector3(
          to.position[0] - from.position[0],
          0,
          to.position[2] - from.position[2]
        );
        const totalDist = dir.length();
        dir.normalize();

        const start = new THREE.Vector3(
          from.position[0] + dir.x * (from.islandRadius * 0.9),
          from.position[1] + 0.25,
          from.position[2] + dir.z * (from.islandRadius * 0.9)
        );
        const end = new THREE.Vector3(
          to.position[0] - dir.x * (to.islandRadius * 0.9),
          to.position[1] + 0.25,
          to.position[2] - dir.z * (to.islandRadius * 0.9)
        );
        const spanLen = start.distanceTo(end);
        if (spanLen < 4 || totalDist < 5) return;

        const mid = start.clone().lerp(end, 0.5);
        mid.y += br.style === 'suspension' ? 2.4 : 1.4;

        const bridgeCurve = new THREE.CatmullRomCurve3([start, mid, end]);
        const deckGeo = trackGeo(new THREE.TubeGeometry(bridgeCurve, 22, 0.58, 6, false));
        const deckMesh = new THREE.Mesh(deckGeo, bridgeDeckMat);
        deckMesh.scale.set(1, 0.28, 1);
        deckMesh.position.y = mid.y * 0.22;
        scene.add(deckMesh);

        // Bridge support piers into the sparkling ocean
        const pierPoints = br.style === 'suspension' ? [0.28, 0.72] : [0.35, 0.65];
        const towerTops: THREE.Vector3[] = [];
        const perp = new THREE.Vector3(-dir.z, 0, dir.x);

        pierPoints.forEach((u) => {
          const p = bridgeCurve.getPointAt(u);
          const pillarH = br.style === 'suspension' ? p.y + 6.8 : p.y + 1.1;
          [-0.95, 0.95].forEach((side) => {
            const col = new THREE.Mesh(boxGeo, bridgePylonMat);
            col.scale.set(0.45, pillarH, 0.45);
            col.position.set(
              p.x + perp.x * side,
              pillarH * 0.5 - 0.5,
              p.z + perp.z * side
            );
            scene.add(col);
          });
          if (br.style === 'suspension') {
            const crossbar = new THREE.Mesh(boxGeo, bridgePylonMat);
            crossbar.scale.set(2.3, 0.36, 0.42);
            crossbar.position.set(p.x, p.y + 5.6, p.z);
            crossbar.rotation.y = Math.atan2(dir.x, dir.z);
            scene.add(crossbar);
            towerTops.push(new THREE.Vector3(p.x, p.y + 6.1, p.z));
          }
        });

        // Graceful sweeping suspension cables on 'suspension' bridges
        if (br.style === 'suspension' && towerTops.length === 2) {
          [-0.95, 0.95].forEach((side) => {
            const off = perp.clone().multiplyScalar(side);
            const sagMid = mid.clone().add(off);
            sagMid.y += 1.4;
            const cableCurve = new THREE.CatmullRomCurve3([
              start.clone().add(off),
              towerTops[0].clone().add(off),
              sagMid,
              towerTops[1].clone().add(off),
              end.clone().add(off),
            ]);
            const cableMesh = new THREE.Mesh(
              trackGeo(new THREE.TubeGeometry(cableCurve, 28, 0.08, 6, false)),
              bridgeCableMat
            );
            scene.add(cableMesh);
          });
        }
      });

      // ==================== LUMINOUS GOLDEN FLIGHT-PATH ARCS ====================
      const routeHandles: RouteVisualHandle[] = [];
      const moteGeo = trackGeo(new THREE.SphereGeometry(0.32, 10, 8));
      for (let i = 0; i < SKY_ISLANDS.length - 1; i++) {
        const a = SKY_ISLANDS[i];
        const b = SKY_ISLANDS[i + 1];
        const p0 = new THREE.Vector3(a.position[0], a.position[1] + 2.6, a.position[2]);
        const p2 = new THREE.Vector3(b.position[0], b.position[1] + 2.6, b.position[2]);
        const mid = p0.clone().lerp(p2, 0.5);
        mid.y += 4.2;

        const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
        const routeMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.42,
          })
        );
        const tube = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(curve, 24, 0.14, 6, false)),
          routeMat
        );
        scene.add(tube);

        const moteMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.9,
          })
        );
        const moteMesh = new THREE.Mesh(moteGeo, moteMat);
        scene.add(moteMesh);

        routeHandles.push({
          fromModuleId: a.moduleId,
          toQuarter: b.quarter,
          mat: routeMat,
          curve,
          moteMesh,
          motePhase: i * 0.17,
        });
      }

      // ==================== SCULPTURAL PERIMETER CLOUDS ====================
      const driftingClouds: {
        mesh: THREE.Group;
        baseY: number;
        speed: number;
        phase: number;
      }[] = [];
      for (let i = 0; i < 16; i++) {
        const cg = new THREE.Group();
        const puffs: [number, number, number, number][] = [
          [0, 0, 0, 3.6],
          [3.1, -0.4, 0.6, 2.7],
          [-2.9, -0.5, -0.5, 2.8],
          [1.2, 1.1, -0.6, 2.5],
        ];
        puffs.forEach(([px, py, pz, pr]) => {
          const m = new THREE.Mesh(sphereGeo, cloudPuffMat);
          m.scale.set(pr * 1.15, pr * 0.68, pr);
          m.position.set(px, py, pz);
          cg.add(m);
        });
        const ang = (i / 16) * Math.PI * 2 + 0.18;
        const dist = 94 + (i % 3) * 18;
        const by = 22 + (i % 4) * 5.5;
        cg.position.set(Math.cos(ang) * dist, by, Math.sin(ang) * dist);
        scene.add(cg);
        driftingClouds.push({
          mesh: cg,
          baseY: by,
          speed: 0.04 + (i % 3) * 0.018,
          phase: i * 1.2,
        });
      }

      // ==================== HERO AERO-OWL PLAYER RIG & DUAL WINGTIP RIBBONS ====================
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      let currentPhase = getOwlGrowthPhase(liveRef.current.level).num - 1;
      let currentCosmetic = liveRef.current.equippedCosmetic;

      const owlAnchor = new THREE.Group();
      scene.add(owlAnchor);

      let owlRig: FlyingOwlRig = createFlyingOwlRig(maxAniso, currentPhase);
      owlRig.setThemeLighting(
        palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
      );
      owlAnchor.add(owlRig.root);
      let disposeCosmetic = attachCosmeticToOwl(owlRig, currentCosmetic);

      // Dual Luminous Wingtip Slipstream Ribbons (synced to custom owl palette or theme!)
      const RIBBON_SEGS = 28;
      const createSlipstreamLine = (hex: string | number) => {
        const positions = new Float32Array(RIBBON_SEGS * 3);
        const geo = trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = trackMat(
          new THREE.LineBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const line = new THREE.Line(geo, mat);
        line.frustumCulled = false;
        scene.add(line);
        return { line, geo, mat, positions };
      };
      const initialOwlColors = resolveAeroOwlColors(
        liveRef.current.owlAppearance,
        palette
      );
      const leftCyanTrail = createSlipstreamLine(initialOwlColors.trailPrimary);
      const rightCyanTrail = createSlipstreamLine(initialOwlColors.trailPrimary);
      const leftGoldTrail = createSlipstreamLine(initialOwlColors.trailSecondary);
      const rightGoldTrail = createSlipstreamLine(initialOwlColors.trailSecondary);
      let lastOwlPaletteKey = getAeroOwlPaletteKey(initialOwlColors);

      const applyOwlAppearanceToRig = (force = false) => {
        const resolved = resolveAeroOwlColors(
          liveRef.current.owlAppearance,
          palette
        );
        const nextKey = getAeroOwlPaletteKey(resolved);
        if (!force && nextKey === lastOwlPaletteKey) return;
        lastOwlPaletteKey = nextKey;
        owlRig.setCustomPalette({
          body: resolved.body,
          wingtips: resolved.wingtips,
          accent: resolved.accent,
          coreGlow: resolved.coreGlow,
        });
        leftCyanTrail.mat.color.set(resolved.trailPrimary);
        rightCyanTrail.mat.color.set(resolved.trailPrimary);
        leftGoldTrail.mat.color.set(resolved.trailSecondary);
        rightGoldTrail.mat.color.set(resolved.trailSecondary);
      };
      applyOwlAppearanceToRig(true);

      const resetSlipstreamTrails = (pos: THREE.Vector3) => {
        [leftCyanTrail, rightCyanTrail, leftGoldTrail, rightGoldTrail].forEach(
          (tr) => {
            for (let i = 0; i < RIBBON_SEGS; i++) {
              tr.positions[i * 3] = pos.x;
              tr.positions[i * 3 + 1] = pos.y;
              tr.positions[i * 3 + 2] = pos.z;
            }
            (tr.geo.attributes.position as THREE.BufferAttribute).needsUpdate =
              true;
          }
        );
      };

      // Initial perch on active coastal island
      const startNode =
        SKY_ISLAND_MAP[liveRef.current.activeModuleId] ?? SKY_ISLANDS[0];
      const owlPos = new THREE.Vector3(
        startNode.position[0] + startNode.perchOffset[0],
        startNode.position[1] + 0.24 + startNode.perchOffset[1],
        startNode.position[2] + startNode.perchOffset[2]
      );
      let owlHeading = Math.atan2(-startNode.position[0], -startNode.position[2]);
      owlAnchor.position.copy(owlPos);
      owlAnchor.rotation.y = owlHeading;
      resetSlipstreamTrails(owlPos);

      // Cinematic Over-the-Shoulder Coastal Camera
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 11;
      controls.maxDistance = 128;
      controls.maxPolarAngle = Math.PI * 0.455;
      controls.minPolarAngle = 0.24;

      const placeCameraBehindOwl = () => {
        const backX = -Math.sin(owlHeading) * 20;
        const backZ = -Math.cos(owlHeading) * 20;
        camera.position.set(owlPos.x + backX, owlPos.y + 13.5, owlPos.z + backZ);
        controls.target.set(
          owlPos.x + Math.sin(owlHeading) * 8,
          owlPos.y + 1.5,
          owlPos.z + Math.cos(owlHeading) * 8
        );
        controls.update();
      };
      placeCameraBehindOwl();

      // ==================== FLIGHT STATE & INPUT ====================
      interface AutopilotState {
        curve: THREE.CatmullRomCurve3;
        duration: number;
        elapsed: number;
        targetModuleId: string;
        openOnArrival: boolean;
      }
      let autopilot: AutopilotState | null = null;
      let flightBlend = 0;
      let flapPhase = 0;
      let bankAngle = 0;
      let pitchAngle = 0;
      let freeFlightSpeed = 0;
      let lastNearestUnlockedId: string | null = startNode.moduleId;
      let lastLockedNoticeTime = 0;

      const pressedKeys = new Set<string>();
      const virtualInput: VirtualFlightInput = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        glide: false,
      };

      const startAutopilotFlight = (moduleId: string, openOnArrival = true) => {
        const target = SKY_ISLAND_MAP[moduleId];
        if (!target) return;
        const gate = liveRef.current.quarterUnlocks[target.quarter];
        if (gate && !gate.unlocked) {
          soundEngine.gentleHint(liveRef.current.soundEnabled);
          liveRef.current.onSelectLockedIsland(moduleId, gate.reason);
          return;
        }

        const dest = new THREE.Vector3(
          target.position[0] + target.perchOffset[0],
          target.position[1] + 0.24 + target.perchOffset[1],
          target.position[2] + target.perchOffset[2]
        );
        const dist = owlPos.distanceTo(dest);

        if (dist < 1.8) {
          owlPos.copy(dest);
          autopilot = null;
          liveRef.current.onArriveAtIsland(moduleId, openOnArrival);
          return;
        }

        const liftY = Math.max(owlPos.y, dest.y) + Math.min(18, 6.5 + dist * 0.16);
        const mid1 = owlPos.clone().lerp(dest, 0.32);
        mid1.y = liftY;
        const mid2 = owlPos.clone().lerp(dest, 0.72);
        mid2.y = liftY * 0.94;

        autopilot = {
          curve: new THREE.CatmullRomCurve3([owlPos.clone(), mid1, mid2, dest]),
          duration: Math.max(1.05, Math.min(2.75, 0.75 + dist / 30)),
          elapsed: 0,
          targetModuleId: moduleId,
          openOnArrival,
        };
        soundEngine.wingFlap(liveRef.current.soundEnabled);
      };

      controllerRef.current = {
        flyToModule: startAutopilotFlight,
        snapToModule: (moduleId: string) => {
          const target = SKY_ISLAND_MAP[moduleId];
          if (!target) return;
          autopilot = null;
          freeFlightSpeed = 0;
          owlPos.set(
            target.position[0] + target.perchOffset[0],
            target.position[1] + 0.24 + target.perchOffset[1],
            target.position[2] + target.perchOffset[2]
          );
          owlHeading = Math.atan2(-target.position[0], -target.position[2]);
          owlAnchor.position.copy(owlPos);
          owlAnchor.rotation.y = owlHeading;
          resetSlipstreamTrails(owlPos);
          placeCameraBehindOwl();
        },
        setVirtualInput: (partial) => {
          Object.assign(virtualInput, partial);
          if (
            partial.forward ||
            partial.backward ||
            partial.left ||
            partial.right
          ) {
            autopilot = null;
          }
        },
        focusCameraOnOwl: placeCameraBehindOwl,
      };

      // Keyboard controls (WASD / Arrows / SPACE glide / E land — guarded!)
      const FLIGHT_CODES = new Set([
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ]);

      const onKeyDown = (e: KeyboardEvent) => {
        if (
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          liveRef.current.isQuestDrawerOpen ||
          isEditableElementActive()
        ) {
          return;
        }
        if (FLIGHT_CODES.has(e.code)) {
          e.preventDefault();
          pressedKeys.add(e.code);
          if (e.code !== 'Space') {
            autopilot = null;
          }
        } else if (e.code === 'KeyE') {
          const targetId = lastNearestUnlockedId ?? liveRef.current.activeModuleId;
          if (targetId) {
            e.preventDefault();
            startAutopilotFlight(targetId, true);
          }
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        pressedKeys.delete(e.code);
      };

      const onWindowBlur = () => {
        pressedKeys.clear();
        virtualInput.forward = false;
        virtualInput.backward = false;
        virtualInput.left = false;
        virtualInput.right = false;
        virtualInput.glide = false;
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onWindowBlur);

      // Raycasting for clicking islands & floating quest medallions
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerDownPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        const moved = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y
        );
        if (moved > 8) return;
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const modId = hits[0].object.userData.moduleId as string | undefined;
          if (modId) {
            startAutopilotFlight(modId, true);
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        container.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      // ==================== LIVE 8-THEME SYNCHRONIZATION ====================
      const applyThemeToScene = () => {
        palette = readThemePalette();
        const nextSky = createSkyBackdropTexture(
          palette.primaryHex,
          palette.accentHex,
          palette.isDark,
          palette.isHalloween
        );
        scene.background = nextSky;
        skyTex.dispose();
        skyTex = nextSky;

        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(
            palette.isHalloween
              ? 0x1e1036
              : palette.isDark
              ? 0x0b1d36
              : 0xbfe4fa
          );
          scene.fog.density = palette.isDark ? 0.0044 : 0.0032;
        }

        oceanMat.color.setHex(
          palette.isHalloween
            ? 0x2a1f4a
            : palette.isDark
            ? 0x103c5e
            : 0x2c89c9
        );
        oceanMat.emissive.setHex(
          palette.isHalloween
            ? 0x1a0e32
            : palette.isDark
            ? 0x061b30
            : 0x0b4c78
        );
        oceanMat.emissiveIntensity = palette.isDark ? 0.42 : 0.18;

        skyscraperMat.emissive.setHex(palette.isHalloween ? 0xf59e0b : 0x38bdf8);
        skyscraperMat.emissiveIntensity = palette.isDark ? 0.58 : 0.12;

        hemiLight.color.setHex(palette.isDark ? 0x8cc8ff : 0xf4fbff);
        hemiLight.groundColor.setHex(palette.isDark ? 0x142642 : 0x4b7b9e);
        hemiLight.intensity = palette.isDark ? 1.05 : 1.32;
        sunLight.color.setHex(
          palette.isHalloween ? 0xffb36b : palette.isDark ? 0xa5d8ff : 0xfff8e6
        );
        sunLight.intensity = palette.isDark ? 1.25 : 1.4;
        rimLight.color.set(palette.accentHex);

        cloudPuffMat.color.setHex(
          palette.isHalloween ? 0x6b4b8a : palette.isDark ? 0x334e70 : 0xffffff
        );
        cloudPuffMat.opacity = palette.isDark ? 0.62 : 0.9;

        applyOwlAppearanceToRig(true);
        owlRig.setThemeLighting(
          palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
        );
      };

      const themeObserver = new MutationObserver(() => {
        applyThemeToScene();
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      // ==================== SYNC ISLAND BEACON & MEDALLION STATES ====================
      const syncIslandStates = () => {
        const {
          modules: mods,
          activeModuleId: curId,
          quarterUnlocks: qUnlocks,
        } = liveRef.current;
        const modMap: Record<string, LearningModule> = {};
        mods.forEach((m) => {
          modMap[m.id] = m;
        });

        for (let i = 0; i < islandHandles.length; i++) {
          const ih = islandHandles[i];
          const node = SKY_ISLANDS[i];
          const mod = modMap[ih.moduleId];
          const unlocked = qUnlocks[ih.quarter]?.unlocked ?? true;
          const isCompleted = mod?.status === 'completed';
          const isActive = ih.moduleId === curId;

          const visualState: 'completed' | 'active' | 'ready' | 'locked' = !unlocked
            ? 'locked'
            : isCompleted
            ? 'completed'
            : isActive
            ? 'active'
            : 'ready';

          const stateKey = `${visualState}:${isActive ? 'act' : 'idle'}:${palette.themeId}`;
          if (ih.lastStateKey === stateKey) continue;
          ih.lastStateKey = stateKey;

          ih.cloudVeilGroup.visible = !unlocked;
          ih.beamMesh.visible = unlocked;
          ih.padInnerRing.visible = unlocked;
          ih.padOuterRing.visible = unlocked;

          if (!unlocked) {
            ih.grassMat.color.setHex(palette.isDark ? 0x334155 : 0x7c9099);
          } else if (isCompleted) {
            ih.grassMat.color.setHex(0x4ade80);
            ih.padRingMat.color.setHex(isActive ? 0xfbbf24 : 0x10b981);
            ih.beamMat.color.setHex(0x10b981);
            ih.beamMat.opacity = 0.28;
          } else if (isActive) {
            ih.grassMat.color.setHex(0x57b96b);
            ih.padRingMat.color.setHex(0xfbbf24);
            ih.beamMat.color.setHex(0xfbbf24);
            ih.beamMat.opacity = 0.34;
          } else {
            ih.grassMat.color.setHex(0x4ead68);
            ih.padRingMat.color.set(palette.accentHex);
            ih.beamMat.color.set(palette.accentHex);
            ih.beamMat.opacity = 0.22;
          }

          const nextTex = createQuestMedallionTexture(
            node.monthNumber,
            node.islandName,
            visualState,
            palette.primaryHex
          );
          ih.labelMat.map?.dispose();
          ih.labelMat.map = nextTex;
          ih.labelMat.needsUpdate = true;
        }

        // Sync route arcs
        for (let i = 0; i < routeHandles.length; i++) {
          const rh = routeHandles[i];
          const fromMod = modMap[rh.fromModuleId];
          const toUnlocked = qUnlocks[rh.toQuarter]?.unlocked ?? true;
          if (!toUnlocked) {
            rh.mat.color.setHex(0x64748b);
            rh.mat.opacity = 0.14;
            rh.moteMesh.visible = false;
          } else if (fromMod?.status === 'completed') {
            rh.mat.color.setHex(0x34d399);
            rh.mat.opacity = 0.56;
            rh.moteMesh.visible = true;
          } else {
            rh.mat.color.setHex(0xfbbf24);
            rh.mat.opacity = 0.44;
            rh.moteMesh.visible = true;
          }
        }
      };

      // ==================== ANIMATION LOOP ====================
      let rafId = 0;
      let prevTime = performance.now();
      let elapsedTotal = 0;
      const tmpTangent = new THREE.Vector3();
      const tmpDelta = new THREE.Vector3();
      const tmpTargetCam = new THREE.Vector3();
      const prevOwlPos = owlPos.clone();
      const leftTipWorld = new THREE.Vector3();
      const rightTipWorld = new THREE.Vector3();
      let trailTick = 0;

      const shiftRibbon = (
        tr: { positions: Float32Array; geo: THREE.BufferGeometry },
        headX: number,
        headY: number,
        headZ: number
      ) => {
        for (let i = RIBBON_SEGS - 1; i > 0; i--) {
          tr.positions[i * 3] = tr.positions[(i - 1) * 3];
          tr.positions[i * 3 + 1] = tr.positions[(i - 1) * 3 + 1];
          tr.positions[i * 3 + 2] = tr.positions[(i - 1) * 3 + 2];
        }
        tr.positions[0] = headX;
        tr.positions[1] = headY;
        tr.positions[2] = headZ;
        (tr.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        elapsedTotal += dt;

        // 1. Live state sync
        syncIslandStates();

        const targetPhase = getOwlGrowthPhase(liveRef.current.level).num - 1;
        if (targetPhase !== currentPhase) {
          currentPhase = targetPhase;
          disposeCosmetic?.();
          owlAnchor.remove(owlRig.root);
          owlRig.dispose();
          owlRig = createFlyingOwlRig(maxAniso, currentPhase);
          owlRig.setThemeLighting(
            palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
          );
          owlAnchor.add(owlRig.root);
          disposeCosmetic = attachCosmeticToOwl(owlRig, currentCosmetic);
          applyOwlAppearanceToRig(true);
        }

        applyOwlAppearanceToRig(false);

        if (liveRef.current.equippedCosmetic !== currentCosmetic) {
          currentCosmetic = liveRef.current.equippedCosmetic;
          disposeCosmetic?.();
          disposeCosmetic = attachCosmeticToOwl(owlRig, currentCosmetic);
        }

        const cosmeticObj = owlAnchor.getObjectByName('cb-owl-cosmetic');
        if (cosmeticObj) {
          if (cosmeticObj.userData.spinRole === 'halo') {
            cosmeticObj.rotation.y += dt * 1.4;
          } else if (cosmeticObj.userData.spinRole === 'aura') {
            cosmeticObj.rotation.y += dt * 0.9;
          }
        }

        // 2. Flight Physics: Autopilot, Natural Nose-First Banking Flight, & Lively Mid-Air Hover Idle
        prevOwlPos.copy(owlPos);
        let isAirborne = false;
        let isGliding = false;
        let isHovering = false;
        let targetBank = 0;
        let targetPitch = 0;
        let flapIntensity = 0.7;

        const manualBlocked =
          liveRef.current.isQuestDrawerOpen || isEditableElementActive();
        if (manualBlocked && pressedKeys.size > 0) {
          pressedKeys.clear();
        }

        const wantForward =
          !manualBlocked &&
          (pressedKeys.has('KeyW') ||
            pressedKeys.has('ArrowUp') ||
            virtualInput.forward);
        const wantBackward =
          !manualBlocked &&
          (pressedKeys.has('KeyS') ||
            pressedKeys.has('ArrowDown') ||
            virtualInput.backward);
        const wantLeft =
          !manualBlocked &&
          (pressedKeys.has('KeyA') ||
            pressedKeys.has('ArrowLeft') ||
            virtualInput.left);
        const wantRight =
          !manualBlocked &&
          (pressedKeys.has('KeyD') ||
            pressedKeys.has('ArrowRight') ||
            virtualInput.right);
        const wantGlide =
          !manualBlocked && (pressedKeys.has('Space') || virtualInput.glide);

        const moveForwardAxis = (wantForward ? 1 : 0) - (wantBackward ? 1 : 0);
        const moveRightAxis = (wantRight ? 1 : 0) - (wantLeft ? 1 : 0);
        const hasDirectionalInput = moveForwardAxis !== 0 || moveRightAxis !== 0;

        if (autopilot) {
          isAirborne = true;
          autopilot.elapsed += dt;
          const rawT = Math.min(1, autopilot.elapsed / autopilot.duration);
          const t =
            rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

          autopilot.curve.getPointAt(t, owlPos);
          autopilot.curve.getTangentAt(Math.min(0.99, t), tmpTangent);

          const desiredHeading = Math.atan2(tmpTangent.x, tmpTangent.z);
          let angleDiff = desiredHeading - owlHeading;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          owlHeading += angleDiff * Math.min(1, dt * 8);

          targetBank = Math.max(-0.52, Math.min(0.52, -angleDiff * 1.45));
          targetPitch = Math.max(-0.4, Math.min(0.42, tmpTangent.y * 0.9));

          isGliding = rawT >= 0.34 && rawT <= 0.78;
          flapIntensity = isGliding ? 0.15 : 1.0;

          if (rawT >= 1) {
            const arrivedId = autopilot.targetModuleId;
            const shouldOpen = autopilot.openOnArrival;
            autopilot = null;
            soundEngine.islandLand(liveRef.current.soundEnabled);
            liveRef.current.onArriveAtIsland(arrivedId, shouldOpen);
          }
        } else if (hasDirectionalInput || wantGlide) {
          isAirborne = true;
          isGliding = wantGlide;

          // Camera-relative directional flight: bird ALWAYS turns & banks gracefully nose-first (never flies backwards!)
          if (hasDirectionalInput) {
            const camFwdX = controls.target.x - camera.position.x;
            const camFwdZ = controls.target.z - camera.position.z;
            const camLen = Math.hypot(camFwdX, camFwdZ) || 1;
            const fx = camFwdX / camLen;
            const fz = camFwdZ / camLen;
            // Right vector = cross(camFwd, up(0,1,0)) = (-fz, fx)
            const rx = -fz;
            const rz = fx;

            const dirX = fx * moveForwardAxis + rx * moveRightAxis;
            const dirZ = fz * moveForwardAxis + rz * moveRightAxis;
            const desiredHeading = Math.atan2(dirX, dirZ);

            let angleDiff = desiredHeading - owlHeading;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

            const maxTurnRate = wantGlide ? 4.2 : 5.6;
            const step = Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), maxTurnRate * dt);
            owlHeading += step;
            targetBank = Math.max(-0.56, Math.min(0.56, -angleDiff * 1.15));
          }

          // Positive forward airspeed only — slows slightly during tight U-turns for realistic arc radius
          const targetSpeed = wantGlide ? 31.0 : 20.5;
          freeFlightSpeed += (targetSpeed - freeFlightSpeed) * Math.min(1, dt * 5.2);

          const nextX = owlPos.x + Math.sin(owlHeading) * freeFlightSpeed * dt;
          const nextZ = owlPos.z + Math.cos(owlHeading) * freeFlightSpeed * dt;

          const rad = Math.hypot(nextX, nextZ);
          if (rad <= SKY_WORLD_BOUNDS.maxRadius) {
            owlPos.x = nextX;
            owlPos.z = nextZ;
          } else {
            const scale = SKY_WORLD_BOUNDS.maxRadius / rad;
            owlPos.x = nextX * scale;
            owlPos.z = nextZ * scale;
          }

          // Smooth coastal cruising altitude (higher when gliding over sea!)
          let hitLockedIsland: { id: string; reason: string } | null = null;
          for (let i = 0; i < SKY_ISLANDS.length; i++) {
            const isl = SKY_ISLANDS[i];
            const d = Math.hypot(owlPos.x - isl.position[0], owlPos.z - isl.position[2]);
            const gate = liveRef.current.quarterUnlocks[isl.quarter];
            if (gate && !gate.unlocked && d < isl.islandRadius + 2.8) {
              const pushX = (owlPos.x - isl.position[0]) / Math.max(0.01, d);
              const pushZ = (owlPos.z - isl.position[2]) / Math.max(0.01, d);
              owlPos.x = isl.position[0] + pushX * (isl.islandRadius + 3.0);
              owlPos.z = isl.position[2] + pushZ * (isl.islandRadius + 3.0);
              hitLockedIsland = { id: isl.moduleId, reason: gate.reason };
            }
          }
          if (hitLockedIsland && now - lastLockedNoticeTime > 2200) {
            lastLockedNoticeTime = now;
            liveRef.current.onSelectLockedIsland(
              hitLockedIsland.id,
              hitLockedIsland.reason
            );
          }

          const desiredY = wantGlide ? 11.2 : 8.6;
          const dy = desiredY - owlPos.y;
          owlPos.y += dy * Math.min(1, dt * 2.8);
          targetPitch = Math.max(-0.28, Math.min(0.32, dy * 0.1));
          flapIntensity = wantGlide ? 0.12 : 0.92;
        } else {
          // Check if the bird is actually perched on an island deck or hovering mid-air!
          freeFlightSpeed *= Math.max(0, 1 - dt * 4.5);
          if (freeFlightSpeed > 0.25) {
            owlPos.x += Math.sin(owlHeading) * freeFlightSpeed * dt;
            owlPos.z += Math.cos(owlHeading) * freeFlightSpeed * dt;
          }

          let isPerchedOnIsland = false;
          for (let i = 0; i < SKY_ISLANDS.length; i++) {
            const isl = SKY_ISLANDS[i];
            const d = Math.hypot(owlPos.x - isl.position[0], owlPos.z - isl.position[2]);
            if (d < isl.islandRadius * 0.94 && owlPos.y <= isl.position[1] + 1.1) {
              isPerchedOnIsland = true;
              break;
            }
          }

          if (!isPerchedOnIsland) {
            // Lively mid-air hovering & thermal-bobbing idle animation!
            isAirborne = true;
            isHovering = true;
            flapIntensity = 0.72;
            targetBank = Math.sin(elapsedTotal * 1.35) * 0.085;
            targetPitch = -0.14 + Math.sin(elapsedTotal * 2.4) * 0.04;
          }
        }

        // Smooth Aero-Owl pose
        const targetBlend = isAirborne ? 1 : 0;
        flightBlend += (targetBlend - flightBlend) * Math.min(1, dt * 6.5);
        bankAngle += (targetBank - bankAngle) * Math.min(1, dt * 7);
        pitchAngle += (targetPitch - pitchAngle) * Math.min(1, dt * 6);
        flapPhase += dt * (isAirborne ? (isGliding ? 3.2 : isHovering ? 7.6 : 9.4) : 2.0);

        const hoverBobY = isHovering ? Math.sin(elapsedTotal * 3.1) * 0.24 : 0;
        owlAnchor.position.set(owlPos.x, owlPos.y + hoverBobY, owlPos.z);
        owlAnchor.rotation.y = owlHeading;
        owlRig.updateFlightPose({
          t: elapsedTotal,
          flightBlend,
          flapIntensity,
          flapPhase,
          bankAngle,
          pitchAngle,
          isGliding,
          isHovering,
        });

        // 3. Update Luminous Dual Wingtip Slipstream Ribbons (Cyan + Gold)
        trailTick += dt;
        if (trailTick >= 0.018) {
          trailTick = 0;
          owlAnchor.updateMatrixWorld(true);
          owlRig.getWingTipWorldPositions(leftTipWorld, rightTipWorld);
          shiftRibbon(leftCyanTrail, leftTipWorld.x, leftTipWorld.y, leftTipWorld.z);
          shiftRibbon(
            rightCyanTrail,
            rightTipWorld.x,
            rightTipWorld.y,
            rightTipWorld.z
          );
          shiftRibbon(
            leftGoldTrail,
            leftTipWorld.x * 0.88 + owlPos.x * 0.12,
            leftTipWorld.y - 0.14,
            leftTipWorld.z * 0.88 + owlPos.z * 0.12
          );
          shiftRibbon(
            rightGoldTrail,
            rightTipWorld.x * 0.88 + owlPos.x * 0.12,
            rightTipWorld.y - 0.14,
            rightTipWorld.z * 0.88 + owlPos.z * 0.12
          );
        }
        const ribbonAlpha = flightBlend * (isGliding ? 0.92 : 0.62);
        leftCyanTrail.mat.opacity = ribbonAlpha;
        rightCyanTrail.mat.opacity = ribbonAlpha;
        leftGoldTrail.mat.opacity = ribbonAlpha * 0.85;
        rightGoldTrail.mat.opacity = ribbonAlpha * 0.85;

        // 4. Proximity check for nearest unlocked coastal island
        let nearestId: string | null = null;
        let nearestDist = Infinity;
        for (let i = 0; i < SKY_ISLANDS.length; i++) {
          const isl = SKY_ISLANDS[i];
          const gate = liveRef.current.quarterUnlocks[isl.quarter];
          if (gate && !gate.unlocked) continue;
          const d = Math.hypot(owlPos.x - isl.position[0], owlPos.z - isl.position[2]);
          if (d < isl.islandRadius + 5.5 && d < nearestDist) {
            nearestDist = d;
            nearestId = isl.moduleId;
          }
        }
        if (nearestId !== lastNearestUnlockedId) {
          lastNearestUnlockedId = nearestId;
          liveRef.current.onProximityChange(nearestId);
        }

        // 5. Smooth chase camera preserving user's orbit angle
        tmpDelta.copy(owlPos).sub(prevOwlPos);
        if (tmpDelta.lengthSq() > 0.000001) {
          camera.position.add(tmpDelta);
          controls.target.add(tmpDelta);
        } else {
          tmpTargetCam.copy(owlPos);
          tmpTargetCam.y += 1.2;
          controls.target.lerp(tmpTargetCam, Math.min(1, dt * 2.5));
        }
        controls.update();

        // 6. Animate ocean shimmer, spinning wind turbines, waterfall, lighthouses & beacons
        oceanTex.offset.x = (elapsedTotal * 0.012) % 1;
        oceanTex.offset.y = (elapsedTotal * 0.008) % 1;

        for (let i = 0; i < spinningTurbines.length; i++) {
          spinningTurbines[i].rotation.z -= dt * (2.2 + (i % 2) * 0.45);
        }
        for (let i = 0; i < animatedWaterfalls.length; i++) {
          animatedWaterfalls[i].scale.x = 2.05 + Math.sin(elapsedTotal * 7.5 + i) * 0.14;
        }
        for (let i = 0; i < lighthouseBeams.length; i++) {
          lighthouseBeams[i].rotation.y += dt * 1.15;
        }
        for (let i = 0; i < foamRings.length; i++) {
          const s = 1 + Math.sin(elapsedTotal * 1.8 + i * 0.7) * 0.025;
          foamRings[i].scale.set(s, 1, s);
        }

        for (let i = 0; i < islandHandles.length; i++) {
          const ih = islandHandles[i];
          if (ih.padOuterRing.visible) {
            const pulse = 1 + Math.sin(elapsedTotal * 2.8 + i) * 0.08;
            ih.padOuterRing.scale.setScalar(3.35 * pulse);
          }
          if (ih.cloudVeilGroup.visible) {
            ih.cloudVeilGroup.rotation.y += dt * 0.2;
          }
        }

        for (let i = 0; i < routeHandles.length; i++) {
          const rh = routeHandles[i];
          const u = (elapsedTotal * 0.18 + rh.motePhase) % 1;
          rh.curve.getPointAt(u, rh.moteMesh.position);
        }

        for (let i = 0; i < driftingClouds.length; i++) {
          const dc = driftingClouds[i];
          dc.mesh.position.y =
            dc.baseY + Math.sin(elapsedTotal * 0.45 + dc.phase) * 0.65;
          dc.mesh.rotation.y += dt * dc.speed * 0.3;
        }

        // 7. 60fps Satellite Minimap & Compass DOM update (zero React re-renders)
        liveRef.current.onOwlPositionFrame(
          owlPos.x,
          owlPos.z,
          owlHeading,
          flightBlend > 0.2
        );

        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        themeObserver.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onWindowBlur);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        controls.dispose();
        disposeCosmetic?.();
        owlRig.dispose();
        skyTex.dispose();
        islandHandles.forEach((ih) => {
          ih.labelMat.map?.dispose();
          ih.labelMat.dispose();
        });
        disposableTexs.forEach((t) => t.dispose());
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
        container.style.cursor = 'default';
      };
    },
    [controllerRef]
  );

  return (
    <ThreeCanvasBase
      className="h-[500px] w-full sm:h-[580px] lg:h-[640px]"
      onMountScene={handleMountScene}
      fallback={fallback}
    />
  );
};

export default SkillAcademyWorld3D;
