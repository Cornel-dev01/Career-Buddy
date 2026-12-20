import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass } from 'lucide-react';
import { CareerPossibilityReport } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

interface CareerBasecamp3DProps {
  reports: CareerPossibilityReport[];
  activeReportId?: string;
  onSelectReport: (reportId: string) => void;
  reducedMotion?: boolean;
}

/* ------------------------------------------------------------------ */
/* Procedural Japanese architecture, flora & koi pond texture helpers */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453123;
  return x - Math.floor(x);
};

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
    const k =
      Math.round(x * 100) * 12.989 +
      Math.round(y * 100) * 78.233 +
      Math.round(z * 100) * 37.719 +
      seed * 13.7;
    const s = 1 + (hash(k) - 0.5) * jitter;
    pos.setXYZ(i, x * s * sx, y * s * sy, z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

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
    if (y < height * 0.42) {
      const k =
        Math.round(x * 100) * 12.989 +
        Math.round(y * 100) * 78.233 +
        Math.round(z * 100) * 37.719 +
        seed;
      const rs = 1 + (hash(k) - 0.5) * 0.26;
      const yOff = (hash(k + 3.9) - 0.5) * height * 0.14;
      pos.setXYZ(i, x * rs, y + yOff, z * rs);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Layered dark charcoal-slate Japanese kawara roof tile texture (512px). */
function createKawaraRoofTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#252c35';
  ctx.fillRect(0, 0, 512, 512);

  // Overlapping scalloped tile courses
  const rows = 14;
  const cols = 16;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * colW;
      const y = r * rowH;
      const shade = 34 + Math.floor(hash(r * 19 + col * 31) * 18);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 13})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Raised cylindrical tile ridge highlight
      ctx.fillStyle = 'rgba(203, 213, 225, 0.18)';
      ctx.fillRect(x + colW * 0.35, y + 2, 4, rowH - 3);

      // Subtle shadow line under each overlapping tile course
      ctx.fillStyle = 'rgba(10, 15, 22, 0.52)';
      ctx.fillRect(x, y + rowH - 4, colW, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Weathered Japanese cedar shingle (hiwadabuki) roof texture (512px). */
function createCedarShingleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#5f4934';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 14;
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const v = hash(r * 23 + col * 17);
      ctx.fillStyle =
        v < 0.33 ? '#513c29' : v < 0.66 ? '#6b523a' : '#7d6146';
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
      ctx.fillStyle = 'rgba(28, 19, 12, 0.45)';
      ctx.fillRect(x, y + rowH - 3, colW, 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Authentic Japanese shoji sliding paper screen with dark cedar kumiko lattice grid (256px). */
function createShojiLatticeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Warm rice-paper backing gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fff7e0');
  grad.addColorStop(0.65, '#f9ebca');
  grad.addColorStop(1, '#ecd7ad');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Dark cedar kumiko lattice grid
  ctx.fillStyle = '#3b271c';
  for (let x = 0; x <= 256; x += 32) {
    ctx.fillRect(x - 2, 0, 4, 256);
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.fillRect(0, y - 2, 256, 4);
  }
  // Heavier lower wooden kickboard panel
  ctx.fillStyle = '#4a3122';
  ctx.fillRect(0, 212, 256, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Raked concentric karesansui Zen gravel rock garden texture (512px). */
function createZenGravelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#dbd5ca';
  ctx.fillRect(0, 0, 512, 512);

  // Parallel raked gravel lines
  ctx.strokeStyle = 'rgba(130, 122, 110, 0.36)';
  ctx.lineWidth = 4;
  for (let y = 12; y < 512; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Concentric raked ripples around two zen stone focal points
  [
    [185, 220, 105],
    [340, 310, 88],
  ].forEach(([cx, cy, maxR]) => {
    ctx.fillStyle = '#dbd5ca';
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();
    for (let r = 24; r <= maxR; r += 14) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Natural pebble-lined koi pond bed texture (512px). */
function createPondBedTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
  grad.addColorStop(0, '#133a44');
  grad.addColorStop(0.55, '#1d525c');
  grad.addColorStop(0.85, '#3b6a64');
  grad.addColorStop(1, '#58745e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Submerged smooth river pebbles
  for (let i = 0; i < 240; i++) {
    const x = hash(i * 17.3) * 512;
    const y = hash(i * 29.1) * 512;
    const rx = 5 + hash(i * 7.7) * 11;
    const ry = 4 + hash(i * 11.3) * 8;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(148, 163, 155, 0.34)'
        : i % 3 === 1
        ? 'rgba(71, 95, 88, 0.4)'
        : 'rgba(180, 165, 132, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, hash(i) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Translucent shimmering water caustic/ripple texture (256px). */
function createPondWaterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2d8a9e';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 55; i++) {
    const x = hash(i * 13.1) * 256;
    const y = hash(i * 23.7) * 256;
    const r = 10 + hash(i * 5.9) * 22;
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBannerSprite(
  title: string,
  matchScore: number,
  isSelected: boolean,
  isDark: boolean
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 380;
  c.height = 104;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isDark ? 'rgba(20, 26, 33, 0.92)' : 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = isSelected ? '#f59e0b' : '#0f766e';
  ctx.lineWidth = isSelected ? 6 : 4;

  ctx.beginPath();
  ctx.roundRect(10, 10, 360, 84, 18);
  ctx.fill();
  ctx.stroke();

  const shortTitle = title.length > 23 ? `${title.slice(0, 22)}…` : title;
  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(shortTitle, 190, 44);

  ctx.fillStyle = isSelected ? '#d97706' : '#059669';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    isSelected ? `★ ${matchScore}% Great Fit · Picked` : `${matchScore}% Great Fit`,
    190,
    76
  );

  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    })
  );
  sp.scale.set(5.6, 1.54, 1);
  return sp;
}

export const CareerBasecamp3D: React.FC<CareerBasecamp3DProps> = ({
  reports,
  activeReportId,
  onSelectReport,
  reducedMotion = false,
}) => {
  const [hoveredReport, setHoveredReport] = useState<CareerPossibilityReport | null>(null);
  const onSelectRef = useRef(onSelectReport);
  onSelectRef.current = onSelectReport;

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

      const getBgHex = (dk: boolean, hw: boolean) =>
        hw ? 0x1b122b : dk ? 0x101827 : 0xdce5ec;

      scene.background = new THREE.Color(getBgHex(isDark, isHalloween));
      const fog = new THREE.Fog(getBgHex(isDark, isHalloween), 62, 145);
      scene.fog = fog;

      camera.fov = 42;
      camera.far = 250;
      camera.position.set(20.5, 16.8, 20.5);
      camera.updateProjectionMatrix();

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.target.set(0, 1.5, 0.5);
      const lockedDist = camera.position.distanceTo(controls.target);
      controls.minDistance = lockedDist;
      controls.maxDistance = lockedDist;
      controls.minPolarAngle = Math.PI * 0.16;
      controls.maxPolarAngle = Math.PI * 0.45;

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

      // Lighting
      const hemiLight = new THREE.HemisphereLight(
        isHalloween ? 0xc084fc : isDark ? 0x93c5fd : 0xfff8eb,
        isHalloween ? 0x26143a : isDark ? 0x1e293b : 0x4b5e43,
        isDark ? 0.72 : 0.95
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        isHalloween ? 0xfdba74 : isDark ? 0xc7d2fe : 0xfff3d6,
        isDark ? 1.25 : 2.35
      );
      sunLight.position.set(28, 44, 22);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 115;
      const shadowBound = 28;
      sunLight.shadow.camera.left = -shadowBound;
      sunLight.shadow.camera.right = shadowBound;
      sunLight.shadow.camera.top = shadowBound;
      sunLight.shadow.camera.bottom = -shadowBound;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // Procedural Textures & Materials
      const kawaraTex = trackTex(createKawaraRoofTexture());
      const shingleTex = trackTex(createCedarShingleTexture());
      const shojiTex = trackTex(createShojiLatticeTexture());
      const zenGravelTex = trackTex(createZenGravelTexture());
      const pondBedTex = trackTex(createPondBedTexture());
      const pondWaterTex = trackTex(createPondWaterTexture());

      const materials = {
        grass: trackMat(new THREE.MeshStandardMaterial({ color: 0x597944, roughness: 0.92 })),
        earth: trackMat(new THREE.MeshStandardMaterial({ color: 0x4a3f35, roughness: 0.95 })),
        gravel: trackMat(new THREE.MeshStandardMaterial({ color: 0xcbc4b8, roughness: 0.9 })),
        zenGravel: trackMat(new THREE.MeshStandardMaterial({ map: zenGravelTex, roughness: 0.9 })),
        stone: trackMat(new THREE.MeshStandardMaterial({ color: 0x868c92, roughness: 0.86, flatShading: true })),
        mossStone: trackMat(new THREE.MeshStandardMaterial({ color: 0x677c58, roughness: 0.88, flatShading: true })),
        darkWood: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b271c, roughness: 0.78 })),
        warmWood: trackMat(new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.72 })),
        plaster: trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.86 })),
        tatami: trackMat(new THREE.MeshStandardMaterial({ color: 0xbeb985, roughness: 0.85 })),
        shoji: trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: shojiTex,
            emissive: 0xffb74d,
            emissiveIntensity: isDark ? 0.75 : 0.22,
            roughness: 0.65,
          })
        ),
        lanternGlow: trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfff7d6,
            emissive: 0xf59e0b,
            emissiveIntensity: isDark ? 1.5 : 0.65,
            roughness: 0.4,
          })
        ),
        roofTile: trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: kawaraTex,
            roughness: 0.52,
            metalness: 0.18,
          })
        ),
        shingleRoof: trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: shingleTex,
            roughness: 0.88,
          })
        ),
        roofTrim: trackMat(new THREE.MeshStandardMaterial({ color: 0xdedad3, roughness: 0.6 })),
        solarPanel: trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0x1e3a5f,
            roughness: 0.16,
            metalness: 0.65,
            clearcoat: 0.9,
          })
        ),
        pondBed: trackMat(new THREE.MeshStandardMaterial({ map: pondBedTex, roughness: 0.92 })),
        pondWater: trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0x7dd3fc,
            map: pondWaterTex,
            roughness: 0.12,
            metalness: 0.18,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
            transparent: true,
            opacity: 0.72,
          })
        ),
        vermilion: trackMat(new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.48 })),
        cedarMats: [0x1f3f26, 0x2c5230, 0x3b6738, 0x4d7a40, 0x26492a].map((c) =>
          trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, flatShading: true }))
        ),
        mapleMats: [0xb9382c, 0xd4552f, 0x992822].map((c) =>
          trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, flatShading: true }))
        ),
        hedge: trackMat(new THREE.MeshStandardMaterial({ color: 0x456f36, roughness: 0.9, flatShading: true })),
        bamboo: trackMat(new THREE.MeshStandardMaterial({ color: 0x6ea044, roughness: 0.58 })),
        bambooNode: trackMat(new THREE.MeshStandardMaterial({ color: 0x4d732d, roughness: 0.68 })),
        bambooLeaf: trackMat(
          new THREE.MeshStandardMaterial({ color: 0x5c913b, roughness: 0.78, side: THREE.DoubleSide })
        ),
        lilyPad: trackMat(new THREE.MeshStandardMaterial({ color: 0x3d7c36, roughness: 0.72 })),
        lotusPink: trackMat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.55 })),
        soil: trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.95 })),
      };

      // ---------- Wide Seamless Meadow & Village Ground Platform ----------
      const diorama = new THREE.Group();
      scene.add(diorama);

      const meadowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isDark ? 0x16241b : 0x7a9964,
          roughness: 0.95,
        })
      );
      const meadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(260, 260)), meadowMat);
      meadow.rotation.x = -Math.PI / 2;
      meadow.position.y = -1.25;
      meadow.receiveShadow = true;
      scene.add(meadow);

      const baseBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(68, 1.2, 54)), materials.earth);
      baseBox.position.y = -0.6;
      baseBox.receiveShadow = true;
      diorama.add(baseBox);

      const grassTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(67.4, 0.15, 53.4)),
        materials.grass
      );
      grassTop.position.y = 0.05;
      grassTop.receiveShadow = true;
      diorama.add(grassTop);

      // Gravel Garden Pathways + Flat Stepping Flagstones
      const flagstoneGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 7));
      function addPath(x: number, z: number, w: number, d: number, rotY = 0) {
        const path = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, d)), materials.gravel);
        path.position.set(x, 0.14, z);
        path.rotation.y = rotY;
        path.receiveShadow = true;
        diorama.add(path);

        // Scatter stepping flagstones down the center of the path
        const longAxis = Math.max(w, d);
        const count = Math.max(2, Math.floor(longAxis / 1.8));
        for (let i = 0; i < count; i++) {
          const frac = (i + 0.5) / count - 0.5;
          const fs = new THREE.Mesh(flagstoneGeo, materials.stone);
          const lx = w >= d ? frac * (w - 1.2) : (hash(i * 7.1 + x) - 0.5) * 0.45;
          const lz = d > w ? frac * (d - 1.2) : (hash(i * 11.3 + z) - 0.5) * 0.45;
          const rx = lx * Math.cos(rotY) - lz * Math.sin(rotY);
          const rz = lx * Math.sin(rotY) + lz * Math.cos(rotY);
          fs.position.set(x + rx, 0.16, z + rz);
          fs.scale.set(0.9 + hash(i * 3.3) * 0.35, 1, 0.8 + hash(i * 5.1) * 0.3);
          fs.rotation.y = hash(i * 9.7) * Math.PI;
          fs.receiveShadow = true;
          diorama.add(fs);
        }
      }

      addPath(0, 0.5, 24, 2.5);
      addPath(0, -1, 2.5, 24);
      addPath(-7.8, 6.2, 8.2, 2.1, 0.25);
      addPath(8.5, 5.5, 7.2, 2.1, -0.3);

      // ---------- Procedural Japanese Pavilion Builder ----------
      function createCurvedRoof(
        width: number,
        depth: number,
        height: number,
        roofMat: THREE.Material
      ) {
        const roofGroup = new THREE.Group();
        const halfW = width * 0.5;
        const shape = new THREE.Shape();
        shape.moveTo(-halfW, 0);
        shape.quadraticCurveTo(-halfW * 0.42, height * 0.36, 0, height);
        shape.quadraticCurveTo(halfW * 0.42, height * 0.36, halfW, 0);
        shape.lineTo(halfW, -0.18);
        shape.quadraticCurveTo(halfW * 0.42, height * 0.36 - 0.18, 0, height - 0.18);
        shape.quadraticCurveTo(-halfW * 0.42, height * 0.36 - 0.18, -halfW, -0.18);
        shape.closePath();

        const roofGeo = trackGeo(
          new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.06,
            bevelSegments: 2,
            curveSegments: 14,
          })
        );
        roofGeo.translate(0, 0, -depth * 0.5);

        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofGroup.add(roofMesh);

        // White-plaster gable end triangles (tsuma)
        const gableShape = new THREE.Shape();
        gableShape.moveTo(-halfW * 0.78, -0.05);
        gableShape.lineTo(0, height * 0.88);
        gableShape.lineTo(halfW * 0.78, -0.05);
        gableShape.closePath();
        const gableGeo = trackGeo(new THREE.ShapeGeometry(gableShape));
        [-depth * 0.48, depth * 0.48].forEach((zPos, idx) => {
          const gable = new THREE.Mesh(gableGeo, materials.plaster);
          gable.position.set(0, 0, zPos);
          if (idx === 0) gable.rotation.y = Math.PI;
          roofGroup.add(gable);
        });

        // Sculpted white ridge beam & upturned onigawara ridge-end caps
        const ridge = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, 0.24, depth + 0.4)),
          materials.roofTrim
        );
        ridge.position.set(0, height + 0.06, 0);
        ridge.castShadow = true;
        roofGroup.add(ridge);

        [-depth * 0.5 - 0.18, depth * 0.5 + 0.18].forEach((zPos) => {
          const cap = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.4, 0.42, 0.24)),
            materials.roofTrim
          );
          cap.position.set(0, height + 0.14, zPos);
          roofGroup.add(cap);
        });

        return roofGroup;
      }

      function createJapaneseHouse(options: {
        width?: number;
        depth?: number;
        wallHeight?: number;
        roofHeight?: number;
        twoStory?: boolean;
        useShingle?: boolean;
        hasWing?: boolean;
        hasCourtyard?: boolean;
        hasSolar?: boolean;
        hasKarahafu?: boolean;
      }) {
        const {
          width = 5.4,
          depth = 4.2,
          wallHeight = 2.2,
          roofHeight = 1.68,
          twoStory = false,
          useShingle = false,
          hasWing = false,
          hasCourtyard = false,
          hasSolar = false,
          hasKarahafu = false,
        } = options;

        const house = new THREE.Group();
        const roofMat = useShingle ? materials.shingleRoof : materials.roofTile;

        // Stone plinth & warm wooden engawa veranda
        const foundation = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width + 0.72, 0.38, depth + 0.72)),
          materials.stone
        );
        foundation.position.y = 0.19;
        foundation.castShadow = true;
        foundation.receiveShadow = true;
        house.add(foundation);

        const engawa = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width + 1.24, 0.14, depth + 1.24)),
          materials.warmWood
        );
        engawa.position.y = 0.42;
        engawa.castShadow = true;
        engawa.receiveShadow = true;
        house.add(engawa);

        // Plaster walls + glowing shoji lattice screens on front & sides
        const wallCore = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width, wallHeight, depth)),
          materials.plaster
        );
        wallCore.position.y = 0.48 + wallHeight * 0.5;
        wallCore.castShadow = true;
        wallCore.receiveShadow = true;
        house.add(wallCore);

        const shojiFrontBack = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width * 0.76, wallHeight * 0.8, depth + 0.06)),
          materials.shoji
        );
        shojiFrontBack.position.y = 0.48 + wallHeight * 0.46;
        house.add(shojiFrontBack);

        const shojiSides = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width + 0.06, wallHeight * 0.74, depth * 0.62)),
          materials.shoji
        );
        shojiSides.position.y = 0.48 + wallHeight * 0.46;
        house.add(shojiSides);

        // Structural dark cedar posts & veranda eaves columns
        const pillarGeo = trackGeo(new THREE.BoxGeometry(0.18, wallHeight + 0.08, 0.18));
        [
          [-width * 0.5, -depth * 0.5],
          [width * 0.5, -depth * 0.5],
          [-width * 0.5, depth * 0.5],
          [width * 0.5, depth * 0.5],
          [0, depth * 0.5],
          [0, -depth * 0.5],
        ].forEach(([px, pz]) => {
          const pillar = new THREE.Mesh(pillarGeo, materials.darkWood);
          pillar.position.set(px, 0.48 + wallHeight * 0.5, pz);
          pillar.castShadow = true;
          house.add(pillar);
        });

        const postGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.08, wallHeight, 8));
        [
          [-width * 0.5 - 0.48, depth * 0.5 + 0.48],
          [width * 0.5 + 0.48, depth * 0.5 + 0.48],
          [-width * 0.5 - 0.48, -depth * 0.5 - 0.48],
          [width * 0.5 + 0.48, -depth * 0.5 - 0.48],
        ].forEach(([px, pz]) => {
          const post = new THREE.Mesh(postGeo, materials.darkWood);
          post.position.set(px, 0.48 + wallHeight * 0.5, pz);
          post.castShadow = true;
          house.add(post);
        });

        const topY = 0.48 + wallHeight;

        if (twoStory) {
          const skirtRoof = createCurvedRoof(width + 1.9, depth + 1.9, 0.78, roofMat);
          skirtRoof.position.y = topY - 0.08;
          house.add(skirtRoof);

          const w2 = width * 0.68;
          const d2 = depth * 0.68;
          const h2 = wallHeight * 0.82;

          const upperWalls = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(w2, h2, d2)),
            materials.plaster
          );
          upperWalls.position.y = topY + 0.36 + h2 * 0.5;
          upperWalls.castShadow = true;
          house.add(upperWalls);

          const upperShoji = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(w2 * 0.72, h2 * 0.72, d2 + 0.06)),
            materials.shoji
          );
          upperShoji.position.y = topY + 0.36 + h2 * 0.48;
          house.add(upperShoji);

          const mainRoof = createCurvedRoof(w2 + 1.8, d2 + 1.8, roofHeight * 0.92, roofMat);
          mainRoof.position.y = topY + 0.36 + h2;
          house.add(mainRoof);
        } else {
          const mainRoof = createCurvedRoof(width + 1.9, depth + 1.9, roofHeight, roofMat);
          mainRoof.position.y = topY;
          house.add(mainRoof);

          // Sleek modern-traditional rooftop solar panel array (inspired by left house in reference!)
          if (hasSolar) {
            const solar = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(1.7, 0.08, 2.3)),
              materials.solarPanel
            );
            solar.position.set(width * 0.27, topY + roofHeight * 0.56, 0);
            solar.rotation.z = -0.44;
            house.add(solar);
          }
        }

        // Curved karahafu arched entrance gable porch (inspired by bottom-right pavilion in reference!)
        if (hasKarahafu) {
          const porchRoof = createCurvedRoof(2.5, 1.5, 0.78, roofMat);
          porchRoof.position.set(0, topY - 0.18, depth * 0.5 + 0.62);
          house.add(porchRoof);

          const hangLantern = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
            materials.lanternGlow
          );
          hangLantern.scale.set(0.85, 1.25, 0.85);
          hangLantern.position.set(0, topY - 0.52, depth * 0.5 + 1.05);
          house.add(hangLantern);
        }

        if (hasWing) {
          const wingW = width * 0.55;
          const wingD = depth * 0.62;
          const wingH = wallHeight * 0.88;
          const wingGroup = new THREE.Group();

          const wingBase = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(wingW + 0.5, 0.38, wingD + 0.5)),
            materials.stone
          );
          wingBase.position.y = 0.19;
          wingGroup.add(wingBase);

          const wingWall = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(wingW, wingH, wingD)),
            materials.plaster
          );
          wingWall.position.y = 0.45 + wingH * 0.5;
          wingWall.castShadow = true;
          wingGroup.add(wingWall);

          const wingShoji = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(wingW * 0.72, wingH * 0.74, wingD + 0.05)),
            materials.shoji
          );
          wingShoji.position.y = 0.45 + wingH * 0.48;
          wingGroup.add(wingShoji);

          const wingRoof = createCurvedRoof(wingW + 1.35, wingD + 1.35, roofHeight * 0.76, roofMat);
          wingRoof.position.y = 0.45 + wingH;
          wingRoof.rotation.y = Math.PI * 0.5;
          wingGroup.add(wingRoof);

          wingGroup.position.set(width * 0.55, 0, depth * 0.35);
          house.add(wingGroup);
        }

        // Enclosed tile-capped Zen courtyard wall + tatami deck & stone water basin (Center Grand Villa)
        if (hasCourtyard) {
          const cy = new THREE.Group();
          const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.14, 2.8)), materials.tatami);
          deck.position.set(-0.6, 0.18, depth * 0.5 + 1.9);
          deck.receiveShadow = true;
          cy.add(deck);

          // Low white plaster courtyard walls with dark tile coping
          [
            { x: -0.6, z: depth * 0.5 + 3.35, w: 4.5, d: 0.24 },
            { x: -2.85, z: depth * 0.5 + 1.95, w: 0.24, d: 2.9 },
          ].forEach((wl) => {
            const wall = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(wl.w, 1.05, wl.d)),
              materials.plaster
            );
            wall.position.set(wl.x, 0.52, wl.z);
            wall.castShadow = true;
            wall.receiveShadow = true;
            cy.add(wall);

            const coping = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(wl.w + 0.14, 0.14, wl.d + 0.14)),
              materials.roofTile
            );
            coping.position.set(wl.x, 1.08, wl.z);
            cy.add(coping);
          });

          // Tiny stone tsukubai water basin inside courtyard
          const basin = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.42, 0.34, 0.42, 10)),
            materials.stone
          );
          basin.position.set(-1.6, 0.32, depth * 0.5 + 2.2);
          cy.add(basin);

          house.add(cy);
        }

        return house;
      }

      // ---------- Place 6 Distinct Japanese Pavilions (Interactive Career Quest Houses) ----------
      const houseConfigs = [
        {
          x: 0,
          z: -1.8,
          rot: 0,
          opts: { width: 6.4, depth: 5.0, twoStory: true, hasWing: true, hasCourtyard: true },
        },
        {
          x: -10.5,
          z: -10.5,
          rot: Math.PI * 0.25,
          opts: { width: 5.0, depth: 4.0, useShingle: true },
        },
        {
          x: -11.6,
          z: 2.2,
          rot: Math.PI * 0.5,
          opts: { width: 5.6, depth: 4.2, hasSolar: true },
        },
        {
          x: 11.6,
          z: 2.5,
          rot: -Math.PI * 0.5,
          opts: { width: 5.2, depth: 4.0, hasWing: true, hasKarahafu: true },
        },
        {
          x: 10.5,
          z: -10.0,
          rot: -Math.PI * 0.2,
          opts: { width: 5.4, depth: 4.2, useShingle: true },
        },
        {
          x: 8.6,
          z: 12.2,
          rot: Math.PI * 0.12,
          opts: { width: 4.8, depth: 3.8, hasKarahafu: true },
        },
      ];

      const clickableMeshes: THREE.Object3D[] = [];
      const selectionRings: THREE.Mesh[] = [];

      houseConfigs.forEach(({ x, z, rot, opts }, idx) => {
        const h = createJapaneseHouse(opts);
        h.position.set(x, 0.1, z);
        h.rotation.y = rot;
        diorama.add(h);

        const rep = reports[idx];
        if (rep) {
          const isSelected = rep.id === activeReportId || rep.isSelectedPath;

          h.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.userData = { report: rep };
              clickableMeshes.push(obj);
            }
          });

          const banner = makeBannerSprite(rep.title, rep.matchScore, isSelected, isDark);
          banner.position.set(x, opts.twoStory ? 7.9 : 5.7, z);
          diorama.add(banner);

          if (isSelected) {
            const ring = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(4.5, 0.1, 8, 36)),
              trackMat(
                new THREE.MeshBasicMaterial({
                  color: 0xf59e0b,
                  transparent: true,
                  opacity: 0.85,
                })
              )
            );
            ring.rotation.x = Math.PI / 2;
            ring.position.set(x, 0.2, z);
            diorama.add(ring);
            selectionRings.push(ring);
          }
        }
      });

      // Miniature Raked-Gravel Zen Rock Garden (next to West Eco-Tech Studio, matching reference!)
      const zenGarden = new THREE.Group();
      zenGarden.position.set(-11.8, 0.15, 7.6);
      const zenBed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.2, 0.08, 4.2)),
        materials.zenGravel
      );
      zenBed.receiveShadow = true;
      zenGarden.add(zenBed);

      [
        [-0.9, 0.35, -0.45, 0.65],
        [0.95, 0.28, 0.55, 0.52],
        [0.2, 0.22, -0.85, 0.38],
      ].forEach(([zx, zy, zz, zs], i) => {
        const zRock = new THREE.Mesh(
          trackGeo(makeOrganicBlobGeo(zs, 1, 1.2, 0.72, 1.0, 0.22, 140 + i)),
          materials.stone
        );
        zRock.position.set(zx, zy, zz);
        zRock.castShadow = true;
        zenGarden.add(zRock);
      });
      diorama.add(zenGarden);

      // Neat Raised Vegetable Garden Beds (East side, matching reference!)
      const vegGroup = new THREE.Group();
      vegGroup.position.set(14.6, 0.14, 9.6);
      [-1.3, 1.3].forEach((vz) => {
        const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.18, 1.8)), materials.soil);
        bed.position.set(0, 0.09, vz);
        bed.receiveShadow = true;
        vegGroup.add(bed);
        for (let r = 0; r < 5; r++) {
          const sprout = new THREE.Mesh(
            trackGeo(makeOrganicBlobGeo(0.24, 1, 1.15, 0.72, 1.15, 0.25, r * 7 + vz * 10)),
            materials.cedarMats[(r + 2) % materials.cedarMats.length]
          );
          sprout.position.set(-1.5 + r * 0.75, 0.26, vz);
          vegGroup.add(sprout);
        }
      });
      diorama.add(vegGroup);

      // ---------- Lively, Layered Japanese Koi Pond, Arched Bridge & Articulated Koi ----------
      const pondGroup = new THREE.Group();
      pondGroup.position.set(-4.2, 0.12, 12.6);
      diorama.add(pondGroup);

      // Recessed pebble-lined pond floor visible through translucent water
      const pondBed = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.95, 3.55, 0.08, 28)),
        materials.pondBed
      );
      pondBed.scale.set(1.4, 1, 0.92);
      pondBed.position.y = -0.02;
      pondBed.receiveShadow = true;
      pondGroup.add(pondBed);

      // Glossy translucent shimmering water surface
      const pondWater = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.88, 3.65, 0.06, 28)),
        materials.pondWater
      );
      pondWater.scale.set(1.4, 1, 0.92);
      pondWater.position.y = 0.1;
      pondWater.receiveShadow = true;
      pondGroup.add(pondWater);

      // Animated Water Ripple Rings
      const pondRipples: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
      const rippleRingGeo = trackGeo(new THREE.RingGeometry(0.32, 0.4, 24));
      for (let i = 0; i < 4; i++) {
        const rMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        const rMesh = new THREE.Mesh(rippleRingGeo, rMat);
        rMesh.rotation.x = -Math.PI / 2;
        rMesh.position.set(-1.8 + i * 1.15, 0.135, i % 2 === 0 ? -0.65 : 0.7);
        pondGroup.add(rMesh);
        pondRipples.push({ mesh: rMesh, mat: rMat, phase: i * 0.25 });
      }

      // 6 Articulated Swimming Koi Fish (Kohaku, Yamabuki Gold, Sanke Calico, Ogon Pearl)
      interface KoiRig {
        group: THREE.Group;
        tailPivot: THREE.Group;
        phase: number;
        speed: number;
        radiusX: number;
        radiusZ: number;
        figure8: boolean;
      }
      const koiList: KoiRig[] = [];
      const koiConfigs = [
        { body: 0xf8fafc, spot: 0xea580c, rx: 2.3, rz: 1.35, speed: 0.56, fig8: false }, // Kohaku
        { body: 0xf59e0b, spot: 0xfef08a, rx: 3.1, rz: 1.8, speed: 0.48, fig8: true }, // Yamabuki Gold
        { body: 0xea580c, spot: 0xf8fafc, rx: 1.95, rz: 1.15, speed: 0.62, fig8: false }, // Red-White
        { body: 0xfef3c7, spot: 0x1e293b, rx: 2.75, rz: 1.55, speed: 0.52, fig8: false }, // Sanke Calico
        { body: 0xf97316, spot: 0xdc2626, rx: 2.5, rz: 1.45, speed: 0.44, fig8: true }, // Vermilion
        { body: 0xf1f5f9, spot: 0xfbbf24, rx: 3.35, rz: 1.9, speed: 0.5, fig8: false }, // Pearl Gold
      ];
      const koiBodyGeo = trackGeo(new THREE.SphereGeometry(0.16, 10, 8));
      const koiFinGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.22, 4));
      const koiTailGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.3, 4));

      koiConfigs.forEach((cfg, idx) => {
        const kg = new THREE.Group();
        const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.body, roughness: 0.32 }));
        const spotMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.spot, roughness: 0.35 }));

        const body = new THREE.Mesh(koiBodyGeo, bodyMat);
        body.scale.set(0.68, 0.52, 2.05);
        kg.add(body);

        // Distinctive Koi saddle spot on back
        const spot = new THREE.Mesh(koiBodyGeo, spotMat);
        spot.scale.set(0.58, 0.36, 0.95);
        spot.position.set(0, 0.045, 0.06);
        kg.add(spot);

        // Paired fanned pectoral fins
        [-1, 1].forEach((side) => {
          const fin = new THREE.Mesh(koiFinGeo, spotMat);
          fin.scale.set(1.1, 0.22, 1.0);
          fin.position.set(side * 0.13, -0.01, 0.06);
          fin.rotation.set(Math.PI * 0.5, 0, side * -0.95);
          kg.add(fin);
        });

        // Articulated swishing tail fin pivot
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0, -0.26);
        const tail = new THREE.Mesh(koiTailGeo, spotMat);
        tail.scale.set(0.45, 1.0, 1.15);
        tail.rotation.x = Math.PI * 0.5;
        tail.position.z = -0.14;
        tailPivot.add(tail);
        kg.add(tailPivot);

        kg.position.y = 0.055;
        pondGroup.add(kg);
        koiList.push({
          group: kg,
          tailPivot,
          phase: idx * 1.15,
          speed: cfg.speed,
          radiusX: cfg.rx,
          radiusZ: cfg.rz,
          figure8: cfg.fig8,
        });
      });

      // Floating Notched Lily Pads & Pink Lotus Blossoms
      const lilyPads: { group: THREE.Group; phase: number }[] = [];
      const padGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 14, 1, false, 0.25, Math.PI * 1.85));
      const petalGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.22, 5));
      [
        [-2.8, -1.35, 1.05, true],
        [-2.15, -1.65, 0.78, false],
        [-3.25, 0.65, 0.92, false],
        [-2.55, 1.45, 1.1, true],
        [-1.85, 1.75, 0.75, false],
        [2.65, -1.45, 0.95, false],
        [3.15, 0.95, 1.0, true],
        [2.45, 1.65, 0.76, false],
        [0.15, -2.05, 0.85, false],
      ].forEach(([lx, lz, ls, hasLotus], idx) => {
        const pg = new THREE.Group();
        const pad = new THREE.Mesh(padGeo, materials.lilyPad);
        pad.rotation.y = hash(idx * 9.3) * Math.PI * 2;
        pg.add(pad);

        if (hasLotus) {
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            const petal = new THREE.Mesh(petalGeo, materials.lotusPink);
            petal.position.set(Math.cos(a) * 0.09, 0.09, Math.sin(a) * 0.09);
            petal.rotation.set(Math.sin(a) * 0.65, a, -Math.cos(a) * 0.65);
            pg.add(petal);
          }
        }
        pg.scale.setScalar(ls as number);
        pg.position.set(lx as number, 0.135, lz as number);
        pondGroup.add(pg);
        lilyPads.push({ group: pg, phase: idx * 0.9 });
      });

      // 28 Sculpted Mossy Pond Boulders ringing the irregular pond shoreline
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2 + (hash(i * 3.7) - 0.5) * 0.12;
        const rScale = 0.95 + hash(i * 7.1) * 0.14;
        const rockSize = 0.34 + hash(i * 11.3) * 0.28;
        const rock = new THREE.Mesh(
          trackGeo(makeOrganicBlobGeo(rockSize, 1, 1.3, 0.68, 1.05, 0.24, 200 + i)),
          i % 3 === 0 ? materials.mossStone : materials.stone
        );
        rock.position.set(
          Math.cos(angle) * 5.25 * rScale,
          0.14 + hash(i * 5.3) * 0.08,
          Math.sin(angle) * 3.45 * rScale
        );
        rock.rotation.y = angle + hash(i * 2.1);
        rock.castShadow = true;
        rock.receiveShadow = true;
        pondGroup.add(rock);
      }

      // Curved Arched Wooden Footbridge (Taikobashi) spanning the pond bend
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(1.55, 0.1, 0);
      const plankGeo = trackGeo(new THREE.BoxGeometry(1.55, 0.09, 0.34));
      const postBGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.68, 6));
      const plankCount = 11;
      const railPtsL: THREE.Vector3[] = [];
      const railPtsR: THREE.Vector3[] = [];
      for (let i = 0; i < plankCount; i++) {
        const u = i / (plankCount - 1) - 0.5; // -0.5..+0.5
        const z = u * 4.0;
        const archY = 0.16 + Math.cos(u * Math.PI) * 0.54;
        const slope = -Math.sin(u * Math.PI) * 0.34;
        const plank = new THREE.Mesh(plankGeo, materials.warmWood);
        plank.position.set(0, archY, z);
        plank.rotation.x = slope;
        plank.castShadow = true;
        plank.receiveShadow = true;
        bridgeGroup.add(plank);

        railPtsL.push(new THREE.Vector3(-0.72, archY + 0.62, z));
        railPtsR.push(new THREE.Vector3(0.72, archY + 0.62, z));

        if (i === 0 || i === 3 || i === 5 || i === 7 || i === plankCount - 1) {
          [-0.72, 0.72].forEach((rx) => {
            const p = new THREE.Mesh(postBGeo, materials.darkWood);
            p.position.set(rx, archY + 0.34, z);
            p.castShadow = true;
            bridgeGroup.add(p);
          });
        }
      }
      [railPtsL, railPtsR].forEach((pts) => {
        const rail = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6, false)),
          materials.warmWood
        );
        rail.castShadow = true;
        bridgeGroup.add(rail);
      });
      pondGroup.add(bridgeGroup);

      // ---------- Curved Vermilion Torii Gates & Stone Toro Lanterns ----------
      function addToriiGate(tx: number, tz: number, rotY = 0, scale = 1) {
        const torii = new THREE.Group();
        [-1.12, 1.12].forEach((x) => {
          const base = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.19, 0.23, 0.35, 8)),
            materials.stone
          );
          base.position.set(x, 0.175, 0);
          torii.add(base);

          const post = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.13, 0.16, 3.15, 10)),
            materials.vermilion
          );
          post.position.set(x, 1.65, 0);
          post.castShadow = true;
          torii.add(post);
        });

        // Curved kasagi upper lintel + dark shimaki cap
        const kasagiCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.8, 3.24, 0),
          new THREE.Vector3(-0.8, 3.12, 0),
          new THREE.Vector3(0, 3.08, 0),
          new THREE.Vector3(0.8, 3.12, 0),
          new THREE.Vector3(1.8, 3.24, 0),
        ]);
        const kasagi = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(kasagiCurve, 14, 0.14, 8, false)),
          materials.vermilion
        );
        kasagi.castShadow = true;
        torii.add(kasagi);

        const capCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.88, 3.35, 0),
          new THREE.Vector3(0, 3.2, 0),
          new THREE.Vector3(1.88, 3.35, 0),
        ]);
        const topCap = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(capCurve, 12, 0.08, 6, false)),
          materials.roofTile
        );
        torii.add(topCap);

        const nuki = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.7, 0.16, 0.2)),
          materials.vermilion
        );
        nuki.position.y = 2.52;
        torii.add(nuki);

        torii.position.set(tx, 0.1, tz);
        torii.rotation.y = rotY;
        torii.scale.setScalar(scale);
        diorama.add(torii);
      }

      addToriiGate(0, 10.6, 0, 1.0);
      addToriiGate(-7.2, -5.6, Math.PI * 0.28, 0.78);

      function createLantern(lx: number, lz: number) {
        const lantern = new THREE.Group();
        const base = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.2, 0.32, 0.92, 6)),
          materials.stone
        );
        base.position.y = 0.46;
        base.castShadow = true;
        lantern.add(base);

        const lightBox = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.36, 0.34, 0.36)),
          materials.lanternGlow
        );
        lightBox.position.y = 1.08;
        lantern.add(lightBox);

        const cap = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.48, 0.34, 6)),
          materials.stone
        );
        cap.position.y = 1.4;
        cap.castShadow = true;
        lantern.add(cap);

        lantern.position.set(lx, 0.1, lz);
        diorama.add(lantern);
      }

      createLantern(-2.2, 7.2);
      createLantern(2.2, 7.2);
      createLantern(-4.8, -5.5);
      createLantern(4.5, 9.8);
      createLantern(-9.2, 11.4);

      // ---------- Lush Japanese Vegetation: Ruffled Cedars, Red Maples & Swaying Leafy Bamboo ----------
      const swayNodes: { obj: THREE.Object3D; phase: number; amp: number }[] = [];
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.25, 1.75, 6));
      const cedarT1 = trackGeo(makeRuffledConeGeo(1.42, 2.05, 8, 17));
      const cedarT2 = trackGeo(makeRuffledConeGeo(1.12, 1.85, 8, 29));
      const cedarT3 = trackGeo(makeRuffledConeGeo(0.8, 1.6, 7, 43));
      const cedarT4 = trackGeo(makeRuffledConeGeo(0.48, 1.25, 7, 59));

      function createCedarTree(tx: number, tz: number, scale = 1, seed = 1) {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, materials.darkWood);
        trunk.position.y = 0.85;
        trunk.castShadow = true;
        tree.add(trunk);

        const canopy = new THREE.Group();
        const pMat = materials.cedarMats[seed % materials.cedarMats.length];
        [
          [cedarT1, 1.82],
          [cedarT2, 2.75],
          [cedarT3, 3.62],
          [cedarT4, 4.38],
        ].forEach(([geo, y], idx) => {
          const tier = new THREE.Mesh(geo as THREE.BufferGeometry, pMat);
          tier.position.y = y as number;
          tier.rotation.y = hash(seed * 7 + idx * 13) * Math.PI * 2;
          tier.castShadow = true;
          tier.receiveShadow = true;
          canopy.add(tier);
        });
        tree.add(canopy);
        tree.position.set(tx, 0.1, tz);
        tree.scale.setScalar(scale);
        diorama.add(tree);
        swayNodes.push({ obj: canopy, phase: hash(seed * 5.3) * Math.PI * 2, amp: 0.018 });
      }

      [
        [-16.5, -15.5, 1.25],
        [-14.0, -16.8, 1.05],
        [-17.2, -11.5, 1.15],
        [-17.0, -4.5, 1.3],
        [-16.8, 8.5, 1.1],
        [-15.5, 14.5, 1.2],
        [-11.5, 16.5, 0.98],
        [-7.8, 17.5, 1.08],
        [15.8, -15.5, 1.25],
        [17.0, -11.0, 1.05],
        [16.8, -4.0, 1.2],
        [16.5, 9.5, 1.15],
        [15.0, 15.8, 1.3],
        [-3.5, -16.5, 1.15],
        [3.5, -16.2, 1.25],
        [-24.5, -18.0, 1.4],
        [-26.0, -6.0, 1.3],
        [-25.0, 8.0, 1.35],
        [-22.0, 19.0, 1.2],
        [24.5, -17.0, 1.35],
        [26.5, -4.0, 1.4],
        [25.0, 10.0, 1.25],
        [22.0, 19.5, 1.3],
        [-8.0, -22.0, 1.3],
        [8.0, -21.5, 1.35],
      ].forEach(([tx, tz, ts], i) => createCedarTree(tx, tz, ts, i + 1));

      // 3 Sculptural Japanese Red Maples (Momiji) framing courtyard & pond
      const maplePuffGeo = trackGeo(makeOrganicBlobGeo(1.05, 1, 1.35, 0.62, 1.2, 0.24, 311));
      [
        [-8.2, 12.6, 0.95],
        [5.4, -7.2, 1.05],
        [-5.8, -7.8, 0.88],
      ].forEach(([mx, mz, ms], idx) => {
        const maple = new THREE.Group();
        const stem = new THREE.Mesh(trunkGeo, materials.darkWood);
        stem.position.y = 0.9;
        stem.rotation.z = idx % 2 === 0 ? 0.14 : -0.14;
        stem.castShadow = true;
        maple.add(stem);

        const crown = new THREE.Group();
        [
          [0, 2.35, 0, 1.05],
          [0.75, 2.05, 0.35, 0.78],
          [-0.7, 2.15, -0.25, 0.82],
        ].forEach(([px, py, pz, ps], pi) => {
          const puff = new THREE.Mesh(
            maplePuffGeo,
            materials.mapleMats[(idx + pi) % materials.mapleMats.length]
          );
          puff.position.set(px, py, pz);
          puff.scale.setScalar(ps);
          puff.castShadow = true;
          crown.add(puff);
        });
        maple.add(crown);
        maple.position.set(mx, 0.1, mz);
        maple.scale.setScalar(ms);
        diorama.add(maple);
        swayNodes.push({ obj: crown, phase: idx * 2.1, amp: 0.022 });
      });

      // Living Bamboo Groves (Segmented Culms + Feathery Leaf Clusters + Breeze Sway)
      const bambooNodeGeo = trackGeo(new THREE.TorusGeometry(0.068, 0.014, 5, 10));
      const bambooLeafGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.65, 3));
      function addBambooGrove(cx: number, cz: number, count: number, spreadX: number, spreadZ: number, seed: number) {
        for (let i = 0; i < count; i++) {
          const bx = cx + (hash(seed + i * 7.3) - 0.5) * spreadX;
          const bz = cz + (hash(seed + i * 13.1) - 0.5) * spreadZ;
          const h = 3.2 + hash(seed + i * 5.7) * 2.3;
          const culm = new THREE.Group();

          const stalk = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.048, 0.064, h, 6)),
            materials.bamboo
          );
          stalk.position.y = h * 0.5;
          stalk.castShadow = true;
          culm.add(stalk);

          // Bamboo joint rings
          for (let y = 0.8; y < h - 0.5; y += 0.95) {
            const ring = new THREE.Mesh(bambooNodeGeo, materials.bambooNode);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = y;
            culm.add(ring);
          }

          // Delicate upper feathery leaf clusters
          for (let l = 0; l < 4; l++) {
            const a = (l / 4) * Math.PI * 2 + hash(seed + i + l);
            const leaf = new THREE.Mesh(bambooLeafGeo, materials.bambooLeaf);
            leaf.scale.set(1.1, 1.0, 0.18);
            leaf.position.set(Math.cos(a) * 0.26, h - 0.25 - l * 0.35, Math.sin(a) * 0.26);
            leaf.rotation.set(Math.sin(a) * 0.9, a, -Math.cos(a) * 0.9);
            culm.add(leaf);
          }

          culm.position.set(bx, 0.1, bz);
          diorama.add(culm);
          swayNodes.push({ obj: culm, phase: hash(seed + i * 3.1) * Math.PI * 2, amp: 0.038 });
        }
      }

      addBambooGrove(15.2, -2.5, 22, 4.4, 6.2, 400);
      addBambooGrove(-10.8, 13.8, 12, 3.2, 3.6, 500);

      // Low Clipped Garden Hedges lining paths & courtyard corners
      const hedgeGeo = trackGeo(makeOrganicBlobGeo(0.62, 1, 1.45, 0.72, 1.05, 0.22, 610));
      [
        [-5.2, 4.6],
        [-3.4, 4.6],
        [4.8, 4.6],
        [6.4, 4.6],
        [-8.6, 7.6],
        [5.2, -3.5],
        [-5.6, -3.5],
      ].forEach(([hx, hz], i) => {
        const hMesh = new THREE.Mesh(hedgeGeo, materials.hedge);
        hMesh.position.set(hx, 0.38, hz);
        hMesh.rotation.y = i * 0.7;
        hMesh.castShadow = true;
        diorama.add(hMesh);
      });

      // Gentle Drifting Sunlight / Firefly Motes across the Village & Pond
      const MOTE_COUNT = 38;
      const motePositions = new Float32Array(MOTE_COUNT * 3);
      const motePhases = new Float32Array(MOTE_COUNT);
      for (let i = 0; i < MOTE_COUNT; i++) {
        motePositions[i * 3] = (hash(i * 7.7) - 0.5) * 32;
        motePositions[i * 3 + 1] = 0.8 + hash(i * 11.3) * 5.2;
        motePositions[i * 3 + 2] = (hash(i * 17.9) - 0.5) * 28;
        motePhases[i] = hash(i * 23.1) * Math.PI * 2;
      }
      const moteGeo = trackGeo(new THREE.BufferGeometry());
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
      const moteMat = trackMat(
        new THREE.PointsMaterial({
          color: isDark ? 0xfde68a : 0xfffbeb,
          size: isDark ? 0.22 : 0.16,
          transparent: true,
          opacity: isDark ? 0.75 : 0.48,
          depthWrite: false,
        })
      );
      diorama.add(new THREE.Points(moteGeo, moteMat));

      // ---------- Raycasting for Click & Hover on Career Houses ----------
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const rep = hits[0].object.userData.report as CareerPossibilityReport;
          container.style.cursor = 'pointer';
          setHoveredReport(rep);
        } else {
          container.style.cursor = 'grab';
          setHoveredReport(null);
        }
      };

      const onClick = (e: MouseEvent) => {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const rep = hits[0].object.userData.report as CareerPossibilityReport;
          onSelectRef.current(rep.id);
        }
      };

      container.addEventListener('pointerdown', onPointerDown);
      container.addEventListener('pointermove', onPointerMove);
      container.addEventListener('click', onClick);

      const observer = new MutationObserver(() => {
        isDark = checkDark();
        isHalloween = checkHalloween();
        const bgHex = getBgHex(isDark, isHalloween);
        scene.background = new THREE.Color(bgHex);
        fog.color.setHex(bgHex);
        meadowMat.color.setHex(isHalloween ? 0x221536 : isDark ? 0x16241b : 0x7a9964);
        materials.shoji.emissiveIntensity = isDark || isHalloween ? 0.78 : 0.22;
        materials.lanternGlow.emissiveIntensity = isDark || isHalloween ? 1.55 : 0.65;
        sunLight.intensity = isDark ? 1.25 : 2.35;
        moteMat.color.setHex(isHalloween ? 0xfb923c : isDark ? 0xfde68a : 0xfffbeb);
        moteMat.opacity = isDark || isHalloween ? 0.75 : 0.48;
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      let frameId = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.getElapsedTime();

        selectionRings.forEach((r, idx) => {
          const s = 1 + Math.sin(t * 2.5 + idx) * 0.03;
          r.scale.set(s, s, 1);
        });

        // Breeze sway on bamboo groves, cedars & maples
        for (let i = 0; i < swayNodes.length; i++) {
          const sn = swayNodes[i];
          sn.obj.rotation.z = Math.sin(t * 1.35 + sn.phase) * sn.amp;
          sn.obj.rotation.x = Math.cos(t * 0.95 + sn.phase) * (sn.amp * 0.6);
        }

        // Shimmering pond water caustic drift & ripple rings
        pondWater.position.y = 0.1 + Math.sin(t * 1.6) * 0.01;
        pondWaterTex.offset.x = t * 0.025;
        pondWaterTex.offset.y = t * 0.018;

        pondRipples.forEach((r) => {
          const cycle = (t * 0.34 + r.phase) % 1;
          const s = 0.45 + cycle * 3.1;
          r.mesh.scale.set(s, s, 1);
          r.mat.opacity = (1 - cycle) * 0.42;
        });

        // Gently bobbing lily pads
        lilyPads.forEach((lp) => {
          lp.group.position.y = 0.135 + Math.sin(t * 1.9 + lp.phase) * 0.01;
          lp.group.rotation.y += dt * 0.04;
        });

        // Articulated swimming Koi fish with swishing tails
        koiList.forEach((k) => {
          const ang = t * k.speed + k.phase;
          const nx = Math.cos(ang) * k.radiusX;
          const nz = k.figure8
            ? Math.sin(ang * 2) * (k.radiusZ * 0.65)
            : Math.sin(ang) * k.radiusZ;
          const dx = -Math.sin(ang) * k.radiusX;
          const dz = k.figure8
            ? Math.cos(ang * 2) * 2 * (k.radiusZ * 0.65)
            : Math.cos(ang) * k.radiusZ;

          k.group.position.x = nx;
          k.group.position.z = nz;
          k.group.position.y = 0.055 + Math.sin(t * 2.2 + k.phase) * 0.012;
          k.group.rotation.y = Math.atan2(dx, dz);
          k.tailPivot.rotation.y = Math.sin(t * 7.8 + k.phase * 2) * 0.42;
        });

        // Drifting sunlight/firefly motes
        for (let i = 0; i < MOTE_COUNT; i++) {
          motePositions[i * 3 + 1] += dt * 0.18;
          if (motePositions[i * 3 + 1] > 6.2) motePositions[i * 3 + 1] = 0.7;
          motePositions[i * 3] += Math.sin(t * 0.7 + motePhases[i]) * dt * 0.14;
        }
        moteGeo.attributes.position.needsUpdate = true;

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        container.removeEventListener('pointerdown', onPointerDown);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('click', onClick);
        controls.dispose();
        disposableTexs.forEach((tx) => tx.dispose());
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      };
    },
    [reports, activeReportId]
  );

  if (reducedMotion) {
    const careerNodes: TreeNodeItem[] = reports.map((r) => ({
      id: r.id,
      meta: `${r.cluster} · ${r.matchScore}% Great Fit`,
      title: r.title,
      subtitle: r.tagline,
      badge: r.isSelectedPath
        ? '★ Picked'
        : r.isShortlisted
        ? 'Shortlisted'
        : `${r.matchScore}% Match`,
      badgeTone: r.isSelectedPath
        ? 'amber'
        : r.isShortlisted
        ? 'emerald'
        : 'teal',
      dotColor: r.isSelectedPath ? '#f59e0b' : '#14b8a6',
      actionLabel: 'Open Quest →',
      onAction: () => onSelectRef.current(r.id),
      highlighted: activeReportId === r.id,
    }));

    return (
      <InteractiveTree2D
        rootTitle="Career Explorer Paths"
        rootSubtitle="2D Career Tree — drag to rank your favorites or click to explore"
        rootBadge={`${reports.length} Matches`}
        rootIcon={<Compass className="h-5 w-5" />}
        nodes={careerNodes}
        selectedId={activeReportId ?? null}
        onSelect={(id) => onSelectRef.current(id)}
      />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] shadow-lg">
      <div className="pointer-events-none absolute left-4 top-3 z-10 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-white/90 px-3.5 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-teal-800 shadow-xs backdrop-blur-md">
          Career Village Diorama · Click Any House to Explore
        </span>
      </div>

      <span className="pointer-events-none absolute bottom-3 right-4 z-10 rounded-full bg-slate-900/55 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
        Drag to orbit village
      </span>

      {hoveredReport && (
        <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-xl border border-teal-200 bg-white/95 px-3.5 py-2 text-xs text-slate-900 shadow-lg backdrop-blur-md">
          <p className="font-game font-bold text-teal-800">
            {hoveredReport.title} · {hoveredReport.matchScore}% Great Fit
          </p>
          <p className="text-[11px] text-slate-600">
            Click house to open Quest Card
          </p>
        </div>
      )}

      <ThreeCanvasBase
        className="h-[440px] w-full sm:h-[510px]"
        reducedMotion={reducedMotion}
        onMountScene={handleMount}
        fallback={
          <div className="flex flex-wrap gap-2 p-4">
            {reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectReport(r.id)}
                className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {r.title} ({r.matchScore}%)
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
};
