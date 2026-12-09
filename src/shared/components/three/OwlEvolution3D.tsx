import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Sparkles } from 'lucide-react';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { OWL_GROWTH_PHASES, getOwlGrowthPhase } from './owlGrowthPhases';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

export { OWL_GROWTH_PHASES, getOwlGrowthPhase } from './owlGrowthPhases';
export type { OwlGrowthPhase } from './owlGrowthPhases';

interface OwlEvolution3DProps {
  level: number;
  mode?: 'card' | 'timeline';
  reducedMotion?: boolean;
  showBadge?: boolean;
  followCursor?: boolean;
  isolateCurrentStage?: boolean;
  zoomFactor?: number;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Faceted low-poly helpers (matches the sculpted reference diorama)   */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
};

/** Icosahedron with deterministic per-vertex jitter → organic faceted "sculpt" look, no cracks. */
function facetedBlob(
  radius: number,
  detail: number,
  sx: number,
  sy: number,
  sz: number,
  jitter = 0.12,
  seed = 1
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k =
      Math.round(v.x * 1000) * 12.9898 +
      Math.round(v.y * 1000) * 78.233 +
      Math.round(v.z * 1000) * 37.719 +
      seed * 11.3;
    const s = 1 + (hash(k) - 0.5) * jitter;
    pos.setXYZ(i, v.x * s * sx, v.y * s * sy, v.z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tapered conifer tier with subtle deterministic organic jitter. */
function facetedCone(
  radius: number,
  height: number,
  radialSegments: number,
  jitter = 0.16,
  seed = 1
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Keep apex neat while organically ruffling lower boughs
    if (v.y < height * 0.42) {
      const k =
        Math.round(v.x * 100) * 12.9898 +
        Math.round(v.y * 100) * 78.233 +
        Math.round(v.z * 100) * 37.719 +
        seed * 17.1;
      const radialScale = 1 + (hash(k) - 0.5) * jitter;
      const yOffset = (hash(k + 5.7) - 0.5) * height * 0.14;
      pos.setXYZ(i, v.x * radialScale, v.y + yOffset, v.z * radialScale);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Barn-owl heart-shaped facial disc (notch at forehead, point at chin). */
function heartFaceGeometry(size: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.24 * size);
  s.bezierCurveTo(-0.1 * size, 0.42 * size, -0.46 * size, 0.4 * size, -0.44 * size, 0.06 * size);
  s.bezierCurveTo(-0.42 * size, -0.22 * size, -0.14 * size, -0.36 * size, 0, -0.46 * size);
  s.bezierCurveTo(0.14 * size, -0.36 * size, 0.42 * size, -0.22 * size, 0.44 * size, 0.06 * size);
  s.bezierCurveTo(0.46 * size, 0.4 * size, 0.1 * size, 0.42 * size, 0, 0.24 * size);
  return new THREE.ExtrudeGeometry(s, {
    depth,
    curveSegments: 5,
    bevelEnabled: true,
    bevelThickness: depth * 0.5,
    bevelSize: 0.03 * size,
    bevelSegments: 1,
  });
}

/** Mottled barn-owl wing/back plumage: golden-buff with grey-brown bands and pearl spots. */
function createPlumageTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c99a5f';
  ctx.fillRect(0, 0, 256, 256);
  // Soft grey-brown banding like the reference wings
  for (let y = 0; y < 256; y += 22) {
    ctx.fillStyle = 'rgba(120, 96, 74, 0.35)';
    ctx.fillRect(0, y, 256, 8);
    ctx.fillStyle = 'rgba(232, 200, 150, 0.35)';
    ctx.fillRect(0, y + 10, 256, 5);
  }
  // Dark spot + pearl tip pattern
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = 'rgba(58, 40, 26, 0.75)';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(250, 244, 232, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y - 2.6, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6b5240';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(40, 28, 20, 0.35)' : 'rgba(140, 112, 88, 0.3)';
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 3, 16 + Math.random() * 30);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPhaseLabel(num: number, name: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(236, 232, 220, 0.94)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 336, 104, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(82, 74, 62, 0.5)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.font = '600 26px Georgia, "Times New Roman", serif';
  ctx.fillText(`PHASE ${num}:`, 180, 56);
  ctx.fillText(name.toUpperCase(), 180, 92);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false }));
  sprite.scale.set(1.75, 0.62, 1);
  return sprite;
}

export const OwlEvolution3D: React.FC<OwlEvolution3DProps> = ({
  level,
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
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      container: HTMLElement;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      const getSceneBg = () => {
        const theme = document.documentElement.dataset.theme;
        if (theme === 'halloween') return new THREE.Color(0x1b132b);
        return checkDark() ? new THREE.Color(0x1c2620) : new THREE.Color(0xc9d3c8);
      };
      let isDark = checkDark();

      // Misty woodland backdrop that follows the site's current theme
      const initialBg = getSceneBg();
      scene.background = initialBg.clone();
      const fog = new THREE.FogExp2(initialBg.getHex(), isDark ? 0.03 : 0.028);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.0 : 1.1;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const defaultCamPos = new THREE.Vector3(0.4, 3.4, 13.6);
      const defaultTarget = new THREE.Vector3(0.4, 1.5, 0);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.minPolarAngle = Math.PI * 0.18;

      // Soft overcast forest light (matches the reference's diffuse look)
      const hemiLight = new THREE.HemisphereLight(
        isDark ? 0xb8c4d0 : 0xf4f6f0,
        isDark ? 0x223024 : 0x56664a,
        isDark ? 1.0 : 1.45
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff4e0, isDark ? 1.6 : 2.1);
      sunLight.position.set(6, 12, 10);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 40;
      const d = 13;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const fillLight = new THREE.DirectionalLight(0xdbeafe, isDark ? 0.7 : 0.55);
      fillLight.position.set(-8, 5, 8);
      scene.add(fillLight);

      // ---------- Faceted materials (flatShading = sculpted low-poly look) ----------
      const plumageTex = createPlumageTexture();
      const barkTex = createBarkTexture();
      const flat = (color: number, roughness = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
        new THREE.MeshStandardMaterial({ color, roughness, flatShading: true, ...extra });

      const mat = {
        ground: flat(0xa9ac98, 0.95),
        groundMoss: flat(0x6f8a52, 0.95),
        bark: flat(0xffffff, 0.92, { map: barkTex }),
        barkDark: flat(0x3a2a1e, 0.95),
        moss: flat(0x5e7f3c, 0.9),
        foliage: flat(0x6f8c5a, 0.9),
        foliageDark: flat(0x4f6b44, 0.9),
        pineDark: flat(0x2d4830, 0.92),
        pineMid: flat(0x3d5e3c, 0.9),
        pineLight: flat(0x4e7448, 0.88),
        leafOlive: flat(0x5e7f48, 0.88),
        leafSunlit: flat(0x7c9a58, 0.86),
        rock: flat(0x7d8379, 0.94),
        nestA: flat(0x8e8a76, 0.92),
        nestB: flat(0x7b7f68, 0.92),
        nestC: flat(0xa39478, 0.92),
        egg: flat(0xeee2c6, 0.55),
        eggSmooth: new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: 0.42, metalness: 0 }),
        chickWhite: flat(0xe9e8e4, 0.9),
        chickShadow: flat(0xcfcfcb, 0.9),
        chickPink: flat(0xe2a596, 0.7),
        mouthPink: flat(0xd4807a, 0.6),
        nestlingGrey: flat(0x9c9b96, 0.9),
        nestlingLight: flat(0xb9b7b0, 0.9),
        owlGold: flat(0xc99a5f, 0.8),
        owlBuff: flat(0xddb27a, 0.8),
        owlPlumage: flat(0xffffff, 0.8, { map: plumageTex }),
        owlDark: flat(0x6e5038, 0.82),
        owlFace: flat(0xf3eee4, 0.75),
        owlChest: flat(0xf2ece2, 0.8),
        owlLeg: flat(0xece4d6, 0.85),
        beak: flat(0xd8b09c, 0.5),
        toe: flat(0x9e8c82, 0.7),
        claw: flat(0x3a302a, 0.4),
        eyeLine: flat(0x4a3a30, 0.8),
        eye: new THREE.MeshPhysicalMaterial({
          color: 0x0c0c10,
          roughness: 0.08,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
        glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      };

      const castAll = (obj: THREE.Object3D) =>
        obj.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
          }
        });

      // ---------- Faceted woodland diorama ----------
      const world = new THREE.Group();
      scene.add(world);

      const groundGeo = new THREE.BoxGeometry(24, 1.1, 7, 26, 1, 9);
      const gp = groundGeo.attributes.position;
      for (let i = 0; i < gp.count; i++) {
        if (gp.getY(i) > 0) {
          const x = gp.getX(i);
          const z = gp.getZ(i);
          gp.setY(i, gp.getY(i) + Math.sin(x * 0.7) * 0.09 + Math.cos(z * 1.3 + x) * 0.07);
        }
      }
      groundGeo.computeVertexNormals();
      const ground = new THREE.Mesh(groundGeo, mat.ground);
      ground.position.y = -0.4;
      ground.receiveShadow = true;
      world.add(ground);

      // Mossy patches
      [
        [-6.2, 1.1],
        [-2.8, -1.6],
        [3.6, -1.9],
        [-8.6, 1.6],
      ].forEach(([mx, mz], i) => {
        const m = new THREE.Mesh(facetedBlob(0.9, 0, 1.6, 0.25, 1.1, 0.3, i + 3), mat.groundMoss);
        m.position.set(mx, 0.12, mz);
        m.receiveShadow = true;
        world.add(m);
      });

      // Big faceted hollow tree behind the nest (left)
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 2.6, 7.5, 9, 3),
        mat.bark
      );
      trunk.position.set(-8.4, 3.3, -1.9);
      castAll(trunk);
      world.add(trunk);

      const hollow = new THREE.Mesh(facetedBlob(1.15, 1, 0.95, 1.25, 0.45, 0.15, 7), mat.barkDark);
      hollow.position.set(-7.85, 1.15, -0.35);
      world.add(hollow);

      const trunkMoss = new THREE.Mesh(facetedBlob(0.9, 1, 0.55, 1.6, 0.6, 0.25, 9), mat.moss);
      trunkMoss.position.set(-6.5, 2.6, -1.0);
      world.add(trunkMoss);

      // ---------- Lush multi-layered woodland forest ----------
      const swayNodes: {
        group: THREE.Object3D;
        baseRotZ: number;
        phase: number;
        speed: number;
        amp: number;
      }[] = [];

      const buildPineTree = (seed: number, heightScale: number) => {
        const tree = new THREE.Group();
        const trunkH = 2.6 * heightScale;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14 * heightScale, 0.34 * heightScale, trunkH, 7),
          mat.bark
        );
        stem.position.y = trunkH * 0.45;
        tree.add(stem);

        const canopy = new THREE.Group();
        canopy.position.y = trunkH * 0.55;
        const pineMats = [mat.pineDark, mat.pineMid, mat.pineLight];
        const tiers = 4;
        for (let t = 0; t < tiers; t++) {
          const frac = t / (tiers - 1);
          const radius = (1.65 - frac * 0.95) * heightScale;
          const coneH = (2.15 - frac * 0.42) * heightScale;
          const tierMesh = new THREE.Mesh(
            facetedCone(radius, coneH, 7, 0.24, seed + t * 13),
            pineMats[Math.min(pineMats.length - 1, Math.floor((t + (seed % 2)) / 2))]
          );
          tierMesh.position.y = t * 1.12 * heightScale + coneH * 0.35;
          tierMesh.rotation.y = hash(seed + t * 7.3) * Math.PI * 2;
          canopy.add(tierMesh);
        }
        tree.add(canopy);
        const leanZ = (hash(seed + 1.9) - 0.5) * 0.08;
        tree.rotation.z = leanZ;
        swayNodes.push({
          group: canopy,
          baseRotZ: 0,
          phase: hash(seed + 4.1) * Math.PI * 2,
          speed: 0.75 + hash(seed + 8.3) * 0.45,
          amp: 0.018 + hash(seed + 2.7) * 0.012,
        });
        return tree;
      };

      const buildBroadleafTree = (seed: number, heightScale: number) => {
        const tree = new THREE.Group();
        const trunkH = 3.2 * heightScale;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18 * heightScale, 0.42 * heightScale, trunkH, 7),
          mat.bark
        );
        stem.position.y = trunkH * 0.46;
        tree.add(stem);

        // Upper branching limbs
        const canopy = new THREE.Group();
        canopy.position.y = trunkH * 0.72;
        const boughMats = [mat.foliageDark, mat.leafOlive, mat.foliage, mat.leafSunlit];
        const boughSpecs = [
          { angle: 0.35, yaw: 0.4, len: 1.5, puff: 1.18, yOff: 0.95 },
          { angle: 0.48, yaw: 2.5, len: 1.35, puff: 1.05, yOff: 0.75 },
          { angle: 0.42, yaw: 4.5, len: 1.4, puff: 1.1, yOff: 0.82 },
        ];

        boughSpecs.forEach((b, bi) => {
          const limbLen = b.len * heightScale;
          const limb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08 * heightScale, 0.14 * heightScale, limbLen, 5),
            mat.bark
          );
          const yaw = b.yaw + hash(seed + bi * 3.1) * 0.8;
          const dx = Math.cos(yaw) * Math.sin(b.angle) * limbLen;
          const dy = Math.cos(b.angle) * limbLen;
          const dz = Math.sin(yaw) * Math.sin(b.angle) * limbLen;
          limb.position.set(dx * 0.48, dy * 0.45, dz * 0.48);
          limb.rotation.set(Math.sin(yaw) * b.angle, 0, -Math.cos(yaw) * b.angle);
          canopy.add(limb);

          // Primary + secondary foliage clusters at branch tip
          const puffMain = new THREE.Mesh(
            facetedBlob(b.puff * heightScale, 1, 1.2, 0.78, 1.05, 0.28, seed + bi * 19),
            boughMats[(seed + bi) % boughMats.length]
          );
          puffMain.position.set(dx * 0.95, b.yOff * heightScale + 0.35 * heightScale, dz * 0.95);
          canopy.add(puffMain);

          const puffSub = new THREE.Mesh(
            facetedBlob(b.puff * 0.72 * heightScale, 1, 1.1, 0.72, 1.0, 0.3, seed + bi * 31 + 7),
            boughMats[(seed + bi + 2) % boughMats.length]
          );
          puffSub.position.set(
            dx * 1.18,
            (b.yOff + 0.55) * heightScale,
            dz * 0.82 + 0.25 * heightScale
          );
          canopy.add(puffSub);
        });

        // Crown top cluster tying the boughs together organically
        const topCrown = new THREE.Mesh(
          facetedBlob(1.15 * heightScale, 1, 1.18, 0.82, 1.12, 0.26, seed + 91),
          boughMats[(seed + 3) % boughMats.length]
        );
        topCrown.position.set(0, 1.75 * heightScale, 0);
        canopy.add(topCrown);

        tree.add(canopy);
        const leanZ = (hash(seed + 5.2) - 0.5) * 0.09;
        tree.rotation.z = leanZ;
        swayNodes.push({
          group: canopy,
          baseRotZ: 0,
          phase: hash(seed + 9.4) * Math.PI * 2,
          speed: 0.65 + hash(seed + 6.1) * 0.4,
          amp: 0.016 + hash(seed + 3.3) * 0.012,
        });
        return tree;
      };

      // Dense 3-layer woodland treeline (36 conifers & branching broadleaf oaks)
      const forestLayout: { x: number; z: number; scale: number; kind: 'pine' | 'oak' }[] = [
        // Layer 1: Near-mid woodland framing the diorama & hero perch
        { x: -16.2, z: -4.6, scale: 1.28, kind: 'pine' },
        { x: -13.4, z: -5.4, scale: 1.18, kind: 'oak' },
        { x: -10.4, z: -4.8, scale: 1.22, kind: 'pine' },
        { x: -7.6, z: -5.6, scale: 1.15, kind: 'pine' },
        { x: -4.8, z: -4.9, scale: 1.16, kind: 'oak' },
        { x: -2.0, z: -5.5, scale: 1.14, kind: 'pine' },
        { x: 0.8, z: -4.8, scale: 1.2, kind: 'oak' },
        { x: 3.4, z: -5.4, scale: 1.18, kind: 'pine' },
        { x: 6.0, z: -4.6, scale: 1.26, kind: 'oak' },
        { x: 8.4, z: -5.2, scale: 1.24, kind: 'pine' },
        { x: 10.8, z: -4.8, scale: 1.3, kind: 'oak' },
        { x: 13.8, z: -5.2, scale: 1.25, kind: 'pine' },

        // Layer 2: Deep mid-forest filling canopy gaps
        { x: -17.4, z: -8.2, scale: 1.55, kind: 'oak' },
        { x: -14.6, z: -8.8, scale: 1.48, kind: 'pine' },
        { x: -11.6, z: -8.0, scale: 1.52, kind: 'oak' },
        { x: -8.8, z: -9.4, scale: 1.46, kind: 'pine' },
        { x: -6.0, z: -8.4, scale: 1.58, kind: 'pine' },
        { x: -3.2, z: -9.6, scale: 1.5, kind: 'oak' },
        { x: -0.4, z: -8.2, scale: 1.44, kind: 'pine' },
        { x: 2.4, z: -9.4, scale: 1.54, kind: 'oak' },
        { x: 5.0, z: -8.0, scale: 1.52, kind: 'pine' },
        { x: 7.4, z: -9.2, scale: 1.6, kind: 'oak' },
        { x: 9.8, z: -7.8, scale: 1.48, kind: 'pine' },
        { x: 12.6, z: -8.8, scale: 1.56, kind: 'pine' },
        { x: 16.0, z: -8.4, scale: 1.52, kind: 'oak' },

        // Layer 3: Distant misty ridge canopy silhouettes
        { x: -16.8, z: -13.4, scale: 1.9, kind: 'pine' },
        { x: -13.2, z: -14.2, scale: 1.85, kind: 'pine' },
        { x: -9.8, z: -13.0, scale: 1.92, kind: 'oak' },
        { x: -6.6, z: -14.8, scale: 1.88, kind: 'pine' },
        { x: -3.4, z: -13.4, scale: 1.95, kind: 'oak' },
        { x: 0.2, z: -14.6, scale: 1.86, kind: 'pine' },
        { x: 3.6, z: -13.2, scale: 1.9, kind: 'pine' },
        { x: 6.8, z: -14.4, scale: 1.94, kind: 'oak' },
        { x: 10.2, z: -13.0, scale: 1.88, kind: 'pine' },
        { x: 13.6, z: -14.2, scale: 1.92, kind: 'oak' },
        { x: 17.2, z: -13.4, scale: 1.85, kind: 'pine' },
      ];

      forestLayout.forEach((spec, idx) => {
        const tree =
          spec.kind === 'pine'
            ? buildPineTree(idx * 17 + 5, spec.scale)
            : buildBroadleafTree(idx * 23 + 11, spec.scale);
        tree.position.set(spec.x, -0.15, spec.z);
        tree.rotation.y = hash(idx * 13.7) * Math.PI * 2;
        world.add(tree);
      });

      // Woodland undergrowth: lush fern/shrub clusters & mossy boulders
      [
        [-12.2, -3.1, 1.05],
        [-9.8, -2.8, 0.95],
        [-7.1, -3.2, 1.1],
        [-4.8, -2.7, 0.9],
        [-2.6, -3.0, 1.05],
        [-0.2, -2.6, 0.88],
        [2.0, -3.1, 1.02],
        [4.4, -2.8, 1.0],
        [6.8, -3.2, 1.12],
        [8.9, -2.7, 0.96],
        [11.2, -3.0, 1.05],
        [13.4, -2.8, 0.92],
      ].forEach(([bx, bz, bs], idx) => {
        const bush = new THREE.Group();
        const puffA = new THREE.Mesh(
          facetedBlob(0.75 * bs, 1, 1.35, 0.72, 1.1, 0.28, idx * 11 + 3),
          idx % 2 === 0 ? mat.moss : mat.leafOlive
        );
        puffA.position.y = 0.35 * bs;
        bush.add(puffA);
        const puffB = new THREE.Mesh(
          facetedBlob(0.52 * bs, 1, 1.2, 0.68, 1.0, 0.3, idx * 11 + 9),
          mat.foliageDark
        );
        puffB.position.set(0.45 * bs, 0.26 * bs, 0.22 * bs);
        bush.add(puffB);
        bush.position.set(bx, 0, bz);
        world.add(bush);
      });

      [
        [-10.4, -2.0, 0.62],
        [-5.6, -1.9, 0.68],
        [-1.4, -2.2, 0.54],
        [2.6, -2.1, 0.58],
        [5.8, -1.9, 0.64],
        [8.6, -1.8, 0.72],
        [11.8, -2.1, 0.6],
      ].forEach(([rx, rz, rs], idx) => {
        const rock = new THREE.Mesh(
          facetedBlob(rs, 0, 1.35, 0.7, 1.05, 0.28, idx * 19 + 41),
          mat.rock
        );
        rock.position.set(rx, rs * 0.26, rz);
        rock.receiveShadow = true;
        world.add(rock);
      });

      // Subtle drifting woodland motes / fireflies
      const moteCount = 52;
      const motePositions = new Float32Array(moteCount * 3);
      const motePhases = new Float32Array(moteCount);
      for (let i = 0; i < moteCount; i++) {
        motePositions[i * 3] = (hash(i * 3.7 + 1) - 0.5) * 24;
        motePositions[i * 3 + 1] = 0.6 + hash(i * 5.3 + 2) * 5.2;
        motePositions[i * 3 + 2] = -6.5 + hash(i * 7.1 + 3) * 8.5;
        motePhases[i] = hash(i * 9.7) * Math.PI * 2;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
      const moteMat = new THREE.PointsMaterial({
        color: isDark ? 0xfde68a : 0xfffbeb,
        size: isDark ? 0.1 : 0.085,
        transparent: true,
        opacity: isDark ? 0.65 : 0.45,
        depthWrite: false,
      });
      const forestMotes = new THREE.Points(moteGeo, moteMat);
      world.add(forestMotes);

      // Faceted perch branch rising to the right (Phases 4–6)
      const branchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.6, 0.2, 0.6),
        new THREE.Vector3(1.6, 0.62, 0.45),
        new THREE.Vector3(4.8, 1.0, 0.3),
        new THREE.Vector3(8.2, 1.4, 0.2),
        new THREE.Vector3(11.0, 2.0, -0.3),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 14, 0.2, 6, false), mat.bark);
      castAll(branch);
      world.add(branch);

      const twigCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(7.0, 1.25, 0.25),
        new THREE.Vector3(9.4, 0.85, 1.1),
        new THREE.Vector3(11.0, 0.6, 1.5),
      ]);
      const twig = new THREE.Mesh(new THREE.TubeGeometry(twigCurve, 8, 0.12, 5, false), mat.bark);
      castAll(twig);
      world.add(twig);

      // Shared helpers for birds
      const addDownShards = (
        parent: THREE.Object3D,
        material: THREE.Material,
        count: number,
        cx: number,
        cy: number,
        cz: number,
        rx: number,
        ry: number,
        rz: number,
        size: number,
        seed: number
      ) => {
        for (let i = 0; i < count; i++) {
          const a = hash(seed + i * 3.1) * Math.PI * 2;
          const b = (hash(seed + i * 7.7) - 0.5) * Math.PI * 0.9;
          const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(size * (0.7 + hash(seed + i) * 0.6)), material);
          shard.position.set(
            cx + Math.cos(a) * Math.cos(b) * rx,
            cy + Math.sin(b) * ry,
            cz + Math.sin(a) * Math.cos(b) * rz
          );
          shard.rotation.set(a, b, a * 0.5);
          parent.add(shard);
        }
      };

      const makeEye = (r: number) => {
        const g = new THREE.Group();
        const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat.eye);
        eye.scale.set(1, 1.15, 0.55);
        g.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 6, 6), mat.glint);
        glint.position.set(r * 0.35, r * 0.4, r * 0.5);
        g.add(glint);
        return g;
      };

      const makeFoot = (toeMat: THREE.Material, size: number, grip: boolean) => {
        const foot = new THREE.Group();
        [-0.5, 0, 0.5].forEach((ang) => {
          const toeG = new THREE.Group();
          toeG.rotation.y = ang;
          const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * size, 0.045 * size, 0.26 * size, 5), toeMat);
          toe.rotation.x = Math.PI / 2 + (grip ? 0.35 : 0.05);
          toe.position.z = 0.13 * size;
          toeG.add(toe);
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03 * size, 0.1 * size, 5), mat.claw);
          claw.rotation.x = Math.PI * (grip ? 0.85 : 0.6);
          claw.position.set(0, grip ? -0.06 * size : -0.01, 0.28 * size);
          toeG.add(claw);
          foot.add(toeG);
        });
        const back = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * size, 0.04 * size, 0.16 * size, 5), toeMat);
        back.rotation.x = -Math.PI / 2 + (grip ? -0.4 : 0);
        back.position.set(0, grip ? -0.03 : 0, -0.08 * size);
        foot.add(back);
        return foot;
      };

      /* ============== PHASE 1: EGG IN A LEAFY NEST ============== */
      function buildEggNest() {
        const g = new THREE.Group();
        const nestMats = [mat.nestA, mat.nestB, mat.nestC];
        // Layered leaf/bark shards forming a deep bowl (like the reference)
        for (let ring = 0; ring < 4; ring++) {
          const count = 12 + ring * 3;
          const r = 0.62 + ring * 0.13;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + ring * 0.4;
            const shard = new THREE.Mesh(
              new THREE.BoxGeometry(0.42, 0.05, 0.26 + hash(i + ring * 9) * 0.12),
              nestMats[(i + ring) % 3]
            );
            shard.position.set(Math.cos(a) * r, 0.12 + ring * 0.16, Math.sin(a) * r);
            shard.rotation.y = -a;
            shard.rotation.z = 0.75 + ring * 0.1 + (hash(i * 3 + ring) - 0.5) * 0.4;
            g.add(shard);
          }
        }
        const inner = new THREE.Mesh(facetedBlob(0.66, 1, 1, 0.38, 1, 0.12, 4), mat.nestB);
        inner.position.y = 0.2;
        g.add(inner);

        // True egg profile: rounded at both ends, broad base, gently narrower top
        const pts: THREE.Vector2[] = [];
        const EGG_HALF_H = 0.5;
        const EGG_R = 0.36;
        for (let i = 0; i <= 40; i++) {
          const th = (i / 40) * Math.PI; // 0 = bottom, PI = top
          const y = -Math.cos(th) * EGG_HALF_H;
          const r = Math.sin(th) * EGG_R * (1 + 0.13 * Math.cos(th));
          pts.push(new THREE.Vector2(Math.max(0.0001, r), y));
        }
        const egg = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat.eggSmooth);
        egg.position.set(0, 0.86, 0.05);
        egg.rotation.z = -0.1;
        g.add(egg);

        castAll(g);
        g.userData.animPart = egg;
        g.userData.animType = 'egg';
        return g;
      }

      /* ============== PHASE 2: HATCHLING (fluffy, eyes closed, chirping up) ============== */
      function buildHatchling() {
        const g = new THREE.Group();

        const body = new THREE.Mesh(facetedBlob(0.66, 1, 1.0, 0.95, 0.92, 0.14, 21), mat.chickWhite);
        body.position.y = 0.6;
        g.add(body);
        const belly = new THREE.Mesh(facetedBlob(0.45, 1, 0.95, 0.9, 0.7, 0.14, 22), mat.chickShadow);
        belly.position.set(0, 0.42, 0.32);
        g.add(belly);
        addDownShards(g, mat.chickWhite, 26, 0, 0.62, 0, 0.62, 0.55, 0.58, 0.16, 23);

        // Stubby wings
        [-1, 1].forEach((side) => {
          const w = new THREE.Mesh(facetedBlob(0.3, 1, 0.5, 1.2, 0.85, 0.16, 24 + side), mat.chickWhite);
          w.position.set(side * 0.62, 0.62, -0.02);
          w.rotation.z = side * -0.3;
          g.add(w);
        });

        // Sitting pink legs sticking forward
        [-0.26, 0.26].forEach((x) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.32, 5), mat.chickPink);
          leg.rotation.x = Math.PI / 2.3;
          leg.position.set(x, 0.14, 0.5);
          g.add(leg);
          const foot = makeFoot(mat.chickPink, 1.0, false);
          foot.position.set(x, 0.05, 0.62);
          g.add(foot);
        });

        // Head tilted back, chirping up to the right
        const head = new THREE.Group();
        head.position.set(0.12, 1.28, 0.1);
        head.rotation.set(-0.35, 0.25, -0.28);
        g.add(head);

        const skull = new THREE.Mesh(facetedBlob(0.5, 1, 0.98, 1.0, 1.05, 0.14, 25), mat.chickWhite);
        head.add(skull);
        addDownShards(head, mat.chickWhite, 10, 0, 0.18, -0.05, 0.42, 0.32, 0.42, 0.12, 26);

        // Closed sleepy eyes (curved lines)
        [-0.18, 0.18].forEach((x) => {
          const lid = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 4, 8, Math.PI), mat.eyeLine);
          lid.rotation.z = Math.PI;
          lid.position.set(x, 0.08, 0.46);
          head.add(lid);
        });

        // Wide-open chirping beak
        const upper = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 5), mat.chickPink);
        upper.rotation.x = Math.PI * 0.42;
        upper.position.set(0, -0.02, 0.62);
        head.add(upper);
        const lower = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 5), mat.chickPink);
        lower.rotation.x = Math.PI * 0.68;
        lower.position.set(0, -0.2, 0.55);
        head.add(lower);
        const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), mat.mouthPink);
        mouth.position.set(0, -0.1, 0.5);
        head.add(mouth);

        castAll(g);
        g.userData.animPart = head;
        g.userData.animType = 'chirp';
        return g;
      }

      /* ============== PHASE 3: NESTLING (grey down, round owl face, big eyes) ============== */
      function buildNestling() {
        const g = new THREE.Group();

        const body = new THREE.Mesh(facetedBlob(0.72, 1, 0.98, 1.08, 0.9, 0.14, 31), mat.nestlingGrey);
        body.position.y = 0.76;
        g.add(body);
        const chest = new THREE.Mesh(facetedBlob(0.5, 1, 0.9, 1.0, 0.6, 0.14, 32), mat.nestlingLight);
        chest.position.set(0, 0.7, 0.35);
        g.add(chest);
        addDownShards(g, mat.nestlingGrey, 30, 0, 0.8, 0, 0.68, 0.7, 0.6, 0.15, 33);

        // Drooping downy wings
        [-1, 1].forEach((side) => {
          const w = new THREE.Mesh(facetedBlob(0.42, 1, 0.42, 1.4, 0.85, 0.18, 34 + side), mat.nestlingGrey);
          w.position.set(side * 0.7, 0.72, 0);
          w.rotation.z = side * -0.22;
          g.add(w);
        });

        // Feet resting in front
        [-0.3, 0.3].forEach((x) => {
          const foot = makeFoot(mat.toe, 1.1, false);
          foot.position.set(x, 0.06, 0.45);
          g.add(foot);
        });

        const head = new THREE.Group();
        head.position.set(0, 1.72, 0.06);
        g.add(head);

        const skull = new THREE.Mesh(facetedBlob(0.58, 1, 1.05, 0.96, 0.95, 0.12, 35), mat.nestlingGrey);
        head.add(skull);
        addDownShards(head, mat.nestlingGrey, 10, 0, 0.25, -0.1, 0.5, 0.25, 0.45, 0.12, 36);

        // Lighter, rounded facial mask
        const face = new THREE.Mesh(heartFaceGeometry(1.05, 0.05), mat.nestlingLight);
        face.position.set(0, -0.02, 0.4);
        head.add(face);

        // Big dark eyes
        [-0.18, 0.18].forEach((x) => {
          const e = makeEye(0.11);
          e.position.set(x, 0.04, 0.5);
          head.add(e);
        });

        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), mat.beak);
        beak.rotation.x = Math.PI * 0.88;
        beak.position.set(0, -0.14, 0.52);
        head.add(beak);

        castAll(g);
        g.userData.animPart = head;
        g.userData.animType = 'headBob';
        return g;
      }

      /* ============== PHASES 4–6: BARN OWL ============== */
      function buildBarnOwl(opts: {
        scale: number;
        stage: 'fledgling' | 'juvenile' | 'adult';
        lean: number;
        pose: number;
        seed: number;
      }) {
        const { scale, stage, lean, pose, seed } = opts;
        const fledgling = stage === 'fledgling';
        const g = new THREE.Group();

        // Long feathered legs + gripping toes
        [-0.18, 0.18].forEach((x) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.55, 6), mat.owlLeg);
          leg.position.set(x, 0.3, 0.06);
          leg.rotation.x = 0.08;
          g.add(leg);
          const foot = makeFoot(mat.toe, 1.15, true);
          foot.position.set(x, 0.03, 0.12);
          g.add(foot);
        });

        const body = new THREE.Group();
        body.position.set(0, 0.5, 0);
        body.rotation.x = lean;
        g.add(body);

        // Golden back/mantle
        const back = new THREE.Mesh(
          facetedBlob(0.6, 1, 0.98, 1.5, 0.82, 0.1, seed + 1),
          fledgling ? mat.owlBuff : mat.owlGold
        );
        back.position.set(0, 0.85, -0.1);
        body.add(back);

        // Pale chest
        const chest = new THREE.Mesh(facetedBlob(0.54, 1, 0.88, 1.38, 0.66, 0.1, seed + 2), mat.owlChest);
        chest.position.set(0, 0.82, 0.16);
        body.add(chest);

        if (fledgling) {
          // Leftover white down sticking out everywhere
          addDownShards(body, mat.owlChest, 34, 0, 0.9, 0.05, 0.58, 0.85, 0.5, 0.13, seed + 3);
        }

        // Folded wings: mottled plumage slab + layered flight-feather blades
        [-1, 1].forEach((side) => {
          const wing = new THREE.Group();
          wing.position.set(side * 0.5, 1.15, -0.05);
          wing.rotation.z = side * (fledgling ? -0.32 : -0.08);
          wing.rotation.y = side * 0.12;
          body.add(wing);

          const slab = new THREE.Mesh(
            facetedBlob(0.48, 1, 0.3, 1.55, 0.78, 0.12, seed + 5 + side),
            mat.owlPlumage
          );
          slab.position.set(0, -0.3, 0);
          wing.add(slab);

          // Overlapping primaries extending past the tail
          for (let i = 0; i < 4; i++) {
            const blade = new THREE.Mesh(
              new THREE.BoxGeometry(0.06, 0.62, 0.24 - i * 0.03),
              i % 2 ? mat.owlDark : mat.owlGold
            );
            blade.position.set(side * 0.03, -0.85 - i * 0.12, -0.18 - i * 0.07);
            blade.rotation.x = 0.32 + i * 0.05;
            wing.add(blade);
          }

          if (fledgling) {
            // Ruffled, half-grown feathers sticking out
            for (let i = 0; i < 5; i++) {
              const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.16), i % 2 ? mat.owlBuff : mat.owlDark);
              f.position.set(side * (0.12 + i * 0.03), -0.25 - i * 0.12, 0.05 - i * 0.05);
              f.rotation.z = side * (0.5 + i * 0.08);
              wing.add(f);
            }
          }
        });

        // Short tail
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.08), mat.owlGold);
        tail.position.set(0, 0.12, -0.42);
        tail.rotation.x = 0.55;
        body.add(tail);

        // ---------- Head ----------
        const head = new THREE.Group();
        head.position.set(0, 1.98, 0.02);
        head.rotation.x = -lean * 0.85;
        head.rotation.y = pose;
        body.add(head);

        const skull = new THREE.Mesh(
          facetedBlob(0.48, 1, 1.08, 0.98, 0.9, 0.08, seed + 9),
          fledgling ? mat.owlFace : mat.owlBuff
        );
        head.add(skull);
        if (fledgling) {
          addDownShards(head, mat.owlFace, 10, 0, 0.22, -0.12, 0.42, 0.22, 0.38, 0.1, seed + 10);
        }

        // Golden ruff rim + white heart-shaped disc (signature barn-owl face)
        const rim = new THREE.Mesh(heartFaceGeometry(1.08, 0.05), mat.owlGold);
        rim.position.set(0, -0.02, 0.33);
        head.add(rim);
        const face = new THREE.Mesh(heartFaceGeometry(0.96, 0.06), mat.owlFace);
        face.position.set(0, -0.02, 0.37);
        head.add(face);

        // Centre ridge running from forehead to beak
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.04), mat.owlBuff);
        ridge.position.set(0, 0.06, 0.47);
        head.add(ridge);

        // Almond dark eyes with soft brown surround
        [-0.15, 0.15].forEach((x) => {
          const patch = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mat.owlDark);
          patch.scale.set(1.15, 0.9, 0.3);
          patch.position.set(x * 1.04, 0.02, 0.45);
          head.add(patch);
          const e = makeEye(0.068);
          e.position.set(x, 0.035, 0.475);
          head.add(e);
        });

        // Pale hooked beak
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), mat.beak);
        beak.rotation.x = Math.PI * 0.86;
        beak.position.set(0, -0.12, 0.5);
        head.add(beak);

        g.scale.setScalar(scale);
        castAll(g);
        g.userData.animPart = head;
        g.userData.animType = 'headLook';
        g.userData.baseRotY = pose;
        return g;
      }

      // ---------- Lay out the 6 phases left → right like the reference ----------
      const stages = [
        { x: -7.6, y: 0.1, z: 0.6, focusY: 0.85, dist: 3.0, build: buildEggNest },
        { x: -4.7, y: 0.12, z: 0.7, focusY: 1.0, dist: 3.4, build: buildHatchling },
        { x: -1.9, y: 0.14, z: 0.6, focusY: 1.25, dist: 3.8, build: buildNestling },
        {
          x: 1.6,
          y: 0.82,
          z: 0.45,
          focusY: 2.0,
          dist: 4.0,
          build: () => buildBarnOwl({ scale: 0.82, stage: 'fledgling', lean: 0.22, pose: -0.15, seed: 40 }),
        },
        {
          x: 4.8,
          y: 1.2,
          z: 0.3,
          focusY: 2.55,
          dist: 4.4,
          build: () => buildBarnOwl({ scale: 0.95, stage: 'juvenile', lean: 0.14, pose: 0.3, seed: 50 }),
        },
        {
          x: 8.2,
          y: 1.6,
          z: 0.2,
          focusY: 3.1,
          dist: 4.9,
          build: () => buildBarnOwl({ scale: 1.12, stage: 'adult', lean: 0.04, pose: -0.08, seed: 60 }),
        },
      ];

      const stageModels: (THREE.Group | null)[] = [];
      const raycastMeshes: THREE.Object3D[] = [];

      stages.forEach((s, idx) => {
        if (isolatedIndex >= 0 && idx !== isolatedIndex) {
          stageModels.push(null);
          return;
        }
        const model = s.build();
        model.position.set(s.x, s.y, s.z);
        world.add(model);
        stageModels.push(model);
        model.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.userData.phaseIndex = idx;
            raycastMeshes.push(c);
          }
        });

        if (mode === 'timeline') {
          const label = createPhaseLabel(idx + 1, OWL_GROWTH_PHASES[idx].name);
          label.position.set(s.x, -0.05, 2.6);
          world.add(label);
        }
      });

      const desiredCamPos = new THREE.Vector3();
      const desiredTarget = new THREE.Vector3();
      const setFocus = (idx: number) => {
        const s = stages[idx];
        if (idx >= 0 && s) {
          const effectiveDist = s.dist * zoomFactor;
          const isCloseUp = zoomFactor < 0.85;
          if (isCloseUp) {
            // Portrait framing centered on upper torso & head (legs cropped below frame)
            desiredTarget.set(s.x, s.focusY + 0.82, s.z);
            desiredCamPos.set(s.x + 0.08, s.focusY + 0.98, s.z + effectiveDist);
          } else {
            desiredTarget.set(s.x, s.focusY, s.z);
            desiredCamPos.set(s.x + 0.3, s.focusY + 0.4, s.z + effectiveDist);
          }
        } else {
          desiredCamPos.copy(defaultCamPos);
          desiredTarget.copy(defaultTarget);
        }
      };
      setFocus(selectedPhaseRef.current);
      camera.position.copy(desiredCamPos);
      controls.target.copy(desiredTarget);

      // Click-to-inspect (timeline only)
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
          const idx = hits[0].object.userData.phaseIndex as number;
          selectPhase(selectedPhaseRef.current === idx ? -1 : idx);
        }
      };
      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointerup', onPointerUp);

      // Follow the site's theme live
      const themeObserver = new MutationObserver(() => {
        isDark = checkDark();
        const bg = getSceneBg();
        scene.background = bg.clone();
        fog.color.copy(bg);
        fog.density = isDark ? 0.03 : 0.028;
        renderer.toneMappingExposure = isDark ? 1.0 : 1.1;
        hemiLight.color.setHex(isDark ? 0xb8c4d0 : 0xf4f6f0);
        hemiLight.groundColor.setHex(isDark ? 0x223024 : 0x56664a);
        hemiLight.intensity = isDark ? 1.0 : 1.45;
        sunLight.intensity = isDark ? 1.6 : 2.1;
        fillLight.intensity = isDark ? 0.7 : 0.55;
        moteMat.color.setHex(
          document.documentElement.dataset.theme === 'halloween'
            ? 0xfb923c
            : isDark
            ? 0xfde68a
            : 0xfffbeb
        );
        moteMat.opacity = isDark ? 0.65 : 0.45;
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      // Smooth cursor tracking for interactive landing hero owl
      let targetLookX = 0;
      let targetLookY = 0;
      let smoothLookX = 0;
      let smoothLookY = 0;

      const onWindowPointerMove = (e: PointerEvent) => {
        if (!followCursor || reducedMotion) return;
        const rect = dom.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.45;
        const normX = (e.clientX - cx) / Math.max(window.innerWidth * 0.45, rect.width);
        const normY = (e.clientY - cy) / Math.max(window.innerHeight * 0.45, rect.height);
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
        clock.getDelta();
        const t = clock.elapsedTime;

        setFocus(selectedPhaseRef.current);
        camera.position.lerp(desiredCamPos, reducedMotion ? 0.18 : 0.07);
        controls.target.lerp(desiredTarget, reducedMotion ? 0.18 : 0.09);
        controls.update();

        if (followCursor && !reducedMotion) {
          smoothLookX += (targetLookX - smoothLookX) * 0.09;
          smoothLookY += (targetLookY - smoothLookY) * 0.09;
        }

        if (!reducedMotion) {
          // Gentle woodland breeze sway on forest canopies
          for (let i = 0; i < swayNodes.length; i++) {
            const node = swayNodes[i];
            node.group.rotation.z =
              node.baseRotZ + Math.sin(t * node.speed + node.phase) * node.amp;
            node.group.rotation.x =
              Math.cos(t * node.speed * 0.7 + node.phase) * (node.amp * 0.55);
          }

          // Subtle vertical float on forest motes
          const mp = moteGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < moteCount; i++) {
            let y = mp.getY(i) + 0.004;
            if (y > 6.0) y = 0.5;
            mp.setY(i, y);
            mp.setX(i, mp.getX(i) + Math.sin(t * 0.8 + motePhases[i]) * 0.0025);
          }
          mp.needsUpdate = true;

          stageModels.forEach((m, i) => {
            if (!m) return;
            const part = m.userData.animPart as THREE.Object3D | undefined;
            if (!part) return;
            switch (m.userData.animType) {
              case 'egg':
                part.rotation.z = -0.08 + Math.sin(t * 2.2) * 0.035;
                break;
              case 'chirp':
                part.rotation.x = -0.35 + Math.sin(t * 3.0) * 0.06;
                break;
              case 'headBob':
                part.rotation.z = Math.sin(t * 1.8 + i) * 0.07;
                break;
              case 'headLook': {
                const base = (m.userData.baseRotY as number) || 0;
                if (followCursor && i === selectedPhaseRef.current) {
                  part.rotation.y = base + smoothLookX * 0.65 + Math.sin(t * 0.9) * 0.04;
                  part.rotation.x = smoothLookY * 0.32;
                  part.rotation.z = -smoothLookX * 0.1;
                } else {
                  part.rotation.y = base + Math.sin(t * 1.1 + i * 1.4) * 0.14;
                }
                break;
              }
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
        cancelAnimationFrame(animId);
        themeObserver.disconnect();
        ro.disconnect();
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointerup', onPointerUp);
        if (followCursor) {
          window.removeEventListener('pointermove', onWindowPointerMove);
          document.removeEventListener('pointerleave', onWindowPointerLeave);
        }
        controls.dispose();
      };
    },
    [mode, selectPhase, reducedMotion, followCursor, isolatedIndex, zoomFactor]
  );

  if (mode === 'card') {
    if (reducedMotion) {
      return (
        <div
          className={`flex items-center gap-3.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 ${className}`}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-teal-300/60 bg-[var(--cb-surface)] p-1.5 shadow-2xs dark:border-teal-500/40">
            <img
              src="/logo/owl-doctor.svg"
              alt="Dr. Hoot"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {showBadge
                ? `Phase ${currentPhase.num}: ${currentPhase.name}`
                : 'Adult Barn Owl · Dr. Hoot'}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
              {showBadge ? currentPhase.levelRange : currentPhase.desc}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className={`relative overflow-hidden rounded-xl bg-[#c9d3c8] dark:bg-[#1c2620] ${className}`}>
        <ThreeCanvasBase onMountScene={handleMount} reducedMotion={reducedMotion} className="h-full w-full" />
        {showBadge && (
          <div className="pointer-events-none absolute bottom-2 left-2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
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
        rootTitle="Barn Owl Growth Journey"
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
      className={`relative h-[400px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#c9d3c8] shadow-sm sm:h-[460px] dark:border-slate-700 dark:bg-[#1c2620] ${className}`}
    >
      <ThreeCanvasBase onMountScene={handleMount} reducedMotion={reducedMotion} className="h-full w-full" />

      {/* Info card */}
      <div className="pointer-events-none absolute left-4 top-4 max-w-[290px] rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/95">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
          {activeInfo
            ? `Stage ${activeInfo.num} of 6 · ${activeInfo.levelRange}`
            : `You are in Phase ${currentPhase.num}: ${currentPhase.name}`}
        </p>
        <h3 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
          {activeInfo ? activeInfo.title : 'Barn Owl Growth Journey'}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {activeInfo ? activeInfo.desc : 'Tap any owl or a phase below to take a closer look.'}
        </p>
      </div>

      {/* Phase selector */}
      <div className="absolute bottom-3 left-1/2 flex max-w-[94%] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-slate-200 bg-white/95 px-2 py-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/95">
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
