import * as THREE from 'three';
import type {
  CompanionCosmeticId,
  OwlModuleStyleId,
  OwlWingPatternId,
} from '../../../shared/types/ecr';
import type {
  CharacterHubOwlHandle,
  CharacterHubOwlMode,
  CharacterHubOwlPalette,
} from './characterHubOwl';
import {
  createOwlDorsalArmor,
  paintRoboticTailFeather,
  paintRoboticWingFeather,
} from './owlDorsalArmor';

function darkenHex(hex: string, factor: number): number {
  return new THREE.Color(hex).multiplyScalar(factor).getHex();
}

function mixHex(a: string, b: string, t: number): number {
  return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
}

/**
 * Distinct sculpted Robotic Barn Owl (Stealth & Detection build).
 * Iconic heart-shaped pearl facial disc, smooth tuftless swept crown,
 * slender silent-hunter wings (3-segment folding!), sleek sonar fairing pack
 * with rotating radar dish option, and dangling telemetry scan orb.
 * Faces +Z. When perched, top of branch sits at y = -0.85, z = 0.17.
 */
export function createBarnOwlModel(): CharacterHubOwlHandle {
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
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.25, ...o })
    );

  // Moonlight Silver / Stealth default palette
  const bodyArmorMat = M(0xcbd5e1, { metalness: 0.35, roughness: 0.38 });
  const pearlMat = M(0xf8fafc, { roughness: 0.46, metalness: 0.12 });
  const rimDarkMat = M(0x1e293b, { roughness: 0.48, metalness: 0.45 });
  const trimMat = M(0x94a3b8, { metalness: 0.55, roughness: 0.3 });
  const glowMat = M(0x7dd3fc, { emissive: 0x22d3ee, emissiveIntensity: 1.05, roughness: 0.2 });
  const eyeMat = M(0x0f172a, { roughness: 0.12, metalness: 0.65, emissive: 0x1e1b4b, emissiveIntensity: 0.55 });
  const irisRingMat = M(0x38bdf8, { emissive: 0x06b6d4, emissiveIntensity: 0.9, roughness: 0.2 });
  const clawMat = M(0x334155, { metalness: 0.6, roughness: 0.35 });
  const talonMat = M(0x94a3b8, { metalness: 0.52, roughness: 0.35 });
  const orbGlassMat = M(0x67e8f9, {
    transparent: true,
    opacity: 0.68,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    roughness: 0.14,
  });

  const featherMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.38,
      metalness: 0.26,
    })
  );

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

  const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };

  const ball = trackGeo(new THREE.SphereGeometry(1, 26, 18));

  // Cambered silent-hunter feather geometry
  type BarnFeatherKind = 'body' | 'lead' | 'cov' | 'mid' | 'wing' | 'prim' | 'tail' | 'belly';
  const F = {} as Record<BarnFeatherKind, THREE.BufferGeometry>;
  (['body', 'lead', 'cov', 'mid', 'wing', 'prim', 'tail', 'belly'] as BarnFeatherKind[]).forEach((name) => {
    const g = trackGeo(new THREE.PlaneGeometry(1, 1, 6, 16));
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uvs: [number, number][] = [];
    for (let i = 0; i < pos.count; i++) {
      const v = pos.getX(i) * 2;
      const u = 0.5 - pos.getY(i);
      const w = Math.min(1, 0.45 + u * 2.8) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 6)));
      uvs.push([u, v]);
      pos.setXYZ(i, v * w * 0.48, (Math.abs(v) < 0.1 ? 0.022 : 0) - v * v * 0.028 - u * u * 0.045, -u);
    }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
    g.userData.uv = uvs;
    g.computeVertexNormals();
    F[name] = g;
  });

  const paintFeather = (
    g: THREE.BufferGeometry,
    cols: number[],
    edgeAccent: boolean,
    speckle: boolean
  ) => {
    const C = cols.map((h) => new THREE.Color(h));
    const colAttr = g.attributes.color as THREE.BufferAttribute;
    const uvs = g.userData.uv as [number, number][];
    uvs.forEach(([u, v], i) => {
      const s = u * (C.length - 1);
      const k = Math.min(C.length - 2, Math.floor(s));
      const col = C[k].clone().lerp(C[k + 1], s - k);
      if (edgeAccent && Math.abs(v) > 0.72 && u > 0.25) {
        col.multiplyScalar(0.62);
      } else if (Math.abs(v) < 0.1 && u < 0.85) {
        col.lerp(C[C.length - 1], 0.35);
      }
      if (speckle && u > 0.22 && u < 0.88 && ((Math.floor(u * 13) + Math.floor(Math.abs(v) * 4)) % 3 === 0)) {
        col.multiplyScalar(0.82);
      }
      colAttr.setXYZ(i, col.r, col.g, col.b);
    });
    colAttr.needsUpdate = true;
  };

  const applyFeatherColors = (
    bodyHex: string,
    wingtipHex: string,
    _accentHex: string,
    natural: boolean,
    pattern: OwlWingPatternId
  ) => {
    const bCol = natural ? 0xc2935d : new THREE.Color(bodyHex).getHex();
    const dCol = natural ? 0x6e5136 : darkenHex(bodyHex, 0.56);
    const wCol = natural ? 0xf5efe2 : new THREE.Color(wingtipHex).getHex();
    const edgeAccent = pattern === 'stealth_edge';
    const speckle = pattern === 'barred' || natural;

    const wingColors = {
      dark: natural ? 0x3a2818 : darkenHex(bodyHex, 0.26),
      primary: bCol,
      mid: natural ? 0x9c7850 : mixHex(bodyHex, wingtipHex, 0.42),
      lightTip: natural ? 0xf5ebd8 : mixHex(wingtipHex, '#ffffff', 0.72),
      isNatural: natural,
    };

    paintFeather(F.body, [dCol, bCol, wCol], edgeAccent, speckle);
    paintRoboticWingFeather(F.lead, 'lead', wingColors);
    paintRoboticWingFeather(F.cov, 'cov', wingColors);
    paintRoboticWingFeather(F.mid, 'mid', wingColors);
    paintRoboticWingFeather(F.wing, 'sec', wingColors);
    paintRoboticWingFeather(F.prim, 'prim', wingColors);
    paintRoboticTailFeather(F.tail, {
      base: natural ? 0x45311f : darkenHex(bodyHex, 0.32),
      primary: natural ? 0x8f6942 : bCol,
      lightBand: natural ? 0xf5ebd8 : mixHex(wingtipHex, '#ffffff', 0.72),
      tip: natural ? 0x3a2818 : darkenHex(bodyHex, 0.24),
    });
    paintFeather(F.belly, [wCol, 0xffffff, 0xffffff], false, natural);
  };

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
    const m = add(p, g, featherMat, x, y, z, wid, len, len);
    m.rotation.order = 'YXZ';
    m.rotation.set(pitch, yaw, 0);
    return m;
  };

  const coat = (
    p: THREE.Object3D,
    rx: number,
    ry: number,
    rz: number,
    rows: number,
    n: number,
    len: number,
    wid: number,
    pick: (sinA: number) => THREE.BufferGeometry,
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
        const m = add(p, pick(sinA), featherMat);
        m.position.copy(pos).addScaledVector(nor, 0.022);
        m.scale.set(wid, len, len);
        m.quaternion.setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(nor, fwd), nor, fwd)
        );
        m.rotateX(0.11);
      }
    }
  };

  // Sculpted 1:1 surface-projected metallic robotic dorsal carapace, crown chevrons & wing servo hinges
  const dorsalArmor = createOwlDorsalArmor({
    bodyRadius: { rx: 0.43, ry: 0.41, rz: 0.82 },
    headRadius: { rx: 0.36, ry: 0.35, rz: 0.32 },
    spinePlateCount: 7,
    widthScale: 0.96,
    includeRivets: true,
  });

  // ==================== SLEEK STREAMLINED BARN OWL BODY ====================
  const bird = new THREE.Group();
  const body = grp(bird);
  add(body, ball, dorsalArmor.seamMat, 0, 0, 0, 0.42, 0.4, 0.82);
  coat(
    body,
    0.43,
    0.41,
    0.82,
    10,
    18,
    0.28,
    0.16,
    (s) => (s < -0.15 ? F.belly : F.body),
    (s, t) => s > -0.02 && t < 0.78
  );
  body.add(dorsalArmor.bodyArmorGroup);

  // ==================== ICONIC HEART-SHAPED, TUFTLESS HEAD ====================
  const head = grp(body, 0, 0.32, 0.76);
  add(head, ball, dorsalArmor.seamMat, 0, 0, 0, 0.35, 0.34, 0.31);
  coat(
    head,
    0.36,
    0.35,
    0.32,
    7,
    18,
    0.16,
    0.09,
    (s) => (s < -0.35 ? F.belly : F.body),
    (s, t) => s > 0.05 && t < 0.35
  );
  head.add(dorsalArmor.headArmorGroup);

  // Sculpted Heart-Shaped Facial Disc (unmistakable Barn Owl silhouette!)
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.26);
  heartShape.bezierCurveTo(0.32, -0.18, 0.42, 0.12, 0.28, 0.27);
  heartShape.bezierCurveTo(0.17, 0.36, 0.05, 0.28, 0, 0.16);
  heartShape.bezierCurveTo(-0.05, 0.28, -0.17, 0.36, -0.28, 0.27);
  heartShape.bezierCurveTo(-0.42, 0.12, -0.32, -0.18, 0, -0.26);

  const heartRimGeo = trackGeo(
    new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.028,
      bevelSegments: 2,
    })
  );
  const heartFaceGeo = trackGeo(
    new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );

  const rimMesh = add(head, heartRimGeo, rimDarkMat, 0, 0.01, 0.26, 1.0, 1.0, 1.0);
  rimMesh.rotation.x = 0.06;
  const faceMesh = add(head, heartFaceGeo, pearlMat, 0, 0.01, 0.295, 0.91, 0.91, 1.0);
  faceMesh.rotation.x = 0.06;

  // Sleek swept sensor headband (no boxy ear-cups, ultra-clean stealth silhouette!)
  add(head, trackGeo(new THREE.TorusGeometry(0.37, 0.018, 8, 36, PI)), trimMat, 0, 0.02, -0.02);
  [-1, 1].forEach((s) => {
    const fin = add(head, trackGeo(new THREE.BoxGeometry(0.03, 0.16, 0.12)), trimMat, s * 0.36, 0.03, -0.02);
    fin.rotation.y = s * 0.25;
    add(head, ball, glowMat, s * 0.38, 0.03, 0.02, 0.026, 0.026, 0.015);
  });

  // Recessed obsidian optical eyes + subtle cyan sonar iris ring
  const irisRingGeo = trackGeo(new THREE.TorusGeometry(0.072, 0.01, 8, 20));
  [-1, 1].forEach((s) => {
    const ex = s * 0.135;
    const ey = 0.06;
    add(head, ball, eyeMat, ex, ey, 0.345, 0.066, 0.072, 0.042);
    add(head, irisRingGeo, irisRingMat, ex, ey, 0.365);
    add(head, ball, pearlMat, ex + 0.018, ey + 0.024, 0.386, 0.015, 0.015, 0.006);
  });

  // Slender delicate pale beak nestled in heart ridge
  const beakGeo = trackGeo(new THREE.ConeGeometry(0.042, 0.17, 14));
  beakGeo.rotateX(PI * 0.5);
  const beak = add(head, beakGeo, talonMat, 0, -0.055, 0.385);
  beak.rotation.x = 0.92;

  // ==================== SLENDER SILENT-HUNTER 3-SEGMENT WINGS ====================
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
    const sh = grp(root, 0.34, 0.16, 0.24);
    const el = grp(sh, 1.06, 0, 0);
    const wr = grp(el, 1.18, 0, 0);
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

    (
      [
        [sh, 1.06, 0, 8, (t: number) => -0.04 - t * 0.06],
        [el, 1.18, 1, 10, (t: number) => -0.10 - t * 0.24],
      ] as [THREE.Group, number, number, number, (t: number) => number][]
    ).forEach(([p, L, seg, n, ang]) => {
      // Sleek armored leading-edge spar framing the silent-hunter wing segment
      p.add(dorsalArmor.createWingSparSegment(L, 0.05));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const x = ((i + 0.5) / n) * L;
        const a = ang(t);
        const secLen = 1.0 + seg * t * 0.18 + (1 - seg) * t * 0.04;
        f(seg, p, F.wing, secLen, 0.26, x, i * 0.002, -0.06, a);
        f(seg, p, F.mid, 0.60, 0.21, x, 0.04, 0.0, a * 0.8);
        f(seg, p, F.cov, 0.40, 0.19, x + 0.02, 0.068 + i * 0.002, 0.052, a * 0.72);
        f(seg, p, F.lead, 0.26, 0.16, x, 0.094 + i * 0.002, 0.098, a * 0.6);
        f(seg, p, F.belly, 0.48, 0.2, x, -0.05, 0.05, a);
      }
    });

    wr.add(dorsalArmor.createWingSparSegment(0.54, 0.042));
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      f(
        2,
        wr,
        F.prim,
        1.18 + Math.sin(t * 2.35) * 0.48,
        0.24 - t * 0.03,
        t * 0.48,
        -i * 0.003,
        -0.02,
        -0.30 - t * 1.12
      ).rotation.x = t * 0.06;
      if (i < 9) {
        f(2, wr, F.mid, 0.60 - t * 0.08, 0.17, t * 0.46, 0.04, 0.032, -0.40 - t * 0.92);
        f(2, wr, F.lead, 0.29, 0.13, t * 0.46, 0.074, 0.08, -0.45 - t * 0.88);
      }
    }

    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(1.62, 0.02, -0.06);
    wr.add(tipAnchor);

    // Circular metallic mechanical hinge/servo joints bridging the wing arm pivots
    const shJoint = dorsalArmor.createWingHingeJoint(0.078, 0.054);
    shJoint.position.set(0.05, 0.058, 0.042);
    sh.add(shJoint);

    const elJoint = dorsalArmor.createWingHingeJoint(0.066, 0.048);
    elJoint.position.set(0, 0.055, 0.042);
    el.add(elJoint);

    const wrJoint = dorsalArmor.createWingHingeJoint(0.058, 0.044);
    wrJoint.position.set(0, 0.048, 0.038);
    wr.add(wrJoint);

    wings.push({ sh, el, wr, tipAnchor, fs });
  };
  wing(1);
  wing(-1);

  // Sleek tapered tail
  const tail = grp(body, 0, 0.02, -0.7);
  const tf: { m: THREE.Mesh; a: number }[] = [];
  for (let i = -4; i <= 4; i++) {
    tf.push({
      m: feather(tail, F.tail, 1.05 - Math.abs(i) * 0.03, 0.26, i * 0.042, -Math.abs(i) * 0.005, 0, -i * 0.1),
      a: -i * 0.1,
    });
  }

  // ==================== STEALTH SONAR PACK + ROTATING DISH + TELEMETRY ORB ====================
  const fairing = grp(body, 0, 0.44, 0.16);
  fairing.scale.set(0.76, 0.72, 0.72);
  add(fairing, ball, rimDarkMat, 0, 0, 0, 0.22, 0.11, 0.36);
  add(fairing, ball, glowMat, 0, 0.06, -0.18, 0.12, 0.03, 0.08);
  const sonarDishGroup = grp(fairing, 0, 0.22, -0.08);
  add(sonarDishGroup, trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.2, 8)), trimMat, 0, -0.08, 0);
  const dishRing = add(
    sonarDishGroup,
    trackGeo(new THREE.TorusGeometry(0.22, 0.018, 8, 28)),
    glowMat,
    0,
    0.04,
    0
  );
  dishRing.rotation.x = PI * 0.38;
  add(sonarDishGroup, ball, glowMat, 0, 0.04, 0, 0.048, 0.048, 0.048);
  sonarDishGroup.visible = false;

  // Dangling stealth telemetry scan orb
  const pod = grp(body, 0.28, -0.36, 0.08);
  add(pod, trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 6)), rimDarkMat, 0, -0.2, 0);
  add(pod, ball, orbGlassMat, 0, -0.5, 0, 0.145, 0.145, 0.145);
  const orbRing = add(pod, trackGeo(new THREE.TorusGeometry(0.21, 0.014, 8, 24)), glowMat, 0, -0.5, 0);
  orbRing.rotation.x = PI * 0.45;

  // Slender feathered legs & silver-slate talons
  const ankleGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.052, 0.34, 10));
  const clawGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.11, 8));
  const toeGeo = trackGeo(
    new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0, 0.035, 0.16), V(0, -0.075, 0.22)),
      10,
      0.028,
      8
    )
  );
  const legs = ([-1, 1] as const).map((s) => {
    const l = grp(body, s * 0.18, -0.28, -0.14);
    add(l, ball, pearlMat, 0, -0.06, 0, 0.11, 0.18, 0.13);
    add(l, ankleGeo, pearlMat, 0, -0.3, 0);
    (
      [
        [-0.6, 1],
        [0, 1.15],
        [0.6, 1],
        [PI, 0.85],
      ] as [number, number][]
    ).forEach(([a, k]) => {
      const toe = grp(l, 0, -0.46, 0);
      toe.rotation.y = a;
      toe.scale.setScalar(k);
      add(toe, toeGeo, talonMat);
      const cl = add(toe, clawGeo, clawMat, 0, -0.115, 0.21);
      cl.rotation.x = PI + 0.35;
    });
    return l;
  });

  // Buddy Shop Cosmetic Attachment (tailored to Barn Owl crown & heart disc)
  let cosmeticGroup: THREE.Group | null = null;
  let cosmeticGeos: THREE.BufferGeometry[] = [];
  let cosmeticMats: THREE.Material[] = [];
  let currentCosmetic: CompanionCosmeticId = 'default';
  let spinRole: 'none' | 'halo' | 'aura' = 'none';

  const clearCosmetic = () => {
    if (cosmeticGroup?.parent) cosmeticGroup.parent.remove(cosmeticGroup);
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
      const capMat = cMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52 }));
      const trimM = cMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 }));
      const tasselM = cMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.35 }));
      cg.position.set(0, 0.3, 0.03);
      cg.rotation.x = -0.12;
      cg.add(new THREE.Mesh(cGeo(new THREE.CylinderGeometry(0.22, 0.25, 0.11, 18)), capMat));
      const board = new THREE.Mesh(cGeo(new THREE.BoxGeometry(0.62, 0.04, 0.62)), capMat);
      board.position.y = 0.085;
      board.rotation.y = PI * 0.25;
      cg.add(board);
      const border = new THREE.Mesh(cGeo(new THREE.BoxGeometry(0.65, 0.016, 0.65)), trimM);
      border.position.y = 0.068;
      border.rotation.y = PI * 0.25;
      cg.add(border);
      const drop = new THREE.Mesh(cGeo(new THREE.ConeGeometry(0.042, 0.13, 10)), tasselM);
      drop.position.set(0.26, -0.14, 0.12);
      cg.add(drop);
      head.add(cg);
    } else if (cosmeticId === 'cyber_visor') {
      const lensMat = cMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.95, transparent: true, opacity: 0.62, side: THREE.DoubleSide }));
      cg.position.set(0, 0.06, 0.05);
      const lens = new THREE.Mesh(
        cGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 24, 1, true, -0.78, 1.56)),
        lensMat
      );
      cg.add(lens);
      head.add(cg);
    } else if (cosmeticId === 'golden_halo') {
      const haloMat = cMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.9, metalness: 0.85, roughness: 0.2 }));
      cg.position.set(0, 0.54, 0.03);
      const ring = new THREE.Mesh(cGeo(new THREE.TorusGeometry(0.32, 0.028, 12, 36)), haloMat);
      ring.rotation.x = PI * 0.5;
      cg.add(ring);
      spinRole = 'halo';
      head.add(cg);
    } else if (cosmeticId === 'nebula_aura') {
      const m1 = cMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.95, transparent: true, opacity: 0.72 }));
      const m2 = cMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, transparent: true, opacity: 0.68 }));
      const r1 = new THREE.Mesh(cGeo(new THREE.TorusGeometry(1.12, 0.025, 10, 48)), m1);
      r1.rotation.set(PI * 0.38, 0.35, 0);
      cg.add(r1);
      const r2 = new THREE.Mesh(cGeo(new THREE.TorusGeometry(1.26, 0.02, 10, 48)), m2);
      r2.rotation.set(-PI * 0.34, 0.5, 0.4);
      cg.add(r2);
      spinRole = 'aura';
      bird.add(cg);
    }

    cosmeticGroup = cg;
  };

  let mode: CharacterHubOwlMode = 'fly';
  let isNatural = false;
  let moduleStyle: OwlModuleStyleId = 'standard';
  let wingPattern: OwlWingPatternId = 'minimal';
  let lastCustomPalette: CharacterHubOwlPalette = {
    body: '#cbd5e1',
    wingtips: '#38bdf8',
    accent: '#f8fafc',
    coreGlow: '#7dd3fc',
  };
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

  const refreshMaterials = () => {
    applyFeatherColors(
      lastCustomPalette.body,
      lastCustomPalette.wingtips,
      lastCustomPalette.accent,
      isNatural,
      wingPattern
    );
    if (isNatural) {
      bodyArmorMat.color.setHex(0xc2935d);
      pearlMat.color.setHex(0xfaf5eb);
      rimDarkMat.color.setHex(0x5b4029);
      trimMat.color.setHex(0xa88a68);
      glowMat.color.setHex(0xfde68a);
      glowMat.emissive.setHex(0xd97706);
      irisRingMat.color.setHex(0x451a03);
      irisRingMat.emissive.setHex(0x291103);
      orbGlassMat.color.setHex(0xfef3c7);
      orbGlassMat.emissive.setHex(0xb45309);
    } else {
      bodyArmorMat.color.set(lastCustomPalette.body);
      pearlMat.color.set(mixHex(lastCustomPalette.wingtips, '#ffffff', 0.72));
      rimDarkMat.color.set(darkenHex(lastCustomPalette.body, 0.35));
      trimMat.color.set(lastCustomPalette.accent);
      glowMat.color.set(mixHex(lastCustomPalette.coreGlow, '#ffffff', 0.25));
      glowMat.emissive.set(lastCustomPalette.coreGlow);
      irisRingMat.color.set(lastCustomPalette.coreGlow);
      irisRingMat.emissive.set(lastCustomPalette.coreGlow);
      orbGlassMat.color.set(lastCustomPalette.coreGlow);
      orbGlassMat.emissive.set(lastCustomPalette.coreGlow);
    }
    dorsalArmor.updateColors(lastCustomPalette, isNatural);
  };
  refreshMaterials();

  const update = (dt: number, az = 0) => {
    const clampedDt = Math.min(dt, 0.05);
    time += clampedDt;
    P = Math.max(0, Math.min(1, P + (mode === 'perch' ? clampedDt : -clampedDt) / 1.8));
    G = mix(G, mode === 'glide' ? 1 : 0, 1 - Math.exp(-clampedDt * 3));
    const fold = ss(0.62, 1, P);
    const settle = ss(0, 0.75, P);
    const flap = (1 - G) * (1 - fold);
    phase += clampedDt * (4.6 + Math.sin(P * PI) * 2.6);
    const s = Math.sin(phase);
    const folded = [1.35, -1.45, 1.6];
    const yaw = [mix(0.06, folded[0], fold), mix(-0.06, folded[1], fold), mix(0, folded[2], fold)];

    wings.forEach((w) => {
      w.sh.rotation.set(0, yaw[0], mix(s * 0.54 * flap + 0.08 * G + (1 - flap) * 0.03, -1.24, fold));
      w.el.rotation.set(0, yaw[1] - yaw[0], Math.sin(phase - 0.8) * 0.25 * flap);
      w.wr.rotation.set(0, yaw[2] - yaw[1], Math.sin(phase - 1.5) * 0.3 * flap + 0.08 * G * (1 - fold));
      w.sh.position.x = mix(0.36, 0.44, fold);
      w.fs.forEach((f) => {
        f.m.rotation.y = mix(f.a, -yaw[f.seg] + f.a * 0.06, fold);
      });
    });

    tf.forEach((f) => {
      f.m.rotation.y = f.a * mix(1 + G * 0.2, 0.28, fold);
    });
    tail.rotation.x = mix(Math.sin(phase - 1.8) * 0.06 * flap, -0.08, fold);
    body.rotation.x = -1 * settle;
    head.rotation.x = 0.95 * settle;
    head.rotation.y =
      (Math.max(-2.7, Math.min(2.7, Math.atan2(Math.sin(az), Math.cos(az)))) +
        Math.sin(time * 0.55) * 0.14) *
      ss(0.85, 1, P);
    legs.forEach((l) => {
      l.rotation.x = mix(1.35, 1, settle);
    });

    const air = 1 - settle;
    bird.position.y =
      (-s * 0.12 * flap + Math.sin(time * 1.2) * 0.14 * G) * air +
      Math.sin(P * PI) * 0.65;
    bird.rotation.z = Math.sin(time * 0.65) * 0.12 * G * air + extBank * air;
    bird.rotation.x = -extPitch * air;
    pod.rotation.x = Math.sin(time * 2.6) * 0.1 * air + 0.72 * settle;
    orbRing.rotation.z += clampedDt * 2.4;

    if (sonarDishGroup.visible) {
      sonarDishGroup.rotation.y += clampedDt * 1.85;
    }

    if (cosmeticGroup) {
      if (spinRole === 'halo') cosmeticGroup.rotation.y += clampedDt * 1.4;
      else if (spinRole === 'aura') cosmeticGroup.rotation.y += clampedDt * 0.9;
    }
  };

  return {
    object: bird,
    setMode: (m) => {
      mode = m;
    },
    setNatural: (on) => {
      isNatural = on;
      refreshMaterials();
    },
    setCustomPalette: (pal) => {
      lastCustomPalette = pal;
      if (!isNatural) refreshMaterials();
    },
    setCosmetic,
    setModuleStyle: (style: OwlModuleStyleId) => {
      moduleStyle = style;
      sonarDishGroup.visible = moduleStyle === 'sonar_dish';
    },
    setWingPattern: (pattern: OwlWingPatternId) => {
      wingPattern = pattern;
      refreshMaterials();
    },
    setThemeLighting: (themeMode) => {
      const isDark = themeMode !== 'light';
      glowMat.emissiveIntensity = isDark ? 1.35 : 0.95;
      orbGlassMat.emissiveIntensity = isDark ? 0.95 : 0.6;
      dorsalArmor.setThemeLighting(themeMode);
    },
    getWingTipWorldPositions: (leftOut, rightOut) => {
      wings[1].tipAnchor.getWorldPosition(leftOut);
      wings[0].tipAnchor.getWorldPosition(rightOut);
    },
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
    dispose: () => {
      clearCosmetic();
      dorsalArmor.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
