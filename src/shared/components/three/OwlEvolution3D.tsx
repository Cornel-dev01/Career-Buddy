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
/* Organic procedural geometry & Great Horned Owl texture helpers      */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
};

/** Organic sculpted blob (supports both smooth organic forms and faceted rocks/bark). */
function organicBlob(
  radius: number,
  detail: number,
  sx: number,
  sy: number,
  sz: number,
  jitter = 0.08,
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

/** Tapered conifer tier with subtle organic bough ruffle. */
function facetedCone(
  radius: number,
  height: number,
  radialSegments: number,
  jitter = 0.18,
  seed = 1
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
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

/** Procedural speckled cream Great Horned Owl egg texture. */
function createSpeckledEggTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#f7f1e3');
  grad.addColorStop(0.55, '#ede4d0');
  grad.addColorStop(1, '#dfd2b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle warm mineral speckles & pores
  for (let i = 0; i < 240; i++) {
    const x = hash(i * 13.7 + 1) * 256;
    const y = hash(i * 29.3 + 2) * 256;
    const r = 0.6 + hash(i * 7.1 + 3) * 1.9;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(138, 114, 86, 0.34)'
        : i % 3 === 1
        ? 'rgba(166, 142, 112, 0.25)'
        : 'rgba(104, 82, 60, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Seamless Great Horned Owl torso texture (512px): snow-white throat crescent, mottled breast, barred belly, dark back. */
function createHornedOwlBellyTexture(
  stage: 'fledgling' | 'juvenile' | 'adult'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const isFledgling = stage === 'fledgling';
  const isAdult = stage === 'adult';

  // Base warm buff-cream breast gradient (v=1 top y=0 -> v=0 bottom y=512)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isFledgling) {
    grad.addColorStop(0, '#ddd6c8');
    grad.addColorStop(0.4, '#c4baab');
    grad.addColorStop(0.8, '#a69a89');
    grad.addColorStop(1, '#8c8070');
  } else {
    grad.addColorStop(0, '#f5ecdc');
    grad.addColorStop(0.28, '#e8d5b5');
    grad.addColorStop(0.68, '#cfa97a');
    grad.addColorStop(1, '#b18758');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Dark mottled umber dorsal blend along the sides/back (u near 0 and 1, keeping u=0.5 front bright)
  const drawBackBlend = (x0: number, x1: number) => {
    const bg = ctx.createLinearGradient(x0, 0, x1, 0);
    bg.addColorStop(0, isFledgling ? 'rgba(92, 82, 72, 0.96)' : 'rgba(68, 48, 34, 0.96)');
    bg.addColorStop(0.65, isFledgling ? 'rgba(104, 94, 82, 0.62)' : 'rgba(84, 60, 42, 0.58)');
    bg.addColorStop(1, 'rgba(68, 48, 34, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), 512);
  };
  drawBackBlend(0, 145);
  drawBackBlend(512, 367);

  // Fine horizontal barred Great Horned Owl belly bands (lower two-thirds)
  for (let y = 132; y < 504; y += isFledgling ? 17 : 15) {
    ctx.fillStyle = isFledgling ? 'rgba(68, 60, 52, 0.55)' : 'rgba(44, 28, 18, 0.78)';
    for (let x = 0; x < 512; x += 30) {
      const jitterY = (hash(x * 3.1 + y * 1.7) - 0.5) * 4;
      const w = 18 + hash(x + y) * 12;
      ctx.beginPath();
      ctx.ellipse(x + 14, y + jitterY, w * 0.5, isFledgling ? 3.2 : 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(252, 246, 234, 0.28)';
    ctx.fillRect(0, y + 4.5, 512, 2.5);
  }

  // Bold dark-chocolate mottled upper-breast teardrop streaks right below the white throat bib
  const streakCount = isAdult ? 88 : isFledgling ? 54 : 74;
  for (let i = 0; i < streakCount; i++) {
    const x = 115 + hash(i * 19.3 + 5) * 282;
    const y = 104 + hash(i * 7.9 + 2) * 145;
    ctx.fillStyle = isFledgling ? 'rgba(62, 54, 46, 0.58)' : 'rgba(38, 24, 15, 0.76)';
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      5 + hash(i * 2.1) * 5.5,
      12 + hash(i * 3.3) * 14,
      (hash(i * 4.7) - 0.5) * 0.25,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Iconic snow-white Great Horned Owl throat bib crescent at top-front (u=0.5 -> x=256, y=30..108)
  const bibGrad = ctx.createRadialGradient(256, 70, 12, 256, 74, isAdult ? 102 : 84);
  bibGrad.addColorStop(0, '#fbf8f2');
  bibGrad.addColorStop(0.68, isFledgling ? '#ece6dc' : '#f7f2e8');
  bibGrad.addColorStop(0.92, isFledgling ? 'rgba(232, 224, 212, 0.55)' : 'rgba(244, 236, 222, 0.65)');
  bibGrad.addColorStop(1, 'rgba(244, 236, 222, 0)');
  ctx.fillStyle = bibGrad;
  ctx.beginPath();
  ctx.ellipse(256, 72, isAdult ? 104 : 86, isAdult ? 46 : 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark speckled collar border hugging right underneath the white throat crescent
  if (!isFledgling) {
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * 0.15 + (i / 23) * Math.PI * 0.7;
      const cx = 256 + Math.cos(a) * (isAdult ? 94 : 78);
      const cy = 78 + Math.sin(a) * (isAdult ? 42 : 34);
      ctx.fillStyle = 'rgba(32, 21, 14, 0.85)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 7 + hash(i * 3.7) * 5, 5 + hash(i * 6.1) * 4, a - Math.PI * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Great Horned Owl wing/back plumage: rich umber, warm ochre, and mottled scalloped coverts (512px). */
function createHornedOwlWingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#473324';
  ctx.fillRect(0, 0, 512, 512);

  // Layered scalloped coverts & barred flight feathers
  for (let row = 0; row < 22; row++) {
    const y = row * 24;
    for (let col = 0; col < 14; col++) {
      const x = col * 38 + (row % 2 ? 19 : 0);
      const tone = hash(row * 17 + col * 31);
      ctx.fillStyle =
        tone < 0.32
          ? '#322217'
          : tone < 0.65
          ? '#654933'
          : tone < 0.85
          ? '#8e6b46'
          : '#b48a5b';
      ctx.beginPath();
      ctx.ellipse(x, y + 12, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dark feather rachis + inner bar
      ctx.fillStyle = 'rgba(28, 19, 13, 0.45)';
      ctx.fillRect(x - 1.2, y + 2, 2.4, 18);

      // Warm cream-buff mottled feather edge
      ctx.fillStyle = 'rgba(235, 215, 184, 0.58)';
      ctx.beginPath();
      ctx.ellipse(x, y + 21, 13, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fluffy barred silver-grey & cream down texture for Phase 3 Nestling & Phase 4 Fledgling. */
function createNestlingDownTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#ddd6ca');
  grad.addColorStop(0.5, '#b8b0a3');
  grad.addColorStop(1, '#938b7f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 28; row++) {
    const y = row * 19;
    for (let col = 0; col < 18; col++) {
      const x = col * 30 + (row % 2 ? 15 : 0);
      ctx.fillStyle =
        hash(row * 11 + col * 23) > 0.45
          ? 'rgba(72, 65, 58, 0.44)'
          : 'rgba(244, 238, 228, 0.36)';
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Planar-UV 512px Owl Facial Disc Mask Texture (stage-tuned).
 * Coordinates align pixel-for-pixel with planar UV mapping on buildFacialDiscGeo(1.06, 0.88):
 * Left eye center = (155, 236), Right eye center = (357, 236), Beak bridge = (256, 268).
 */
function createFacialDiscTexture(
  variant: 'nestling' | 'fledgling' | 'juvenile' | 'adult'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const palette = {
    nestling: {
      base: '#9c9488',
      inner: '#ece5da',
      mid: '#cfc6b8',
      outer: '#a69c8e',
      rim: '#2b241f',
      brow: '#f6f1e8',
    },
    fledgling: {
      base: '#7a6c5d',
      inner: '#f2e9db',
      mid: '#d4c3aa',
      outer: '#9b8368',
      rim: '#211913',
      brow: '#faf6ee',
    },
    juvenile: {
      base: '#5c432e',
      inner: '#f6ead4',
      mid: '#d5a46b',
      outer: '#9f6c3c',
      rim: '#1b120c',
      brow: '#fcf8f1',
    },
    adult: {
      base: '#523926',
      inner: '#f7ebd5',
      mid: '#d99e5c',
      outer: '#a46834',
      rim: '#150e09',
      brow: '#fffcf7',
    },
  }[variant];

  ctx.clearRect(0, 0, 512, 512);

  // Soft owl-mask silhouette fill (heart / twin-lobed oval mask)
  const maskPath = () => {
    ctx.beginPath();
    ctx.moveTo(256, 46);
    ctx.bezierCurveTo(378, 42, 474, 130, 472, 256);
    ctx.bezierCurveTo(470, 384, 378, 466, 256, 468);
    ctx.bezierCurveTo(134, 466, 42, 384, 40, 256);
    ctx.bezierCurveTo(38, 130, 134, 42, 256, 46);
    ctx.closePath();
  };

  ctx.save();
  maskPath();
  ctx.clip();

  // Base head/forehead color
  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp dark charcoal-black outer facial disc border framing both cheeks & chin
  const drawDisc = (cx: number, cy: number) => {
    // Bold dark charcoal outer frame
    const rimGrad = ctx.createRadialGradient(cx, cy, 92, cx, cy, 152);
    rimGrad.addColorStop(0, palette.mid);
    rimGrad.addColorStop(0.62, palette.outer);
    rimGrad.addColorStop(0.84, palette.rim);
    rimGrad.addColorStop(0.95, palette.rim);
    rimGrad.addColorStop(1, 'rgba(22, 14, 9, 0)');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.fill();

    // Warm rufous-ochre inner facial disc glow
    const discGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 116);
    discGrad.addColorStop(0, palette.inner);
    discGrad.addColorStop(0.42, palette.mid);
    discGrad.addColorStop(0.86, palette.outer);
    discGrad.addColorStop(1, 'rgba(30, 18, 10, 0)');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 116, 0, Math.PI * 2);
    ctx.fill();

    // Fine radiating owl facial-disc bristles
    for (let a = 0; a < 48; a++) {
      const ang = (a / 48) * Math.PI * 2;
      ctx.strokeStyle =
        a % 2 === 0 ? 'rgba(255, 246, 232, 0.22)' : 'rgba(54, 34, 20, 0.16)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
      ctx.lineTo(cx + Math.cos(ang) * 124, cy + Math.sin(ang) * 124);
      ctx.stroke();
    }

    // Subtle shadowed socket ring right behind each 3D eye
    const sockGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 58);
    sockGrad.addColorStop(0, 'rgba(20, 14, 10, 0.72)');
    sockGrad.addColorStop(0.7, 'rgba(38, 26, 18, 0.25)');
    sockGrad.addColorStop(1, 'rgba(38, 26, 18, 0)');
    ctx.fillStyle = sockGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, Math.PI * 2);
    ctx.fill();
  };

  drawDisc(158, 246);
  drawDisc(354, 246);

  // Soft cream-white inner lore & chin feathering around the beak
  const loreGrad = ctx.createRadialGradient(256, 298, 12, 256, 298, 92);
  loreGrad.addColorStop(0, palette.brow);
  loreGrad.addColorStop(0.55, 'rgba(246, 239, 228, 0.76)');
  loreGrad.addColorStop(1, 'rgba(246, 239, 228, 0)');
  ctx.fillStyle = loreGrad;
  ctx.beginPath();
  ctx.ellipse(256, 298, 78, 86, 0, 0, Math.PI * 2);
  ctx.fill();

  // Finely speckled mottled forehead chevron between the eyebrows (matching the reference!)
  ctx.fillStyle = palette.base;
  ctx.beginPath();
  ctx.moveTo(110, 44);
  ctx.lineTo(402, 44);
  ctx.lineTo(256, 204);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 130; i++) {
    const tY = hash(i * 11.7);
    const y = 48 + tY * 144;
    const halfSpread = (1 - tY * 0.76) * 140;
    const x = 256 + (hash(i * 19.3) - 0.5) * 2 * halfSpread;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(248, 238, 220, 0.65)'
        : i % 3 === 1
        ? 'rgba(32, 22, 14, 0.72)'
        : 'rgba(176, 134, 86, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + hash(i * 3.1) * 4, 7 + hash(i * 5.7) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold snow-white "V" eyebrow arches curving cleanly from nose bridge over the eyes
  ctx.strokeStyle = palette.rim;
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(86, 126);
  ctx.quadraticCurveTo(188, 146, 256, 238);
  ctx.quadraticCurveTo(324, 146, 426, 126);
  ctx.stroke();

  ctx.strokeStyle = palette.brow;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(92, 130);
  ctx.quadraticCurveTo(190, 152, 256, 244);
  ctx.quadraticCurveTo(322, 152, 420, 130);
  ctx.stroke();

  // Subtle dark beak shadow notch right under lore bridge
  ctx.fillStyle = 'rgba(20, 14, 10, 0.55)';
  ctx.beginPath();
  ctx.ellipse(256, 314, 24, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic striated owl iris texture (256px) for piercing golden-yellow or warm dark-amber eyes. */
function createOwlIrisTexture(tone: 'amber' | 'gold'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const isGold = tone === 'gold';
  // Base background around back/sides of eyeball
  ctx.fillStyle = isGold ? '#855808' : '#3a1f08';
  ctx.fillRect(0, 0, 256, 256);

  // Front pole of oriented sphere is u=0.5, v=0.5 -> (128, 128)
  const cx = 128;
  const cy = 128;

  // Dark limbal outer ring + luminous iris glow
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 82);
  if (isGold) {
    grad.addColorStop(0, '#070709');
    grad.addColorStop(0.32, '#070709');
    grad.addColorStop(0.38, '#ffe052');
    grad.addColorStop(0.68, '#f4b91e');
    grad.addColorStop(0.88, '#c67d0c');
    grad.addColorStop(0.97, '#1d140a');
    grad.addColorStop(1, '#140e08');
  } else {
    grad.addColorStop(0, '#070709');
    grad.addColorStop(0.4, '#070709');
    grad.addColorStop(0.46, '#b86c22');
    grad.addColorStop(0.75, '#7c4212');
    grad.addColorStop(0.92, '#2c1708');
    grad.addColorStop(1, '#1a0e06');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris striations
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = isGold
      ? i % 2 === 0
        ? 'rgba(255, 248, 190, 0.35)'
        : 'rgba(148, 86, 8, 0.28)'
      : i % 2 === 0
      ? 'rgba(235, 168, 84, 0.3)'
      : 'rgba(42, 20, 6, 0.3)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
    ctx.lineTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
    ctx.stroke();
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
  ctx.fillStyle = '#5d4635';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 110; i++) {
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(34, 23, 16, 0.42)'
        : i % 3 === 1
        ? 'rgba(132, 106, 82, 0.34)'
        : 'rgba(84, 102, 56, 0.18)';
    ctx.fillRect(
      hash(i * 5.1) * 128,
      hash(i * 11.7) * 128,
      2 + hash(i * 2.3) * 3.5,
      16 + hash(i * 7.9) * 34
    );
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
  ctx.fillStyle = 'rgba(238, 234, 224, 0.94)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 336, 104, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(82, 74, 62, 0.48)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.font = '600 25px Georgia, "Times New Roman", serif';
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
        return checkDark() ? new THREE.Color(0x18231d) : new THREE.Color(0xc7d4c6);
      };
      let isDark = checkDark();

      // Misty woodland backdrop that follows the site's current theme
      const initialBg = getSceneBg();
      scene.background = initialBg.clone();
      const fog = new THREE.FogExp2(initialBg.getHex(), isDark ? 0.029 : 0.026);
      scene.fog = fog;

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = isDark ? 1.04 : 1.12;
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

      // Natural dappled woodland lighting
      const hemiLight = new THREE.HemisphereLight(
        isDark ? 0xb8c8d8 : 0xf7f9f2,
        isDark ? 0x223024 : 0x4f6344,
        isDark ? 1.05 : 1.5
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff3d8, isDark ? 1.65 : 2.2);
      sunLight.position.set(7, 13, 10);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 42;
      const d = 13.5;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const fillLight = new THREE.DirectionalLight(0xdbeafe, isDark ? 0.72 : 0.58);
      fillLight.position.set(-8, 5, 8);
      scene.add(fillLight);

      // ---------- Procedural textures & organic materials ----------
      const eggTex = createSpeckledEggTexture();
      const bellyFledglingTex = createHornedOwlBellyTexture('fledgling');
      const bellyJuvenileTex = createHornedOwlBellyTexture('juvenile');
      const bellyAdultTex = createHornedOwlBellyTexture('adult');
      const wingTex = createHornedOwlWingTexture();
      const nestlingDownTex = createNestlingDownTexture();
      const faceNestlingTex = createFacialDiscTexture('nestling');
      const faceFledglingTex = createFacialDiscTexture('fledgling');
      const faceJuvenileTex = createFacialDiscTexture('juvenile');
      const faceAdultTex = createFacialDiscTexture('adult');
      const irisGoldTex = createOwlIrisTexture('gold');
      const irisAmberTex = createOwlIrisTexture('amber');
      const barkTex = createBarkTexture();
      const disposableTextures: THREE.Texture[] = [
        eggTex,
        bellyFledglingTex,
        bellyJuvenileTex,
        bellyAdultTex,
        wingTex,
        nestlingDownTex,
        faceNestlingTex,
        faceFledglingTex,
        faceJuvenileTex,
        faceAdultTex,
        irisGoldTex,
        irisAmberTex,
        barkTex,
      ];

      const flat = (
        color: number,
        roughness = 0.88,
        extra: Partial<THREE.MeshStandardMaterialParameters> = {}
      ) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true, ...extra });

      const smooth = (
        color: number,
        roughness = 0.78,
        extra: Partial<THREE.MeshStandardMaterialParameters> = {}
      ) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: false, ...extra });

      const mat = {
        ground: flat(0x7c8669, 0.96),
        groundMoss: flat(0x5c7c40, 0.94),
        stone: flat(0x888e86, 0.92),
        stoneDark: flat(0x697068, 0.94),
        bark: flat(0xffffff, 0.92, { map: barkTex }),
        barkDark: flat(0x2d2017, 0.96),
        twigA: smooth(0x6b4e37, 0.92),
        twigB: smooth(0x533b28, 0.94),
        twigC: smooth(0x87684b, 0.9),
        moss: flat(0x5a7e38, 0.9),
        mossBright: flat(0x759948, 0.88),
        fern: smooth(0x4c7838, 0.82, { side: THREE.DoubleSide }),
        fernLight: smooth(0x669448, 0.8, { side: THREE.DoubleSide }),
        grass: smooth(0x5f873f, 0.86, { side: THREE.DoubleSide }),
        foliage: flat(0x61804d, 0.9),
        foliageDark: flat(0x45633b, 0.92),
        pineDark: flat(0x28432b, 0.92),
        pineMid: flat(0x385937, 0.9),
        pineLight: flat(0x4a7044, 0.88),
        leafOlive: flat(0x597944, 0.88),
        leafSunlit: flat(0x769653, 0.86),
        eggSmooth: new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: eggTex,
          roughness: 0.44,
          metalness: 0,
        }),
        chickCream: smooth(0xf0e8d4, 0.92),
        chickDown: smooth(0xe4d7bc, 0.94),
        chickPink: smooth(0xe5a899, 0.72),
        mouthPink: smooth(0xd17972, 0.62),
        nestlingGrey: smooth(0xffffff, 0.92, { map: nestlingDownTex }),
        nestlingBarred: smooth(0x7c7469, 0.9),
        nestlingLight: smooth(0xd6cec0, 0.88),
        owlBellyFledgling: smooth(0xffffff, 0.86, { map: bellyFledglingTex }),
        owlBellyJuvenile: smooth(0xffffff, 0.84, { map: bellyJuvenileTex }),
        owlBellyAdult: smooth(0xffffff, 0.84, { map: bellyAdultTex }),
        owlWing: smooth(0xffffff, 0.82, { map: wingTex }),
        owlFaceNestling: smooth(0xffffff, 0.84, {
          map: faceNestlingTex,
          alphaTest: 0.35,
        }),
        owlFaceFledgling: smooth(0xffffff, 0.82, {
          map: faceFledglingTex,
          alphaTest: 0.35,
        }),
        owlFaceJuvenile: smooth(0xffffff, 0.8, {
          map: faceJuvenileTex,
          alphaTest: 0.35,
        }),
        owlFaceAdult: smooth(0xffffff, 0.8, {
          map: faceAdultTex,
          alphaTest: 0.35,
        }),
        owlThroat: smooth(0xf8f3ea, 0.85),
        owlRufous: smooth(0xc5915b, 0.84),
        owlUmber: smooth(0x3a271a, 0.84),
        owlOchre: smooth(0xb58652, 0.82),
        owlCharcoal: smooth(0x1f1712, 0.85),
        owlLeg: smooth(0xdcd0bc, 0.88),
        beakDark: smooth(0x282523, 0.36),
        toe: smooth(0x8c7b6e, 0.75),
        claw: smooth(0x1b1715, 0.3),
        eyeLine: smooth(0x3a2a22, 0.8),
        irisGold: new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: irisGoldTex,
          emissive: 0x3b2600,
          emissiveIntensity: 0.22,
          roughness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
        irisAmber: new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: irisAmberTex,
          roughness: 0.14,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
        pupil: new THREE.MeshPhysicalMaterial({
          color: 0x07070a,
          roughness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
        }),
        eyelid: smooth(0x523c2b, 0.85),
        glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      };

      const castAll = (obj: THREE.Object3D) =>
        obj.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
          }
        });

      // ---------- Living Woodland Diorama ----------
      const world = new THREE.Group();
      scene.add(world);

      const groundGeo = new THREE.BoxGeometry(26, 1.2, 8.5, 28, 1, 10);
      const gp = groundGeo.attributes.position;
      for (let i = 0; i < gp.count; i++) {
        if (gp.getY(i) > 0) {
          const x = gp.getX(i);
          const z = gp.getZ(i);
          gp.setY(
            i,
            gp.getY(i) + Math.sin(x * 0.65) * 0.1 + Math.cos(z * 1.25 + x) * 0.07
          );
        }
      }
      groundGeo.computeVertexNormals();
      const ground = new THREE.Mesh(groundGeo, mat.ground);
      ground.position.y = -0.46;
      ground.receiveShadow = true;
      world.add(ground);

      // Foreground mossy stone ledges (under Phases 2–4, matching the reference)
      [
        { x: -4.7, y: 0.04, z: 0.72, sx: 2.3, sy: 0.22, sz: 1.7, rotY: 0.08 },
        { x: -1.9, y: 0.08, z: 0.65, sx: 2.5, sy: 0.28, sz: 1.85, rotY: -0.06 },
        { x: 0.65, y: 0.02, z: 1.0, sx: 2.1, sy: 0.2, sz: 1.5, rotY: 0.14 },
        { x: -7.5, y: 0.0, z: 1.35, sx: 2.2, sy: 0.18, sz: 1.35, rotY: -0.1 },
      ].forEach((slab, idx) => {
        const stone = new THREE.Mesh(
          organicBlob(0.55, 1, slab.sx, slab.sy, slab.sz, 0.18, idx * 7 + 50),
          idx % 2 === 0 ? mat.stone : mat.stoneDark
        );
        stone.position.set(slab.x, slab.y, slab.z);
        stone.rotation.y = slab.rotY;
        stone.receiveShadow = true;
        stone.castShadow = true;
        world.add(stone);
      });

      // Soft mossy cushions across the stones and floor
      [
        [-6.3, 1.35, 1.4],
        [-3.4, 1.2, 1.15],
        [-2.8, -1.5, 1.5],
        [0.4, 1.4, 1.1],
        [3.6, -1.8, 1.5],
        [6.4, 1.1, 1.2],
        [-8.8, 1.6, 1.3],
      ].forEach(([mx, mz, ms], i) => {
        const m = new THREE.Mesh(
          organicBlob(0.65 * ms, 1, 1.5, 0.24, 1.05, 0.28, i + 3),
          i % 2 === 0 ? mat.groundMoss : mat.mossBright
        );
        m.position.set(mx, 0.13, mz);
        m.receiveShadow = true;
        world.add(m);
      });

      // Sculpted hollow woodland tree trunk framing Phase 1 Nest (left)
      const hollowTree = new THREE.Group();
      const trunkMain = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 2.55, 7.8, 11, 4),
        mat.bark
      );
      trunkMain.position.set(-8.1, 3.4, -1.55);
      hollowTree.add(trunkMain);

      // Left & right bark walls framing the hollow cavity
      [-1.35, 1.15].forEach((sideX, idx) => {
        const wall = new THREE.Mesh(
          organicBlob(0.95, 1, 0.62, 2.8, 1.1, 0.24, 61 + idx),
          mat.bark
        );
        wall.position.set(-7.6 + sideX, 1.85, -0.15);
        hollowTree.add(wall);
      });

      // Deep dark tree hollow behind the twig nest
      const hollowCavity = new THREE.Mesh(
        organicBlob(1.22, 2, 1.0, 1.45, 0.45, 0.12, 7),
        mat.barkDark
      );
      hollowCavity.position.set(-7.6, 1.25, -0.35);
      hollowTree.add(hollowCavity);

      // Root flares & moss draping down the hollow trunk
      [
        [-9.4, 0.45, -0.1, 0.85, 0.55, 1.3],
        [-6.3, 0.4, 0.35, 0.7, 0.48, 1.15],
      ].forEach(([rx, ry, rz, sx, sy, sz], i) => {
        const root = new THREE.Mesh(organicBlob(0.8, 1, sx, sy, sz, 0.22, 80 + i), mat.bark);
        root.position.set(rx, ry, rz);
        hollowTree.add(root);
      });

      const trunkMoss = new THREE.Mesh(
        organicBlob(0.85, 1, 0.55, 1.85, 0.55, 0.28, 9),
        mat.mossBright
      );
      trunkMoss.position.set(-6.35, 2.8, -0.7);
      hollowTree.add(trunkMoss);
      castAll(hollowTree);
      world.add(hollowTree);

      // ---------- Lush multi-layered woodland forest & swaying vegetation ----------
      const swayNodes: {
        group: THREE.Object3D;
        baseRotZ: number;
        baseRotX: number;
        phase: number;
        speed: number;
        amp: number;
      }[] = [];

      /** Arched woodland fern rosette with paired leaflets fanning along curved fronds. */
      const buildFernRosette = (seed: number, scale: number) => {
        const rosette = new THREE.Group();
        const frondCount = 6 + (seed % 3);
        const frondMat = seed % 2 === 0 ? mat.fern : mat.fernLight;

        for (let f = 0; f < frondCount; f++) {
          const frond = new THREE.Group();
          const yaw = (f / frondCount) * Math.PI * 2 + hash(seed + f * 3.1) * 0.45;
          const arch = 0.42 + hash(seed + f * 5.7) * 0.35;
          frond.rotation.y = yaw;
          frond.rotation.x = arch;

          const segments = 5;
          for (let s = 0; s < segments; s++) {
            const t = (s + 1) / segments;
            const bladeW = (0.34 - t * 0.22) * scale;
            const bladeL = 0.26 * scale;
            const leaf = new THREE.Mesh(
              new THREE.ConeGeometry(bladeW, bladeL, 3),
              frondMat
            );
            leaf.scale.set(1.2, 1, 0.14);
            leaf.position.set(0, s * 0.2 * scale + 0.12 * scale, s * 0.07 * scale);
            leaf.rotation.x = 0.25 + t * 0.45;
            frond.add(leaf);
          }

          rosette.add(frond);
        }

        swayNodes.push({
          group: rosette,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed * 4.3) * Math.PI * 2,
          speed: 1.2 + hash(seed * 7.1) * 0.6,
          amp: 0.04 + hash(seed * 2.9) * 0.025,
        });
        return rosette;
      };

      /** Wild forest grass tuft (clustered curved blades). */
      const buildGrassTuft = (seed: number, scale: number) => {
        const tuft = new THREE.Group();
        const blades = 7;
        for (let b = 0; b < blades; b++) {
          const h = (0.38 + hash(seed + b * 4.1) * 0.35) * scale;
          const blade = new THREE.Mesh(
            new THREE.ConeGeometry(0.035 * scale, h, 3),
            b % 2 === 0 ? mat.grass : mat.mossBright
          );
          const a = (b / blades) * Math.PI * 2 + hash(seed + b) * 0.6;
          blade.position.set(Math.cos(a) * 0.08 * scale, h * 0.45, Math.sin(a) * 0.08 * scale);
          blade.rotation.set(Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);
          tuft.add(blade);
        }
        swayNodes.push({
          group: tuft,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed * 9.1) * Math.PI * 2,
          speed: 1.6 + hash(seed * 3.7) * 0.7,
          amp: 0.055,
        });
        return tuft;
      };

      // Place lush ferns around the tree hollow, mossy stones, and mid-ground ridge
      [
        [-9.2, 0.12, 1.2, 1.05],
        [-6.1, 0.14, 1.45, 0.92],
        [-5.6, 0.15, -1.2, 1.25],
        [-3.4, 0.12, -1.65, 1.15],
        [-0.4, 0.12, -1.45, 1.2],
        [2.2, 0.12, -1.8, 1.1],
        [4.8, 0.12, -1.5, 1.25],
        [7.6, 0.12, -1.6, 1.18],
        [10.4, 0.12, -1.4, 1.22],
        [3.1, 0.1, 1.55, 0.85],
        [6.8, 0.1, 1.45, 0.9],
        [9.8, 0.1, 1.2, 0.95],
      ].forEach(([fx, fy, fz, fs], idx) => {
        const fern = buildFernRosette(idx * 13 + 7, fs);
        fern.position.set(fx, fy, fz);
        world.add(fern);
      });

      // Scatter wild grass tufts around the mossy stones and perch base
      [
        [-8.6, 1.8, 0.9],
        [-6.5, 1.85, 0.85],
        [-4.0, 1.75, 0.8],
        [-2.5, 1.85, 0.9],
        [-0.8, 1.7, 0.85],
        [1.4, 1.7, 0.9],
        [4.1, 1.65, 0.85],
        [6.2, 1.75, 0.95],
        [8.4, 1.6, 0.9],
        [10.8, 1.5, 0.95],
        [-4.5, -1.2, 1.1],
        [-1.2, -1.3, 1.05],
        [3.5, -1.2, 1.15],
        [7.1, -1.1, 1.1],
        [9.4, -1.3, 1.05],
      ].forEach(([gx, gz, gs], idx) => {
        const tuft = buildGrassTuft(idx * 19 + 3, gs);
        tuft.position.set(gx, 0.08, gz);
        world.add(tuft);
      });

      const buildPineTree = (seed: number, heightScale: number) => {
        const tree = new THREE.Group();
        const trunkH = 2.7 * heightScale;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14 * heightScale, 0.34 * heightScale, trunkH, 7),
          mat.bark
        );
        stem.position.y = trunkH * 0.45;
        tree.add(stem);

        const canopy = new THREE.Group();
        canopy.position.y = trunkH * 0.54;
        const pineMats = [mat.pineDark, mat.pineMid, mat.pineLight];
        const tiers = 4;
        for (let t = 0; t < tiers; t++) {
          const frac = t / (tiers - 1);
          const radius = (1.68 - frac * 0.96) * heightScale;
          const coneH = (2.18 - frac * 0.42) * heightScale;
          const tierMesh = new THREE.Mesh(
            facetedCone(radius, coneH, 8, 0.24, seed + t * 13),
            pineMats[Math.min(pineMats.length - 1, Math.floor((t + (seed % 2)) / 2))]
          );
          tierMesh.position.y = t * 1.12 * heightScale + coneH * 0.35;
          tierMesh.rotation.y = hash(seed + t * 7.3) * Math.PI * 2;
          canopy.add(tierMesh);
        }
        tree.add(canopy);
        const leanZ = (hash(seed + 1.9) - 0.5) * 0.07;
        tree.rotation.z = leanZ;
        swayNodes.push({
          group: canopy,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed + 4.1) * Math.PI * 2,
          speed: 0.72 + hash(seed + 8.3) * 0.42,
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

          const puffMain = new THREE.Mesh(
            organicBlob(b.puff * heightScale, 1, 1.2, 0.78, 1.05, 0.28, seed + bi * 19),
            boughMats[(seed + bi) % boughMats.length]
          );
          puffMain.position.set(dx * 0.95, b.yOff * heightScale + 0.35 * heightScale, dz * 0.95);
          canopy.add(puffMain);

          const puffSub = new THREE.Mesh(
            organicBlob(b.puff * 0.72 * heightScale, 1, 1.1, 0.72, 1.0, 0.3, seed + bi * 31 + 7),
            boughMats[(seed + bi + 2) % boughMats.length]
          );
          puffSub.position.set(
            dx * 1.18,
            (b.yOff + 0.55) * heightScale,
            dz * 0.82 + 0.25 * heightScale
          );
          canopy.add(puffSub);
        });

        const topCrown = new THREE.Mesh(
          organicBlob(1.15 * heightScale, 1, 1.18, 0.82, 1.12, 0.26, seed + 91),
          boughMats[(seed + 3) % boughMats.length]
        );
        topCrown.position.set(0, 1.75 * heightScale, 0);
        canopy.add(topCrown);

        tree.add(canopy);
        const leanZ = (hash(seed + 5.2) - 0.5) * 0.08;
        tree.rotation.z = leanZ;
        swayNodes.push({
          group: canopy,
          baseRotZ: 0,
          baseRotX: 0,
          phase: hash(seed + 9.4) * Math.PI * 2,
          speed: 0.65 + hash(seed + 6.1) * 0.4,
          amp: 0.016 + hash(seed + 3.3) * 0.012,
        });
        return tree;
      };

      // Dense 3-layer woodland treeline (36 conifers & branching broadleaf oaks)
      const forestLayout: { x: number; z: number; scale: number; kind: 'pine' | 'oak' }[] = [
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

      // Woodland shrubs & mossy boulders along back ridge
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
          organicBlob(0.75 * bs, 1, 1.35, 0.72, 1.1, 0.28, idx * 11 + 3),
          idx % 2 === 0 ? mat.moss : mat.leafOlive
        );
        puffA.position.y = 0.35 * bs;
        bush.add(puffA);
        const puffB = new THREE.Mesh(
          organicBlob(0.52 * bs, 1, 1.2, 0.68, 1.0, 0.3, idx * 11 + 9),
          mat.foliageDark
        );
        puffB.position.set(0.45 * bs, 0.26 * bs, 0.22 * bs);
        bush.add(puffB);
        bush.position.set(bx, 0, bz);
        world.add(bush);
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

      // Mossy fallen perch branch rising to the right (Phases 4–6) — sturdy woodland bough
      const branchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.7, 0.24, 0.62),
        new THREE.Vector3(1.5, 0.68, 0.45),
        new THREE.Vector3(4.75, 1.06, 0.3),
        new THREE.Vector3(8.2, 1.46, 0.2),
        new THREE.Vector3(11.1, 2.08, -0.28),
      ]);
      const branch = new THREE.Mesh(
        new THREE.TubeGeometry(branchCurve, 26, 0.28, 10, false),
        mat.bark
      );
      castAll(branch);
      world.add(branch);

      // Forked offshoot twigs & moss patches along the perch
      const twigCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(6.8, 1.28, 0.25),
        new THREE.Vector3(9.3, 0.9, 1.05),
        new THREE.Vector3(11.1, 0.64, 1.55),
      ]);
      const twig = new THREE.Mesh(new THREE.TubeGeometry(twigCurve, 12, 0.14, 7, false), mat.bark);
      castAll(twig);
      world.add(twig);

      [
        [0.4, 0.62, 0.52, 0.46],
        [3.1, 1.02, 0.38, 0.52],
        [6.4, 1.42, 0.26, 0.48],
        [9.6, 1.9, -0.05, 0.42],
      ].forEach(([mx, my, mz, ms], idx) => {
        const bm = new THREE.Mesh(
          organicBlob(ms, 1, 1.65, 0.42, 1.0, 0.25, 130 + idx),
          idx % 2 === 0 ? mat.moss : mat.mossBright
        );
        bm.position.set(mx, my, mz);
        world.add(bm);
      });

      // ---------- Shared bird helpers (seamless raptor bodies & precision sculpted owl faces) ----------

      /** Soft rounded overlapping down puffs (subtle & feathery for young stages). */
      const addPlushDownPuffs = (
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
        const puffGeo = new THREE.SphereGeometry(1, 9, 7);
        for (let i = 0; i < count; i++) {
          const a = hash(seed + i * 3.17) * Math.PI * 2;
          const b = (hash(seed + i * 7.73) - 0.5) * Math.PI * 0.82;
          const s = size * (0.72 + hash(seed + i * 5.3) * 0.46);
          const puff = new THREE.Mesh(puffGeo, material);
          puff.scale.set(s * 1.12, s * 0.86, s * 1.0);
          puff.position.set(
            cx + Math.cos(a) * Math.cos(b) * rx,
            cy + Math.sin(b) * ry,
            cz + Math.sin(a) * Math.cos(b) * rz
          );
          parent.add(puff);
        }
      };

      /**
       * Seamless perched raptor teardrop torso (LatheGeometry with clean horizontal UVs).
       * After mesh.rotation.y = Math.PI, u=0.5 faces +Z front and the UV seam sits hidden at -Z back.
       */
      const buildOwlTorsoGeo = (widthScale: number, heightScale: number, depthScale: number) => {
        const profile: [number, number][] = [
          [0.001, -0.06],
          [0.26, 0.02],
          [0.5, 0.22],
          [0.68, 0.52],
          [0.77, 0.86],
          [0.75, 1.16],
          [0.64, 1.38],
          [0.49, 1.52],
          [0.001, 1.58],
        ];
        const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
        const geo = new THREE.LatheGeometry(pts, 36);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const t = Math.max(0, Math.min(1, y / 1.55));
          // Proud curved chest in front (-Z before rotY=PI) & sleek raptor back taper toward rump
          const breastCurve = Math.sin(t * Math.PI) * 0.13;
          const rumpShift = (1 - t) * (1 - t) * 0.22; // shifts lower rump gently backward (+Z before rotY=PI)
          const zFront = z < 0 ? -breastCurve * (Math.abs(z) / 0.78) : 0;
          pos.setXYZ(i, x * widthScale, y * heightScale, (z + zFront + rumpShift) * depthScale);
        }
        geo.computeVertexNormals();
        return geo;
      };

      /**
       * Sleek, cupped teardrop folded raptor wing shell that hugs the torso tightly
       * (geometry rotation baked before vertex sculpting so X/Z never swap).
       */
      const buildFoldedWingGeo = (side: number, heightScale: number, thickness = 0.34) => {
        const geo = new THREE.SphereGeometry(0.54, 24, 18);
        geo.rotateY(side * Math.PI * 0.5);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i);
          let y = pos.getY(i);
          let z = pos.getZ(i);

          // Normalized height: +1 at shoulder top, -1 at primary wingtip
          const ny = y / 0.54;
          // Taper cleanly toward bottom wingtip while keeping full rounded shoulder at top
          const tipTaper = ny < 0 ? 1 + ny * 0.54 : 1 - ny * 0.14;
          // Sweep wingtip smoothly backward along the flank
          const backSweep = ny < 0 ? ny * 0.32 : -ny * 0.04;
          // Cup inner side gently around the torso barrel
          const isOuter = x * side > 0;
          const cup = isOuter ? 1.0 : 0.42;

          x = x * thickness * cup * (0.72 + 0.28 * tipTaper) - side * Math.max(0, -ny) * 0.14;
          y = y * 1.48 * heightScale;
          z = z * 0.92 * tipTaper + backSweep;

          pos.setXYZ(i, x, y, z);
        }
        geo.computeVertexNormals();
        return geo;
      };

      /**
       * Sculpted Owl Cranium with baked front-aligned UVs and gently flattened,
       * twin-dished front face plane (z <= 0.455) so the facial disc & eyes NEVER clip.
       */
      const buildOwlHeadGeo = (sx = 1.14, sy = 0.92, sz = 0.96) => {
        const geo = new THREE.SphereGeometry(0.58, 32, 24);
        geo.rotateY(-Math.PI * 0.5); // Bake front UV alignment BEFORE sculpting
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i) * sx;
          let y = pos.getY(i) * sy;
          let z = pos.getZ(i) * sz;

          // Gently flatten top crown slightly like a real Great Horned Owl
          if (y > 0.32) {
            y = 0.32 + (y - 0.32) * 0.84;
          }
          // Flatten front face plane smoothly to z ≈ 0.45 and carve subtle eye hollows
          if (z > 0.22) {
            z = 0.22 + (z - 0.22) * 0.68;
            const dL = (x + 0.205) * (x + 0.205) + (y - 0.035) * (y - 0.035);
            const dR = (x - 0.205) * (x - 0.205) + (y - 0.035) * (y - 0.035);
            const eyeDish = 0.028 * (Math.exp(-dL / 0.024) + Math.exp(-dR / 0.024));
            z -= eyeDish;
          }
          pos.setXYZ(i, x, y, z);
        }
        geo.computeVertexNormals();
        return geo;
      };

      /**
       * Planar-UV sculpted curved owl facial disc shield sitting cleanly proud of buildOwlHeadGeo.
       * Exact 1:1 planar UV match with createFacialDiscTexture().
       */
      const buildFacialDiscGeo = (width = 1.06, height = 0.88) => {
        const geo = new THREE.PlaneGeometry(width, height, 28, 22);
        const pos = geo.attributes.position;
        const halfW = width * 0.5;
        const halfH = height * 0.5;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const nx = x / halfW;
          const ny = y / halfH;
          const r2 = nx * nx + ny * ny;

          // Curved facial dome wrapping smoothly around the flattened cranium (zero clipping!)
          let z = 0.506 - r2 * 0.135;
          // Subtle concave dish right behind each eye so the eyes nestle naturally
          const dL = (x + 0.205) * (x + 0.205) + (y - 0.035) * (y - 0.035);
          const dR = (x - 0.205) * (x - 0.205) + (y - 0.035) * (y - 0.035);
          z -= 0.024 * (Math.exp(-dL / 0.024) + Math.exp(-dR / 0.024));
          // Slight soft bridge ridge between the eyes leading down to the beak
          z += 0.016 * Math.exp(-(x * x) / 0.012 - (y - 0.01) * (y - 0.01) / 0.04);

          pos.setXYZ(i, x, y, z);
        }
        geo.computeVertexNormals();
        return geo;
      };

      /** Smoothly curved, downward-hooked raptor beak built along a 3D CatmullRom spine. */
      const makeHookedBeak = (scale = 1) => {
        const g = new THREE.Group();
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.01, 0.0),
          new THREE.Vector3(0, -0.025, 0.095),
          new THREE.Vector3(0, -0.095, 0.135),
          new THREE.Vector3(0, -0.185, 0.11),
        ]);
        const segments = 14;
        const radial = 10;
        const frames = curve.computeFrenetFrames(segments, false);
        const positions: number[] = [];
        const indices: number[] = [];

        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const p = curve.getPointAt(t);
          const N = frames.normals[i];
          const B = frames.binormals[i];
          // Broad arched bill at cere, tapering cleanly to a crisp curved tip
          const rX = (1 - t * 0.88) * 0.068 * scale;
          const rY = (1 - t * 0.84) * 0.076 * scale;
          for (let j = 0; j <= radial; j++) {
            const a = (j / radial) * Math.PI * 2;
            const ca = Math.cos(a) * rY;
            const sa = Math.sin(a) * rX;
            positions.push(
              p.x * scale + N.x * ca + B.x * sa,
              p.y * scale + N.y * ca + B.y * sa,
              p.z * scale + N.z * ca + B.z * sa
            );
          }
        }
        for (let i = 0; i < segments; i++) {
          for (let j = 0; j < radial; j++) {
            const a = i * (radial + 1) + j;
            const b = (i + 1) * (radial + 1) + j;
            const c = b + 1;
            const d = a + 1;
            indices.push(a, d, b, b, d, c);
          }
        }
        const beakGeo = new THREE.BufferGeometry();
        beakGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        beakGeo.setIndex(indices);
        beakGeo.computeVertexNormals();
        g.add(new THREE.Mesh(beakGeo, mat.beakDark));
        return g;
      };

      /** Focused, luminous Great Horned Owl eye with striated iris texture, brow hood & blinking eyelid. */
      const makeHornedOwlEye = (r: number, irisMat: THREE.Material, side: number, hooded = true) => {
        const g = new THREE.Group();
        const eyeGeo = new THREE.SphereGeometry(r, 20, 16);
        eyeGeo.rotateY(-Math.PI * 0.5); // Places iris texture center (u=0.5, v=0.5) dead-front +Z!
        const iris = new THREE.Mesh(eyeGeo, irisMat);
        g.add(iris);

        // Deep glossy pupil & crisp twin catchlights
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.44, 14, 12), mat.pupil);
        pupil.scale.set(1, 1, 0.55);
        pupil.position.set(0, 0, r * 0.78);
        g.add(pupil);

        const glintMain = new THREE.Mesh(new THREE.SphereGeometry(r * 0.19, 8, 6), mat.glint);
        glintMain.position.set(-r * 0.26, r * 0.26, r * 0.97);
        g.add(glintMain);

        const glintSub = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 6, 6), mat.glint);
        glintSub.position.set(r * 0.22, -r * 0.2, r * 0.94);
        g.add(glintSub);

        // Subtle angled upper brow-hood giving a wise, calm, focused Great Horned Owl gaze
        if (hooded) {
          const hood = new THREE.Mesh(
            new THREE.SphereGeometry(r * 1.07, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.34),
            mat.owlCharcoal
          );
          hood.rotation.set(0.18, 0, side * 0.22);
          g.add(hood);
        }

        // Upper blinking eyelid shell (scaled in Y during periodic blinks)
        const lid = new THREE.Mesh(
          new THREE.SphereGeometry(r * 1.11, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
          mat.eyelid
        );
        lid.rotation.x = -Math.PI * 0.08;
        lid.scale.y = 0.05;
        g.add(lid);

        g.userData.eyelid = lid;
        return g;
      };

      const makeFoot = (toeMat: THREE.Material, size: number, grip: boolean) => {
        const foot = new THREE.Group();
        [-0.38, 0, 0.38].forEach((a) => {
          const toe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.048 * size, 0.034 * size, 0.28 * size, 7),
            toeMat
          );
          toe.rotation.x = grip ? Math.PI * 0.62 : Math.PI * 0.48;
          toe.rotation.z = -a;
          toe.position.set(Math.sin(a) * 0.12 * size, grip ? -0.02 : 0.02, 0.13 * size);
          foot.add(toe);
          if (grip) {
            const claw = new THREE.Mesh(
              new THREE.ConeGeometry(0.028 * size, 0.14 * size, 6),
              mat.claw
            );
            claw.rotation.x = Math.PI * 0.92;
            claw.position.set(Math.sin(a) * 0.2 * size, -0.11 * size, 0.23 * size);
            foot.add(claw);
          }
        });
        return foot;
      };

      /* ============== PHASE 1: SPECKLED EGG IN WOVEN TWIG NEST ============== */
      function buildEggNest() {
        const g = new THREE.Group();
        const twigMats = [mat.twigA, mat.twigB, mat.twigC];

        // 65+ interlaced woven twigs forming a deep, rustic bird nest cup
        for (let ring = 0; ring < 5; ring++) {
          const count = 12 + ring * 3;
          const radius = 0.6 + ring * 0.12;
          const yBase = 0.1 + ring * 0.14;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + ring * 0.47;
            const len = 0.6 + hash(i * 7 + ring * 19) * 0.45;
            const thick = 0.026 + hash(i * 3 + ring * 11) * 0.022;
            const stick = new THREE.Mesh(
              new THREE.CylinderGeometry(thick * 0.72, thick, len, 5),
              twigMats[(i + ring) % twigMats.length]
            );
            stick.position.set(
              Math.cos(a) * radius,
              yBase + (hash(i * 11 + ring) - 0.5) * 0.07,
              Math.sin(a) * radius
            );
            stick.rotation.set(
              Math.PI * 0.5 + (hash(i * 5 + ring) - 0.5) * 0.42,
              0,
              a + (hash(i * 9 + ring) - 0.5) * 0.35
            );
            g.add(stick);
          }
        }

        // Soft mossy inner nest lining
        const innerCup = new THREE.Mesh(
          organicBlob(0.64, 2, 1.0, 0.34, 1.0, 0.1, 4),
          mat.twigB
        );
        innerCup.position.y = 0.24;
        g.add(innerCup);

        const mossRim = new THREE.Mesh(
          organicBlob(0.68, 1, 1.05, 0.18, 1.05, 0.2, 8),
          mat.moss
        );
        mossRim.position.set(0.05, 0.15, 0.2);
        g.add(mossRim);

        // Smooth realistic speckled egg (LatheGeometry)
        const pts: THREE.Vector2[] = [];
        const EGG_HALF_H = 0.56;
        const EGG_R = 0.4;
        for (let i = 0; i <= 40; i++) {
          const th = (i / 40) * Math.PI;
          const y = -Math.cos(th) * EGG_HALF_H;
          const r = Math.sin(th) * EGG_R * (1 + 0.14 * Math.cos(th));
          pts.push(new THREE.Vector2(Math.max(0.0001, r), y));
        }
        const egg = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat.eggSmooth);
        egg.position.set(0, 0.88, 0.04);
        egg.rotation.z = -0.06;
        g.add(egg);

        castAll(g);
        g.userData.animPart = egg;
        g.userData.animType = 'egg';
        return g;
      }

      /* ============== PHASE 2: HATCHLING (seamless pear cream fluffball, proud closed rosy eyelids, gaping chirp) ============== */
      function buildHatchling() {
        const g = new THREE.Group();

        // Scattered nest twigs under hatchling
        for (let i = 0; i < 10; i++) {
          const a = hash(i * 9.3) * Math.PI * 2;
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.58, 5), mat.twigA);
          st.position.set(Math.cos(a) * 0.52, 0.04, Math.sin(a) * 0.4);
          st.rotation.set(Math.PI * 0.5, 0, a + 0.6);
          g.add(st);
        }

        const torso = new THREE.Group();
        g.add(torso);

        // Smooth pear-shaped sitting newborn chick body (wide base tapering naturally up to shoulders)
        const chickProfile: [number, number][] = [
          [0.001, 0.0],
          [0.54, 0.08],
          [0.72, 0.34],
          [0.7, 0.66],
          [0.56, 0.96],
          [0.44, 1.16],
          [0.001, 1.24],
        ];
        const body = new THREE.Mesh(
          new THREE.LatheGeometry(
            chickProfile.map(([r, y]) => new THREE.Vector2(r, y)),
            28
          ),
          mat.chickCream
        );
        body.scale.set(1.02, 1.0, 0.96);
        torso.add(body);

        // Subtle rosy-pink newborn skin peek on chest
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), mat.chickPink);
        belly.scale.set(0.88, 0.85, 0.48);
        belly.position.set(0, 0.48, 0.52);
        torso.add(belly);

        // Soft wispy cream down puffs hugging body contour
        addPlushDownPuffs(torso, mat.chickCream, 20, 0, 0.58, -0.02, 0.64, 0.46, 0.56, 0.13, 23);

        // Neat stubby downturned fuzzy wings tucked cleanly against the flanks
        [-1, 1].forEach((side) => {
          const w = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat.chickDown);
          w.scale.set(0.55, 1.18, 0.82);
          w.position.set(side * 0.64, 0.56, 0.04);
          w.rotation.z = side * -0.26;
          torso.add(w);
        });

        // Cute sturdy sitting pink legs sticking forward
        [-0.26, 0.26].forEach((x) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.36, 8), mat.chickPink);
          leg.rotation.x = Math.PI / 2.25;
          leg.position.set(x, 0.16, 0.58);
          g.add(leg);
          const foot = makeFoot(mat.chickPink, 0.98, false);
          foot.position.set(x, 0.07, 0.72);
          g.add(foot);
        });

        // Expressive tilted newborn head with proud sleepy pink eyelids & gaping chirping beak
        const head = new THREE.Group();
        head.position.set(0.05, 1.18, 0.06);
        head.rotation.set(-0.2, 0.16, -0.12);
        torso.add(head);

        // Gently flattened-front chick skull so eyelids & beak sit cleanly proud
        const skull = new THREE.Mesh(buildOwlHeadGeo(0.92, 0.88, 0.9), mat.chickCream);
        head.add(skull);

        // Soft rosy face blush under eyelids
        const faceBlush = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat.chickPink);
        faceBlush.scale.set(1.02, 0.72, 0.42);
        faceBlush.position.set(0, -0.02, 0.34);
        head.add(faceBlush);

        // Delicate fluffy cream crown & cheek down
        addPlushDownPuffs(head, mat.chickCream, 16, 0, 0.22, -0.04, 0.46, 0.28, 0.42, 0.11, 26);

        // Plump proud closed sleepy rosy eyelids + crisp dark sleeping crease lines
        [-0.19, 0.19].forEach((x) => {
          const eyePad = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), mat.chickPink);
          eyePad.scale.set(1.18, 0.82, 0.52);
          eyePad.position.set(x, 0.07, 0.45);
          head.add(eyePad);

          const lidCrease = new THREE.Mesh(
            new THREE.TorusGeometry(0.095, 0.017, 6, 14, Math.PI),
            mat.eyeLine
          );
          lidCrease.rotation.z = Math.PI;
          lidCrease.position.set(x, 0.055, 0.515);
          head.add(lidCrease);
        });

        // Expressive open gaping chirping beak with rosy interior mouth & animated lower jaw
        const upper = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 8), mat.beakDark);
        upper.rotation.x = Math.PI * 0.42;
        upper.position.set(0, -0.02, 0.58);
        head.add(upper);

        const lower = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.29, 8), mat.chickPink);
        lower.rotation.x = Math.PI * 0.68;
        lower.position.set(0, -0.17, 0.53);
        head.add(lower);

        const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), mat.mouthPink);
        mouth.scale.set(1.0, 0.88, 0.85);
        mouth.position.set(0, -0.1, 0.47);
        head.add(mouth);

        castAll(g);
        g.userData.animPart = head;
        g.userData.breathPart = torso;
        g.userData.jawPart = lower;
        g.userData.animType = 'chirp';
        return g;
      }

      /* ============== PHASE 3: NESTLING (seamless round barred-grey pear owlet + planar-UV facial disc) ============== */
      function buildNestling() {
        const g = new THREE.Group();
        const torso = new THREE.Group();
        g.add(torso);

        // Seamless plump pear-shaped barred-grey owlet torso
        const body = new THREE.Mesh(buildOwlTorsoGeo(0.95, 0.88, 0.94), mat.nestlingGrey);
        body.rotation.y = Math.PI;
        body.position.y = 0.08;
        torso.add(body);

        // Sleek contoured fluffy wings hugging the sides cleanly (zero detached shoulder balls)
        [-1, 1].forEach((side) => {
          const wing = new THREE.Mesh(buildFoldedWingGeo(side, 0.78, 0.3), mat.nestlingGrey);
          wing.position.set(side * 0.58, 0.74, -0.04);
          wing.rotation.set(0.06, side * -0.1, side * 0.08);
          torso.add(wing);
        });

        // Subtle soft contour fluff along lower belly & flanks
        addPlushDownPuffs(torso, mat.nestlingLight, 14, 0, 0.64, 0.04, 0.64, 0.44, 0.54, 0.11, 33);

        // Cozy feathered sitting feet
        [-0.27, 0.27].forEach((x) => {
          const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mat.nestlingLight);
          ankle.position.set(x, 0.14, 0.42);
          g.add(ankle);
          const foot = makeFoot(mat.toe, 1.04, false);
          foot.position.set(x, 0.07, 0.54);
          g.add(foot);
        });

        // Plush round owlet head nestled directly into shoulders
        const head = new THREE.Group();
        head.position.set(0, 1.4, 0.06);
        torso.add(head);

        // Flattened-front cranium (zero clipping with facial disc & eyes!)
        const skull = new THREE.Mesh(buildOwlHeadGeo(1.08, 0.94, 0.94), mat.nestlingGrey);
        head.add(skull);

        // Planar-UV dark-rimmed silver-cream facial disc shield
        const faceShield = new THREE.Mesh(buildFacialDiscGeo(1.0, 0.84), mat.owlFaceNestling);
        faceShield.position.set(0, -0.01, 0);
        head.add(faceShield);

        // Soft budding ear tufts on the crown
        [-1, 1].forEach((side) => {
          const bud = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 7), mat.nestlingBarred);
          bud.scale.set(1.0, 1.0, 0.52);
          bud.position.set(side * 0.38, 0.42, 0.14);
          bud.rotation.set(-0.12, side * 0.1, side * -0.36);
          head.add(bud);
        });

        // Soft sculpted cream V-brows sweeping over the big amber eyes
        [-1, 1].forEach((side) => {
          const browCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -0.01, 0.525),
            new THREE.Vector3(side * 0.11, 0.11, 0.54),
            new THREE.Vector3(side * 0.24, 0.165, 0.52),
            new THREE.Vector3(side * 0.35, 0.26, 0.39),
          ]);
          const brow = new THREE.Mesh(
            new THREE.TubeGeometry(browCurve, 12, 0.036, 7, false),
            mat.nestlingLight
          );
          head.add(brow);
        });

        // Large soulful striated dark-amber eyes cleanly proud of the facial dish
        const eyelids: THREE.Object3D[] = [];
        [-1, 1].forEach((side) => {
          const x = side * 0.195;
          const eyeRim = new THREE.Mesh(
            new THREE.TorusGeometry(0.118, 0.018, 8, 20),
            mat.owlCharcoal
          );
          eyeRim.position.set(x, 0.035, 0.53);
          eyeRim.rotation.y = side * 0.14;
          head.add(eyeRim);

          const eye = makeHornedOwlEye(0.114, mat.irisAmber, side, false);
          eye.position.set(x, 0.035, 0.495);
          head.add(eye);
          if (eye.userData.eyelid) eyelids.push(eye.userData.eyelid as THREE.Object3D);
        });

        // White cheek lore cushions hugging a curved dark hooked beak
        [-1, 1].forEach((side) => {
          const lore = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat.owlThroat);
          lore.scale.set(0.95, 1.1, 0.68);
          lore.position.set(side * 0.072, -0.055, 0.515);
          head.add(lore);
        });

        const beak = makeHookedBeak(0.92);
        beak.position.set(0, -0.015, 0.505);
        head.add(beak);

        castAll(g);
        g.userData.animPart = head;
        g.userData.breathPart = torso;
        g.userData.eyelids = eyelids;
        g.userData.animType = 'headBob';
        return g;
      }

      /* ============== PHASES 4–6: GREAT HORNED OWL (Seamless Raptor Body + Precision Planar-UV Face) ============== */
      function buildGreatHornedOwl(opts: {
        scale: number;
        stage: 'fledgling' | 'juvenile' | 'adult';
        lean: number;
        pose: number;
        seed: number;
      }) {
        const { scale, stage, lean, pose } = opts;
        const isFledgling = stage === 'fledgling';
        const isAdult = stage === 'adult';

        const widthMul = isFledgling ? 1.04 : isAdult ? 1.02 : 0.98;
        const heightMul = isFledgling ? 0.92 : isAdult ? 1.08 : 1.0;
        const depthMul = isFledgling ? 1.0 : 0.98;

        const bellyMat = isFledgling
          ? mat.owlBellyFledgling
          : isAdult
          ? mat.owlBellyAdult
          : mat.owlBellyJuvenile;
        const faceMat = isFledgling
          ? mat.owlFaceFledgling
          : isAdult
          ? mat.owlFaceAdult
          : mat.owlFaceJuvenile;

        const g = new THREE.Group();

        // Sleek tapered feathered pantaloons (legs) tucked cleanly under lower belly onto the mossy perch
        [-0.23 * widthMul, 0.23 * widthMul].forEach((x) => {
          const legDrum = new THREE.Mesh(
            new THREE.CylinderGeometry(0.19, 0.11, 0.42, 12),
            mat.owlLeg
          );
          legDrum.position.set(x, 0.22, 0.08);
          g.add(legDrum);

          const foot = makeFoot(mat.toe, 1.12, true);
          foot.position.set(x, 0.02, 0.13);
          g.add(foot);
        });

        const body = new THREE.Group();
        body.position.set(0, 0.26, 0);
        body.rotation.x = lean;
        g.add(body);

        // Seamless teardrop raptor torso (white throat crescent + mottled upper breast + barred belly + dark back in one!)
        const chest = new THREE.Mesh(buildOwlTorsoGeo(widthMul, heightMul, depthMul), bellyMat);
        chest.rotation.y = Math.PI;
        body.add(chest);

        // Sleek, cupped folded raptor wing shields hugging the torso flanks flush (no puffy arm balls!)
        [-1, 1].forEach((side) => {
          const wingGroup = new THREE.Group();
          wingGroup.position.set(side * 0.62 * widthMul, 0.86 * heightMul, -0.05);
          wingGroup.rotation.set(0.08, side * -0.1, side * (isFledgling ? 0.04 : 0.09));
          body.add(wingGroup);

          const wingShell = new THREE.Mesh(
            buildFoldedWingGeo(side, heightMul, 0.34),
            mat.owlWing
          );
          wingGroup.add(wingShell);

          // Two flush overlapping tapered primary wingtips extending smoothly toward the tail
          for (let i = 0; i < 2; i++) {
            const tip = new THREE.Mesh(
              new THREE.SphereGeometry(0.17, 12, 10),
              i === 0 ? mat.owlUmber : mat.owlOchre
            );
            tip.scale.set(0.32, 2.15, 0.72 - i * 0.12);
            tip.position.set(-side * (0.14 + i * 0.05), -0.62 * heightMul - i * 0.1, -0.28 - i * 0.1);
            tip.rotation.set(0.42 + i * 0.05, 0, side * 0.2);
            wingGroup.add(tip);
          }
        });

        // Sleek layered flat-fanned barred tail
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.08, -0.46);
        tailGroup.rotation.x = 0.5;
        body.add(tailGroup);
        for (let i = -2; i <= 2; i++) {
          const tf = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 12, 10),
            Math.abs(i) % 2 === 0 ? mat.owlWing : mat.owlUmber
          );
          tf.scale.set(0.76, 2.1, 0.22);
          tf.position.set(i * 0.12, -0.22, -Math.abs(i) * 0.02);
          tf.rotation.z = -i * 0.07;
          tailGroup.add(tf);
        }

        // ---------- Precision Great Horned Owl Head ----------
        const head = new THREE.Group();
        head.position.set(0, 1.54 * heightMul, 0.06);
        head.rotation.x = -lean * 0.85;
        head.rotation.y = pose;
        body.add(head);

        // Sculpted flattened-front cranium (baked UV rotation, ZERO axis-swap or clipping)
        const skull = new THREE.Mesh(
          buildOwlHeadGeo(1.14, 0.92, 0.96),
          isFledgling ? mat.nestlingGrey : mat.owlWing
        );
        head.add(skull);

        // Planar-UV curved Great Horned Owl facial disc shield (pixel-exact alignment!)
        const faceShield = new THREE.Mesh(buildFacialDiscGeo(1.06, 0.88), faceMat);
        head.add(faceShield);

        // Curved 3D snow-white "V" eyebrow feather ridges sweeping from beak bridge up into ear tufts
        [-1, 1].forEach((side) => {
          const browCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -0.005, 0.542),
            new THREE.Vector3(side * 0.105, 0.115, 0.558),
            new THREE.Vector3(side * 0.24, 0.175, 0.538),
            new THREE.Vector3(side * 0.365, 0.3, 0.375),
          ]);
          const browTube = new THREE.Mesh(
            new THREE.TubeGeometry(browCurve, 14, 0.036, 8, false),
            mat.owlThroat
          );
          head.add(browTube);
        });

        // Forward-connected sweeping 3-feather ear tufts ("horns" / plumicorns)
        const tuftLength = isAdult ? 0.6 : stage === 'juvenile' ? 0.48 : 0.32;
        const tuftSpread = isAdult ? 0.46 : stage === 'juvenile' ? 0.42 : 0.36;
        [-1, 1].forEach((side) => {
          const tuftGroup = new THREE.Group();
          tuftGroup.position.set(side * 0.35, 0.32, 0.24);
          tuftGroup.rotation.set(-0.18, side * 0.12, side * -tuftSpread);

          // Broad dark-umber outer feather blade
          const outerPlume = new THREE.Mesh(
            new THREE.ConeGeometry(0.15, tuftLength, 8),
            mat.owlUmber
          );
          outerPlume.scale.set(1.0, 1, 0.44);
          outerPlume.position.y = tuftLength * 0.42;
          tuftGroup.add(outerPlume);

          // Warm ochre-buff mid feather blade
          const midPlume = new THREE.Mesh(
            new THREE.ConeGeometry(0.12, tuftLength * 0.85, 7),
            mat.owlOchre
          );
          midPlume.scale.set(0.92, 1, 0.42);
          midPlume.position.set(-side * 0.04, tuftLength * 0.34, 0.03);
          midPlume.rotation.z = side * 0.12;
          tuftGroup.add(midPlume);

          // Crisp cream-white inner brow-extension feather
          const innerPlume = new THREE.Mesh(
            new THREE.ConeGeometry(0.088, tuftLength * 0.66, 6),
            mat.owlThroat
          );
          innerPlume.scale.set(0.84, 1, 0.38);
          innerPlume.position.set(-side * 0.075, tuftLength * 0.24, 0.05);
          innerPlume.rotation.z = side * 0.2;
          tuftGroup.add(innerPlume);

          head.add(tuftGroup);
        });

        // Focused, piercing striated golden-yellow eyes nestled cleanly inside the facial dish
        const eyelids: THREE.Object3D[] = [];
        [-1, 1].forEach((side) => {
          const x = side * 0.205;
          const eyeRim = new THREE.Mesh(
            new THREE.TorusGeometry(0.12, 0.018, 10, 22),
            mat.owlCharcoal
          );
          eyeRim.position.set(x, 0.035, 0.542);
          eyeRim.rotation.y = side * 0.14;
          head.add(eyeRim);

          const eye = makeHornedOwlEye(0.116, mat.irisGold, side, true);
          eye.position.set(x, 0.035, 0.506);
          head.add(eye);
          if (eye.userData.eyelid) eyelids.push(eye.userData.eyelid as THREE.Object3D);
        });

        // Fluffy white lore feather cushions hugging the curved dark hooked raptor beak
        [-1, 1].forEach((side) => {
          const lore = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mat.owlThroat);
          lore.scale.set(0.95, 1.15, 0.72);
          lore.position.set(side * 0.076, -0.055, 0.53);
          head.add(lore);
        });

        const beak = makeHookedBeak(1.0);
        beak.position.set(0, -0.015, 0.52);
        head.add(beak);

        g.scale.setScalar(scale);
        castAll(g);
        g.userData.animPart = head;
        g.userData.breathPart = body;
        g.userData.eyelids = eyelids;
        g.userData.animType = 'headLook';
        g.userData.baseRotY = pose;
        return g;
      }

      // ---------- Lay out the 6 Great Horned Owl phases left → right ----------
      const stages = [
        { x: -7.6, y: 0.12, z: 0.55, focusY: 0.9, dist: 3.1, build: buildEggNest },
        { x: -4.75, y: 0.14, z: 0.72, focusY: 1.02, dist: 3.5, build: buildHatchling },
        { x: -1.9, y: 0.18, z: 0.65, focusY: 1.24, dist: 3.9, build: buildNestling },
        {
          x: 1.45,
          y: 0.82,
          z: 0.45,
          focusY: 2.0,
          dist: 4.1,
          build: () =>
            buildGreatHornedOwl({ scale: 0.84, stage: 'fledgling', lean: 0.22, pose: -0.1, seed: 40 }),
        },
        {
          x: 4.75,
          y: 1.2,
          z: 0.3,
          focusY: 2.52,
          dist: 4.5,
          build: () =>
            buildGreatHornedOwl({ scale: 0.96, stage: 'juvenile', lean: 0.12, pose: 0.18, seed: 50 }),
        },
        {
          x: 8.2,
          y: 1.56,
          z: 0.2,
          focusY: 2.95,
          dist: 4.9,
          build: () =>
            buildGreatHornedOwl({ scale: 1.1, stage: 'adult', lean: 0.04, pose: -0.05, seed: 60 }),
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
          label.position.set(s.x, -0.05, 2.65);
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
            // Portrait framing centered on upper torso, white throat bib, golden eyes & ear tufts
            desiredTarget.set(s.x, s.focusY + 0.58, s.z);
            desiredCamPos.set(s.x + 0.08, s.focusY + 0.7, s.z + effectiveDist);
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
        fog.density = isDark ? 0.029 : 0.026;
        renderer.toneMappingExposure = isDark ? 1.04 : 1.12;
        hemiLight.color.setHex(isDark ? 0xb8c8d8 : 0xf7f9f2);
        hemiLight.groundColor.setHex(isDark ? 0x223024 : 0x4f6344);
        hemiLight.intensity = isDark ? 1.05 : 1.5;
        sunLight.intensity = isDark ? 1.65 : 2.2;
        fillLight.intensity = isDark ? 0.72 : 0.58;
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
          // Gentle woodland breeze sway on forest canopies, ferns & grass
          for (let i = 0; i < swayNodes.length; i++) {
            const node = swayNodes[i];
            node.group.rotation.z =
              node.baseRotZ + Math.sin(t * node.speed + node.phase) * node.amp;
            node.group.rotation.x =
              node.baseRotX +
              Math.cos(t * node.speed * 0.7 + node.phase) * (node.amp * 0.55);
          }

          // Subtle floating forest sunlight motes
          const mp = moteGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < moteCount; i++) {
            let y = mp.getY(i) + 0.004;
            if (y > 6.0) y = 0.5;
            mp.setY(i, y);
            mp.setX(i, mp.getX(i) + Math.sin(t * 0.8 + motePhases[i]) * 0.0025);
          }
          mp.needsUpdate = true;

          // Organic breathing, periodic natural blinking & lively head micro-motion
          stageModels.forEach((m, i) => {
            if (!m) return;

            const breathPart = m.userData.breathPart as THREE.Object3D | undefined;
            if (breathPart) {
              const breath = Math.sin(t * 2.1 + i * 1.35);
              breathPart.scale.set(
                1 + breath * 0.016,
                1 + breath * 0.014,
                1 + breath * 0.02
              );
            }

            // Natural eyelid blink every ~3.4–5.0 seconds per owl
            const eyelids = m.userData.eyelids as THREE.Object3D[] | undefined;
            if (eyelids && eyelids.length > 0) {
              const period = 3.6 + (i % 3) * 0.75;
              const cycle = (t + i * 1.7) % period;
              let lidScale = 0.06;
              if (cycle < 0.18) {
                lidScale = 0.06 + Math.sin((cycle / 0.18) * Math.PI) * 1.15;
              }
              for (let e = 0; e < eyelids.length; e++) {
                eyelids[e].scale.y = lidScale;
              }
            }

            const part = m.userData.animPart as THREE.Object3D | undefined;
            if (!part) return;
            switch (m.userData.animType) {
              case 'egg':
                part.rotation.z = -0.06 + Math.sin(t * 2.4) * 0.04;
                part.rotation.x = Math.cos(t * 1.7) * 0.02;
                break;
              case 'chirp': {
                part.rotation.x = -0.26 + Math.sin(t * 3.1) * 0.07;
                part.rotation.z = -0.18 + Math.cos(t * 2.0) * 0.04;
                const jaw = m.userData.jawPart as THREE.Object3D | undefined;
                if (jaw) {
                  jaw.rotation.x = Math.PI * 0.68 + Math.max(0, Math.sin(t * 4.5)) * 0.14;
                }
                break;
              }
              case 'headBob':
                part.rotation.z = Math.sin(t * 1.6 + i) * 0.08;
                part.rotation.y = Math.sin(t * 0.9 + i * 1.2) * 0.16;
                break;
              case 'headLook': {
                const base = (m.userData.baseRotY as number) || 0;
                if (followCursor && i === selectedPhaseRef.current) {
                  part.rotation.y = base + smoothLookX * 0.65 + Math.sin(t * 0.85) * 0.04;
                  part.rotation.x = smoothLookY * 0.32 + Math.sin(t * 1.4) * 0.02;
                  part.rotation.z = -smoothLookX * 0.11;
                } else {
                  // Curious asynchronous owl head turns with gentle tilt
                  const lookWave =
                    Math.sin(t * 0.95 + i * 1.9) * 0.22 +
                    Math.sin(t * 0.42 + i * 0.8) * 0.12;
                  part.rotation.y = base + lookWave;
                  part.rotation.z = -lookWave * 0.24;
                  part.rotation.x = Math.sin(t * 1.2 + i) * 0.04;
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
        disposableTextures.forEach((tex) => tex.dispose());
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
                : 'Adult Great Horned Owl · Dr. Hoot'}
            </p>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-300">
              {showBadge ? currentPhase.levelRange : currentPhase.desc}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className={`relative overflow-hidden rounded-xl bg-[#c7d4c6] dark:bg-[#18231d] ${className}`}>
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
        rootTitle="Great Horned Owl Growth Journey"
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
      className={`relative h-[400px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#c7d4c6] shadow-sm sm:h-[460px] dark:border-slate-700 dark:bg-[#18231d] ${className}`}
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
          {activeInfo ? activeInfo.title : 'Great Horned Owl Growth Journey'}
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
