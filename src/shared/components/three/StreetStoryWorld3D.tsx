import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass } from 'lucide-react';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

export interface StreetStoryWorld3DProps {
  checkpoint: 1 | 2 | 3 | 4;
  boostKey: number;
  completedCount: number;
  allCompleted: boolean;
  celebratingFinish?: boolean;
  hobbies: string[];
  lovedSubjects: string[];
  hatedSubjects: string[];
  dreamText: string;
  farFetchedLevel: number;
  creators: string[];
  reducedMotion?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Procedural helpers & textures for Eurofighter Typhoon & Valley      */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453123;
  return x - Math.floor(x);
};

function makeSkyTexture(isDark: boolean, isHalloween: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (isHalloween) {
    g.addColorStop(0, '#0d071c');
    g.addColorStop(0.5, '#241242');
    g.addColorStop(0.84, '#4c1d59');
    g.addColorStop(1, '#9a3412');
  } else if (isDark) {
    g.addColorStop(0, '#070b17');
    g.addColorStop(0.5, '#17203a');
    g.addColorStop(0.82, '#243554');
    g.addColorStop(1, '#334155');
  } else {
    g.addColorStop(0, '#2b82c9');
    g.addColorStop(0.42, '#6eb4e6');
    g.addColorStop(0.76, '#b9dcf2');
    g.addColorStop(0.94, '#e6f2f8');
    g.addColorStop(1, '#f8f5e6');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Seamless 512px shimmering Alpine/Highland river water texture (bank-to-bank + flowing ripples). */
function createRiverWaterTexture(isDark: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Bank-to-bank depth gradient (shallow sunlit turquoise edges -> rich deep sapphire-teal channel)
  const bankGrad = ctx.createLinearGradient(0, 0, 512, 0);
  if (isDark) {
    bankGrad.addColorStop(0, '#164e63');
    bankGrad.addColorStop(0.14, '#0e7490');
    bankGrad.addColorStop(0.5, '#0c4a6e');
    bankGrad.addColorStop(0.86, '#0e7490');
    bankGrad.addColorStop(1, '#164e63');
  } else {
    bankGrad.addColorStop(0, '#7dd3fc');
    bankGrad.addColorStop(0.11, '#38bdf8');
    bankGrad.addColorStop(0.32, '#0ea5e9');
    bankGrad.addColorStop(0.5, '#0284c7');
    bankGrad.addColorStop(0.68, '#0ea5e9');
    bankGrad.addColorStop(0.89, '#38bdf8');
    bankGrad.addColorStop(1, '#7dd3fc');
  }
  ctx.fillStyle = bankGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle flowing current bands (seamless vertically by drawing wrapped pairs)
  for (let i = 0; i < 65; i++) {
    const x = 36 + hash(i * 17.3) * 440;
    const y = hash(i * 29.1) * 512;
    const w = 6 + hash(i * 7.7) * 14;
    const h = 48 + hash(i * 11.3) * 86;
    const alpha = isDark ? 0.14 : 0.24;
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(224, 242, 254, ${alpha})`
        : i % 3 === 1
        ? `rgba(186, 230, 253, ${alpha * 0.85})`
        : `rgba(7, 89, 133, ${alpha * 0.7})`;

    const drawStreak = (yy: number) => {
      ctx.beginPath();
      ctx.ellipse(x, yy, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawStreak(y);
    if (y - h * 0.5 < 0) drawStreak(y + 512);
    if (y + h * 0.5 > 512) drawStreak(y - 512);
  }

  // Fine whitewater edge foam & shimmering sunlit sparkles
  for (let i = 0; i < 42; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const x = side > 0 ? 22 + hash(i * 5.9) * 38 : 490 - hash(i * 5.9) * 38;
    const y = hash(i * 31.7) * 512;
    const h = 26 + hash(i * 13.1) * 44;
    ctx.fillStyle = isDark ? 'rgba(186, 230, 253, 0.24)' : 'rgba(240, 249, 255, 0.55)';
    const drawFoam = (yy: number) => {
      ctx.beginPath();
      ctx.ellipse(x, yy, 5 + hash(i * 2.3) * 5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawFoam(y);
    if (y - h * 0.5 < 0) drawFoam(y + 512);
    if (y + h * 0.5 > 512) drawFoam(y - 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tactical Eurofighter Typhoon wing texture (512px): subtle airframe panel lines, walkways & RAF-style roundel. */
function createJetWingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Matte tactical air-superiority grey
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#b5bdc6');
  grad.addColorStop(0.55, '#a3acb6');
  grad.addColorStop(1, '#8f99a4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle panel seam grid & access hatches
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.26)';
  ctx.lineWidth = 2;
  [96, 192, 296, 392].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  });
  [120, 248, 376, 438].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  });

  // Trailing-edge flaperon hinge seam
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 424);
  ctx.lineTo(512, 424);
  ctx.stroke();

  // Subtle dark grey walkway line near wing root
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 86, 56, 290);

  // Air-force roundel centered on mid-outer delta wing (matching reference Typhoon)
  const rx = 315;
  const ry = 385;
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.arc(rx, ry, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(rx, ry, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(rx, ry, 11, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ruffled organic conifer cone geometry for realistic Highland spruces/pines. */
function makeRuffledConeGeo(
  radius: number,
  height: number,
  radialSegments: number,
  seed: number
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < height * 0.4) {
      const k = Math.round(x * 100) * 12.989 + Math.round(y * 100) * 78.233 + Math.round(z * 100) * 37.719 + seed;
      const rs = 1 + (hash(k) - 0.5) * 0.28;
      const yOff = (hash(k + 4.3) - 0.5) * height * 0.14;
      pos.setXYZ(i, x * rs, y + yOff, z * rs);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeOrganicBlobGeo(
  radius: number,
  detail: number,
  sx: number,
  sy: number,
  sz: number,
  jitter: number,
  seed: number
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = Math.round(x * 100) * 12.989 + Math.round(y * 100) * 78.233 + Math.round(z * 100) * 37.719 + seed;
    const s = 1 + (hash(k) - 0.5) * jitter;
    pos.setXYZ(i, x * s * sx, y * s * sy, z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeLabelSprite(text: string, borderColor: string, isDark: boolean): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 80;
  const x = c.getContext('2d')!;
  const t = text.length > 22 ? `${text.slice(0, 21)}…` : text;
  x.font = 'italic 700 28px sans-serif';
  const w = Math.min(280, x.measureText(t).width + 32);

  x.fillStyle = isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.94)';
  x.strokeStyle = borderColor;
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(160 - w / 2 + 14, 14);
  x.lineTo(160 + w / 2 + 14, 14);
  x.lineTo(160 + w / 2 - 14, 66);
  x.lineTo(160 - w / 2 - 14, 66);
  x.closePath();
  x.fill();
  x.stroke();

  x.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(t, 160, 41);

  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    })
  );
  sp.scale.set(4.5, 1.12, 1);
  return sp;
}

export const StreetStoryWorld3D: React.FC<StreetStoryWorld3DProps> = ({
  checkpoint,
  boostKey,
  completedCount,
  allCompleted,
  celebratingFinish = false,
  hobbies,
  lovedSubjects,
  hatedSubjects,
  dreamText,
  farFetchedLevel,
  creators,
  reducedMotion = false,
  className = 'h-full w-full',
}) => {
  const stateRef = useRef({
    checkpoint,
    completedCount,
    allCompleted,
    hobbies,
    lovedSubjects,
    hatedSubjects,
    dreamText,
    farFetchedLevel,
    creators,
  });
  stateRef.current = {
    checkpoint,
    completedCount,
    allCompleted,
    hobbies,
    lovedSubjects,
    hatedSubjects,
    dreamText,
    farFetchedLevel,
    creators,
  };

  const boostRef = useRef(0);
  const victoryRollRef = useRef(0);
  const sparkRequestRef = useRef<'none' | 'mini' | 'grand'>('none');
  const prevAllCompletedRef = useRef(allCompleted);

  useEffect(() => {
    boostRef.current = 1.1;
    sparkRequestRef.current = 'mini';
  }, [checkpoint]);

  useEffect(() => {
    if (boostKey > 0) {
      boostRef.current = 1.3;
      sparkRequestRef.current = 'mini';
    }
  }, [boostKey]);

  useEffect(() => {
    if (allCompleted && !prevAllCompletedRef.current) {
      victoryRollRef.current = 1.0;
      sparkRequestRef.current = 'mini';
    }
    prevAllCompletedRef.current = allCompleted;
  }, [allCompleted]);

  useEffect(() => {
    if (celebratingFinish) {
      victoryRollRef.current = 1.0;
      boostRef.current = 1.8;
      sparkRequestRef.current = 'grand';
    }
  }, [celebratingFinish]);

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
      const checkHalloween = () => document.documentElement.dataset.theme === 'halloween';
      let isDark = checkDark();
      let isHalloween = checkHalloween();

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.02 : 1.08;

      let skyTex = makeSkyTexture(isDark, isHalloween);
      scene.background = skyTex;
      const getFogColor = (dk: boolean, hw: boolean) =>
        hw ? 0x241242 : dk ? 0x1a2640 : 0xcde3f2;
      const fog = new THREE.FogExp2(getFogColor(isDark, isHalloween), 0.0046);
      scene.fog = fog;

      camera.fov = 52;
      camera.far = 650;
      camera.position.set(0, 8.9, -18.8);
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.target.set(0, 5.1, -0.5);
      const lockedOrbitDistance = camera.position.distanceTo(controls.target);
      controls.minDistance = lockedOrbitDistance;
      controls.maxDistance = lockedOrbitDistance;

      const hemiLight = new THREE.HemisphereLight(
        isHalloween ? 0xc084fc : isDark ? 0x93c5fd : 0xf4f9ff,
        isHalloween ? 0x27133a : isDark ? 0x162b1f : 0x2f5428,
        isDark ? 0.85 : 1.25
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        isHalloween ? 0xfdba74 : isDark ? 0xc7d2fe : 0xfff6dc,
        isDark ? 1.2 : 2.25
      );
      sunLight.position.set(55, 80, 42);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 220;
      const sd = 36;
      sunLight.shadow.camera.left = -sd;
      sunLight.shadow.camera.right = sd;
      sunLight.shadow.camera.top = sd;
      sunLight.shadow.camera.bottom = -sd;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // Subtle rim/fill light so the Eurofighter Typhoon metallic contours gleam
      const fillLight = new THREE.DirectionalLight(0xbae6fd, isDark ? 0.45 : 0.55);
      fillLight.position.set(-40, 26, -30);
      scene.add(fillLight);

      // ---------- Periodic Highland Valley & Winding River Math ----------
      const LOOP_LEN = 220;
      const K1 = (Math.PI * 2) / LOOP_LEN;
      const K2 = (Math.PI * 4) / LOOP_LEN;

      const streamCenterX = (z: number) =>
        Math.sin(z * K1) * 9.0 + Math.sin(z * K2 + 1.1) * 3.6;

      const streamHalfWidth = (z: number) =>
        3.5 + Math.sin(z * K2 * 1.5 + 0.6) * 0.95;

      const terrainHeight = (x: number, z: number) => {
        const sx = streamCenterX(z);
        const hw = streamHalfWidth(z);
        const d = Math.abs(x - sx);
        if (d < hw + 0.4) {
          // Carved shallow riverbed below the shimmering water surface (-1.52)
          const t = d / (hw + 0.4);
          return -2.25 + t * t * 0.72;
        }
        const bankDist = d - (hw + 0.4);
        const bankRise = Math.min(1.6, bankDist * 0.42);
        const valleySlope = Math.pow(Math.max(0, bankDist - 4.0), 1.18) * 0.145;
        const rollingHills =
          Math.sin(x * 0.055 + z * K1 * 2) * 1.35 +
          Math.cos(x * 0.095 - z * K2) * 0.75 +
          Math.sin(x * 0.028 + z * K1) * 2.2;
        const ridgeBoost = Math.max(0, (d - 28) * 0.12);
        return -1.52 + bankRise + valleySlope + ridgeBoost + rollingHills * Math.min(1, bankDist / 9);
      };

      const disposableGeos: THREE.BufferGeometry[] = [];
      const disposableMats: THREE.Material[] = [];
      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        disposableGeos.push(g);
        return g;
      };
      const trackMat = <T extends THREE.Material>(m: T): T => {
        disposableMats.push(m);
        return m;
      };

      // Build seamless vertex-colored Highland Valley Terrain Tile (local z in [0, LOOP_LEN])
      const buildTerrainTileGeo = () => {
        const width = 260;
        const segX = 76;
        const segZ = 76;
        const geo = new THREE.PlaneGeometry(width, LOOP_LEN, segX, segZ);
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0, LOOP_LEN * 0.5);

        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        const cPebble = new THREE.Color(0x9a8f7a);
        const cMeadow = new THREE.Color(0x4f7d38);
        const cForest = new THREE.Color(0x2c5628);
        const cHeather = new THREE.Color(0x6b6f38);
        const cHighland = new THREE.Color(0x3a5234);
        const tmp = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const y = terrainHeight(x, z);
          pos.setY(i, y);

          const distBank = Math.abs(x - streamCenterX(z)) - streamHalfWidth(z);
          const n = Math.sin(x * 0.14 + z * K2) * 0.5 + 0.5;
          if (distBank < 2.2) {
            tmp.copy(cPebble).lerp(cMeadow, Math.max(0, distBank / 2.2));
          } else if (y < 2.4) {
            tmp.copy(cMeadow).lerp(cForest, 0.35 + n * 0.45);
          } else if (y < 8.5) {
            tmp.copy(cForest).lerp(cHeather, n * 0.58);
          } else {
            tmp.copy(cHighland).lerp(cHeather, n * 0.4);
          }
          colors[i * 3] = tmp.r;
          colors[i * 3 + 1] = tmp.g;
          colors[i * 3 + 2] = tmp.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        return trackGeo(geo);
      };

      // Build continuous seamlessly-scrolling winding River Ribbon (local z in [0, LOOP_LEN])
      const buildRiverRibbonGeo = () => {
        const segX = 8;
        const segZ = 72;
        const positions: number[] = [];
        const uvs: number[] = [];
        const indices: number[] = [];

        for (let iz = 0; iz <= segZ; iz++) {
          const v = iz / segZ;
          const z = v * LOOP_LEN;
          const cx = streamCenterX(z);
          const hw = streamHalfWidth(z) + 0.65;
          for (let ix = 0; ix <= segX; ix++) {
            const u = ix / segX;
            const x = cx + (u - 0.5) * 2 * hw;
            const rippleY = -1.42 + Math.sin(u * Math.PI) * 0.04;
            positions.push(x, rippleY, z);
            uvs.push(u, v);
          }
        }
        for (let iz = 0; iz < segZ; iz++) {
          for (let ix = 0; ix < segX; ix++) {
            const a = iz * (segX + 1) + ix;
            const b = (iz + 1) * (segX + 1) + ix;
            const c = b + 1;
            const d = a + 1;
            indices.push(a, b, d, b, c, d);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return trackGeo(geo);
      };

      const terrainTileGeo = buildTerrainTileGeo();
      const groundMat = trackMat(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          color: isDark ? 0x6b8c74 : 0xffffff,
          roughness: 0.92,
          flatShading: true,
        })
      );

      let waterTex = createRiverWaterTexture(isDark);
      const riverGeo = buildRiverRibbonGeo();
      const streamMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: waterTex,
          roughness: 0.14,
          metalness: 0.25,
          clearcoat: 0.85,
          clearcoatRoughness: 0.12,
        })
      );

      // Shared optimized vegetation & riverbank geometries & materials
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.3, 1.7, 6));
      const pineTier1Geo = trackGeo(makeRuffledConeGeo(1.55, 2.25, 8, 11));
      const pineTier2Geo = trackGeo(makeRuffledConeGeo(1.22, 2.0, 8, 23));
      const pineTier3Geo = trackGeo(makeRuffledConeGeo(0.88, 1.7, 7, 37));
      const pineTier4Geo = trackGeo(makeRuffledConeGeo(0.54, 1.35, 7, 51));
      const oakMainGeo = trackGeo(makeOrganicBlobGeo(1.3, 1, 1.18, 0.86, 1.08, 0.24, 67));
      const oakSubGeo = trackGeo(makeOrganicBlobGeo(0.92, 1, 1.12, 0.82, 1.04, 0.26, 79));
      const shrubGeo = trackGeo(makeOrganicBlobGeo(0.68, 1, 1.35, 0.72, 1.15, 0.28, 91));
      const boulderGeo = trackGeo(makeOrganicBlobGeo(0.75, 1, 1.3, 0.62, 1.05, 0.26, 103));
      const reedGeo = trackGeo(new THREE.ConeGeometry(0.08, 1.15, 4));
      const flowerGeo = trackGeo(new THREE.SphereGeometry(0.18, 6, 5));

      const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3321, roughness: 0.94 }));
      const pineMats = [0x153b22, 0x1e4d2b, 0x295f32, 0x356e38, 0x1d4728].map((c) =>
        trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, flatShading: true }))
      );
      const oakMats = [0x3d6d29, 0x4d7c2c, 0x5c8c33, 0x6f9637].map((c) =>
        trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, flatShading: true }))
      );
      const birchAccentMats = [0x9a8c32, 0xb89635, 0x7c8a32].map((c) =>
        trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, flatShading: true }))
      );
      const boulderMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x7b807a, roughness: 0.92, flatShading: true })
      );
      const mossBoulderMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x5c7548, roughness: 0.92, flatShading: true })
      );
      const reedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7736, roughness: 0.88 }));
      const flowerMats = [0xfef08a, 0xffffff, 0xfde047, 0xd8b4fe].map((c) =>
        trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }))
      );

      // Build 2 seamlessly scrolling Highland Valley Chunks (Terrain + River + 260 Trees + Banks + Undergrowth)
      const buildValleyChunk = (chunkSeed: number) => {
        const chunk = new THREE.Group();

        const terrain = new THREE.Mesh(terrainTileGeo, groundMat);
        terrain.receiveShadow = true;
        chunk.add(terrain);

        const river = new THREE.Mesh(riverGeo, streamMat);
        river.receiveShadow = true;
        chunk.add(river);

        // Dense layered Highland forest (130 trees per chunk = 260 visible across the valley!)
        for (let i = 0; i < 130; i++) {
          const s = chunkSeed * 1000 + i * 19.3;
          const z = hash(s + 1) * LOOP_LEN;
          const sx = streamCenterX(z);
          const hw = streamHalfWidth(z);
          let x = (hash(s + 2) - 0.5) * 164;

          // Keep the winding river channel clear while clustering closely along the lush banks
          const dist = Math.abs(x - sx);
          if (dist < hw + 2.8) {
            x = sx + (x >= sx ? 1 : -1) * (hw + 2.8 + hash(s + 3) * 7.5);
          }

          const y = terrainHeight(x, z);
          const tree = new THREE.Group();
          const scale = 1.05 + hash(s + 4) * 1.55;

          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 0.8;
          trunk.castShadow = i < 65;
          tree.add(trunk);

          const kindRoll = hash(s + 5);
          if (kindRoll < 0.68) {
            // 4-tier ruffled Highland spruce/pine
            const pMat = pineMats[i % pineMats.length];
            const t1 = new THREE.Mesh(pineTier1Geo, pMat);
            t1.position.y = 1.85;
            t1.rotation.y = hash(s + 6) * Math.PI * 2;
            t1.castShadow = i < 65;
            tree.add(t1);

            const t2 = new THREE.Mesh(pineTier2Geo, pMat);
            t2.position.y = 2.95;
            t2.rotation.y = hash(s + 7) * Math.PI * 2;
            tree.add(t2);

            const t3 = new THREE.Mesh(pineTier3Geo, pMat);
            t3.position.y = 3.92;
            t3.rotation.y = hash(s + 8) * Math.PI * 2;
            tree.add(t3);

            const t4 = new THREE.Mesh(pineTier4Geo, pMat);
            t4.position.y = 4.75;
            tree.add(t4);
          } else {
            // Branching broadleaf oak/alder or sunlit golden highland birch
            const bMat =
              kindRoll > 0.88
                ? birchAccentMats[i % birchAccentMats.length]
                : oakMats[i % oakMats.length];
            const c1 = new THREE.Mesh(oakMainGeo, bMat);
            c1.position.set(0, 2.35, 0);
            c1.castShadow = i < 65;
            tree.add(c1);

            const c2 = new THREE.Mesh(oakSubGeo, bMat);
            c2.position.set(0.75, 2.05, 0.35);
            tree.add(c2);

            const c3 = new THREE.Mesh(oakSubGeo, bMat);
            c3.position.set(-0.68, 2.15, -0.32);
            tree.add(c3);
          }

          tree.scale.setScalar(scale);
          tree.rotation.z = (hash(s + 9) - 0.5) * 0.08;
          tree.position.set(x, y - 0.15, z);
          chunk.add(tree);
        }

        // Smooth mossy river boulders & shoreline reeds along both curving banks
        for (let i = 0; i < 42; i++) {
          const s = chunkSeed * 2000 + i * 27.1;
          const z = (i / 42) * LOOP_LEN + hash(s + 1) * 3.5;
          const side = i % 2 === 0 ? 1 : -1;
          const sx = streamCenterX(z);
          const hw = streamHalfWidth(z);
          const bx = sx + side * (hw + 0.55 + hash(s + 2) * 1.6);
          const by = terrainHeight(bx, z);

          const boulder = new THREE.Mesh(boulderGeo, i % 3 === 0 ? mossBoulderMat : boulderMat);
          const bs = 0.65 + hash(s + 3) * 0.95;
          boulder.scale.set(bs, bs * 0.85, bs);
          boulder.rotation.y = hash(s + 4) * Math.PI * 2;
          boulder.position.set(bx, by + 0.06, z);
          chunk.add(boulder);

          // Riverside reed tuft beside alternating boulders
          if (i % 2 === 0) {
            const reedCluster = new THREE.Group();
            for (let r = 0; r < 4; r++) {
              const blade = new THREE.Mesh(reedGeo, reedMat);
              blade.position.set((r - 1.5) * 0.14, 0.5, (hash(s + r * 5) - 0.5) * 0.28);
              blade.rotation.set((hash(s + r) - 0.5) * 0.25, 0, (r - 1.5) * 0.12);
              reedCluster.add(blade);
            }
            reedCluster.position.set(sx + side * (hw + 0.35), by, z + 0.8);
            chunk.add(reedCluster);
          }
        }

        // Lush woodland shrubs & meadow wildflower clusters dotting the valley floor
        for (let i = 0; i < 38; i++) {
          const s = chunkSeed * 3000 + i * 31.7;
          const z = hash(s + 1) * LOOP_LEN;
          const sx = streamCenterX(z);
          const hw = streamHalfWidth(z);
          const side = i % 2 === 0 ? 1 : -1;
          const fx = sx + side * (hw + 2.2 + hash(s + 2) * 24);
          const fy = terrainHeight(fx, z);

          const shrub = new THREE.Mesh(shrubGeo, oakMats[i % oakMats.length]);
          const ss = 0.7 + hash(s + 3) * 0.85;
          shrub.scale.setScalar(ss);
          shrub.position.set(fx, fy + 0.25 * ss, z);
          chunk.add(shrub);

          if (i % 2 === 0) {
            const fMat = flowerMats[i % flowerMats.length];
            for (let f = 0; f < 3; f++) {
              const bloom = new THREE.Mesh(flowerGeo, fMat);
              bloom.position.set(
                fx + (hash(s + f * 7) - 0.5) * 1.4,
                fy + 0.35 + hash(s + f * 11) * 0.35,
                z + (hash(s + f * 13) - 0.5) * 1.4
              );
              chunk.add(bloom);
            }
          }
        }

        return chunk;
      };

      const valleyChunks = [buildValleyChunk(1), buildValleyChunk(2)];
      valleyChunks[0].position.z = -50;
      valleyChunks[1].position.z = -50 + LOOP_LEN;
      valleyChunks.forEach((ch) => scene.add(ch));

      // Distant Atmospheric Misty Highland Mountain Horizon Ring
      const mountainMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isDark ? 0x1e293b : 0x6b8ba4,
          roughness: 0.96,
          flatShading: true,
        })
      );
      const mountainGroup = new THREE.Group();
      for (let i = 0; i < 16; i++) {
        const px = -220 + i * 29 + (hash(i * 11.3) - 0.5) * 14;
        const h = 26 + hash(i * 17.7) * 32;
        const r = 28 + hash(i * 7.1) * 22;
        const peak = new THREE.Mesh(
          trackGeo(makeRuffledConeGeo(r, h, 7, i * 19 + 5)),
          mountainMat
        );
        peak.position.set(px, h * 0.36 - 4, 240 + (i % 2) * 35);
        mountainGroup.add(peak);
      }
      scene.add(mountainGroup);

      // Refined Organic Riverside Wildlife (Stags, Bears, Foxes, Hopping Rabbits)
      const wildlife: { group: THREE.Group; phase: number; kind: string; sideOffset: number }[] = [];
      const stagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.82 }));
      const bearMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
      const foxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd95f18, roughness: 0.78 }));
      const rabbitMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }));
      const antlerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));

      for (let i = 0; i < 14; i++) {
        const z = -10 + i * 15;
        const side = i % 2 === 0 ? 1 : -1;
        const localInitZ = (((z - valleyChunks[0].position.z) % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
        const sx = streamCenterX(localInitZ);
        const hw = streamHalfWidth(localInitZ);
        const sideOffset = side * (hw + 2.6 + (i % 3) * 1.4);
        const ax = sx + sideOffset;
        const animal = new THREE.Group();
        const kindIdx = i % 4;
        let kind = 'stag';

        if (kindIdx === 0) {
          kind = 'stag';
          const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 0.75, 5, 8)), stagMat);
          body.rotation.x = Math.PI / 2;
          body.position.y = 0.78;
          animal.add(body);
          const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.19, 0.58, 7)), stagMat);
          neck.position.set(0, 1.15, 0.42);
          neck.rotation.x = 0.22;
          animal.add(neck);
          const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 8, 8)), stagMat);
          head.scale.set(0.85, 0.85, 1.35);
          head.position.set(0, 1.44, 0.58);
          animal.add(head);
          [-0.16, 0.16].forEach((ox) => {
            const antler = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.05, 0.48, 5)), antlerMat);
            antler.position.set(ox, 1.74, 0.5);
            antler.rotation.z = ox > 0 ? -0.35 : 0.35;
            animal.add(antler);
          });
        } else if (kindIdx === 1) {
          kind = 'bear';
          const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 10, 8)), bearMat);
          body.scale.set(0.92, 0.82, 1.35);
          body.position.y = 0.62;
          animal.add(body);
          const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 10, 8)), bearMat);
          head.position.set(0, 0.88, 0.82);
          animal.add(head);
        } else if (kindIdx === 2) {
          kind = 'fox';
          const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 0.55, 5, 8)), foxMat);
          body.rotation.x = Math.PI / 2;
          body.position.y = 0.44;
          animal.add(body);
          const head = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.44, 7)), foxMat);
          head.rotation.x = Math.PI * 0.5;
          head.position.set(0, 0.62, 0.55);
          animal.add(head);
          const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.15, 0.68, 7)), foxMat);
          tail.rotation.x = -Math.PI / 2.6;
          tail.position.set(0, 0.5, -0.58);
          animal.add(tail);
        } else {
          kind = 'rabbit';
          const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.3, 10, 8)), rabbitMat);
          body.scale.set(0.95, 0.9, 1.15);
          body.position.y = 0.3;
          animal.add(body);
          const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), rabbitMat);
          head.position.set(0, 0.52, 0.24);
          animal.add(head);
          [-0.08, 0.08].forEach((ex) => {
            const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.04, 0.24, 4, 6)), rabbitMat);
            ear.position.set(ex, 0.76, 0.2);
            animal.add(ear);
          });
        }

        const ay = terrainHeight(ax, localInitZ);
        animal.position.set(ax, ay, z);
        animal.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(animal);
        wildlife.push({ group: animal, phase: i * 1.3, kind, sideOffset });
      }

      // Soaring Valley Birds (Sleek Swept-Wing Hawks & Swallows)
      interface BirdRig {
        group: THREE.Group;
        leftWing: THREE.Object3D;
        rightWing: THREE.Object3D;
        speed: number;
        phase: number;
      }
      const birds: BirdRig[] = [];
      const whiteBirdMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
      const hawkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 }));
      const birdBodyGeo = trackGeo(new THREE.ConeGeometry(0.1, 0.65, 6));
      birdBodyGeo.rotateX(Math.PI / 2);

      const wingPlaneShape = new THREE.Shape();
      wingPlaneShape.moveTo(0, 0.16);
      wingPlaneShape.lineTo(0.95, -0.1);
      wingPlaneShape.lineTo(0.82, -0.22);
      wingPlaneShape.lineTo(0, -0.12);
      wingPlaneShape.closePath();
      const birdWingGeo = trackGeo(new THREE.ShapeGeometry(wingPlaneShape));
      birdWingGeo.rotateX(-Math.PI / 2);

      for (let i = 0; i < 18; i++) {
        const bg = new THREE.Group();
        const isHawk = i % 4 === 0;
        const mat = isHawk ? hawkMat : whiteBirdMat;
        mat.side = THREE.DoubleSide;
        bg.add(new THREE.Mesh(birdBodyGeo, mat));

        const rightWing = new THREE.Mesh(birdWingGeo, mat);
        bg.add(rightWing);

        const leftWing = new THREE.Mesh(birdWingGeo, mat);
        leftWing.scale.x = -1;
        bg.add(leftWing);

        bg.scale.setScalar(isHawk ? 1.45 : 0.95);
        bg.position.set(
          (Math.random() - 0.5) * 52,
          7.5 + Math.random() * 9,
          -15 + Math.random() * 165
        );
        scene.add(bg);
        birds.push({
          group: bg,
          leftWing,
          rightWing,
          speed: 9 + Math.random() * 7,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Sculpted Multi-Puff Sunlit Cumulus Clouds
      const clouds: THREE.Group[] = [];
      const cloudMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.92,
          transparent: true,
          opacity: isDark ? 0.2 : 0.93,
        })
      );
      const cloudPuffGeo = trackGeo(new THREE.SphereGeometry(1, 12, 10));
      for (let i = 0; i < 16; i++) {
        const cg = new THREE.Group();
        [
          [0, 0.2, 0, 3.2, 1.8, 2.5],
          [-2.6, -0.25, 0.3, 2.4, 1.4, 2.0],
          [2.7, -0.2, -0.2, 2.5, 1.5, 2.1],
          [-0.9, 0.85, -0.3, 2.1, 1.5, 1.9],
          [1.2, 0.75, 0.4, 1.9, 1.4, 1.8],
        ].forEach(([cx, cy, cz, sx, sy, sz]) => {
          const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
          puff.scale.set(sx, sy, sz);
          puff.position.set(cx, cy, cz);
          cg.add(puff);
        });
        cg.position.set((hash(i * 13.7) - 0.5) * 145, 21 + hash(i * 5.3) * 9, -15 + i * 16);
        scene.add(cg);
        clouds.push(cg);
      }

      /* ============== SCULPTED EUROFIGHTER TYPHOON MODEL (Nose pointing toward +Z) ============== */
      const jet = new THREE.Group();
      scene.add(jet);

      const wingTex = createJetWingTexture();
      const fuselageMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xa7b0ba,
          roughness: 0.38,
          metalness: 0.36,
        })
      );
      const radomeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x76808c,
          roughness: 0.48,
          metalness: 0.25,
        })
      );
      const wingTopMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: wingTex,
          roughness: 0.42,
          metalness: 0.32,
        })
      );
      const darkMetalMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x262f3b,
          roughness: 0.42,
          metalness: 0.78,
        })
      );
      const titaniumNozzleMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x5c534a,
          roughness: 0.36,
          metalness: 0.84,
        })
      );
      const intakeDarkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0b1019, roughness: 0.9 })
      );
      const canopyMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x16202e,
          roughness: 0.08,
          metalness: 0.45,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.86,
        })
      );
      const glowRingMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0xff7b24 })
      );

      // 1. Sleek tapered fuselage (LatheGeometry rotated +PI/2 so +Y becomes +Z nose)
      const fuseProfile: [number, number][] = [
        [0.01, -4.2],
        [0.72, -4.12],
        [0.82, -2.6],
        [0.84, 0.2],
        [0.75, 2.5],
        [0.6, 4.1],
        [0.44, 5.15],
        [0.01, 5.25],
      ];
      const fuseGeo = trackGeo(
        new THREE.LatheGeometry(
          fuseProfile.map(([r, y]) => new THREE.Vector2(r, y)),
          24
        )
      );
      fuseGeo.rotateX(Math.PI / 2);
      // Subtly flatten underside & widen rear twin-engine bay for realistic fighter cross-section
      const fPos = fuseGeo.attributes.position;
      for (let i = 0; i < fPos.count; i++) {
        const fx = fPos.getX(i);
        const fy = fPos.getY(i);
        const fz = fPos.getZ(i);
        const rearFactor = Math.max(0, Math.min(1, (1.5 - fz) / 5.7));
        const widthStretch = 1.0 + rearFactor * 0.24;
        const heightScale = fy < 0 ? 0.72 : 0.86;
        fPos.setXYZ(i, fx * widthStretch, fy * heightScale, fz);
      }
      fuseGeo.computeVertexNormals();
      const bodyMesh = new THREE.Mesh(fuseGeo, fuselageMat);
      bodyMesh.castShadow = true;
      jet.add(bodyMesh);

      // Matte darker-grey sleek radome nosecone tip (z = 5.1..7.0)
      const radomeGeo = trackGeo(new THREE.ConeGeometry(0.45, 1.95, 20));
      radomeGeo.rotateX(Math.PI / 2);
      const radomeMesh = new THREE.Mesh(radomeGeo, radomeMat);
      radomeMesh.scale.set(1.0, 0.82, 1.0);
      radomeMesh.position.set(0, -0.02, 6.08);
      radomeMesh.castShadow = true;
      jet.add(radomeMesh);

      // 2. Continuous Raised Blended Dorsal Avionics Spine (behind canopy -> tail fin root)
      const spineGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 5.3, 12));
      spineGeo.rotateX(Math.PI / 2);
      const spineMesh = new THREE.Mesh(spineGeo, fuselageMat);
      spineMesh.scale.set(1.08, 0.72, 1.0);
      spineMesh.position.set(0, 0.56, -0.75);
      spineMesh.castShadow = true;
      jet.add(spineMesh);

      // 3. Signature Eurofighter Under-Chin Dual-Splitter Air Intake
      const intakeCowl = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.12, 0.44, 2.3)),
        fuselageMat
      );
      intakeCowl.position.set(0, -0.56, 2.15);
      jet.add(intakeCowl);

      const intakeHole = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.98, 0.32, 0.16)),
        intakeDarkMat
      );
      intakeHole.position.set(0, -0.56, 3.26);
      jet.add(intakeHole);

      const intakeSplitter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.36, 0.35)),
        fuselageMat
      );
      intakeSplitter.position.set(0, -0.56, 3.2);
      jet.add(intakeSplitter);

      // 4. Reflective Bubble Canopy + Cockpit Bow + Pilot Silhouette
      const canopyGeo = trackGeo(
        new THREE.SphereGeometry(0.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)
      );
      canopyGeo.scale(0.82, 0.88, 2.75);
      const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
      canopyMesh.position.set(0, 0.46, 2.9);
      jet.add(canopyMesh);

      const canopyFrame = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.4, 0.035, 8, 18, Math.PI)),
        darkMetalMat
      );
      canopyFrame.position.set(0, 0.5, 3.15);
      jet.add(canopyFrame);

      const pilotHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), darkMetalMat);
      pilotHead.position.set(0, 0.65, 3.05);
      jet.add(pilotHead);

      // 5. Cranked Delta Wings + Upper Panel/Roundel Decals + Wingtip ECM Pods + Pylons
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.62, 1.45);
      wingShape.lineTo(2.4, -0.35);
      wingShape.lineTo(5.45, -2.75);
      wingShape.lineTo(5.45, -3.52);
      wingShape.lineTo(0.75, -3.68);
      wingShape.closePath();

      const wingGeo = trackGeo(
        new THREE.ExtrudeGeometry(wingShape, {
          depth: 0.11,
          bevelEnabled: true,
          bevelThickness: 0.035,
          bevelSize: 0.04,
          bevelSegments: 2,
        })
      );
      wingGeo.rotateX(Math.PI / 2);

      // Matching planar-UV upper wing skin so panel seams & roundels display crisply on top
      const wingDecalGeo = trackGeo(new THREE.ShapeGeometry(wingShape));
      const wdPos = wingDecalGeo.attributes.position;
      const wdUvs = new Float32Array(wdPos.count * 2);
      for (let i = 0; i < wdPos.count; i++) {
        const wx = wdPos.getX(i);
        const wy = wdPos.getY(i);
        wdUvs[i * 2] = (wx - 0.62) / (5.45 - 0.62);
        wdUvs[i * 2 + 1] = (wy - -3.68) / (1.45 - -3.68);
      }
      wingDecalGeo.setAttribute('uv', new THREE.BufferAttribute(wdUvs, 2));
      wingDecalGeo.rotateX(Math.PI / 2);

      const podBodyGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 1.75, 10));
      podBodyGeo.rotateX(Math.PI / 2);
      const podCapGeo = trackGeo(new THREE.ConeGeometry(0.105, 0.34, 10));
      podCapGeo.rotateX(Math.PI / 2);
      const pylonGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.22, 1.15));

      const vaporTrails: THREE.Mesh[] = [];
      const vaporGeo = trackGeo(new THREE.ConeGeometry(0.12, 7.5, 8, 1, true));
      vaporGeo.rotateX(-Math.PI / 2);
      vaporGeo.translate(0, 0, -3.75);
      const vaporMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf0f9ff,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(wingGeo, fuselageMat);
        wing.scale.x = side;
        wing.position.set(0, -0.02, 0.35);
        wing.castShadow = true;
        jet.add(wing);

        // Top panel/roundel decal surface (facing +Y)
        const decal = new THREE.Mesh(wingDecalGeo, wingTopMat);
        decal.scale.x = side;
        decal.position.set(0, 0.025, 0.35);
        wingTopMat.side = THREE.DoubleSide;
        jet.add(decal);

        // Iconic Eurofighter bullet-shaped wingtip ECM defensive pod
        const pod = new THREE.Group();
        pod.position.set(side * 5.52, -0.04, -2.7);
        pod.add(new THREE.Mesh(podBodyGeo, fuselageMat));
        const frontCap = new THREE.Mesh(podCapGeo, radomeMat);
        frontCap.position.z = 1.04;
        pod.add(frontCap);
        const rearCap = new THREE.Mesh(podCapGeo, darkMetalMat);
        rearCap.rotation.x = Math.PI;
        rearCap.position.z = -1.04;
        pod.add(rearCap);
        jet.add(pod);

        // Under-wing aerodynamic flap actuators / pylons
        [2.05, 3.55].forEach((px, idx) => {
          const pylon = new THREE.Mesh(pylonGeo, fuselageMat);
          pylon.position.set(side * px, -0.18, -1.65 - idx * 0.55);
          jet.add(pylon);
        });

        // Wingtip condensation vapor ribbon
        const vapor = new THREE.Mesh(vaporGeo, vaporMat);
        vapor.position.set(side * 5.52, -0.04, -3.8);
        jet.add(vapor);
        vaporTrails.push(vapor);
      });

      // 6. Swept Forward Canards (Animated Pitch Trim)
      const canardShape = new THREE.Shape();
      canardShape.moveTo(0, 0.55);
      canardShape.lineTo(1.42, -0.25);
      canardShape.lineTo(1.42, -0.7);
      canardShape.lineTo(0, -0.58);
      canardShape.closePath();

      const canardGeo = trackGeo(
        new THREE.ExtrudeGeometry(canardShape, {
          depth: 0.06,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 1,
        })
      );
      canardGeo.rotateX(Math.PI / 2);

      const canardPivots: THREE.Group[] = [];
      [-1, 1].forEach((side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.56, 0.08, 3.85);
        const blade = new THREE.Mesh(canardGeo, fuselageMat);
        blade.scale.x = side;
        blade.castShadow = true;
        pivot.add(blade);
        jet.add(pivot);
        canardPivots.push(pivot);
      });

      // 7. Authentic Tall Swept Eurofighter Vertical Tail Fin (strictly atop the dorsal spine!)
      const finShape = new THREE.Shape();
      // Before rotateY(PI/2): -X becomes +Z (forward), +X becomes -Z (aft), +Y stays +Y (up)
      finShape.moveTo(-1.85, 0);
      finShape.lineTo(1.35, 2.72);
      finShape.lineTo(2.15, 2.72);
      finShape.lineTo(2.25, 0);
      finShape.closePath();

      const finGeo = trackGeo(
        new THREE.ExtrudeGeometry(finShape, {
          depth: 0.1,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.025,
          bevelSegments: 1,
        })
      );
      finGeo.rotateY(Math.PI / 2);

      const tailFin = new THREE.Mesh(finGeo, fuselageMat);
      tailFin.position.set(-0.05, 0.58, -1.85);
      tailFin.castShadow = true;
      jet.add(tailFin);

      // Top RWR/ECM sensor fairing pod on the tail fin tip
      const tailPodGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.05, 10));
      tailPodGeo.rotateX(Math.PI / 2);
      const tailPod = new THREE.Mesh(tailPodGeo, radomeMat);
      tailPod.position.set(0, 3.28, -3.55);
      jet.add(tailPod);

      // 8. Twin Contoured Exhaust Nozzles + Glowing Combustion Rings + Dual-Layer Afterburners
      const shroudGeo = trackGeo(new THREE.CylinderGeometry(0.4, 0.46, 0.9, 16));
      shroudGeo.rotateX(Math.PI / 2);
      const petalGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 0.72, 16));
      petalGeo.rotateX(Math.PI / 2);
      const innerRingGeo = trackGeo(new THREE.CircleGeometry(0.29, 16));
      innerRingGeo.rotateY(Math.PI); // faces -Z toward chase camera!

      const flameOuterGeo = trackGeo(new THREE.ConeGeometry(0.28, 2.0, 14));
      flameOuterGeo.rotateX(-Math.PI / 2);
      flameOuterGeo.translate(0, 0, -1.0);
      const flameInnerGeo = trackGeo(new THREE.ConeGeometry(0.16, 1.3, 12));
      flameInnerGeo.rotateX(-Math.PI / 2);
      flameInnerGeo.translate(0, 0, -0.65);

      const flameOuterMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const flameInnerMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );

      const flames: THREE.Group[] = [];
      [-0.43, 0.43].forEach((xPos) => {
        const shroud = new THREE.Mesh(shroudGeo, darkMetalMat);
        shroud.position.set(xPos, -0.04, -4.12);
        jet.add(shroud);

        const petals = new THREE.Mesh(petalGeo, titaniumNozzleMat);
        petals.position.set(xPos, -0.04, -4.68);
        jet.add(petals);

        const glowCore = new THREE.Mesh(innerRingGeo, glowRingMat);
        glowCore.position.set(xPos, -0.04, -5.01);
        jet.add(glowCore);

        const plume = new THREE.Group();
        plume.position.set(xPos, -0.04, -5.02);
        plume.add(new THREE.Mesh(flameOuterGeo, flameOuterMat));
        plume.add(new THREE.Mesh(flameInnerGeo, flameInnerMat));
        jet.add(plume);
        flames.push(plume);
      });

      const machRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
        })
      );
      const machRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.4, 2.3, 32)), machRingMat);
      machRing.position.set(0, 0, -1.5);
      jet.add(machRing);

      jet.position.set(0, 5.2, -0.5);
      jet.scale.setScalar(1.24);

      // 3D Milestone Sparks Particle System (Gold, Cyan, Emerald)
      const SPARK_COUNT = 90;
      const sparkPositions = new Float32Array(SPARK_COUNT * 3);
      const sparkVelocities = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
      const sparkColors = new Float32Array(SPARK_COUNT * 3);
      const sparkPalette = [
        new THREE.Color(0xfbbf24),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0x34d399),
      ];
      for (let i = 0; i < SPARK_COUNT; i++) {
        const col = sparkPalette[i % sparkPalette.length];
        sparkColors[i * 3] = col.r;
        sparkColors[i * 3 + 1] = col.g;
        sparkColors[i * 3 + 2] = col.b;
      }
      const sparkGeo = trackGeo(new THREE.BufferGeometry());
      sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
      sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
      const sparkMat = trackMat(
        new THREE.PointsMaterial({
          size: 0.45,
          vertexColors: true,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
      scene.add(sparkPoints);
      let sparkLife = 0;
      let activeSparkCount = 0;

      const triggerSparks = (kind: 'mini' | 'grand') => {
        activeSparkCount = kind === 'grand' ? SPARK_COUNT : 32;
        sparkLife = kind === 'grand' ? 1.0 : 0.65;
        const speedScale = kind === 'grand' ? 18 : 10;
        for (let i = 0; i < SPARK_COUNT; i++) {
          if (i < activeSparkCount) {
            sparkPositions[i * 3] = jet.position.x + (Math.random() - 0.5) * 1.4;
            sparkPositions[i * 3 + 1] = jet.position.y + (Math.random() - 0.5) * 0.8;
            sparkPositions[i * 3 + 2] = jet.position.z - 2.5 + (Math.random() - 0.5) * 1.5;
            const theta = Math.random() * Math.PI * 2;
            const phi = (Math.random() - 0.35) * Math.PI;
            const v = (0.4 + Math.random() * 0.8) * speedScale;
            sparkVelocities[i].set(
              Math.cos(theta) * Math.cos(phi) * v,
              Math.sin(phi) * v + 2.5,
              Math.sin(theta) * Math.cos(phi) * v - 4
            );
          } else {
            sparkPositions[i * 3 + 1] = -999;
          }
        }
        sparkGeo.attributes.position.needsUpdate = true;
      };

      // Dynamic 3D Sky Answer Tags & Dream Sky-Banner
      const tagGroup = new THREE.Group();
      scene.add(tagGroup);
      let lastTagSig = '';

      const dreamCanvas = document.createElement('canvas');
      dreamCanvas.width = 512;
      dreamCanvas.height = 200;
      const dCtx = dreamCanvas.getContext('2d')!;
      const dreamTex = new THREE.CanvasTexture(dreamCanvas);
      const dreamSprite = new THREE.Sprite(
        trackMat(
          new THREE.SpriteMaterial({
            map: dreamTex,
            transparent: true,
            depthWrite: false,
          })
        )
      );
      dreamSprite.scale.set(7.5, 2.9, 1);
      dreamSprite.position.set(-7.5, 7.8, 2);
      scene.add(dreamSprite);

      const syncSkyTags = (darkMode: boolean) => {
        const st = stateRef.current;
        const sig = JSON.stringify({
          cp: st.checkpoint,
          h: st.hobbies,
          l: st.lovedSubjects,
          d: st.hatedSubjects,
          c: st.creators,
          dr: st.dreamText,
          dk: darkMode,
        });
        if (sig === lastTagSig) return;
        lastTagSig = sig;

        while (tagGroup.children.length > 0) {
          const child = tagGroup.children[0] as THREE.Sprite;
          child.material.map?.dispose();
          child.material.dispose();
          tagGroup.remove(child);
        }

        let activeItems: { text: string; color: string }[] = [];
        if (st.checkpoint === 1) {
          activeItems = st.hobbies.map((text) => ({ text, color: '#dc2626' }));
        } else if (st.checkpoint === 2) {
          activeItems = [
            ...st.lovedSubjects.map((text) => ({ text: `♥ ${text}`, color: '#059669' })),
            ...st.hatedSubjects.map((text) => ({ text: `⚡ ${text}`, color: '#d97706' })),
          ];
        } else if (st.checkpoint === 4) {
          activeItems = st.creators.map((text) => ({ text, color: '#059669' }));
        }

        activeItems.slice(0, 6).forEach((item, i) => {
          const sp = makeLabelSprite(item.text, item.color, darkMode);
          const side = i % 2 === 0 ? -1 : 1;
          const row = Math.floor(i / 2);
          sp.position.set(side * 8.2, 8.8 - row * 1.45, 2.5);
          tagGroup.add(sp);
        });

        const dt = st.dreamText.trim();
        dCtx.clearRect(0, 0, 512, 200);
        dreamSprite.visible = st.checkpoint === 3 && Boolean(dt);
        if (dreamSprite.visible) {
          dCtx.fillStyle = darkMode ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)';
          dCtx.strokeStyle = '#d97706';
          dCtx.lineWidth = 6;
          dCtx.beginPath();
          dCtx.moveTo(22, 10);
          dCtx.lineTo(500, 10);
          dCtx.lineTo(482, 174);
          dCtx.lineTo(10, 174);
          dCtx.closePath();
          dCtx.fill();
          dCtx.stroke();

          dCtx.fillStyle = darkMode ? '#fef3c7' : '#0f172a';
          dCtx.font = 'italic 700 26px sans-serif';
          dCtx.textAlign = 'center';
          dCtx.textBaseline = 'middle';
          const words = dt.split(/\s+/);
          const lines: string[] = [];
          let line = '';
          words.forEach((w) => {
            if (line && dCtx.measureText(`${line} ${w}`).width > 420) {
              lines.push(line);
              line = w;
            } else {
              line = line ? `${line} ${w}` : w;
            }
          });
          lines.push(line);
          lines.slice(0, 3).forEach((ln, i) => {
            dCtx.fillText(ln, 256, 92 + (i - (Math.min(lines.length, 3) - 1) / 2) * 34);
          });
        }
        dreamTex.needsUpdate = true;
      };

      const applyTheme = (darkMode: boolean, halloweenMode: boolean) => {
        isDark = darkMode;
        isHalloween = halloweenMode;
        skyTex.dispose();
        skyTex = makeSkyTexture(darkMode, halloweenMode);
        scene.background = skyTex;
        fog.color.setHex(getFogColor(darkMode, halloweenMode));
        hemiLight.color.setHex(halloweenMode ? 0xc084fc : darkMode ? 0x93c5fd : 0xf4f9ff);
        hemiLight.groundColor.setHex(halloweenMode ? 0x27133a : darkMode ? 0x162b1f : 0x2f5428);
        hemiLight.intensity = darkMode ? 0.85 : 1.25;
        sunLight.color.setHex(halloweenMode ? 0xfdba74 : darkMode ? 0xc7d2fe : 0xfff6dc);
        sunLight.intensity = darkMode ? 1.2 : 2.25;
        groundMat.color.setHex(halloweenMode ? 0x5c4b6e : darkMode ? 0x6b8c74 : 0xffffff);
        mountainMat.color.setHex(halloweenMode ? 0x3b1f54 : darkMode ? 0x1e293b : 0x6b8ba4);
        cloudMat.opacity = halloweenMode ? 0.25 : darkMode ? 0.2 : 0.93;
        waterTex.dispose();
        waterTex = createRiverWaterTexture(darkMode || halloweenMode);
        streamMat.map = waterTex;
        streamMat.needsUpdate = true;
        renderer.toneMappingExposure = darkMode ? 1.02 : 1.08;
        syncSkyTags(darkMode);
      };

      const observer = new MutationObserver(() => {
        const nextDark = checkDark();
        const nextHalloween = checkHalloween();
        if (nextDark !== isDark || nextHalloween !== isHalloween) {
          applyTheme(nextDark, nextHalloween);
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      // Smooth Mouse-Hover Steering & Camera Parallax
      const mouse = { x: 0, y: 0 };
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        mouse.x = (e.clientX - rect.left) / rect.width - 0.5;
        mouse.y = (e.clientY - rect.top) / rect.height - 0.5;
      };
      container.addEventListener('pointermove', onPointerMove);

      syncSkyTags(isDark);

      const clock = new THREE.Clock();
      let frameId = 0;

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();
        const st = stateRef.current;

        syncSkyTags(isDark);

        boostRef.current = Math.max(0, boostRef.current - dt * 1.1);
        const revFactor = st.checkpoint === 3 ? st.farFetchedLevel / 10 : 0.2;

        // Progressive speed increase per completed step!
        const speed = 22 + st.completedCount * 12 + boostRef.current * 24 + revFactor * 10;

        // Seamless endless scrolling of Highland Valley Chunks (terrain + river + 260 trees + banks)
        for (let i = 0; i < valleyChunks.length; i++) {
          const chunk = valleyChunks[i];
          chunk.position.z -= speed * dt;
          if (chunk.position.z <= -50 - LOOP_LEN) {
            chunk.position.z += LOOP_LEN * 2;
          }
        }

        // Flowing shimmering river water current animation
        waterTex.offset.y -= dt * (0.55 + speed * 0.015);

        // Scroll Riverside Wildlife locked cleanly to the scrolling riverbanks
        wildlife.forEach((w) => {
          w.group.position.z -= speed * dt;
          if (w.group.position.z < -30) {
            w.group.position.z += LOOP_LEN;
          }
          const localZ =
            (((w.group.position.z - valleyChunks[0].position.z) % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
          const bankX = streamCenterX(localZ) + w.sideOffset;
          const baseGroundY = terrainHeight(bankX, localZ);
          w.group.position.x = bankX;
          if (w.kind === 'rabbit') {
            w.group.position.y = baseGroundY + Math.abs(Math.sin(elapsed * 6 + w.phase)) * 0.32;
          } else {
            w.group.position.y = baseGroundY + Math.abs(Math.sin(elapsed * 2.8 + w.phase)) * 0.07;
          }
        });

        clouds.forEach((c) => {
          c.position.z -= speed * 0.28 * dt;
          if (c.position.z < -35) c.position.z += 256;
        });

        birds.forEach((b) => {
          b.group.position.z -= (speed * 0.42 + b.speed * 0.3) * dt;
          b.group.position.x += Math.sin(elapsed * 0.8 + b.phase) * 0.024;
          const flap = Math.sin(elapsed * 10.5 + b.phase) * 0.48;
          b.leftWing.rotation.z = flap;
          b.rightWing.rotation.z = -flap;
          if (b.group.position.z < -30) {
            b.group.position.z = 140;
            b.group.position.x = (Math.random() - 0.5) * 52;
          }
        });

        // Milestone Sparks Burst & Update
        if (sparkRequestRef.current !== 'none') {
          triggerSparks(sparkRequestRef.current);
          sparkRequestRef.current = 'none';
        }
        if (sparkLife > 0) {
          sparkLife = Math.max(0, sparkLife - dt * 0.55);
          sparkMat.opacity = Math.min(1, sparkLife * 1.4);
          for (let i = 0; i < activeSparkCount; i++) {
            sparkVelocities[i].y -= 6.5 * dt;
            sparkPositions[i * 3] += sparkVelocities[i].x * dt;
            sparkPositions[i * 3 + 1] += sparkVelocities[i].y * dt;
            sparkPositions[i * 3 + 2] += sparkVelocities[i].z * dt;
          }
          sparkGeo.attributes.position.needsUpdate = true;
        } else {
          sparkMat.opacity = 0;
        }

        // Completion Barrel Roll + Mach Ring
        let rollAngle = 0;
        if (victoryRollRef.current > 0) {
          victoryRollRef.current = Math.max(0, victoryRollRef.current - dt * 0.55);
          const progress = 1 - victoryRollRef.current;
          rollAngle = progress * Math.PI * 2;
          machRingMat.opacity = Math.sin(progress * Math.PI) * 0.85;
          machRing.scale.setScalar(1 + progress * 3.5);
        } else {
          machRingMat.opacity = 0;
        }

        // Smooth Mouse-Hover Steering, Banking & Dynamic Eurofighter Canard Trim
        const targetX = -mouse.x * 3.8 + Math.sin(elapsed * 0.9) * 0.45;
        const targetY = 5.2 - mouse.y * 1.4 + Math.sin(elapsed * 1.3) * 0.28;
        jet.position.x = THREE.MathUtils.lerp(jet.position.x, targetX, 0.07);
        jet.position.y = THREE.MathUtils.lerp(jet.position.y, targetY, 0.07);

        const targetBank = -(targetX - jet.position.x) * 0.45 + Math.sin(elapsed * 0.9) * 0.12;
        const targetPitch = (targetY - jet.position.y) * 0.2;
        jet.rotation.z =
          rollAngle + THREE.MathUtils.lerp(jet.rotation.z - rollAngle, targetBank, 0.08);
        jet.rotation.x = THREE.MathUtils.lerp(jet.rotation.x, targetPitch, 0.08);

        // Subtle dynamic canard pitch trim reacting to climb/dive
        const canardTrim = THREE.MathUtils.clamp(-targetPitch * 1.4, -0.22, 0.22);
        canardPivots.forEach((p) => {
          p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, canardTrim, 0.12);
        });

        // Pulsing twin afterburner plumes & banking-reactive wingtip condensation vapor
        const plumeBoost = 0.85 + st.completedCount * 0.16 + boostRef.current * 0.72;
        flames.forEach((flame, idx) => {
          const s = plumeBoost + Math.sin(elapsed * 38 + idx * 2.1) * 0.18;
          flame.scale.set(1, 1, s);
        });

        const bankIntensity = Math.min(1, Math.abs(targetBank) * 1.4 + boostRef.current * 0.5);
        vaporMat.opacity = 0.1 + bankIntensity * 0.22;
        vaporTrails.forEach((vt) => {
          vt.scale.z = 0.7 + bankIntensity * 0.6;
        });

        // Smooth OrbitControls anchored to the jet (locked orbit radius prevents shrinking)
        controls.target.set(
          jet.position.x * 0.35,
          jet.position.y - 0.15,
          jet.position.z
        );
        controls.update();

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        container.removeEventListener('pointermove', onPointerMove);
        controls.dispose();
        skyTex.dispose();
        waterTex.dispose();
        wingTex.dispose();
        dreamTex.dispose();
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      };
    },
    []
  );

  if (reducedMotion) {
    const storyNodes: TreeNodeItem[] = [
      {
        id: 'story-hobbies',
        meta: 'Checkpoint 1',
        title: 'Hobbies & Sparks',
        subtitle:
          hobbies.length > 0
            ? 'Activities that give you energy.'
            : 'Add your favorite hobbies below.',
        badge: `${hobbies.length} added`,
        badgeTone: hobbies.length > 0 ? 'emerald' : 'slate',
        dotColor: checkpoint === 1 ? '#14b8a6' : '#10b981',
        chips: hobbies.slice(0, 6),
        highlighted: checkpoint === 1,
      },
      {
        id: 'story-subjects',
        meta: 'Checkpoint 2',
        title: 'School Subjects',
        subtitle: `${lovedSubjects.length} loved · ${hatedSubjects.length} challenging`,
        badge: lovedSubjects.length > 0 ? 'Mapped' : 'Up Next',
        badgeTone: lovedSubjects.length > 0 ? 'cyan' : 'slate',
        dotColor: checkpoint === 2 ? '#14b8a6' : '#06b6d4',
        chips: lovedSubjects.slice(0, 6),
        highlighted: checkpoint === 2,
      },
      {
        id: 'story-dream',
        meta: 'Checkpoint 3',
        title: 'Wildest Dream',
        subtitle: dreamText.trim()
          ? dreamText.trim()
          : 'Share a bold future dream below.',
        badge: dreamText.trim() ? 'Dream Set' : 'Open',
        badgeTone: dreamText.trim() ? 'amber' : 'slate',
        dotColor: checkpoint === 3 ? '#14b8a6' : '#f59e0b',
        highlighted: checkpoint === 3,
      },
      {
        id: 'story-creators',
        meta: 'Checkpoint 4',
        title: 'Role Models & Creators',
        subtitle:
          creators.length > 0
            ? 'People whose work inspires your path.'
            : 'Add people you admire below.',
        badge: `${creators.length} listed`,
        badgeTone: creators.length > 0 ? 'teal' : 'slate',
        dotColor: checkpoint === 4 ? '#14b8a6' : '#8b5cf6',
        chips: creators.slice(0, 5),
        highlighted: checkpoint === 4,
      },
    ];

    return (
      <InteractiveTree2D
        rootTitle={`Sky Quest Story Tree · Checkpoint ${checkpoint}/4`}
        rootSubtitle="2D Story Map — adapts live as you fill in your story"
        rootBadge={`${completedCount}/4 Complete`}
        rootIcon={<Compass className="h-5 w-5" />}
        nodes={storyNodes}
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
