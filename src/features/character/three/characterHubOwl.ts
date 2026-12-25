import * as THREE from 'three';
import type {
  CompanionCosmeticId,
  OwlModuleStyleId,
  OwlSpeciesId,
  OwlWingPatternId,
} from '../../../shared/types/ecr';
import { createBarnOwlModel } from './barnOwlModel';
import {
  createOwlDorsalArmor,
  paintRoboticTailFeather,
  paintRoboticWingFeather,
  type RoboticWingFeatherKind,
} from './owlDorsalArmor';

export type CharacterHubOwlMode = 'fly' | 'glide' | 'perch';

export interface CharacterHubOwlPalette {
  body: string;
  wingtips: string;
  accent: string;
  coreGlow: string;
}

export interface CharacterHubOwlHandle {
  object: THREE.Group;
  setMode: (mode: CharacterHubOwlMode) => void;
  setNatural: (on: boolean) => void;
  setCustomPalette: (palette: CharacterHubOwlPalette) => void;
  setCosmetic: (cosmeticId: CompanionCosmeticId) => void;
  setModuleStyle?: (style: OwlModuleStyleId) => void;
  setWingPattern?: (pattern: OwlWingPatternId) => void;
  setThemeLighting: (mode: 'light' | 'dark' | 'halloween') => void;
  getWingTipWorldPositions: (leftOut: THREE.Vector3, rightOut: THREE.Vector3) => void;
  getPerchProgress: () => number;
  setBankAndPitch: (bankAngle: number, pitchAngle: number) => void;
  snapPerch: (isPerched: boolean) => void;
  update: (dt: number, lookYaw?: number) => void;
  dispose: () => void;
}

type FeatherName =
  | 'lead'
  | 'cov'
  | 'mid'
  | 'sec'
  | 'prim'
  | 'tail'
  | 'belly'
  | 'brow'
  | 'disc'
  | 'bib';

type FeatherPaletteEntry = [number[], number[], number];

const BASE_PAL: Record<FeatherName, FeatherPaletteEntry> = {
  lead: [[0x0d4a80, 0x1ea8d0, 0x8fecf0], [0x3a2a1c, 0x8a6a46, 0xcaa978], 2],
  cov: [[0x102f6c, 0x1d74c0, 0x55cbe6], [0x2e2117, 0x75573a, 0xb39268], 3],
  mid: [[0x17306e, 0x3452b4, 0x2b9fd4], [0x35281c, 0x6a5440, 0xa08460], 3],
  sec: [[0x122760, 0x2161b4, 0x2c93d2, 0xe6a43c], [0x3a2b1c, 0x7c6245, 0xa88b64, 0xc8ac80], 5],
  prim: [[0x0e1b4a, 0x1f479f, 0x4a5cb0, 0xf4b43e], [0x241a12, 0x59442f, 0x86694a, 0xb09066], 5],
  tail: [[0x0e1b4a, 0x1d6ec2, 0xe8f4ff, 0x102042], [0x2e2015, 0x75563b, 0xefe2c9, 0x3b291a], 0],
  belly: [[0x1d6da8, 0x8fd6e0, 0xf1dcae], [0x8a6a48, 0xe2cfa8, 0xf4ead2], 5],
  brow: [[0x102f6c, 0x1b5fa8, 0xffc44d], [0x4a3421, 0x2a1d13, 0xc08a50], 0],
  disc: [[0x8fecf0, 0xf0ac35, 0x102f6c], [0xe6b87c, 0xc47b3c, 0x2c1a0e], 0],
  bib: [[0xbfe9f5, 0xffffff, 0xffffff], [0xd8cbb0, 0xffffff, 0xffffff], 0],
};

function darkenHex(hex: string, factor: number): number {
  return new THREE.Color(hex).multiplyScalar(factor).getHex();
}

function mixHex(a: string, b: string, t: number): number {
  return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
}

function buildCustomFeatherPalettes(
  palette: CharacterHubOwlPalette
): Record<FeatherName, number[]> {
  const { body, wingtips, accent } = palette;
  const deepBody = darkenHex(body, 0.56);
  const darkBody = darkenHex(body, 0.72);
  const brightTip = mixHex(wingtips, '#ffffff', 0.42);
  const softBelly = mixHex(wingtips, '#fff6e3', 0.52);
  const creamBelly = mixHex(accent, '#fffaf0', 0.68);
  const midMix = mixHex(body, wingtips, 0.45);
  const discCore = mixHex(wingtips, '#ffffff', 0.35);

  return {
    lead: [darkBody, mixHex(body, wingtips, 0.65), brightTip],
    cov: [deepBody, mixHex(body, wingtips, 0.32), new THREE.Color(wingtips).getHex()],
    mid: [darkenHex(body, 0.78), midMix, new THREE.Color(wingtips).getHex()],
    sec: [deepBody, new THREE.Color(body).getHex(), new THREE.Color(wingtips).getHex(), new THREE.Color(accent).getHex()],
    prim: [darkenHex(body, 0.45), darkBody, midMix, new THREE.Color(accent).getHex()],
    tail: [darkenHex(body, 0.36), new THREE.Color(body).getHex(), mixHex(wingtips, '#ffffff', 0.68), darkenHex(body, 0.28)],
    belly: [mixHex(body, wingtips, 0.35), softBelly, creamBelly],
    brow: [deepBody, new THREE.Color(body).getHex(), new THREE.Color(accent).getHex()],
    disc: [discCore, new THREE.Color(accent).getHex(), deepBody],
    bib: [mixHex(wingtips, '#ffffff', 0.72), 0xffffff, 0xffffff],
  };
}

/**
 * High-detail articulated Great Horned Owl for the Character Hub 3D preview.
 * Faces +Z. When perched, place the top of the branch at y = -0.85, z = 0.17
 * relative to this owl's origin.
 */
export function createCharacterHubOwl(): CharacterHubOwlHandle {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const PI = Math.PI;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const M = (c: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    trackMat(
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, ...o })
    );

  const gold = M(0xe9a52f, { metalness: 0.55, roughness: 0.35 });
  const dark = M(0x1d2533);
  const pack = M(0x56778c, { metalness: 0.4 });
  const navy = M(0x173a6e);
  const glow = M(0x8ff4ff, { emissive: 0x23c5e8, emissiveIntensity: 0.9 });
  const white = M(0xffffff);
  const slate = M(0x243047, { metalness: 0.55, roughness: 0.3 });
  const strapBrown = M(0x6b5130);
  const eyeIrisMat = M(0xffc81e, { emissive: 0x6a4200, emissiveIntensity: 0.85 });
  const podGlassMat = M(0x7fe6ff, {
    transparent: true,
    opacity: 0.75,
    emissive: 0x1a89b0,
    emissiveIntensity: 0.55,
  });
  const fuzz = M(0x9fd2e4);

  const add = (
    p: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = sx,
    sz = sx
  ) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    p.add(o);
    return o;
  };

  const ball = trackGeo(new THREE.SphereGeometry(1, 28, 20));
  const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };

  // Feathers: cambered blade, raised shaft, root-to-tip colour & barring
  const fMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.42,
      metalness: 0.28,
    })
  );

  const paintWithCols = (g: THREE.BufferGeometry, cols: number[], bars: number, isNatural: boolean) => {
    const C = cols.map((h) => new THREE.Color(h));
    const c = g.attributes.color as THREE.BufferAttribute;
    const uvs = g.userData.uv as [number, number][];
    uvs.forEach(([u, v], i) => {
      const s = u * (C.length - 1);
      const k = Math.min(C.length - 2, Math.floor(s));
      const col = C[k].clone().lerp(C[k + 1], s - k);
      if (Math.abs(v) < 0.1 && u < 0.8) {
        col.lerp(C[C.length - 1], 0.3);
      } else {
        col.multiplyScalar(
          1 - Math.abs(v) * 0.2 + (Math.floor(u * 14 + Math.abs(v) * 2) % 2) * 0.08
        );
      }
      if (bars && u < 0.9 && Math.sin((u + Math.abs(v) * 0.05) * bars * PI * 2) > 0.45) {
        col.multiplyScalar(isNatural ? 0.48 : 0.62);
      }
      c.setXYZ(i, col.r, col.g, col.b);
    });
    c.needsUpdate = true;
  };

  const WING_FEATHER_KINDS = new Set<FeatherName>(['lead', 'cov', 'mid', 'sec', 'prim']);

  const paintFeather = (
    name: FeatherName,
    g: THREE.BufferGeometry,
    cols: number[],
    isNatural: boolean,
    roboticWingColors?: { dark: number; primary: number; mid: number; lightTip: number }
  ) => {
    if (name === 'tail') {
      const [base, primary, lightBand, tip] = cols;
      paintRoboticTailFeather(g, { base, primary, lightBand, tip });
    } else if (WING_FEATHER_KINDS.has(name)) {
      const wc = roboticWingColors ?? (isNatural
        ? { dark: 0x2c1e13, primary: 0x6b4e34, mid: 0x9b7850, lightTip: 0xe8dcc4 }
        : { dark: 0x0e1930, primary: 0x1e5cb0, mid: 0x3b8ed9, lightTip: 0xebf5ff });
      paintRoboticWingFeather(g, name as RoboticWingFeatherKind, { ...wc, isNatural });
    } else {
      paintWithCols(g, cols, BASE_PAL[name][2], isNatural);
    }
  };

  const F = {} as Record<FeatherName, THREE.BufferGeometry>;
  (Object.keys(BASE_PAL) as FeatherName[]).forEach((name) => {
    const g = trackGeo(new THREE.PlaneGeometry(1, 1, 6, 18));
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv: [number, number][] = [];
    for (let i = 0; i < p.count; i++) {
      const v = p.getX(i) * 2;
      const u = 0.5 - p.getY(i);
      const w = Math.min(1, 0.5 + u * 3) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 6)));
      uv.push([u, v]);
      p.setXYZ(i, v * w * 0.5, (Math.abs(v) < 0.1 ? 0.025 : 0) - v * v * 0.035 - u * u * 0.05, -u);
    }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3));
    g.name = name;
    g.userData.uv = uv;
    g.computeVertexNormals();
    paintFeather(name, g, BASE_PAL[name][0], false);
    F[name] = g;
  });

  const feather = (
    p: THREE.Object3D,
    g: THREE.BufferGeometry,
    len: number,
    wid: number,
    x: number,
    y: number,
    z: number,
    yaw = 0,
    pitch = 0
  ) => {
    const m = add(p, g, fMat, x, y, z, wid, len, len);
    m.rotation.order = 'YXZ';
    m.rotation.set(pitch, yaw, 0);
    return m;
  };

  // Small contour feathers laid smoothly over an ellipsoid (optionally skipping dorsal armor zones)
  const coat = (
    p: THREE.Object3D,
    rx: number,
    ry: number,
    rz: number,
    rows: number,
    n: number,
    len: number,
    wid: number,
    pick: (sinA: number, t: number) => THREE.BufferGeometry,
    skip?: (sinA: number, t: number) => boolean
  ) => {
    for (let j = 0; j < rows; j++) {
      const t = 0.82 - (j / (rows - 1)) * 1.64;
      const q = Math.sqrt(1 - t * t);
      for (let i = 0; i < n; i++) {
        const a = ((i + (j % 2) * 0.5) / n) * PI * 2;
        const sinA = Math.sin(a);
        if (skip && skip(sinA, t)) continue;
        const pos = V(Math.cos(a) * q * rx, sinA * q * ry, t * rz);
        const nor = V(pos.x / rx / rx, pos.y / ry / ry, pos.z / rz / rz).normalize();
        const fwd = V(0, 0, 1).addScaledVector(nor, -nor.z).normalize();
        const m = add(p, pick(sinA, t), fMat);
        m.position.copy(pos).addScaledVector(nor, 0.025);
        m.scale.set(wid, len, len);
        m.quaternion.setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(nor, fwd), nor, fwd)
        );
        m.rotateX(0.12);
      }
    }
  };

  // Sculpted 1:1 surface-projected metallic robotic dorsal carapace, crown chevrons & wing servo hinges
  const dorsalArmor = createOwlDorsalArmor({
    bodyRadius: { rx: 0.48, ry: 0.45, rz: 0.78 },
    headRadius: { rx: 0.4, ry: 0.36, rz: 0.33 },
    spinePlateCount: 7,
    widthScale: 1.0,
    includeRivets: true,
  });

  const bird = new THREE.Group();
  const body = grp(bird);
  add(body, ball, dorsalArmor.seamMat, 0, 0, 0, 0.47, 0.44, 0.78);
  coat(
    body,
    0.48,
    0.45,
    0.78,
    11,
    20,
    0.31,
    0.18,
    (s) => (s < -0.25 ? F.belly : s > 0.5 ? F.cov : F.mid),
    (s, t) => s > -0.02 && t < 0.78
  );
  body.add(dorsalArmor.bodyArmorGroup);

  // Great Horned Owl head
  const head = grp(body, 0, 0.3, 0.74);
  add(head, ball, dorsalArmor.seamMat, 0, 0, 0, 0.39, 0.35, 0.32);
  coat(
    head,
    0.4,
    0.36,
    0.33,
    9,
    22,
    0.18,
    0.1,
    (s, t) => (s < -0.4 ? F.belly : t > 0.4 ? F.lead : F.cov),
    (s, t) => s > 0.05 && t < 0.35
  );
  head.add(dorsalArmor.headArmorGroup);

  const lay = (
    p: THREE.Object3D,
    g: THREE.BufferGeometry,
    pos: THREE.Vector3,
    d: THREE.Vector3,
    len: number,
    wid: number
  ) => {
    const n = V(0, 0, 1);
    const z = d.clone().negate().normalize();
    const m = add(p, g, fMat);
    m.position.copy(pos);
    m.scale.set(wid, len, len);
    m.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(n, z), n, z)
    );
  };

  const bent = (r: number, l: number, droop: number) => {
    const g = trackGeo(new THREE.ConeGeometry(r, l, 20, 12));
    g.rotateX(PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) / l + 0.5;
      p.setY(i, p.getY(i) - t * t * t * droop);
    }
    g.computeVertexNormals();
    return g;
  };

  const discRimGeo = trackGeo(new THREE.TorusGeometry(0.215, 0.016, 8, 40, PI * 1.25));
  const eyeRingGeo = trackGeo(new THREE.TorusGeometry(0.112, 0.022, 8, 24, PI * 0.8));
  const earRingGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.035, 12, 28));

  for (const s of [-1, 1] as const) {
    const cx = s * 0.165;
    const cy = 0.02;
    add(head, ball, navy, cx, cy, 0.29, 0.18, 0.19, 0.07);
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 26; i++) {
        const a = ((i + r * 0.5) / 26) * PI * 2;
        const d = V(Math.cos(a), Math.sin(a), -0.12);
        lay(head, F.disc, V(cx + d.x * 0.05 * r, cy + d.y * 0.05 * r, 0.365 + r * 0.008), d, 0.2 - r * 0.05, 0.065);
      }
    }
    add(head, discRimGeo, dark, cx, cy, 0.335).rotation.z = s > 0 ? -PI * 0.62 : PI * 0.37;
    add(head, ball, eyeIrisMat, cx, cy, 0.375, 0.105, 0.105, 0.055);
    add(head, ball, dark, cx, cy, 0.424, 0.058, 0.058, 0.018);
    add(head, ball, white, cx + 0.025, cy + 0.03, 0.443, 0.016, 0.016, 0.006);
    add(head, eyeRingGeo, dark, cx, cy + 0.008, 0.405).rotation.z = PI * 0.1 - s * 0.28;

    for (let i = 0; i < 9; i++) {
      lay(head, F.bib, V(s * 0.03, 0.14 + i * 0.006, 0.4 - i * 0.008), V(s * (0.35 + i * 0.13), 1 - i * 0.09, -0.15), 0.17, 0.045);
    }

    const tuft = grp(head, s * 0.24, 0.27, 0.14);
    tuft.rotation.z = -s * 0.5;
    for (let i = 0; i < 7; i++) {
      const k = i - 3;
      const m = feather(tuft, F.brow, 0.42 - Math.abs(k) * 0.055, 0.085, k * 0.028, 0, -Math.abs(k) * 0.012, 0, 1.45);
      m.position.z -= (i % 2) * 0.02;
    }

    const ear = grp(head, s * 0.41, 0, -0.02);
    ear.rotation.y = PI / 2;
    add(ear, earRingGeo, gold);
    add(ear, ball, pack, 0, 0, 0, 0.09, 0.09, 0.04);
    add(ear, ball, glow, 0, 0, s * 0.04, 0.04, 0.04, 0.015);
  }

  const beak = add(head, bent(0.065, 0.2, 0.13), slate, 0, -0.085, 0.43);
  beak.rotation.x = 0.75;
  for (let i = -5; i <= 5; i++) {
    feather(head, F.bib, 0.25 - Math.abs(i) * 0.012, 0.09, i * 0.04, -0.21, 0.3 - Math.abs(i) * 0.02, i * -0.12, -1.3);
  }
  add(head, trackGeo(new THREE.TorusGeometry(0.41, 0.022, 8, 40, PI)), pack, 0, 0.01, -0.02);

  // Articulated 3-segment Wings: shoulder, elbow, wrist
  interface WingEntry {
    sh: THREE.Group;
    el: THREE.Group;
    wr: THREE.Group;
    tipAnchor: THREE.Object3D;
    fs: { m: THREE.Mesh; a: number; seg: number }[];
  }
  const wings: WingEntry[] = [];

  const wing = (side: -1 | 1) => {
    const root = grp(body);
    root.scale.x = side;
    const sh = grp(root, 0.36, 0.17, 0.25);
    const el = grp(sh, 1, 0, 0);
    const wr = grp(el, 1.1, 0, 0);
    sh.rotation.order = 'ZYX';
    const fs: { m: THREE.Mesh; a: number; seg: number }[] = [];

    const f = (
      seg: number,
      p: THREE.Object3D,
      g: THREE.BufferGeometry,
      len: number,
      wid: number,
      x: number,
      y: number,
      z: number,
      a: number
    ) => {
      const m = feather(p, g, len, wid, x, y, z, a);
      fs.push({ m, a, seg });
      return m;
    };

    const segSpecs: [THREE.Group, number, number, number, (t: number) => number][] = [
      [sh, 1, 0, 8, (t) => -0.04 - t * 0.06],
      [el, 1.1, 1, 10, (t) => -0.10 - t * 0.24],
    ];
    segSpecs.forEach(([p, L, seg, n, ang]) => {
      // Sleek armored leading-edge spar framing the robotic wing segment
      p.add(dorsalArmor.createWingSparSegment(L, 0.056));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const x = ((i + 0.5) / n) * L;
        const a = ang(t);
        const secLen = 1.02 + seg * t * 0.18 + (1 - seg) * t * 0.05;
        f(seg, p, F.sec, secLen, 0.28, x, i * 0.002, -0.06, a);
        f(seg, p, F.mid, 0.64, 0.22, x, 0.042 + i * 0.002, 0.0, a * 0.8);
        f(seg, p, F.cov, 0.43, 0.20, x + 0.02, 0.072 + i * 0.002, 0.055, a * 0.72);
        f(seg, p, F.lead, 0.28, 0.17, x, 0.098 + i * 0.002, 0.105, a * 0.6);
        f(seg, p, F.belly, 0.55, 0.22, x, -0.055, 0.05, a);
      }
    });

    wr.add(dorsalArmor.createWingSparSegment(0.54, 0.046));
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      f(2, wr, F.prim, 1.12 + Math.sin(t * 2.35) * 0.46, 0.26 - t * 0.03, t * 0.48, -i * 0.003, -0.02, -0.30 - t * 1.12).rotation.x = t * 0.06;
      if (i < 9) {
        f(2, wr, F.mid, 0.64 - t * 0.08, 0.18, t * 0.46, 0.042, 0.035, -0.40 - t * 0.92);
        f(2, wr, F.lead, 0.31, 0.14, t * 0.46, 0.078, 0.085, -0.45 - t * 0.88);
      }
    }

    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(1.55, 0.02, -0.06);
    wr.add(tipAnchor);

    // Circular metallic mechanical hinge/servo joints bridging the wing arm pivots
    const shJoint = dorsalArmor.createWingHingeJoint(0.088, 0.062);
    shJoint.position.set(0.06, 0.065, 0.045);
    sh.add(shJoint);

    const elJoint = dorsalArmor.createWingHingeJoint(0.076, 0.055);
    elJoint.position.set(0, 0.062, 0.045);
    el.add(elJoint);

    const wrJoint = dorsalArmor.createWingHingeJoint(0.065, 0.05);
    wrJoint.position.set(0, 0.056, 0.042);
    wr.add(wrJoint);

    wings.push({ sh, el, wr, tipAnchor, fs });
  };
  wing(1); // index 0 = right (+X)
  wing(-1); // index 1 = left (-X)

  // Fanned tail with crisp robotic horizontal armor banding
  const tail = grp(body, 0, 0.03, -0.66);
  const tf: { m: THREE.Mesh; a: number }[] = [];
  for (let i = -5; i <= 5; i++) {
    tf.push({
      m: feather(tail, F.tail, 1.15 - Math.abs(i) * 0.025, 0.29, i * 0.045, -Math.abs(i) * 0.006, 0, -i * 0.115),
      a: -i * 0.115,
    });
    if (Math.abs(i) < 5) {
      tf.push({
        m: feather(tail, F.cov, 0.65, 0.25, i * 0.05, 0.06, 0.08, -i * 0.1),
        a: -i * 0.1,
      });
    }
  }

  // Backpack, harness straps & hanging cloud pod
  const roundedBox = (w: number, h: number, d: number, r: number) => {
    const s = new THREE.Shape();
    const x = w / 2 - r;
    const y = h / 2 - r;
    s.absarc(x, y, r, 0, PI / 2);
    s.absarc(-x, y, r, PI / 2, PI);
    s.absarc(-x, -y, r, PI, PI * 1.5);
    s.absarc(x, -y, r, PI * 1.5, PI * 2);
    const g = trackGeo(
      new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelThickness: 0.035,
        bevelSize: 0.025,
        bevelSegments: 3,
      })
    );
    g.translate(0, 0, -d / 2);
    return g;
  };

  const bp = grp(body, 0, 0.5, 0.16);
  bp.scale.set(0.76, 0.68, 0.72);
  add(bp, roundedBox(0.38, 0.56, 0.13, 0.07), pack).rotation.x = PI / 2;
  add(bp, roundedBox(0.3, 0.24, 0.06, 0.05), navy, 0, 0.11, 0.1).rotation.x = PI / 2;
  add(bp, roundedBox(0.2, 0.09, 0.03, 0.03), glow, 0, 0.155, -0.14).rotation.x = PI / 2;
  for (const x of [-0.14, 0.14]) {
    add(bp, ball, gold, x, 0.11, 0.1, 0.028);
    add(bp, roundedBox(0.05, 0.4, 0.02, 0.015), gold, x, 0.09, -0.02).rotation.x = PI / 2;
  }

  // Optional Twin Aero Thrusters module for Great Horned Power & Speed build!
  const thrusterGroup = grp(bp, 0, 0.08, -0.18);
  const nozzleGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 0.34, 14));
  const thrusterFlameGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.24, 10));
  [-0.22, 0.22].forEach((tx) => {
    const noz = add(thrusterGroup, nozzleGeo, slate, tx, 0, 0);
    noz.rotation.x = PI * 0.5;
    const fl = add(thrusterGroup, thrusterFlameGeo, glow, tx, 0, -0.26);
    fl.rotation.x = -PI * 0.5;
  });
  thrusterGroup.visible = false;
  const harnessRingGeo = trackGeo(new THREE.TorusGeometry(1, 0.056, 8, 48));
  for (const z of [-0.12, 0.3]) {
    add(body, harnessRingGeo, strapBrown, 0, 0.01, z, 0.55, 0.52, 0.56);
  }

  const pod = grp(body, 0.34, -0.41, 0.1);
  add(pod, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6)), dark, 0, -0.22, 0);
  add(pod, roundedBox(0.27, 0.31, 0.14, 0.06), podGlassMat, 0, -0.6, 0);
  add(pod, trackGeo(new THREE.TorusGeometry(0.07, 0.015, 8, 20)), pack, 0, -0.41, 0);
  for (const z of [-0.11, 0.11]) {
    [
      [-0.055, 0, 0.048],
      [0, 0.03, 0.068],
      [0.06, 0, 0.046],
    ].forEach((a) => add(pod, ball, white, a[0], -0.6 + a[1], z, a[2], a[2], 0.02));
  }

  // Legs, fuzzy ankles & curved golden talons
  const ankleGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.06, 0.3, 12));
  const clawGeo = trackGeo(new THREE.ConeGeometry(0.028, 0.12, 8));
  const toeGeo = trackGeo(
    new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0, 0.04, 0.17), V(0, -0.08, 0.23)),
      10,
      0.033,
      8
    )
  );
  const legs = ([-1, 1] as const).map((s) => {
    const l = grp(body, s * 0.2, -0.3, -0.15);
    add(l, ball, navy, 0, -0.07, 0, 0.13, 0.19, 0.15);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2;
      const m = feather(l, F.belly, 0.3, 0.11, Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1, a + PI);
      m.rotation.x = -1.35;
    }
    add(l, ankleGeo, fuzz, 0, -0.3, 0);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 9; i++) {
        const a = ((i + j * 0.5) / 9) * PI * 2;
        feather(l, F.belly, 0.16, 0.07, Math.sin(a) * 0.07, -0.18 - j * 0.085, Math.cos(a) * 0.07, a + PI, -1.35);
      }
    }
    (
      [
        [-0.6, 1],
        [0, 1.15],
        [0.6, 1],
        [PI, 0.85],
      ] as [number, number][]
    ).forEach(([a, k]) => {
      const toe = grp(l, 0, -0.44, 0);
      toe.rotation.y = a;
      toe.scale.setScalar(k);
      add(toe, toeGeo, gold);
      const cl = add(toe, clawGeo, dark, 0, -0.125, 0.22);
      cl.rotation.x = PI + 0.35;
    });
    return l;
  });

  // Buddy Shop Cosmetic Attachment (tailored to this head & body scale)
  let cosmeticGroup: THREE.Group | null = null;
  let cosmeticGeos: THREE.BufferGeometry[] = [];
  let cosmeticMats: THREE.Material[] = [];
  let currentCosmetic: CompanionCosmeticId = 'default';
  let spinRole: 'none' | 'halo' | 'aura' = 'none';

  const clearCosmetic = () => {
    if (cosmeticGroup?.parent) {
      cosmeticGroup.parent.remove(cosmeticGroup);
    }
    cosmeticGeos.forEach((g) => g.dispose());
    cosmeticMats.forEach((m) => m.dispose());
    cosmeticGroup = null;
    cosmeticGeos = [];
    cosmeticMats = [];
    spinRole = 'none';
  };

  const setCosmetic = (cosmeticId: CompanionCosmeticId) => {
    if (cosmeticId === currentCosmetic && cosmeticGroup) return;
    clearCosmetic();
    currentCosmetic = cosmeticId;
    if (cosmeticId === 'default') return;

    const cg = new THREE.Group();
    cg.name = 'cb-owl-cosmetic';
    const cGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      cosmeticGeos.push(g);
      return g;
    };
    const cMat = <T extends THREE.Material>(m: T): T => {
      cosmeticMats.push(m);
      return m;
    };

    if (cosmeticId === 'scholar_cap') {
      const capMat = cMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.15 }));
      const trimMat = cMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.35, emissive: 0x0284c7, emissiveIntensity: 0.35 }));
      const tasselMat = cMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.65, emissive: 0xb45309, emissiveIntensity: 0.25 }));

      cg.position.set(0, 0.31, 0.04);
      cg.rotation.x = -0.14;
      const band = new THREE.Mesh(cGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.12, 18)), capMat);
      band.position.y = 0.02;
      cg.add(band);

      const board = new THREE.Mesh(cGeo(new THREE.BoxGeometry(0.68, 0.042, 0.68)), capMat);
      board.position.y = 0.095;
      board.rotation.y = PI * 0.25;
      cg.add(board);

      const border = new THREE.Mesh(cGeo(new THREE.BoxGeometry(0.71, 0.018, 0.71)), trimMat);
      border.position.y = 0.075;
      border.rotation.y = PI * 0.25;
      cg.add(border);

      const btn = new THREE.Mesh(cGeo(new THREE.SphereGeometry(0.048, 12, 10)), tasselMat);
      btn.position.y = 0.128;
      cg.add(btn);

      const cord = new THREE.Mesh(cGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8)), tasselMat);
      cord.position.set(0.22, 0.0, 0.14);
      cord.rotation.z = 0.38;
      cg.add(cord);

      const drop = new THREE.Mesh(cGeo(new THREE.ConeGeometry(0.045, 0.14, 10)), tasselMat);
      drop.position.set(0.28, -0.16, 0.14);
      cg.add(drop);

      head.add(cg);
    } else if (cosmeticId === 'cyber_visor') {
      const frameMat = cMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.75 }));
      const lensMat = cMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9, transparent: true, opacity: 0.62, roughness: 0.12, metalness: 0.2, side: THREE.DoubleSide }));

      cg.position.set(0, 0.02, 0.09);
      const lens = new THREE.Mesh(
        cGeo(new THREE.CylinderGeometry(0.39, 0.39, 0.175, 24, 1, true, -0.82, 1.64)),
        lensMat
      );
      lens.position.z = 0.01;
      cg.add(lens);

      const topBar = new THREE.Mesh(
        cGeo(new THREE.TorusGeometry(0.395, 0.016, 8, 28, 1.68)),
        frameMat
      );
      topBar.rotation.x = PI * 0.5;
      topBar.rotation.z = PI * 0.5 - 0.84;
      topBar.position.set(0, 0.088, 0.01);
      cg.add(topBar);

      head.add(cg);
    } else if (cosmeticId === 'golden_halo') {
      const haloMat = cMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.85 }));
      cg.position.set(0, 0.58, 0.04);
      const ring = new THREE.Mesh(cGeo(new THREE.TorusGeometry(0.34, 0.032, 12, 36)), haloMat);
      ring.rotation.x = PI * 0.5;
      cg.add(ring);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * PI * 2;
        const gem = new THREE.Mesh(cGeo(new THREE.OctahedronGeometry(0.055)), haloMat);
        gem.position.set(Math.cos(ang) * 0.34, 0, Math.sin(ang) * 0.34);
        cg.add(gem);
      }
      spinRole = 'halo';
      head.add(cg);
    } else if (cosmeticId === 'nebula_aura') {
      const mat1 = cMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.95, transparent: true, opacity: 0.72, roughness: 0.2 }));
      const mat2 = cMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, transparent: true, opacity: 0.68, roughness: 0.2 }));

      cg.position.set(0, 0.05, 0);
      const r1 = new THREE.Mesh(cGeo(new THREE.TorusGeometry(1.15, 0.028, 10, 48)), mat1);
      r1.rotation.set(PI * 0.38, 0.35, 0);
      cg.add(r1);

      const r2 = new THREE.Mesh(cGeo(new THREE.TorusGeometry(1.3, 0.022, 10, 48)), mat2);
      r2.rotation.set(-PI * 0.34, 0.5, 0.4);
      cg.add(r2);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        const orb = new THREE.Mesh(cGeo(new THREE.SphereGeometry(0.048, 10, 8)), i % 2 === 0 ? mat1 : mat2);
        orb.position.set(Math.cos(a) * 1.18, Math.sin(a * 2) * 0.28, Math.sin(a) * 1.18);
        cg.add(orb);
      }
      spinRole = 'aura';
      bird.add(cg);
    }

    cosmeticGroup = cg;
  };

  let mode: CharacterHubOwlMode = 'fly';
  let isNatural = false;
  let lastCustomKey = '';
  let P = 0;
  let G = 0;
  let phase = 0;
  let time = 0;
  let extBank = 0;
  let extPitch = 0;

  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const ss = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  const setNatural = (on: boolean) => {
    isNatural = on;
    lastCustomKey = '';
    const n = on ? 1 : 0;
    (Object.keys(F) as FeatherName[]).forEach((k) => {
      paintFeather(k, F[k], BASE_PAL[k][n], on);
    });
    navy.color.set(on ? 0x4a3625 : 0x173a6e);
    fuzz.color.set(on ? 0xdcc9a4 : 0x9fd2e4);
    glow.color.set(on ? 0xffe4a0 : 0x8ff4ff);
    glow.emissive.set(on ? 0xd97706 : 0x23c5e8);
    podGlassMat.color.set(on ? 0xfef3c7 : 0x7fe6ff);
    podGlassMat.emissive.set(on ? 0xb45309 : 0x1a89b0);
    dorsalArmor.updateColors(
      { body: '#1d5ca8', wingtips: '#55cbe6', accent: '#e9a52f', coreGlow: '#23c5e8' },
      on
    );
  };

  const setCustomPalette = (palette: CharacterHubOwlPalette) => {
    if (isNatural) return;
    const key = `${palette.body}|${palette.wingtips}|${palette.accent}|${palette.coreGlow}`.toLowerCase();
    if (key === lastCustomKey) return;
    lastCustomKey = key;

    const customCols = buildCustomFeatherPalettes(palette);
    const wingColors = {
      dark: darkenHex(palette.body, 0.26),
      primary: new THREE.Color(palette.body).getHex(),
      mid: mixHex(palette.body, palette.wingtips, 0.42),
      lightTip: mixHex(palette.wingtips, '#ffffff', 0.72),
    };
    (Object.keys(F) as FeatherName[]).forEach((k) => {
      paintFeather(k, F[k], customCols[k], false, wingColors);
    });
    navy.color.set(darkenHex(palette.body, 0.72));
    fuzz.color.set(mixHex(palette.wingtips, '#e8f5ff', 0.48));
    gold.color.set(palette.accent);
    glow.color.set(mixHex(palette.coreGlow, '#ffffff', 0.25));
    glow.emissive.set(palette.coreGlow);
    podGlassMat.color.set(mixHex(palette.coreGlow, '#ffffff', 0.2));
    podGlassMat.emissive.set(palette.coreGlow);
    dorsalArmor.updateColors(palette, false);
  };

  const setThemeLighting = (themeMode: 'light' | 'dark' | 'halloween') => {
    const isDark = themeMode !== 'light';
    eyeIrisMat.emissiveIntensity = isDark ? 1.05 : 0.75;
    glow.emissiveIntensity = isDark ? 1.25 : 0.9;
    podGlassMat.emissiveIntensity = isDark ? 0.75 : 0.5;
    dorsalArmor.setThemeLighting(themeMode);
  };

  const getWingTipWorldPositions = (leftOut: THREE.Vector3, rightOut: THREE.Vector3) => {
    wings[1].tipAnchor.getWorldPosition(leftOut);
    wings[0].tipAnchor.getWorldPosition(rightOut);
  };

  const update = (dt: number, az = 0) => {
    const clampedDt = Math.min(dt, 0.05);
    time += clampedDt;
    P = Math.max(0, Math.min(1, P + (mode === 'perch' ? clampedDt : -clampedDt) / 1.8));
    G = mix(G, mode === 'glide' ? 1 : 0, 1 - Math.exp(-clampedDt * 3));
    const fold = ss(0.62, 1, P);
    const settle = ss(0, 0.75, P);
    const flap = (1 - G) * (1 - fold);
    phase += clampedDt * (5.2 + Math.sin(P * PI) * 3);
    const s = Math.sin(phase);
    const folded = [1.35, -1.45, 1.6];
    const yaw = [
      mix(0.06, folded[0], fold),
      mix(-0.06, folded[1], fold),
      mix(0, folded[2], fold),
    ];

    wings.forEach((w) => {
      w.sh.rotation.set(0, yaw[0], mix(s * 0.62 * flap + 0.1 * G + (1 - flap) * 0.04, -1.22, fold));
      w.el.rotation.set(0, yaw[1] - yaw[0], Math.sin(phase - 0.8) * 0.3 * flap);
      w.wr.rotation.set(0, yaw[2] - yaw[1], Math.sin(phase - 1.5) * 0.36 * flap + 0.1 * G * (1 - fold));
      w.sh.position.x = mix(0.4, 0.49, fold);
      w.fs.forEach((f) => {
        f.m.rotation.y = mix(f.a, -yaw[f.seg] + f.a * 0.06, fold);
      });
    });

    tf.forEach((f) => {
      f.m.rotation.y = f.a * mix(1 + G * 0.25, 0.3, fold);
    });
    tail.rotation.x = mix(Math.sin(phase - 1.8) * 0.08 * flap, -0.1, fold);
    body.rotation.x = -1 * settle;
    head.rotation.x = 0.95 * settle;
    head.rotation.y =
      (Math.max(-2.7, Math.min(2.7, Math.atan2(Math.sin(az), Math.cos(az)))) +
        Math.sin(time * 0.6) * 0.15) *
      ss(0.85, 1, P);
    legs.forEach((l) => {
      l.rotation.x = mix(1.35, 1, settle);
    });

    const air = 1 - settle;
    bird.position.y =
      (-s * 0.14 * flap + Math.sin(time * 1.3) * 0.15 * G) * air +
      Math.sin(P * PI) * 0.7;
    bird.rotation.z = Math.sin(time * 0.7) * 0.14 * G * air + extBank * air;
    bird.rotation.x = -extPitch * air;
    pod.rotation.x = Math.sin(time * 3) * 0.12 * air + 0.75 * settle;

    if (cosmeticGroup) {
      if (spinRole === 'halo') {
        cosmeticGroup.rotation.y += clampedDt * 1.4;
      } else if (spinRole === 'aura') {
        cosmeticGroup.rotation.y += clampedDt * 0.9;
      }
    }
  };

  const dispose = () => {
    clearCosmetic();
    dorsalArmor.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return {
    object: bird,
    setMode: (nextMode) => {
      mode = nextMode;
    },
    setNatural,
    setCustomPalette,
    setCosmetic,
    setModuleStyle: (style) => {
      thrusterGroup.visible = style === 'thruster';
    },
    setWingPattern: () => {
      // Barred default is already baked into Great Horned feathers
    },
    setThemeLighting,
    getWingTipWorldPositions,
    getPerchProgress: () => P,
    setBankAndPitch: (bankAngle, pitchAngle) => {
      extBank = bankAngle;
      extPitch = pitchAngle;
    },
    snapPerch: (isPerched) => {
      P = isPerched ? 1 : 0;
      mode = isPerched ? 'perch' : 'fly';
      update(0.016, 0);
    },
    update,
    dispose,
  };
}

/** Shared factory returning the sculpted Great Horned Owl or Barn Owl handle. */
export function createOwlBySpecies(species?: OwlSpeciesId): CharacterHubOwlHandle {
  return species === 'barn_owl' ? createBarnOwlModel() : createCharacterHubOwl();
}
