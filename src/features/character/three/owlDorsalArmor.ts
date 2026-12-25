import * as THREE from 'three';

export interface OwlDorsalArmorColors {
  body: string;
  wingtips: string;
  accent: string;
  coreGlow: string;
}

export interface OwlDorsalArmorConfig {
  /** Ellipsoid radii of the owl torso (x=width, y=height, z=length). */
  bodyRadius: { rx: number; ry: number; rz: number };
  /** Ellipsoid radii of the owl head. */
  headRadius: { rx: number; ry: number; rz: number };
  /** Number of overlapping central spine chevron plates (default 7). */
  spinePlateCount?: number;
  /** Width multiplier for species silhouette (1.0 = Great Horned, ~0.92 = Barn Owl). */
  widthScale?: number;
  /** Whether to include subtle metallic rivets on the upper shoulder armor plates. */
  includeRivets?: boolean;
}

export interface OwlDorsalArmorHandle {
  bodyArmorGroup: THREE.Group;
  headArmorGroup: THREE.Group;
  seamMat: THREE.MeshStandardMaterial;
  primaryMat: THREE.MeshStandardMaterial;
  midBlueMat: THREE.MeshStandardMaterial;
  highlightMat: THREE.MeshStandardMaterial;
  createWingHingeJoint: (radius?: number, depth?: number) => THREE.Group;
  createWingSparSegment: (length: number, radius?: number) => THREE.Group;
  updateColors: (palette: OwlDorsalArmorColors, isNatural: boolean) => void;
  setThemeLighting: (mode: 'light' | 'dark' | 'halloween') => void;
  dispose: () => void;
}

export function darkenHex(hex: string, factor: number): number {
  return new THREE.Color(hex).multiplyScalar(factor).getHex();
}

export function mixHex(a: string, b: string, t: number): number {
  return new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
}

interface EllipsoidRadii {
  rx: number;
  ry: number;
  rz: number;
}

/**
 * Evaluates a point and outward unit normal on the dorsal hemisphere of an ellipsoid
 * using:
 *   lat   ∈ [-PI/2, +PI/2] (left flank -X -> spine 0 -> right flank +X)
 *   zNorm ∈ [-0.97, +0.97] (tail -Z -> center 0 -> head +Z)
 */
function sampleEllipsoid(
  radii: EllipsoidRadii,
  lat: number,
  zNorm: number
): { pos: THREE.Vector3; nor: THREE.Vector3 } {
  const cz = Math.max(-0.97, Math.min(0.97, zNorm));
  const ring = Math.sqrt(Math.max(0.002, 1 - cz * cz));
  const x = radii.rx * ring * Math.sin(lat);
  const y = radii.ry * ring * Math.cos(lat);
  const z = radii.rz * cz;
  const pos = new THREE.Vector3(x, y, z);
  const nor = new THREE.Vector3(
    x / (radii.rx * radii.rx),
    y / (radii.ry * radii.ry),
    z / (radii.rz * radii.rz)
  ).normalize();
  return { pos, nor };
}

/**
 * Builds a closed, solid 3D curved armor plate projected EXACTLY onto the ellipsoid
 * surface + outward radial offset. Impossible to sink inside the ellipsoid or flip.
 *
 * Orientation in local `(u, v)` parametric space:
 *   u ∈ [-1, 1] -> lateral left (-X) to right (+X)
 *   v ∈ [-1, 1] -> trailing chevron tip (-Z, toward tail) to rounded leading edge (+Z, toward head)
 */
function createProjectedPlateGeometry(opts: {
  radii: EllipsoidRadii;
  latCenter: number;
  latHalf: number;
  zCenter: number;
  zHalf: number;
  baseOffset: number;
  thickness: number;
  /** Extra outward lift at trailing edge (v = -1) so overlapping shingles step cleanly above aft plates. */
  shingleLift?: number;
  /** How strongly the trailing edge (v = -1) tapers to a chevron point (0 = flat, 1 = sharp). */
  chevronPoint?: number;
  /** Subtle V-arch push aft at center of trailing edge. */
  tailStretch?: number;
  /** Subtle rounding at the leading edge (v = +1). */
  frontRound?: number;
  uSegs?: number;
  vSegs?: number;
}): THREE.BufferGeometry {
  const {
    radii,
    latCenter,
    latHalf,
    zCenter,
    zHalf,
    baseOffset,
    thickness,
    shingleLift = 0.018,
    chevronPoint = 0.42,
    tailStretch = 0.22,
    frontRound = 0.16,
    uSegs = 8,
    vSegs = 6,
  } = opts;

  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const faceCount = cols * rows;

  // Compute grid positions (top & bottom shells)
  const positions: number[] = [];
  const uvs: number[] = [];

  const evalShellPoint = (u: number, v: number, isTop: boolean): THREE.Vector3 => {
    // Taper width toward trailing chevron tip (v = -1) and gently round leading corners (v = +1)
    let wScale = 1.0;
    if (v < 0) {
      const t = -v; // 0 at mid, 1 at trailing edge
      wScale = Math.max(0.18, 1 - Math.pow(t, 1.45) * (0.34 + chevronPoint * 0.50));
    } else {
      const t = v;
      wScale = 1 - Math.pow(t, 2.2) * frontRound;
    }

    const lat = latCenter + u * latHalf * wScale;
    // Push center (u = 0) slightly further aft at the trailing tip to form a crisp chevron point
    const chevronPull = v < 0 ? (1 - u * u) * (-v) * zHalf * tailStretch : (1 - u * u) * v * zHalf * 0.06;
    const zNorm = zCenter + v * zHalf - chevronPull * (v < 0 ? 1 : -1);

    const { pos, nor } = sampleEllipsoid(radii, lat, zNorm);
    // Shingle ramp: trailing edge lifts gently above the leading edge of the next plate
    const ramp = ((1 - v) * 0.5) * shingleLift;
    // Soft dome cushion on top face for beveled metallic sheen
    const edgeBevel = Math.min(1, (1 - Math.abs(u) * 0.88) * 1.45) * Math.min(1, (1 - Math.abs(v) * 0.88) * 1.45);
    const dome = isTop ? thickness * (0.55 + 0.45 * edgeBevel) : 0;

    return pos.addScaledVector(nor, baseOffset + ramp + dome);
  };

  // Top surface vertices (0 .. faceCount-1)
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = (iv / vSegs) * 2 - 1;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const p = evalShellPoint(u, v, true);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / uSegs, iv / vSegs);
    }
  }

  // Bottom surface vertices (faceCount .. 2*faceCount-1)
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = (iv / vSegs) * 2 - 1;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const p = evalShellPoint(u, v, false);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / uSegs, iv / vSegs);
    }
  }

  const indices: number[] = [];
  const topIdx = (iu: number, iv: number) => iv * cols + iu;
  const botIdx = (iu: number, iv: number) => faceCount + iv * cols + iu;

  // Top face (winding: (+Z) x (+X) = +Y outward!)
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = topIdx(iu, iv);
      const b = topIdx(iu, iv + 1);
      const c = topIdx(iu + 1, iv + 1);
      const d = topIdx(iu + 1, iv);
      indices.push(a, b, c, a, c, d);
    }
  }

  // Bottom face (opposite winding)
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = botIdx(iu, iv);
      const b = botIdx(iu, iv + 1);
      const c = botIdx(iu + 1, iv + 1);
      const d = botIdx(iu + 1, iv);
      indices.push(a, c, b, a, d, c);
    }
  }

  // Side skirt walls closing the beveled armor shell
  const addSkirt = (t0: number, t1: number, b0: number, b1: number) => {
    indices.push(t0, b0, b1, t0, b1, t1);
  };
  for (let iu = 0; iu < uSegs; iu++) {
    // Trailing edge (iv = 0)
    addSkirt(topIdx(iu + 1, 0), topIdx(iu, 0), botIdx(iu + 1, 0), botIdx(iu, 0));
    // Leading edge (iv = vSegs)
    addSkirt(topIdx(iu, vSegs), topIdx(iu + 1, vSegs), botIdx(iu, vSegs), botIdx(iu + 1, vSegs));
  }
  for (let iv = 0; iv < vSegs; iv++) {
    // Left edge (iu = 0)
    addSkirt(topIdx(0, iv), topIdx(0, iv + 1), botIdx(0, iv), botIdx(0, iv + 1));
    // Right edge (iu = uSegs)
    addSkirt(topIdx(uSegs, iv + 1), topIdx(uSegs, iv), botIdx(uSegs, iv + 1), botIdx(uSegs, iv));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Paints crisp horizontal robotic armor bands onto a tail feather geometry:
 * dark slate base -> metallic primary color -> bright silver-white band -> dark navy tip bevel.
 */
export function paintRoboticTailFeather(
  geometry: THREE.BufferGeometry,
  colors: { base: number; primary: number; lightBand: number; tip: number }
): void {
  const cBase = new THREE.Color(colors.base);
  const cPrimary = new THREE.Color(colors.primary);
  const cLight = new THREE.Color(colors.lightBand);
  const cTip = new THREE.Color(colors.tip);

  const colAttr = geometry.attributes.color as THREE.BufferAttribute;
  const uvs = geometry.userData.uv as [number, number][];
  if (!colAttr || !uvs) return;

  uvs.forEach(([u, v], i) => {
    const col = new THREE.Color();
    if (u < 0.22) {
      col.copy(cBase).lerp(cPrimary, u / 0.22);
    } else if (u < 0.56) {
      const t = (u - 0.22) / 0.34;
      col.copy(cPrimary);
      col.lerp(cLight, Math.pow(t, 3) * 0.28);
    } else if (u < 0.80) {
      const t = (u - 0.56) / 0.24;
      col.copy(cLight);
      if (t < 0.12) col.lerp(cPrimary, (1 - t / 0.12) * 0.2);
      if (t > 0.88) col.lerp(cTip, ((t - 0.88) / 0.12) * 0.3);
    } else {
      const t = (u - 0.80) / 0.20;
      col.copy(cTip).lerp(cBase, Math.min(1, t * 0.4));
    }

    if (Math.abs(v) > 0.80) {
      col.lerp(cTip, 0.82);
    } else if (Math.abs(v) < 0.08 && u > 0.12 && u < 0.90) {
      col.lerp(cLight, 0.55);
    } else if (Math.abs(u - 0.56) < 0.025 || Math.abs(u - 0.80) < 0.025) {
      col.multiplyScalar(0.5);
    }

    colAttr.setXYZ(i, col.r, col.g, col.b);
  });
  colAttr.needsUpdate = true;
}

export type RoboticWingFeatherKind = 'lead' | 'cov' | 'mid' | 'sec' | 'prim';

/**
 * Paints individual wing feathers to match the crisp robotic reference owl:
 * dark navy seam borders outlining every single feather, metallic blue/body shafts,
 * bright silver-white/ice-blue tips & scalloped edges (no muddy yellow tips!).
 */
export function paintRoboticWingFeather(
  geometry: THREE.BufferGeometry,
  kind: RoboticWingFeatherKind,
  colors: { dark: number; primary: number; mid: number; lightTip: number; isNatural: boolean }
): void {
  const cDark = new THREE.Color(colors.dark);
  const cPrimary = new THREE.Color(colors.primary);
  const cMid = new THREE.Color(colors.mid);
  const cLight = new THREE.Color(colors.lightTip);

  const colAttr = geometry.attributes.color as THREE.BufferAttribute;
  const uvs = geometry.userData.uv as [number, number][];
  if (!colAttr || !uvs) return;

  uvs.forEach(([u, v], i) => {
    const col = new THREE.Color();
    const av = Math.abs(v);

    if (kind === 'lead' || kind === 'cov') {
      // Short scalloped metallic coverts: dark base -> bright blue -> crisp white rounded tip
      if (u < 0.25) {
        col.copy(cDark).lerp(cMid, u / 0.25);
      } else if (u < 0.72) {
        col.copy(cMid).lerp(cPrimary, (u - 0.25) / 0.47);
      } else {
        col.copy(cLight);
        if (u > 0.90) col.lerp(cDark, ((u - 0.90) / 0.10) * 0.65);
      }
      if (av > 0.76) col.lerp(cDark, 0.85);
      else if (av < 0.08 && u > 0.18 && u < 0.82) col.lerp(cLight, 0.42);
    } else if (kind === 'mid') {
      // Middle armored coverts: crisp royal blue plates with silver-white sub-tip and dark outline
      if (u < 0.28) {
        col.copy(cDark).lerp(cPrimary, u / 0.28);
      } else if (u < 0.76) {
        col.copy(cPrimary).lerp(cMid, (u - 0.28) / 0.48);
      } else {
        col.copy(cLight).lerp(cMid, 0.18);
        if (u > 0.91) col.lerp(cDark, ((u - 0.91) / 0.09) * 0.7);
      }
      if (av > 0.78) col.lerp(cDark, 0.84);
      else if (av < 0.08 && u > 0.12 && u < 0.85) col.lerp(cLight, 0.48);
    } else if (kind === 'sec') {
      // Secondary flight blades: dark navy root -> vivid cobalt/body -> crisp ice-white tip band -> dark tip rim
      if (u < 0.18) {
        col.copy(cDark).lerp(cPrimary, u / 0.18);
      } else if (u < 0.74) {
        const t = (u - 0.18) / 0.56;
        col.copy(cPrimary).lerp(cMid, t * 0.85);
      } else if (u < 0.92) {
        const t = (u - 0.74) / 0.18;
        col.copy(cLight).lerp(cMid, Math.max(0, 0.18 - t * 0.18));
      } else {
        col.copy(cDark).lerp(cPrimary, 0.18);
      }
      // Subtle metallic micro-step panel seam right before the white tip band
      if (Math.abs(u - 0.74) < 0.025) col.multiplyScalar(0.58);
      if (av > 0.80) col.lerp(cDark, 0.88);
      else if (av < 0.08 && u > 0.10 && u < 0.90) col.lerp(cLight, 0.52);
    } else {
      // Outer primary flight blades: dark slate root -> metallic blue -> dramatic crisp white/silver outer blades
      if (u < 0.22) {
        col.copy(cDark).lerp(cPrimary, u / 0.22);
      } else if (u < 0.62) {
        col.copy(cPrimary).lerp(cMid, (u - 0.22) / 0.40);
      } else if (u < 0.90) {
        const t = (u - 0.62) / 0.28;
        col.copy(cMid).lerp(cLight, Math.min(1, t * 1.45));
      } else {
        col.copy(cLight).lerp(cDark, ((u - 0.90) / 0.10) * 0.55);
      }
      if (av > 0.80) col.lerp(cDark, 0.86);
      else if (av < 0.08 && u > 0.08 && u < 0.92) col.lerp(cLight, 0.58);
    }

    if (colors.isNatural && u > 0.2 && u < 0.86 && Math.sin(u * 26) > 0.55) {
      col.multiplyScalar(0.76);
    }

    colAttr.setXYZ(i, col.r, col.g, col.b);
  });
  colAttr.needsUpdate = true;
}

/**
 * Builds the 1:1 surface-projected, full-coverage metallic robotic dorsal carapace,
 * full shingled head crown armor, circular wing servo hinge joints, and armored wing spars.
 */
export function createOwlDorsalArmor(config: OwlDorsalArmorConfig): OwlDorsalArmorHandle {
  const {
    bodyRadius,
    headRadius,
    spinePlateCount = 7,
    widthScale = 1.0,
    includeRivets = true,
  } = config;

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

  // Core robotic armor materials (synced live via updateColors)
  const seamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f192c,
      metalness: 0.56,
      roughness: 0.42,
    })
  );
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e60b0,
      metalness: 0.62,
      roughness: 0.28,
    })
  );
  const midBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b8cd9,
      metalness: 0.54,
      roughness: 0.26,
    })
  );
  const highlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      metalness: 0.36,
      roughness: 0.26,
    })
  );
  const rivetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xaac4de,
      metalness: 0.78,
      roughness: 0.22,
    })
  );
  const coreGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8ff4ff,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.05,
      metalness: 0.2,
      roughness: 0.2,
    })
  );

  const bodyArmorGroup = new THREE.Group();
  bodyArmorGroup.name = 'owl-dorsal-carapace';
  const headArmorGroup = new THREE.Group();
  headArmorGroup.name = 'owl-crown-armor';

  // Helper to stamp a solid surface-projected layered armor plate (dark seam bezel + main plate + bright chevron cap)
  const addProjectedLayeredPlate = (
    parent: THREE.Object3D,
    radii: EllipsoidRadii,
    opts: {
      latCenter: number;
      latHalf: number;
      zCenter: number;
      zHalf: number;
      baseOffset: number;
      thickness: number;
      shingleLift?: number;
      chevronPoint?: number;
      tailStretch?: number;
      frontRound?: number;
      outerMat: THREE.Material;
      innerMat: THREE.Material | null;
      rivets?: boolean;
      uSegs?: number;
      vSegs?: number;
    }
  ) => {
    const seamPadLat = opts.latHalf * 0.11 + 0.035;
    const seamPadZ = opts.zHalf * 0.10 + 0.018;

    // 1. Dark beveled outer border/seam frame seated tightly underneath
    const seamGeo = trackGeo(
      createProjectedPlateGeometry({
        radii,
        latCenter: opts.latCenter,
        latHalf: opts.latHalf + seamPadLat,
        zCenter: opts.zCenter,
        zHalf: opts.zHalf + seamPadZ,
        baseOffset: opts.baseOffset,
        thickness: opts.thickness * 0.85,
        shingleLift: opts.shingleLift ?? 0.016,
        chevronPoint: opts.chevronPoint ?? 0.42,
        tailStretch: opts.tailStretch ?? 0.22,
        frontRound: opts.frontRound ?? 0.16,
        uSegs: opts.uSegs ?? 8,
        vSegs: opts.vSegs ?? 6,
      })
    );
    parent.add(new THREE.Mesh(seamGeo, seamMat));

    // 2. Main metallic colored armor plate
    const mainGeo = trackGeo(
      createProjectedPlateGeometry({
        radii,
        latCenter: opts.latCenter,
        latHalf: opts.latHalf,
        zCenter: opts.zCenter,
        zHalf: opts.zHalf,
        baseOffset: opts.baseOffset + opts.thickness * 0.45,
        thickness: opts.thickness * 0.9,
        shingleLift: opts.shingleLift ?? 0.016,
        chevronPoint: opts.chevronPoint ?? 0.42,
        tailStretch: opts.tailStretch ?? 0.22,
        frontRound: opts.frontRound ?? 0.16,
        uSegs: opts.uSegs ?? 8,
        vSegs: opts.vSegs ?? 6,
      })
    );
    parent.add(new THREE.Mesh(mainGeo, opts.outerMat));

    // 3. Raised bright silver-white/ice-blue central chevron shield
    if (opts.innerMat) {
      const innerGeo = trackGeo(
        createProjectedPlateGeometry({
          radii,
          latCenter: opts.latCenter,
          latHalf: opts.latHalf * 0.72,
          zCenter: opts.zCenter - opts.zHalf * 0.05,
          zHalf: opts.zHalf * 0.72,
          baseOffset: opts.baseOffset + opts.thickness * 1.1,
          thickness: opts.thickness * 0.65,
          shingleLift: (opts.shingleLift ?? 0.016) * 0.95,
          chevronPoint: (opts.chevronPoint ?? 0.42) + 0.08,
          tailStretch: (opts.tailStretch ?? 0.22) + 0.04,
          frontRound: opts.frontRound ?? 0.16,
          uSegs: 6,
          vSegs: 5,
        })
      );
      parent.add(new THREE.Mesh(innerGeo, opts.innerMat));
    }

    // 4. Optional paired metallic rivets near leading shoulders
    if (opts.rivets) {
      const rGeo = trackGeo(new THREE.SphereGeometry(0.014, 8, 6));
      for (const s of [-1, 1] as const) {
        const { pos, nor } = sampleEllipsoid(
          radii,
          opts.latCenter + s * opts.latHalf * 0.56,
          opts.zCenter + opts.zHalf * 0.28
        );
        const rv = new THREE.Mesh(rGeo, rivetMat);
        rv.position.copy(pos).addScaledVector(nor, opts.baseOffset + opts.thickness * 1.55);
        parent.add(rv);
      }
    }
  };

  // ==================== 1. FULL TORSO CARAPACE: 3-COLUMN SHINGLED ARMOR ====================
  // Dark armored dorsal base shell tucked right at +0.008 so ZERO bright ball ever peeks between seams!
  const backingGeo = trackGeo(
    createProjectedPlateGeometry({
      radii: bodyRadius,
      latCenter: 0,
      latHalf: Math.PI * 0.52,
      zCenter: -0.08,
      zHalf: 0.84,
      baseOffset: 0.006,
      thickness: 0.012,
      shingleLift: 0,
      chevronPoint: 0.15,
      tailStretch: 0.04,
      frontRound: 0.05,
      uSegs: 16,
      vSegs: 12,
    })
  );
  bodyArmorGroup.add(new THREE.Mesh(backingGeo, seamMat));

  // Broad Neck Mantle Collar bridging head seamlessly to shoulders
  addProjectedLayeredPlate(bodyArmorGroup, bodyRadius, {
    latCenter: 0,
    latHalf: 0.72 * widthScale,
    zCenter: 0.62,
    zHalf: 0.19,
    baseOffset: 0.022,
    thickness: 0.024,
    shingleLift: 0.022,
    chevronPoint: 0.36,
    tailStretch: 0.24,
    frontRound: 0.18,
    outerMat: primaryMat,
    innerMat: highlightMat,
    rivets: includeRivets,
  });

  // Central Spine Column (overlapping chevron shields marching neck -> tail, ~48% overlap!)
  const spineZStart = 0.44;
  const spineZEnd = -0.78;
  for (let i = 0; i < spinePlateCount; i++) {
    const t = spinePlateCount > 1 ? i / (spinePlateCount - 1) : 0;
    const zCenter = THREE.MathUtils.lerp(spineZStart, spineZEnd, t);
    const latHalf = THREE.MathUtils.lerp(0.62, 0.38, Math.pow(t, 0.85)) * widthScale;
    const zHalf = THREE.MathUtils.lerp(0.185, 0.145, t);
    const stepOffset = 0.018 + (spinePlateCount - 1 - i) * 0.003;

    // Alternating bright white & metallic blue layered plates framed in dark seams (1:1 reference rhythm!)
    const isLightHero = i % 2 === 0;
    addProjectedLayeredPlate(bodyArmorGroup, bodyRadius, {
      latCenter: 0,
      latHalf,
      zCenter,
      zHalf,
      baseOffset: stepOffset,
      thickness: 0.024,
      shingleLift: 0.022,
      chevronPoint: 0.48,
      tailStretch: 0.30,
      frontRound: 0.18,
      outerMat: isLightHero ? midBlueMat : primaryMat,
      innerMat: highlightMat,
      rivets: includeRivets && i <= 1,
    });
  }

  // Left & Right Scapular / Flank Columns (covering 100% of sides down to wing roots & lower flank!)
  const flankCount = 6;
  const flankZStart = 0.50;
  const flankZEnd = -0.70;
  for (let i = 0; i < flankCount; i++) {
    const t = flankCount > 1 ? i / (flankCount - 1) : 0;
    const zCenter = THREE.MathUtils.lerp(flankZStart, flankZEnd, t);
    const latCenterAbs = THREE.MathUtils.lerp(0.96, 0.78, t);
    const latHalf = THREE.MathUtils.lerp(0.46, 0.36, t);
    const zHalf = THREE.MathUtils.lerp(0.20, 0.155, t);
    const stepOffset = 0.012 + (flankCount - 1 - i) * 0.0025;

    for (const s of [-1, 1] as const) {
      addProjectedLayeredPlate(bodyArmorGroup, bodyRadius, {
        latCenter: s * latCenterAbs,
        latHalf,
        zCenter,
        zHalf,
        baseOffset: stepOffset,
        thickness: 0.021,
        shingleLift: 0.018,
        chevronPoint: 0.44,
        tailStretch: 0.24,
        frontRound: 0.16,
        outerMat: i % 2 === 0 ? primaryMat : midBlueMat,
        innerMat: i % 2 === 0 ? highlightMat : primaryMat,
      });
    }
  }

  // Extra tail-root fan cover plate smoothing spine -> tail blade transition
  addProjectedLayeredPlate(bodyArmorGroup, bodyRadius, {
    latCenter: 0,
    latHalf: 0.64 * widthScale,
    zCenter: -0.86,
    zHalf: 0.13,
    baseOffset: 0.018,
    thickness: 0.020,
    shingleLift: 0.016,
    chevronPoint: 0.30,
    tailStretch: 0.18,
    frontRound: 0.12,
    outerMat: primaryMat,
    innerMat: midBlueMat,
  });

  // ==================== 2. FULL SHINGLED HEAD CROWN & BACK-OF-HEAD ARMOR ====================
  // Dark armored cap shell over the dorsal & rear hemisphere of the head (zero bare ball showing!)
  const headBackingGeo = trackGeo(
    createProjectedPlateGeometry({
      radii: headRadius,
      latCenter: 0,
      latHalf: Math.PI * 0.50,
      zCenter: -0.28,
      zHalf: 0.66,
      baseOffset: 0.005,
      thickness: 0.010,
      shingleLift: 0,
      chevronPoint: 0.12,
      tailStretch: 0.04,
      frontRound: 0.08,
      uSegs: 14,
      vSegs: 10,
    })
  );
  headArmorGroup.add(new THREE.Mesh(headBackingGeo, seamMat));

  // 5 staggered overlapping rows of blue/white metallic crown plates sweeping crown -> nape
  const crownRows = [
    { z: 0.28, zHalf: 0.18, latSpread: 0.52, count: 3, light: true },
    { z: 0.06, zHalf: 0.19, latSpread: 0.78, count: 4, light: false },
    { z: -0.18, zHalf: 0.19, latSpread: 0.90, count: 5, light: true },
    { z: -0.44, zHalf: 0.19, latSpread: 0.84, count: 4, light: false },
    { z: -0.68, zHalf: 0.17, latSpread: 0.68, count: 3, light: true },
  ];

  crownRows.forEach((row, rIdx) => {
    const stepOffset = 0.014 + (crownRows.length - 1 - rIdx) * 0.0025;
    for (let k = 0; k < row.count; k++) {
      const frac = row.count === 1 ? 0 : (k / (row.count - 1)) * 2 - 1;
      const latCenter = frac * row.latSpread;
      const latHalf = (row.latSpread / Math.max(1, row.count - 1)) * 0.72 + 0.14;
      addProjectedLayeredPlate(headArmorGroup, headRadius, {
        latCenter,
        latHalf,
        zCenter: row.z,
        zHalf: row.zHalf,
        baseOffset: stepOffset,
        thickness: 0.016,
        shingleLift: 0.014,
        chevronPoint: 0.42,
        tailStretch: 0.22,
        frontRound: 0.18,
        outerMat: row.light ? midBlueMat : primaryMat,
        innerMat: row.light ? highlightMat : midBlueMat,
        uSegs: 6,
        vSegs: 5,
      });
    }
  });

  // Crisp armored collar rim neatly framing the rear neck junction
  const collarGeo = trackGeo(
    new THREE.TorusGeometry(headRadius.rx * 0.96, 0.024, 8, 28, Math.PI * 1.15)
  );
  const collar = new THREE.Mesh(collarGeo, seamMat);
  collar.position.set(0, -headRadius.ry * 0.10, -headRadius.rz * 0.22);
  collar.rotation.set(Math.PI * 0.5 + 0.18, 0, Math.PI * -0.075);
  headArmorGroup.add(collar);

  // ==================== 3. REUSABLE WING SERVO HINGES & ARMORED SPARS ====================
  const createWingHingeJoint = (radius = 0.082, depth = 0.056): THREE.Group => {
    const joint = new THREE.Group();
    joint.name = 'owl-wing-servo-joint';

    const outerGeo = trackGeo(new THREE.CylinderGeometry(radius, radius * 1.05, depth, 18));
    const outer = new THREE.Mesh(outerGeo, seamMat);
    outer.position.y = depth * 0.5;
    joint.add(outer);

    const ringGeo = trackGeo(new THREE.TorusGeometry(radius * 0.78, radius * 0.14, 8, 20));
    const ring = new THREE.Mesh(ringGeo, rivetMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = depth * 0.96;
    joint.add(ring);

    const capGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.56, radius * 0.62, depth * 0.26, 14));
    const cap = new THREE.Mesh(capGeo, primaryMat);
    cap.position.y = depth * 1.02;
    joint.add(cap);

    const dotGeo = trackGeo(new THREE.SphereGeometry(radius * 0.28, 10, 8));
    const dot = new THREE.Mesh(dotGeo, coreGlowMat);
    dot.scale.y = 0.45;
    dot.position.y = depth * 1.15;
    joint.add(dot);

    return joint;
  };

  const createWingSparSegment = (length: number, radius = 0.056): THREE.Group => {
    const spar = new THREE.Group();
    spar.name = 'owl-wing-spar';

    const barGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.88, radius, length, 10));
    barGeo.rotateZ(Math.PI * 0.5);
    const bar = new THREE.Mesh(barGeo, seamMat);
    bar.position.set(length * 0.5, 0.025, 0.045);
    spar.add(bar);

    const stripGeo = trackGeo(new THREE.BoxGeometry(length * 0.92, radius * 0.42, radius * 1.05));
    const strip = new THREE.Mesh(stripGeo, midBlueMat);
    strip.position.set(length * 0.5, 0.068, 0.045);
    spar.add(strip);

    return spar;
  };

  // ==================== 4. LIVE PALETTE & THEME SYNC ====================
  const updateColors = (palette: OwlDorsalArmorColors, isNatural: boolean) => {
    if (isNatural) {
      seamMat.color.setHex(0x2c1e13);
      primaryMat.color.setHex(0x6b4e34);
      midBlueMat.color.setHex(0x8c6b49);
      highlightMat.color.setHex(0xefe4cc);
      rivetMat.color.setHex(0xb89668);
      coreGlowMat.color.setHex(0xffe4a0);
      coreGlowMat.emissive.setHex(0xd97706);
      seamMat.metalness = 0.28;
      primaryMat.metalness = 0.26;
      midBlueMat.metalness = 0.24;
      highlightMat.metalness = 0.16;
      return;
    }

    seamMat.color.setHex(darkenHex(palette.body, 0.26));
    primaryMat.color.set(palette.body);
    midBlueMat.color.setHex(mixHex(palette.body, palette.wingtips, 0.36));
    highlightMat.color.setHex(mixHex(palette.wingtips, '#ffffff', 0.72));
    rivetMat.color.setHex(mixHex(palette.accent, '#e2e8f0', 0.52));
    coreGlowMat.color.setHex(mixHex(palette.coreGlow, '#ffffff', 0.28));
    coreGlowMat.emissive.set(palette.coreGlow);
    seamMat.metalness = 0.56;
    primaryMat.metalness = 0.62;
    midBlueMat.metalness = 0.54;
    highlightMat.metalness = 0.36;
  };

  const setThemeLighting = (mode: 'light' | 'dark' | 'halloween') => {
    const isDark = mode !== 'light';
    coreGlowMat.emissiveIntensity = isDark ? 1.35 : 0.95;
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return {
    bodyArmorGroup,
    headArmorGroup,
    seamMat,
    primaryMat,
    midBlueMat,
    highlightMat,
    createWingHingeJoint,
    createWingSparSegment,
    updateColors,
    setThemeLighting,
    dispose,
  };
}
