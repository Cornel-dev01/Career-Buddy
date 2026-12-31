import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Award } from 'lucide-react';
import type { AchievementBadge } from '../../types/ecr';
import { readThemePalette } from '../../theme/readThemePalette';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import {
  shouldEnableThreePMREM,
  shouldEnableThreeShadows,
} from './mobilePerf';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

interface TrophyVault3DProps {
  achievements: AchievementBadge[];
  reducedMotion?: boolean;
}

interface TrophyMaterials {
  obsidian: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  cobalt: THREE.MeshPhysicalMaterial;
  bronze: THREE.MeshStandardMaterial;
  bronzeLight: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  crystal: THREE.MeshPhysicalMaterial;
  parchment: THREE.MeshStandardMaterial;
  coreGlow: THREE.MeshStandardMaterial;
  quillGlow: THREE.MeshStandardMaterial;
}

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453123;
  return x - Math.floor(x);
};

interface GalleryThemePalette {
  isDark: boolean;
  isHalloween: boolean;
  primaryHex: string;
  accentHex: string;
  primaryColor: THREE.Color;
  accentColor: THREE.Color;
  bgColor: THREE.Color;
  wallColor: THREE.Color;
  floorColor: THREE.Color;
  plinthBodyColor: THREE.Color;
  plinthTopColor: THREE.Color;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  envIntensity: number;
  moteColor: THREE.Color;
  rimRightColor: THREE.Color;
}

/** Build a full 3D museum gallery palette synchronized to the active site theme. */
function buildGalleryThemePalette(): GalleryThemePalette {
  const palette = readThemePalette();

  if (palette.isHalloween) {
    return {
      isDark: true,
      isHalloween: true,
      primaryHex: palette.primaryHex,
      accentHex: palette.accentHex,
      primaryColor: palette.primaryColor,
      accentColor: palette.accentColor,
      bgColor: new THREE.Color('#190f2b'),
      wallColor: new THREE.Color('#271842'),
      floorColor: new THREE.Color('#1e1233'),
      plinthBodyColor: new THREE.Color('#301e4f'),
      plinthTopColor: new THREE.Color('#41296b'),
      hemiSky: 0xf3e8ff,
      hemiGround: 0x2e1065,
      hemiIntensity: 1.15,
      envIntensity: 1.25,
      moteColor: new THREE.Color('#fdba74'),
      rimRightColor: new THREE.Color('#a855f7'),
    };
  }

  if (palette.isDark) {
    return {
      isDark: true,
      isHalloween: false,
      primaryHex: palette.primaryHex,
      accentHex: palette.accentHex,
      primaryColor: palette.primaryColor,
      accentColor: palette.accentColor,
      bgColor: new THREE.Color('#0f1b33'),
      wallColor: new THREE.Color('#182a4a'),
      floorColor: new THREE.Color('#12203a'),
      plinthBodyColor: new THREE.Color('#1e3154'),
      plinthTopColor: new THREE.Color('#2b436e'),
      hemiSky: 0xe0f2fe,
      hemiGround: 0x1e3a5f,
      hemiIntensity: 1.12,
      envIntensity: 1.28,
      moteColor: new THREE.Color('#fde68a'),
      rimRightColor: new THREE.Color('#fbbf24'),
    };
  }

  // Light & Transparent Themes: Bright Architectural Museum Gallery harmonized with user's palette
  const baseBg = palette.bgColor.clone();
  return {
    isDark: false,
    isHalloween: false,
    primaryHex: palette.primaryHex,
    accentHex: palette.accentHex,
    primaryColor: palette.primaryColor,
    accentColor: palette.accentColor,
    bgColor: baseBg.clone().lerp(new THREE.Color('#dbeafe'), 0.14),
    wallColor: baseBg.clone().lerp(new THREE.Color('#ffffff'), 0.42),
    floorColor: baseBg.clone().lerp(palette.primaryColor, 0.12),
    plinthBodyColor: baseBg.clone().lerp(new THREE.Color('#94a3b8'), 0.24),
    plinthTopColor: new THREE.Color('#ffffff').lerp(palette.primaryColor, 0.08),
    hemiSky: 0xffffff,
    hemiGround: baseBg.getHex(),
    hemiIntensity: 1.38,
    envIntensity: 1.22,
    moteColor: palette.primaryColor.clone().lerp(new THREE.Color('#f59e0b'), 0.42),
    rimRightColor: palette.accentColor.clone().lerp(new THREE.Color('#fbbf24'), 0.4),
  };
}

/** Procedural illuminated manuscript texture (512px) for the Loremaster Scroll trophy. */
function createScrollTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c8a875');
  grad.addColorStop(0.18, '#ecd8b0');
  grad.addColorStop(0.5, '#f5e6c4');
  grad.addColorStop(0.82, '#e4ca9a');
  grad.addColorStop(1, '#b89460');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Ornamental gold border
  ctx.strokeStyle = 'rgba(180, 130, 45, 0.72)';
  ctx.lineWidth = 6;
  ctx.strokeRect(38, 42, 436, 428);
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 56, 408, 400);

  // Glowing golden crest emblem in center
  const cg = ctx.createRadialGradient(256, 224, 10, 256, 224, 88);
  cg.addColorStop(0, 'rgba(255, 251, 220, 0.95)');
  cg.addColorStop(0.5, 'rgba(245, 196, 81, 0.72)');
  cg.addColorStop(1, 'rgba(245, 196, 81, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(256, 224, 88, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 224, 48, 0, Math.PI * 2);
  ctx.stroke();

  // Delicate calligraphic lines below crest
  ctx.strokeStyle = 'rgba(92, 62, 32, 0.55)';
  ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    const y = 324 + row * 26;
    const w = row === 3 ? 180 : 280 - (row % 2) * 32;
    ctx.beginPath();
    ctx.moveTo(256 - w / 2, y);
    ctx.lineTo(256 + w / 2, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Theme-adaptive floating holographic gallery wall display texture (512x256). */
function createGalleryWallPanelTexture(
  title: string,
  accentHex: string,
  isDark: boolean,
  isHalloween: boolean
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isHalloween
    ? 'rgba(48, 28, 82, 0.78)'
    : isDark
    ? 'rgba(24, 42, 74, 0.78)'
    : 'rgba(255, 255, 255, 0.82)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 240, 16);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = isDark ? 0.68 : 0.52;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(title.toUpperCase(), 32, 52);

  // Architectural wireframe motif lines
  ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.30)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.strokeRect(32 + i * 112, 86, 94, 124);
  }
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = isDark ? 0.48 : 0.4;
  ctx.fillRect(32, 66, 448, 3);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMaterials(
  unlocked: boolean,
  scrollTex: THREE.CanvasTexture,
  trackMat: <T extends THREE.Material>(m: T) => T
): TrophyMaterials {
  if (!unlocked) {
    const ghostMetal = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b485c,
        metalness: 0.6,
        roughness: 0.45,
        transparent: true,
        opacity: 0.42,
      })
    );
    const ghostCrystal = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x475569,
        metalness: 0.1,
        roughness: 0.3,
        transparent: true,
        opacity: 0.28,
      })
    );
    const ghostGlow = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0x1e293b,
        emissiveIntensity: 0.25,
        roughness: 0.4,
        transparent: true,
        opacity: 0.42,
      })
    );
    return {
      obsidian: trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x111827,
          metalness: 0.35,
          roughness: 0.55,
          transparent: true,
          opacity: 0.55,
        })
      ),
      gold: ghostMetal,
      chrome: ghostMetal,
      cobalt: ghostCrystal,
      bronze: ghostMetal,
      bronzeLight: ghostMetal,
      wood: ghostMetal,
      crystal: ghostCrystal,
      parchment: ghostMetal,
      coreGlow: ghostGlow,
      quillGlow: ghostGlow,
    };
  }

  return {
    obsidian: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        metalness: 0.42,
        roughness: 0.22,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    ),
    gold: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8c94c,
        metalness: 0.82,
        roughness: 0.22,
      })
    ),
    chrome: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.8,
        roughness: 0.2,
      })
    ),
    cobalt: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.24,
        metalness: 0.58,
        roughness: 0.22,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    ),
    bronze: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb97843,
        metalness: 0.7,
        roughness: 0.28,
      })
    ),
    bronzeLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0a569,
        metalness: 0.72,
        roughness: 0.24,
      })
    ),
    wood: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6b4226,
        metalness: 0.15,
        roughness: 0.52,
      })
    ),
    crystal: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        metalness: 0.08,
        roughness: 0.06,
        transmission: 0.62,
        transparent: true,
        opacity: 0.92,
        ior: 1.55,
        thickness: 0.9,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      })
    ),
    parchment: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: scrollTex,
        metalness: 0.08,
        roughness: 0.62,
        side: THREE.DoubleSide,
      })
    ),
    coreGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xffc845,
        emissiveIntensity: 2.6,
        roughness: 0.08,
      })
    ),
    quillGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.2,
      })
    ),
  };
}

function createPlaqueMesh(
  title: string,
  subtitle: string,
  unlocked: boolean,
  isCenterpiece: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  if (isCenterpiece && unlocked) {
    // Luminous frosted glass exhibition plaque (matching Champion's Elysian Cup reference!)
    const g = ctx.createLinearGradient(0, 0, 512, 192);
    g.addColorStop(0, 'rgba(30, 58, 86, 0.72)');
    g.addColorStop(0.5, 'rgba(56, 114, 152, 0.52)');
    g.addColorStop(1, 'rgba(15, 30, 48, 0.78)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 176, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
    ctx.lineWidth = 5;
    ctx.stroke();
  } else {
    // Sleek brushed metallic gallery nameplate
    const g = ctx.createLinearGradient(0, 0, 512, 192);
    g.addColorStop(0, unlocked ? 'rgba(22, 32, 46, 0.94)' : 'rgba(18, 25, 36, 0.82)');
    g.addColorStop(1, unlocked ? 'rgba(12, 19, 30, 0.96)' : 'rgba(12, 17, 26, 0.82)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 176, 12);
    ctx.fill();
    ctx.strokeStyle = unlocked ? 'rgba(148, 163, 184, 0.65)' : 'rgba(71, 85, 105, 0.5)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.fillStyle = unlocked ? '#f8fafc' : '#94a3b8';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clipped = title.length > 23 ? `${title.slice(0, 21)}…` : title;
  ctx.fillText(clipped.toUpperCase(), 256, 72);

  ctx.fillStyle = unlocked ? (isCenterpiece ? '#fde68a' : '#7dd3fc') : '#64748b';
  ctx.font = '700 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 132);

  const tex = trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = trackMat(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: unlocked ? 0.96 : 0.72,
      side: THREE.DoubleSide,
    })
  );
  const w = isCenterpiece ? 2.0 : 1.72;
  const h = isCenterpiece ? 0.74 : 0.64;
  const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
  mesh.position.set(0, 0.4, isCenterpiece ? 1.16 : 1.02);
  mesh.rotation.x = -0.34;
  return mesh;
}

function addBaseTier(
  group: THREE.Group,
  mats: TrophyMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  w = 1.6,
  h = 0.28,
  d = 1.2,
  accentColor = 0x38bdf8,
  unlocked = true,
  baseMatOverride?: THREE.Material
) {
  const baseMat = baseMatOverride ?? mats.obsidian;
  const lower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h * 0.6, d)), baseMat);
  lower.position.y = h * 0.3;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  const upper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w * 0.88, h * 0.45, d * 0.88)),
    baseMat
  );
  upper.position.y = h * 0.8;
  upper.castShadow = true;
  upper.receiveShadow = true;
  group.add(upper);

  const trim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w * 0.92, 0.032, d * 0.92)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: unlocked ? accentColor : 0x475569,
        emissive: unlocked ? accentColor : 0x000000,
        emissiveIntensity: unlocked ? 0.95 : 0,
        metalness: 0.75,
        roughness: 0.18,
      })
    )
  );
  trim.position.y = h * 0.6;
  group.add(trim);
}

/* ---------- 1. Chrome & Cobalt Starburst Spire (Speedrun Record Holder style) ---------- */
function buildStarTrophy(
  mats: TrophyMaterials,
  unlocked: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, trackGeo, trackMat, 1.56, 0.3, 1.12, 0x38bdf8, unlocked);

  // Sculpted curved sapphire-cobalt anodized riser fin
  const riserShape = new THREE.Shape();
  riserShape.moveTo(-0.46, 0);
  riserShape.quadraticCurveTo(-0.24, 0.95, -0.14, 1.85);
  riserShape.lineTo(0.14, 1.85);
  riserShape.quadraticCurveTo(0.24, 0.95, 0.46, 0);
  riserShape.closePath();

  const riserGeo = trackGeo(
    new THREE.ExtrudeGeometry(riserShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    })
  );
  riserGeo.translate(0, 0, -0.12);
  const riser = new THREE.Mesh(riserGeo, mats.cobalt);
  riser.position.y = 0.3;
  riser.castShadow = true;
  g.add(riser);

  // Dramatic 8-point sculpted chrome starburst with asymmetric dramatic primary spikes
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 2.38, 0.04);

  const rayConfigs = [
    { angle: Math.PI * 0.5, len: 1.15, rad: 0.17 },
    { angle: Math.PI * 0.2, len: 1.38, rad: 0.18 }, // tall heroic diagonal peak!
    { angle: -Math.PI * 0.06, len: 0.88, rad: 0.14 },
    { angle: -Math.PI * 0.32, len: 0.98, rad: 0.15 },
    { angle: -Math.PI * 0.64, len: 0.86, rad: 0.14 },
    { angle: Math.PI * 0.82, len: 1.05, rad: 0.16 },
    { angle: Math.PI * 1.12, len: 1.28, rad: 0.17 },
    { angle: Math.PI * 1.46, len: 0.85, rad: 0.14 },
  ];

  rayConfigs.forEach((rc) => {
    const ray = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(rc.rad, rc.len, 4)), mats.chrome);
    ray.scale.set(1.0, 1.0, 0.55);
    ray.position.set(Math.cos(rc.angle) * rc.len * 0.44, Math.sin(rc.angle) * rc.len * 0.44, 0);
    ray.rotation.z = rc.angle - Math.PI / 2;
    ray.castShadow = true;
    starGroup.add(ray);
  });

  // Faceted chrome & crystal starburst center boss
  const boss = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), mats.chrome);
  boss.scale.set(1, 1, 0.72);
  boss.castShadow = true;
  starGroup.add(boss);

  g.add(starGroup);
  return g;
}

/* ---------- 2. Cut-Crystal & Silver Winged Eagle (Arena Master style) ---------- */
function buildEagleTrophy(
  mats: TrophyMaterials,
  unlocked: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, trackGeo, trackMat, 1.56, 0.28, 1.15, 0x94a3b8, unlocked);

  // Angular multi-faceted cut-crystal pedestal (central prism + flanking crystal shards)
  const mainPrism = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.26, 0.36, 1.55, 6)),
    mats.crystal
  );
  mainPrism.position.y = 1.05;
  mainPrism.castShadow = true;
  g.add(mainPrism);

  [
    [-0.24, 0.82, 0.1, 0.16, 1.05, 0.14],
    [0.24, 0.88, 0.08, 0.17, 1.15, -0.12],
    [0, 0.76, -0.2, 0.18, 0.96, 0],
  ].forEach(([cx, cy, cz, cr, ch, rz]) => {
    const shard = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(cr, ch, 5)),
      mats.crystal
    );
    shard.position.set(cx, cy, cz);
    shard.rotation.z = rz;
    g.add(shard);
  });

  // Sculpted polished-silver perched eagle
  const eagle = new THREE.Group();
  eagle.position.set(0, 1.82, 0.02);

  // Contoured raptor torso (LatheGeometry)
  const birdPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.14, 0.12),
    new THREE.Vector2(0.21, 0.38),
    new THREE.Vector2(0.18, 0.62),
    new THREE.Vector2(0.1, 0.76),
    new THREE.Vector2(0.01, 0.82),
  ];
  const torso = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(birdPts, 16)), mats.chrome);
  torso.rotation.x = 0.22;
  torso.castShadow = true;
  eagle.add(torso);

  // Eagle head & hooked silver beak
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 14, 12)), mats.chrome);
  head.scale.set(0.92, 0.95, 1.12);
  head.position.set(0, 0.86, 0.1);
  head.castShadow = true;
  eagle.add(head);

  const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.18, 7)), mats.chrome);
  beak.rotation.x = Math.PI * 0.62;
  beak.position.set(0, 0.84, 0.26);
  eagle.add(beak);

  // Fanned tail feathers
  const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.45, 5)), mats.chrome);
  tail.scale.set(1.0, 1.0, 0.25);
  tail.rotation.x = -0.7;
  tail.position.set(0, 0.06, -0.2);
  eagle.add(tail);

  // Sweeping multi-tiered arched silver wings (7 tapered feathers per side!)
  const featherGeo = trackGeo(new THREE.ConeGeometry(0.085, 1.0, 4));
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.14, 0.58, -0.02);
    for (let f = 0; f < 7; f++) {
      const frac = f / 6;
      const len = 0.65 + frac * 0.88;
      const blade = new THREE.Mesh(featherGeo, mats.chrome);
      blade.scale.set(0.95, len, 0.26);
      blade.position.set(
        side * (0.16 + frac * 0.68),
        0.04 + Math.pow(frac, 1.15) * 0.88,
        -0.06 - frac * 0.12
      );
      blade.rotation.set(-0.12, side * 0.22, -side * (0.28 + frac * 0.36));
      blade.castShadow = true;
      wing.add(blade);
    }
    eagle.add(wing);
  }

  g.add(eagle);
  return g;
}

/* ---------- 3. Grand Centerpiece Champion's Elysian Chalice Cup ---------- */
function buildElysianCup(
  mats: TrophyMaterials,
  unlocked: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, trackGeo, trackMat, 1.85, 0.34, 1.42, 0xfbbf24, unlocked);

  // Stepped obsidian-enamel & gilded chalice stem + pedestal
  const stemPts: THREE.Vector2[] = [
    new THREE.Vector2(0.66, 0.0),
    new THREE.Vector2(0.64, 0.14),
    new THREE.Vector2(0.52, 0.34),
    new THREE.Vector2(0.24, 0.62),
    new THREE.Vector2(0.18, 0.94),
    new THREE.Vector2(0.32, 1.16),
    new THREE.Vector2(0.22, 1.32),
  ];
  const stem = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(stemPts, 32)), mats.obsidian);
  stem.position.y = 0.34;
  stem.castShadow = true;
  g.add(stem);

  // Ornate gold collar & pedestal rings
  [
    { y: 0.44, r: 0.63, tube: 0.042 },
    { y: 0.72, r: 0.46, tube: 0.036 },
    { y: 1.46, r: 0.33, tube: 0.05 },
    { y: 2.94, r: 0.82, tube: 0.055 },
  ].forEach((rg) => {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(rg.r, rg.tube, 10, 32)),
      mats.gold
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = rg.y;
    g.add(ring);
  });

  // Deep glossy obsidian-enamel chalice bowl
  const bowlPts: THREE.Vector2[] = [
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.56, 0.32),
    new THREE.Vector2(0.76, 0.78),
    new THREE.Vector2(0.82, 1.3),
    new THREE.Vector2(0.74, 1.32),
    new THREE.Vector2(0.66, 0.8),
    new THREE.Vector2(0.14, 0.16),
    new THREE.Vector2(0.0, 0.12),
  ];
  const bowl = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bowlPts, 36)), mats.obsidian);
  bowl.position.y = 1.62;
  bowl.castShadow = true;
  g.add(bowl);

  // Gilded filigree calyx ribs hugging the obsidian bowl
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.24, 1.66, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.66, 2.08, Math.sin(a) * 0.66),
      new THREE.Vector3(Math.cos(a) * 0.83, 2.86, Math.sin(a) * 0.83),
    ]);
    const rib = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(ribCurve, 12, 0.024, 6, false)),
      mats.gold
    );
    g.add(rib);
  }

  // Glowing recessed golden core orb & gold bezel medallion on front of bowl (matching reference!)
  const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.055, 10, 24)), mats.gold);
  bezel.position.set(0, 2.26, 0.72);
  g.add(bezel);

  const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 20, 20)), mats.coreGlow);
  core.position.set(0, 2.26, 0.68);
  g.add(core);

  if (unlocked) {
    const cupLight = new THREE.PointLight(0xffcf56, 2.8, 5.5);
    cupLight.position.set(0, 2.26, 1.1);
    g.add(cupLight);
  }

  // Twin ornate S-scroll golden handles with volute curves
  for (const side of [-1, 1]) {
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.78, 2.88, 0),
      new THREE.Vector3(side * 1.24, 3.04, 0),
      new THREE.Vector3(side * 1.32, 2.52, 0),
      new THREE.Vector3(side * 1.05, 1.98, 0),
      new THREE.Vector3(side * 0.56, 1.82, 0),
    ]);
    const handle = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(handleCurve, 24, 0.068, 10, false)),
      mats.gold
    );
    handle.castShadow = true;
    g.add(handle);
  }

  // Domed obsidian-and-gold crown lid
  const lid = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.76, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    mats.obsidian
  );
  lid.scale.set(1, 0.58, 1);
  lid.position.y = 2.94;
  g.add(lid);

  // Golden Winged Victory Finial holding a gleaming crystal/chrome orb aloft
  const finial = new THREE.Group();
  finial.position.y = 3.36;
  const figBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.14, 0.62, 10)), mats.gold);
  figBody.position.y = 0.31;
  finial.add(figBody);

  for (const side of [-1, 1]) {
    const fWing = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.65, 4)), mats.gold);
    fWing.scale.set(1.0, 1.0, 0.25);
    fWing.position.set(side * 0.22, 0.52, -0.04);
    fWing.rotation.z = -side * 0.58;
    finial.add(fWing);
  }

  const crownOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 16, 14)), mats.chrome);
  crownOrb.position.y = 0.78;
  finial.add(crownOrb);
  g.add(finial);

  return g;
}

/* ---------- 4. Burnished Antique Bronze Crest Shield (Guild Battle Victory style) ---------- */
function buildGuildShield(
  mats: TrophyMaterials,
  unlocked: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, trackGeo, trackMat, 1.62, 0.36, 1.18, 0xd97706, unlocked, mats.bronze);

  const makeShieldShape = (s: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 1.12 * s);
    sh.lineTo(0.82 * s, 0.78 * s);
    sh.lineTo(0.74 * s, -0.34 * s);
    sh.quadraticCurveTo(0.46 * s, -0.88 * s, 0, -1.12 * s);
    sh.quadraticCurveTo(-0.46 * s, -0.88 * s, -0.74 * s, -0.34 * s);
    sh.lineTo(-0.82 * s, 0.78 * s);
    sh.closePath();
    return sh;
  };

  // Raised outer beveled bronze rim frame
  const outerShield = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(makeShieldShape(1.0), {
        depth: 0.18,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.055,
        bevelThickness: 0.055,
      })
    ),
    mats.bronzeLight
  );
  outerShield.position.set(0, 1.62, -0.09);
  outerShield.castShadow = true;
  g.add(outerShield);

  // Recessed darker antique bronze inner face plate
  const innerFace = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(makeShieldShape(0.84), {
        depth: 0.06,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.02,
        bevelThickness: 0.02,
      })
    ),
    mats.bronze
  );
  innerFace.position.set(0, 1.62, 0.11);
  g.add(innerFace);

  // Embossed crossed ceremonial broadswords (diamond blades, crossguards, wrapped hilts, pommels)
  for (const angle of [0.62, -0.62]) {
    const sword = new THREE.Group();
    const blade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 1.18, 4)), mats.bronzeLight);
    blade.scale.set(1.0, 1.0, 0.35);
    blade.position.y = 0.22;
    sword.add(blade);

    const guard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.075, 0.08)), mats.gold);
    guard.position.y = -0.36;
    sword.add(guard);

    const hilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.28, 8)), mats.wood);
    hilt.position.y = -0.52;
    sword.add(hilt);

    const pommel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), mats.gold);
    pommel.position.y = -0.67;
    sword.add(pommel);

    sword.position.set(0, 1.66, 0.2);
    sword.rotation.z = angle;
    g.add(sword);
  }

  // Curved embossed bronze laurel wreath arcs flanking the crossed blades
  for (const side of [-1, 1]) {
    const laurel = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.46, 0.036, 6, 16, Math.PI * 0.72)),
      mats.bronzeLight
    );
    laurel.position.set(side * 0.06, 1.56, 0.2);
    laurel.rotation.z = side > 0 ? -Math.PI * 0.42 : Math.PI * 0.7;
    g.add(laurel);
  }

  return g;
}

/* ---------- 5. Gilded Parchment Scroll & Luminous Feather Quill (Loremaster style) ---------- */
function buildLoremasterScroll(
  mats: TrophyMaterials,
  unlocked: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  addBaseTier(g, mats, trackGeo, trackMat, 1.68, 0.32, 1.24, 0xfbbf24, unlocked, mats.wood);

  // Gracefully curved S-draped illuminated parchment scroll
  const scrollGeo = trackGeo(new THREE.PlaneGeometry(1.18, 1.38, 12, 24));
  const sp = scrollGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i); // -0.69 .. +0.69
    const t = y / 0.69;
    const zCurve = Math.sin(t * Math.PI * 0.65) * 0.14 - t * 0.44;
    sp.setZ(i, zCurve);
  }
  scrollGeo.computeVertexNormals();
  const sheet = new THREE.Mesh(scrollGeo, mats.parchment);
  sheet.position.set(-0.08, 1.12, 0.08);
  sheet.castShadow = true;
  g.add(sheet);

  // Ornate gold-capped dark-mahogany scroll rollers
  [
    { y: 1.76, z: -0.25 },
    { y: 0.5, z: 0.46 },
  ].forEach((pos) => {
    const rollerGroup = new THREE.Group();
    rollerGroup.position.set(-0.08, pos.y, pos.z);
    rollerGroup.rotation.z = Math.PI / 2;

    const core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.28, 18)),
      mats.wood
    );
    core.castShadow = true;
    rollerGroup.add(core);

    [-0.72, 0.72].forEach((endY) => {
      const finial = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.24, 14)),
        mats.gold
      );
      finial.position.y = endY;
      rollerGroup.add(finial);
    });
    g.add(rollerGroup);
  });

  // Sculpted Luminous Feather Quill Pen resting gracefully across the right side
  const quillGroup = new THREE.Group();
  quillGroup.position.set(0.32, 0.62, 0.32);
  quillGroup.rotation.set(-0.18, 0.15, -0.42);

  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, 0.55, 0.04),
    new THREE.Vector3(0.14, 1.18, 0.02),
    new THREE.Vector3(0.24, 1.65, -0.06),
  ]);
  const shaft = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(shaftCurve, 16, 0.022, 7, false)),
    mats.gold
  );
  quillGroup.add(shaft);

  // Layered luminous feather barbs fanning smoothly along upper quill
  const barbGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.52, 4));
  for (let b = 0; b < 6; b++) {
    const frac = b / 5;
    const pt = shaftCurve.getPointAt(0.32 + frac * 0.62);
    const barb = new THREE.Mesh(barbGeo, mats.quillGlow);
    barb.scale.set(1.15 - frac * 0.35, 1.0, 0.16);
    barb.position.set(pt.x + 0.05, pt.y + 0.06, pt.z);
    barb.rotation.z = -0.22 - frac * 0.15;
    quillGroup.add(barb);
  }
  g.add(quillGroup);

  return g;
}

type TrophyBuilder = (
  mats: TrophyMaterials,
  unlocked: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) => THREE.Group;

const TROPHY_BUILDERS: TrophyBuilder[] = [
  buildStarTrophy,
  buildEagleTrophy,
  buildElysianCup,
  buildGuildShield,
  buildLoremasterScroll,
];

function getBuilderForBadge(badge: AchievementBadge, index: number): {
  builder: TrophyBuilder;
  isCenterpiece: boolean;
} {
  const id = badge.id.toLowerCase();
  if (id.includes('star') || id.includes('story')) return { builder: buildStarTrophy, isCenterpiece: false };
  if (id.includes('mind') || id.includes('eagle') || id.includes('emotion')) {
    return { builder: buildEagleTrophy, isCenterpiece: false };
  }
  if (id.includes('grad') || id.includes('cup') || id.includes('master')) {
    return { builder: buildElysianCup, isCenterpiece: true };
  }
  if (id.includes('shield') || id.includes('career') || id.includes('quest')) {
    return { builder: buildGuildShield, isCenterpiece: false };
  }
  if (id.includes('scroll') || id.includes('reflection') || id.includes('journal')) {
    return { builder: buildLoremasterScroll, isCenterpiece: false };
  }
  const builder = TROPHY_BUILDERS[index % TROPHY_BUILDERS.length];
  return { builder, isCenterpiece: builder === buildElysianCup };
}

export const TrophyVault3D: React.FC<TrophyVault3DProps> = ({
  achievements,
  reducedMotion = false,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [vaultFilter, setVaultFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const selectedIndexRef = React.useRef<number>(-1);

  const selectTrophy = useCallback((idx: number) => {
    selectedIndexRef.current = idx;
    setSelectedIndex(idx);
  }, []);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements]
  );

  const activeBadge = selectedIndex >= 0 ? achievements[selectedIndex] : null;

  const onMountScene = useCallback(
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
      const count = Math.max(achievements.length, 1);
      const spacing = 3.2;
      const plinthWidth = Math.max(16.4, count * spacing + 2.2);

      let galleryPalette = buildGalleryThemePalette();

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

      // Studio PBR Environment Reflections (desktop only; avoids synchronous PMREM stall on phones)
      let pmrem: THREE.PMREMGenerator | null = null;
      let envRT: THREE.WebGLRenderTarget | null = null;
      if (shouldEnableThreePMREM()) {
        pmrem = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envRT = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = galleryPalette.envIntensity;
        roomEnv.dispose();
      }

      // Theme-synchronized museum gallery atmosphere (adapts live across all 9 themes)
      scene.background = galleryPalette.bgColor.clone();
      const fog = new THREE.FogExp2(galleryPalette.bgColor.getHex(), 0.017);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.24;
      renderer.shadowMap.enabled = shouldEnableThreeShadows();
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      const overviewPos = new THREE.Vector3(0, 4.3, Math.max(12.8, count * 2.05));
      const overviewTarget = new THREE.Vector3(0, 1.7, 0);
      camera.fov = 44;
      camera.position.copy(overviewPos);
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.maxPolarAngle = Math.PI * 0.48;
      controls.minPolarAngle = Math.PI * 0.16;
      controls.target.copy(overviewTarget);

      // Multi-Point Studio Museum Gallery Lighting (evenly illuminates every trophy from edge to edge)
      const hemi = new THREE.HemisphereLight(
        galleryPalette.hemiSky,
        galleryPalette.hemiGround,
        galleryPalette.hemiIntensity
      );
      scene.add(hemi);

      const frontKey = new THREE.DirectionalLight(0xfff9f0, 1.45);
      frontKey.position.set(5, 10, 12);
      scene.add(frontKey);

      const frontFill = new THREE.DirectionalLight(0xdbeafe, 0.95);
      frontFill.position.set(-8, 7.5, 10.5);
      scene.add(frontFill);

      const keySpot = new THREE.SpotLight(0xfff6e8, 175);
      keySpot.position.set(0, 13.5, 9.5);
      keySpot.angle = Math.PI / 2.2;
      keySpot.penumbra = 0.78;
      keySpot.decay = 1.15;
      keySpot.castShadow = true;
      keySpot.shadow.mapSize.set(1024, 1024);
      keySpot.shadow.bias = -0.0005;
      scene.add(keySpot);

      const plinthFill = new THREE.PointLight(0xffffff, 14, 30, 1.4);
      plinthFill.position.set(0, 3.2, 6.2);
      scene.add(plinthFill);

      const rimLeft = new THREE.PointLight(galleryPalette.primaryColor.getHex(), 26, 32);
      rimLeft.position.set(-plinthWidth * 0.56, 5.2, -4.6);
      scene.add(rimLeft);

      const rimRight = new THREE.PointLight(galleryPalette.rimRightColor.getHex(), 24, 32);
      rimRight.position.set(plinthWidth * 0.56, 5.2, -4.6);
      scene.add(rimRight);

      // Theme-Adaptive Gallery Floor & Back Exhibition Wall
      const floorMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: galleryPalette.floorColor.clone(),
          roughness: 0.3,
          metalness: 0.3,
        })
      );
      const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 66)), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wallMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: galleryPalette.wallColor.clone(),
          roughness: 0.74,
          metalness: 0.14,
        })
      );
      const backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(58, 24)), wallMat);
      backWall.position.set(0, 10, -8.5);
      scene.add(backWall);

      // Floating Holographic Gallery Wall Panels (live-updated on every theme change)
      const wallPanelEntries: { title: string; mat: THREE.MeshBasicMaterial }[] = [];
      [
        { title: 'Hall of Champions', x: 5.5, y: 4.5, z: -6.8, ry: -0.14 },
        { title: 'Learner Milestones', x: -6.2, y: 4.2, z: -6.6, ry: 0.16 },
      ].forEach((wp) => {
        const panelTex = createGalleryWallPanelTexture(
          wp.title,
          galleryPalette.primaryHex,
          galleryPalette.isDark,
          galleryPalette.isHalloween
        );
        const panelMat = trackMat(
          new THREE.MeshBasicMaterial({
            map: panelTex,
            transparent: true,
            opacity: galleryPalette.isDark ? 0.68 : 0.78,
            depthWrite: false,
          })
        );
        const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 2.8)), panelMat);
        panel.position.set(wp.x, wp.y, wp.z);
        panel.rotation.y = wp.ry;
        scene.add(panel);
        wallPanelEntries.push({ title: wp.title, mat: panelMat });
      });

      // ---------- Sleek Beveled Showcase Plinth with Recessed LED Strip ----------
      const plinthGroup = new THREE.Group();
      const plinthBodyMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: galleryPalette.plinthBodyColor.clone(),
          metalness: 0.34,
          roughness: 0.32,
          clearcoat: 0.45,
          clearcoatRoughness: 0.22,
        })
      );
      const plinthTopMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: galleryPalette.plinthTopColor.clone(),
          metalness: 0.42,
          roughness: 0.22,
          clearcoat: 0.75,
          clearcoatRoughness: 0.14,
        })
      );

      const plinthLower = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(plinthWidth, 0.42, 3.85)),
        plinthBodyMat
      );
      plinthLower.position.y = 0.21;
      plinthLower.receiveShadow = true;
      plinthLower.castShadow = true;
      plinthGroup.add(plinthLower);

      const plinthUpper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(plinthWidth + 0.26, 0.36, 4.08)),
        plinthTopMat
      );
      plinthUpper.position.y = 0.72;
      plinthUpper.receiveShadow = true;
      plinthUpper.castShadow = true;
      plinthGroup.add(plinthUpper);

      // Recessed Glowing LED Edge Strip (synced live to site's active color theme!)
      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: galleryPalette.primaryColor.clone(),
          emissive: galleryPalette.primaryColor.clone(),
          emissiveIntensity: 2.0,
          roughness: 0.12,
        })
      );
      const ledFront = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(plinthWidth + 0.22, 0.055, 0.08)),
        ledMat
      );
      ledFront.position.set(0, 0.48, 2.02);
      plinthGroup.add(ledFront);

      const goldAccentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf6c445,
          metalness: 0.85,
          roughness: 0.22,
        })
      );
      const goldTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(plinthWidth + 0.28, 0.025, 0.04)),
        goldAccentMat
      );
      goldTrim.position.set(0, 0.9, 2.04);
      plinthGroup.add(goldTrim);
      scene.add(plinthGroup);

      // Gentle Rising Gallery Dust Motes
      const MOTE_COUNT = 36;
      const motePos = new Float32Array(MOTE_COUNT * 3);
      const motePhases = new Float32Array(MOTE_COUNT);
      for (let i = 0; i < MOTE_COUNT; i++) {
        motePos[i * 3] = (hash(i * 7.3) - 0.5) * (plinthWidth + 2);
        motePos[i * 3 + 1] = 1.1 + hash(i * 11.7) * 4.2;
        motePos[i * 3 + 2] = (hash(i * 17.1) - 0.5) * 6.5;
        motePhases[i] = hash(i * 23.3) * Math.PI * 2;
      }
      const moteGeo = trackGeo(new THREE.BufferGeometry());
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = trackMat(
        new THREE.PointsMaterial({
          color: galleryPalette.moteColor.clone(),
          size: 0.08,
          transparent: true,
          opacity: galleryPalette.isDark ? 0.55 : 0.42,
          blending: galleryPalette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
        })
      );
      scene.add(new THREE.Points(moteGeo, moteMat));

      // Populate Realistic Sculpted Trophies & Engraved Plaques
      const scrollTex = trackTex(createScrollTexture());
      const trophyGroups: THREE.Group[] = [];
      const startX = -((count - 1) * spacing) / 2;

      achievements.forEach((badge, idx) => {
        const xPos = startX + idx * spacing;
        const mats = createMaterials(badge.unlocked, scrollTex, trackMat);
        const { builder, isCenterpiece } = getBuilderForBadge(badge, idx);
        const trophyGroup = builder(mats, badge.unlocked, trackGeo, trackMat);
        trophyGroup.position.set(xPos, 0.9, 0);
        if (isCenterpiece) {
          trophyGroup.scale.setScalar(1.1);
        }
        trophyGroup.userData = { index: idx };

        const plaque = createPlaqueMesh(
          badge.title,
          badge.unlocked ? 'UNLOCKED' : 'LOCKED',
          badge.unlocked,
          isCenterpiece,
          trackGeo,
          trackMat,
          trackTex
        );
        trophyGroup.add(plaque);

        scene.add(trophyGroup);
        trophyGroups.push(trophyGroup);
      });

      // Live Theme Observer (syncs entire 3D gallery room, plinth, lights, LEDs & wall panels across all 9 themes)
      const themeObserver = new MutationObserver(() => {
        galleryPalette = buildGalleryThemePalette();
        scene.background = galleryPalette.bgColor.clone();
        fog.color.copy(galleryPalette.bgColor);
        scene.environmentIntensity = galleryPalette.envIntensity;

        hemi.color.setHex(galleryPalette.hemiSky);
        hemi.groundColor.setHex(galleryPalette.hemiGround);
        hemi.intensity = galleryPalette.hemiIntensity;

        floorMat.color.copy(galleryPalette.floorColor);
        wallMat.color.copy(galleryPalette.wallColor);
        plinthBodyMat.color.copy(galleryPalette.plinthBodyColor);
        plinthTopMat.color.copy(galleryPalette.plinthTopColor);

        ledMat.color.copy(galleryPalette.primaryColor);
        ledMat.emissive.copy(galleryPalette.primaryColor);
        rimLeft.color.copy(galleryPalette.primaryColor);
        rimRight.color.copy(galleryPalette.rimRightColor);

        moteMat.color.copy(galleryPalette.moteColor);
        moteMat.opacity = galleryPalette.isDark ? 0.55 : 0.42;
        moteMat.blending = galleryPalette.isDark
          ? THREE.AdditiveBlending
          : THREE.NormalBlending;
        moteMat.needsUpdate = true;

        wallPanelEntries.forEach(({ title, mat }) => {
          const oldMap = mat.map;
          mat.map = createGalleryWallPanelTexture(
            title,
            galleryPalette.primaryHex,
            galleryPalette.isDark,
            galleryPalette.isHalloween
          );
          mat.opacity = galleryPalette.isDark ? 0.68 : 0.78;
          mat.needsUpdate = true;
          oldMap?.dispose();
        });
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'style'],
      });

      // Raycasting for direct 3D click selection
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const handlePointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const handlePointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(trophyGroups, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && obj.userData.index === undefined) {
            obj = obj.parent;
          }
          if (obj && typeof obj.userData.index === 'number') {
            selectTrophy(obj.userData.index);
          }
        }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', handlePointerDown);
      dom.addEventListener('pointerup', handlePointerUp);

      // Animation loop
      const clock = new THREE.Clock();
      const targetCamPos = new THREE.Vector3().copy(overviewPos);
      const targetLookAt = new THREE.Vector3().copy(overviewTarget);
      let animId = 0;

      const animate = () => {
        animId = requestAnimationFrame(animate);
        if (!isVisibleRef.current) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;
        const activeIdx = selectedIndexRef.current;

        if (activeIdx >= 0 && trophyGroups[activeIdx]) {
          const targetTrophy = trophyGroups[activeIdx];
          targetCamPos.set(targetTrophy.position.x, 3.0, 5.4);
          targetLookAt.set(targetTrophy.position.x, 2.25, 0);
          if (!reducedMotion) {
            targetTrophy.rotation.y += dt * 0.55;
          }
        } else {
          targetCamPos.copy(overviewPos);
          targetLookAt.copy(overviewTarget);
        }

        const lerpAlpha = reducedMotion ? 0.14 : 0.06;
        camera.position.lerp(targetCamPos, lerpAlpha);
        controls.target.lerp(targetLookAt, lerpAlpha);

        trophyGroups.forEach((tg, i) => {
          if (i !== activeIdx) {
            tg.rotation.y = THREE.MathUtils.lerp(tg.rotation.y, 0, 0.08);
          }
        });

        if (!reducedMotion) {
          const mp = moteGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < MOTE_COUNT; i++) {
            let y = mp.getY(i) + dt * 0.16;
            if (y > 5.4) y = 1.0;
            mp.setY(i, y);
            mp.setX(i, mp.getX(i) + Math.sin(elapsed * 0.8 + motePhases[i]) * dt * 0.08);
          }
          mp.needsUpdate = true;
        }

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 400;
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
        dom.removeEventListener('pointerdown', handlePointerDown);
        dom.removeEventListener('pointerup', handlePointerUp);
        controls.dispose();
        envRT?.dispose();
        pmrem?.dispose();
        wallPanelEntries.forEach(({ mat }) => mat.map?.dispose());
        disposableTexs.forEach((tx) => tx.dispose());
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      };
    },
    [achievements, reducedMotion, selectTrophy]
  );

  if (reducedMotion) {
    const filteredBadges = achievements.filter((b) =>
      vaultFilter === 'all'
        ? true
        : vaultFilter === 'unlocked'
        ? b.unlocked
        : !b.unlocked
    );
    const trophyNodes: TreeNodeItem[] = filteredBadges.map((badge) => ({
      id: badge.id,
      meta: badge.category,
      title: badge.title,
      subtitle: badge.description,
      badge: badge.unlocked ? 'Unlocked ★' : 'Locked',
      badgeTone: badge.unlocked ? 'emerald' : 'slate',
      dotColor: badge.unlocked ? '#10b981' : '#94a3b8',
    }));

    return (
      <InteractiveTree2D
        rootTitle="Hall of Champions"
        rootSubtitle="2D Trophy Tree — drag trophies to arrange your shelf"
        rootBadge={`${unlockedCount} / ${achievements.length} Unlocked`}
        rootIcon={<Award className="h-5 w-5" />}
        nodes={trophyNodes}
        selectedId={activeBadge?.id ?? null}
        onSelect={(id) => {
          const idx = achievements.findIndex((a) => a.id === id);
          if (idx >= 0) selectTrophy(selectedIndex === idx ? -1 : idx);
        }}
        filters={[
          { key: 'all', label: 'All Trophies', count: achievements.length },
          { key: 'unlocked', label: 'Unlocked', dotClass: 'bg-emerald-500', count: unlockedCount },
          { key: 'locked', label: 'Locked', dotClass: 'bg-slate-400', count: achievements.length - unlockedCount },
        ]}
        activeFilter={vaultFilter}
        onFilterChange={(key) => setVaultFilter(key as 'all' | 'unlocked' | 'locked')}
        emptyMessage="No trophies in this category yet."
      />
    );
  }

  return (
    <div className="relative h-[350px] w-full overflow-hidden rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] shadow-xl sm:h-[450px]">
      <ThreeCanvasBase onMountScene={onMountScene} className="h-full w-full" />

      {/* Top-Left Inspect Card (Theme-Synced across all 9 themes) */}
      <div className="cb-glass-chrome pointer-events-none absolute left-2.5 top-2.5 max-w-[215px] rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/90 px-3 py-2 text-[var(--cb-text)] shadow-lg backdrop-blur-md sm:left-4 sm:top-4 sm:max-w-[275px] sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <h3 className="font-display text-xs font-bold tracking-wide text-[var(--cb-primary-text)] sm:text-sm">
            {activeBadge ? activeBadge.title : 'Hall of Champions'}
          </h3>
          {activeBadge && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                activeBadge.unlocked
                  ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border border-[var(--cb-border)] bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)]'
              }`}
            >
              {activeBadge.unlocked ? 'Unlocked' : 'Locked'}
            </span>
          )}
        </div>
        <p className="mt-1 text-[11px] leading-snug text-[var(--cb-text-muted)] sm:text-xs sm:leading-relaxed">
          {activeBadge
            ? activeBadge.description
            : 'Tap any trophy on the plinth or use the bar below to inspect and spin it. Drag to orbit.'}
        </p>
      </div>

      {/* Top-Right Counter Pill */}
      <div className="cb-glass-chrome pointer-events-none absolute right-2.5 top-2.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/90 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)] shadow-lg backdrop-blur-md sm:right-4 sm:top-4 sm:px-3.5 sm:py-2 sm:text-[11px]">
        Trophies:{' '}
        <span className="font-bold text-[var(--cb-primary-text)]">
          {unlockedCount} / {achievements.length}
        </span>
      </div>

      {/* Bottom Pill Selector (Theme-Synced, clean horizontal scroll without scrollbar clutter) */}
      <div className="cb-glass-chrome no-scrollbar absolute bottom-3 left-1/2 flex max-w-[94%] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/90 px-2 py-1.5 shadow-lg backdrop-blur-md sm:bottom-3.5 sm:px-2.5">
        <button
          type="button"
          onClick={() => selectTrophy(-1)}
          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-colors sm:text-xs ${
            selectedIndex === -1
              ? 'bg-[var(--cb-primary)] text-white shadow-xs'
              : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)]/80 text-[var(--cb-text)] hover:border-[var(--cb-primary)]'
          }`}
        >
          Overview
        </button>
        {achievements.map((badge, idx) => (
          <button
            key={badge.id}
            type="button"
            onClick={() => selectTrophy(idx)}
            className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-colors sm:text-xs ${
              selectedIndex === idx
                ? 'bg-[var(--cb-primary)] text-white shadow-xs'
                : badge.unlocked
                ? 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)]/80 text-[var(--cb-text)] hover:border-[var(--cb-primary)]'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-muted)]/70 text-[var(--cb-text-muted)] opacity-75 hover:opacity-100'
            }`}
          >
            {badge.title}
          </button>
        ))}
      </div>
    </div>
  );
};
