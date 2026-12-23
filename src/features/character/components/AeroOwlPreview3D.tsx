import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ThreeCanvasBase } from '../../../shared/components/three/ThreeCanvasBase';
import {
  attachCosmeticToOwl,
  createFlyingOwlRig,
  type FlyingOwlRig,
} from '../../../shared/components/three/owlCharacterBuilders';
import { getOwlGrowthPhase } from '../../../shared/components/three/owlGrowthPhases';
import { readThemePalette } from '../../../shared/theme/readThemePalette';
import { getColorTheme } from '../../../shared/theme/themes';
import {
  getAeroOwlPaletteKey,
  resolveAeroOwlColors,
} from '../../../shared/game/aeroOwlPalette';
import type {
  AeroOwlAppearance,
  CompanionCosmeticId,
} from '../../../shared/types/ecr';

export type AeroOwlPreviewPose = 'hover' | 'glide' | 'perch';

interface AeroOwlPreview3DProps {
  level: number;
  cosmeticId?: CompanionCosmeticId;
  owlAppearance?: AeroOwlAppearance;
  colorThemeId?: string;
  pose: AeroOwlPreviewPose;
  reducedMotion?: boolean;
  className?: string;
}

const AeroOwl2DFallback: React.FC<{
  colors: ReturnType<typeof resolveAeroOwlColors>;
  cosmeticId: CompanionCosmeticId;
  pose: AeroOwlPreviewPose;
  isDark: boolean;
}> = ({ colors, cosmeticId, pose, isDark }) => {
  const wingSpread = pose === 'perch' ? 0.55 : pose === 'glide' ? 1.15 : 0.96;
  const bodyRotate = pose === 'glide' ? -8 : pose === 'hover' ? -2 : 0;

  return (
    <div
      className={`relative flex h-64 w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--cb-border)] sm:h-72 ${
        isDark
          ? 'bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900'
          : 'bg-gradient-to-b from-sky-200 via-sky-100 to-amber-50'
      }`}
    >
      {/* Slipstream glow trails behind wings */}
      {pose !== 'perch' && (
        <svg
          viewBox="0 0 320 200"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <path
            d="M 40 132 Q 110 112 160 110"
            fill="none"
            stroke={colors.trailPrimary}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 280 132 Q 210 112 160 110"
            fill="none"
            stroke={colors.trailPrimary}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 55 144 Q 118 126 160 122"
            fill="none"
            stroke={colors.trailSecondary}
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 265 144 Q 202 126 160 122"
            fill="none"
            stroke={colors.trailSecondary}
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      )}

      <svg
        viewBox="0 0 260 220"
        className="relative z-10 h-52 w-52 drop-shadow-md transition-transform duration-500 sm:h-60 sm:w-60"
        role="img"
        aria-label="Your customized flying Aero-Owl preview"
        style={{
          transform: `translateY(${pose === 'hover' ? '-4px' : pose === 'glide' ? '-6px' : '4px'}) rotate(${bodyRotate}deg)`,
        }}
      >
        {/* Nebula Aura Cosmetic */}
        {cosmeticId === 'nebula_aura' && (
          <g opacity="0.82">
            <ellipse
              cx="130"
              cy="122"
              rx="88"
              ry="34"
              fill="none"
              stroke="#a855f7"
              strokeWidth="4"
              transform="rotate(-14 130 122)"
            />
            <ellipse
              cx="130"
              cy="122"
              rx="96"
              ry="30"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
              transform="rotate(14 130 122)"
            />
          </g>
        )}

        {/* Wings */}
        {pose === 'perch' ? (
          <g style={{ transition: 'opacity 0.3s ease' }}>
            {/* Left Folded Wing */}
            <path
              d="M 96 106 C 78 112 74 142 84 166 C 92 162 98 148 100 124 Z"
              fill={colors.body}
            />
            <path
              d="M 80 132 C 77 146 79 158 84 166 C 90 158 93 146 92 134 Z"
              fill={colors.wingtips}
            />
            <path
              d="M 81 156 L 84 168 L 90 157 Z"
              fill={colors.accent}
            />

            {/* Right Folded Wing */}
            <path
              d="M 164 106 C 182 112 186 142 176 166 C 168 162 162 148 160 124 Z"
              fill={colors.body}
            />
            <path
              d="M 180 132 C 183 146 181 158 176 166 C 170 158 167 146 168 134 Z"
              fill={colors.wingtips}
            />
            <path
              d="M 179 156 L 176 168 L 170 157 Z"
              fill={colors.accent}
            />
          </g>
        ) : (
          <g
            transform={`translate(130, 120) scale(${wingSpread}, 0.92) translate(-130, -120)`}
            style={{ transition: 'transform 0.4s ease' }}
          >
            {/* Left Wing */}
            <path
              d="M 102 110 C 66 90 32 104 18 134 C 46 138 72 146 102 140 Z"
              fill={colors.body}
            />
            <path
              d="M 48 118 C 36 122 25 129 18 134 C 38 137 56 140 72 138 Z"
              fill={colors.wingtips}
            />
            <path
              d="M 28 128 L 16 135 L 36 137 Z"
              fill={colors.accent}
            />

            {/* Right Wing */}
            <path
              d="M 158 110 C 194 90 228 104 242 134 C 214 138 188 146 158 140 Z"
              fill={colors.body}
            />
            <path
              d="M 212 118 C 224 122 235 129 242 134 C 222 137 204 140 188 138 Z"
              fill={colors.wingtips}
            />
            <path
              d="M 232 128 L 244 135 L 224 137 Z"
              fill={colors.accent}
            />
          </g>
        )}

        {/* Tail Feathers */}
        <polygon points="116,158 130,192 144,158" fill={colors.wingtips} />
        <polygon points="108,156 116,184 126,158" fill={colors.accent} />
        <polygon points="152,156 144,184 134,158" fill={colors.accent} />

        {/* Torso */}
        <ellipse cx="130" cy="128" rx="34" ry="40" fill={colors.body} />
        <ellipse cx="130" cy="134" rx="22" ry="29" fill="#f8fafc" />
        {/* Chest trim */}
        <path
          d="M 110 108 Q 130 120 150 108"
          fill="none"
          stroke={colors.accent}
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Core glow badge */}
        <circle
          cx="130"
          cy="132"
          r="6.5"
          fill={colors.coreGlow}
          stroke="#e2e8f0"
          strokeWidth="2"
        />

        {/* Ear Tufts */}
        <polygon points="108,74 96,50 118,68" fill={colors.body} />
        <polygon points="152,74 164,50 142,68" fill={colors.body} />
        <polygon points="106,70 98,53 114,67" fill={colors.accent} />
        <polygon points="154,70 162,53 146,67" fill={colors.accent} />

        {/* Head */}
        <ellipse cx="130" cy="84" rx="30" ry="25" fill={colors.body} />
        {/* Facial Discs */}
        <circle cx="117" cy="84" r="13.5" fill="#fffdf7" stroke={colors.wingtips} strokeWidth="2.5" />
        <circle cx="143" cy="84" r="13.5" fill="#fffdf7" stroke={colors.wingtips} strokeWidth="2.5" />
        {/* V-brow */}
        <path
          d="M 105 70 L 130 82 L 155 70"
          fill="none"
          stroke={colors.accent}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Eyes */}
        <circle cx="117" cy="84" r="6.2" fill="#f59e0b" />
        <circle cx="143" cy="84" r="6.2" fill="#f59e0b" />
        <circle cx="117" cy="84" r="3.6" fill="#0f172a" />
        <circle cx="143" cy="84" r="3.6" fill="#0f172a" />
        <circle cx="115.2" cy="82.2" r="1.4" fill="#ffffff" />
        <circle cx="141.2" cy="82.2" r="1.4" fill="#ffffff" />

        {/* Beak */}
        <polygon points="124,90 136,90 130,101" fill="#f59e0b" />

        {/* Talons */}
        <path d="M 118 167 L 118 175 M 114 174 L 122 174" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 142 167 L 142 175 M 138 174 L 146 174" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />

        {/* Cosmetics */}
        {cosmeticId === 'scholar_cap' && (
          <g transform="translate(130, 58)">
            <rect x="-14" y="-2" width="28" height="10" rx="3" fill="#1e293b" />
            <polygon points="0,-14 34,-4 0,6 -34,-4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.6" />
            <circle cx="0" cy="-4" r="3" fill="#fbbf24" />
            <line x1="20" y1="0" x2="24" y2="16" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        {cosmeticId === 'cyber_visor' && (
          <rect
            x="101"
            y="77"
            width="58"
            height="14"
            rx="6"
            fill="#22d3ee"
            fillOpacity="0.6"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
        )}
        {cosmeticId === 'golden_halo' && (
          <ellipse
            cx="130"
            cy="44"
            rx="24"
            ry="6.5"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="4"
          />
        )}
      </svg>

      <span className="absolute bottom-2.5 left-3 rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
        2D Preview · {pose === 'hover' ? 'Hovering' : pose === 'glide' ? 'Gliding' : 'Perched'}
      </span>
    </div>
  );
};

export const AeroOwlPreview3D: React.FC<AeroOwlPreview3DProps> = ({
  level,
  cosmeticId = 'default',
  owlAppearance,
  colorThemeId,
  pose,
  reducedMotion = false,
  className = '',
}) => {
  const activeTheme = getColorTheme(colorThemeId);
  const resolvedFallbackColors = useMemo(
    () =>
      resolveAeroOwlColors(owlAppearance, {
        primaryHex: activeTheme.tokens.primary,
        accentHex: activeTheme.tokens.accent,
        isHalloween: activeTheme.id === 'halloween',
      }),
    [owlAppearance, activeTheme]
  );

  const liveRef = useRef({
    level,
    cosmeticId,
    owlAppearance,
    pose,
  });
  liveRef.current = {
    level,
    cosmeticId,
    owlAppearance,
    pose,
  };

  useEffect(() => {
    liveRef.current = { level, cosmeticId, owlAppearance, pose };
  }, [level, cosmeticId, owlAppearance, pose]);

  const handleMount = useCallback(
    ({
      scene,
      camera,
      renderer,
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      container: HTMLElement;
    }) => {
      let palette = readThemePalette();
      const getBg = () =>
        palette.isHalloween
          ? new THREE.Color(0x1f1433)
          : palette.isDark
          ? new THREE.Color(0x0c172b)
          : new THREE.Color(0xdcf0fb).lerp(palette.primaryColor, 0.08);

      scene.background = getBg();
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = palette.isDark ? 1.08 : 1.12;

      const hemiLight = new THREE.HemisphereLight(
        palette.isDark ? 0xa5d8ff : 0xf4fbff,
        palette.isDark ? 0x1e293b : 0x64748b,
        palette.isDark ? 1.15 : 1.45
      );
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(
        palette.isHalloween ? 0xfdba74 : 0xfff8e7,
        palette.isDark ? 1.6 : 1.9
      );
      keyLight.position.set(5, 8, 7);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(
        palette.accentColor.getHex(),
        palette.isDark ? 1.15 : 0.85
      );
      rimLight.position.set(-5, 4, -6);
      scene.add(rimLight);

      // Subtle glowing studio pedestal ring beneath the owl
      const pedGeo = new THREE.RingGeometry(1.15, 1.42, 48);
      const pedMat = new THREE.MeshBasicMaterial({
        color: palette.accentHex,
        transparent: true,
        opacity: palette.isDark ? 0.35 : 0.28,
        side: THREE.DoubleSide,
      });
      const pedRing = new THREE.Mesh(pedGeo, pedMat);
      pedRing.rotation.x = -Math.PI * 0.5;
      pedRing.position.set(0, -0.35, 0);
      scene.add(pedRing);

      // Soft wooden perch bar visible in Perch pose (top touches talons across phases 0..5)
      const perchRadius = 0.11;
      const getPerchY = (phaseIdx: number) => {
        const rigScale = 1.08 + Math.max(0, Math.min(5, phaseIdx)) * 0.045;
        const talonBottomY = 0.05 + 0.204 * rigScale;
        return talonBottomY - perchRadius + 0.02;
      };
      const perchGeo = new THREE.CylinderGeometry(perchRadius, 0.13, 2.2, 16);
      const perchMat = new THREE.MeshStandardMaterial({
        color: 0x6b4f35,
        roughness: 0.85,
      });
      const perchBar = new THREE.Mesh(perchGeo, perchMat);
      perchBar.rotation.z = Math.PI * 0.5;
      perchBar.position.set(
        0,
        getPerchY(getOwlGrowthPhase(liveRef.current.level).num - 1),
        0.08
      );
      perchBar.visible = liveRef.current.pose === 'perch';
      scene.add(perchBar);

      // Wingtip slipstream ribbon preview in 3D space
      const RIBBON_SEGS = 22;
      const makeTrail = (hex: string) => {
        const positions = new Float32Array(RIBBON_SEGS * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.LineBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const line = new THREE.Line(geo, mat);
        line.frustumCulled = false;
        scene.add(line);
        return { geo, mat, positions, line };
      };

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      let currentPhase = getOwlGrowthPhase(liveRef.current.level).num - 1;
      let currentCosmetic = liveRef.current.cosmeticId;

      const owlAnchor = new THREE.Group();
      owlAnchor.position.set(0, 0.15, 0);
      scene.add(owlAnchor);

      let owlRig: FlyingOwlRig = createFlyingOwlRig(maxAniso, currentPhase);
      owlAnchor.add(owlRig.root);
      let disposeCosmetic = attachCosmeticToOwl(owlRig, currentCosmetic);

      const initialColors = resolveAeroOwlColors(
        liveRef.current.owlAppearance,
        palette
      );
      const leftPrimaryTrail = makeTrail(initialColors.trailPrimary);
      const rightPrimaryTrail = makeTrail(initialColors.trailPrimary);
      const leftSecondaryTrail = makeTrail(initialColors.trailSecondary);
      const rightSecondaryTrail = makeTrail(initialColors.trailSecondary);
      let lastPaletteKey = getAeroOwlPaletteKey(initialColors);

      const applyOwlPalette = (force = false) => {
        const resolved = resolveAeroOwlColors(
          liveRef.current.owlAppearance,
          palette
        );
        const nextKey = getAeroOwlPaletteKey(resolved);
        if (!force && nextKey === lastPaletteKey) return;
        lastPaletteKey = nextKey;
        owlRig.setCustomPalette({
          body: resolved.body,
          wingtips: resolved.wingtips,
          accent: resolved.accent,
          coreGlow: resolved.coreGlow,
        });
        leftPrimaryTrail.mat.color.set(resolved.trailPrimary);
        rightPrimaryTrail.mat.color.set(resolved.trailPrimary);
        leftSecondaryTrail.mat.color.set(resolved.trailSecondary);
        rightSecondaryTrail.mat.color.set(resolved.trailSecondary);
      };

      applyOwlPalette(true);
      owlRig.setThemeLighting(
        palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
      );

      // OrbitControls for drag/spin viewing
      camera.fov = 42;
      camera.updateProjectionMatrix();
      camera.position.set(3.2, 2.55, 6.4);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 3.2;
      controls.maxDistance = 9.5;
      controls.target.set(0, 1.15, 0);
      controls.update();

      const applyTheme = () => {
        palette = readThemePalette();
        scene.background = getBg();
        hemiLight.color.setHex(palette.isDark ? 0xa5d8ff : 0xf4fbff);
        hemiLight.groundColor.setHex(palette.isDark ? 0x1e293b : 0x64748b);
        keyLight.color.setHex(palette.isHalloween ? 0xfdba74 : 0xfff8e7);
        rimLight.color.set(palette.accentHex);
        pedMat.color.set(palette.accentHex);
        renderer.toneMappingExposure = palette.isDark ? 1.08 : 1.12;
        owlRig.setThemeLighting(
          palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
        );
        applyOwlPalette(true);
      };

      const observer = new MutationObserver(() => applyTheme());
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      const leftTip = new THREE.Vector3();
      const rightTip = new THREE.Vector3();
      let flightBlend = liveRef.current.pose === 'perch' ? 0 : 1;
      let prevTime = performance.now();
      let t = 0;
      let rafId = 0;

      const updatePreviewTrail = (
        tr: { geo: THREE.BufferGeometry; positions: Float32Array },
        tip: THREE.Vector3,
        isGlide: boolean,
        yDrop: number
      ) => {
        for (let i = 0; i < RIBBON_SEGS; i++) {
          const frac = i / (RIBBON_SEGS - 1);
          const wave = Math.sin(t * 5 - frac * 4.5) * (isGlide ? 0.08 : 0.14) * frac;
          tr.positions[i * 3] = tip.x + Math.sin(frac * 2) * 0.08 * Math.sign(tip.x || 1);
          tr.positions[i * 3 + 1] = tip.y - yDrop * frac + wave;
          tr.positions[i * 3 + 2] = tip.z - frac * (isGlide ? 2.4 : 1.45);
        }
        (tr.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        t += dt;

        // Swap owl rig if level phase changed
        const targetPhase = getOwlGrowthPhase(liveRef.current.level).num - 1;
        if (targetPhase !== currentPhase) {
          currentPhase = targetPhase;
          disposeCosmetic?.();
          owlAnchor.remove(owlRig.root);
          owlRig.dispose();
          owlRig = createFlyingOwlRig(maxAniso, currentPhase);
          owlRig.setThemeLighting(
            palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
          );
          owlAnchor.add(owlRig.root);
          disposeCosmetic = attachCosmeticToOwl(owlRig, currentCosmetic);
          perchBar.position.y = getPerchY(currentPhase);
          applyOwlPalette(true);
        }

        // Swap cosmetic live
        if (liveRef.current.cosmeticId !== currentCosmetic) {
          currentCosmetic = liveRef.current.cosmeticId;
          disposeCosmetic?.();
          disposeCosmetic = attachCosmeticToOwl(owlRig, currentCosmetic);
        }

        // Live color customization update
        applyOwlPalette(false);

        const cosmeticObj = owlAnchor.getObjectByName('cb-owl-cosmetic');
        if (cosmeticObj) {
          if (cosmeticObj.userData.spinRole === 'halo') {
            cosmeticObj.rotation.y += dt * 1.4;
          } else if (cosmeticObj.userData.spinRole === 'aura') {
            cosmeticObj.rotation.y += dt * 0.9;
          }
        }

        // Pose transition
        const activePose = liveRef.current.pose;
        const targetBlend = activePose === 'perch' ? 0 : 1;
        flightBlend += (targetBlend - flightBlend) * Math.min(1, dt * 6);
        perchBar.visible = activePose === 'perch' || flightBlend < 0.25;

        const isGlide = activePose === 'glide';
        const isHover = activePose === 'hover';
        const bobY =
          activePose === 'perch'
            ? 0
            : isHover
            ? Math.sin(t * 2.2) * 0.14 + 0.35
            : Math.sin(t * 1.8) * 0.08 + 0.42;
        owlAnchor.position.y = 0.05 + bobY;

        owlRig.updateFlightPose({
          t,
          flightBlend,
          flapIntensity: isHover ? 0.85 : isGlide ? 0.12 : 0,
          flapPhase: t * (isHover ? 6.2 : 2.2),
          bankAngle: isGlide ? Math.sin(t * 1.1) * 0.12 : 0,
          pitchAngle: isGlide ? 0.1 : 0,
          isGliding: isGlide,
          isHovering: isHover,
        });

        owlAnchor.updateMatrixWorld(true);
        owlRig.getWingTipWorldPositions(leftTip, rightTip);

        const showTrail = flightBlend > 0.2;
        const alpha = showTrail ? (isGlide ? 0.9 : 0.56) * flightBlend : 0;
        leftPrimaryTrail.mat.opacity = alpha;
        rightPrimaryTrail.mat.opacity = alpha;
        leftSecondaryTrail.mat.opacity = alpha * 0.82;
        rightSecondaryTrail.mat.opacity = alpha * 0.82;
        if (showTrail) {
          updatePreviewTrail(leftPrimaryTrail, leftTip, isGlide, 0.1);
          updatePreviewTrail(rightPrimaryTrail, rightTip, isGlide, 0.1);
          updatePreviewTrail(leftSecondaryTrail, leftTip, isGlide, 0.28);
          updatePreviewTrail(rightSecondaryTrail, rightTip, isGlide, 0.28);
        }

        pedRing.rotation.z += dt * 0.25;
        controls.update();
        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        controls.dispose();
        disposeCosmetic?.();
        owlRig.dispose();
        pedGeo.dispose();
        pedMat.dispose();
        perchGeo.dispose();
        perchMat.dispose();
        [leftPrimaryTrail, rightPrimaryTrail, leftSecondaryTrail, rightSecondaryTrail].forEach(
          (tr) => {
            tr.geo.dispose();
            tr.mat.dispose();
          }
        );
      };
    },
    []
  );

  if (reducedMotion) {
    return (
      <AeroOwl2DFallback
        colors={resolvedFallbackColors}
        cosmeticId={cosmeticId}
        pose={pose}
        isDark={activeTheme.isDark}
      />
    );
  }

  return (
    <div
      className={`relative h-64 w-full overflow-hidden rounded-2xl border border-[var(--cb-border)] sm:h-72 ${className}`}
    >
      <ThreeCanvasBase
        onMountScene={handleMount}
        reducedMotion={reducedMotion}
        className="h-full w-full"
        fallback={
          <AeroOwl2DFallback
            colors={resolvedFallbackColors}
            cosmeticId={cosmeticId}
            pose={pose}
            isDark={activeTheme.isDark}
          />
        }
      />
      <span className="pointer-events-none absolute bottom-2.5 left-3 rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
        Drag to spin · {pose === 'hover' ? 'Hovering' : pose === 'glide' ? 'Gliding' : 'Perched'}
      </span>
    </div>
  );
};
