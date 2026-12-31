import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass } from 'lucide-react';
import type {
  AeroOwlAppearance,
  CompanionCosmeticId,
} from '../../../shared/types/ecr';
import {
  getAeroOwlPaletteKey,
  resolveAeroOwlColors,
} from '../../../shared/game/aeroOwlPalette';
import { readThemePalette } from '../../../shared/theme/readThemePalette';
import { createOwlBySpecies } from '../../../features/character/three/characterHubOwl';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';
import { DISCOVERY_STEP1_LIMITS } from '../../../features/discovery/discoveryLimits';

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
  owlAppearance?: AeroOwlAppearance;
  equippedCosmetic?: CompanionCosmeticId;
  reducedMotion?: boolean;
  introZoomState?: 'hold' | 'play' | 'idle';
  className?: string;
}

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
    g.addColorStop(0.55, '#0f2340');
    g.addColorStop(1, '#1e3a5f');
  } else {
    g.addColorStop(0, '#4ea3e0');
    g.addColorStop(0.45, '#89cbf2');
    g.addColorStop(0.82, '#cfeafa');
    g.addColorStop(1, '#f4f8e8');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getFogColor(isDark: boolean, isHalloween: boolean): number {
  return isHalloween ? 0x291544 : isDark ? 0x10233d : 0xd5ebf7;
}

/** Seamless shimmering turquoise Alpine river water texture. */
function createRiverWaterTexture(isDark: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  if (isDark) {
    grad.addColorStop(0, '#0e4c6b');
    grad.addColorStop(0.25, '#1986a8');
    grad.addColorStop(0.5, '#28a9c7');
    grad.addColorStop(0.75, '#1986a8');
    grad.addColorStop(1, '#0e4c6b');
  } else {
    grad.addColorStop(0, '#62c4cc');
    grad.addColorStop(0.22, '#35a9b8');
    grad.addColorStop(0.5, '#5ad0d8');
    grad.addColorStop(0.78, '#35a9b8');
    grad.addColorStop(1, '#62c4cc');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Flowing whitewater foam streaks & sparkles
  for (let i = 0; i < 420; i++) {
    const x = hash(i * 19.3) * 512;
    const y = hash(i * 31.7) * 512;
    const len = 18 + hash(i * 7.9) * 52;
    const w = 1.5 + hash(i * 13.1) * 3.5;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(255,255,255,0.68)'
        : i % 2 === 0
        ? 'rgba(224,250,255,0.34)'
        : 'rgba(14,116,144,0.22)';
    ctx.fillRect(x, y, w, len);
  }
  // White bank foam edges
  const edgeL = ctx.createLinearGradient(0, 0, 48, 0);
  edgeL.addColorStop(0, 'rgba(255,255,255,0.62)');
  edgeL.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = edgeL;
  ctx.fillRect(0, 0, 48, 512);
  const edgeR = ctx.createLinearGradient(512, 0, 464, 0);
  edgeR.addColorStop(0, 'rgba(255,255,255,0.62)');
  edgeR.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = edgeR;
  ctx.fillRect(464, 0, 48, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLabelSprite(text: string, color: string, isDark: boolean): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 84;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(8, 10, 304, 64, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 22), 160, 42);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(4.5, 1.18, 1);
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
  owlAppearance,
  equippedCosmetic = 'default',
  reducedMotion = false,
  introZoomState = 'play',
  className = 'h-full w-full',
}) => {
  const introZoomStateRef = useRef<'hold' | 'play' | 'idle'>(introZoomState);
  introZoomStateRef.current = introZoomState;
  const stateRef = useRef({
    checkpoint,
    completedCount,
    allCompleted,
    celebratingFinish,
    hobbies,
    lovedSubjects,
    hatedSubjects,
    dreamText,
    farFetchedLevel,
    creators,
    owlAppearance,
    equippedCosmetic,
  });

  stateRef.current = {
    checkpoint,
    completedCount,
    allCompleted,
    celebratingFinish,
    hobbies,
    lovedSubjects,
    hatedSubjects,
    dreamText,
    farFetchedLevel,
    creators,
    owlAppearance,
    equippedCosmetic,
  };

  const boostRef = useRef(0);
  const sparkRequestRef = useRef<'none' | 'small' | 'big'>('none');
  const victoryRollRef = useRef(0);
  const prevBoostKeyRef = useRef(boostKey);
  const prevFinishRef = useRef(celebratingFinish);
  const prevAllCompletedRef = useRef(allCompleted);

  useEffect(() => {
    if (boostKey !== prevBoostKeyRef.current) {
      prevBoostKeyRef.current = boostKey;
      boostRef.current = 1.0;
      sparkRequestRef.current = 'small';
    }
  }, [boostKey]);

  useEffect(() => {
    if (
      (celebratingFinish && !prevFinishRef.current) ||
      (allCompleted && !prevAllCompletedRef.current)
    ) {
      victoryRollRef.current = 1.0;
      boostRef.current = 1.4;
      sparkRequestRef.current = 'big';
    }
    prevFinishRef.current = celebratingFinish;
    prevAllCompletedRef.current = allCompleted;
  }, [celebratingFinish, allCompleted]);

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

      const checkDark = () => document.documentElement.classList.contains('dark');
      const checkHalloween = () =>
        document.documentElement.getAttribute('data-theme') === 'halloween';

      let isDark = checkDark();
      let isHalloween = checkHalloween();
      let palette = readThemePalette();

      let skyTex = makeSkyTexture(isDark, isHalloween);
      scene.background = skyTex;
      const fog = new THREE.FogExp2(getFogColor(isDark, isHalloween), 0.0052);
      scene.fog = fog;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.04 : 1.1;

      const hemiLight = new THREE.HemisphereLight(
        isHalloween ? 0xc084fc : isDark ? 0x93c5fd : 0xf4f9ff,
        isHalloween ? 0x27133a : isDark ? 0x162b1f : 0x3f6b36,
        isDark ? 0.92 : 1.32
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        isHalloween ? 0xfdba74 : isDark ? 0xc7d2fe : 0xfff6dc,
        isDark ? 1.25 : 2.15
      );
      sunLight.position.set(42, 68, -28);
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, isDark ? 0.9 : 0.45);
      rimLight.position.set(-40, 28, -45);
      scene.add(rimLight);

      // Chase camera behind the owl facing +Z down the Alpine river valley
      // Holds close behind the soaring owl during loader, then smoothly zooms out over 2.6s as clouds part
      camera.fov = 50;
      camera.near = 0.8;
      camera.far = 480;
      camera.updateProjectionMatrix();

      const INTRO_CAM_START = new THREE.Vector3(0.65, 5.45, -2.5);
      const INTRO_CAM_END = new THREE.Vector3(0, 7.2, -10.5);
      const INTRO_TARGET_START = new THREE.Vector3(0, 5.15, 1.5);
      const INTRO_TARGET_END = new THREE.Vector3(0, 5.2, 2);
      const INTRO_ZOOM_DURATION = 2.6;
      let introZoomElapsed = 0;
      let introZoomActive = introZoomStateRef.current !== 'idle';
      let introZoomCancelled = false;

      camera.position.copy(introZoomActive ? INTRO_CAM_START : INTRO_CAM_END);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.minPolarAngle = 0.45;
      controls.maxPolarAngle = 1.46;
      controls.target.copy(introZoomActive ? INTRO_TARGET_START : INTRO_TARGET_END);
      controls.update();

      const cancelIntroZoom = () => {
        introZoomActive = false;
        introZoomCancelled = true;
      };
      controls.addEventListener('start', cancelIntroZoom);

      // ==================== ENDLESS ALPINE RIVER VALLEY ====================
      const LOOP_LEN = 180;
      const streamCenterX = (z: number) =>
        Math.sin((z / LOOP_LEN) * Math.PI * 2) * 5.2 +
        Math.sin((z / LOOP_LEN) * Math.PI * 4) * 1.6;
      const streamHalfWidth = (z: number) =>
        4.4 + Math.sin((z / LOOP_LEN) * Math.PI * 2 + 1.1) * 0.85;

      const terrainHeight = (x: number, z: number): number => {
        const sx = streamCenterX(z);
        const hw = streamHalfWidth(z);
        const d = Math.abs(x - sx) - hw;
        if (d < 0) return -1.85;
        const bankRise = Math.min(1, d / 2.2) * 1.15;
        const slope = Math.pow(Math.max(0, d - 1.5), 1.32) * 0.14;
        const rolling =
          Math.sin(x * 0.08 + z * 0.05) * 0.65 +
          Math.cos(z * 0.09 - x * 0.06) * 0.45;
        return -1.0 + bankRise + slope + rolling * Math.min(1, d / 8);
      };

      const groundMat = trackMat(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          flatShading: true,
          roughness: 0.92,
        })
      );

      const buildTerrainGeo = () => {
        const geo = trackGeo(new THREE.PlaneGeometry(176, LOOP_LEN, 56, 52));
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0, LOOP_LEN / 2);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        const colors = new Float32Array(pos.count * 3);
        const tmpCol = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const y = terrainHeight(x, z);
          pos.setY(i, y);

          const distBank = Math.abs(x - streamCenterX(z)) - streamHalfWidth(z);
          if (distBank < 0.2) {
            tmpCol.setHex(0x8c7d65);
          } else if (distBank < 1.8) {
            tmpCol.setHex(0x8da05c);
          } else if (y > 9) {
            tmpCol.setHex(0x6d8e47);
          } else {
            tmpCol.setHex(i % 3 === 0 ? 0x5c8e3c : 0x6fa148);
          }
          colors[i * 3] = tmpCol.r;
          colors[i * 3 + 1] = tmpCol.g;
          colors[i * 3 + 2] = tmpCol.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        return geo;
      };
      const terrainGeo = buildTerrainGeo();

      const buildRiverRibbonGeo = () => {
        const segZ = 56;
        const positions = new Float32Array((segZ + 1) * 2 * 3);
        const uvs = new Float32Array((segZ + 1) * 2 * 2);
        const indices: number[] = [];
        for (let i = 0; i <= segZ; i++) {
          const z = (i / segZ) * LOOP_LEN;
          const cx = streamCenterX(z);
          const hw = streamHalfWidth(z) + 0.7;
          const v = i / segZ;
          positions[i * 6] = cx - hw;
          positions[i * 6 + 1] = -0.92;
          positions[i * 6 + 2] = z;
          positions[i * 6 + 3] = cx + hw;
          positions[i * 6 + 4] = -0.92;
          positions[i * 6 + 5] = z;

          uvs[i * 4] = 0;
          uvs[i * 4 + 1] = v;
          uvs[i * 4 + 2] = 1;
          uvs[i * 4 + 3] = v;

          if (i < segZ) {
            const b = i * 2;
            indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
          }
        }
        const geo = trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
      };

      let waterTex = createRiverWaterTexture(isDark || isHalloween);
      const riverGeo = buildRiverRibbonGeo();
      const streamMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: waterTex,
          roughness: 0.34,
          metalness: 0.08,
          emissive: 0x0e7490,
          emissiveIntensity: isDark ? 0.35 : 0.14,
        })
      );

      // Shared Low-Poly Faceted Vegetation Materials (matching reference screenshot!)
      const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3d28, flatShading: true, roughness: 0.92 }));
      const pineDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26592f, flatShading: true, roughness: 0.88 }));
      const pineMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x357536, flatShading: true, roughness: 0.86 }));
      const leafGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a332, flatShading: true, roughness: 0.84 }));
      const leafGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xca9c2c, flatShading: true, roughness: 0.84 }));
      const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c8791, flatShading: true, roughness: 0.9 }));
      const flowerMats = [0xf472b6, 0xfef08a, 0xffffff, 0xc084fc].map((c) =>
        trackMat(new THREE.MeshBasicMaterial({ color: c }))
      );

      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 6));
      const coneGeo1 = trackGeo(new THREE.ConeGeometry(1.75, 2.5, 7));
      const coneGeo2 = trackGeo(new THREE.ConeGeometry(1.42, 2.3, 7));
      const coneGeo3 = trackGeo(new THREE.ConeGeometry(1.05, 2.0, 7));
      const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.45, 0));
      const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.9, 0));
      const flowerGeo = trackGeo(new THREE.SphereGeometry(0.18, 5, 4));
      const shrubGeo = trackGeo(new THREE.DodecahedronGeometry(0.75, 0));

      const buildValleyChunk = (seedOffset: number) => {
        const chunk = new THREE.Group();
        const terrain = new THREE.Mesh(terrainGeo, groundMat);
        terrain.receiveShadow = true;
        chunk.add(terrain);

        const river = new THREE.Mesh(riverGeo, streamMat);
        river.receiveShadow = true;
        chunk.add(river);

        // 135 Faceted Alpine Pines & Green/Golden Broadleaf Trees per chunk
        for (let i = 0; i < 135; i++) {
          const s = seedOffset * 1000 + i * 17.3;
          const z = hash(s + 1) * LOOP_LEN;
          const sx = streamCenterX(z);
          const hw = streamHalfWidth(z);
          const side = i % 2 === 0 ? 1 : -1;
          const dist = hw + 2.6 + Math.pow(hash(s + 2), 0.72) * 58;
          const x = sx + side * dist;
          const y = terrainHeight(x, z);

          const tree = new THREE.Group();
          const scale = 0.85 + hash(s + 3) * 1.15;
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 0.7;
          tree.add(trunk);

          const kindRoll = hash(s + 4);
          if (kindRoll < 0.72) {
            // Tiered faceted Alpine pine
            const pMat = i % 2 === 0 ? pineDarkMat : pineMidMat;
            const c1 = new THREE.Mesh(coneGeo1, pMat);
            c1.position.y = 2.05;
            c1.rotation.y = hash(s + 5) * 3;
            tree.add(c1);
            const c2 = new THREE.Mesh(coneGeo2, pMat);
            c2.position.y = 3.5;
            c2.rotation.y = hash(s + 6) * 3;
            tree.add(c2);
            const c3 = new THREE.Mesh(coneGeo3, pMat);
            c3.position.y = 4.75;
            tree.add(c3);
          } else {
            // Faceted broadleaf tree (bright spring green or golden autumn!)
            const lMat = kindRoll > 0.89 ? leafGoldMat : leafGreenMat;
            const crown = new THREE.Mesh(crownGeo, lMat);
            crown.scale.set(1.12, 0.92, 1.05);
            crown.position.y = 2.45;
            crown.rotation.set(hash(s + 7) * 0.4, hash(s + 8) * 3, 0);
            tree.add(crown);
          }
          tree.scale.setScalar(scale);
          tree.position.set(x, y - 0.14, z);
          chunk.add(tree);
        }

        // Faceted mossy valley boulders + whitewater rocks poking out of the river
        for (let i = 0; i < 42; i++) {
          const s = seedOffset * 2000 + i * 29.1;
          const z = hash(s + 1) * LOOP_LEN;
          const sx = streamCenterX(z);
          const hw = streamHalfWidth(z);
          const inRiver = i < 10;
          const x = inRiver
            ? sx + (hash(s + 2) - 0.5) * (hw * 1.4)
            : sx + (i % 2 === 0 ? 1 : -1) * (hw + 1.2 + hash(s + 2) * 18);
          const y = inRiver ? -0.9 : terrainHeight(x, z);

          const rock = new THREE.Mesh(boulderGeo, rockMat);
          const sc = inRiver ? 0.55 + hash(s + 3) * 0.45 : 0.75 + hash(s + 3) * 1.2;
          rock.scale.set(sc * 1.25, sc * 0.7, sc);
          rock.rotation.set(hash(s + 4) * 3, hash(s + 5) * 3, 0);
          rock.position.set(x, y, z);
          chunk.add(rock);
        }

        // Low-poly meadow shrubs & colorful wildflower clusters (pink, yellow, white, lavender)
        for (let i = 0; i < 72; i++) {
          const s = seedOffset * 3000 + i * 41.7;
          const z = hash(s + 1) * LOOP_LEN;
          const sx = streamCenterX(z);
          const hw = streamHalfWidth(z);
          const side = i % 2 === 0 ? 1 : -1;
          const x = sx + side * (hw + 1.6 + hash(s + 2) * 26);
          const y = terrainHeight(x, z);

          if (i % 3 === 0) {
            const shrub = new THREE.Mesh(shrubGeo, i % 6 === 0 ? leafGreenMat : pineMidMat);
            shrub.scale.set(1.1, 0.55, 1.0);
            shrub.position.set(x, y + 0.15, z);
            chunk.add(shrub);
          } else {
            const fm = flowerMats[i % flowerMats.length];
            for (let b = 0; b < 3; b++) {
              const bloom = new THREE.Mesh(flowerGeo, fm);
              bloom.position.set(
                x + (hash(s + b * 3) - 0.5) * 1.1,
                y + 0.14,
                z + (hash(s + b * 5) - 0.5) * 1.1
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

      // Snow-Capped Distant Alpine Mountain Peaks!
      const mountainMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isHalloween ? 0x3b1f54 : isDark ? 0x1e293b : 0x7b95ad,
          roughness: 0.94,
          flatShading: true,
        })
      );
      const snowCapMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isHalloween ? 0x9b7eb8 : isDark ? 0x64748b : 0xf8fafc,
          roughness: 0.85,
          flatShading: true,
        })
      );
      const mountainGroup = new THREE.Group();
      for (let i = 0; i < 18; i++) {
        const px = -230 + i * 27 + (hash(i * 11.3) - 0.5) * 12;
        const h = 34 + hash(i * 17.7) * 40;
        const r = 24 + hash(i * 7.1) * 18;
        const peak = new THREE.Group();
        const body = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 6)), mountainMat);
        body.position.y = h * 0.5;
        peak.add(body);
        const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r * 0.42, h * 0.4, 6)), snowCapMat);
        cap.position.y = h * 0.8;
        peak.add(cap);
        peak.position.set(px, -4, 235 + (i % 2) * 32);
        mountainGroup.add(peak);
      }
      scene.add(mountainGroup);

      // Sunlit Cumulus Clouds
      const clouds: THREE.Group[] = [];
      const cloudMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.92,
          transparent: true,
          opacity: isDark ? 0.25 : 0.93,
        })
      );
      const cloudPuffGeo = trackGeo(new THREE.SphereGeometry(1, 12, 10));
      for (let i = 0; i < 14; i++) {
        const cg = new THREE.Group();
        [
          [0, 0.2, 0, 3.2, 1.8, 2.5],
          [-2.6, -0.25, 0.3, 2.4, 1.4, 2.0],
          [2.7, -0.2, -0.2, 2.5, 1.5, 2.1],
          [-0.9, 0.85, -0.3, 2.1, 1.5, 1.9],
        ].forEach(([cx, cy, cz, sx, sy, sz]) => {
          const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
          puff.scale.set(sx, sy, sz);
          puff.position.set(cx, cy, cz);
          cg.add(puff);
        });
        cg.position.set((hash(i * 13.7) - 0.5) * 145, 24 + hash(i * 5.3) * 10, -15 + i * 18);
        scene.add(cg);
        clouds.push(cg);
      }

      // Soaring valley swallows/hawks in background sky
      const birdMat = trackMat(
        new THREE.MeshBasicMaterial({ color: isDark ? 0xcbd5e1 : 0x334155, side: THREE.DoubleSide })
      );
      const birdWingGeo = trackGeo(new THREE.PlaneGeometry(0.95, 0.22));
      const birds: { group: THREE.Group; lw: THREE.Mesh; rw: THREE.Mesh; phase: number; speed: number }[] = [];
      for (let i = 0; i < 12; i++) {
        const bg = new THREE.Group();
        const lw = new THREE.Mesh(birdWingGeo, birdMat);
        lw.position.x = -0.45;
        const rw = new THREE.Mesh(birdWingGeo, birdMat);
        rw.position.x = 0.45;
        bg.add(lw, rw);
        bg.position.set((hash(i * 9.1) - 0.5) * 56, 11 + hash(i * 3.7) * 9, 10 + i * 14);
        scene.add(bg);
        birds.push({ group: bg, lw, rw, phase: i * 1.1, speed: 8 + hash(i * 2.3) * 6 });
      }

      // ==================== 1:1 ROBOTIC OWL (GREAT HORNED OR BARN OWL!) ====================
      const owlAnchor = new THREE.Group();
      owlAnchor.position.set(0, 5.2, 2);
      scene.add(owlAnchor);

      let currentSpecies = stateRef.current.owlAppearance?.species ?? 'great_horned';
      let owl = createOwlBySpecies(currentSpecies);
      owl.object.scale.setScalar(1.55);
      owl.setMode('fly');
      owlAnchor.add(owl.object);

      let currentCosmetic = stateRef.current.equippedCosmetic ?? 'default';
      let currentNatural = Boolean(stateRef.current.owlAppearance?.naturalMode);
      owl.setCosmetic(currentCosmetic);
      owl.setNatural(currentNatural);
      owl.setModuleStyle?.(stateRef.current.owlAppearance?.moduleStyle ?? 'standard');
      owl.setWingPattern?.(
        stateRef.current.owlAppearance?.wingPattern ??
          (currentSpecies === 'barn_owl' ? 'minimal' : 'barred')
      );
      owl.setThemeLighting(isHalloween ? 'halloween' : isDark ? 'dark' : 'light');

      // Glowing cyan wingtip servo orbs (just like the reference screenshot!)
      const tipOrbGeo = trackGeo(new THREE.SphereGeometry(0.18, 12, 10));
      const tipOrbMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.92 })
      );
      const leftTipOrb = new THREE.Mesh(tipOrbGeo, tipOrbMat);
      const rightTipOrb = new THREE.Mesh(tipOrbGeo, tipOrbMat);
      scene.add(leftTipOrb, rightTipOrb);

      // Sweeping translucent white-cyan wingtip vapor contrails
      const TRAIL_SEGS = 26;
      const makeContrail = (hex: string) => {
        const positions = new Float32Array(TRAIL_SEGS * 3);
        const geo = trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = trackMat(
          new THREE.LineBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0.65,
            depthWrite: false,
          })
        );
        const line = new THREE.Line(geo, mat);
        line.frustumCulled = false;
        scene.add(line);
        return { geo, mat, positions };
      };
      const leftTrail = makeContrail('#e0f7ff');
      const rightTrail = makeContrail('#e0f7ff');
      let lastOwlKey = '';

      const syncOwlCustomization = (force = false) => {
        const app = stateRef.current.owlAppearance;
        const wantNatural = Boolean(app?.naturalMode);
        const resolved = resolveAeroOwlColors(app, palette);
        const key = getAeroOwlPaletteKey(resolved, wantNatural, app);
        if (!force && key === lastOwlKey) return;
        lastOwlKey = key;

        owl.setModuleStyle?.(app?.moduleStyle ?? 'standard');
        owl.setWingPattern?.(
          app?.wingPattern ?? (currentSpecies === 'barn_owl' ? 'minimal' : 'barred')
        );
        if (wantNatural !== currentNatural || force) {
          currentNatural = wantNatural;
          owl.setNatural(currentNatural);
        }
        if (!currentNatural) {
          owl.setCustomPalette({
            body: resolved.body,
            wingtips: resolved.wingtips,
            accent: resolved.accent,
            coreGlow: resolved.coreGlow,
          });
        }
        const glowCol = currentNatural ? '#fde68a' : resolved.coreGlow;
        tipOrbMat.color.set(glowCol);
        leftTrail.mat.color.set(currentNatural ? '#fff7e6' : '#e0f7ff');
        rightTrail.mat.color.set(currentNatural ? '#fff7e6' : '#e0f7ff');
      };
      syncOwlCustomization(true);

      // ==================== SURPRISE EFFECTS: POLLEN/FIREFLIES, RIVER SPRAY & SPARK BURST ====================
      // Drifting golden sunlit pollen motes (day) / glowing fireflies (Dark & Halloween!)
      const MOTE_COUNT = 85;
      const motePos = new Float32Array(MOTE_COUNT * 3);
      for (let i = 0; i < MOTE_COUNT; i++) {
        motePos[i * 3] = (hash(i * 11.7) - 0.5) * 42;
        motePos[i * 3 + 1] = 0.5 + hash(i * 7.3) * 11;
        motePos[i * 3 + 2] = -6 + hash(i * 5.9) * 65;
      }
      const moteGeo = trackGeo(new THREE.BufferGeometry());
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = trackMat(
        new THREE.PointsMaterial({
          color: isDark ? 0xfef08a : 0xfff8c5,
          size: isDark ? 0.36 : 0.24,
          transparent: true,
          opacity: isDark ? 0.85 : 0.6,
          depthWrite: false,
        })
      );
      const motes = new THREE.Points(moteGeo, moteMat);
      scene.add(motes);

      // Sparkling river spray droplets kicking up beneath the owl
      const SPRAY_COUNT = 36;
      const sprayPos = new Float32Array(SPRAY_COUNT * 3);
      const sprayLife = new Float32Array(SPRAY_COUNT);
      for (let i = 0; i < SPRAY_COUNT; i++) {
        sprayPos[i * 3 + 1] = -999;
        sprayLife[i] = hash(i * 3.1);
      }
      const sprayGeo = trackGeo(new THREE.BufferGeometry());
      sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
      const sprayMat = trackMat(
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.32,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        })
      );
      scene.add(new THREE.Points(sprayGeo, sprayMat));

      // Celebration & Checkpoint Spark Burst
      const SPARK_COUNT = 80;
      const sparkPositions = new Float32Array(SPARK_COUNT * 3);
      const sparkVels: THREE.Vector3[] = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
      const sparkGeo = trackGeo(new THREE.BufferGeometry());
      sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
      const sparkMat = trackMat(
        new THREE.PointsMaterial({
          color: 0xfbbf24,
          size: 0.42,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      scene.add(new THREE.Points(sparkGeo, sparkMat));
      let sparkTimer = 0;

      const triggerSparks = (kind: 'small' | 'big') => {
        const count = kind === 'big' ? SPARK_COUNT : 36;
        const spd = kind === 'big' ? 14 : 8;
        sparkTimer = kind === 'big' ? 1.4 : 0.9;
        for (let i = 0; i < SPARK_COUNT; i++) {
          if (i < count) {
            sparkPositions[i * 3] = owlAnchor.position.x + (Math.random() - 0.5) * 1.6;
            sparkPositions[i * 3 + 1] = owlAnchor.position.y + (Math.random() - 0.5) * 1.0;
            sparkPositions[i * 3 + 2] = owlAnchor.position.z - 0.6;
            const a = Math.random() * Math.PI * 2;
            const p = (Math.random() - 0.3) * Math.PI;
            sparkVels[i].set(
              Math.cos(a) * Math.cos(p) * spd,
              Math.sin(p) * spd + 3,
              Math.sin(a) * Math.cos(p) * spd - 4
            );
          } else {
            sparkPositions[i * 3 + 1] = -999;
          }
        }
        (sparkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      // Celebration glowing ring expanding behind the owl
      const machRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const machRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.4, 1.85, 32)),
        machRingMat
      );
      machRing.position.set(0, 5.2, 1.0);
      scene.add(machRing);

      // Dynamic Sky Answer Tags & Dream Banner
      const tagGroup = new THREE.Group();
      scene.add(tagGroup);
      let lastTagSig = '';

      const dreamCanvas = document.createElement('canvas');
      dreamCanvas.width = 512;
      dreamCanvas.height = 200;
      const dCtx = dreamCanvas.getContext('2d')!;
      const dreamTex = new THREE.CanvasTexture(dreamCanvas);
      const dreamSprite = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: dreamTex, transparent: true, depthWrite: false }))
      );
      dreamSprite.scale.set(7.5, 2.9, 1);
      dreamSprite.position.set(-7.5, 8.2, 2);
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
          activeItems = st.hobbies.map((text) => ({ text, color: '#0d9488' }));
        } else if (st.checkpoint === 2) {
          activeItems = [
            ...st.lovedSubjects.map((text) => ({ text: `♥ ${text}`, color: '#059669' })),
            ...st.hatedSubjects.map((text) => ({ text: `⚡ ${text}`, color: '#d97706' })),
          ];
        } else if (st.checkpoint === 4) {
          activeItems = st.creators.map((text) => ({ text, color: '#0284c7' }));
        }

        activeItems.slice(0, 6).forEach((item, i) => {
          const sp = makeLabelSprite(item.text, item.color, darkMode);
          const side = i % 2 === 0 ? -1 : 1;
          const row = Math.floor(i / 2);
          sp.position.set(side * 8.4, 9.2 - row * 1.45, 2.5);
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
          dCtx.roundRect(12, 12, 488, 176, 22);
          dCtx.fill();
          dCtx.stroke();
          dCtx.fillStyle = darkMode ? '#fef3c7' : '#0f172a';
          dCtx.font = 'italic 700 26px system-ui, sans-serif';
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
            dCtx.fillText(ln, 256, 100 + (i - (Math.min(lines.length, 3) - 1) / 2) * 34);
          });
        }
        dreamTex.needsUpdate = true;
      };

      const applyTheme = () => {
        isDark = checkDark();
        isHalloween = checkHalloween();
        palette = readThemePalette();
        skyTex.dispose();
        skyTex = makeSkyTexture(isDark, isHalloween);
        scene.background = skyTex;
        fog.color.setHex(getFogColor(isDark, isHalloween));
        hemiLight.color.setHex(isHalloween ? 0xc084fc : isDark ? 0x93c5fd : 0xf4f9ff);
        hemiLight.groundColor.setHex(isHalloween ? 0x27133a : isDark ? 0x162b1f : 0x3f6b36);
        sunLight.color.setHex(isHalloween ? 0xfdba74 : isDark ? 0xc7d2fe : 0xfff6dc);
        sunLight.intensity = isDark ? 1.25 : 2.15;
        groundMat.color.setHex(isHalloween ? 0x5c4b6e : isDark ? 0x6b8c74 : 0xffffff);
        mountainMat.color.setHex(isHalloween ? 0x3b1f54 : isDark ? 0x1e293b : 0x7b95ad);
        snowCapMat.color.setHex(isHalloween ? 0x9b7eb8 : isDark ? 0x64748b : 0xf8fafc);
        cloudMat.opacity = isDark ? 0.25 : 0.93;
        moteMat.color.setHex(isHalloween ? 0xfdba74 : isDark ? 0xfef08a : 0xfff8c5);
        moteMat.size = isDark ? 0.36 : 0.24;
        waterTex.dispose();
        waterTex = createRiverWaterTexture(isDark || isHalloween);
        streamMat.map = waterTex;
        streamMat.needsUpdate = true;
        owl.setThemeLighting(isHalloween ? 'halloween' : isDark ? 'dark' : 'light');
        syncOwlCustomization(true);
        syncSkyTags(isDark);
      };

      const observer = new MutationObserver(() => applyTheme());
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      const mouse = { x: 0, y: 0 };
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        mouse.x = (e.clientX - rect.left) / rect.width - 0.5;
        mouse.y = (e.clientY - rect.top) / rect.height - 0.5;
      };
      container.addEventListener('pointermove', onPointerMove);

      const leftTip = new THREE.Vector3();
      const rightTip = new THREE.Vector3();
      const shiftTrail = (
        tr: { geo: THREE.BufferGeometry; positions: Float32Array },
        head: THREE.Vector3,
        speedPull: number
      ) => {
        for (let i = TRAIL_SEGS - 1; i > 0; i--) {
          tr.positions[i * 3] = tr.positions[(i - 1) * 3];
          tr.positions[i * 3 + 1] = tr.positions[(i - 1) * 3 + 1];
          tr.positions[i * 3 + 2] = tr.positions[(i - 1) * 3 + 2] - speedPull;
        }
        tr.positions[0] = head.x;
        tr.positions[1] = head.y;
        tr.positions[2] = head.z;
        (tr.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      syncSkyTags(isDark);
      const clock = new THREE.Clock();
      let frameId = 0;

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        if (!isVisibleRef.current) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();
        const st = stateRef.current;

        syncSkyTags(isDark);
        const nextSpecies = st.owlAppearance?.species ?? 'great_horned';
        if (nextSpecies !== currentSpecies) {
          currentSpecies = nextSpecies;
          owlAnchor.remove(owl.object);
          owl.dispose();
          owl = createOwlBySpecies(currentSpecies);
          owl.object.scale.setScalar(1.55);
          owl.setMode('fly');
          owl.setCosmetic(currentCosmetic);
          owl.setNatural(currentNatural);
          owl.setThemeLighting(isHalloween ? 'halloween' : isDark ? 'dark' : 'light');
          owlAnchor.add(owl.object);
          syncOwlCustomization(true);
        }
        syncOwlCustomization(false);
        const wantCosm = st.equippedCosmetic ?? 'default';
        if (wantCosm !== currentCosmetic) {
          currentCosmetic = wantCosm;
          owl.setCosmetic(currentCosmetic);
        }

        boostRef.current = Math.max(0, boostRef.current - dt * 1.1);
        const revFactor = st.checkpoint === 3 ? st.farFetchedLevel / 10 : 0.2;
        const speed = 22 + st.completedCount * 10 + boostRef.current * 20 + revFactor * 8;

        // Scroll valley terrain + river
        for (let i = 0; i < valleyChunks.length; i++) {
          valleyChunks[i].position.z -= speed * dt;
          if (valleyChunks[i].position.z <= -50 - LOOP_LEN) {
            valleyChunks[i].position.z += LOOP_LEN * 2;
          }
        }
        waterTex.offset.y -= dt * (0.58 + speed * 0.015);

        clouds.forEach((c) => {
          c.position.z -= speed * 0.26 * dt;
          if (c.position.z < -35) c.position.z += 252;
        });

        birds.forEach((b) => {
          b.group.position.z -= (speed * 0.4 + b.speed * 0.3) * dt;
          const flap = Math.sin(elapsed * 10 + b.phase) * 0.48;
          b.lw.rotation.z = flap;
          b.rw.rotation.z = -flap;
          if (b.group.position.z < -25) b.group.position.z = 165;
        });

        // Animate pollen / fireflies
        for (let i = 0; i < MOTE_COUNT; i++) {
          motePos[i * 3 + 2] -= speed * 0.45 * dt;
          motePos[i * 3 + 1] += Math.sin(elapsed * 1.8 + i) * 0.01;
          if (motePos[i * 3 + 2] < -10) motePos[i * 3 + 2] += 70;
        }
        (moteGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        // River spray kicking up behind the owl
        for (let i = 0; i < SPRAY_COUNT; i++) {
          sprayLife[i] -= dt * 1.8;
          if (sprayLife[i] <= 0) {
            sprayLife[i] = 0.6 + Math.random() * 0.5;
            sprayPos[i * 3] = owlAnchor.position.x + (Math.random() - 0.5) * 4.5;
            sprayPos[i * 3 + 1] = -0.65;
            sprayPos[i * 3 + 2] = owlAnchor.position.z - 0.5 + (Math.random() - 0.5) * 6;
          } else {
            sprayPos[i * 3 + 1] += dt * (2.2 * sprayLife[i]);
            sprayPos[i * 3 + 2] -= speed * 0.72 * dt;
          }
        }
        (sprayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        // Checkpoint / completion spark burst
        if (sparkRequestRef.current !== 'none') {
          triggerSparks(sparkRequestRef.current);
          sparkRequestRef.current = 'none';
        }
        if (sparkTimer > 0) {
          sparkTimer = Math.max(0, sparkTimer - dt);
          sparkMat.opacity = Math.min(1, sparkTimer * 1.2);
          for (let i = 0; i < SPARK_COUNT; i++) {
            sparkVels[i].y -= 6.5 * dt;
            sparkPositions[i * 3] += sparkVels[i].x * dt;
            sparkPositions[i * 3 + 1] += sparkVels[i].y * dt;
            sparkPositions[i * 3 + 2] += sparkVels[i].z * dt;
          }
          (sparkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        } else {
          sparkMat.opacity = 0;
        }

        // Victory barrel roll + glowing Mach ring
        let rollAngle = 0;
        if (victoryRollRef.current > 0) {
          victoryRollRef.current = Math.max(0, victoryRollRef.current - dt * 0.55);
          const prog = 1 - victoryRollRef.current;
          rollAngle = prog * Math.PI * 2;
          machRing.position.set(owlAnchor.position.x, owlAnchor.position.y, owlAnchor.position.z - 1.2);
          machRingMat.opacity = Math.sin(prog * Math.PI) * 0.8;
          machRing.scale.setScalar(1 + prog * 3.2);
        } else {
          machRingMat.opacity = 0;
        }

        // Smooth mouse-steering flight for the Great Horned Owl
        const targetX = -mouse.x * 3.8 + Math.sin(elapsed * 0.9) * 0.45;
        const targetY = 5.1 - mouse.y * 1.25 + Math.sin(elapsed * 1.3) * 0.25;
        owlAnchor.position.x = THREE.MathUtils.lerp(owlAnchor.position.x, targetX, 0.07);
        owlAnchor.position.y = THREE.MathUtils.lerp(owlAnchor.position.y, targetY, 0.07);

        const bank = -(targetX - owlAnchor.position.x) * 0.42 + Math.sin(elapsed * 0.9) * 0.1;
        const pitch = (targetY - owlAnchor.position.y) * 0.2;
        owl.setMode(boostRef.current > 0.35 || st.celebratingFinish ? 'glide' : 'fly');
        owl.setBankAndPitch(bank + rollAngle, pitch);
        owl.update(dt, 0);

        owlAnchor.updateMatrixWorld(true);
        owl.getWingTipWorldPositions(leftTip, rightTip);
        leftTipOrb.position.copy(leftTip);
        rightTipOrb.position.copy(rightTip);
        shiftTrail(leftTrail, leftTip, speed * 0.025);
        shiftTrail(rightTrail, rightTip, speed * 0.025);

        const zoomMode = introZoomStateRef.current;
        if (zoomMode === 'hold' && !introZoomCancelled) {
          camera.position.copy(INTRO_CAM_START);
          controls.target.copy(INTRO_TARGET_START);
        } else if (zoomMode === 'play' && introZoomActive && !introZoomCancelled) {
          // Clamp dt so a single WebGL shader-compilation frame hitch cannot skip the pullback
          introZoomElapsed += Math.min(dt, 0.05);
          const p = Math.min(1, introZoomElapsed / INTRO_ZOOM_DURATION);
          const ease = 1 - Math.pow(1 - p, 3);
          camera.position.lerpVectors(INTRO_CAM_START, INTRO_CAM_END, ease);
          controls.target.lerpVectors(INTRO_TARGET_START, INTRO_TARGET_END, ease);
          if (p >= 1) {
            introZoomActive = false;
          }
        } else {
          controls.target.set(owlAnchor.position.x * 0.35, owlAnchor.position.y - 0.15, owlAnchor.position.z);
        }
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        controls.removeEventListener('start', cancelIntroZoom);
        container.removeEventListener('pointermove', onPointerMove);
        controls.dispose();
        owl.dispose();
        skyTex.dispose();
        waterTex.dispose();
        dreamTex.dispose();
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      };
    },
    []
  );

  if (reducedMotion) {
    const totalSubjects = lovedSubjects.length + hatedSubjects.length;
    const subjectsMet = totalSubjects >= DISCOVERY_STEP1_LIMITS.minSubjects;
    const combinedSubjectChips = [
      ...lovedSubjects,
      ...hatedSubjects,
    ].slice(0, DISCOVERY_STEP1_LIMITS.maxSubjects);

    const storyNodes: TreeNodeItem[] = [
      {
        id: 'story-hobbies',
        meta: 'Checkpoint 1',
        title: 'Hobbies & Sparks',
        subtitle: hobbies.length > 0 ? 'Activities that give you energy.' : 'Add your favorite hobbies below.',
        badge: `${hobbies.length} added`,
        badgeTone: hobbies.length > 0 ? 'emerald' : 'slate',
        dotColor: checkpoint === 1 ? '#14b8a6' : '#10b981',
        chips: hobbies.slice(0, DISCOVERY_STEP1_LIMITS.maxHobbies),
        highlighted: checkpoint === 1,
      },
      {
        id: 'story-subjects',
        meta: 'Checkpoint 2',
        title: 'School Subjects',
        subtitle: `${lovedSubjects.length} loved · ${hatedSubjects.length} challenging`,
        badge: subjectsMet
          ? `${totalSubjects}/${DISCOVERY_STEP1_LIMITS.maxSubjects} Mapped`
          : `${totalSubjects}/${DISCOVERY_STEP1_LIMITS.minSubjects} Min`,
        badgeTone: subjectsMet ? 'cyan' : 'amber',
        dotColor: checkpoint === 2 ? '#14b8a6' : '#06b6d4',
        chips: combinedSubjectChips,
        highlighted: checkpoint === 2,
      },
      {
        id: 'story-dream',
        meta: 'Checkpoint 3',
        title: 'Wildest Dream',
        subtitle: dreamText.trim() ? dreamText.trim() : 'Share a bold future dream below.',
        badge: dreamText.trim() ? 'Dream Set' : 'Open',
        badgeTone: dreamText.trim() ? 'amber' : 'slate',
        dotColor: checkpoint === 3 ? '#14b8a6' : '#f59e0b',
        highlighted: checkpoint === 3,
      },
      {
        id: 'story-creators',
        meta: 'Checkpoint 4',
        title: 'Role Models & Creators',
        subtitle: creators.length > 0 ? 'People whose work inspires your path.' : 'Add people you admire below.',
        badge: `${creators.length} listed`,
        badgeTone: creators.length > 0 ? 'teal' : 'slate',
        dotColor: checkpoint === 4 ? '#14b8a6' : '#8b5cf6',
        chips: creators.slice(0, DISCOVERY_STEP1_LIMITS.maxRoleModels),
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
