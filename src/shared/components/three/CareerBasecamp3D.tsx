import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass, RotateCcw } from 'lucide-react';
import { CareerPossibilityReport } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { getOptimalPixelRatio, shouldEnableThreeShadows } from './mobilePerf';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

interface CareerBasecamp3DProps {
  reports: CareerPossibilityReport[];
  activeReportId?: string;
  onSelectReport: (reportId: string) => void;
  reducedMotion?: boolean;
}

/* ------------------------------------------------------------------ */
/* Preserved Koi pond, boulder & label sprite procedural helpers      */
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
  seedVal: number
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
      seedVal * 13.7;
    const s = 1 + (hash(k) - 0.5) * jitter;
    pos.setXYZ(i, x * s * sx, y * s * sy, z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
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
  isDark: boolean,
  onTex?: (tex: THREE.CanvasTexture) => void,
  onMat?: (mat: THREE.SpriteMaterial) => void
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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  onTex?.(tex);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  onMat?.(mat);
  const sp = new THREE.Sprite(mat);
  // Scaled cleanly for Nihon Mura V.5 diorama world units
  sp.scale.set(17.5, 4.8, 1);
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
  const resetViewRef = useRef<(() => void) | null>(null);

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

      const getBgHex = (dk: boolean, hw: boolean) =>
        hw ? 0x1d1230 : dk ? 0x0f1a2e : 0xd9eef8;
      const getFloorHex = (dk: boolean, hw: boolean) =>
        hw ? 0x2a1e38 : dk ? 0x1d3024 : 0x7ca355;

      // Bright modern Three.js renderer & sky backdrop (mobile-tuned DPR & shadows)
      renderer.setPixelRatio(getOptimalPixelRatio());
      renderer.shadowMap.enabled = shouldEnableThreeShadows();
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark || isHalloween ? 1.0 : 1.16;
      const initBg = getBgHex(isDark, isHalloween);
      scene.background = new THREE.Color(initBg);
      const fog = new THREE.Fog(initBg, 165, 420);
      scene.fog = fog;

      // Deterministic PRNG matching Nihon Mura V.5 (seed = 7)
      let seed = 7;
      const rnd = (a = 0, b = 1) => {
        seed = (seed * 16807) % 2147483647;
        return a + (seed / 2147483647) * (b - a);
      };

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

      const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

      // Reference camera matches the Nihon Mura V.5 image (1408x768); P() maps image pixels to ground.
      const el = (38 * Math.PI) / 180;
      const D = 154;
      const ref = new THREE.PerspectiveCamera(28, 1408 / 768, 1, 900);
      ref.position.set(0, D * Math.sin(el), D * Math.cos(el));
      ref.lookAt(0, 0, 0);
      ref.updateMatrixWorld();

      const P = (u: number, v: number, y = 0): THREE.Vector3 => {
        const d = V(u / 704 - 1, 1 - v / 384, 0.5)
          .unproject(ref)
          .sub(ref.position);
        return ref.position.clone().addScaledVector(d, (y - ref.position.y) / d.y);
      };

      // Live camera matched to Nihon Mura V.5 reference angle & dynamic aspect FOV formula
      camera.near = 1;
      camera.far = 900;
      camera.position.copy(ref.position);

      const syncCameraFov = () => {
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 500;
        const a = w / h;
        camera.aspect = a;
        camera.fov =
          (2 *
            Math.atan(
              Math.tan((14 * Math.PI) / 180) * Math.max(1, 1408 / 768 / a)
            ) *
            180) /
          Math.PI;
        camera.updateProjectionMatrix();
      };
      syncCameraFov();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0, 0);
      controls.maxPolarAngle = 1.45;
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 30;
      controls.maxDistance = 300;
      controls.update();

      resetViewRef.current = () => {
        camera.position.copy(ref.position);
        controls.target.set(0, 0, 0);
        controls.update();
      };

      // Material cache matching Nihon Mura V.5
      const mats: Record<string, THREE.MeshStandardMaterial> = {};
      const M = (
        c: string,
        o?: THREE.MeshStandardMaterialParameters
      ): THREE.MeshStandardMaterial => {
        if (o) {
          return trackMat(
            new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9 }, o))
          );
        }
        if (!mats[c]) {
          mats[c] = trackMat(
            new THREE.MeshStandardMaterial({
              color: c,
              roughness: 0.9,
              flatShading: true,
            })
          );
        }
        return mats[c];
      };

      const add = (
        g: THREE.BufferGeometry,
        m: string | THREE.Material,
        x = 0,
        y = 0,
        z = 0,
        p: THREE.Object3D = scene
      ): THREE.Mesh => {
        trackGeo(g);
        const o = new THREE.Mesh(g, typeof m === 'string' ? M(m) : m);
        o.position.set(x, y, z);
        o.castShadow = true;
        o.receiveShadow = true;
        p.add(o);
        return o;
      };

      const box = (
        w: number,
        h: number,
        d: number,
        c: string | THREE.Material,
        x: number,
        y: number,
        z: number,
        p?: THREE.Object3D
      ) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);

      const cyl = (
        a: number,
        b: number,
        h: number,
        c: string | THREE.Material,
        x: number,
        y: number,
        z: number,
        p?: THREE.Object3D,
        n = 8
      ) => add(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z, p);

      const rock = (x: number, y: number, z: number, s: number, c = '#9a978e') => {
        const o = add(new THREE.DodecahedronGeometry(s), c, x, y, z);
        o.scale.y = 0.65;
        o.rotation.y = rnd(0, 6);
        return o;
      };

      const poly = (
        px: [number, number][],
        y: number,
        c: string | THREE.Material,
        depth = 0
      ) => {
        const s = new THREE.Shape(
          px.map((pt) => {
            const q = P(pt[0], pt[1], y);
            return new THREE.Vector2(q.x, -q.z);
          })
        );
        const g = depth
          ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false })
          : new THREE.ShapeGeometry(s);
        g.rotateX(-Math.PI / 2);
        return add(g, c, 0, y - depth, 0);
      };

      const line = (
        a: [number, number],
        b: [number, number],
        y: number,
        w: number,
        h: number,
        c: string | THREE.Material
      ) => {
        const A = P(a[0], a[1], y);
        const B = P(b[0], b[1], y);
        const o = box(
          A.distanceTo(B),
          h,
          w,
          c,
          (A.x + B.x) / 2,
          y,
          (A.z + B.z) / 2
        );
        o.rotation.y = Math.atan2(A.z - B.z, B.x - A.x);
        return o;
      };

      // Roof textures: tile ribs or wood shingles (exact 1:1 canvas generation)
      const tex = (base: string, dark: string, shingle = false) => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const g = c.getContext('2d')!;
        g.fillStyle = base;
        g.fillRect(0, 0, 128, 128);
        if (shingle) {
          for (let y = 0; y < 128; y += 16) {
            for (let x = 0; x < 128; x += 7) {
              g.fillStyle = `rgba(${rnd() > 0.5 ? '0,0,0' : '255,220,180'},${rnd(0, 0.22)})`;
              g.fillRect(x, y, 6, 16);
            }
            g.fillStyle = dark;
            g.fillRect(0, y, 128, 3);
          }
        } else {
          for (let x = 0; x < 128; x += 16) {
            g.fillStyle = dark;
            g.fillRect(x, 0, 6, 128);
            g.fillStyle = '#ffffff22';
            g.fillRect(x + 9, 0, 3, 128);
            for (let y = 0; y < 128; y += 21) {
              g.fillStyle = dark;
              g.fillRect(x, y, 16, 2);
            }
          }
        }
        const t = trackTex(new THREE.CanvasTexture(c));
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(0.22, 0.22);
        t.colorSpace = THREE.SRGBColorSpace;
        return M('#fff', { map: t, side: THREE.DoubleSide });
      };

      const TILE = tex('#3b3b42', '#17171b');
      const TILE2 = tex('#6a5a4d', '#2e251f');
      const SHIN = tex('#806a52', '#33261b', true);
      const PLAIN = M('#34322f', { side: THREE.DoubleSide });

      const face = (
        p: THREE.Object3D,
        pts: number[][],
        uv: number[][],
        m: THREE.Material
      ) => {
        const v: number[] = [];
        const u: number[] = [];
        for (let i = 1; i < pts.length - 1; i++) {
          for (const j of [0, i, i + 1]) {
            v.push(...pts[j]);
            u.push(...uv[j]);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.computeVertexNormals();
        return add(g, m, 0, 0, 0, p);
      };

      // ridge along local x. r = ridge half-length (r==w gives a gable, r<w a hip)
      const roof = (
        p: THREE.Object3D,
        w: number,
        d: number,
        r: number,
        y: number,
        h: number,
        m: THREE.Material,
        gc?: string
      ) => {
        const a = [-w, y, d];
        const b = [w, y, d];
        const c = [w, y, -d];
        const e = [-w, y, -d];
        const L = [-r, y + h, 0];
        const Q = [r, y + h, 0];
        const s = Math.hypot(d, h);
        face(p, [a, b, Q, L], [[-w, 0], [w, 0], [r, s], [-r, s]], m);
        face(p, [c, e, L, Q], [[w, 0], [-w, 0], [-r, s], [r, s]], m);
        for (const [, y1, y2, z] of [
          [w, b, c, Q],
          [-w, e, a, L],
        ] as [number, number[], number[], number[]][]) {
          const gable = r >= w - 0.01;
          const q = gable
            ? [y1, y2, z].map((vv) => [vv[0] * 0.93, vv[1] - 0.15, vv[2] * 0.93])
            : [y1, y2, z];
          face(
            p,
            q,
            [[-d, 0], [d, 0], [0, s]],
            gable ? M(gc || '#d9d2c3', { side: THREE.DoubleSide }) : m
          );
        }
        box(r * 2 + 0.8, 0.6, 0.8, '#242326', 0, y + h + 0.2, 0, p);
        for (const x of [-r, r]) box(0.7, 1, 1, '#242326', x, y + h + 0.4, 0, p);
        for (const z of [-d, d]) box(w * 2, 0.35, 0.35, '#3a2c22', 0, y, z, p);
      };

      interface HouseOpts {
        H?: number;
        h?: number;
        e?: number;
        wood?: string;
        wall?: string;
        pane?: string;
        m: THREE.Material;
        z?: number;
        tier?: number;
        iri?: number;
        gc?: string;
      }

      const house = (
        L: [number, number],
        F: [number, number],
        Rt: [number, number],
        o: HouseOpts
      ) => {
        const a = P(L[0], L[1]);
        const b = P(F[0], F[1]);
        const c = P(Rt[0], Rt[1]);
        const g = new THREE.Group();
        const w = a.distanceTo(b) / 2;
        const d = c.distanceTo(b) / 2;
        g.position.copy(a).add(c).multiplyScalar(0.5);
        g.rotation.y = Math.atan2(a.z - b.z, b.x - a.x);
        scene.add(g);
        const H = o.H || 6;
        const wood = o.wood || '#4a3526';
        box(w * 2 + 2.4, 0.5, d * 2 + 2.4, '#7b5b3d', 0, 1, 0, g);
        for (const x of [-w, 0, w]) {
          for (const z of [-d, 0, d]) {
            box(0.5, 1, 0.5, '#3a2a1d', x, 0.5, z, g);
          }
        }
        box(w * 2, H, d * 2, o.wall || wood, 0, 1 + H / 2, 0, g);

        // Shoji screens, frames and posts on all four sides
        for (let side = 0; side < 4; side++) {
          const f = new THREE.Group();
          f.rotation.y = (side * Math.PI) / 2;
          g.add(f);
          const len = side % 2 ? d : w;
          const off = side % 2 ? w : d;
          const n = Math.max(3, Math.round((len * 2) / 2.3));
          const step = (len * 2) / n;
          for (let i = 0; i < n; i++) {
            const x = -len + step * (i + 0.5);
            if (i % 3 !== 2) {
              box(step * 0.82, H * 0.62, 0.12, o.pane || '#d8cdb4', x, 1 + H * 0.36, off + 0.05, f);
              for (const k of [-0.2, 0.2]) {
                box(0.08, H * 0.62, 0.1, wood, x + k * step, 1 + H * 0.36, off + 0.14, f);
              }
              box(step * 0.82, 0.09, 0.1, wood, x, 1 + H * 0.45, off + 0.14, f);
            }
            box(0.3, H, 0.3, wood, -len + step * i, 1 + H / 2, off + 0.1, f);
          }
          box(0.3, H, 0.3, wood, len, 1 + H / 2, off, f);
          box(len * 2, 0.35, 0.3, wood, 0, 1 + H * 0.72, off + 0.1, f);
        }

        const rg = new THREE.Group();
        g.add(rg);
        let rw = w;
        let rd = d;
        if (o.z) {
          rg.rotation.y = Math.PI / 2;
          rw = d;
          rd = w;
        }
        const y = 1 + H;
        const h = o.h || 5;
        const e = o.e || 2;
        if (o.tier) {
          roof(rg, rw + e, rd + e, rw * 0.8, y - 0.4, h * 0.5, o.m);
          box(rw * 1.5, h * 0.35, rd, wood, 0, y + h * 0.45, 0, rg);
          roof(rg, rw * 0.95, rd * 0.85, rw * 0.6, y + h * 0.55, h * 0.65, o.m, '#5b4330');
        } else if (o.iri) {
          roof(rg, rw + e, rd + e, rw * 0.6, y, h * 0.7, o.m);
          roof(rg, rw * 0.72, rd * 0.55, rw * 0.72, y + h * 0.5, h * 0.55, o.m);
        } else {
          roof(rg, rw + e * 0.7, rd + e, rw + e * 0.7, y, h, o.m, o.gc);
        }
        return { g, rg, w, d, rw, rd, y, h };
      };

      // ==================== LUSH MEADOW GROUND, HILLS, SLAB & PAVING ====================
      const flrMat = M('#7ca355');
      flrMat.color.setHex(getFloorHex(isDark, isHalloween));
      flrMat.roughness = 0.94;
      const flr = add(new THREE.PlaneGeometry(760, 760), flrMat, 0, -3.55, 0);
      flr.rotation.x = -Math.PI / 2;

      // Preserve exact PRNG draws for the 34 rolling background hills — now lush sunlit green mounds!
      const hillMats = [
        trackMat(new THREE.MeshStandardMaterial({ color: 0x6f994a, roughness: 0.94, flatShading: true })),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x7da657, roughness: 0.94, flatShading: true })),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x608840, roughness: 0.95, flatShading: true })),
      ];
      for (let i = 0; i < 34; i++) {
        const o = add(
          new THREE.IcosahedronGeometry(rnd(12, 22)),
          hillMats[i % hillMats.length],
          rnd(-150, 150),
          -9.5,
          rnd(-190, -125)
        );
        o.scale.y = 0.54;
        o.rotation.set(rnd(0, 3), rnd(0, 3), 0);
      }

      // Soft rolling hills framing left & right flanks (keeping the front camera vista open)
      [
        [-115, -55, 36, 0.42],
        [-138, 12, 34, 0.36],
        [-125, 78, 28, 0.3],
        [118, -50, 38, 0.44],
        [142, 18, 32, 0.35],
        [124, 80, 26, 0.28],
        [-75, -110, 40, 0.48],
        [75, -108, 42, 0.46],
        [0, -128, 46, 0.52],
      ].forEach(([hx, hz, hr, sy], idx) => {
        const mound = add(
          new THREE.IcosahedronGeometry(hr, 1),
          hillMats[idx % hillMats.length],
          hx,
          -6.5,
          hz
        );
        mound.scale.set(1.25, sy, 1.0);
        mound.rotation.y = idx * 0.9;
      });

      const edge: [number, number][] = [
        [70, 395],
        [715, 852],
        [1335, 385],
        [680, 28],
      ];
      poly(edge, -0.15, '#77736b', 3.4);
      poly(edge, 0, '#66753f', 0.15);
      edge.forEach((a, i) => {
        const b = edge[(i + 1) % 4];
        for (let k = 0; k < 13; k++) {
          const l = (t: number): [number, number] => [
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t,
          ];
          line(l(k / 13 + 0.003), l((k + 1) / 13 - 0.003), 0.1, 1.2, 0.8, '#a29e95');
        }
      });

      const paths: [number, number][][] = [
        [
          [420, 450],
          [520, 455],
          [560, 500],
          [650, 545],
          [745, 545],
          [840, 490],
          [905, 420],
          [900, 350],
          [835, 300],
          [800, 245],
          [740, 205],
        ],
        [
          [520, 455],
          [475, 385],
          [500, 340],
          [545, 310],
          [640, 250],
          [720, 230],
        ],
        [
          [560, 500],
          [480, 560],
          [430, 590],
        ],
        [
          [745, 545],
          [830, 590],
          [900, 640],
          [960, 650],
        ],
      ];

      const blob = (u: number, v: number, r: number, y: number, c: string) => {
        const q = P(u, v);
        const o = add(new THREE.CircleGeometry(r, 9), c, q.x, y, q.z);
        o.rotation.x = -Math.PI / 2;
        return o;
      };

      paths.forEach((p, n) => {
        for (let i = 1; i < p.length; i++) {
          const [a, b] = [p[i - 1], p[i]];
          for (let k = 0; k < 1; k += 0.1) {
            const u = a[0] + (b[0] - a[0]) * k;
            const v = a[1] + (b[1] - a[1]) * k;
            blob(u, v, n ? 2 : 3.4, 0.04 + n * 0.003, '#aaa294');
            for (let j = 0; j < 9; j++) {
              const q = P(u + rnd(-28, 28), v + rnd(-18, 18));
              rock(q.x, 0.08, q.z, rnd(0.12, 0.3), j % 2 ? '#bdb6a8' : '#8d877b');
            }
          }
          if (n) {
            for (let k = 0; k < 1; k += 0.25) {
              const q = P(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
              cyl(1, 1.1, 0.35, '#8f8d85', q.x, 0.25, q.z, scene, 6);
            }
          }
        }
      });

      // ==================== 5 HOUSES (6 CLICKABLE REPORT STRUCTURES) ====================
      const s = house([208, 420], [320, 488], [450, 420], {
        wall: '#e8e2d4',
        pane: '#3c352e',
        wood: '#54402f',
        m: PLAIN,
        H: 6.5,
        h: 7,
        e: 2,
      });
      const solarMat = M('#1d3566', { metalness: 0.5, roughness: 0.3 });
      for (let i = 0; i < 8; i++) {
        const sl = Math.atan(s.h / (s.rd + 2));
        const pv = box(
          1.5,
          0.15,
          3.2,
          solarMat,
          -6 + i * 1.6,
          s.y + s.h * 0.72 + 0.25,
          (s.rd + 2) * 0.28,
          s.rg
        );
        pv.rotation.x = sl;
      }
      for (let i = -3; i < 4; i++) {
        box(0.25, 1.8, 0.2, '#4a3526', s.rw + 1.4 * 0.93, s.y + 1.6, i * 0.5, s.rg);
      }

      const northHouse = house([545, 188], [607, 225], [690, 182], {
        m: SHIN,
        tier: 1,
        H: 5.5,
        h: 7,
      });
      const eastHouse = house([898, 310], [1040, 372], [1130, 318], {
        m: SHIN,
        H: 6.5,
        h: 7,
        e: 2.4,
        gc: '#5b4330',
      });
      const k = house([882, 522], [978, 590], [1100, 515], {
        m: TILE2,
        z: 1,
        H: 5.5,
        h: 6,
        gc: '#e3dccd',
      });
      // curved karahafu porch over the entrance
      const cs = new THREE.Shape();
      cs.moveTo(-6, 0);
      cs.bezierCurveTo(-3, 0, -3, 3.2, 0, 3.2);
      cs.bezierCurveTo(3, 3.2, 3, 0, 6, 0);
      cs.lineTo(6, 0.7);
      cs.bezierCurveTo(3, 0.7, 3, 4, 0, 4);
      cs.bezierCurveTo(-3, 4, -3, 0.7, -6, 0.7);
      add(
        new THREE.ExtrudeGeometry(cs, { depth: 4, bevelEnabled: false }),
        '#806650',
        0,
        k.y - 1.6,
        k.d + 0.5,
        k.g
      );
      for (const x of [-4.5, 4.5]) {
        box(0.5, k.y - 1, 0.5, '#3a2a1d', x, k.y / 2, k.d + 4, k.g);
      }

      // Central residence: two wings, lower skirt roofs & courtyard
      const centralMain = house([532, 385], [628, 440], [745, 375], {
        m: TILE,
        iri: 1,
        z: 1,
        H: 8,
        h: 8,
        e: 2.6,
        wall: '#3f2f23',
      });
      const centralEast = house([745, 375], [815, 408], [872, 370], {
        m: TILE,
        iri: 1,
        H: 7.5,
        h: 6.5,
        e: 2,
        pane: '#f0c46a',
        wall: '#d9d0bd',
      });

      poly(
        [
          [645, 438],
          [745, 378],
          [818, 412],
          [715, 478],
        ],
        0.5,
        '#aa9d62',
        0.4
      );
      line([680, 415], [755, 458], 0.55, 0.2, 0.1, '#4a3526');
      line([712, 397], [785, 435], 0.55, 0.2, 0.1, '#4a3526');
      (
        [
          [545, 385],
          [620, 440],
          [708, 502],
          [800, 447],
          [893, 383],
          [860, 360],
        ] as [number, number][]
      ).reduce((a, b) => {
        line(a, b, 1.6, 0.9, 3.2, '#e4ded0');
        line(a, b, 3.4, 1.8, 0.45, TILE);
        line(a, b, 3.8, 0.7, 0.4, '#222226');
        return b;
      });

      {
        const q = P(703, 465);
        cyl(2, 1.6, 1.6, '#b4aa98', q.x, 0.8, q.z, scene, 14);
        cyl(1.5, 1.5, 0.1, '#3f6e7c', q.x, 1.65, q.z, scene, 14);
        for (const [u, v] of [
          [733, 457],
          [748, 450],
          [672, 455],
          [760, 440],
        ]) {
          const pt = P(u, v);
          rock(pt.x, 0.8, pt.z, 0.9, '#4f7a3a');
        }
      }

      // Attach Career Quest clickables, floating banners & selection rings to all 6 structures
      const houseBindings = [
        { built: centralMain, bannerY: 22.5 },
        { built: northHouse, bannerY: 19.5 },
        { built: s, bannerY: 19.5 },
        { built: eastHouse, bannerY: 19.5 },
        { built: k, bannerY: 18.0 },
        { built: centralEast, bannerY: 20.5 },
      ];
      const clickableMeshes: THREE.Object3D[] = [];
      const selectionRings: THREE.Mesh[] = [];

      houseBindings.forEach(({ built, bannerY }, idx) => {
        const rep = reports[idx];
        if (!rep) return;
        const isSelected = rep.id === activeReportId || rep.isSelectedPath;

        built.g.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.userData = { report: rep };
            clickableMeshes.push(obj);
          }
        });

        const banner = makeBannerSprite(
          rep.title,
          rep.matchScore,
          isSelected,
          isDark,
          trackTex,
          trackMat
        );
        banner.position.set(built.g.position.x, bannerY, built.g.position.z);
        scene.add(banner);

        if (isSelected) {
          const ringRadius = Math.max(built.w, built.d) * 1.48;
          const ring = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(ringRadius, 0.45, 8, 40)),
            trackMat(
              new THREE.MeshBasicMaterial({
                color: 0xf59e0b,
                transparent: true,
                opacity: 0.88,
              })
            )
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(built.g.position.x, 0.45, built.g.position.z);
          scene.add(ring);
          selectionRings.push(ring);
        }
      });

      // ==================== ZEN GARDEN WITH RAKED RINGS ====================
      poly(
        [
          [262, 515],
          [372, 455],
          [488, 520],
          [385, 600],
        ],
        0.3,
        '#dcd6c8',
        0.25
      );
      for (const [u, v] of [
        [375, 520],
        [405, 485],
        [325, 530],
        [388, 562],
      ]) {
        const q = P(u, v);
        rock(q.x, 0.9, q.z, u === 375 ? 1.5 : 1.1, '#6d665c');
        for (let r = 1.8; r < 4; r += 0.7) {
          const o = add(new THREE.TorusGeometry(r, 0.07, 3, 30), '#bbb4a4', q.x, 0.33, q.z);
          o.rotation.x = Math.PI / 2;
        }
      }

      // ==================== PRESERVED EXISTING KOI POND & 6 SWIMMING KOI ====================
      const pondOutline: [number, number][] = [
        [705, 620],
        [750, 598],
        [800, 625],
        [860, 640],
        [900, 690],
        [850, 715],
        [790, 725],
        [715, 690],
        [690, 655],
      ];
      const pondPts3D = pondOutline.map(([u, v]) => P(u, v, 0.12));
      let minPx = Infinity;
      let maxPx = -Infinity;
      let minPz = Infinity;
      let maxPz = -Infinity;
      pondPts3D.forEach((pt) => {
        minPx = Math.min(minPx, pt.x);
        maxPx = Math.max(maxPx, pt.x);
        minPz = Math.min(minPz, pt.z);
        maxPz = Math.max(maxPz, pt.z);
      });
      const pondCenterX = (minPx + maxPx) / 2;
      const pondCenterZ = (minPz + maxPz) / 2;
      const pondSpanX = maxPx - minPx;
      const pondSpanZ = maxPz - minPz;
      const pondScale = Math.min(pondSpanX / 9.8, pondSpanZ / 6.7);

      const pondBedTex = trackTex(createPondBedTexture());
      const pondWaterTex = trackTex(createPondWaterTexture());
      const pondMats = {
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
        stone: trackMat(new THREE.MeshStandardMaterial({ color: 0x8d8a82, roughness: 0.92, flatShading: true })),
        mossStone: trackMat(new THREE.MeshStandardMaterial({ color: 0x6b7f5a, roughness: 0.94, flatShading: true })),
        lilyPad: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7a3d, roughness: 0.68, side: THREE.DoubleSide })),
        lotusPink: trackMat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.45, side: THREE.DoubleSide })),
      };

      const pondGroup = new THREE.Group();
      pondGroup.position.set(pondCenterX, 0.14, pondCenterZ);
      pondGroup.scale.setScalar(pondScale);
      scene.add(pondGroup);

      // Recessed pebble-lined pond floor visible through translucent water
      const pondBed = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.95, 3.55, 0.08, 28)),
        pondMats.pondBed
      );
      pondBed.scale.set(1.4, 1, 0.92);
      pondBed.position.y = -0.02;
      pondBed.receiveShadow = true;
      pondGroup.add(pondBed);

      // Glossy translucent shimmering water surface
      const pondWater = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.88, 3.65, 0.06, 28)),
        pondMats.pondWater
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
        { body: 0xf8fafc, spot: 0xea580c, rx: 2.3, rz: 1.35, speed: 0.56, fig8: false },
        { body: 0xf59e0b, spot: 0xfef08a, rx: 3.1, rz: 1.8, speed: 0.48, fig8: true },
        { body: 0xea580c, spot: 0xf8fafc, rx: 1.95, rz: 1.15, speed: 0.62, fig8: false },
        { body: 0xfef3c7, spot: 0x1e293b, rx: 2.75, rz: 1.55, speed: 0.52, fig8: false },
        { body: 0xf97316, spot: 0xdc2626, rx: 2.5, rz: 1.45, speed: 0.44, fig8: true },
        { body: 0xf1f5f9, spot: 0xfbbf24, rx: 3.35, rz: 1.9, speed: 0.5, fig8: false },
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

        const spot = new THREE.Mesh(koiBodyGeo, spotMat);
        spot.scale.set(0.58, 0.36, 0.95);
        spot.position.set(0, 0.045, 0.06);
        kg.add(spot);

        [-1, 1].forEach((side) => {
          const fin = new THREE.Mesh(koiFinGeo, spotMat);
          fin.scale.set(1.1, 0.22, 1.0);
          fin.position.set(side * 0.13, -0.01, 0.06);
          fin.rotation.set(Math.PI * 0.5, 0, side * -0.95);
          kg.add(fin);
        });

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
      const padGeo = trackGeo(
        new THREE.CylinderGeometry(0.36, 0.36, 0.03, 14, 1, false, 0.25, Math.PI * 1.85)
      );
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
        const pad = new THREE.Mesh(padGeo, pondMats.lilyPad);
        pad.rotation.y = hash(idx * 9.3) * Math.PI * 2;
        pg.add(pad);

        if (hasLotus) {
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            const petal = new THREE.Mesh(petalGeo, pondMats.lotusPink);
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
        const rk = new THREE.Mesh(
          trackGeo(makeOrganicBlobGeo(rockSize, 1, 1.3, 0.68, 1.05, 0.24, 200 + i)),
          i % 3 === 0 ? pondMats.mossStone : pondMats.stone
        );
        rk.position.set(
          Math.cos(angle) * 5.25 * rScale,
          0.14 + hash(i * 5.3) * 0.08,
          Math.sin(angle) * 3.45 * rScale
        );
        rk.rotation.y = angle + hash(i * 2.1);
        rk.castShadow = true;
        rk.receiveShadow = true;
        pondGroup.add(rk);
      }

      // Nihon Mura V.5 arched wooden bridge spanning the pond edge
      {
        const a = P(853, 625);
        const b = P(915, 665);
        const n = 9;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const q = a.clone().lerp(b, t);
          const y = 0.6 + Math.sin(t * Math.PI) * 1.8;
          const g = new THREE.Group();
          g.position.set(q.x, y, q.z);
          g.rotation.y = Math.atan2(a.z - b.z, b.x - a.x);
          scene.add(g);
          box(a.distanceTo(b) / n, 0.35, 4, '#8a5a35', 0, 0, 0, g);
          for (const z of [-1.9, 1.9]) {
            box(0.25, 1.4, 0.25, '#5d3a22', 0, 0.7, z, g);
            box(1.2, 0.25, 0.25, '#6e4529', 0, 1.4, z, g);
          }
        }
      }

      // ==================== TORII, LANTERNS, SHED, BEDS, FENCE ====================
      const torii = (u: number, v: number, h: number, c = '#b8432a') => {
        const g = new THREE.Group();
        g.position.copy(P(u, v));
        g.rotation.y = Math.PI / 5;
        scene.add(g);
        for (const x of [-h * 0.38, h * 0.38]) {
          cyl(0.25, 0.3, h, c, x, h / 2, 0, g);
        }
        box(h * 1.15, 0.45, 0.6, '#33221c', 0, h + 0.2, 0, g);
        box(h, 0.35, 0.4, c, 0, h - 0.3, 0, g);
        box(h * 0.9, 0.3, 0.3, c, 0, h * 0.72, 0, g);
      };
      torii(575, 515, 6);
      torii(483, 303, 5.5);
      torii(445, 545, 3.5, '#4a3a2c');
      torii(805, 190, 4, '#4a3a2c');

      for (const [u, v] of [
        [462, 338],
        [512, 285],
        [607, 240],
        [718, 185],
        [748, 188],
        [662, 578],
        [976, 635],
        [490, 250],
      ]) {
        const q = P(u, v);
        const c = '#b9b5aa';
        cyl(0.7, 0.9, 0.4, c, q.x, 0.2, q.z);
        cyl(0.25, 0.3, 2, c, q.x, 1.4, q.z);
        box(1.1, 0.9, 1.1, '#d8d0b4', q.x, 2.8, q.z);
        cyl(0, 1.2, 0.8, c, q.x, 3.7, q.z, scene, 6);
        rock(q.x, 4.3, q.z, 0.25, c);
      }

      {
        const q = P(835, 235);
        for (const x of [-1.5, 1.5]) {
          for (const z of [-1.2, 1.2]) {
            box(0.3, 3, 0.3, '#3a2a1d', q.x + x, 1.5, q.z + z);
          }
        }
        box(3, 0.3, 2.4, '#6b4b33', q.x, 1.3, q.z);
        const o = cyl(0, 3, 1.6, '#4a3b30', q.x, 3.8, q.z, scene, 4);
        o.rotation.y = Math.PI / 4;
      }

      for (const bed of [
        [
          [1098, 395],
          [1160, 362],
          [1210, 388],
          [1148, 424],
        ],
        [
          [1170, 438],
          [1232, 398],
          [1275, 420],
          [1212, 465],
        ],
      ] as [number, number][][]) {
        poly(bed, 0.5, '#59402b', 0.5);
        bed.forEach((a, i) => line(a, bed[(i + 1) % 4], 0.5, 0.4, 0.7, '#8a6a47'));
        for (let i = 1; i < 7; i++) {
          for (let j = 1; j < 4; j++) {
            const l = (a: [number, number], b: [number, number], t: number): [number, number] => [
              a[0] + (b[0] - a[0]) * t,
              a[1] + (b[1] - a[1]) * t,
            ];
            const pt = l(l(bed[0], bed[1], i / 7), l(bed[3], bed[2], i / 7), j / 4);
            const q = P(pt[0], pt[1], 0.6);
            rock(q.x, 0.8, q.z, 0.4, rnd() > 0.85 ? '#d0782c' : '#4d8234');
          }
        }
      }

      line([1140, 490], [1200, 440], 1.4, 0.2, 0.2, '#6b4b33');
      for (let i = 0; i < 5; i++) {
        const q = P(1140 + i * 15, 490 - i * 12.5);
        box(0.3, 2.2, 0.3, '#6b4b33', q.x, 1.1, q.z);
      }

      // ==================== 31 PINES ====================
      const pineCoords: [number, number, number][] = [
        [95, 385, 11],
        [105, 345, 13],
        [140, 400, 14],
        [175, 335, 15],
        [215, 310, 12],
        [250, 300, 15],
        [315, 270, 16],
        [365, 255, 13],
        [385, 285, 17],
        [425, 265, 18],
        [465, 215, 17],
        [505, 200, 14],
        [462, 235, 10],
        [578, 110, 9],
        [610, 105, 10],
        [665, 100, 13],
        [700, 120, 15],
        [735, 135, 14],
        [775, 160, 13],
        [865, 190, 11],
        [915, 215, 12],
        [1150, 460, 12],
        [470, 640, 9],
        [505, 625, 14],
        [525, 690, 13],
        [570, 700, 18],
        [625, 745, 15],
        [690, 790, 13],
        [760, 770, 14],
        [825, 785, 10],
        [505, 565, 8],
      ];
      pineCoords.forEach(([u, v, h]) => {
        const q = P(u, v);
        cyl(0.35, 0.5, h * 0.3, '#4b3523', q.x, h * 0.15, q.z);
        for (let i = 0; i < 5; i++) {
          const o = cyl(
            0,
            h * (0.27 - i * 0.036),
            h * 0.3,
            ['#2f4a30', '#3a5939', '#345233'][i % 3],
            q.x,
            h * (0.3 + i * 0.15),
            q.z,
            scene,
            7
          );
          o.rotation.y = rnd(0, 6);
        }
      });

      // ==================== 11 BAMBOO GROVES, HEDGE & 700 TUFTS ====================
      const leafGeo = trackGeo(new THREE.ConeGeometry(0.3, 2, 3));
      const bambooGroves: [number, number, number][] = [
        [790, 150, 22],
        [840, 140, 24],
        [885, 170, 18],
        [1160, 330, 14],
        [1205, 335, 20],
        [1255, 350, 22],
        [1295, 370, 14],
        [640, 690, 18],
        [660, 650, 14],
        [165, 445, 8],
        [215, 480, 8],
      ];
      bambooGroves.forEach(([u, v, n]) => {
        for (let i = 0; i < n; i++) {
          const q = P(u + rnd(-32, 32), v + rnd(-18, 18));
          const h = u < 300 ? rnd(2, 4) : rnd(7, 13);
          cyl(0.14, 0.18, h, '#7f9a45', q.x, h / 2, q.z, scene, 5);
          for (let j = 0; j < 7; j++) {
            const o = new THREE.Mesh(leafGeo, M(j % 2 ? '#6f9440' : '#87a84e'));
            o.position.set(q.x + rnd(-1, 1), h * rnd(0.5, 1.05), q.z + rnd(-1, 1));
            o.rotation.set(rnd(-1.4, 1.4), 0, rnd(-1.4, 1.4));
            o.castShadow = true;
            o.receiveShadow = true;
            scene.add(o);
          }
        }
      });

      for (let t = 0; t < 1; t += 0.03) {
        const q = P(140 + t * 245, 438 + t * 170);
        rock(q.x, 0.7, q.z, 1.2, '#4c6b32');
      }

      for (let i = 0; i < 700; i++) {
        const q = P(rnd(100, 1300), rnd(120, 760));
        const proj = q.clone().project(ref);
        const px = (proj.x + 1) * 704;
        const py = (1 - proj.y) * 384;
        if (
          edge.every((a, j) => {
            const b = edge[(j + 1) % 4];
            return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) < 0;
          })
        ) {
          rock(
            q.x,
            0.1,
            q.z,
            rnd(0.15, 0.5),
            ['#5d7a35', '#778a46', '#4f6b2e', '#8e8a7c'][i % 4]
          ).castShadow = false;
        }
      }

      for (const [u, v] of [
        [465, 440],
        [478, 430],
        [530, 230],
        [545, 222],
        [640, 495],
        [1170, 350],
        [1190, 358],
        [830, 575],
        [855, 580],
        [520, 215],
      ]) {
        const q = P(u, v);
        rock(q.x, 0.6, q.z, rnd(0.8, 1.5));
      }

      // ==================== BRIGHT SUNNY DAYLIGHT + SKY FILL LIGHTING ====================
      const hemi = new THREE.HemisphereLight(
        isHalloween ? '#c4b5fd' : '#eaf6ff',
        isDark || isHalloween ? '#28362a' : '#7c8a5a',
        isDark || isHalloween ? 0.65 : 1.55
      );
      scene.add(hemi);

      const sun = new THREE.DirectionalLight(
        isHalloween ? '#fdba74' : '#fff1d6',
        isDark || isHalloween ? 1.2 : 2.75
      );
      sun.position.set(75, 82, 24);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, {
        left: -95,
        right: 95,
        top: 95,
        bottom: -95,
        far: 260,
      });
      sun.shadow.bias = -0.0006;
      scene.add(sun);

      const fillLight = new THREE.DirectionalLight(
        isHalloween ? '#9333ea' : '#bfdbfe',
        isDark || isHalloween ? 0.45 : 0.85
      );
      fillLight.position.set(-70, 52, -55);
      scene.add(fillLight);

      // ==================== OUTER MEADOW VEGETATION & WILDLIFE (OUTSIDE SLAB) ====================
      const slabCorners = edge.map(([u, v]) => P(u, v, -3.55));
      const isInsideSlabXZ = (x: number, z: number, pad = 6): boolean => {
        // Project onto diamond axes using center & corner half-spans with safety margin
        const cx =
          (slabCorners[0].x + slabCorners[1].x + slabCorners[2].x + slabCorners[3].x) / 4;
        const cz =
          (slabCorners[0].z + slabCorners[1].z + slabCorners[2].z + slabCorners[3].z) / 4;
        const rx = Math.max(Math.abs(slabCorners[0].x - cx), Math.abs(slabCorners[2].x - cx)) + pad;
        const rz = Math.max(Math.abs(slabCorners[1].z - cz), Math.abs(slabCorners[3].z - cz)) + pad;
        return Math.abs(x - cx) / rx + Math.abs(z - cz) / rz < 1.0;
      };

      const outerGrassY = -3.55;
      const outerPineColors = [
        trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6038, roughness: 0.88, flatShading: true })),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7440, roughness: 0.88, flatShading: true })),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x4b8749, roughness: 0.88, flatShading: true })),
      ];
      const outerTrunkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x62452f, roughness: 0.92, flatShading: true })
      );
      const outerLeafMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x5c9644, roughness: 0.86, flatShading: true })
      );
      const outerTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.7, 4.2, 6));
      const outerConeGeo = trackGeo(new THREE.ConeGeometry(3.8, 6.2, 7));
      const outerCanopyGeo = trackGeo(makeOrganicBlobGeo(2.8, 1, 1.2, 0.85, 1.15, 0.22, 811));

      // 38 Outer Meadow Pines & Leafy Trees flanking left, back, and right sides
      let placedTrees = 0;
      for (let i = 0; i < 160 && placedTrees < 38; i++) {
        const ang = (hash(i * 11.7) * Math.PI * 1.48) - Math.PI * 0.74; // Keep front camera window open
        const dist = 62 + hash(i * 19.3) * 52;
        const tx = Math.sin(ang) * dist * 1.22;
        const tz = -Math.cos(ang) * dist * 0.92;
        if (isInsideSlabXZ(tx, tz, 9)) continue;

        const tg = new THREE.Group();
        const sc = 0.9 + hash(i * 5.9) * 0.65;
        const trunk = new THREE.Mesh(outerTrunkGeo, outerTrunkMat);
        trunk.position.y = 2.0;
        trunk.castShadow = true;
        tg.add(trunk);

        if (placedTrees % 3 === 0) {
          // Soft rounded broadleaf meadow tree
          const crown = new THREE.Mesh(
            outerCanopyGeo,
            placedTrees % 6 === 0 ? outerLeafMat : outerPineColors[2]
          );
          crown.position.y = 5.6;
          crown.castShadow = true;
          crown.receiveShadow = true;
          tg.add(crown);
        } else {
          // Layered woodland pine
          for (let tier = 0; tier < 3; tier++) {
            const cone = new THREE.Mesh(outerConeGeo, outerPineColors[(tier + placedTrees) % 3]);
            cone.position.y = 4.2 + tier * 2.55;
            cone.scale.setScalar(1.05 - tier * 0.22);
            cone.rotation.y = hash(i + tier) * Math.PI;
            cone.castShadow = true;
            cone.receiveShadow = true;
            tg.add(cone);
          }
        }
        tg.scale.setScalar(sc);
        tg.position.set(tx, outerGrassY, tz);
        scene.add(tg);
        placedTrees++;
      }

      // 44 Rounded Flowering Bushes & Shrubs around all 4 outer sides
      const bushGeo = trackGeo(makeOrganicBlobGeo(1.65, 1, 1.3, 0.72, 1.1, 0.22, 912));
      const blossomGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
      const blossomMats = [
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.75 })),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.75 })),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })),
      ];
      let placedBushes = 0;
      for (let i = 0; i < 160 && placedBushes < 44; i++) {
        const ang = hash(i * 23.1) * Math.PI * 2;
        const rx = 56 + hash(i * 7.3) * 46;
        const rz = 46 + hash(i * 13.7) * 38;
        const bx = Math.cos(ang) * rx;
        const bz = Math.sin(ang) * rz;
        if (isInsideSlabXZ(bx, bz, 5.5)) continue;

        const bg = new THREE.Group();
        const bush = new THREE.Mesh(bushGeo, outerPineColors[(placedBushes + 1) % 3]);
        bush.position.y = 0.75;
        bush.castShadow = true;
        bush.receiveShadow = true;
        bg.add(bush);

        if (placedBushes % 2 === 0) {
          const bMat = blossomMats[placedBushes % blossomMats.length];
          for (let f = 0; f < 4; f++) {
            const bl = new THREE.Mesh(blossomGeo, bMat);
            const fa = hash(i * 3 + f) * Math.PI * 2;
            bl.position.set(Math.cos(fa) * 1.1, 1.15 + hash(f * 5 + i) * 0.45, Math.sin(fa) * 0.9);
            bg.add(bl);
          }
        }
        bg.scale.setScalar(0.7 + hash(i * 17.9) * 0.65);
        bg.position.set(bx, outerGrassY, bz);
        scene.add(bg);
        placedBushes++;
      }

      // 18 Smooth Meadow Boulders along the outer perimeter
      const meadowStoneMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92, flatShading: true })
      );
      let placedRocks = 0;
      for (let i = 0; i < 80 && placedRocks < 18; i++) {
        const ang = hash(i * 31.3) * Math.PI * 2;
        const rx = 58 + hash(i * 9.1) * 40;
        const rz = 48 + hash(i * 11.9) * 34;
        const sx = Math.cos(ang) * rx;
        const sz = Math.sin(ang) * rz;
        if (isInsideSlabXZ(sx, sz, 6)) continue;
        const bld = new THREE.Mesh(
          trackGeo(makeOrganicBlobGeo(1.1 + hash(i * 4.3) * 1.1, 0, 1.35, 0.62, 1.1, 0.25, 700 + i)),
          meadowStoneMat
        );
        bld.position.set(sx, outerGrassY + 0.35, sz);
        bld.rotation.y = ang;
        bld.castShadow = true;
        bld.receiveShadow = true;
        scene.add(bld);
        placedRocks++;
      }

      // 500 Instanced Meadow Grass Blade Clumps (single fast GPU draw call!)
      const GRASS_COUNT = 500;
      const grassBladeGeo = trackGeo(new THREE.ConeGeometry(0.28, 1.75, 3));
      grassBladeGeo.translate(0, 0.85, 0);
      const grassBladeMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x629e3f, roughness: 0.88, flatShading: true })
      );
      const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassBladeMat, GRASS_COUNT);
      grassInst.receiveShadow = true;
      const dummy = new THREE.Object3D();
      let gIdx = 0;
      for (let i = 0; i < 1600 && gIdx < GRASS_COUNT; i++) {
        const gx = (hash(i * 13.7 + 5) - 0.5) * 230;
        const gz = (hash(i * 29.3 + 9) - 0.5) * 190;
        if (isInsideSlabXZ(gx, gz, 4)) continue;
        dummy.position.set(gx, outerGrassY, gz);
        dummy.rotation.set(
          (hash(i * 3.1) - 0.5) * 0.24,
          hash(i * 7.7) * Math.PI * 2,
          (hash(i * 5.3) - 0.5) * 0.24
        );
        const s = 0.65 + hash(i * 19.1) * 0.95;
        dummy.scale.set(s, s * (0.8 + hash(i * 2.9) * 0.55), s);
        dummy.updateMatrix();
        grassInst.setMatrixAt(gIdx++, dummy.matrix);
      }
      grassInst.count = gIdx;
      grassInst.instanceMatrix.needsUpdate = true;
      scene.add(grassInst);

      // 140 Colorful Wildflower Tufts around outer clearings
      const FLOWER_COUNT = 140;
      const flowerGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
      const flowerMat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.7 }));
      const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
      const flowerPalette = [
        new THREE.Color('#fef08a'),
        new THREE.Color('#fbcfe8'),
        new THREE.Color('#ffffff'),
        new THREE.Color('#c4b5fd'),
        new THREE.Color('#fdba74'),
      ];
      let fIdx = 0;
      for (let i = 0; i < 500 && fIdx < FLOWER_COUNT; i++) {
        const fx = (hash(i * 17.3 + 41) - 0.5) * 195;
        const fz = (hash(i * 23.7 + 19) - 0.5) * 165;
        if (isInsideSlabXZ(fx, fz, 5)) continue;
        dummy.position.set(fx, outerGrassY + 0.42, fz);
        dummy.rotation.set(0, hash(i * 4.9) * Math.PI, 0);
        dummy.scale.setScalar(0.8 + hash(i * 6.3) * 0.75);
        dummy.updateMatrix();
        flowerInst.setMatrixAt(fIdx, dummy.matrix);
        flowerInst.setColorAt(fIdx, flowerPalette[fIdx % flowerPalette.length]);
        fIdx++;
      }
      flowerInst.count = fIdx;
      flowerInst.instanceMatrix.needsUpdate = true;
      if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
      scene.add(flowerInst);

      // ==================== HOPPING BUNNIES, FOX CUBS & BUTTERFLIES ====================
      interface MeadowAnimal {
        group: THREE.Group;
        baseScale: number;
        baseX: number;
        baseZ: number;
        radiusX: number;
        radiusZ: number;
        speed: number;
        phase: number;
        hopFreq: number;
        hopHeight: number;
        ears?: THREE.Object3D[];
        tail?: THREE.Object3D;
      }
      const meadowAnimals: MeadowAnimal[] = [];

      const makeBunny = (coatHex: number, earTipHex: number) => {
        const bg = new THREE.Group();
        const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.85, flatShading: true }));
        const earMat = trackMat(new THREE.MeshStandardMaterial({ color: earTipHex, roughness: 0.85, flatShading: true }));
        const tailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));

        const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 8, 6)), coatMat);
        body.scale.set(0.88, 0.82, 1.18);
        body.position.y = 0.85;
        body.castShadow = true;
        bg.add(body);

        const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 8, 6)), coatMat);
        head.position.set(0, 1.5, 0.75);
        head.castShadow = true;
        bg.add(head);

        const ears: THREE.Object3D[] = [];
        [-0.28, 0.28].forEach((ex) => {
          const earPivot = new THREE.Group();
          earPivot.position.set(ex, 1.98, 0.65);
          const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.14, 0.78, 3, 5)), earMat);
          ear.position.y = 0.42;
          ear.castShadow = true;
          earPivot.add(ear);
          bg.add(earPivot);
          ears.push(earPivot);
        });

        const tail = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.35, 6, 5)), tailMat);
        tail.position.set(0, 0.78, -1.08);
        bg.add(tail);

        return { group: bg, ears, tail };
      };

      const bunnyPlacements: [number, number, number, number, number, number, number][] = [
        [-64, 18, 9, 6, 0.36, 4.2, 0xf8fafc],
        [-54, -22, 8, 7, 0.32, 3.8, 0xe7d3bd],
        [62, 14, 10, 7, 0.34, 4.4, 0xfef3c7],
        [56, -24, 9, 6, 0.3, 3.9, 0xd6c7b2],
        [-16, 48, 12, 5, 0.38, 4.6, 0xf8fafc],
        [20, 46, 10, 5, 0.33, 4.1, 0xf1e4d1],
      ];
      bunnyPlacements.forEach(([bx, bz, rx, rz, spd, hFreq, color], idx) => {
        const b = makeBunny(color, idx % 2 === 0 ? 0xf5d0fe : 0xd6b89a);
        const bScale = 1.05 + (idx % 2) * 0.15;
        b.group.position.set(bx, outerGrassY, bz);
        b.group.scale.setScalar(bScale);
        scene.add(b.group);
        meadowAnimals.push({
          group: b.group,
          baseScale: bScale,
          baseX: bx,
          baseZ: bz,
          radiusX: rx,
          radiusZ: rz,
          speed: spd,
          phase: idx * 1.4,
          hopFreq: hFreq,
          hopHeight: 1.45,
          ears: b.ears,
          tail: b.tail,
        });
      });

      // 2 Playful Outer Fox Cubs bounding near outer pines
      const foxOrange = trackMat(new THREE.MeshStandardMaterial({ color: 0xea6a2a, roughness: 0.82, flatShading: true }));
      const foxCream = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, flatShading: true }));
      const makeFox = () => {
        const fg = new THREE.Group();
        const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.95, 2.3)), foxOrange);
        body.position.y = 1.05;
        body.castShadow = true;
        fg.add(body);

        const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.6)), foxCream);
        chest.position.set(0, 0.95, 1.0);
        fg.add(chest);

        const head = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.82, 1.4, 5)), foxOrange);
        head.rotation.x = Math.PI / 2;
        head.position.set(0, 1.55, 1.5);
        head.castShadow = true;
        fg.add(head);

        const ears: THREE.Object3D[] = [];
        [-0.38, 0.38].forEach((ex) => {
          const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.65, 4)), foxOrange);
          ear.position.set(ex, 2.15, 1.1);
          fg.add(ear);
          ears.push(ear);
        });

        const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 1.85, 5)), foxOrange);
        tail.rotation.x = -Math.PI * 0.42;
        tail.position.set(0, 1.35, -1.75);
        const tailTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 5, 4)), foxCream);
        tailTip.position.set(0, -0.82, 0);
        tail.add(tailTip);
        fg.add(tail);

        return { group: fg, ears, tail };
      };
      [
        [-72, -4, 10, 13, 0.28, 3.2],
        [72, 2, 11, 12, 0.26, 3.0],
      ].forEach(([fx, fz, rx, rz, spd, hFreq], idx) => {
        const fxObj = makeFox();
        fxObj.group.position.set(fx, outerGrassY, fz);
        fxObj.group.scale.setScalar(1.0);
        scene.add(fxObj.group);
        meadowAnimals.push({
          group: fxObj.group,
          baseScale: 1.0,
          baseX: fx,
          baseZ: fz,
          radiusX: rx,
          radiusZ: rz,
          speed: spd,
          phase: idx * Math.PI,
          hopFreq: hFreq,
          hopHeight: 0.9,
          ears: fxObj.ears,
          tail: fxObj.tail,
        });
      });

      // 12 Fluttering Meadow Butterflies over wildflowers & pond
      interface ButterflyRig {
        group: THREE.Group;
        lWing: THREE.Object3D;
        rWing: THREE.Object3D;
        cx: number;
        cy: number;
        cz: number;
        rx: number;
        rz: number;
        speed: number;
        phase: number;
      }
      const butterflies: ButterflyRig[] = [];
      const bWingGeo = trackGeo(new THREE.PlaneGeometry(0.9, 0.65));
      const bColors = [0xfde047, 0x7dd3fc, 0xf9a8d4, 0xfef9c3];
      for (let i = 0; i < 12; i++) {
        const bg = new THREE.Group();
        const bMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: bColors[i % bColors.length],
            side: THREE.DoubleSide,
          })
        );
        const lPivot = new THREE.Group();
        const lMesh = new THREE.Mesh(bWingGeo, bMat);
        lMesh.position.x = -0.45;
        lPivot.add(lMesh);

        const rPivot = new THREE.Group();
        const rMesh = new THREE.Mesh(bWingGeo, bMat);
        rMesh.position.x = 0.45;
        rPivot.add(rMesh);

        bg.add(lPivot, rPivot);

        const isNearPond = i < 3;
        const cx = isNearPond ? pondCenterX : (hash(i * 19.7) - 0.5) * 140;
        const cz = isNearPond ? pondCenterZ : (hash(i * 23.3) - 0.5) * 110;
        const cy = isNearPond ? 3.5 + i * 1.1 : 1.5 + hash(i * 7.1) * 4.5;
        bg.position.set(cx, cy, cz);
        scene.add(bg);

        butterflies.push({
          group: bg,
          lWing: lPivot,
          rWing: rPivot,
          cx,
          cy,
          cz,
          rx: isNearPond ? 7 : 10 + hash(i * 3.9) * 8,
          rz: isNearPond ? 5 : 8 + hash(i * 5.7) * 7,
          speed: 0.45 + hash(i * 8.3) * 0.35,
          phase: i * 1.2,
        });
      }

      // ==================== RAYCASTING FOR CLICK & HOVER ====================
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

      const resizeObserver = new ResizeObserver(syncCameraFov);
      resizeObserver.observe(container);

      const themeObserver = new MutationObserver(() => {
        isDark = checkDark();
        isHalloween = checkHalloween();
        const nextBg = getBgHex(isDark, isHalloween);
        scene.background = new THREE.Color(nextBg);
        fog.color.setHex(nextBg);
        flrMat.color.setHex(getFloorHex(isDark, isHalloween));
        renderer.toneMappingExposure = isDark || isHalloween ? 1.0 : 1.16;
        hemi.color.set(isHalloween ? '#c4b5fd' : '#eaf6ff');
        hemi.groundColor.set(isDark || isHalloween ? '#28362a' : '#7c8a5a');
        hemi.intensity = isDark || isHalloween ? 0.65 : 1.55;
        sun.color.set(isHalloween ? '#fdba74' : '#fff1d6');
        sun.intensity = isDark || isHalloween ? 1.2 : 2.75;
        fillLight.color.set(isHalloween ? '#9333ea' : '#bfdbfe');
        fillLight.intensity = isDark || isHalloween ? 0.45 : 0.85;
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      let frameId = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        if (!isVisibleRef.current) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.getElapsedTime();

        selectionRings.forEach((r, idx) => {
          const sc = 1 + Math.sin(t * 2.5 + idx) * 0.03;
          r.scale.set(sc, sc, 1);
        });

        // Shimmering pond water caustic drift & ripple rings
        pondWater.position.y = 0.1 + Math.sin(t * 1.6) * 0.01;
        pondWaterTex.offset.x = t * 0.025;
        pondWaterTex.offset.y = t * 0.018;

        pondRipples.forEach((r) => {
          const cycle = (t * 0.34 + r.phase) % 1;
          const sc = 0.45 + cycle * 3.1;
          r.mesh.scale.set(sc, sc, 1);
          r.mat.opacity = (1 - cycle) * 0.42;
        });

        // Gently bobbing lily pads
        lilyPads.forEach((lp) => {
          lp.group.position.y = 0.135 + Math.sin(t * 1.9 + lp.phase) * 0.01;
          lp.group.rotation.y += dt * 0.04;
        });

        // Articulated swimming Koi fish with swishing tails
        koiList.forEach((krig) => {
          const ang = t * krig.speed + krig.phase;
          const nx = Math.cos(ang) * krig.radiusX;
          const nz = krig.figure8
            ? Math.sin(ang * 2) * (krig.radiusZ * 0.65)
            : Math.sin(ang) * krig.radiusZ;
          const dx = -Math.sin(ang) * krig.radiusX;
          const dz = krig.figure8
            ? Math.cos(ang * 2) * 2 * (krig.radiusZ * 0.65)
            : Math.cos(ang) * krig.radiusZ;

          krig.group.position.x = nx;
          krig.group.position.z = nz;
          krig.group.position.y = 0.055 + Math.sin(t * 2.2 + krig.phase) * 0.012;
          krig.group.rotation.y = Math.atan2(dx, dz);
          krig.tailPivot.rotation.y = Math.sin(t * 7.8 + krig.phase * 2) * 0.42;
        });

        // Hopping bunnies & trotting fox cubs around outer meadow
        for (let i = 0; i < meadowAnimals.length; i++) {
          const an = meadowAnimals[i];
          const ang = t * an.speed + an.phase;
          const ax = an.baseX + Math.cos(ang) * an.radiusX;
          const az = an.baseZ + Math.sin(ang) * an.radiusZ;
          const dx = -Math.sin(ang) * an.radiusX;
          const dz = Math.cos(ang) * an.radiusZ;

          const hopWave = Math.abs(Math.sin(t * an.hopFreq + an.phase));
          an.group.position.set(ax, outerGrassY + hopWave * an.hopHeight, az);
          an.group.rotation.y = Math.atan2(dx, dz);
          const stretch = 1 + (hopWave - 0.35) * 0.14;
          an.group.scale.y = an.baseScale * Math.max(0.88, Math.min(1.14, stretch));

          if (an.ears) {
            const earTilt = -0.22 + hopWave * 0.38;
            an.ears.forEach((e) => {
              e.rotation.x = earTilt;
            });
          }
          if (an.tail) {
            an.tail.rotation.y = Math.sin(t * 6.5 + an.phase) * 0.28;
          }
        }

        // Fluttering meadow butterflies
        for (let i = 0; i < butterflies.length; i++) {
          const bf = butterflies[i];
          const ang = t * bf.speed + bf.phase;
          const bx = bf.cx + Math.cos(ang) * bf.rx;
          const bz = bf.cz + Math.sin(ang * 1.3) * bf.rz;
          const by = bf.cy + Math.sin(t * 2.1 + bf.phase) * 1.1;
          const dx = -Math.sin(ang) * bf.rx;
          const dz = Math.cos(ang * 1.3) * 1.3 * bf.rz;
          bf.group.position.set(bx, by, bz);
          bf.group.rotation.y = Math.atan2(dx, dz);
          const flap = Math.sin(t * 15 + bf.phase) * 0.95;
          bf.lWing.rotation.y = flap;
          bf.rWing.rotation.y = -flap;
        }

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        resetViewRef.current = null;
        resizeObserver.disconnect();
        themeObserver.disconnect();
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

      <div className="absolute bottom-3 right-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => resetViewRef.current?.()}
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/70 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-xs transition hover:bg-slate-900/90"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset view</span>
        </button>
        <span className="pointer-events-none rounded-full bg-slate-900/55 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
          Drag to orbit village
        </span>
      </div>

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
