import * as THREE from 'three';
import {
  SKY_BRIDGES,
  SKY_ISLANDS,
  SKY_ISLAND_MAP,
  type SkyIslandNode,
} from '../data/skyAcademyMap';
import type { ActiveThemePalette } from '../../../shared/theme/readThemePalette';

export interface AeroChampArchipelagoHandle {
  oceanTex: THREE.CanvasTexture;
  oceanMat: THREE.MeshStandardMaterial;
  spinningTurbines: THREE.Group[];
  waterfallMats: THREE.MeshStandardMaterial[];
  waterfallTex: THREE.CanvasTexture;
  driftingClouds: { mesh: THREE.Group; baseY: number; phase: number; speed: number }[];
  foamRings: THREE.Mesh[];
  lighthouseBeams: THREE.Group[];
  applyTheme: (palette: ActiveThemePalette) => void;
  update: (t: number, dt: number) => void;
  dispose: () => void;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx);
  return new THREE.CanvasTexture(c);
}

function seededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function pointInPoly2D(
  px: number,
  pz: number,
  poly: [number, number][]
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[j];
    if (az > pz !== bz > pz && px < ((bx - ax) * (pz - az)) / (bz - az) + ax) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Builds the vibrant Aero Champ coastal archipelago around all 12 Skill Academy
 * quest islands (`SKY_ISLANDS`), plus 3 scenic islets, bridges, roads, skyscrapers,
 * cloud server blocks, solar panels, geodesic bio-domes, wind turbines, waterfall,
 * piers, instanced low-poly trees, drifting sky clouds, and wave-textured satin ocean.
 */
export function buildAeroChampArchipelago(
  scene: THREE.Scene,
  initialPalette: ActiveThemePalette
): AeroChampArchipelagoHandle {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.CanvasTexture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.CanvasTexture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const PI = Math.PI;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // Shared unit geometries
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cylGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 20));
  const ballGeo = trackGeo(new THREE.SphereGeometry(1, 18, 12));
  const hemiGeo = trackGeo(new THREE.SphereGeometry(1, 24, 12, 0, PI * 2, 0, PI / 2));
  const wireDomeGeo = trackGeo(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI / 2))
  );

  // Shared materials (Aero Champ crisp coastal palette + theme-adaptive hooks)
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.88 }));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9c6b8, roughness: 0.78 }));
  const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb9b49c, roughness: 0.85 }));
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7ea25c, roughness: 0.88, metalness: 0.02 })
  );
  const shoalMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x58c3c4,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x58646f,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd5dde2, roughness: 0.58, metalness: 0.14 })
  );
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8fa0ad, roughness: 0.65, metalness: 0.25 })
  );
  const serverMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4b5c, roughness: 0.5, metalness: 0.45 })
  );
  const serverGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5fe0ff,
      emissive: 0x1aa0c0,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );
  const panelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c3f78,
      metalness: 0.62,
      roughness: 0.28,
      emissive: 0x0c2d5c,
      emissiveIntensity: 0.18,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9fe0f2,
      transparent: true,
      opacity: 0.56,
      roughness: 0.14,
      metalness: 0.28,
    })
  );
  const wireLineMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xeefaff, transparent: true, opacity: 0.9 })
  );
  const puffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x667788,
      emissiveIntensity: 0.18,
      roughness: 1,
      transparent: true,
      opacity: 0.92,
    })
  );
  const treeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4f8a45, flatShading: true, roughness: 0.9 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
      metalness: 0.65,
      roughness: 0.3,
    })
  );
  const beaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // 3 Window-Textured Skyscraper Palettes (Aero Champ!)
  const windowMats = [
    ['#dfe8ee', '#5c8fb5'],
    ['#7fb4d8', '#2c5f8c'],
    ['#c99f78', '#5a4a45'],
  ].map(([wall, pane]) => {
    const tex = trackTex(
      makeCanvasTex(64, 128, (g) => {
        g.fillStyle = wall;
        g.fillRect(0, 0, 64, 128);
        g.fillStyle = pane;
        for (let y = 6; y < 124; y += 12) {
          for (let x = 4; x < 60; x += 12) {
            g.fillRect(x, y, 9, 8);
          }
        }
      })
    );
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        roughness: 0.44,
        metalness: 0.2,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.08,
      })
    );
  });

  // Scrolling Wave-Textured Satin Ocean (soft matte roughness = zero blinding glare!)
  const oceanTex = trackTex(
    makeCanvasTex(256, 256, (g) => {
      g.fillStyle = '#3f86a8';
      g.fillRect(0, 0, 256, 256);
      const r = seededRand(42);
      for (let i = 0; i < 920; i++) {
        g.fillStyle = i % 2 ? 'rgba(95,163,192,0.34)' : 'rgba(45,111,148,0.32)';
        g.fillRect(r() * 256, r() * 256, 4 + r() * 14, 1.7);
      }
    })
  );
  oceanTex.wrapS = oceanTex.wrapT = THREE.RepeatWrapping;
  oceanTex.repeat.set(30, 30);

  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: oceanTex,
      roughness: 0.78,
      metalness: 0.05,
      emissive: 0x0b4c78,
      emissiveIntensity: 0.14,
    })
  );
  const seaMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(920, 920)), oceanMat);
  seaMesh.rotation.x = -PI / 2;
  seaMesh.position.y = 0;
  seaMesh.receiveShadow = true;
  scene.add(seaMesh);

  // Waterfall scrolling texture
  const waterfallTex = trackTex(
    makeCanvasTex(128, 256, (g) => {
      g.fillStyle = '#7dd3fc';
      g.fillRect(0, 0, 128, 256);
      const r = seededRand(99);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(186,230,253,0.45)';
        g.fillRect(r() * 124, r() * 256, 3 + r() * 6, 18 + r() * 34);
      }
    })
  );
  waterfallTex.wrapS = waterfallTex.wrapT = THREE.RepeatWrapping;
  waterfallTex.repeat.set(1, 2);

  const spinningTurbines: THREE.Group[] = [];
  const waterfallMats: THREE.MeshStandardMaterial[] = [];
  const driftingClouds: AeroChampArchipelagoHandle['driftingClouds'] = [];
  const foamRings: THREE.Mesh[] = [];
  const lighthouseBeams: THREE.Group[] = [];

  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material | THREE.Material[],
    p: THREE.Vector3,
    sx = 1,
    sy = sx,
    sz = sx,
    par: THREE.Object3D = scene
  ) => {
    const o = new THREE.Mesh(g, m);
    o.position.copy(p);
    o.scale.set(sx, sy, sz);
    o.castShadow = false;
    o.receiveShadow = true;
    par.add(o);
    return o;
  };

  const addBeam = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
    const d = b.clone().sub(a);
    const len = Math.max(0.01, d.length());
    const o = add(cylGeo, m, a.clone().add(b).multiplyScalar(0.5), r, len, r);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return o;
  };

  const addCloud = (p: THREE.Vector3, s: number, par: THREE.Object3D = scene) => {
    const g = new THREE.Group();
    g.position.copy(p);
    par.add(g);
    const offsets: [number, number, number][] = [
      [-1, 0, 0.7],
      [0, 0.35, 1],
      [1, 0.05, 0.75],
      [0.3, -0.05, 0.9],
      [-0.45, 0, 0.85],
    ];
    offsets.forEach(([x, y, r], i) => {
      add(ballGeo, puffMat, V(x * s, y * s, ((i % 2) - 0.5) * s * 0.5), r * s, r * s * 0.8, r * s, g);
    });
    return g;
  };

  const addBuilding = (
    wx: number,
    deckY: number,
    wz: number,
    w: number,
    h: number,
    paletteIdx = 0,
    isRound = false
  ) => {
    const m = windowMats[paletteIdx % windowMats.length];
    const base = V(wx, deckY + 0.14, wz);
    add(
      isRound ? cylGeo : boxGeo,
      m,
      V(base.x, base.y + h / 2, base.z),
      isRound ? w / 2 : w,
      h,
      isRound ? w / 2 : w * 0.84
    );
    add(
      isRound ? cylGeo : boxGeo,
      deckMat,
      V(base.x, base.y + h + 0.18, base.z),
      isRound ? w * 0.56 : w * 1.08,
      0.34,
      isRound ? w * 0.56 : w * 0.9
    );
    add(
      boxGeo,
      acUnitMat,
      V(base.x, base.y + h + 0.62, base.z),
      w * 0.28,
      0.56,
      w * 0.28
    );
  };

  const addCloudServer = (wx: number, deckY: number, wz: number, s = 1) => {
    const base = V(wx, deckY + 0.14, wz);
    add(boxGeo, serverMat, V(base.x, base.y + 1.35 * s, base.z), 2.5 * s, 2.7 * s, 2.0 * s);
    for (let i = 1; i < 4; i++) {
      add(
        boxGeo,
        serverGlowMat,
        V(base.x, base.y + i * 0.68 * s, base.z),
        2.58 * s,
        0.13 * s,
        2.08 * s
      );
    }
    addCloud(V(base.x, base.y + 3.45 * s, base.z), 1.15 * s);
  };

  const addSolarPanel = (wx: number, deckY: number, wz: number, s = 1, rotY = 0.5) => {
    const o = add(boxGeo, panelMat, V(wx, deckY + 0.68, wz), 1.85 * s, 0.1, 1.35 * s);
    o.rotation.order = 'YXZ';
    o.rotation.set(0.42, rotY, 0);
    addBeam(V(wx, deckY + 0.08, wz), V(wx, deckY + 0.65, wz), 0.09 * s, acUnitMat);
  };

  const addBioDome = (wx: number, deckY: number, wz: number, r: number) => {
    const base = V(wx, deckY + 0.14, wz);
    add(cylGeo, deckMat, V(base.x, base.y + 0.36, base.z), r * 1.1, 0.72, r * 1.1);
    add(hemiGeo, glassMat, V(base.x, base.y + 0.7, base.z), r);
    const wire = new THREE.LineSegments(wireDomeGeo, wireLineMat);
    wire.position.set(base.x, base.y + 0.7, base.z);
    wire.scale.setScalar(r * 1.015);
    scene.add(wire);
  };

  const addWindTurbine = (wx: number, deckY: number, wz: number, h = 6.2) => {
    const base = V(wx, deckY + 0.12, wz);
    const top = V(wx, base.y + h, wz);
    addBeam(base, top, 0.2, deckMat);
    const hub = new THREE.Group();
    hub.position.copy(top);
    scene.add(hub);
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Group();
      b.rotation.z = (i * PI * 2) / 3;
      hub.add(b);
      add(boxGeo, puffMat, V(0, 1.4, 0.24), 0.24, 2.7, 0.08, b);
    }
    spinningTurbines.push(hub);
  };

  const addPier = (wx: number, wz: number, angle: number, len = 6.2) => {
    const p = V(wx, 0.78, wz);
    const pier = add(boxGeo, deckMat, p, 1.9, 0.38, len);
    pier.rotation.y = angle;
    const fx = Math.sin(angle);
    const fz = Math.cos(angle);
    [-len * 0.35, len * 0.35].forEach((d) => {
      addBeam(V(wx + fx * d, 0, wz + fz * d), V(wx + fx * d, 0.75, wz + fz * d), 0.22, rockMat);
    });
  };

  const buildExtrudedSlab = (
    worldPts: [number, number][],
    cx: number,
    cz: number,
    grow: number,
    y0: number,
    h: number,
    topMat: THREE.Material,
    sideMat: THREE.Material
  ) => {
    const shape = new THREE.Shape(
      worldPts.map(
        ([px, pz]) =>
          new THREE.Vector2(cx + (px - cx) * grow, -(cz + (pz - cz) * grow))
      )
    );
    const g = trackGeo(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }));
    g.rotateX(-PI / 2);
    const mesh = new THREE.Mesh(g, [topMat, sideMat]);
    mesh.position.set(0, y0, 0);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  const treeSpots: THREE.Vector3[] = [];
  const rng = seededRand(1337);

  // Build all 12 rich Aero Champ coastal city islands!
  const buildIsland = (island: SkyIslandNode) => {
    const [ix, deckY, iz] = island.position;
    const R = island.islandRadius;
    const worldPts: [number, number][] = island.coastShape.map(([dx, dz]) => [
      ix + dx * R,
      iz + dz * R,
    ]);

    // Multi-tier slabs with crisp vertical separation (ZERO z-fighting!)
    const shoal = buildExtrudedSlab(worldPts, ix, iz, 1.13, 0.02, 0.05, shoalMat, shoalMat);
    foamRings.push(shoal);
    buildExtrudedSlab(worldPts, ix, iz, 1.045, 0, 0.68, sandMat, rockMat);
    buildExtrudedSlab(worldPts, ix, iz, 1.0, 0, deckY, stoneMat, rockMat);
    buildExtrudedSlab(worldPts, ix, iz, 0.93, deckY + 0.05, 0.14, grassMat, grassMat);

    // Subtle looping coastal road inside each island
    const roadPts = [
      V(ix - R * 0.56, deckY + 0.22, iz + R * 0.24),
      V(ix - R * 0.18, deckY + 0.22, iz - R * 0.36),
      V(ix + R * 0.34, deckY + 0.22, iz - R * 0.16),
      V(ix + R * 0.52, deckY + 0.22, iz + R * 0.34),
    ];
    const roadCurve = new THREE.CatmullRomCurve3(roadPts);
    const roadSegs = 22;
    const rSamples = roadCurve.getSpacedPoints(roadSegs);
    for (let i = 0; i < roadSegs; i++) {
      const a = rSamples[i];
      const b = rSamples[i + 1];
      const segLen = a.distanceTo(b);
      const seg = add(boxGeo, roadMat, a.clone().add(b).multiplyScalar(0.5), 1.05, 0.1, segLen * 1.08);
      seg.lookAt(b);
    }

    // Reserve quest landing plaza clear of trees
    const plazaX = ix + island.perchOffset[0];
    const plazaZ = iz + island.perchOffset[2];
    const keepClear: [number, number, number][] = [
      [plazaX, plazaZ, 3.8],
      [ix, iz, 2.2],
    ];

    // Unique Aero Champ architectural landmarks per island!
    switch (island.archStyle) {
      case 'cloud_nest_harbor': {
        addBuilding(ix - 4.2, deckY, iz - 2.6, 2.4, 5.2, 0);
        addBuilding(ix - 1.6, deckY, iz - 4.4, 2.2, 6.6, 0, true);
        addBuilding(ix - 4.8, deckY, iz + 1.8, 2.1, 3.6, 2);
        addCloudServer(ix + 1.4, deckY, iz - 3.6, 0.95);
        addPier(ix - R * 0.98, iz + R * 0.22, -PI * 0.48, 5.8);
        addPier(ix - R * 0.32, iz + R * 0.98, 0.15, 5.2);
        keepClear.push([ix - 3.5, iz - 2.8, 4.4], [ix + 1.4, iz - 3.6, 2.6]);
        break;
      }
      case 'cloud_data_plaza': {
        addCloudServer(ix - 3.6, deckY, iz - 2.6, 1.05);
        addCloudServer(ix - 0.6, deckY, iz - 4.2, 0.92);
        addCloudServer(ix + 3.2, deckY, iz - 2.4, 0.9);
        addSolarPanel(ix - 3.8, deckY, iz + 2.8, 1.0, 0.45);
        addSolarPanel(ix - 1.4, deckY, iz + 3.8, 1.0, 0.45);
        addSolarPanel(ix + 1.0, deckY, iz + 4.4, 0.95, 0.45);
        keepClear.push([ix - 1.2, iz - 3.2, 4.2], [ix - 1.4, iz + 3.4, 3.6]);
        break;
      }
      case 'botanical_canal': {
        addBioDome(ix - 2.8, deckY, iz - 1.8, 2.8);
        addBioDome(ix + 2.6, deckY, iz - 3.4, 1.9);
        addBuilding(ix - 3.6, deckY, iz + 2.8, 2.0, 3.4, 2);
        addSolarPanel(ix + 2.6, deckY, iz + 3.0, 0.95, -0.4);
        keepClear.push([ix - 2.8, iz - 1.8, 3.6], [ix + 2.6, iz - 3.4, 2.6]);
        break;
      }
      case 'acoustic_cove': {
        addBuilding(ix - 3.2, deckY, iz - 2.4, 2.3, 4.8, 1, true);
        addBuilding(ix + 2.4, deckY, iz - 3.0, 2.1, 3.8, 0);
        // Spinning coastal lighthouse
        const lhX = ix + 4.2;
        const lhZ = iz + 2.4;
        add(cylGeo, deckMat, V(lhX, deckY + 2.6, lhZ), 0.95, 5.2, 0.95);
        add(cylGeo, serverGlowMat, V(lhX, deckY + 5.2, lhZ), 0.72, 0.9, 0.72);
        const beamGroup = new THREE.Group();
        beamGroup.position.set(lhX, deckY + 5.2, lhZ);
        const cone = add(
          trackGeo(new THREE.ConeGeometry(1.4, 6.5, 16, 1, true)),
          beaconMat,
          V(3.2, 0, 0),
          1,
          1,
          1,
          beamGroup
        );
        cone.rotation.z = PI * 0.5;
        scene.add(beamGroup);
        lighthouseBeams.push(beamGroup);
        addPier(ix + R * 0.92, iz + R * 0.25, PI * 0.45, 5.4);
        keepClear.push([lhX, lhZ, 2.5], [ix - 3.2, iz - 2.4, 3.2]);
        break;
      }
      case 'biodome_waterfall': {
        addBioDome(ix - 3.0, deckY, iz - 2.0, 3.3);
        addBioDome(ix + 2.9, deckY, iz - 1.6, 2.4);
        addSolarPanel(ix + 3.4, deckY, iz + 3.6, 0.95, 0.6);
        addSolarPanel(ix + 1.0, deckY, iz + 4.5, 0.95, 0.6);
        // Animated waterfall cascading into ocean foam puffs!
        const wfMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xd8f6ff,
            map: waterfallTex,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.32,
            roughness: 0.2,
          })
        );
        waterfallMats.push(wfMat);
        const topP = V(ix - 0.6, deckY + 0.12, iz + R * 0.78);
        const botP = V(ix - 0.6, 0.16, iz + R * 1.18);
        const wfMesh = add(
          boxGeo,
          wfMat,
          topP.clone().add(botP).multiplyScalar(0.5),
          2.6,
          0.26,
          topP.distanceTo(botP)
        );
        wfMesh.lookAt(botP);
        for (let f = 0; f < 10; f++) {
          add(
            ballGeo,
            puffMat,
            V(ix - 2.0 + rng() * 2.8, 0.26, iz + R * 1.12 + rng() * 1.1),
            0.42 + rng() * 0.25
          );
        }
        keepClear.push([ix - 3.0, iz - 2.0, 4.0], [ix + 2.9, iz - 1.6, 3.2]);
        break;
      }
      case 'compass_atoll': {
        addWindTurbine(ix - 3.8, deckY, iz - 2.2, 6.2);
        addBioDome(ix + 1.8, deckY, iz - 3.2, 2.3);
        addSolarPanel(ix - 2.8, deckY, iz + 3.0, 1.0, 0.2);
        addBuilding(ix + 3.2, deckY, iz + 1.8, 2.1, 3.4, 2);
        addPier(ix + R * 0.94, iz - 0.2, PI * 0.5, 5.4);
        keepClear.push([ix + 1.8, iz - 3.2, 3.0], [ix - 3.8, iz - 2.2, 2.4]);
        break;
      }
      case 'wind_telemetry': {
        addWindTurbine(ix - 4.4, deckY, iz - 3.0, 6.8);
        addWindTurbine(ix - 1.2, deckY, iz - 4.8, 5.8);
        addWindTurbine(ix + 2.6, deckY, iz - 3.4, 7.6);
        addWindTurbine(ix + 4.8, deckY, iz - 0.6, 6.4);
        addCloudServer(ix - 2.6, deckY, iz + 2.6, 0.92);
        keepClear.push([ix - 2.6, iz + 2.6, 2.8]);
        break;
      }
      case 'migration_bridge': {
        addBuilding(ix - 3.6, deckY, iz - 2.2, 2.4, 6.2, 1);
        addBuilding(ix - 0.8, deckY, iz - 4.0, 2.2, 4.8, 0);
        addBioDome(ix + 3.2, deckY, iz - 2.0, 2.2);
        addSolarPanel(ix - 3.0, deckY, iz + 3.4, 0.95, 0.3);
        keepClear.push([ix - 3.0, iz - 2.5, 3.8], [ix + 3.2, iz - 2.0, 2.9]);
        break;
      }
      case 'calm_studio': {
        addBioDome(ix - 2.6, deckY, iz - 2.8, 2.5);
        addBuilding(ix + 2.2, deckY, iz - 2.4, 2.6, 4.2, 2);
        addBuilding(ix + 4.2, deckY, iz + 0.8, 2.1, 3.2, 0);
        addWindTurbine(ix - 4.2, deckY, iz + 1.8, 5.8);
        keepClear.push([ix - 2.6, iz - 2.8, 3.2], [ix + 2.2, iz - 2.4, 3.0]);
        break;
      }
      case 'horizon_spire': {
        // Futuristic Sky-Saucer Observation Tower!
        const sx = ix - 2.4;
        const sz = iz - 2.4;
        addBeam(V(sx, deckY, sz), V(sx, deckY + 8.6, sz), 0.48, deckMat);
        add(cylGeo, deckMat, V(sx, deckY + 7.2, sz), 2.8, 0.56, 2.8);
        add(hemiGeo, glassMat, V(sx, deckY + 7.45, sz), 1.95);
        add(cylGeo, serverGlowMat, V(sx, deckY + 6.72, sz), 2.35, 0.28, 2.35);
        addBuilding(ix + 2.8, deckY, iz - 2.8, 2.3, 6.0, 1);
        addBuilding(ix + 4.0, deckY, iz + 0.4, 2.0, 4.2, 1);
        keepClear.push([sx, sz, 3.6], [ix + 2.8, iz - 2.8, 3.0]);
        break;
      }
      case 'vanguard_metropolis': {
        // Dense Aero Champ skyline!
        addBuilding(ix - 4.2, deckY, iz - 2.4, 2.7, 9.8, 1, true);
        addBeam(V(ix - 4.2, deckY + 9.9, iz - 2.4), V(ix - 4.2, deckY + 12.2, iz - 2.4), 0.16, deckMat);
        addBuilding(ix - 1.2, deckY, iz - 4.2, 2.6, 8.2, 1);
        addBeam(V(ix - 1.2, deckY + 8.3, iz - 4.2), V(ix - 1.2, deckY + 10.2, iz - 4.2), 0.15, deckMat);
        addBuilding(ix + 2.6, deckY, iz - 3.6, 2.8, 7.2, 1);
        addBuilding(ix + 4.6, deckY, iz - 0.8, 2.4, 5.4, 0);
        addBuilding(ix - 5.2, deckY, iz + 1.2, 2.4, 4.8, 0);
        addCloudServer(ix - 1.8, deckY, iz + 3.4, 0.92);
        keepClear.push([ix - 1.5, iz - 3.2, 5.0], [ix + 3.2, iz - 2.2, 3.8]);
        break;
      }
      case 'summit_citadel': {
        addBuilding(ix - 3.0, deckY, iz - 2.6, 3.2, 10.6, 1, true);
        add(
          trackGeo(new THREE.TorusGeometry(2.15, 0.18, 10, 32)),
          goldMat,
          V(ix - 3.0, deckY + 10.8, iz - 2.6)
        ).rotation.x = PI * 0.5;
        addBuilding(ix + 1.4, deckY, iz - 3.8, 2.6, 7.8, 1);
        addBuilding(ix + 4.0, deckY, iz - 1.2, 2.5, 5.8, 0);
        addBioDome(ix - 3.8, deckY, iz + 2.8, 2.2);
        keepClear.push([ix - 3.0, iz - 2.6, 4.4], [ix - 3.8, iz + 2.8, 3.0]);
        break;
      }
    }

    // Scatter low-poly instanced trees strictly inside island polygon & away from landmarks
    for (let k = 0; k < 140; k++) {
      const lx = ix + (rng() * 2 - 1) * R * 0.84;
      const lz = iz + (rng() * 2 - 1) * R * 0.84;
      if (!pointInPoly2D(lx, lz, worldPts)) continue;
      if (keepClear.some(([kx, kz, kr]) => Math.hypot(lx - kx, lz - kz) < kr)) continue;
      treeSpots.push(V(lx, deckY + 0.18, lz));
      if (treeSpots.length > 520) break;
    }
  };

  SKY_ISLANDS.forEach(buildIsland);

  // 3 Scenic Rocky Islets for natural open-world coastal depth
  const islets: { x: number; z: number; r: number; h: number }[] = [
    { x: -34, z: 14, r: 4.4, h: 1.5 },
    { x: 42, z: -2, r: 3.8, h: 1.4 },
    { x: -12, z: -20, r: 3.6, h: 1.4 },
  ];
  islets.forEach(({ x, z, r, h }) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2;
      const jitter = 0.82 + rng() * 0.34;
      pts.push([x + Math.cos(a) * r * jitter, z + Math.sin(a) * r * jitter]);
    }
    const shoal = buildExtrudedSlab(pts, x, z, 1.24, 0.02, 0.05, shoalMat, shoalMat);
    foamRings.push(shoal);
    buildExtrudedSlab(pts, x, z, 1.06, 0, 0.55, sandMat, rockMat);
    buildExtrudedSlab(pts, x, z, 1.0, 0, h, stoneMat, rockMat);
    buildExtrudedSlab(pts, x, z, 0.9, h + 0.05, 0.12, grassMat, grassMat);
    for (let t = 0; t < 4; t++) {
      treeSpots.push(V(x + (rng() - 0.5) * r * 0.9, h + 0.18, z + (rng() - 0.5) * r * 0.9));
    }
  });

  // Single-draw-call InstancedMesh low-poly trees!
  if (treeSpots.length > 0) {
    const treeGeo = trackGeo(new THREE.IcosahedronGeometry(0.76, 0));
    const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, treeSpots.length);
    const dummy = new THREE.Object3D();
    treeSpots.forEach((p, i) => {
      const s = 0.58 + rng() * 0.72;
      dummy.position.set(p.x, p.y + 0.56 * s, p.z);
      dummy.scale.setScalar(s);
      dummy.rotation.y = rng() * PI * 2;
      dummy.updateMatrix();
      treeInst.setMatrixAt(i, dummy.matrix);
    });
    treeInst.receiveShadow = true;
    scene.add(treeInst);
  }

  // Aero Champ Suspension, Viaduct & Arch Bridges connecting islands
  SKY_BRIDGES.forEach((br) => {
    const from = SKY_ISLAND_MAP[br.fromModuleId];
    const to = SKY_ISLAND_MAP[br.toModuleId];
    if (!from || !to) return;

    const a = V(from.position[0], from.position[1] + 0.35, from.position[2]);
    const b = V(to.position[0], to.position[1] + 0.35, to.position[2]);
    const dir = b.clone().sub(a);
    const fullDist = dir.length();
    if (fullDist < 1) return;
    dir.normalize();

    const start = a.clone().addScaledVector(dir, from.islandRadius * 0.85);
    const end = b.clone().addScaledVector(dir, -to.islandRadius * 0.85);
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + (br.style === 'suspension' ? 2.6 : 1.6);

    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    const segs = 20;
    const pts = curve.getSpacedPoints(segs);
    for (let i = 0; i < segs; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const seg = add(
        boxGeo,
        deckMat,
        p0.clone().add(p1).multiplyScalar(0.5),
        1.9,
        0.32,
        p0.distanceTo(p1) * 1.06
      );
      seg.lookAt(p1);
      if (i % 4 === 0 && i > 0) {
        addBeam(V(p0.x, 0, p0.z), p0, 0.28, stoneMat);
      }
    }

    // Twin-tower parabolic cables for suspension spans!
    if (br.style === 'suspension') {
      const t1 = curve.getPoint(0.28);
      const t2 = curve.getPoint(0.72);
      const twH = 7.4;
      const top1 = V(t1.x, t1.y + twH, t1.z);
      const top2 = V(t2.x, t2.y + twH, t2.z);
      addBeam(V(t1.x, 0, t1.z), top1, 0.36, deckMat);
      addBeam(V(t2.x, 0, t2.z), top2, 0.36, deckMat);

      const cableSpans: [THREE.Vector3, THREE.Vector3, number][] = [
        [start, top1, 1.0],
        [top1, top2, 4.2],
        [top2, end, 1.0],
      ];
      cableSpans.forEach(([ca, cb, sag]) => {
        const cm = ca.clone().lerp(cb, 0.5);
        cm.y -= sag;
        const cCurve = new THREE.QuadraticBezierCurve3(ca, cm, cb);
        const tube = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(cCurve, 18, 0.13, 6, false)),
          deckMat
        );
        scene.add(tube);
        for (let k = 1; k < 6; k++) {
          const q = cCurve.getPoint(k / 6);
          addBeam(q, V(q.x, mid.y - 0.3, q.z), 0.05, deckMat);
        }
      });
    }
  });

  // Fluffy Drifting Perimeter Sky Clouds
  const cloudRing: [number, number, number, number][] = [
    [-86, 26, 68, 4.4],
    [-20, 30, 92, 3.8],
    [62, 28, 76, 4.6],
    [92, 25, 16, 4.2],
    [76, 31, -68, 4.8],
    [-12, 29, -90, 4.0],
    [-84, 27, -58, 4.4],
    [-92, 24, 12, 3.6],
    [2, 36, 4, 2.8],
    [-46, 33, -12, 3.1],
  ];
  cloudRing.forEach(([x, y, z, s], idx) => {
    const c = addCloud(V(x, y, z), s);
    driftingClouds.push({
      mesh: c,
      baseY: y,
      phase: idx * 0.9,
      speed: 0.08 + (idx % 3) * 0.04,
    });
  });

  const applyTheme = (palette: ActiveThemePalette) => {
    const isDark = palette.isDark;
    const isHalloween = palette.isHalloween;

    oceanMat.color.setHex(isHalloween ? 0x6b56a6 : isDark ? 0x3b6fa3 : 0xffffff);
    oceanMat.emissive.setHex(isHalloween ? 0x1a0e32 : isDark ? 0x061b30 : 0x0b4c78);
    oceanMat.emissiveIntensity = isDark ? 0.36 : 0.14;

    shoalMat.color.setHex(isHalloween ? 0xa855f7 : isDark ? 0x22d3ee : 0x58c3c4);
    shoalMat.opacity = isDark ? 0.28 : 0.42;

    grassMat.color.setHex(isHalloween ? 0x55476e : isDark ? 0x3d6e55 : 0x7ea25c);
    treeMat.color.setHex(isHalloween ? 0x7e4a80 : isDark ? 0x2f6848 : 0x4f8a45);
    sandMat.color.setHex(isHalloween ? 0x6e597a : isDark ? 0x5b6a7a : 0xb9b49c);
    stoneMat.color.setHex(isHalloween ? 0x514366 : isDark ? 0x4b5c72 : 0xc9c6b8);

    puffMat.color.setHex(isHalloween ? 0x78569e : isDark ? 0x3b587c : 0xffffff);
    puffMat.opacity = isDark ? 0.68 : 0.92;

    windowMats.forEach((wm) => {
      wm.emissive.setHex(isHalloween ? 0xf59e0b : 0x38bdf8);
      wm.emissiveIntensity = isDark ? 0.56 : 0.08;
    });

    waterfallMats.forEach((wm) => {
      wm.emissive.setHex(isHalloween ? 0xc084fc : 0x38bdf8);
      wm.emissiveIntensity = isDark ? 0.52 : 0.3;
    });
  };

  applyTheme(initialPalette);

  return {
    oceanTex,
    oceanMat,
    spinningTurbines,
    waterfallMats,
    waterfallTex,
    driftingClouds,
    foamRings,
    lighthouseBeams,
    applyTheme,
    update: (t, dt) => {
      oceanTex.offset.set(t * 0.008, t * 0.012);
      waterfallTex.offset.y = -t * 0.72;
      for (let i = 0; i < spinningTurbines.length; i++) {
        spinningTurbines[i].rotation.z = t * (1.8 + (i % 2) * 0.35);
      }
      for (let i = 0; i < lighthouseBeams.length; i++) {
        lighthouseBeams[i].rotation.y += dt * 1.15;
      }
      for (let i = 0; i < foamRings.length; i++) {
        const s = 1 + Math.sin(t * 1.8 + i * 0.7) * 0.022;
        foamRings[i].scale.set(s, 1, s);
      }
      for (let i = 0; i < driftingClouds.length; i++) {
        const dc = driftingClouds[i];
        dc.mesh.position.x += Math.sin(t * 0.3 + dc.phase) * 0.006;
        dc.mesh.position.y = dc.baseY + Math.sin(t * 0.45 + dc.phase) * 0.55;
      }
    },
    dispose: () => {
      texs.forEach((t) => t.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
