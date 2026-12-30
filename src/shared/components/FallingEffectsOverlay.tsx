import React, { useEffect, useRef, useState } from 'react';
import { useMockStore } from '../store/mockStore';
import { FallingEffectId } from '../theme/effects';
import { getColorTheme } from '../theme/themes';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  phase: number;
  alpha: number;
  symbol?: string;
  color: string;
  /** Used by Halloween spiders for web anchor & bobbing */
  webAnchorX?: number;
  maxDrop?: number;
  retracting?: boolean;
}

const DEV_SYMBOLS = ['{ }', '</>', '=>', '01', 'fn()', '#'];

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

function createParticle(
  effect: FallingEffectId,
  width: number,
  height: number,
  themePrimary: string,
  themeAccent: string,
  isDark: boolean,
  spawnAtTop = false
): Particle {
  const x = Math.random() * width;
  const y = spawnAtTop ? -24 - Math.random() * 60 : Math.random() * height;

  switch (effect) {
    case 'snow':
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 14,
        vy: 24 + Math.random() * 34,
        size: 3 + Math.random() * 4.5,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.4,
        color: isDark ? '#E2E8F0' : '#94A3B8',
      };

    case 'flowers': {
      const flowerColors = ['#F472B6', '#FB7185', '#FBBF24', '#C084FC', themeAccent];
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 20,
        vy: 28 + Math.random() * 30,
        size: 5 + Math.random() * 5,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.55 + Math.random() * 0.35,
        color: flowerColors[Math.floor(Math.random() * flowerColors.length)],
      };
    }

    case 'dev-icons': {
      const devColors = [themePrimary, themeAccent, isDark ? '#94A3B8' : '#64748B'];
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 10,
        vy: 26 + Math.random() * 28,
        size: 11 + Math.random() * 5,
        rotation: (Math.random() - 0.5) * 0.35,
        rotationSpeed: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.35,
        symbol: DEV_SYMBOLS[Math.floor(Math.random() * DEV_SYMBOLS.length)],
        color: devColors[Math.floor(Math.random() * devColors.length)],
      };
    }

    case 'halloween': {
      const anchorX = 24 + Math.random() * Math.max(width - 48, 40);
      return {
        x: anchorX,
        y: spawnAtTop ? -16 - Math.random() * 80 : Math.random() * (height * 0.75),
        vx: 0,
        vy: 24 + Math.random() * 34,
        size: 7 + Math.random() * 4.5,
        rotation: 0,
        rotationSpeed: 0,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.78 + Math.random() * 0.2,
        color: isDark ? '#1F1633' : '#2D1E3E',
        webAnchorX: anchorX,
        maxDrop: height * (0.35 + Math.random() * 0.58),
        retracting: false,
      };
    }

    case 'starlight':
    default: {
      const starColors = ['#F59E0B', '#FBBF24', themeAccent, themePrimary];
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 12,
        vy: 18 + Math.random() * 24,
        size: 4 + Math.random() * 5,
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 1.1,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
        color: starColors[Math.floor(Math.random() * starColors.length)],
      };
    }
  }
}

function drawCornerCobweb(
  ctx: CanvasRenderingContext2D,
  cornerX: number,
  cornerY: number,
  radius: number,
  flipX: boolean,
  isDark: boolean
) {
  ctx.save();
  ctx.translate(cornerX, cornerY);
  if (flipX) ctx.scale(-1, 1);

  ctx.strokeStyle = isDark
    ? 'rgba(216, 180, 254, 0.16)'
    : 'rgba(100, 116, 139, 0.16)';
  ctx.lineWidth = 1;

  const spokes = 6;
  for (let i = 0; i <= spokes; i++) {
    const angle = (i / spokes) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    ctx.stroke();
  }

  const rings = 4;
  for (let r = 1; r <= rings; r++) {
    const ringRadius = (r / rings) * radius;
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const angle = (i / spokes) * (Math.PI / 2);
      const px = Math.cos(angle) * ringRadius;
      const py = Math.sin(angle) * ringRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpider(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  timeSec: number,
  isDark: boolean
) {
  const swayX = (p.webAnchorX ?? p.x) + Math.sin(timeSec * 1.6 + p.phase) * 10;
  const spiderY = p.y;

  // Silk web thread from top of screen down to spider
  ctx.save();
  ctx.strokeStyle = isDark
    ? 'rgba(226, 232, 240, 0.25)'
    : 'rgba(71, 85, 105, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p.webAnchorX ?? swayX, 0);
  ctx.lineTo(swayX, Math.max(0, spiderY - p.size * 0.4));
  ctx.stroke();

  ctx.translate(swayX, spiderY);
  ctx.globalAlpha = p.alpha;

  const r = p.size * 0.55;
  const legColor = isDark ? '#A78BFA' : '#334155';
  const bodyColor = isDark ? '#2E1E4A' : '#1E293B';

  // 8 animated crawling legs (4 per side)
  ctx.strokeStyle = legColor;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const baseAngle = (-0.55 + i * 0.38) * side;
      const wiggle = Math.sin(timeSec * 8 + p.phase + i * 1.4 + side) * 0.16;
      const kneeX = side * r * (1.25 + (i === 1 || i === 2 ? 0.25 : 0));
      const kneeY = (-0.75 + i * 0.52) * r + wiggle * r * 1.4;
      const footX = side * r * (1.85 + (i === 1 || i === 2 ? 0.2 : 0));
      const footY = kneeY + r * 0.55 + Math.cos(baseAngle) * 1.5;

      ctx.beginPath();
      ctx.moveTo(side * r * 0.4, (i - 1.5) * r * 0.22);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
    }
  }

  // Abdomen
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.35, r * 0.72, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head / cephalothorax
  ctx.beginPath();
  ctx.arc(0, r * 0.48, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Cute glowing eyes
  ctx.fillStyle = '#FB923C';
  ctx.beginPath();
  ctx.arc(-r * 0.18, r * 0.62, Math.max(1.2, r * 0.13), 0, Math.PI * 2);
  ctx.arc(r * 0.18, r * 0.62, Math.max(1.2, r * 0.13), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.alpha;
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';

  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-p.size, 0);
    ctx.lineTo(p.size, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlower(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;

  const petalRadius = p.size * 0.48;
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(angle) * petalRadius,
      Math.sin(angle) * petalRadius,
      petalRadius * 0.72,
      petalRadius * 0.45,
      angle,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, 0, p.size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStarlight(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  timeSec: number
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 3.2 + p.phase);
  ctx.globalAlpha = p.alpha * twinkle;
  ctx.fillStyle = p.color;

  const s = p.size;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(0, 0, s, 0);
  ctx.quadraticCurveTo(0, 0, 0, s);
  ctx.quadraticCurveTo(0, 0, -s, 0);
  ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.fill();
  ctx.restore();
}

function drawDevIcon(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.font = `700 ${Math.round(p.size)}px "Chakra Petch", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(p.symbol ?? '{ }', 0, 0);
  ctx.restore();
}

export const FallingEffectsOverlay: React.FC = () => {
  const role = useMockStore((s) => s.role);
  const fallingEffect = useMockStore(
    (s) => s.appearance?.fallingEffect ?? 'none'
  );
  const effectIntensity = useMockStore(
    (s) => s.appearance?.effectIntensity ?? 'gentle'
  );
  const colorThemeId = useMockStore((s) => s.appearance?.colorTheme ?? 'ocean');
  const reducedMotion3D = useMockStore(
    (s) => s.rewards?.reducedMotion3D ?? false
  );
  const osReducedMotion = usePrefersReducedMotion();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDisabled =
    role === 'doctor' || fallingEffect === 'none' || reducedMotion3D || osReducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isDisabled) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = getColorTheme(colorThemeId);
    const isMobile =
      window.innerWidth < 1024 ||
      window.matchMedia('(pointer: coarse)').matches;
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const baseCount =
      fallingEffect === 'halloween'
        ? 11
        : fallingEffect === 'dev-icons'
        ? 22
        : 28;
    const mobileScale = isMobile ? 0.55 : 1;
    const count = Math.max(
      6,
      Math.round(
        (effectIntensity === 'lively' ? baseCount * 1.55 : baseCount) *
          mobileScale
      )
    );

    const particles: Particle[] = Array.from({ length: count }, () =>
      createParticle(
        fallingEffect,
        width,
        height,
        theme.tokens.primary,
        theme.tokens.accent,
        theme.isDark,
        false
      )
    );

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      ctx.clearRect(0, 0, width, height);

      if (fallingEffect === 'halloween') {
        drawCornerCobweb(ctx, 0, 0, 120, false, theme.isDark);
        drawCornerCobweb(ctx, width, 0, 120, true, theme.isDark);
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (fallingEffect === 'halloween') {
          const speedMult = effectIntensity === 'lively' ? 1.25 : 1;
          if (p.retracting) {
            p.y -= p.vy * 1.35 * speedMult * dt;
            if (p.y <= -24) {
              particles[i] = createParticle(
                fallingEffect,
                width,
                height,
                theme.tokens.primary,
                theme.tokens.accent,
                theme.isDark,
                true
              );
            }
          } else {
            p.y += p.vy * speedMult * dt;
            if (p.y >= (p.maxDrop ?? height * 0.75)) {
              p.retracting = true;
            }
          }
          drawSpider(ctx, p, timeSec, theme.isDark);
        } else {
          const speedMult = effectIntensity === 'lively' ? 1.25 : 1;
          p.x += (p.vx + Math.sin(timeSec * 1.2 + p.phase) * 10) * dt;
          p.y += p.vy * speedMult * dt;
          p.rotation += p.rotationSpeed * dt;

          if (p.y > height + 28 || p.x < -40 || p.x > width + 40) {
            particles[i] = createParticle(
              fallingEffect,
              width,
              height,
              theme.tokens.primary,
              theme.tokens.accent,
              theme.isDark,
              true
            );
          }

          if (fallingEffect === 'snow') drawSnowflake(ctx, p);
          else if (fallingEffect === 'flowers') drawFlower(ctx, p);
          else if (fallingEffect === 'dev-icons') drawDevIcon(ctx, p);
          else if (fallingEffect === 'starlight')
            drawStarlight(ctx, p, timeSec);
        }
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [fallingEffect, effectIntensity, colorThemeId, isDisabled]);

  if (isDisabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-40"
    />
  );
};
