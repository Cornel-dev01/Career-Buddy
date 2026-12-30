import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sparkles } from 'lucide-react';
import { readThemePalette } from '../../theme/readThemePalette';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import {
  shouldEnableThreePMREM,
  shouldEnableThreeShadows,
} from './mobilePerf';
import { OWL_GROWTH_PHASES, getOwlGrowthPhase } from './owlGrowthPhases';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';
import {
  AnimatedOwlHandle,
  OWL_3D_PLACEMENTS,
  attachCosmeticToOwl,
  buildNormalMapFromImage,
  createOwlRigLibrary,
  updateOwlAnimations,
} from './owlCharacterBuilders';
import type { CompanionCosmeticId } from '../../types/ecr';

export { OWL_GROWTH_PHASES, getOwlGrowthPhase } from './owlGrowthPhases';
export type { OwlGrowthPhase } from './owlGrowthPhases';

interface OwlEvolution3DProps {
  level: number;
  cosmeticId?: CompanionCosmeticId;
  mode?: 'card' | 'timeline';
  reducedMotion?: boolean;
  showBadge?: boolean;
  followCursor?: boolean;
  isolateCurrentStage?: boolean;
  zoomFactor?: number;
  className?: string;
}

const PHASE_IMAGES = [
  '/assets/owl-forest/phase-1-egg.png',
  '/assets/owl-forest/phase-2-hatchling.png',
  '/assets/owl-forest/phase-3-nestling.png',
  '/assets/owl-forest/phase-4-fledgling.png',
  '/assets/owl-forest/phase-5-juvenile.png',
  '/assets/owl-forest/phase-6-adult.png',
];

/* ------------------------------------------------------------------ */
/* Deterministic helpers & organic woodland geometry builders          */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
};

/** Smooth organic sculpted rock/moss cushion geometry (smooth-shaded PBR, never flat low-poly). */
function sculptedOrganicMesh(
  radius: number,
  detail: number,
  sx: number,
  sy: number,
  sz: number,
  jitter = 0.14,
  seed = 1
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 + seed * 0.7) * Math.sin(v.z * 3.4 - seed);
    const n2 = Math.sin(v.x * 6.5 - v.z * 5.2 + seed * 1.9) * 0.35;
    const s = 1 + (n1 + n2) * jitter;
    pos.setXYZ(i, v.x * s * sx, v.y * s * sy, v.z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Procedural mossy weathered slate stone texture for foreground rock ledges. */
function createMossySlateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#6c726d');
  grad.addColorStop(0.5, '#59605b');
  grad.addColorStop(1, '#4b524d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine mineral grain & stratified slate fractures
  for (let i = 0; i < 650; i++) {
    const x = hash(i * 11.3 + 1) * 512;
    const y = hash(i * 23.7 + 2) * 512;
    const w = 8 + hash(i * 5.9) * 44;
    const h = 3 + hash(i * 7.1) * 14;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(42, 46, 44, 0.24)'
        : i % 3 === 1
        ? 'rgba(148, 154, 146, 0.18)'
        : 'rgba(84, 92, 82, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, (hash(i * 3.3) - 0.5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Velvet olive moss & pale sage lichen flecks hugging rock seams
  for (let i = 0; i < 85; i++) {
    const x = hash(i * 17.1 + 9) * 512;
    const y = hash(i * 31.3 + 4) * 512;
    const r = 10 + hash(i * 4.7) * 32;
    const mg = ctx.createRadialGradient(x, y, 2, x, y, r);
    const isLichen = i % 4 === 0;
    mg.addColorStop(0, isLichen ? 'rgba(154, 170, 134, 0.55)' : 'rgba(78, 108, 48, 0.68)');
    mg.addColorStop(0.65, isLichen ? 'rgba(128, 144, 114, 0.25)' : 'rgba(62, 88, 38, 0.35)');
    mg.addColorStop(1, 'rgba(62, 88, 38, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft volumetric diagonal woodland sunbeam shaft texture. */
function createSunbeamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const horiz = ctx.createLinearGradient(0, 0, 128, 0);
  horiz.addColorStop(0, 'rgba(255, 248, 224, 0)');
  horiz.addColorStop(0.32, 'rgba(255, 248, 224, 0.45)');
  horiz.addColorStop(0.5, 'rgba(255, 251, 234, 0.72)');
  horiz.addColorStop(0.68, 'rgba(255, 248, 224, 0.45)');
  horiz.addColorStop(1, 'rgba(255, 248, 224, 0)');
  ctx.fillStyle = horiz;
  ctx.fillRect(0, 0, 128, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const vert = ctx.createLinearGradient(0, 0, 0, 256);
  vert.addColorStop(0, 'rgba(255,255,255,0)');
  vert.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  vert.addColorStop(0.62, 'rgba(255,255,255,0.45)');
  vert.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial glow sprite texture for woodland pollen motes / fireflies. */
function createMoteSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 245, 1)');
  g.addColorStop(0.35, 'rgba(255, 248, 214, 0.65)');
  g.addColorStop(1, 'rgba(255, 244, 196, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Elegant translucent parchment plaque matching the reference diorama phase tags. */
function createPhaseLabel(num: number, name: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 380;
  canvas.height = 132;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 10, 0, 122);
  bg.addColorStop(0, 'rgba(241, 237, 224, 0.92)');
  bg.addColorStop(1, 'rgba(222, 217, 200, 0.90)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(12, 12, 356, 108, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(72, 68, 56, 0.55)';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(17, 17, 346, 98, 12);
  ctx.stroke();

  ctx.fillStyle = '#1c2420';
  ctx.textAlign = 'center';
  ctx.font = '700 24px Georgia, "Times New Roman", serif';
  ctx.fillText(`PHASE ${num}:`, 190, 58);
  ctx.font = '700 27px Georgia, "Times New Roman", serif';
  ctx.fillText(name.toUpperCase(), 190, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, fog: false, transparent: true })
  );
  sprite.scale.set(1.78, 0.62, 1);
  return sprite;
}

/** Curved drooping evergreen conifer bough card geometry (stem anchored at y=0, fans outward & droops). */
function buildDroopingBoughGeo(width: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 5, 7);
  // Move top-center stem to origin (0, 0, 0), hanging down along -Y then rotate outward along +Z
  geo.translate(0, -length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // 0 at stem base -> -length at tip
    const t = Math.min(1, Math.max(0, -y / length));
    // Natural conifer bough arch: extends outward along +Z, droops down in Y, slight upward tip curl
    const outZ = t * length * 0.94;
    const droopY = -Math.pow(t, 1.45) * length * 0.42 + Math.pow(t, 3.2) * length * 0.08;
    // Slight cupped V-arch across lateral needle sprays
    const cupY = -Math.abs(x) * 0.14 * (0.4 + t * 0.6);
    pos.setXYZ(i, x * (0.92 + t * 0.12), droopY + cupY, outZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Graceful arching woodland sword-fern frond geometry (stem base anchored at origin). */
function buildArchingFernGeo(width: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 4, 8);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, y / length));
    // Elegant fountain-like outward arch
    const archY = Math.sin(t * Math.PI * 0.62) * length * 0.82;
    const archZ = Math.pow(t, 1.35) * length * 0.72;
    const cupZ = -Math.abs(x) * 0.16;
    pos.setXYZ(i, x, archY, archZ + cupZ);
  }
  geo.computeVertexNormals();
  return geo;
}

export const OwlEvolution3D: React.FC<OwlEvolution3DProps> = ({
  level,
  cosmeticId = 'default',
  mode = 'timeline',
  reducedMotion = false,
  showBadge = true,
  followCursor = false,
  isolateCurrentStage = false,
  zoomFactor = 1,
  className = '',
}) => {
  const currentPhase = useMemo(() => getOwlGrowthPhase(level), [level]);
  const isolatedIndex = isolateCurrentStage ? currentPhase.index : -1;
  const [selectedPhase, setSelectedPhase] = useState<number>(() =>
    mode === 'card' ? currentPhase.index : -1
  );
  const selectedPhaseRef = useRef<number>(mode === 'card' ? currentPhase.index : -1);

  const selectPhase = useCallback((idx: number) => {
    selectedPhaseRef.current = idx;
    setSelectedPhase(idx);
  }, []);

  React.useEffect(() => {
    if (mode === 'card') {
      selectedPhaseRef.current = currentPhase.index;
      setSelectedPhase(currentPhase.index);
    }
  }, [mode, currentPhase.index]);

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
      container: HTMLElement;
      isVisibleRef: React.MutableRefObject<boolean>;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      const getThemeMode = () => {
        const t = document.documentElement.dataset.theme;
        if (t === 'halloween') return 'halloween' as const;
        return checkDark() ? ('dark' as const) : ('light' as const);
      };
      const getSceneBg = (tm: 'light' | 'dark' | 'halloween') => {
        const pal = readThemePalette();
        if (tm === 'halloween') return new THREE.Color(0x1d1629);
        if (tm === 'dark') return pal.bgColor.clone().lerp(new THREE.Color(0x16221c), 0.55);
        return new THREE.Color(0xbac9b4).lerp(pal.bgColor, 0.22);
      };

      let themeMode = getThemeMode();
      let isDark = themeMode !== 'light';
      let disposed = false;

      const initialBg = getSceneBg(themeMode);
      scene.background = initialBg.clone();
      const fog = new THREE.FogExp2(initialBg.getHex(), isDark ? 0.025 : 0.021);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.02 : 1.08;
      renderer.shadowMap.enabled = shouldEnableThreeShadows();
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      // Soft natural woodland IBL via RoomEnvironment + PMREMGenerator (desktop only; avoids mobile startup stall)
      let envRT: THREE.WebGLRenderTarget | null = null;
      if (shouldEnableThreePMREM()) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envRT = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = isDark ? 0.28 : 0.42;
        roomEnv.dispose();
        pmrem.dispose();
      }

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const loader = new THREE.TextureLoader();
      const disposableTextures: THREE.Texture[] = [];
      const trackTex = <T extends THREE.Texture>(tex: T): T => {
        disposableTextures.push(tex);
        return tex;
      };

      // Camera & true-3D woodland orbit (eye-level overview across all 6 faces, full 360° when inspecting an owl!)
      const defaultCamPos = new THREE.Vector3(0.35, 2.78, 14.0);
      const defaultTarget = new THREE.Vector3(0.35, 1.98, 0.3);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.065;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.minAzimuthAngle = -1.15;
      controls.maxAzimuthAngle = 1.15;
      controls.minPolarAngle = Math.PI * 0.2;
      controls.maxPolarAngle = Math.PI * 0.5;

      // Warm dappled Pacific Northwest daylight lighting rig
      const hemiLight = new THREE.HemisphereLight(
        themeMode === 'halloween' ? 0xc4b5fd : isDark ? 0xa9c4d4 : 0xf4f8eb,
        isDark ? 0x1e2c20 : 0x455839,
        isDark ? 0.95 : 1.38
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        themeMode === 'halloween' ? 0xfdba74 : isDark ? 0xcbd5f5 : 0xfff2d2,
        isDark ? 1.45 : 2.15
      );
      sunLight.position.set(6.5, 13.5, 10.5);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 42;
      const d = 14.5;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const fillLight = new THREE.DirectionalLight(0xdbeafe, isDark ? 0.58 : 0.48);
      fillLight.position.set(-9, 5.5, 8);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xfff4c4, isDark ? 0.55 : 0.72);
      rimLight.position.set(-2, 8, -10);
      scene.add(rimLight);

      // ---------- PBR Woodland Textures (photorealistic bark, floor, pine boughs, ferns, backdrop) ----------
      const barkMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.02,
      });
      const barkTex = trackTex(
        loader.load('/assets/owl-forest/bark-moss.jpg', (t) => {
          if (disposed) return;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(2.2, 3.2);
          t.anisotropy = maxAniso;
          const nMap = trackTex(buildNormalMapFromImage(t.image, 256, 3.2, 2.2, 3.2));
          barkMat.normalMap = nMap;
          barkMat.normalScale = new THREE.Vector2(1.15, 1.15);
          barkMat.needsUpdate = true;
        })
      );
      barkTex.colorSpace = THREE.SRGBColorSpace;
      barkMat.map = barkTex;

      const branchBarkMat = new THREE.MeshStandardMaterial({
        color: 0xeae5db,
        roughness: 0.9,
        metalness: 0.02,
      });
      const branchBarkTex = trackTex(
        loader.load('/assets/owl-forest/bark-moss.jpg', (t) => {
          if (disposed) return;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(6.5, 1.3);
          t.anisotropy = maxAniso;
          const nMap = trackTex(buildNormalMapFromImage(t.image, 256, 3.0, 6.5, 1.3));
          branchBarkMat.normalMap = nMap;
          branchBarkMat.normalScale = new THREE.Vector2(1.05, 1.05);
          branchBarkMat.needsUpdate = true;
        })
      );
      branchBarkTex.colorSpace = THREE.SRGBColorSpace;
      branchBarkMat.map = branchBarkTex;

      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.96,
        metalness: 0.0,
      });
      const floorTex = trackTex(
        loader.load('/assets/owl-forest/forest-floor.jpg', (t) => {
          if (disposed) return;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(6, 2.8);
          t.anisotropy = maxAniso;
          const nMap = trackTex(buildNormalMapFromImage(t.image, 256, 2.4, 6, 2.8));
          floorMat.normalMap = nMap;
          floorMat.normalScale = new THREE.Vector2(0.85, 0.85);
          floorMat.needsUpdate = true;
        })
      );
      floorTex.colorSpace = THREE.SRGBColorSpace;
      floorMat.map = floorTex;

      const slateTex = trackTex(createMossySlateTexture());
      slateTex.repeat.set(1.4, 1.4);
      const slateNormal = trackTex(buildNormalMapFromImage(slateTex.image, 256, 2.2, 1.4, 1.4));
      const slateMat = new THREE.MeshStandardMaterial({
        color: 0xe6eae4,
        map: slateTex,
        normalMap: slateNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.88,
      });
      const slateDarkMat = new THREE.MeshStandardMaterial({
        color: 0xc2c8c0,
        map: slateTex,
        normalMap: slateNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.91,
      });

      const mossCushionMat = new THREE.MeshStandardMaterial({
        color: 0xb6cf98,
        map: floorTex,
        roughness: 0.95,
      });
      const lichenPatchMat = new THREE.MeshStandardMaterial({
        color: 0x9fb08b,
        roughness: 0.94,
      });
      const hollowCavityMat = new THREE.MeshStandardMaterial({
        color: 0x16100b,
        roughness: 0.98,
      });

      const pineBoughTex = trackTex(loader.load('/assets/owl-forest/pine-bough.png'));
      pineBoughTex.colorSpace = THREE.SRGBColorSpace;
      pineBoughTex.anisotropy = maxAniso;

      const fernFrondTex = trackTex(loader.load('/assets/owl-forest/fern-frond.png'));
      fernFrondTex.colorSpace = THREE.SRGBColorSpace;
      fernFrondTex.anisotropy = maxAniso;

      const backdropTex = trackTex(loader.load('/assets/owl-forest/forest-backdrop.jpg'));
      backdropTex.colorSpace = THREE.SRGBColorSpace;
      backdropTex.wrapS = THREE.RepeatWrapping;
      backdropTex.wrapT = THREE.ClampToEdgeWrapping;
      backdropTex.repeat.set(3, 1);

      const sunbeamTex = trackTex(createSunbeamTexture());
      const moteTex = trackTex(createMoteSpriteTexture());

      const pineTierMats = [
        new THREE.MeshStandardMaterial({
          map: pineBoughTex,
          color: 0x9cb38a,
          alphaTest: 0.34,
          roughness: 0.86,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({
          map: pineBoughTex,
          color: 0xc2d5ad,
          alphaTest: 0.34,
          roughness: 0.84,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({
          map: pineBoughTex,
          color: 0xdce8c8,
          alphaTest: 0.34,
          roughness: 0.82,
          side: THREE.DoubleSide,
        }),
      ];

      const fernMatA = new THREE.MeshStandardMaterial({
        map: fernFrondTex,
        color: 0xdce8cd,
        alphaTest: 0.36,
        roughness: 0.78,
        side: THREE.DoubleSide,
      });
      const fernMatB = new THREE.MeshStandardMaterial({
        map: fernFrondTex,
        color: 0xb7cc9e,
        alphaTest: 0.36,
        roughness: 0.82,
        side: THREE.DoubleSide,
      });

      const grassMatA = new THREE.MeshStandardMaterial({
        color: 0x526e37,
        roughness: 0.85,
        side: THREE.DoubleSide,
      });
      const grassMatB = new THREE.MeshStandardMaterial({
        color: 0x6c8a47,
        roughness: 0.82,
        side: THREE.DoubleSide,
      });

      const world = new THREE.Group();
      scene.add(world);

      // ---------- Curved Misty Old-Growth Pacific Northwest Forest Cyclorama ----------
      const backdropMat = new THREE.MeshBasicMaterial({
        map: backdropTex,
        color:
          themeMode === 'halloween'
            ? 0x7a6a98
            : isDark
            ? 0x526b5c
            : 0xe6eee0,
        side: THREE.BackSide,
        fog: true,
        depthWrite: false,
      });
      const backdropCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(32, 32, 24, 48, 1, true),
        backdropMat
      );
      backdropCyl.position.set(0.5, 6.2, 1.5);
      world.add(backdropCyl);

      // ---------- Lush Woodland Ground & Layered Mossy Slate Rock Slabs ----------
      const groundGeo = new THREE.PlaneGeometry(46, 26, 48, 28);
      groundGeo.rotateX(-Math.PI * 0.5);
      const gp = groundGeo.attributes.position;
      for (let i = 0; i < gp.count; i++) {
        const x = gp.getX(i);
        const z = gp.getZ(i);
        // Gentle woodland rise behind the stage while keeping foreground slabs grounded
        const backSlope = z < -2.2 ? Math.min(2.6, Math.pow(-z - 2.2, 1.15) * 0.14) : 0;
        const undulation =
          Math.sin(x * 0.42) * 0.14 +
          Math.cos(z * 0.75 + x * 0.35) * 0.08 +
          Math.sin(x * 1.1 - z * 0.9) * 0.04;
        gp.setY(i, backSlope + undulation - 0.12);
      }
      groundGeo.computeVertexNormals();
      const ground = new THREE.Mesh(groundGeo, floorMat);
      ground.receiveShadow = true;
      world.add(ground);

      // Foreground stepped mossy slate ledges under Phases 1–4 (matching the reference!)
      [
        { x: -7.5, y: -0.02, z: 1.05, sx: 2.35, sy: 0.28, sz: 1.55, rotY: -0.08 },
        { x: -4.7, y: 0.02, z: 0.88, sx: 2.45, sy: 0.3, sz: 1.78, rotY: 0.06 },
        { x: -1.85, y: 0.06, z: 0.78, sx: 2.65, sy: 0.34, sz: 1.92, rotY: -0.05 },
        { x: 0.75, y: -0.02, z: 1.02, sx: 2.2, sy: 0.24, sz: 1.55, rotY: 0.12 },
        { x: 3.4, y: -0.08, z: 1.25, sx: 1.85, sy: 0.22, sz: 1.25, rotY: -0.14 },
        { x: 6.4, y: -0.06, z: 1.18, sx: 1.9, sy: 0.22, sz: 1.3, rotY: 0.09 },
      ].forEach((slab, idx) => {
        const stone = new THREE.Mesh(
          sculptedOrganicMesh(0.62, 3, slab.sx, slab.sy, slab.sz, 0.12, idx * 9 + 41),
          idx % 2 === 0 ? slateMat : slateDarkMat
        );
        stone.position.set(slab.x, slab.y, slab.z);
        stone.rotation.y = slab.rotY;
        stone.receiveShadow = true;
        stone.castShadow = true;
        world.add(stone);
      });

      // Soft velvety moss pillows draping over stone seams
      [
        [-8.9, 0.05, 1.42, 1.25],
        [-6.15, 0.09, 1.32, 1.35],
        [-3.3, 0.1, 1.25, 1.15],
        [-0.45, 0.07, 1.38, 1.2],
        [2.25, 0.03, 1.35, 1.1],
        [5.1, 0.02, 1.32, 1.25],
        [8.4, 0.02, 1.25, 1.2],
        [-3.2, 0.18, -1.65, 1.7],
        [3.8, 0.16, -1.9, 1.65],
      ].forEach(([mx, my, mz, ms], i) => {
        const moss = new THREE.Mesh(
          sculptedOrganicMesh(0.56 * ms, 2, 1.45, 0.24, 1.05, 0.2, i * 7 + 11),
          mossCushionMat
        );
        moss.position.set(mx, my, mz);
        moss.receiveShadow = true;
        world.add(moss);
      });

      // ---------- Ancient Fluted Hollow Woodland Tree Trunk (Framing Phase 1 Egg) ----------
      const hollowTree = new THREE.Group();
      const trunkGeo = new THREE.CylinderGeometry(1.72, 2.65, 9.2, 28, 16);
      const tp = trunkGeo.attributes.position;
      for (let i = 0; i < tp.count; i++) {
        const x = tp.getX(i);
        const y = tp.getY(i);
        const z = tp.getZ(i);
        const ang = Math.atan2(z, x);
        const bottomFactor = Math.max(0, 1 - (y + 4.6) / 4.2);
        const flute =
          Math.sin(ang * 5 + y * 0.35) * (0.12 + bottomFactor * 0.26) +
          Math.cos(ang * 9 - y * 0.6) * 0.07;
        const r = Math.hypot(x, z);
        const nr = r + flute;
        if (r > 0.001) {
          tp.setX(i, (x / r) * nr);
          tp.setZ(i, (z / r) * nr);
        }
      }
      trunkGeo.computeVertexNormals();
      const mainTrunk = new THREE.Mesh(trunkGeo, barkMat);
      mainTrunk.position.set(-8.15, 4.1, -1.65);
      mainTrunk.castShadow = true;
      mainTrunk.receiveShadow = true;
      hollowTree.add(mainTrunk);

      // Sculpted bark walls & root buttresses embracing the tree hollow
      [
        { x: -9.2, y: 2.1, z: -0.45, sx: 0.72, sy: 2.8, sz: 0.95, s: 61 },
        { x: -6.28, y: 2.0, z: -0.48, sx: 0.68, sy: 2.6, sz: 0.92, s: 67 },
        { x: -7.7, y: 3.65, z: -0.52, sx: 1.55, sy: 0.85, sz: 0.88, s: 73 },
      ].forEach((part) => {
        const barkWall = new THREE.Mesh(
          sculptedOrganicMesh(0.95, 3, part.sx, part.sy, part.sz, 0.16, part.s),
          barkMat
        );
        barkWall.position.set(part.x, part.y, part.z);
        barkWall.castShadow = true;
        barkWall.receiveShadow = true;
        hollowTree.add(barkWall);
      });

      // Deep shadowed recessed cavity directly behind Phase 1 Egg Nest
      const cavity = new THREE.Mesh(
        sculptedOrganicMesh(1.25, 2, 1.02, 1.55, 0.55, 0.1, 14),
        hollowCavityMat
      );
      cavity.position.set(-7.6, 1.32, -0.35);
      hollowTree.add(cavity);

      // Gnarled spreading roots & velvet moss draping along the ancient trunk
      [
        [-9.65, 0.35, 0.15, 0.95, 0.52, 1.35],
        [-6.25, 0.32, 0.22, 0.82, 0.45, 1.2],
      ].forEach(([rx, ry, rz, sx, sy, sz], i) => {
        const root = new THREE.Mesh(
          sculptedOrganicMesh(0.8, 3, sx, sy, sz, 0.16, 82 + i),
          barkMat
        );
        root.position.set(rx, ry, rz);
        root.castShadow = true;
        root.receiveShadow = true;
        hollowTree.add(root);
      });

      [
        [-6.2, 2.7, -0.68, 0.62, 1.75, 0.52],
        [-5.35, 1.35, -1.15, 0.95, 1.25, 0.65],
      ].forEach(([mx, my, mz, sx, sy, sz], i) => {
        const tm = new THREE.Mesh(
          sculptedOrganicMesh(0.85, 2, sx, sy, sz, 0.2, 95 + i),
          mossCushionMat
        );
        tm.position.set(mx, my, mz);
        tm.receiveShadow = true;
        hollowTree.add(tm);
      });

      // Second old-growth gnarled tree shoulder receding into mid-left background (like reference!)
      const bgOldTrunk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.75, 10.5, 20, 8),
        barkMat
      );
      bgOldTrunk.position.set(-4.8, 4.7, -3.55);
      bgOldTrunk.rotation.z = -0.06;
      bgOldTrunk.receiveShadow = true;
      hollowTree.add(bgOldTrunk);
      world.add(hollowTree);

      // ---------- Gnarled Lichen-Crusted Forked Perch Branch (Phases 4–6) ----------
      const mainBranchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.65, 0.24, 0.62),
        new THREE.Vector3(1.45, 0.56, 0.54),
        new THREE.Vector3(4.75, 0.94, 0.42),
        new THREE.Vector3(8.2, 1.36, 0.3),
        new THREE.Vector3(11.35, 2.02, -0.15),
      ]);
      const branchGeo = new THREE.TubeGeometry(mainBranchCurve, 44, 0.25, 14, false);
      const bp = branchGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i);
        const y = bp.getY(i);
        const z = bp.getZ(i);
        const knot = Math.sin(x * 2.8 + z * 3.1) * 0.028 + Math.cos(x * 6.2 - y * 4.5) * 0.014;
        bp.setXYZ(i, x, y + knot, z + knot * 0.6);
      }
      branchGeo.computeVertexNormals();
      const mainBranch = new THREE.Mesh(branchGeo, branchBarkMat);
      mainBranch.castShadow = true;
      mainBranch.receiveShadow = true;
      world.add(mainBranch);

      // Forked offshoot foreground boughs (matching the forked branch in the reference!)
      const forkFrontCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(3.15, 0.78, 0.46),
        new THREE.Vector3(5.6, 0.46, 1.05),
        new THREE.Vector3(7.9, 0.28, 1.48),
      ]);
      const forkFront = new THREE.Mesh(
        new THREE.TubeGeometry(forkFrontCurve, 22, 0.145, 10, false),
        branchBarkMat
      );
      forkFront.castShadow = true;
      forkFront.receiveShadow = true;
      world.add(forkFront);

      const forkRightCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(7.1, 1.24, 0.33),
        new THREE.Vector3(9.55, 0.98, 1.02),
        new THREE.Vector3(11.4, 0.72, 1.52),
      ]);
      const forkRight = new THREE.Mesh(
        new THREE.TubeGeometry(forkRightCurve, 18, 0.135, 10, false),
        branchBarkMat
      );
      forkRight.castShadow = true;
      forkRight.receiveShadow = true;
      world.add(forkRight);

      // Pale sage-green lichen & velvet moss patches clinging along the gnarled perch
      [
        { x: 0.4, y: 0.5, z: 0.58, sx: 0.48, sy: 0.14, sz: 0.28, lichen: false },
        { x: 2.95, y: 0.86, z: 0.48, sx: 0.56, sy: 0.12, sz: 0.26, lichen: true },
        { x: 6.25, y: 1.25, z: 0.36, sx: 0.52, sy: 0.12, sz: 0.26, lichen: true },
        { x: 9.7, y: 1.84, z: 0.08, sx: 0.46, sy: 0.13, sz: 0.24, lichen: false },
        { x: 5.5, y: 0.56, z: 1.02, sx: 0.4, sy: 0.1, sz: 0.22, lichen: true },
      ].forEach((p, idx) => {
        const patch = new THREE.Mesh(
          sculptedOrganicMesh(0.55, 2, p.sx, p.sy, p.sz, 0.22, 130 + idx),
          p.lichen ? lichenPatchMat : mossCushionMat
        );
        patch.position.set(p.x, p.y, p.z);
        patch.receiveShadow = true;
        world.add(patch);
      });

      // ---------- Realistic 3D Branching Needle-Bough Pacific Northwest Conifers ----------
      const swayNodes: {
        group: THREE.Object3D;
        baseRotZ: number;
        baseRotX: number;
        phase: number;
        speed: number;
        amp: number;
      }[] = [];

      // Shared drooping bough geometries for crisp performance
      const boughGeoLarge = buildDroopingBoughGeo(2.25, 2.55);
      const boughGeoMid = buildDroopingBoughGeo(1.75, 1.98);
      const boughGeoTop = buildDroopingBoughGeo(1.22, 1.38);

      const buildRealisticConifer = (seed: number, scale: number, tintBias = 0) => {
        const tree = new THREE.Group();
        const trunkH = 7.8 * scale;
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11 * scale, 0.34 * scale, trunkH, 10, 4),
          barkMat
        );
        trunk.position.y = trunkH * 0.48;
        trunk.castShadow = false;
        trunk.receiveShadow = true;
        tree.add(trunk);

        const canopy = new THREE.Group();
        tree.add(canopy);

        const whorls = 6;
        for (let wIdx = 0; wIdx < whorls; wIdx++) {
          const frac = wIdx / (whorls - 1); // 0 = lowest whorl, 1 = sunlit crown
          const yPos = trunkH * (0.28 + frac * 0.66);
          const branchesInWhorl = wIdx < 2 ? 6 : wIdx < 4 ? 5 : 4;
          const boughGeo = wIdx < 2 ? boughGeoLarge : wIdx < 4 ? boughGeoMid : boughGeoTop;
          const matIdx = Math.min(
            pineTierMats.length - 1,
            Math.max(0, Math.floor(frac * 2.4) + tintBias)
          );
          const boughMat = pineTierMats[matIdx];
          const whorlScale = (1.14 - frac * 0.36) * scale;

          for (let b = 0; b < branchesInWhorl; b++) {
            const yaw =
              (b / branchesInWhorl) * Math.PI * 2 +
              wIdx * 0.72 +
              (hash(seed + wIdx * 17 + b * 7) - 0.5) * 0.45;
            const pitch = 0.08 + (1 - frac) * 0.16 + (hash(seed + b * 13 + wIdx) - 0.5) * 0.1;

            const spray = new THREE.Mesh(boughGeo, boughMat);
            spray.position.set(0, yPos, 0);
            spray.rotation.order = 'YXZ';
            spray.rotation.y = yaw;
            spray.rotation.x = pitch;
            spray.rotation.z = (hash(seed + wIdx * 5 + b * 11) - 0.5) * 0.22;
            spray.scale.setScalar(whorlScale * (0.88 + hash(seed + b * 19 + wIdx) * 0.24));
            canopy.add(spray);
          }
        }

        // Upright needle crown spire at apex
        for (let c = 0; c < 2; c++) {
          const tip = new THREE.Mesh(boughGeoTop, pineTierMats[2]);
          tip.position.set(0, trunkH * 0.98, 0);
          tip.rotation.set(-Math.PI * 0.42, c * Math.PI * 0.5 + seed, 0);
          tip.scale.setScalar(0.55 * scale);
          canopy.add(tip);
        }

        const leanZ = (hash(seed + 2.3) - 0.5) * 0.055;
        tree.rotation.z = leanZ;
        swayNodes.push({
          group: canopy,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed + 4.9) * Math.PI * 2,
          speed: 0.55 + hash(seed + 8.1) * 0.35,
          amp: 0.015 + hash(seed + 3.1) * 0.008,
        });
        return tree;
      };

      // 3-layer Pacific Northwest conifer woodland (26 realistic needle-bough firs & spruces)
      const coniferLayout: { x: number; z: number; scale: number; tint: number }[] = [
        // Midground hero framing evergreens
        { x: -15.5, z: -5.4, scale: 1.22, tint: 0 },
        { x: -12.0, z: -6.2, scale: 1.15, tint: 0 },
        { x: -1.9, z: -6.4, scale: 1.05, tint: 0 },
        { x: 1.9, z: -5.8, scale: 1.12, tint: 1 },
        { x: 5.8, z: -6.5, scale: 1.18, tint: 0 },
        { x: 9.6, z: -5.6, scale: 1.24, tint: 1 },
        { x: 13.4, z: -5.8, scale: 1.28, tint: 0 },
        { x: 16.5, z: -5.2, scale: 1.32, tint: 0 },

        // Mid-far misty conifer ridge
        { x: -17.2, z: -10.2, scale: 1.52, tint: 0 },
        { x: -13.6, z: -11.0, scale: 1.48, tint: 1 },
        { x: -9.8, z: -10.5, scale: 1.45, tint: 0 },
        { x: -6.2, z: -11.2, scale: 1.42, tint: 1 },
        { x: -2.6, z: -10.4, scale: 1.38, tint: 1 },
        { x: 0.6, z: -11.4, scale: 1.48, tint: 1 },
        { x: 4.1, z: -10.2, scale: 1.44, tint: 0 },
        { x: 7.8, z: -11.0, scale: 1.52, tint: 1 },
        { x: 11.4, z: -10.0, scale: 1.56, tint: 0 },
        { x: 15.2, z: -10.6, scale: 1.5, tint: 0 },

        // Towering distant misty old-growth silhouettes blending into cyclorama
        { x: -15.0, z: -15.8, scale: 1.88, tint: 1 },
        { x: -10.6, z: -16.4, scale: 1.82, tint: 1 },
        { x: -6.0, z: -16.0, scale: 1.92, tint: 1 },
        { x: -1.4, z: -16.8, scale: 1.85, tint: 1 },
        { x: 3.2, z: -15.8, scale: 1.9, tint: 1 },
        { x: 7.6, z: -16.4, scale: 1.88, tint: 1 },
        { x: 12.0, z: -15.6, scale: 1.94, tint: 1 },
        { x: 16.4, z: -16.0, scale: 1.86, tint: 1 },
      ];

      coniferLayout.forEach((spec, idx) => {
        const tree = buildRealisticConifer(idx * 23 + 7, spec.scale, spec.tint);
        tree.position.set(spec.x, -0.25, spec.z);
        tree.rotation.y = hash(idx * 13.7) * Math.PI * 2;
        world.add(tree);
      });

      // ---------- Lush Arching Woodland Sword Ferns & Wild Grass Tufts ----------
      const fernGeo = buildArchingFernGeo(0.68, 1.55);

      const buildSwordFernRosette = (seed: number, scale: number) => {
        const rosette = new THREE.Group();
        const frondCount = 7 + (seed % 3);
        const fMat = seed % 2 === 0 ? fernMatA : fernMatB;
        for (let f = 0; f < frondCount; f++) {
          const frond = new THREE.Mesh(fernGeo, fMat);
          const yaw = (f / frondCount) * Math.PI * 2 + (hash(seed + f * 4.7) - 0.5) * 0.42;
          const tilt = 0.14 + hash(seed + f * 6.3) * 0.28;
          const s = scale * (0.78 + hash(seed + f * 3.1) * 0.34);
          frond.rotation.order = 'YXZ';
          frond.rotation.y = yaw;
          frond.rotation.x = tilt;
          frond.scale.setScalar(s);
          rosette.add(frond);
        }
        swayNodes.push({
          group: rosette,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed * 5.1) * Math.PI * 2,
          speed: 1.15 + hash(seed * 7.3) * 0.55,
          amp: 0.036 + hash(seed * 2.9) * 0.02,
        });
        return rosette;
      };

      // Place realistic sword-fern rosettes around tree roots, stones & forest ridge
      [
        [-9.7, 0.08, 1.25, 1.05],
        [-6.15, 0.1, 1.55, 0.85],
        [-5.7, 0.14, -1.25, 1.22],
        [-3.3, 0.12, -1.75, 1.18],
        [-0.35, 0.1, -1.55, 1.25],
        [2.35, 0.1, -1.9, 1.2],
        [5.1, 0.1, -1.65, 1.26],
        [7.9, 0.12, -1.75, 1.18],
        [10.8, 0.1, -1.45, 1.24],
        [12.6, 0.08, 0.65, 1.12],
        [3.15, 0.05, 1.65, 0.78],
        [6.85, 0.05, 1.58, 0.82],
        [10.1, 0.06, 1.38, 0.92],
        [-9.8, 0.16, -2.55, 1.35],
        [-1.8, 0.2, -3.4, 1.3],
        [4.5, 0.2, -3.2, 1.32],
        [9.8, 0.2, -3.3, 1.35],
      ].forEach(([fx, fy, fz, fs], idx) => {
        const fern = buildSwordFernRosette(idx * 17 + 5, fs);
        fern.position.set(fx, fy, fz);
        world.add(fern);
      });

      // Slender wild woodland grass blades hugging stones and foreground seams
      const bladeGeo = new THREE.ConeGeometry(0.028, 0.52, 3);
      bladeGeo.translate(0, 0.26, 0);
      const buildGrassCluster = (seed: number, scale: number) => {
        const tuft = new THREE.Group();
        for (let b = 0; b < 9; b++) {
          const blade = new THREE.Mesh(bladeGeo, b % 2 === 0 ? grassMatA : grassMatB);
          const a = (b / 9) * Math.PI * 2 + hash(seed + b * 2.1) * 0.5;
          const r = 0.04 + hash(seed + b * 3.7) * 0.14;
          blade.position.set(Math.cos(a) * r * scale, 0, Math.sin(a) * r * scale);
          blade.rotation.set(Math.sin(a) * 0.36, a, -Math.cos(a) * 0.36);
          blade.scale.set(scale, (0.65 + hash(seed + b * 5.9) * 0.65) * scale, scale);
          tuft.add(blade);
        }
        swayNodes.push({
          group: tuft,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed * 8.3) * Math.PI * 2,
          speed: 1.55 + hash(seed * 3.1) * 0.6,
          amp: 0.048,
        });
        return tuft;
      };

      [
        [-8.6, 1.72, 0.95],
        [-6.6, 1.78, 0.85],
        [-3.7, 1.74, 0.82],
        [-2.35, 1.82, 0.9],
        [-0.65, 1.68, 0.85],
        [1.55, 1.68, 0.92],
        [4.2, 1.66, 0.88],
        [6.1, 1.72, 0.92],
        [8.55, 1.62, 0.94],
        [10.9, 1.52, 0.98],
        [-4.2, -1.25, 1.15],
        [0.9, -1.35, 1.1],
        [6.5, -1.2, 1.15],
      ].forEach(([gx, gz, gs], idx) => {
        const tuft = buildGrassCluster(idx * 19 + 11, gs);
        tuft.position.set(gx, 0.02, gz);
        world.add(tuft);
      });

      // ---------- Volumetric Dappled Forest Sunbeams & Drifting Pollen / Fireflies ----------
      const sunbeamMats: THREE.MeshBasicMaterial[] = [];
      const sunbeamSpecs = [
        { x: -3.2, y: 5.8, z: -4.2, w: 3.4, h: 12.5, rotZ: -0.24, op: 0.14 },
        { x: 1.2, y: 6.2, z: -4.8, w: 4.2, h: 13.5, rotZ: -0.22, op: 0.17 },
        { x: 5.4, y: 6.0, z: -3.9, w: 3.6, h: 12.8, rotZ: -0.25, op: 0.15 },
        { x: 9.2, y: 5.8, z: -4.6, w: 3.2, h: 12.2, rotZ: -0.21, op: 0.13 },
      ];
      sunbeamSpecs.forEach((sb) => {
        const m = new THREE.MeshBasicMaterial({
          map: sunbeamTex,
          color: themeMode === 'halloween' ? 0xf59e0b : isDark ? 0x93c5fd : 0xfff8dc,
          transparent: true,
          opacity: isDark ? sb.op * 0.55 : sb.op,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        sunbeamMats.push(m);
        const shaft = new THREE.Mesh(new THREE.PlaneGeometry(sb.w, sb.h), m);
        shaft.position.set(sb.x, sb.y, sb.z);
        shaft.rotation.z = sb.rotZ;
        shaft.renderOrder = 0;
        world.add(shaft);
      });

      const moteCount = 58;
      const motePositions = new Float32Array(moteCount * 3);
      const motePhases = new Float32Array(moteCount);
      for (let i = 0; i < moteCount; i++) {
        motePositions[i * 3] = (hash(i * 3.7 + 1) - 0.5) * 24;
        motePositions[i * 3 + 1] = 0.5 + hash(i * 5.3 + 2) * 5.6;
        motePositions[i * 3 + 2] = -6.0 + hash(i * 7.1 + 3) * 8.2;
        motePhases[i] = hash(i * 9.7) * Math.PI * 2;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
      const moteMat = new THREE.PointsMaterial({
        map: moteTex,
        color:
          themeMode === 'halloween' ? 0xfb923c : isDark ? 0xfde68a : 0xfffbeb,
        size: isDark ? 0.16 : 0.13,
        transparent: true,
        opacity: isDark ? 0.8 : 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const forestMotes = new THREE.Points(moteGeo, moteMat);
      forestMotes.renderOrder = 3;
      world.add(forestMotes);

      // ---------- True-3D Friendly Animated Great Horned Owl Stage Builder ----------
      const owlRigLib = createOwlRigLibrary(maxAniso);
      owlRigLib.setThemeLighting(themeMode);

      const owlHandles: AnimatedOwlHandle[] = [];
      const raycastMeshes: THREE.Object3D[] = [];
      const cosmeticDisposers: (() => void)[] = [];

      OWL_3D_PLACEMENTS.forEach((p, idx) => {
        if (isolatedIndex >= 0 && idx !== isolatedIndex) return;
        const handle = owlRigLib.buildStage(idx);
        handle.root.position.set(p.x, p.y, p.z);
        if (idx === currentPhase.index && cosmeticId && cosmeticId !== 'default') {
          const disposeCosmetic = attachCosmeticToOwl(handle, cosmeticId);
          if (disposeCosmetic) cosmeticDisposers.push(disposeCosmetic);
        }
        world.add(handle.root);
        owlHandles.push(handle);

        handle.root.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.userData.phaseIndex = idx;
            raycastMeshes.push(c);
          }
        });

        if (mode === 'timeline') {
          const label = createPhaseLabel(idx + 1, OWL_GROWTH_PHASES[idx].name);
          label.position.set(p.x, -0.02, 2.72);
          label.renderOrder = 4;
          world.add(label);
        }
      });

      // ---------- Smooth Click-to-Focus + Free True-3D Orbit Camera Controller ----------
      const desiredCamPos = new THREE.Vector3();
      const desiredTarget = new THREE.Vector3();
      let isTransitioning = false;
      let lastFocusedPhase = selectedPhaseRef.current;

      const applyOrbitBounds = (idx: number) => {
        if (idx >= 0) {
          // Full 360° free inspection around any individual 3D owl!
          controls.minAzimuthAngle = -Infinity;
          controls.maxAzimuthAngle = Infinity;
        } else {
          // Wide ±65° diorama sweep across all 6 stages in the conifer forest
          controls.minAzimuthAngle = -1.15;
          controls.maxAzimuthAngle = 1.15;
        }
      };

      const computeFocus = (idx: number) => {
        const s = OWL_3D_PLACEMENTS[idx];
        applyOrbitBounds(idx);
        if (idx >= 0 && s) {
          const effectiveDist = s.dist * zoomFactor;
          const isCloseUp = zoomFactor < 0.85;
          if (isCloseUp) {
            // Regal Dr Who's-Who portrait framing on Landing Page: head, golden eyes, ear tufts & snow-white throat bib
            desiredTarget.set(s.x, s.portraitY, s.z + 0.08);
            desiredCamPos.set(s.x + 0.06, s.portraitY + 0.12, s.z + effectiveDist);
          } else if (mode === 'card') {
            // Compact sidebar companion card framing
            desiredTarget.set(s.x, s.focusY + 0.14, s.z + 0.04);
            desiredCamPos.set(s.x + 0.22, s.focusY + 0.3, s.z + effectiveDist * 0.94);
          } else {
            // Timeline click-to-inspect 3D close-up
            desiredTarget.set(s.x, s.focusY, s.z + 0.06);
            desiredCamPos.set(s.x + 0.42, s.focusY + 0.36, s.z + effectiveDist);
          }
        } else {
          desiredCamPos.copy(defaultCamPos);
          desiredTarget.copy(defaultTarget);
        }
      };

      computeFocus(selectedPhaseRef.current);
      camera.position.copy(desiredCamPos);
      controls.target.copy(desiredTarget);

      // Immediately yield camera lerp the moment the student drags to orbit in 3D!
      const onControlsStart = () => {
        isTransitioning = false;
      };
      controls.addEventListener('start', onControlsStart);

      // Click-to-inspect & friendly greeting trigger in timeline mode
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;
      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent) => {
        if (mode !== 'timeline') return;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(raycastMeshes, false);
        if (hits.length > 0 && typeof hits[0].object.userData.phaseIndex === 'number') {
          const hitIdx = hits[0].object.userData.phaseIndex as number;
          const targetHandle = owlHandles.find((h) => h.phaseIndex === hitIdx);
          if (targetHandle) targetHandle.greetTimer = 1.25;
          selectPhase(selectedPhaseRef.current === hitIdx ? -1 : hitIdx);
        }
      };
      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointerup', onPointerUp);

      // Live theme observer (Light / Dark / Halloween)
      const themeObserver = new MutationObserver(() => {
        themeMode = getThemeMode();
        isDark = themeMode !== 'light';
        const bg = getSceneBg(themeMode);
        scene.background = bg.clone();
        fog.color.copy(bg);
        fog.density = isDark ? 0.025 : 0.021;
        renderer.toneMappingExposure = isDark ? 1.02 : 1.08;
        scene.environmentIntensity = isDark ? 0.28 : 0.42;

        hemiLight.color.setHex(
          themeMode === 'halloween' ? 0xc4b5fd : isDark ? 0xa9c4d4 : 0xf4f8eb
        );
        hemiLight.groundColor.setHex(isDark ? 0x1e2c20 : 0x455839);
        hemiLight.intensity = isDark ? 0.95 : 1.38;

        sunLight.color.setHex(
          themeMode === 'halloween' ? 0xfdba74 : isDark ? 0xcbd5f5 : 0xfff2d2
        );
        sunLight.intensity = isDark ? 1.45 : 2.15;
        fillLight.intensity = isDark ? 0.58 : 0.48;
        rimLight.intensity = isDark ? 0.55 : 0.72;

        backdropMat.color.setHex(
          themeMode === 'halloween' ? 0x7a6a98 : isDark ? 0x526b5c : 0xe6eee0
        );

        owlRigLib.setThemeLighting(themeMode);

        sunbeamMats.forEach((m, i) => {
          m.color.setHex(themeMode === 'halloween' ? 0xf59e0b : isDark ? 0x93c5fd : 0xfff8dc);
          m.opacity = isDark ? sunbeamSpecs[i].op * 0.55 : sunbeamSpecs[i].op;
        });

        moteMat.color.setHex(
          themeMode === 'halloween' ? 0xfb923c : isDark ? 0xfde68a : 0xfffbeb
        );
        moteMat.opacity = isDark ? 0.8 : 0.52;
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      // Smooth 3D cursor tracking for Landing Page Dr Who's-Who
      let targetLookX = 0;
      let targetLookY = 0;
      let smoothLookX = 0;
      let smoothLookY = 0;

      const onWindowPointerMove = (e: PointerEvent) => {
        if (!followCursor || reducedMotion) return;
        const rect = dom.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.42;
        const normX = (e.clientX - cx) / Math.max(window.innerWidth * 0.42, rect.width);
        const normY = (e.clientY - cy) / Math.max(window.innerHeight * 0.42, rect.height);
        targetLookX = Math.max(-1, Math.min(1, normX));
        targetLookY = Math.max(-1, Math.min(1, normY));
      };

      const onWindowPointerLeave = () => {
        targetLookX = 0;
        targetLookY = 0;
      };

      if (followCursor) {
        window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
        document.addEventListener('pointerleave', onWindowPointerLeave);
      }

      const clock = new THREE.Clock();
      let animId = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        if (!isVisibleRef.current) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(0.05, clock.getDelta());
        const t = clock.elapsedTime;

        if (selectedPhaseRef.current !== lastFocusedPhase) {
          lastFocusedPhase = selectedPhaseRef.current;
          computeFocus(lastFocusedPhase);
          isTransitioning = true;
          const targetHandle = owlHandles.find((h) => h.phaseIndex === lastFocusedPhase);
          if (targetHandle) targetHandle.greetTimer = 1.25;
        }

        if (isTransitioning) {
          const lerpRate = reducedMotion ? 0.2 : 0.085;
          camera.position.lerp(desiredCamPos, lerpRate);
          controls.target.lerp(desiredTarget, lerpRate);
          if (
            camera.position.distanceTo(desiredCamPos) < 0.035 &&
            controls.target.distanceTo(desiredTarget) < 0.035
          ) {
            isTransitioning = false;
          }
        }
        controls.update();

        if (followCursor && !reducedMotion) {
          smoothLookX += (targetLookX - smoothLookX) * 0.095;
          smoothLookY += (targetLookY - smoothLookY) * 0.095;
        }

        if (!reducedMotion) {
          // Gentle Pacific Northwest breeze across conifer boughs, ferns & grass
          for (let i = 0; i < swayNodes.length; i++) {
            const node = swayNodes[i];
            node.group.rotation.z =
              node.baseRotZ + Math.sin(t * node.speed + node.phase) * node.amp;
            node.group.rotation.x =
              node.baseRotX +
              Math.cos(t * node.speed * 0.72 + node.phase) * (node.amp * 0.52);
          }

          // Subtle dappled sunbeam shimmer
          for (let i = 0; i < sunbeamMats.length; i++) {
            const base = isDark ? sunbeamSpecs[i].op * 0.55 : sunbeamSpecs[i].op;
            sunbeamMats[i].opacity = base * (0.86 + Math.sin(t * 0.65 + i * 1.4) * 0.14);
          }

          // Floating sunlight motes / fireflies
          const mp = moteGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < moteCount; i++) {
            let y = mp.getY(i) + 0.0038;
            if (y > 6.2) y = 0.45;
            mp.setY(i, y);
            mp.setX(i, mp.getX(i) + Math.sin(t * 0.75 + motePhases[i]) * 0.0024);
          }
          mp.needsUpdate = true;

          // Expressive Pixar-style 3D owl animations, blinking, ear tufts, wing settles & cursor tracking
          updateOwlAnimations(owlHandles, t, dt, {
            followCursor,
            selectedPhase: selectedPhaseRef.current,
            smoothLookX,
            smoothLookY,
          });

          // Animate equipped Buddy Shop cosmetics (halo / nebula aura)
          owlHandles.forEach((h) => {
            const cos = h.root.getObjectByName('cb-owl-cosmetic');
            if (!cos) return;
            if (cos.userData.spinRole === 'aura') {
              cos.rotation.y = t * 0.7;
            } else if (cos.userData.spinRole === 'halo') {
              cos.rotation.y = t * 0.9;
              cos.position.y += Math.sin(t * 2.4) * 0.0007;
            }
          });
        }

        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        const w = container.clientWidth || 300;
        const h = container.clientHeight || 160;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

      return () => {
        disposed = true;
        cancelAnimationFrame(animId);
        themeObserver.disconnect();
        ro.disconnect();
        controls.removeEventListener('start', onControlsStart);
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointerup', onPointerUp);
        if (followCursor) {
          window.removeEventListener('pointermove', onWindowPointerMove);
          document.removeEventListener('pointerleave', onWindowPointerLeave);
        }
        cosmeticDisposers.forEach((fn) => fn());
        owlRigLib.dispose();
        disposableTextures.forEach((tex) => tex.dispose());
        envRT?.dispose();
        controls.dispose();
      };
    },
    [
      cosmeticId,
      currentPhase.index,
      mode,
      selectPhase,
      reducedMotion,
      followCursor,
      isolatedIndex,
      zoomFactor,
    ]
  );

  if (mode === 'card') {
    const thumbSrc = PHASE_IMAGES[currentPhase.index] ?? '/logo/owl-doctor.svg';
    if (reducedMotion) {
      return (
        <div
          className={`flex items-center gap-3.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 ${className}`}
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-teal-300/60 bg-gradient-to-b from-[#d8e4d4] to-[#b5c7b0] p-1 shadow-2xs dark:border-teal-500/40 dark:from-[#213329] dark:to-[#15211b]">
            <img
              src={thumbSrc}
              alt={currentPhase.title}
              className="h-full w-full object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/logo/owl-doctor.svg';
              }}
            />
          </div>
          <div className="min-w-0">
            <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {showBadge
                ? `Phase ${currentPhase.num}: ${currentPhase.name}`
                : currentPhase.title}
            </p>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-300">
              {showBadge ? currentPhase.levelRange : currentPhase.desc}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className={`relative overflow-hidden rounded-xl bg-[var(--cb-surface-alt)] ${className}`}>
        <ThreeCanvasBase onMountScene={handleMount} reducedMotion={reducedMotion} className="h-full w-full" />
        {showBadge && (
          <div className="pointer-events-none absolute bottom-2 left-2 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/92 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs dark:text-slate-200">
            Phase {currentPhase.num}: {currentPhase.name} · {currentPhase.levelRange}
          </div>
        )}
      </div>
    );
  }

  if (reducedMotion) {
    const phaseNodes: TreeNodeItem[] = OWL_GROWTH_PHASES.map((phase) => {
      const isCurrent = phase.index === currentPhase.index;
      const isUnlocked = phase.index <= currentPhase.index;
      return {
        id: `owl-phase-${phase.num}`,
        meta: `Phase ${phase.num} · ${phase.levelRange}`,
        title: phase.title,
        subtitle: phase.desc,
        badge: isCurrent ? 'Current ★' : isUnlocked ? 'Reached' : 'Upcoming',
        badgeTone: isCurrent ? 'teal' : isUnlocked ? 'emerald' : 'slate',
        dotColor: isCurrent ? '#14b8a6' : isUnlocked ? '#10b981' : '#94a3b8',
        highlighted: isCurrent,
      };
    });

    return (
      <InteractiveTree2D
        rootTitle="Great Horned Owl Growth Journey"
        rootSubtitle={`Currently Phase ${currentPhase.num}: ${currentPhase.name} (${currentPhase.levelRange})`}
        rootBadge="2D Tree View"
        rootIcon={<Sparkles className="h-5 w-5" />}
        nodes={phaseNodes}
        selectedId={
          selectedPhase >= 0 ? `owl-phase-${OWL_GROWTH_PHASES[selectedPhase].num}` : null
        }
        onSelect={(id) => {
          const idx = OWL_GROWTH_PHASES.findIndex((p) => `owl-phase-${p.num}` === id);
          if (idx >= 0) selectPhase(selectedPhase === idx ? -1 : idx);
        }}
        className={className}
      />
    );
  }

  const activeInfo = selectedPhase >= 0 ? OWL_GROWTH_PHASES[selectedPhase] : null;

  return (
    <div
      className={`relative h-[400px] w-full overflow-hidden rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] shadow-sm sm:h-[460px] ${className}`}
    >
      <ThreeCanvasBase onMountScene={handleMount} reducedMotion={reducedMotion} className="h-full w-full" />

      {/* Info card */}
      <div className="pointer-events-none absolute left-4 top-4 max-w-[290px] rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/92 p-3.5 shadow-sm backdrop-blur-xs">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
          {activeInfo
            ? `Stage ${activeInfo.num} of 6 · ${activeInfo.levelRange}`
            : `You are in Phase ${currentPhase.num}: ${currentPhase.name}`}
        </p>
        <h3 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
          {activeInfo ? activeInfo.title : 'Great Horned Owl Growth Journey'}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {activeInfo ? activeInfo.desc : 'Tap any owl or a phase below to take a closer look.'}
        </p>
      </div>

      {/* Phase selector */}
      <div className="absolute bottom-3 left-1/2 flex max-w-[94%] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/92 px-2 py-1.5 shadow-sm backdrop-blur-xs">
        <button
          type="button"
          onClick={() => selectPhase(-1)}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            selectedPhase === -1
              ? 'bg-teal-600 text-white'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          All Phases
        </button>
        {OWL_GROWTH_PHASES.map((phase) => {
          const isCurrent = phase.index === currentPhase.index;
          const isSelected = selectedPhase === phase.index;
          return (
            <button
              key={phase.num}
              type="button"
              onClick={() => selectPhase(phase.index)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'bg-teal-600 text-white'
                  : isCurrent
                  ? 'bg-teal-100 text-teal-800 ring-1 ring-teal-500/50 dark:bg-teal-500/20 dark:text-teal-200'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {phase.num}. {phase.name}
              {isCurrent ? ' ★' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
};
