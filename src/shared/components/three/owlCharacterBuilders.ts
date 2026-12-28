import * as THREE from 'three';
import type { CompanionCosmeticId } from '../../types/ecr';

/* ------------------------------------------------------------------ */
/* Shared deterministic math & Sobel tangent-space normal generator    */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
};

/** Compute a tangent-space normal map from any HTMLImageElement or HTMLCanvasElement via Sobel gradients. */
export function buildNormalMapFromImage(
  image: HTMLImageElement | HTMLCanvasElement,
  size = 256,
  strength = 2.4,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = size;
  srcCanvas.height = size;
  const sctx = srcCanvas.getContext('2d')!;
  sctx.drawImage(image, 0, 0, size, size);
  const srcData = sctx.getImageData(0, 0, size, size).data;

  const luma = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    const a = srcData[o + 3] / 255;
    luma[i] =
      ((srcData[o] * 0.299 + srcData[o + 1] * 0.587 + srcData[o + 2] * 0.114) / 255) * a;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(size, size);
  const od = outImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return luma[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      od[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      od[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      od[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      od[idx + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

/* ------------------------------------------------------------------ */
/* 1024px Painterly-Realistic Great Horned Owl PBR Textures            */
/* ------------------------------------------------------------------ */

function createSpeckledEggTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fcf8ef');
  grad.addColorStop(0.5, '#f2e8d4');
  grad.addColorStop(1, '#e0d1b3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Delicate matte shell pores & organic warm mineral freckles
  for (let i = 0; i < 420; i++) {
    const x = hash(i * 13.7 + 1) * 512;
    const y = hash(i * 29.3 + 2) * 512;
    const r = 0.8 + hash(i * 7.1 + 3) * 3.1;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(134, 102, 68, 0.36)'
        : i % 4 === 1
        ? 'rgba(168, 138, 102, 0.28)'
        : i % 4 === 2
        ? 'rgba(104, 78, 52, 0.24)'
        : 'rgba(255, 252, 244, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.7 + hash(i * 5.3) * 0.5), hash(i * 2.1) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Plush velvety pale golden-cream hatchling down texture (warm & cuddly, never bare pink skin). */
function createHatchlingDownTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fffaf0');
  grad.addColorStop(0.5, '#f5e7cb');
  grad.addColorStop(1, '#e6d0ab');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft feathery down wisps
  for (let i = 0; i < 1200; i++) {
    const x = hash(i * 17.3) * 512;
    const y = hash(i * 31.1) * 512;
    const len = 8 + hash(i * 5.9) * 14;
    const ang = Math.PI * 0.5 + (hash(i * 9.7) - 0.5) * 0.8;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(255, 253, 246, 0.55)'
        : i % 3 === 1
        ? 'rgba(218, 192, 152, 0.42)'
        : 'rgba(244, 212, 186, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fluffy barred silver-grey & warm cream nestling plumage texture (1024px). */
function createNestlingDownTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#ece5d9');
  grad.addColorStop(0.45, '#d5cab9');
  grad.addColorStop(1, '#b5a896');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Soft barred downy ripples + delicate feather barbs
  for (let row = 0; row < 44; row++) {
    const y = row * 24;
    for (let col = 0; col < 24; col++) {
      const x = col * 44 + (row % 2 ? 22 : 0);
      const dark = hash(row * 13 + col * 29) > 0.42;
      ctx.fillStyle = dark ? 'rgba(92, 82, 71, 0.36)' : 'rgba(252, 248, 240, 0.45)';
      ctx.beginPath();
      ctx.ellipse(x, y, 24, 6.5, (hash(row + col) - 0.5) * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Tiny fluffy hair-like feather tips
      ctx.strokeStyle = 'rgba(255, 252, 246, 0.32)';
      ctx.lineWidth = 1.4;
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(x + b * 6, y - 4);
        ctx.lineTo(x + b * 7.5, y + 10);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1024px Painterly-Realistic Great Horned Owl Torso Texture.
 * u = 0.5 (x = 512) maps dead-front (+Z after LatheGeometry rotY = PI):
 * Snow-white throat gorget, mottled chocolate collar, finely barred warm buff belly, umber dorsal back.
 */
function createHornedOwlBellyTexture(
  stage: 'fledgling' | 'juvenile' | 'adult'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const isFledgling = stage === 'fledgling';
  const isAdult = stage === 'adult';

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  if (isFledgling) {
    grad.addColorStop(0, '#eee6d8');
    grad.addColorStop(0.35, '#d6cab7');
    grad.addColorStop(0.75, '#baa993');
    grad.addColorStop(1, '#9f8f7a');
  } else {
    grad.addColorStop(0, '#faf3e6');
    grad.addColorStop(0.26, '#f0dec0');
    grad.addColorStop(0.66, '#d9b587');
    grad.addColorStop(1, '#bc9261');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Rich mottled umber back wrap (u near 0 and 1, keeping front u=0.5 warm & bright)
  const paintBack = (x0: number, x1: number) => {
    const bg = ctx.createLinearGradient(x0, 0, x1, 0);
    bg.addColorStop(0, isFledgling ? 'rgba(98, 84, 70, 0.96)' : 'rgba(72, 50, 34, 0.97)');
    bg.addColorStop(0.6, isFledgling ? 'rgba(116, 100, 84, 0.62)' : 'rgba(94, 66, 44, 0.56)');
    bg.addColorStop(1, 'rgba(72, 50, 34, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), 1024);
  };
  paintBack(0, 290);
  paintBack(1024, 734);

  // Layered individual belly feathers with fine Great Horned Owl horizontal barring
  for (let row = 8; row < 48; row++) {
    const y = row * 21;
    for (let col = 0; col < 24; col++) {
      const x = col * 44 + (row % 2 ? 22 : 0);
      const jitter = (hash(row * 17 + col * 11) - 0.5) * 6;
      // Soft feather base
      ctx.fillStyle =
        hash(row * 3 + col * 7) > 0.5
          ? 'rgba(252, 245, 232, 0.34)'
          : 'rgba(222, 186, 138, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + jitter, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp horizontal dark-chocolate bar across each belly feather
      ctx.fillStyle = isFledgling ? 'rgba(74, 62, 50, 0.52)' : 'rgba(46, 30, 19, 0.72)';
      ctx.beginPath();
      ctx.ellipse(x, y + jitter + 2, 20, isFledgling ? 4.2 : 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate central feather shaft highlight
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + jitter - 10);
      ctx.lineTo(x, y + jitter + 12);
      ctx.stroke();
    }
  }

  // Mottled dark-umber upper-breast collar teardrops right underneath the white throat bib
  const streakCount = isAdult ? 110 : isFledgling ? 60 : 88;
  for (let i = 0; i < streakCount; i++) {
    const x = 230 + hash(i * 19.3 + 5) * 564;
    const y = 195 + hash(i * 7.9 + 2) * 265;
    ctx.fillStyle = isFledgling ? 'rgba(70, 58, 48, 0.55)' : 'rgba(42, 26, 16, 0.76)';
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      9 + hash(i * 2.1) * 9,
      20 + hash(i * 3.3) * 24,
      (hash(i * 4.7) - 0.5) * 0.24,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Iconic snow-white Great Horned Owl throat gorget crescent (u = 0.5 -> x = 512)
  const bibW = isAdult ? 215 : isFledgling ? 160 : 185;
  const bibH = isAdult ? 94 : isFledgling ? 68 : 80;
  const bibGrad = ctx.createRadialGradient(512, 134, 24, 512, 140, bibW);
  bibGrad.addColorStop(0, '#fffdf9');
  bibGrad.addColorStop(0.68, isFledgling ? '#f2ece1' : '#fcf8f0');
  bibGrad.addColorStop(0.92, 'rgba(248, 242, 232, 0.65)');
  bibGrad.addColorStop(1, 'rgba(248, 242, 232, 0)');
  ctx.fillStyle = bibGrad;
  ctx.beginPath();
  ctx.ellipse(512, 138, bibW, bibH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft painterly scalloped collar spots framing the throat gorget
  if (!isFledgling) {
    for (let i = 0; i < 28; i++) {
      const a = Math.PI * 0.14 + (i / 27) * Math.PI * 0.72;
      const cx = 512 + Math.cos(a) * (bibW * 0.88);
      const cy = 152 + Math.sin(a) * (bibH * 0.86);
      ctx.fillStyle = 'rgba(36, 23, 14, 0.82)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13 + hash(i * 3.7) * 9, 9 + hash(i * 6.1) * 6, a - Math.PI * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 1024px Layered Great Horned Owl Wing & Dorsal Plumage (rich umber, tawny ochre, cream scallops & feather barbs). */
function createHornedOwlWingTexture(isFledgling = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isFledgling ? '#5c5045' : '#4a3424';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let row = 0; row < 28; row++) {
    const y = row * 38;
    for (let col = 0; col < 16; col++) {
      const x = col * 66 + (row % 2 ? 33 : 0);
      const tone = hash(row * 17 + col * 31);
      ctx.fillStyle = isFledgling
        ? tone < 0.35
          ? '#4b423a'
          : tone < 0.7
          ? '#75685b'
          : '#9e907f'
        : tone < 0.32
        ? '#332216'
        : tone < 0.62
        ? '#684a31'
        : tone < 0.84
        ? '#946e45'
        : '#bc905e';

      // Sculpted scalloped feather vane
      ctx.beginPath();
      ctx.ellipse(x, y + 18, 36, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dark inner covert bar + drop shadow underneath
      ctx.fillStyle = 'rgba(24, 15, 10, 0.38)';
      ctx.beginPath();
      ctx.ellipse(x, y + 12, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feather shaft (rachis) + diagonal micro-barbs
      ctx.strokeStyle = 'rgba(30, 19, 12, 0.5)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 36);
      ctx.stroke();

      // Warm cream-buff mottled scallop rim
      ctx.fillStyle = isFledgling ? 'rgba(236, 228, 214, 0.58)' : 'rgba(242, 222, 188, 0.62)';
      ctx.beginPath();
      ctx.ellipse(x, y + 34, 22, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1024px Friendly Great Horned Owl Facial Disc Texture.
 * Planar-UV aligned cleanly to buildFacialDiscGeo(1.12, 0.94):
 * Warm tawny-ochre radiating feathers, gentle relaxed dark cheek brackets, snow-white friendly V-brows, mottled crown.
 */
function createFriendlyFacialDiscTexture(
  variant: 'nestling' | 'fledgling' | 'juvenile' | 'adult'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  const palette = {
    nestling: {
      base: '#aba296',
      inner: '#f6efe4',
      mid: '#dbd0c0',
      outer: '#b3a796',
      rim: '#362d26',
      brow: '#fcf9f3',
    },
    fledgling: {
      base: '#857463',
      inner: '#faf1e4',
      mid: '#dfc9ae',
      outer: '#ab8e6e',
      rim: '#2b2119',
      brow: '#fffcf7',
    },
    juvenile: {
      base: '#634832',
      inner: '#fcf0dc',
      mid: '#e0ae72',
      outer: '#ad7440',
      rim: '#23170f',
      brow: '#fffdf9',
    },
    adult: {
      base: '#593e29',
      inner: '#fdf2de',
      mid: '#e3a764',
      outer: '#b27138',
      rim: '#1e130c',
      brow: '#ffffff',
    },
  }[variant];

  ctx.clearRect(0, 0, 1024, 1024);

  const maskPath = () => {
    ctx.beginPath();
    ctx.moveTo(512, 84);
    ctx.bezierCurveTo(768, 78, 954, 254, 948, 512);
    ctx.bezierCurveTo(942, 774, 760, 938, 512, 942);
    ctx.bezierCurveTo(264, 938, 82, 774, 76, 512);
    ctx.bezierCurveTo(70, 254, 256, 78, 512, 84);
    ctx.closePath();
  };

  ctx.save();
  maskPath();
  ctx.clip();

  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, 1024, 1024);

  const drawCheekDisc = (cx: number, cy: number) => {
    // Soft dark-chocolate outer framing bracket (gentler & friendlier than harsh pure black)
    const rimGrad = ctx.createRadialGradient(cx, cy, 178, cx, cy, 304);
    rimGrad.addColorStop(0, palette.mid);
    rimGrad.addColorStop(0.64, palette.outer);
    rimGrad.addColorStop(0.84, palette.rim);
    rimGrad.addColorStop(0.94, palette.rim);
    rimGrad.addColorStop(1, 'rgba(30, 18, 12, 0)');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 304, 0, Math.PI * 2);
    ctx.fill();

    // Warm sunlit tawny-ochre inner facial disc
    const discGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 232);
    discGrad.addColorStop(0, palette.inner);
    discGrad.addColorStop(0.45, palette.mid);
    discGrad.addColorStop(0.86, palette.outer);
    discGrad.addColorStop(1, 'rgba(40, 24, 14, 0)');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 232, 0, Math.PI * 2);
    ctx.fill();

    // Fine painterly radiating owl facial bristles
    for (let a = 0; a < 96; a++) {
      const ang = (a / 96) * Math.PI * 2;
      ctx.strokeStyle =
        a % 2 === 0 ? 'rgba(255, 248, 236, 0.26)' : 'rgba(68, 42, 24, 0.16)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 68, cy + Math.sin(ang) * 68);
      ctx.lineTo(cx + Math.cos(ang) * 250, cy + Math.sin(ang) * 250);
      ctx.stroke();
    }

    // Soft warm eye-socket vignette
    const sockGrad = ctx.createRadialGradient(cx, cy, 56, cx, cy, 126);
    sockGrad.addColorStop(0, 'rgba(34, 22, 14, 0.56)');
    sockGrad.addColorStop(0.7, 'rgba(54, 36, 22, 0.18)');
    sockGrad.addColorStop(1, 'rgba(54, 36, 22, 0)');
    ctx.fillStyle = sockGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();
  };

  drawCheekDisc(314, 492);
  drawCheekDisc(710, 492);

  // Soft snow-white inner lore & smiling chin feathering around beak
  const loreGrad = ctx.createRadialGradient(512, 608, 24, 512, 608, 190);
  loreGrad.addColorStop(0, palette.brow);
  loreGrad.addColorStop(0.58, 'rgba(252, 246, 238, 0.78)');
  loreGrad.addColorStop(1, 'rgba(252, 246, 238, 0)');
  ctx.fillStyle = loreGrad;
  ctx.beginPath();
  ctx.ellipse(512, 608, 162, 174, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm mottled forehead chevron crown
  ctx.fillStyle = palette.base;
  ctx.beginPath();
  ctx.moveTo(212, 82);
  ctx.lineTo(812, 82);
  ctx.lineTo(512, 396);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 190; i++) {
    const tY = hash(i * 11.7);
    const y = 92 + tY * 280;
    const halfSpread = (1 - tY * 0.74) * 280;
    const x = 512 + (hash(i * 19.3) - 0.5) * 2 * halfSpread;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(252, 244, 230, 0.72)'
        : i % 3 === 1
        ? 'rgba(38, 25, 16, 0.68)'
        : 'rgba(188, 142, 92, 0.58)';
    ctx.beginPath();
    ctx.ellipse(x, y, 7 + hash(i * 3.1) * 8, 13 + hash(i * 5.7) * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Open, friendly snow-white "V" eyebrow arches curving gracefully upward (wise & warm, never angry!)
  ctx.strokeStyle = palette.rim;
  ctx.lineWidth = 46;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(164, 246);
  ctx.quadraticCurveTo(366, 252, 512, 434);
  ctx.quadraticCurveTo(658, 252, 860, 246);
  ctx.stroke();

  ctx.strokeStyle = palette.brow;
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(176, 252);
  ctx.quadraticCurveTo(370, 260, 512, 444);
  ctx.quadraticCurveTo(654, 260, 848, 252);
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Luminous Pixar-inspired striated owl iris texture (512px) — big warm pupils & glowing honey-gold/amber rings. */
function createPixarOwlIrisTexture(tone: 'amber' | 'gold'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const isGold = tone === 'gold';

  ctx.fillStyle = isGold ? '#925e0a' : '#4a260a';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 174);
  if (isGold) {
    grad.addColorStop(0, '#09090d');
    grad.addColorStop(0.42, '#09090d'); // Larger, warmer Pixar pupil = friendly & soulful!
    grad.addColorStop(0.47, '#ffea6e');
    grad.addColorStop(0.72, '#f7bf26');
    grad.addColorStop(0.9, '#c97c0b');
    grad.addColorStop(0.97, '#26180a');
    grad.addColorStop(1, '#1a1008');
  } else {
    grad.addColorStop(0, '#09090d');
    grad.addColorStop(0.48, '#09090d');
    grad.addColorStop(0.54, '#cc7b2c');
    grad.addColorStop(0.78, '#8a4a16');
    grad.addColorStop(0.94, '#331a08');
    grad.addColorStop(1, '#1c0e06');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.fill();

  // Warm sunlit bottom-iris bounce light crescent (classic Pixar animated eye magic!)
  const bounceGrad = ctx.createRadialGradient(cx, cy + 72, 8, cx, cy + 72, 86);
  bounceGrad.addColorStop(
    0,
    isGold ? 'rgba(255, 252, 210, 0.55)' : 'rgba(245, 190, 120, 0.42)'
  );
  bounceGrad.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = bounceGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + 72, 86, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris striations
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = isGold
      ? i % 2 === 0
        ? 'rgba(255, 250, 200, 0.34)'
        : 'rgba(156, 88, 10, 0.24)'
      : i % 2 === 0
      ? 'rgba(242, 178, 98, 0.28)'
      : 'rgba(48, 22, 6, 0.28)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78);
    ctx.lineTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Sculpted 3D Character Geometry Builders                             */
/* ------------------------------------------------------------------ */

/** Seamless perched Great Horned Owl torso (balanced, sturdy raptor silhouette — neither bloated nor skinny). */
function buildOwlTorsoGeo(widthScale: number, heightScale: number, depthScale: number) {
  const profile: [number, number][] = [
    [0.001, -0.04],
    [0.27, 0.04],
    [0.49, 0.28],
    [0.62, 0.62],
    [0.66, 0.96],
    [0.63, 1.24],
    [0.54, 1.44],
    [0.42, 1.56],
    [0.001, 1.6],
  ];
  const geo = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    40
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, y / 1.6));
    // Natural full chest contour (still staying cleanly behind the face) + sleek raptor back taper
    const breastCurve = Math.sin(t * Math.PI) * 0.07;
    const rumpShift = (1 - t) * (1 - t) * 0.16;
    const zFront = z < 0 ? -breastCurve * (Math.abs(z) / 0.66) : 0;
    pos.setXYZ(i, x * widthScale, y * heightScale, (z + zFront + rumpShift) * depthScale);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Bold, cupped, back-wrapping 3D folded raptor wing shell that covers both the flank and dorsal back cleanly. */
function buildFoldedWingGeo(side: number, heightScale: number, thickness = 0.56) {
  const geo = new THREE.SphereGeometry(0.64, 28, 22);
  geo.rotateY(side * Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ny = y / 0.64;
    const nz = z / 0.64; // +1 front edge, -1 rear back edge
    const tipTaper = ny < 0 ? 1 + ny * 0.44 : 1 - ny * 0.08;
    const backSweep = ny < 0 ? ny * 0.34 : -ny * 0.03;
    const isOuter = x * side > 0;
    const cup = isOuter ? 1.0 : 0.42;

    // Wrap the rear half of the wing smoothly inward across the owl's back so left & right wings meet seamlessly
    const backWrap = Math.max(0, -nz) * (0.34 + Math.max(0, -ny) * 0.16);
    const backBulge = Math.max(0, -nz) * 0.14;

    x =
      x * thickness * cup * (0.8 + 0.2 * tipTaper) -
      side * (Math.max(0, -ny) * 0.12 + backWrap);
    y = y * 1.48 * heightScale;
    z = z * 1.08 * tipTaper + backSweep - backBulge;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Smoothly curved, tapered individual 3D feather blade (for ear tufts, primary wingtips & fanned tail). */
function buildCurvedFeatherGeo(length: number, width: number, curveBack = 0.12, archSide = 0) {
  const geo = new THREE.PlaneGeometry(width, length, 6, 12);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / length));
    // Natural feather contour: narrow quill base, broad mid-vane, gracefully pointed tip
    const profileW = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.92 + (1 - t) * 0.18;
    const thicknessZ = (1 - Math.abs(x / (width * 0.5))) * 0.028 * (1 - t * 0.65);
    const bendZ = -Math.pow(t, 1.7) * curveBack;
    const bendX = Math.pow(t, 1.6) * archSide;
    pos.setXYZ(i, x * profileW + bendX, y, bendZ + thicknessZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted plush Owl Cranium with softly flattened twin-dished orbital plane (zero eye clipping). */
function buildOwlHeadGeo(sx = 1.18, sy = 0.96, sz = 0.98) {
  const geo = new THREE.SphereGeometry(0.6, 36, 28);
  geo.rotateY(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * sx;
    let y = pos.getY(i) * sy;
    let z = pos.getZ(i) * sz;
    if (y > 0.34) y = 0.34 + (y - 0.34) * 0.86;
    if (z > 0.24) {
      z = 0.24 + (z - 0.24) * 0.68;
      const dL = (x + 0.215) * (x + 0.215) + (y - 0.03) * (y - 0.03);
      const dR = (x - 0.215) * (x - 0.215) + (y - 0.03) * (y - 0.03);
      z -= 0.026 * (Math.exp(-dL / 0.028) + Math.exp(-dR / 0.028));
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Plush curved planar-UV owl facial disc shield sitting cleanly proud of buildOwlHeadGeo (zero cheek clipping). */
function buildFacialDiscGeo(width = 1.14, height = 0.96) {
  const geo = new THREE.PlaneGeometry(width, height, 30, 24);
  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / halfW;
    const ny = y / halfH;
    const r2 = nx * nx + ny * ny;
    let z = 0.55 - r2 * 0.088;
    const dL = (x + 0.22) * (x + 0.22) + (y - 0.03) * (y - 0.03);
    const dR = (x - 0.22) * (x - 0.22) + (y - 0.03) * (y - 0.03);
    z -= 0.022 * (Math.exp(-dL / 0.028) + Math.exp(-dR / 0.028));
    z += 0.018 * Math.exp(-(x * x) / 0.014 - (y - 0.01) * (y - 0.01) / 0.045);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Smoothly curved, friendly-proportioned hooked owl beak built along a 3D spline. */
function buildHookedBeakGeo(scale = 1) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.015, 0.0),
    new THREE.Vector3(0, -0.02, 0.088),
    new THREE.Vector3(0, -0.085, 0.122),
    new THREE.Vector3(0, -0.165, 0.098),
  ]);
  const segments = 14;
  const radial = 12;
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rX = (1 - t * 0.84) * 0.068 * scale;
    const rY = (1 - t * 0.8) * 0.074 * scale;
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
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/* Public Types & Factory for All 6 Friendly Animated 3D Owls          */
/* ------------------------------------------------------------------ */

export interface AnimatedOwlHandle {
  root: THREE.Group;
  phaseIndex: number;
  animType: 'egg' | 'hatchling' | 'nestling' | 'perched';
  baseRotY: number;
  eggMesh?: THREE.Object3D;
  bodyGroup?: THREE.Object3D;
  headGroup?: THREE.Object3D;
  jawGroup?: THREE.Object3D;
  wingLeft?: THREE.Object3D;
  wingRight?: THREE.Object3D;
  tuftLeft?: THREE.Object3D;
  tuftRight?: THREE.Object3D;
  eyelids: THREE.Object3D[];
  greetTimer: number;
}

export interface OwlStagePlacement {
  x: number;
  y: number;
  z: number;
  focusY: number;
  portraitY: number;
  dist: number;
}

export const OWL_3D_PLACEMENTS: OwlStagePlacement[] = [
  // Phase 1: Cozy 3D Egg & Woven Twig Nest inside the fluted hollow tree trunk
  { x: -7.6, y: 0.16, z: 0.62, focusY: 0.96, portraitY: 0.92, dist: 3.25 },
  // Phase 2: Cute Plush Cream Hatchling on foreground mossy slate slab
  { x: -4.7, y: 0.2, z: 0.88, focusY: 1.04, portraitY: 1.08, dist: 3.45 },
  // Phase 3: Chubby Silvery-Grey Downy Nestling on central mossy slate slab
  { x: -1.85, y: 0.25, z: 0.8, focusY: 1.34, portraitY: 1.5, dist: 3.85 },
  // Phase 4: Curious Fledgling gripping lower gnarled lichen perch (branch top y=0.81)
  { x: 1.45, y: 0.8, z: 0.54, focusY: 2.02, portraitY: 2.36, dist: 4.1 },
  // Phase 5: Confident Juvenile gripping mid gnarled lichen perch (branch top y=1.19)
  { x: 4.75, y: 1.18, z: 0.42, focusY: 2.54, portraitY: 2.94, dist: 4.4 },
  // Phase 6: Regal Wise Adult Great Horned Owl / Dr Who's-Who (branch top y=1.61)
  { x: 8.2, y: 1.6, z: 0.3, focusY: 3.06, portraitY: 3.52, dist: 4.75 },
];

export interface OwlRigLibrary {
  buildStage: (index: number) => AnimatedOwlHandle;
  setThemeLighting: (mode: 'light' | 'dark' | 'halloween') => void;
  dispose: () => void;
}

export function createOwlRigLibrary(maxAniso: number): OwlRigLibrary {
  const disposableTextures: THREE.Texture[] = [];
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = maxAniso;
    disposableTextures.push(t);
    return t;
  };

  // Paint high-res painterly-realistic feather textures & derive real Sobel normal maps!
  const eggTex = trackTex(createSpeckledEggTexture());
  const eggNorm = trackTex(buildNormalMapFromImage(eggTex.image, 256, 0.9, 1, 1));

  const hatchTex = trackTex(createHatchlingDownTexture());
  const hatchNorm = trackTex(buildNormalMapFromImage(hatchTex.image, 256, 1.3, 1, 1));

  const nestlingTex = trackTex(createNestlingDownTexture());
  const nestlingNorm = trackTex(buildNormalMapFromImage(nestlingTex.image, 256, 1.7, 1, 1));

  const bellyFledgTex = trackTex(createHornedOwlBellyTexture('fledgling'));
  const bellyFledgNorm = trackTex(buildNormalMapFromImage(bellyFledgTex.image, 256, 1.6, 1, 1));

  const bellyJuvTex = trackTex(createHornedOwlBellyTexture('juvenile'));
  const bellyJuvNorm = trackTex(buildNormalMapFromImage(bellyJuvTex.image, 256, 1.7, 1, 1));

  const bellyAdultTex = trackTex(createHornedOwlBellyTexture('adult'));
  const bellyAdultNorm = trackTex(buildNormalMapFromImage(bellyAdultTex.image, 256, 1.8, 1, 1));

  const wingFledgTex = trackTex(createHornedOwlWingTexture(true));
  const wingFledgNorm = trackTex(buildNormalMapFromImage(wingFledgTex.image, 256, 2.0, 1, 1));

  const wingAdultTex = trackTex(createHornedOwlWingTexture(false));
  const wingAdultNorm = trackTex(buildNormalMapFromImage(wingAdultTex.image, 256, 2.1, 1, 1));

  const faceNestTex = trackTex(createFriendlyFacialDiscTexture('nestling'));
  const faceFledgTex = trackTex(createFriendlyFacialDiscTexture('fledgling'));
  const faceJuvTex = trackTex(createFriendlyFacialDiscTexture('juvenile'));
  const faceAdultTex = trackTex(createFriendlyFacialDiscTexture('adult'));
  const faceNorm = trackTex(buildNormalMapFromImage(faceAdultTex.image, 256, 1.15, 1, 1));

  const irisGoldTex = trackTex(createPixarOwlIrisTexture('gold'));
  const irisAmberTex = trackTex(createPixarOwlIrisTexture('amber'));

  // Velvet-sheen Pixar feather material helper
  const plushMat = (
    color: number,
    sheenColor: number,
    extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}
  ) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.86,
      metalness: 0,
      sheen: 0.72,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(sheenColor),
      ...extra,
    });

  const mat = {
    egg: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: eggTex,
      normalMap: eggNorm,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.42,
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
    }),
    twigA: new THREE.MeshStandardMaterial({ color: 0x674b34, roughness: 0.93 }),
    twigB: new THREE.MeshStandardMaterial({ color: 0x4f3825, roughness: 0.95 }),
    twigC: new THREE.MeshStandardMaterial({ color: 0x826347, roughness: 0.9 }),
    nestMoss: new THREE.MeshStandardMaterial({ color: 0x5c7d3b, roughness: 0.94 }),
    hatchDown: plushMat(0xffffff, 0xfff8e6, {
      map: hatchTex,
      normalMap: hatchNorm,
      normalScale: new THREE.Vector2(0.55, 0.55),
      sheen: 0.88,
    }),
    hatchCream: plushMat(0xfbf1dc, 0xfffbf0, { sheen: 0.9 }),
    hatchBlush: plushMat(0xf4b9aa, 0xffdfd4, { roughness: 0.8, sheen: 0.5 }),
    hatchFoot: new THREE.MeshStandardMaterial({ color: 0xe3b39f, roughness: 0.72 }),
    mouthWarm: new THREE.MeshStandardMaterial({ color: 0xd97d76, roughness: 0.55 }),
    sleepyLine: new THREE.MeshStandardMaterial({ color: 0x3f2e24, roughness: 0.6 }),
    nestlingBody: plushMat(0xffffff, 0xf2ece2, {
      map: nestlingTex,
      normalMap: nestlingNorm,
      normalScale: new THREE.Vector2(0.65, 0.65),
      sheen: 0.82,
    }),
    nestlingLight: plushMat(0xe5ddd0, 0xfffaf2, { sheen: 0.82 }),
    nestlingTuft: plushMat(0x887d71, 0xd8cfc2, { side: THREE.DoubleSide }),
    bellyFledgling: plushMat(0xffffff, 0xf4ece0, {
      map: bellyFledgTex,
      normalMap: bellyFledgNorm,
      normalScale: new THREE.Vector2(0.65, 0.65),
    }),
    bellyJuvenile: plushMat(0xffffff, 0xf7e9d2, {
      map: bellyJuvTex,
      normalMap: bellyJuvNorm,
      normalScale: new THREE.Vector2(0.7, 0.7),
    }),
    bellyAdult: plushMat(0xffffff, 0xfbeed8, {
      map: bellyAdultTex,
      normalMap: bellyAdultNorm,
      normalScale: new THREE.Vector2(0.75, 0.75),
    }),
    wingFledgling: plushMat(0xffffff, 0xe8ded0, {
      map: wingFledgTex,
      normalMap: wingFledgNorm,
      normalScale: new THREE.Vector2(0.8, 0.8),
      side: THREE.DoubleSide,
    }),
    wingAdult: plushMat(0xffffff, 0xe8cfa8, {
      map: wingAdultTex,
      normalMap: wingAdultNorm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      side: THREE.DoubleSide,
    }),
    faceNestling: plushMat(0xffffff, 0xf6f0e6, {
      map: faceNestTex,
      normalMap: faceNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      emissive: new THREE.Color(0x3a322a),
      emissiveIntensity: 0.08,
      alphaTest: 0.32,
    }),
    faceFledgling: plushMat(0xffffff, 0xfaf0e2, {
      map: faceFledgTex,
      normalMap: faceNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      emissive: new THREE.Color(0x3d2e20),
      emissiveIntensity: 0.09,
      alphaTest: 0.32,
    }),
    faceJuvenile: plushMat(0xffffff, 0xfbe9cf, {
      map: faceJuvTex,
      normalMap: faceNorm,
      normalScale: new THREE.Vector2(0.48, 0.48),
      emissive: new THREE.Color(0x45301c),
      emissiveIntensity: 0.11,
      alphaTest: 0.32,
    }),
    faceAdult: plushMat(0xffffff, 0xfcebd0, {
      map: faceAdultTex,
      normalMap: faceNorm,
      normalScale: new THREE.Vector2(0.5, 0.5),
      emissive: new THREE.Color(0x48311b),
      emissiveIntensity: 0.12,
      alphaTest: 0.32,
    }),
    throatWhite: plushMat(0xfdfaf4, 0xffffff, { sheen: 0.8 }),
    umberPlume: plushMat(0x3f2b1c, 0x997452, { side: THREE.DoubleSide }),
    ochrePlume: plushMat(0xc49056, 0xf5d6a7, { side: THREE.DoubleSide }),
    creamPlume: plushMat(0xf7eee0, 0xffffff, { side: THREE.DoubleSide }),
    charcoalRim: plushMat(0x281e17, 0x6e5848),
    legFeather: plushMat(0xe8dcc8, 0xfff8ec, { sheen: 0.82 }),
    beak: new THREE.MeshPhysicalMaterial({
      color: 0x35312e,
      roughness: 0.34,
      clearcoat: 0.48,
      clearcoatRoughness: 0.25,
    }),
    toe: new THREE.MeshStandardMaterial({ color: 0x958474, roughness: 0.74 }),
    claw: new THREE.MeshPhysicalMaterial({
      color: 0x221d1a,
      roughness: 0.28,
      clearcoat: 0.4,
    }),
    eyelid: plushMat(0x6b503b, 0xb89674),
    eyelidGrey: plushMat(0x8c8175, 0xd8cfc4),
    irisGold: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: irisGoldTex,
      emissive: new THREE.Color(0x664106),
      emissiveIntensity: 0.36,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    }),
    irisAmber: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: irisAmberTex,
      emissive: new THREE.Color(0x2b1504),
      emissiveIntensity: 0.16,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    }),
    glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  };

  const castAll = (obj: THREE.Object3D) => {
    obj.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
  };

  /** Soft overlapping plush down/feather puffs for irresistibly huggable silhouettes. */
  const addPlushPuffs = (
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
    const geo = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < count; i++) {
      const a = hash(seed + i * 3.17) * Math.PI * 2;
      const b = (hash(seed + i * 7.73) - 0.5) * Math.PI * 0.84;
      const s = size * (0.76 + hash(seed + i * 5.3) * 0.44);
      const puff = new THREE.Mesh(geo, material);
      puff.scale.set(s * 1.15, s * 0.88, s);
      puff.position.set(
        cx + Math.cos(a) * Math.cos(b) * rx,
        cy + Math.sin(b) * ry,
        cz + Math.sin(a) * Math.cos(b) * rz
      );
      parent.add(puff);
    }
  };

  /** Soulful, expressive Pixar-style 3D owl eye with clearcoat cornea, twin catchlights & blinking lid. */
  const makeFriendlyOwlEye = (
    r: number,
    irisMat: THREE.Material,
    lidMat: THREE.Material,
    side: number,
    wiseUpperRim: boolean
  ) => {
    const g = new THREE.Group();
    const eyeGeo = new THREE.SphereGeometry(r, 24, 18);
    eyeGeo.rotateY(-Math.PI * 0.5); // Places iris texture center (u=0.5, v=0.5) dead-front +Z
    const eyeball = new THREE.Mesh(eyeGeo, irisMat);
    g.add(eyeball);

    // Bright twin Pixar sky catchlights (makes eyes feel warm, curious, and alive!)
    const glintMain = new THREE.Mesh(new THREE.SphereGeometry(r * 0.21, 10, 8), mat.glint);
    glintMain.position.set(-r * 0.28, r * 0.28, r * 0.96);
    g.add(glintMain);

    const glintSub = new THREE.Mesh(new THREE.SphereGeometry(r * 0.095, 8, 6), mat.glint);
    glintSub.position.set(r * 0.24, -r * 0.22, r * 0.94);
    g.add(glintSub);

    // Gentle relaxed upper lash rim (slight friendly arc, NEVER angry scowling brow!)
    if (wiseUpperRim) {
      const upperLash = new THREE.Mesh(
        new THREE.SphereGeometry(r * 1.055, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.24),
        mat.charcoalRim
      );
      upperLash.rotation.set(0.08, 0, side * 0.09);
      g.add(upperLash);
    }

    // Articulated upper blinking eyelid shell
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      lidMat
    );
    lid.rotation.x = -Math.PI * 0.06;
    lid.scale.y = 0.04;
    g.add(lid);

    g.userData.eyelid = lid;
    return g;
  };

  /** True-3D owl foot: sitting flat toes (Hatchling/Nestling) OR curved clasping talons wrapping around the branch! */
  const makeOwlFoot = (toeMat: THREE.Material, size: number, gripBranch: boolean) => {
    const foot = new THREE.Group();
    if (!gripBranch) {
      [-0.42, 0, 0.42].forEach((a) => {
        const toe = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.048 * size, 0.16 * size, 6, 8),
          toeMat
        );
        toe.rotation.x = Math.PI * 0.46;
        toe.rotation.z = -a;
        toe.position.set(Math.sin(a) * 0.11 * size, 0.02 * size, 0.12 * size);
        foot.add(toe);
      });
      return foot;
    }

    // 3 curved forward gripping toes wrapping over the front of the 0.25-radius perch branch
    [-0.38, 0, 0.38].forEach((a) => {
      const toeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(a) * 0.03 * size, 0.03 * size, 0.02 * size),
        new THREE.Vector3(Math.sin(a) * 0.13 * size, 0.015 * size, 0.16 * size),
        new THREE.Vector3(Math.sin(a) * 0.17 * size, -0.11 * size, 0.24 * size),
      ]);
      const toe = new THREE.Mesh(new THREE.TubeGeometry(toeCurve, 8, 0.038 * size, 7, false), toeMat);
      foot.add(toe);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.025 * size, 0.11 * size, 7), mat.claw);
      claw.position.set(Math.sin(a) * 0.18 * size, -0.17 * size, 0.22 * size);
      claw.rotation.x = Math.PI * 1.12;
      foot.add(claw);
    });

    // Rear hallux toe clasping the back side of the branch (visible when orbiting 360°!)
    const rearCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03 * size, -0.02 * size),
      new THREE.Vector3(0, -0.01 * size, -0.17 * size),
      new THREE.Vector3(0, -0.12 * size, -0.22 * size),
    ]);
    foot.add(new THREE.Mesh(new THREE.TubeGeometry(rearCurve, 7, 0.038 * size, 7, false), toeMat));
    const rearClaw = new THREE.Mesh(new THREE.ConeGeometry(0.024 * size, 0.1 * size, 7), mat.claw);
    rearClaw.position.set(0, -0.17 * size, -0.19 * size);
    rearClaw.rotation.x = Math.PI * 0.85;
    foot.add(rearClaw);

    return foot;
  };

  /* ============== PHASE 1: COZY SPECKLED EGG IN 3D WOVEN TWIG NEST ============== */
  const buildEggNest = (): AnimatedOwlHandle => {
    const root = new THREE.Group();
    const twigMats = [mat.twigA, mat.twigB, mat.twigC];

    // 84 curved interlaced 3D twigs weaving a deep natural rustic bird nest
    for (let ring = 0; ring < 5; ring++) {
      const count = 13 + ring * 2;
      const radius = 0.6 + ring * 0.11;
      const yBase = 0.09 + ring * 0.14;
      for (let i = 0; i < count; i++) {
        const a0 = (i / count) * Math.PI * 2 + ring * 0.52;
        const span = 0.72 + hash(i * 7 + ring * 19) * 0.42;
        const a1 = a0 + span;
        const midR = radius * (1.03 + (hash(i * 11 + ring) - 0.5) * 0.14);
        const y0 = yBase + (hash(i * 5 + ring) - 0.5) * 0.08;
        const y1 = yBase + (hash(i * 13 + ring) - 0.5) * 0.11;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a0) * radius, y0, Math.sin(a0) * radius),
          new THREE.Vector3(
            Math.cos((a0 + a1) * 0.5) * midR,
            (y0 + y1) * 0.5 + 0.04,
            Math.sin((a0 + a1) * 0.5) * midR
          ),
          new THREE.Vector3(Math.cos(a1) * (radius * 1.05), y1, Math.sin(a1) * (radius * 1.05)),
        ]);
        const thick = 0.025 + hash(i * 3 + ring * 11) * 0.02;
        const twig = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 7, thick, 5, false),
          twigMats[(i + ring) % twigMats.length]
        );
        root.add(twig);
      }
    }

    // Cozy inner twig bowl & soft mossy exterior cushions
    const innerCup = new THREE.Mesh(new THREE.SphereGeometry(0.66, 18, 12), mat.twigB);
    innerCup.scale.set(1.0, 0.34, 1.0);
    innerCup.position.y = 0.26;
    root.add(innerCup);

    for (let m = 0; m < 6; m++) {
      const ang = (m / 6) * Math.PI * 2 + 0.3;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat.nestMoss);
      tuft.scale.set(1.3, 0.52, 1.0);
      tuft.position.set(Math.cos(ang) * 0.85, 0.14 + (m % 2) * 0.06, Math.sin(ang) * 0.85);
      root.add(tuft);
    }

    // Satin-matte speckled Great Horned Owl egg
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 42; i++) {
      const th = (i / 42) * Math.PI;
      const y = -Math.cos(th) * 0.58;
      const r = Math.sin(th) * 0.42 * (1 + 0.14 * Math.cos(th));
      pts.push(new THREE.Vector2(Math.max(0.0001, r), y));
    }
    const eggPivot = new THREE.Group();
    eggPivot.position.set(0, 0.42, 0.04);
    const eggMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), mat.egg);
    eggMesh.position.y = 0.48;
    eggMesh.rotation.z = -0.05;
    eggPivot.add(eggMesh);
    root.add(eggPivot);

    castAll(root);
    return {
      root,
      phaseIndex: 0,
      animType: 'egg',
      baseRotY: 0,
      eggMesh: eggPivot,
      eyelids: [],
      greetTimer: 0,
    };
  };

  /* ============== PHASE 2: CUTE PLUSH CREAM HATCHLING (WARM & FRIENDLY!) ============== */
  const buildHatchling = (): AnimatedOwlHandle => {
    const root = new THREE.Group();

    // Soft twig nest pad under the baby hatchling
    for (let i = 0; i < 12; i++) {
      const a = hash(i * 9.3) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.64, 6), mat.twigA);
      st.position.set(Math.cos(a) * 0.55, 0.03, Math.sin(a) * 0.44);
      st.rotation.set(Math.PI * 0.5, 0, a + 0.7);
      root.add(st);
    }

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Chubby, huggable golden-cream pear body
    const chickProfile: [number, number][] = [
      [0.001, 0.0],
      [0.58, 0.09],
      [0.76, 0.36],
      [0.72, 0.68],
      [0.58, 0.96],
      [0.46, 1.14],
      [0.001, 1.22],
    ];
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(
        chickProfile.map(([r, y]) => new THREE.Vector2(r, y)),
        32
      ),
      mat.hatchDown
    );
    body.scale.set(1.04, 1.0, 0.96);
    bodyGroup.add(body);

    // Plush velvety golden-cream down tufts forming a super cute fluffy halo!
    addPlushPuffs(bodyGroup, mat.hatchCream, 26, 0, 0.58, 0, 0.66, 0.48, 0.58, 0.15, 23);

    // Articulated cute stubby downy wings that flutter happily when chirping
    const makeChickWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.65, 0.74, 0.04);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat.hatchCream);
      wing.scale.set(0.56, 1.24, 0.85);
      wing.position.set(side * 0.06, -0.18, 0);
      wing.rotation.z = side * -0.22;
      pivot.add(wing);
      bodyGroup.add(pivot);
      return pivot;
    };
    const wingLeft = makeChickWing(-1);
    const wingRight = makeChickWing(1);

    // Cute sitting soft beige feet tucked neatly forward
    [-0.27, 0.27].forEach((x) => {
      const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat.hatchCream);
      ankle.position.set(x, 0.14, 0.44);
      root.add(ankle);
      const foot = makeOwlFoot(mat.hatchFoot, 0.96, false);
      foot.position.set(x, 0.05, 0.56);
      root.add(foot);
    });

    // Adorable plush round head with rosy cheek blushes, happy sleeping smile-eyes & tiny chirping beak!
    const headGroup = new THREE.Group();
    headGroup.position.set(0.02, 1.18, 0.06);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(buildOwlHeadGeo(0.98, 0.92, 0.94), mat.hatchDown);
    headGroup.add(skull);

    // Fluffy baby crest & cheek tufts
    addPlushPuffs(headGroup, mat.hatchCream, 22, 0, 0.16, -0.04, 0.5, 0.34, 0.44, 0.13, 29);
    // Cute baby cowlick fluff tuft right on top of the head!
    [-0.08, 0.04, 0.14].forEach((tx, idx) => {
      const tuft = new THREE.Mesh(buildCurvedFeatherGeo(0.26, 0.12, 0.05, tx * 0.4), mat.hatchCream);
      tuft.position.set(tx, 0.46, 0.08);
      tuft.rotation.z = -tx * 1.4;
      tuft.rotation.y = (idx - 1) * 0.25;
      headGroup.add(tuft);
    });

    // Soft rosy Pixar cheek blushes (friendly & warm!)
    [-0.25, 0.25].forEach((x) => {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mat.hatchBlush);
      blush.scale.set(1.25, 0.72, 0.42);
      blush.position.set(x, -0.06, 0.48);
      headGroup.add(blush);
    });

    // Joyful, peaceful smiling crescent closed eyes ("^ ^" expression — super cute, zero creepy eyelids!)
    [-0.2, 0.2].forEach((x) => {
      const smileArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.098, 0.022, 8, 18, Math.PI),
        mat.sleepyLine
      );
      smileArc.position.set(x, 0.055, 0.525);
      headGroup.add(smileArc);
    });

    // Small cute chirping beak with animated lower jaw
    const upperBeak = new THREE.Mesh(buildHookedBeakGeo(0.84), mat.beak);
    upperBeak.position.set(0, 0.015, 0.52);
    headGroup.add(upperBeak);

    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.08, 0.5);
    const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 10), mat.hatchFoot);
    lowerBeak.rotation.x = Math.PI * 0.62;
    lowerBeak.position.set(0, -0.04, 0.06);
    jawGroup.add(lowerBeak);
    const mouthInside = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat.mouthWarm);
    mouthInside.position.set(0, -0.01, 0.03);
    jawGroup.add(mouthInside);
    headGroup.add(jawGroup);

    castAll(root);
    return {
      root,
      phaseIndex: 1,
      animType: 'hatchling',
      baseRotY: 0.14,
      bodyGroup,
      headGroup,
      jawGroup,
      wingLeft,
      wingRight,
      eyelids: [],
      greetTimer: 0,
    };
  };

  /* ============== PHASE 3: PLUSH SILVERY-GREY DOWNY NESTLING ============== */
  const buildNestling = (): AnimatedOwlHandle => {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const body = new THREE.Mesh(buildOwlTorsoGeo(1.06, 0.88, 1.02), mat.nestlingBody);
    body.rotation.y = Math.PI;
    body.position.y = 0.08;
    bodyGroup.add(body);

    // Sculpted plush folded wings wrapping snugly around flanks and back
    const makeNestlingWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.56, 1.06, -0.04);
      const wing = new THREE.Mesh(buildFoldedWingGeo(side, 0.78, 0.44), mat.nestlingBody);
      wing.position.set(0, -0.32, 0);
      wing.rotation.set(0.06, side * -0.1, side * 0.08);
      pivot.add(wing);
      bodyGroup.add(pivot);
      return pivot;
    };
    const wingLeft = makeNestlingWing(-1);
    const wingRight = makeNestlingWing(1);

    // Plush collar & flank fluff for seamless head-to-body silhouette
    addPlushPuffs(bodyGroup, mat.nestlingLight, 18, 0, 1.24, 0.04, 0.56, 0.22, 0.48, 0.13, 35);
    addPlushPuffs(bodyGroup, mat.nestlingLight, 14, 0, 0.56, 0.06, 0.66, 0.36, 0.56, 0.12, 39);

    // Cozy feathered sitting feet
    [-0.28, 0.28].forEach((x) => {
      const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat.nestlingLight);
      ankle.position.set(x, 0.14, 0.42);
      root.add(ankle);
      const foot = makeOwlFoot(mat.toe, 1.05, false);
      foot.position.set(x, 0.06, 0.55);
      root.add(foot);
    });

    // Big soulful expressive owlet head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.44, 0.06);
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(buildOwlHeadGeo(1.12, 0.96, 0.96), mat.nestlingBody);
    headGroup.add(skull);

    const faceShield = new THREE.Mesh(buildFacialDiscGeo(1.06, 0.9), mat.faceNestling);
    faceShield.position.set(0, -0.01, 0);
    headGroup.add(faceShield);

    // Cute budding curved ear tufts (articulated!)
    const makeBudTuft = (side: number) => {
      const tg = new THREE.Group();
      tg.position.set(side * 0.38, 0.42, 0.16);
      tg.rotation.set(-0.14, side * 0.1, side * -0.38);
      const outer = new THREE.Mesh(buildCurvedFeatherGeo(0.28, 0.16, 0.04, side * 0.04), mat.nestlingTuft);
      tg.add(outer);
      const inner = new THREE.Mesh(buildCurvedFeatherGeo(0.2, 0.11, 0.02, side * 0.02), mat.nestlingLight);
      inner.position.set(-side * 0.04, -0.02, 0.03);
      tg.add(inner);
      headGroup.add(tg);
      return tg;
    };
    const tuftLeft = makeBudTuft(-1);
    const tuftRight = makeBudTuft(1);

    // Soft curved cream V-brows
    [-1, 1].forEach((side) => {
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.01, 0.555),
        new THREE.Vector3(side * 0.12, 0.135, 0.57),
        new THREE.Vector3(side * 0.25, 0.195, 0.545),
        new THREE.Vector3(side * 0.36, 0.28, 0.41),
      ]);
      headGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(browCurve, 14, 0.038, 8, false), mat.nestlingLight)
      );
    });

    // Big soulful Pixar amber-brown glossy eyes
    const eyelids: THREE.Object3D[] = [];
    [-1, 1].forEach((side) => {
      const x = side * 0.21;
      const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.018, 10, 24), mat.charcoalRim);
      eyeRim.position.set(x, 0.035, 0.558);
      eyeRim.rotation.y = side * 0.14;
      headGroup.add(eyeRim);

      const eye = makeFriendlyOwlEye(0.132, mat.irisAmber, mat.eyelidGrey, side, false);
      eye.position.set(x, 0.035, 0.515);
      headGroup.add(eye);
      if (eye.userData.eyelid) eyelids.push(eye.userData.eyelid as THREE.Object3D);
    });

    // Fluffy white cheek lores + smooth hooked baby beak
    [-1, 1].forEach((side) => {
      const lore = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mat.throatWhite);
      lore.scale.set(0.95, 1.12, 0.68);
      lore.position.set(side * 0.075, -0.055, 0.545);
      headGroup.add(lore);
    });
    const beak = new THREE.Mesh(buildHookedBeakGeo(0.92), mat.beak);
    beak.position.set(0, -0.01, 0.535);
    headGroup.add(beak);

    castAll(root);
    return {
      root,
      phaseIndex: 2,
      animType: 'nestling',
      baseRotY: 0,
      bodyGroup,
      headGroup,
      wingLeft,
      wingRight,
      tuftLeft,
      tuftRight,
      eyelids,
      greetTimer: 0,
    };
  };

  /* ============== PHASES 4–6: GREAT HORNED OWLS (TRUE 3D PIXAR-INSPIRED ANIMATED RIGS) ============== */
  const buildGreatHornedOwl = (opts: {
    phaseIndex: number;
    scale: number;
    stage: 'fledgling' | 'juvenile' | 'adult';
    lean: number;
    pose: number;
  }): AnimatedOwlHandle => {
    const { phaseIndex, scale, stage, lean, pose } = opts;
    const isFledgling = stage === 'fledgling';
    const isAdult = stage === 'adult';

    const widthMul = isFledgling ? 1.05 : isAdult ? 1.02 : 1.01;
    const heightMul = isFledgling ? 0.94 : isAdult ? 1.05 : 1.0;
    const depthMul = isFledgling ? 1.0 : 0.96;
    const headScale = isFledgling ? 1.12 : isAdult ? 1.16 : 1.14;

    const bellyMat = isFledgling
      ? mat.bellyFledgling
      : isAdult
      ? mat.bellyAdult
      : mat.bellyJuvenile;
    const wingMat = isFledgling ? mat.wingFledgling : mat.wingAdult;
    const faceMat = isFledgling
      ? mat.faceFledgling
      : isAdult
      ? mat.faceAdult
      : mat.faceJuvenile;

    const root = new THREE.Group();

    // Thickly feathered cream-buff leg pantaloons + 3D talons wrapping cleanly around the branch!
    [-0.24 * widthMul, 0.24 * widthMul].forEach((x) => {
      const legUpper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.13, 0.42, 14),
        mat.legFeather
      );
      legUpper.position.set(x, 0.24, 0.04);
      root.add(legUpper);

      const ankleFluff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), mat.legFeather);
      ankleFluff.scale.set(1.05, 0.72, 1.05);
      ankleFluff.position.set(x, 0.08, 0.04);
      root.add(ankleFluff);

      const foot = makeOwlFoot(mat.toe, 1.08, true);
      foot.position.set(x, 0.0, 0.0);
      root.add(foot);
    });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 0.28, 0);
    bodyGroup.rotation.x = lean;
    root.add(bodyGroup);

    // Seamless athletic Great Horned Owl torso (slimmed so wings and face command the silhouette!)
    const torsoMesh = new THREE.Mesh(buildOwlTorsoGeo(widthMul, heightMul, depthMul), bellyMat);
    torsoMesh.rotation.y = Math.PI;
    bodyGroup.add(torsoMesh);

    // Sleek flush feathered neck bridge + sculpted dorsal scapular mantle covering the upper back seamlessly!
    const neckBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41 * widthMul, 0.5 * widthMul, 0.25, 18),
      isFledgling ? mat.nestlingLight : mat.wingAdult
    );
    neckBridge.position.set(0, 1.44 * heightMul, 0.01);
    bodyGroup.add(neckBridge);

    // Dorsal feathered back mantle bridging both folded wings across the spine (zero empty gap on the back!)
    const backMantle = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 24, 18, 0, Math.PI * 2, 0, Math.PI),
      wingMat
    );
    backMantle.scale.set(0.96 * widthMul, 1.18 * heightMul, 0.52 * depthMul);
    backMantle.position.set(0, 0.84 * heightMul, -0.36 * depthMul);
    backMantle.rotation.x = 0.14;
    bodyGroup.add(backMantle);

    // Bold, broad true-3D layered sculpted folded wings framing the flanks & wrapping completely over the back!
    const makeLayeredWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.54 * widthMul, 1.28 * heightMul, -0.05);
      pivot.rotation.set(0.06, side * -0.08, side * (isFledgling ? 0.05 : 0.08));
      bodyGroup.add(pivot);

      // Prominent rounded outer shoulder covert shell that curves inward across the back
      const wingShell = new THREE.Mesh(buildFoldedWingGeo(side, heightMul, 0.58), wingMat);
      wingShell.position.set(side * 0.04, -0.38 * heightMul, -0.02);
      pivot.add(wingShell);

      // Rounded shoulder mantle cap so the upper wing silhouette reads boldly from front, side & rear
      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), wingMat);
      shoulderCap.scale.set(0.84, 1.18 * heightMul, 1.04);
      shoulderCap.position.set(side * 0.12, -0.08 * heightMul, -0.04);
      pivot.add(shoulderCap);

      // Back-draping inner tertial / secondary wing coverts meeting cleanly along the owl's spine
      const dorsalCovert = new THREE.Mesh(
        buildCurvedFeatherGeo(1.06 * heightMul, 0.62, -0.14, side * -0.18),
        wingMat
      );
      dorsalCovert.position.set(-side * 0.18, -0.18 * heightMul, -0.46);
      dorsalCovert.rotation.set(Math.PI + 0.12, side * 0.18, side * 0.16);
      pivot.add(dorsalCovert);

      // Mid-wing terraced covert ridge for crisp 3D layered depth
      const covertMid = new THREE.Mesh(
        buildCurvedFeatherGeo(0.86 * heightMul, 0.5, 0.14, side * -0.1),
        wingMat
      );
      covertMid.position.set(side * 0.18, -0.5 * heightMul, -0.14);
      covertMid.rotation.set(Math.PI + 0.16, side * 0.42, side * 0.14);
      pivot.add(covertMid);

      // 5 overlapping tapered curved primary flight feathers crossing neatly over the lower back & upper tail
      for (let i = 0; i < 5; i++) {
        const blade = new THREE.Mesh(
          buildCurvedFeatherGeo((0.82 + i * 0.06) * heightMul, 0.28 - i * 0.018, 0.08, side * -0.14),
          i % 2 === 0 ? mat.umberPlume : mat.ochrePlume
        );
        blade.position.set(
          -side * (0.04 + i * 0.07),
          -0.64 * heightMul - i * 0.06,
          -0.28 - i * 0.065
        );
        blade.rotation.set(Math.PI - 0.3, side * (0.28 - i * 0.055), side * (0.22 + i * 0.04));
        pivot.add(blade);
      }

      return pivot;
    };
    const wingLeft = makeLayeredWing(-1);
    const wingRight = makeLayeredWing(1);

    // Sculpted 7-feather fanned barred 3D tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.14, -0.4);
    tailGroup.rotation.x = 0.42;
    bodyGroup.add(tailGroup);
    for (let i = -3; i <= 3; i++) {
      const rectrix = new THREE.Mesh(
        buildCurvedFeatherGeo(0.84 * heightMul, 0.24, 0.06, i * 0.02),
        Math.abs(i) % 2 === 0 ? wingMat : mat.umberPlume
      );
      rectrix.position.set(i * 0.085, 0.06, -Math.abs(i) * 0.018);
      rectrix.rotation.set(Math.PI, 0, i * 0.075);
      tailGroup.add(rectrix);
    }

    // ---------- Prominent, Friendly, Crystal-Clear Great Horned Owl Head ----------
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.52 * heightMul, 0.12);
    headGroup.scale.setScalar(headScale);
    headGroup.rotation.x = -lean * 0.85;
    headGroup.rotation.y = pose;
    bodyGroup.add(headGroup);

    const skull = new THREE.Mesh(
      buildOwlHeadGeo(1.18, 0.96, 0.98),
      isFledgling ? mat.nestlingBody : mat.wingAdult
    );
    headGroup.add(skull);

    // Plush twin-lobed facial disc shield sitting cleanly proud of the cranium
    const faceShield = new THREE.Mesh(buildFacialDiscGeo(1.14, 0.96), faceMat);
    headGroup.add(faceShield);

    // Crisp snow-white 3D "V" eyebrow feather ridges sweeping gently up into the ear tufts
    [-1, 1].forEach((side) => {
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.018, 0.582),
        new THREE.Vector3(side * 0.12, 0.148, 0.598),
        new THREE.Vector3(side * 0.265, 0.212, 0.574),
        new THREE.Vector3(side * 0.39, 0.32, 0.4),
      ]);
      headGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(browCurve, 16, 0.042, 8, false), mat.throatWhite)
      );
    });

    // Articulated 3-blade sculpted 3D Great Horned Owl ear tufts ("horns" / plumicorns)
    const tuftLen = isAdult ? 0.62 : stage === 'juvenile' ? 0.48 : 0.33;
    const tuftSpread = isAdult ? 0.44 : stage === 'juvenile' ? 0.4 : 0.34;
    const makeEarTuft = (side: number) => {
      const tg = new THREE.Group();
      tg.position.set(side * 0.37, 0.34, 0.25);
      tg.rotation.set(-0.14, side * 0.14, side * -tuftSpread);

      // Outer dark-umber curved feather blade
      const outerBlade = new THREE.Mesh(
        buildCurvedFeatherGeo(tuftLen, 0.24, 0.12, side * 0.08),
        mat.umberPlume
      );
      tg.add(outerBlade);

      // Warm tawny-ochre mid feather blade
      const midBlade = new THREE.Mesh(
        buildCurvedFeatherGeo(tuftLen * 0.86, 0.19, 0.08, side * 0.05),
        mat.ochrePlume
      );
      midBlade.position.set(-side * 0.035, -0.02, 0.032);
      midBlade.rotation.z = side * 0.08;
      tg.add(midBlade);

      // Crisp cream-white inner brow-extension plume
      const innerBlade = new THREE.Mesh(
        buildCurvedFeatherGeo(tuftLen * 0.64, 0.13, 0.04, side * 0.02),
        mat.creamPlume
      );
      innerBlade.position.set(-side * 0.07, -0.03, 0.058);
      innerBlade.rotation.z = side * 0.16;
      tg.add(innerBlade);

      headGroup.add(tg);
      return tg;
    };
    const tuftLeft = makeEarTuft(-1);
    const tuftRight = makeEarTuft(1);

    // Big warm luminous Pixar golden-amber 3D eyes — clearly readable even at full overview distance!
    const eyelids: THREE.Object3D[] = [];
    [-1, 1].forEach((side) => {
      const x = side * 0.22;
      const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 10, 24), mat.charcoalRim);
      eyeRim.position.set(x, 0.035, 0.582);
      eyeRim.rotation.y = side * 0.14;
      headGroup.add(eyeRim);

      const eye = makeFriendlyOwlEye(0.146, mat.irisGold, mat.eyelid, side, true);
      eye.position.set(x, 0.035, 0.54);
      headGroup.add(eye);
      if (eye.userData.eyelid) eyelids.push(eye.userData.eyelid as THREE.Object3D);
    });

    // Soft fluffy white cheek lores hugging the sleek hooked raptor beak
    [-1, 1].forEach((side) => {
      const lore = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mat.throatWhite);
      lore.scale.set(0.96, 1.14, 0.72);
      lore.position.set(side * 0.08, -0.055, 0.574);
      headGroup.add(lore);
    });

    const beak = new THREE.Mesh(buildHookedBeakGeo(1.04), mat.beak);
    beak.position.set(0, -0.008, 0.566);
    headGroup.add(beak);

    root.scale.setScalar(scale);
    castAll(root);
    return {
      root,
      phaseIndex,
      animType: 'perched',
      baseRotY: pose,
      bodyGroup,
      headGroup,
      wingLeft,
      wingRight,
      tuftLeft,
      tuftRight,
      eyelids,
      greetTimer: 0,
    };
  };

  const buildStage = (index: number): AnimatedOwlHandle => {
    switch (index) {
      case 0:
        return buildEggNest();
      case 1:
        return buildHatchling();
      case 2:
        return buildNestling();
      case 3:
        return buildGreatHornedOwl({
          phaseIndex: 3,
          scale: 0.84,
          stage: 'fledgling',
          lean: 0.14,
          pose: -0.06,
        });
      case 4:
        return buildGreatHornedOwl({
          phaseIndex: 4,
          scale: 0.94,
          stage: 'juvenile',
          lean: 0.07,
          pose: 0.1,
        });
      default:
        return buildGreatHornedOwl({
          phaseIndex: 5,
          scale: 1.06,
          stage: 'adult',
          lean: 0.02,
          pose: -0.03,
        });
    }
  };

  const setThemeLighting = (mode: 'light' | 'dark' | 'halloween') => {
    const isDark = mode !== 'light';
    mat.irisGold.emissiveIntensity = isDark ? 0.5 : 0.36;
    mat.irisAmber.emissiveIntensity = isDark ? 0.3 : 0.18;
  };

  const dispose = () => {
    disposableTextures.forEach((t) => t.dispose());
    Object.values(mat).forEach((m) => m.dispose());
  };

  return { buildStage, setThemeLighting, dispose };
}

/**
 * Mounts Buddy Shop RPG cosmetics onto any of the 6 3D Owl growth stages
 * (including Phase 1 Egg in nest).
 */
export function attachCosmeticToOwl(
  handle: AnimatedOwlHandle,
  cosmeticId?: CompanionCosmeticId
): (() => void) | null {
  if (!cosmeticId || cosmeticId === 'default') return null;

  const group = new THREE.Group();
  group.name = 'cb-owl-cosmetic';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const isEgg = handle.animType === 'egg';
  const isFlyingRig = 'bodyPivot' in handle;
  let parent: THREE.Object3D = handle.headGroup ?? handle.eggMesh ?? handle.root;

  if (cosmeticId === 'scholar_cap') {
    const capMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.45,
        metalness: 0.2,
      })
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.5,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.7,
      })
    );

    const skullCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.29, 0.14, 16)),
      capMat
    );
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.68, 0.045, 0.68)),
      capMat
    );
    board.position.y = 0.09;
    board.rotation.y = Math.PI / 4;

    const rim = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.71, 0.02, 0.71)),
      trimMat
    );
    rim.position.y = 0.07;
    rim.rotation.y = Math.PI / 4;

    const button = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.045, 10, 10)),
      goldMat
    );
    button.position.y = 0.125;

    const tassel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.015, 0.032, 0.24, 8)),
      goldMat
    );
    tassel.position.set(0.26, -0.02, 0.18);
    tassel.rotation.z = -0.25;

    group.add(skullCap, board, rim, button, tassel);
    if (isEgg) {
      group.position.set(0, 0.62, 0);
      group.rotation.z = -0.14;
      group.scale.setScalar(0.85);
    } else {
      const crownY = isFlyingRig
        ? 0.51
        : handle.phaseIndex === 1
        ? 0.47
        : handle.phaseIndex === 2
        ? 0.5
        : 0.52;
      group.position.set(0, crownY, -0.02);
      group.rotation.x = -0.08;
    }
  } else if (cosmeticId === 'cyber_visor') {
    const visorMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.3,
        transparent: true,
        opacity: 0.62,
      })
    );
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.3,
        metalness: 0.85,
      })
    );

    if (isEgg) {
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.45, 0.032, 12, 36)),
        visorMat
      );
      ring.rotation.x = Math.PI / 2;
      const trim = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.47, 0.015, 8, 36)),
        frameMat
      );
      trim.rotation.x = Math.PI / 2;
      group.add(ring, trim);
      group.position.set(0, 0.12, 0);
    } else {
      const visorRadius = isFlyingRig ? 0.58 : 0.52;
      const shield = new THREE.Mesh(
        track(
          new THREE.CylinderGeometry(
            visorRadius,
            visorRadius,
            0.2,
            24,
            1,
            true,
            -Math.PI * 0.34,
            Math.PI * 0.68
          )
        ),
        visorMat
      );
      const topBar = new THREE.Mesh(
        track(new THREE.TorusGeometry(visorRadius + 0.005, 0.018, 8, 28, Math.PI * 0.7)),
        frameMat
      );
      topBar.rotation.x = Math.PI / 2;
      topBar.rotation.z = -Math.PI * 0.85;
      topBar.position.y = 0.1;

      group.add(shield, topBar);
      group.position.set(0, isFlyingRig ? 0.04 : 0.05, isFlyingRig ? 0.19 : 0.12);
    }
  } else if (cosmeticId === 'golden_halo') {
    const haloMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.7,
        roughness: 0.18,
        metalness: 0.9,
      })
    );
    const halo = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.36, 0.032, 12, 36)),
      haloMat
    );
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
    group.userData.spinRole = 'halo';
    if (isEgg) {
      group.position.set(0, 0.78, 0);
    } else {
      const haloY = isFlyingRig ? 0.66 : handle.phaseIndex === 1 ? 0.62 : 0.68;
      group.position.set(0, haloY, 0);
    }
  } else if (cosmeticId === 'nebula_aura') {
    parent = handle.root;
    const auraMat1 = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.4,
        transparent: true,
        opacity: 0.78,
      })
    );
    const auraMat2 = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.8,
        roughness: 0.2,
        metalness: 0.4,
        transparent: true,
        opacity: 0.7,
      })
    );
    const ring1 = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.82, 0.022, 10, 44)),
      auraMat1
    );
    ring1.rotation.set(Math.PI * 0.42, 0.28, 0);
    const ring2 = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.94, 0.018, 10, 44)),
      auraMat2
    );
    ring2.rotation.set(-Math.PI * 0.36, -0.32, 0.4);
    group.add(ring1, ring2);
    group.position.set(0, isEgg ? 0.72 : 1.05, 0);
    group.userData.spinRole = 'aura';
  }

  parent.add(group);
  return () => {
    parent.remove(group);
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };
}

/* ------------------------------------------------------------------ */
/* Pixar-Inspired Secondary-Motion & Greeting Animation Controller     */
/* ------------------------------------------------------------------ */

export function updateOwlAnimations(
  handles: AnimatedOwlHandle[],
  t: number,
  dt: number,
  options: {
    followCursor: boolean;
    selectedPhase: number;
    smoothLookX: number;
    smoothLookY: number;
  }
) {
  const { followCursor, selectedPhase, smoothLookX, smoothLookY } = options;

  for (let k = 0; k < handles.length; k++) {
    const h = handles[k];
    const i = h.phaseIndex;

    // Decay friendly greeting reaction smoothly over 1.25s
    let greetEase = 0;
    if (h.greetTimer > 0) {
      h.greetTimer = Math.max(0, h.greetTimer - dt);
      greetEase = Math.sin((h.greetTimer / 1.25) * Math.PI);
    }

    // 1. Calm organic chest breathing (with cheerful happy bounce during greetings!)
    if (h.bodyGroup) {
      const breath = Math.sin(t * 2.0 + i * 1.4);
      const bounce = greetEase * 0.045;
      h.bodyGroup.scale.set(
        1 + breath * 0.017 - bounce * 0.35,
        1 + breath * 0.015 + bounce,
        1 + breath * 0.02
      );
    }

    // 2. Natural asynchronous blinking (with warm double-blink on greeting!)
    if (h.eyelids.length > 0) {
      const period = 3.5 + (i % 3) * 0.85;
      const cycle = (t + i * 1.65) % period;
      let lidScale = 0.04;
      if (cycle < 0.17) {
        lidScale = 0.04 + Math.sin((cycle / 0.17) * Math.PI) * 1.08;
      } else if (i === 5 && cycle > 0.24 && cycle < 0.38 && Math.floor((t + 1.65) / period) % 3 === 0) {
        // Occasional natural double-blink on Adult Dr Who's-Who!
        lidScale = 0.04 + Math.sin(((cycle - 0.24) / 0.14) * Math.PI) * 1.05;
      }
      if (greetEase > 0.65) {
        lidScale = Math.max(lidScale, (greetEase - 0.65) * 2.8);
      }
      for (let e = 0; e < h.eyelids.length; e++) {
        h.eyelids[e].scale.y = lidScale;
      }
    }

    // 3. Stage-specific playful Pixar motion
    switch (h.animType) {
      case 'egg': {
        if (h.eggMesh) {
          // Cozy periodic anticipation wiggle ("ready to hatch!") + extra joyful wiggle on click
          const wobCycle = t % 3.4;
          const idleWob =
            wobCycle < 0.65
              ? Math.sin((wobCycle / 0.65) * Math.PI * 3) * Math.sin((wobCycle / 0.65) * Math.PI) * 0.11
              : 0;
          const greetWob = greetEase * Math.sin(t * 18) * 0.14;
          h.eggMesh.rotation.z = idleWob + greetWob;
          h.eggMesh.rotation.x = Math.cos(t * 2.1) * 0.025 + greetEase * 0.06;
        }
        break;
      }

      case 'hatchling': {
        const chirpWave = Math.max(0, Math.sin(t * 3.4));
        if (h.headGroup) {
          h.headGroup.rotation.y = h.baseRotY + Math.sin(t * 1.4) * 0.14;
          h.headGroup.rotation.x = -0.14 + chirpWave * 0.1 + greetEase * -0.1;
          h.headGroup.rotation.z = Math.sin(t * 1.9) * 0.09 + greetEase * 0.12;
        }
        if (h.jawGroup) {
          h.jawGroup.rotation.x = chirpWave * 0.28 + greetEase * 0.25;
        }
        // Adorable excited stubby baby wing flutters!
        const flutter = (chirpWave * 0.24 + greetEase * 0.42) * Math.sin(t * 13);
        if (h.wingLeft) h.wingLeft.rotation.z = -0.1 - Math.abs(flutter);
        if (h.wingRight) h.wingRight.rotation.z = 0.1 + Math.abs(flutter);
        break;
      }

      case 'nestling': {
        // Iconic curious owl head-tilts!
        if (h.headGroup) {
          const curiousWave = Math.sin(t * 0.85 + 1.1);
          h.headGroup.rotation.y = Math.sin(t * 0.72) * 0.22;
          h.headGroup.rotation.z = curiousWave * 0.18 + greetEase * 0.22;
          h.headGroup.rotation.x = Math.sin(t * 1.15) * 0.05;
        }
        if (h.tuftLeft && h.tuftRight) {
          const perk = 0.38 - greetEase * 0.14 - Math.max(0, Math.sin(t * 0.85)) * 0.05;
          h.tuftLeft.rotation.z = perk;
          h.tuftRight.rotation.z = -perk;
        }
        break;
      }

      case 'perched': {
        if (h.headGroup) {
          if (followCursor && i === selectedPhase) {
            // Smooth, engaging true-3D cursor tracking on Landing Page Dr Who's-Who!
            h.headGroup.rotation.y = h.baseRotY + smoothLookX * 0.68 + Math.sin(t * 0.8) * 0.04;
            h.headGroup.rotation.x = smoothLookY * 0.34 + Math.sin(t * 1.3) * 0.02;
            h.headGroup.rotation.z = -smoothLookX * 0.14 + greetEase * 0.16;
          } else {
            // Expressive asynchronous "look → curious tilt → hold" owl gaze
            const rawWave = Math.sin(t * 0.68 + i * 1.95);
            const smoothHold = Math.tanh(rawWave * 1.65);
            const microLook = Math.sin(t * 1.45 + i * 0.8) * 0.06;
            h.headGroup.rotation.y = h.baseRotY + smoothHold * 0.28 + microLook;
            h.headGroup.rotation.z = -smoothHold * 0.12 + greetEase * 0.18;
            h.headGroup.rotation.x = Math.sin(t * 0.95 + i) * 0.045 - greetEase * 0.06;
          }
        }

        // Expressive articulated ear-tuft (plumicorn) perk & flex!
        if (h.tuftLeft && h.tuftRight) {
          const baseSpread = i === 5 ? 0.44 : i === 4 ? 0.4 : 0.34;
          const cursorAlert =
            followCursor && i === selectedPhase ? Math.hypot(smoothLookX, smoothLookY) * 0.1 : 0;
          const perk = Math.max(
            0.16,
            baseSpread - greetEase * 0.16 - cursorAlert - Math.sin(t * 1.2 + i) * 0.03
          );
          h.tuftLeft.rotation.z = perk;
          h.tuftRight.rotation.z = -perk;
        }

        // Occasional Pixar secondary wing-shrug settle (every ~7 seconds)
        if (h.wingLeft && h.wingRight) {
          const shrugCycle = (t + i * 2.3) % 7.2;
          const shrug =
            shrugCycle < 0.55 ? Math.sin((shrugCycle / 0.55) * Math.PI) * 0.095 : 0;
          const greetLift = greetEase * 0.12;
          const baseWingZ = i === 3 ? 0.04 : 0.08;
          h.wingLeft.rotation.z = -baseWingZ - shrug - greetLift;
          h.wingRight.rotation.z = baseWingZ + shrug + greetLift;
        }
        break;
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Stylized Azure-Cyan-Gold Hero Aero-Owl Flying Rig (4 Textures)      */
/* ------------------------------------------------------------------ */

export interface FlyingOwlCustomPalette {
  body: string;
  wingtips: string;
  accent: string;
  coreGlow: string;
}

export interface FlyingOwlRig extends AnimatedOwlHandle {
  bodyPivot: THREE.Group;
  wingLeftOuter: THREE.Group;
  wingRightOuter: THREE.Group;
  tailGroup: THREE.Group;
  legsGroup: THREE.Group;
  updateFlightPose: (params: {
    t: number;
    flightBlend: number; // 0 = perched, 1 = airborne
    flapIntensity: number; // 0 = glide, 1 = active wingbeats
    flapPhase: number;
    bankAngle: number; // radians, roll into turns
    pitchAngle: number; // radians, climb (+) or descend (-)
    isGliding?: boolean; // SPACE glide boost flattens wings sleekly
    isHovering?: boolean; // Mid-air hovering idle posture
  }) => void;
  getWingTipWorldPositions: (leftOut: THREE.Vector3, rightOut: THREE.Vector3) => void;
  setAccentColor: (primaryHex: string, accentHex: string) => void;
  setCustomPalette: (palette: FlyingOwlCustomPalette) => void;
  setThemeLighting: (mode: 'light' | 'dark' | 'halloween') => void;
  dispose: () => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const c = new THREE.Color(hex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createAeroOwlChestTexture(
  bodyHex = '#1d4ed8',
  wingtipsHex = '#22d3ee',
  accentHex = '#fbbf24'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.55, hexToRgba(accentHex, 0.22));
  grad.addColorStop(1, hexToRgba(wingtipsHex, 0.28));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Stylized shoulder trim & accent chest scallops
  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 42, 256);
  ctx.fillRect(214, 0, 42, 256);

  ctx.strokeStyle = hexToRgba(accentHex, 0.62);
  ctx.lineWidth = 3;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      const cx = 64 + col * 32 + (row % 2) * 14;
      const cy = 44 + row * 28;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAeroOwlWingTexture(
  bodyHex = '#1d4ed8',
  wingtipsHex = '#22d3ee',
  accentHex = '#fbbf24'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const deepBody = new THREE.Color(bodyHex).multiplyScalar(0.72).getStyle();
  const midWing = new THREE.Color(bodyHex).lerp(new THREE.Color(wingtipsHex), 0.45).getStyle();
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, deepBody);
  grad.addColorStop(0.45, midWing);
  grad.addColorStop(0.82, wingtipsHex);
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Scalloped wingtip & accent feather layering
  for (let row = 0; row < 8; row++) {
    const y = 20 + row * 30;
    const isAccentRow = row >= 6;
    for (let col = 0; col < 8; col++) {
      const x = col * 36 + (row % 2) * 18;
      ctx.fillStyle = isAccentRow
        ? hexToRgba(accentHex, 0.88)
        : row >= 3
        ? hexToRgba(wingtipsHex, 0.72)
        : hexToRgba(bodyHex, 0.68);
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isAccentRow
        ? 'rgba(15, 23, 42, 0.35)'
        : 'rgba(248, 250, 252, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAeroOwlFaceTexture(
  bodyHex = '#1d4ed8',
  wingtipsHex = '#22d3ee',
  accentHex = '#fbbf24'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const deepBody = new THREE.Color(bodyHex).multiplyScalar(0.76).getStyle();

  // Twin luminous facial discs framed in custom wingtip & body colors
  const drawDisc = (cx: number, cy: number) => {
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 62);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.68, hexToRgba(accentHex, 0.25));
    g.addColorStop(0.88, wingtipsHex);
    g.addColorStop(1, deepBody);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();
  };
  drawDisc(86, 134);
  drawDisc(170, 134);

  // Accent crown forehead chevron
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(78, 72);
  ctx.lineTo(128, 92);
  ctx.lineTo(178, 72);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates the stylized Azure-Cyan-Gold Hero Aero-Owl rig with explorer backpack,
 * aviator brow crest, fanned golden-tipped wings, and wingtip trail anchors.
 * 100% compatible with `attachCosmeticToOwl`.
 */
export function createFlyingOwlRig(
  maxAniso: number,
  phaseIndex: number
): FlyingOwlRig {
  const clampedPhase = Math.max(0, Math.min(5, Math.floor(phaseIndex)));

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = Math.min(maxAniso, 4);
    texs.push(t);
    return t;
  };

  // Paint ONLY 4 lightweight Hero Aero-Owl textures
  let bellyTex = createAeroOwlChestTexture();
  let wingTex = createAeroOwlWingTexture();
  let faceTex = createAeroOwlFaceTexture();
  bellyTex.anisotropy = Math.min(maxAniso, 4);
  wingTex.anisotropy = Math.min(maxAniso, 4);
  faceTex.anisotropy = Math.min(maxAniso, 4);
  const irisTex = trackTex(createPixarOwlIrisTexture('gold'));
  let lastPaletteKey = '#1d4ed8|#22d3ee|#fbbf24|#38bdf8';

  const matBelly = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bellyTex,
      roughness: 0.58,
      metalness: 0.08,
    })
  );
  const matWing = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wingTex,
      roughness: 0.52,
      metalness: 0.14,
      side: THREE.DoubleSide,
    })
  );
  const matCobalt = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.48,
      metalness: 0.18,
      side: THREE.DoubleSide,
    })
  );
  const matCyanFeather = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: new THREE.Color(0x0891b2),
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })
  );
  const matGoldFeather = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.24,
      roughness: 0.36,
      metalness: 0.32,
      side: THREE.DoubleSide,
    })
  );
  const matFace = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.62,
      emissive: new THREE.Color(0x1e3a8a),
      emissiveIntensity: 0.08,
      alphaTest: 0.28,
    })
  );
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: irisTex,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.45,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );
  const matPackShell = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.52,
    })
  );
  const matPackTrim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.34,
      metalness: 0.6,
    })
  );
  const matCoreGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.1,
    })
  );
  const matWhite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.64,
      side: THREE.DoubleSide,
    })
  );
  const matRim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.5,
      metalness: 0.3,
    })
  );
  const matBeak = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.22,
    })
  );
  const matFoot = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.45,
      metalness: 0.18,
    })
  );
  const matGlint = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const matLid = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.6,
    })
  );

  // Hero scale & sweeping majestic wingspan (scales gently with level phase 0..5)
  const rigScale = 1.08 + clampedPhase * 0.045;
  const wingSpanScale = 1.24 + clampedPhase * 0.045;
  const tuftLen = 0.42 + clampedPhase * 0.05;
  const tuftSpread = 0.38 + clampedPhase * 0.02;

  const root = new THREE.Group();
  root.scale.setScalar(rigScale);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.32, 0);
  root.add(bodyPivot);

  const bodyGroup = new THREE.Group();
  bodyPivot.add(bodyGroup);

  // Sculpted aerodynamic torso
  const torso = new THREE.Mesh(trackGeo(buildOwlTorsoGeo(0.96, 1.02, 0.94)), matBelly);
  torso.rotation.y = Math.PI;
  bodyGroup.add(torso);

  // Deep cobalt aerodynamic mantle across back & shoulders
  const backMantle = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.64, 20, 14)),
    matCobalt
  );
  backMantle.scale.set(0.94, 1.15, 0.56);
  backMantle.position.set(0, 0.84, -0.34);
  bodyGroup.add(backMantle);

  // Golden chest collar chevron (heroic armor trim)
  const chestTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.46, 0.055, 8, 20, Math.PI)),
    matGoldFeather
  );
  chestTrim.position.set(0, 1.16, 0.24);
  chestTrim.rotation.set(0.32, 0, Math.PI);
  bodyGroup.add(chestTrim);

  // Sleek Explorer Tech-Backpack on back (inspired by reference image!)
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.86, -0.68);
  bodyGroup.add(packGroup);

  const packBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.68, 0.28)),
    matPackShell
  );
  packGroup.add(packBody);

  const packFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 0.14, 0.31)),
    matPackTrim
  );
  packFrame.position.set(0, 0.26, 0);
  packGroup.add(packFrame);

  const packCoreRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.16, 0.032, 8, 18)),
    matPackTrim
  );
  packCoreRing.position.set(0, -0.02, -0.15);
  packGroup.add(packCoreRing);

  const packCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16)),
    matCoreGlow
  );
  packCore.rotation.x = Math.PI * 0.5;
  packCore.position.set(0, -0.02, -0.15);
  packGroup.add(packCore);

  // Harness straps wrapping gently over shoulders
  [-0.24, 0.24].forEach((sx) => {
    const strap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.58)),
      matGoldFeather
    );
    strap.position.set(sx, 0.18, 0.26);
    packGroup.add(strap);
  });

  // Cute dangling explorer pouch charm swinging subtly beneath tail/pack
  const pouchPivot = new THREE.Group();
  pouchPivot.position.set(0.12, -0.34, -0.06);
  packGroup.add(pouchPivot);
  const pouchCord = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6)),
    matGoldFeather
  );
  pouchCord.position.set(0, -0.1, 0);
  pouchPivot.add(pouchCord);
  const pouchBag = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.12)),
    matCyanFeather
  );
  pouchBag.position.set(0, -0.26, 0);
  pouchPivot.add(pouchBag);

  // Feathered legs & golden talons
  const legsGroup = new THREE.Group();
  legsGroup.position.set(0, 0.18, 0.04);
  bodyGroup.add(legsGroup);
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.1, 0.34, 10));
  const toeGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.14, 4, 6));
  [-0.22, 0.22].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, matWhite);
    leg.position.set(lx, -0.1, 0);
    legsGroup.add(leg);
    [-0.35, 0, 0.35].forEach((ang) => {
      const toe = new THREE.Mesh(toeGeo, matFoot);
      toe.rotation.x = Math.PI * 0.45;
      toe.rotation.z = -ang;
      toe.position.set(lx + Math.sin(ang) * 0.08, -0.26, 0.09);
      legsGroup.add(toe);
    });
  });

  // Sweeping Multi-Layered Azure, Turquoise & Gold-Tipped Hero Wings
  const buildFlyingWing = (side: -1 | 1) => {
    const innerPivot = new THREE.Group();
    innerPivot.position.set(side * 0.46, 1.14, -0.04);
    bodyGroup.add(innerPivot);

    const innerSpan = 1.15 * wingSpanScale;
    const innerMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.54, 18, 12)),
      matWing
    );
    innerMesh.scale.set(innerSpan, 0.14, 0.82);
    innerMesh.position.set(side * innerSpan * 0.48, 0, -0.14);
    innerPivot.add(innerMesh);

    // Leading-edge azure-gold shoulder crest
    const shoulderEdge = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.07, innerSpan * 0.82, 4, 8)),
      matCobalt
    );
    shoulderEdge.rotation.z = Math.PI * 0.5;
    shoulderEdge.position.set(side * innerSpan * 0.48, 0.05, 0.2);
    innerPivot.add(shoulderEdge);

    // Secondary trailing flight feathers alternating electric cyan & cobalt
    const secGeo = trackGeo(buildCurvedFeatherGeo(0.84, 0.27, 0.055, 0));
    for (let i = 0; i < 5; i++) {
      const sec = new THREE.Mesh(
        secGeo,
        i % 2 === 0 ? matCyanFeather : matCobalt
      );
      sec.position.set(side * (0.22 + i * 0.22 * wingSpanScale), -0.02, -0.22);
      sec.rotation.set(-Math.PI * 0.52, side * 0.08, side * -0.08);
      innerPivot.add(sec);
    }

    // Outer primary pinion pivot
    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * innerSpan * 0.9, 0.01, -0.04);
    innerPivot.add(outerPivot);

    const outerSpan = 1.22 * wingSpanScale;
    const outerCovert = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.44, 16, 10)),
      matWing
    );
    outerCovert.scale.set(outerSpan * 0.92, 0.11, 0.6);
    outerCovert.position.set(side * outerSpan * 0.36, 0, -0.12);
    outerPivot.add(outerCovert);

    // 6 fanned primary flight feathers with glowing golden tips & turquoise/cobalt vanes
    for (let p = 0; p < 6; p++) {
      const featherLen = (1.06 + (5 - p) * 0.11) * wingSpanScale;
      const primGeo = trackGeo(
        buildCurvedFeatherGeo(featherLen, 0.24, 0.055, side * 0.03)
      );
      const primMat =
        p === 0 || p === 2 || p === 4
          ? matGoldFeather
          : p === 1 || p === 3
          ? matCyanFeather
          : matCobalt;
      const prim = new THREE.Mesh(primGeo, primMat);
      prim.position.set(
        side * (0.14 + (5 - p) * 0.12 * wingSpanScale),
        0.01,
        -0.05 - p * 0.085
      );
      prim.rotation.set(
        -Math.PI * 0.5 + 0.04,
        0,
        side * (-Math.PI * 0.5 + 0.1 + p * 0.13)
      );
      outerPivot.add(prim);
    }

    // Wingtip slipstream ribbon anchor
    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(side * outerSpan * 1.18, 0.02, -0.12);
    outerPivot.add(tipAnchor);

    return { innerPivot, outerPivot, tipAnchor };
  };

  const leftWing = buildFlyingWing(-1);
  const rightWing = buildFlyingWing(1);

  // Broad fanned sapphire-cyan-gold tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.12, -0.4);
  tailGroup.rotation.x = 0.36;
  bodyGroup.add(tailGroup);
  const tailFeatherGeo = trackGeo(buildCurvedFeatherGeo(0.96, 0.25, 0.05, 0));
  for (let i = -2; i <= 2; i++) {
    const tfMat =
      i === 0
        ? matCyanFeather
        : Math.abs(i) === 2
        ? matGoldFeather
        : matCobalt;
    const tf = new THREE.Mesh(tailFeatherGeo, tfMat);
    tf.position.set(i * 0.11, 0.04, -Math.abs(i) * 0.025);
    tf.rotation.set(Math.PI, 0, i * 0.14);
    tailGroup.add(tf);
  }

  // Expressive Stylized Hero Aero-Owl Head (100% compatible with attachCosmeticToOwl)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.14);
  headGroup.scale.setScalar(1.12);
  bodyGroup.add(headGroup);

  const skull = new THREE.Mesh(trackGeo(buildOwlHeadGeo(1.14, 0.94, 0.96)), matCobalt);
  headGroup.add(skull);

  const faceShield = new THREE.Mesh(trackGeo(buildFacialDiscGeo(1.12, 0.94)), matFace);
  headGroup.add(faceShield);

  // Luminous golden V-brow crest
  ([-1, 1] as const).forEach((side) => {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.58),
      new THREE.Vector3(side * 0.12, 0.15, 0.596),
      new THREE.Vector3(side * 0.27, 0.22, 0.568),
      new THREE.Vector3(side * 0.4, 0.33, 0.38),
    ]);
    headGroup.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(browCurve, 12, 0.042, 6, false)),
        matGoldFeather
      )
    );
  });

  // Sleek Aviator Ear-Cup Headset Trim (subtle reference nod!)
  const cupGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14));
  const cupRingGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.022, 8, 16));
  ([-1, 1] as const).forEach((side) => {
    const cup = new THREE.Mesh(cupGeo, matPackShell);
    cup.rotation.z = Math.PI * 0.5;
    cup.position.set(side * 0.56, 0.04, 0.14);
    headGroup.add(cup);

    const glowRing = new THREE.Mesh(cupRingGeo, matCoreGlow);
    glowRing.rotation.y = Math.PI * 0.5;
    glowRing.position.set(side * 0.605, 0.04, 0.14);
    headGroup.add(glowRing);
  });

  // Swept-back azure & gold hero ear tufts
  const makeTuft = (side: -1 | 1) => {
    const tg = new THREE.Group();
    tg.position.set(side * 0.36, 0.35, 0.22);
    tg.rotation.set(-0.18, side * 0.16, side * -tuftSpread);
    tg.add(
      new THREE.Mesh(
        trackGeo(buildCurvedFeatherGeo(tuftLen, 0.22, 0.1, side * 0.06)),
        matCobalt
      )
    );
    const mid = new THREE.Mesh(
      trackGeo(buildCurvedFeatherGeo(tuftLen * 0.84, 0.15, 0.06, side * 0.04)),
      matGoldFeather
    );
    mid.position.set(-side * 0.03, -0.02, 0.035);
    tg.add(mid);
    headGroup.add(tg);
    return tg;
  };
  const tuftLeft = makeTuft(-1);
  const tuftRight = makeTuft(1);

  // Expressive golden eyes with catchlights & eyelids
  const eyelids: THREE.Object3D[] = [];
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.144, 18, 14));
  eyeGeo.rotateY(-Math.PI * 0.5);
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.148, 0.02, 8, 18));
  const glintGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 6));
  const lidGeo = trackGeo(
    new THREE.SphereGeometry(0.156, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)
  );

  ([-1, 1] as const).forEach((side) => {
    const ex = side * 0.215;
    const rim = new THREE.Mesh(rimGeo, matRim);
    rim.position.set(ex, 0.035, 0.578);
    rim.rotation.y = side * 0.14;
    headGroup.add(rim);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.035, 0.538);
    eyeGroup.add(new THREE.Mesh(eyeGeo, matIris));
    const gl = new THREE.Mesh(glintGeo, matGlint);
    gl.position.set(-0.04, 0.04, 0.138);
    eyeGroup.add(gl);

    const lid = new THREE.Mesh(lidGeo, matLid);
    lid.rotation.x = -Math.PI * 0.06;
    lid.scale.y = 0.04;
    eyeGroup.add(lid);
    eyelids.push(lid);
    headGroup.add(eyeGroup);
  });

  // Golden-amber hooked beak
  const beak = new THREE.Mesh(trackGeo(buildHookedBeakGeo(1.0)), matBeak);
  beak.position.set(0, -0.008, 0.562);
  headGroup.add(beak);

  const updateFlightPose: FlyingOwlRig['updateFlightPose'] = ({
    t,
    flightBlend,
    flapIntensity,
    flapPhase,
    bankAngle,
    pitchAngle,
    isGliding = false,
    isHovering = false,
  }) => {
    const fb = Math.max(0, Math.min(1, flightBlend));

    // Pitch body smoothly: upright perched (0.08) ↔ buoyant mid-air hover (0.58) ↔ forward soar (1.06+)
    const glideBonus = isGliding ? 0.12 : 0;
    const airPitch = isHovering ? 0.58 : 1.06 + glideBonus;
    const basePitch = 0.08 * (1 - fb) + (airPitch - pitchAngle * 0.65) * fb;
    bodyPivot.rotation.x = basePitch;
    bodyPivot.rotation.z = bankAngle;

    // Head counter-pitches & scans curiously when perched OR hovering mid-air
    const idleLookY = isHovering
      ? Math.sin(t * 1.15) * 0.24
      : (1 - fb) * Math.sin(t * 0.85) * 0.24;
    const idleTiltZ = isHovering
      ? Math.sin(t * 0.9) * 0.07
      : (1 - fb) * Math.sin(t * 0.65) * 0.08;
    headGroup.rotation.x = -basePitch * 0.85 + Math.sin(t * 1.4) * 0.02;
    headGroup.rotation.y = idleLookY - bankAngle * 0.35;
    headGroup.rotation.z = idleTiltZ - bankAngle * 0.45;

    // Breathing / flight lift bob
    const breath = Math.sin(t * 2.2) * 0.018 * (1 - fb);
    const effFlap = isGliding ? 0.08 : flapIntensity;
    const flapLift = Math.sin(flapPhase - 0.4) * 0.09 * effFlap * fb;
    bodyPivot.position.y = 0.32 + flapLift;
    bodyGroup.scale.set(1 + breath, 1 + breath, 1 + breath);

    // Dangling satchel charm sways in slipstream
    pouchPivot.rotation.x = fb * 0.55 + Math.sin(t * 6.5) * 0.12 * fb;
    pouchPivot.rotation.z = -bankAngle * 0.6;

    // Articulated wing motion
    const flapWave = Math.sin(flapPhase);
    const outerLag = Math.sin(flapPhase - 0.72);
    const fold = 1 - fb;
    const perchBreath = Math.sin(t * 2.2) * 0.025 * fold;

    const perchedInnerZ = 1.48 + perchBreath;
    const perchedOuterZ = 0.72;
    const perchedInnerY = 0.92;
    const perchedOuterY = 0.52;

    const glideSweep = isGliding ? 0.16 : 0;
    const flyInnerZ = -0.06 + flapWave * 0.6 * effFlap + (1 - effFlap) * -0.04;
    const flyOuterZ = -0.03 + outerLag * 0.5 * effFlap;
    const flyInnerY = 0.08 + glideSweep - flapWave * 0.14 * effFlap;

    const innerX = 0.16 * fold + 0.08 * fb;
    const innerZ = perchedInnerZ * fold + flyInnerZ * fb;
    const outerZ = perchedOuterZ * fold + flyOuterZ * fb;
    const innerY = perchedInnerY * fold + flyInnerY * fb;
    const outerY = perchedOuterY * fold + 0.08 * fb;

    leftWing.innerPivot.position.set(
      -0.46 + 0.08 * fold,
      1.14 - 0.06 * fold,
      -0.04 - 0.14 * fold
    );
    rightWing.innerPivot.position.set(
      0.46 - 0.08 * fold,
      1.14 - 0.06 * fold,
      -0.04 - 0.14 * fold
    );

    const innerSpanRetract = 1 - 0.46 * fold;
    const innerDepthRetract = 1 - 0.24 * fold;
    const outerRetract = 1 - 0.48 * fold;
    leftWing.innerPivot.scale.set(innerSpanRetract, 1, innerDepthRetract);
    rightWing.innerPivot.scale.set(innerSpanRetract, 1, innerDepthRetract);
    leftWing.outerPivot.scale.setScalar(outerRetract);
    rightWing.outerPivot.scale.setScalar(outerRetract);

    leftWing.innerPivot.rotation.set(innerX, -innerY, innerZ);
    leftWing.outerPivot.rotation.set(0, -outerY, outerZ);

    rightWing.innerPivot.rotation.set(innerX, innerY, -innerZ);
    rightWing.outerPivot.rotation.set(0, outerY, -outerZ);

    // Tail flares aerodynamically while soaring
    tailGroup.rotation.x = 0.38 * (1 - fb) + (0.14 + pitchAngle * 0.25) * fb;
    tailGroup.scale.x = 1 + fb * (isGliding ? 0.34 : 0.24);

    // Legs tuck smoothly during flight
    legsGroup.rotation.x = -1.15 * fb;
    legsGroup.position.y = 0.18 + fb * 0.08;

    // Ear tufts sweep sleekly in wind
    const windSweep = fb * (isGliding ? 0.3 : 0.18);
    tuftLeft.rotation.x = -0.18 - windSweep;
    tuftRight.rotation.x = -0.18 - windSweep;

    // Energy core pulse intensifies during glide boost
    matCoreGlow.emissiveIntensity =
      (isGliding ? 1.85 : 1.05) + Math.sin(t * 4.5) * 0.2;

    // Natural blinking
    const blinkCycle = t % 4.1;
    const lidScale =
      blinkCycle < 0.15
        ? 0.04 + Math.sin((blinkCycle / 0.15) * Math.PI) * 1.05
        : 0.04;
    for (let i = 0; i < eyelids.length; i++) {
      eyelids[i].scale.y = lidScale;
    }
  };

  const getWingTipWorldPositions: FlyingOwlRig['getWingTipWorldPositions'] = (
    leftOut,
    rightOut
  ) => {
    leftWing.tipAnchor.getWorldPosition(leftOut);
    rightWing.tipAnchor.getWorldPosition(rightOut);
  };

  const setAccentColor: FlyingOwlRig['setAccentColor'] = (
    primaryHex,
    accentHex
  ) => {
    matCoreGlow.color.set(accentHex);
    matCoreGlow.emissive.set(primaryHex);
  };

  const setCustomPalette: FlyingOwlRig['setCustomPalette'] = ({
    body,
    wingtips,
    accent,
    coreGlow,
  }) => {
    const key = `${body}|${wingtips}|${accent}|${coreGlow}`.toLowerCase();
    matCobalt.color.set(body);
    matLid.color.set(body).multiplyScalar(0.88);
    matCyanFeather.color.set(wingtips);
    matCyanFeather.emissive.set(wingtips).multiplyScalar(0.55);
    matGoldFeather.color.set(accent);
    matGoldFeather.emissive.set(accent).multiplyScalar(0.45);
    matCoreGlow.color.set(coreGlow);
    matCoreGlow.emissive.set(coreGlow);
    matFace.emissive.set(body).multiplyScalar(0.45);

    if (key === lastPaletteKey) return;
    lastPaletteKey = key;

    const nextBelly = createAeroOwlChestTexture(body, wingtips, accent);
    const nextWing = createAeroOwlWingTexture(body, wingtips, accent);
    const nextFace = createAeroOwlFaceTexture(body, wingtips, accent);
    nextBelly.anisotropy = Math.min(maxAniso, 4);
    nextWing.anisotropy = Math.min(maxAniso, 4);
    nextFace.anisotropy = Math.min(maxAniso, 4);

    bellyTex.dispose();
    wingTex.dispose();
    faceTex.dispose();
    bellyTex = nextBelly;
    wingTex = nextWing;
    faceTex = nextFace;

    matBelly.map = bellyTex;
    matBelly.needsUpdate = true;
    matWing.map = wingTex;
    matWing.needsUpdate = true;
    matFace.map = faceTex;
    matFace.needsUpdate = true;
  };

  const setThemeLighting: FlyingOwlRig['setThemeLighting'] = (mode) => {
    const isDark = mode !== 'light';
    matIris.emissiveIntensity = isDark ? 0.65 : 0.45;
    matCyanFeather.emissiveIntensity = isDark ? 0.36 : 0.2;
    matGoldFeather.emissiveIntensity = isDark ? 0.36 : 0.22;
  };

  const dispose = () => {
    bellyTex.dispose();
    wingTex.dispose();
    faceTex.dispose();
    texs.forEach((t) => t.dispose());
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return {
    root,
    phaseIndex: clampedPhase,
    animType: 'perched',
    baseRotY: 0,
    bodyGroup,
    headGroup,
    wingLeft: leftWing.innerPivot,
    wingRight: rightWing.innerPivot,
    tuftLeft,
    tuftRight,
    eyelids,
    greetTimer: 0,
    bodyPivot,
    wingLeftOuter: leftWing.outerPivot,
    wingRightOuter: rightWing.outerPivot,
    tailGroup,
    legsGroup,
    updateFlightPose,
    getWingTipWorldPositions,
    setAccentColor,
    setCustomPalette,
    setThemeLighting,
    dispose,
  };
}
