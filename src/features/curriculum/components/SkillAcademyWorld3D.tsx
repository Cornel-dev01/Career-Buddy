import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { QuarterId } from '../../../shared/game/progressionEngine';
import type {
  AeroOwlAppearance,
  CompanionCosmeticId,
  LearningModule,
} from '../../../shared/types/ecr';
import {
  OWL_SPECIES_PROFILES,
  getAeroOwlPaletteKey,
  resolveAeroOwlColors,
} from '../../../shared/game/aeroOwlPalette';
import { ThreeCanvasBase } from '../../../shared/components/three/ThreeCanvasBase';
import { readThemePalette } from '../../../shared/theme/readThemePalette';
import { soundEngine } from '../../../shared/utils/soundEngine';
import { createOwlBySpecies } from '../../character/three/characterHubOwl';
import { buildAeroChampArchipelago } from '../three/aeroChampIslands';
import {
  SKY_BRIDGES,
  SKY_ISLANDS,
  SKY_ISLAND_MAP,
  SKY_WORLD_BOUNDS,
  type SkyIslandNode,
} from '../data/skyAcademyMap';

export interface VirtualFlightInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  glide: boolean;
}

export interface SkillAcademyFlightController {
  flyToModule: (moduleId: string, openOnArrival?: boolean) => void;
  snapToModule: (moduleId: string) => void;
  setVirtualInput: (input: Partial<VirtualFlightInput>) => void;
  focusCameraOnOwl: () => void;
}

export interface SkillAcademyWorld3DProps {
  modules: LearningModule[];
  activeModuleId: string;
  quarterUnlocks: Record<QuarterId, { unlocked: boolean; reason: string }>;
  equippedCosmetic: CompanionCosmeticId;
  owlAppearance?: AeroOwlAppearance;
  level: number;
  soundEnabled: boolean;
  isQuestDrawerOpen: boolean;
  controllerRef: React.MutableRefObject<SkillAcademyFlightController | null>;
  onOwlPositionFrame: (
    x: number,
    z: number,
    headingRad: number,
    isFlying: boolean
  ) => void;
  onArriveAtIsland: (moduleId: string, openQuest: boolean) => void;
  onSelectLockedIsland: (moduleId: string, reason: string) => void;
  onProximityChange: (moduleId: string | null) => void;
  fallback?: React.ReactNode;
}

const OWL_SCALE = 1.55;
/** Distance from Character Hub owl origin to curved golden talon base */
const OWL_PERCH_LIFT_Y = 0.86 * OWL_SCALE;

function isEditableElementActive(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return false;
}

function createSkyBackdropTexture(
  primaryHex: string,
  accentHex: string,
  isDark: boolean,
  isHalloween: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isHalloween) {
    grad.addColorStop(0, '#0f0720');
    grad.addColorStop(0.55, '#2b1648');
    grad.addColorStop(1, '#4c1d45');
  } else if (isDark) {
    grad.addColorStop(0, '#071326');
    grad.addColorStop(0.58, '#0f2b4a');
    grad.addColorStop(1, '#164e63');
  } else {
    grad.addColorStop(0, '#72bce8');
    grad.addColorStop(0.54, '#b8e0f6');
    grad.addColorStop(1, '#e6f4fb');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft horizon glow tinted to active theme
  const rad = ctx.createRadialGradient(256, 360, 18, 256, 360, 260);
  rad.addColorStop(0, isDark ? `${accentHex}2a` : 'rgba(255,250,235,0.42)');
  rad.addColorStop(1, `${primaryHex}00`);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createQuestMedallionTexture(
  monthNum: number,
  islandName: string,
  state: 'completed' | 'active' | 'ready' | 'locked',
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const primaryCol =
    state === 'completed'
      ? '#10b981'
      : state === 'active'
      ? '#f59e0b'
      : state === 'locked'
      ? '#64748b'
      : accentHex;

  const badgeBg =
    state === 'completed'
      ? 'rgba(6, 78, 59, 0.92)'
      : state === 'active'
      ? 'rgba(120, 53, 15, 0.94)'
      : state === 'locked'
      ? 'rgba(30, 41, 59, 0.86)'
      : 'rgba(12, 42, 68, 0.92)';

  const subText =
    state === 'completed'
      ? 'QUEST COMPLETE'
      : state === 'active'
      ? `ACTIVE QUEST · M${monthNum}`
      : state === 'locked'
      ? `LOCKED · M${monthNum}`
      : `QUEST · M${monthNum}`;

  const cx = 140;
  const cy = 24;
  ctx.save();
  ctx.shadowColor = primaryCol;
  ctx.shadowBlur = 14;
  ctx.fillStyle = primaryCol;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    state === 'completed'
      ? '✓'
      : state === 'active'
      ? '★'
      : state === 'locked'
      ? '🔒'
      : '!',
    cx,
    cy + 1
  );

  const px = 14;
  const py = 46;
  const pw = 252;
  const ph = 46;
  const r = 13;

  ctx.beginPath();
  ctx.moveTo(px + r, py);
  ctx.lineTo(px + pw - r, py);
  ctx.quadraticCurveTo(px + pw, py, px + pw, py + r);
  ctx.lineTo(px + pw, py + ph - r);
  ctx.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
  ctx.lineTo(px + r, py + ph);
  ctx.quadraticCurveTo(px, py + ph, px, py + ph - r);
  ctx.lineTo(px, py + r);
  ctx.quadraticCurveTo(px, py, px + r, py);
  ctx.closePath();

  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.lineWidth = state === 'active' ? 2.6 : 1.8;
  ctx.strokeStyle = primaryCol;
  ctx.stroke();

  ctx.fillStyle =
    state === 'completed'
      ? '#6ee7b7'
      : state === 'active'
      ? '#fde68a'
      : state === 'locked'
      ? '#cbd5e1'
      : '#7dd3fc';
  ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(subText, 140, 61);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(islandName.toUpperCase(), 140, 79);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface IslandVisualHandles {
  moduleId: string;
  quarter: QuarterId;
  padRingMat: THREE.MeshBasicMaterial;
  padInnerRing: THREE.Mesh;
  padOuterRing: THREE.Mesh;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  cloudVeilGroup: THREE.Group;
  labelMat: THREE.SpriteMaterial;
  lastStateKey: string;
}

interface RouteVisualHandle {
  fromModuleId: string;
  toQuarter: QuarterId;
  mat: THREE.MeshBasicMaterial;
  curve: THREE.CatmullRomCurve3;
  moteMesh: THREE.Mesh;
  motePhase: number;
}

export const SkillAcademyWorld3D: React.FC<SkillAcademyWorld3DProps> = ({
  modules,
  activeModuleId,
  quarterUnlocks,
  equippedCosmetic,
  owlAppearance,
  level,
  soundEnabled,
  isQuestDrawerOpen,
  controllerRef,
  onOwlPositionFrame,
  onArriveAtIsland,
  onSelectLockedIsland,
  onProximityChange,
  fallback,
}) => {
  const liveRef = useRef({
    modules,
    activeModuleId,
    quarterUnlocks,
    equippedCosmetic,
    owlAppearance,
    level,
    soundEnabled,
    isQuestDrawerOpen,
    onOwlPositionFrame,
    onArriveAtIsland,
    onSelectLockedIsland,
    onProximityChange,
  });

  liveRef.current = {
    modules,
    activeModuleId,
    quarterUnlocks,
    equippedCosmetic,
    owlAppearance,
    level,
    soundEnabled,
    isQuestDrawerOpen,
    onOwlPositionFrame,
    onArriveAtIsland,
    onSelectLockedIsland,
    onProximityChange,
  };

  useEffect(() => {
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef]);

  const handleMountScene = useCallback(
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
      const disposableGeos: THREE.BufferGeometry[] = [];
      const disposableMats: THREE.Material[] = [];

      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        disposableGeos.push(g);
        return g;
      };
      const trackMat = <T extends THREE.Material>(m: T): T => {
        disposableMats.push(m);
        return m;
      };

      camera.fov = 44;
      camera.near = 1.2;
      camera.far = 620;
      camera.updateProjectionMatrix();

      let palette = readThemePalette();
      let skyTex = createSkyBackdropTexture(
        palette.primaryHex,
        palette.accentHex,
        palette.isDark,
        palette.isHalloween
      );
      scene.background = skyTex;
      scene.fog = new THREE.FogExp2(
        palette.isHalloween
          ? 0x1e1036
          : palette.isDark
          ? 0x0b1d36
          : 0xbcd9ec,
        palette.isDark ? 0.004 : 0.0028
      );

      // Balanced Coastal Lighting (soft matte sun = zero ocean glare)
      const hemiLight = new THREE.HemisphereLight(
        palette.isDark ? 0x8cc8ff : 0xe8f6ff,
        palette.isDark ? 0x142642 : 0x54708a,
        palette.isDark ? 1.05 : 1.28
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        palette.isHalloween ? 0xffb36b : palette.isDark ? 0xa5d8ff : 0xfff1d6,
        palette.isDark ? 1.25 : 1.38
      );
      sunLight.position.set(-60, 120, -40);
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(
        palette.accentHex,
        palette.isDark ? 0.95 : 0.52
      );
      rimLight.position.set(84, 52, 72);
      scene.add(rimLight);

      // ==================== AERO CHAMP COASTAL CITY ARCHIPELAGO ====================
      const archipelago = buildAeroChampArchipelago(scene, palette);

      // ==================== INTERACTIVE QUEST PADS, BEAMS, LABELS & LOCK VEILS ====================
      const ringGeo = trackGeo(new THREE.RingGeometry(0.84, 1.0, 40));
      const beamGeo = trackGeo(new THREE.CylinderGeometry(1.15, 2.35, 10.6, 20, 1, true));
      const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10));
      const moteGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8));
      const veilCloudMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: palette.isHalloween ? 0x6b4b8a : palette.isDark ? 0x334e70 : 0xffffff,
          roughness: 1,
          transparent: true,
          opacity: palette.isDark ? 0.65 : 0.88,
        })
      );

      const islandHandles: IslandVisualHandles[] = [];
      const interactiveMeshes: THREE.Object3D[] = [];

      SKY_ISLANDS.forEach((node: SkyIslandNode) => {
        const group = new THREE.Group();
        group.position.set(node.position[0], 0, node.position[2]);
        scene.add(group);

        const deckY = node.position[1];
        const r = node.islandRadius;
        const padX = node.perchOffset[0];
        const padZ = node.perchOffset[2];

        const padRingMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.88,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          })
        );
        const padInnerRing = new THREE.Mesh(ringGeo, padRingMat);
        padInnerRing.rotation.x = -Math.PI * 0.5;
        padInnerRing.scale.setScalar(2.35);
        padInnerRing.position.set(padX, deckY + 0.25, padZ);
        group.add(padInnerRing);

        const padOuterRing = new THREE.Mesh(ringGeo, padRingMat);
        padOuterRing.rotation.x = -Math.PI * 0.5;
        padOuterRing.scale.setScalar(3.3);
        padOuterRing.position.set(padX, deckY + 0.23, padZ);
        group.add(padOuterRing);

        const beamMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        beamMesh.position.set(padX, deckY + 5.5, padZ);
        group.add(beamMesh);

        // Soft cloud veil for locked quarters
        const cloudVeilGroup = new THREE.Group();
        cloudVeilGroup.position.set(0, deckY + 4.4, 0);
        for (let c = 0; c < 6; c++) {
          const ang = (c / 6) * Math.PI * 2;
          const puff = new THREE.Mesh(sphereGeo, veilCloudMat);
          puff.scale.set(3.2, 1.5, 2.7);
          puff.position.set(
            Math.cos(ang) * (r * 0.54),
            (c % 2) * 0.85,
            Math.sin(ang) * (r * 0.54)
          );
          cloudVeilGroup.add(puff);
        }
        group.add(cloudVeilGroup);

        // Clickable floating quest medallion banner
        const initialLabelTex = createQuestMedallionTexture(
          node.monthNumber,
          node.islandName,
          'ready',
          palette.primaryHex
        );
        const labelMat = new THREE.SpriteMaterial({
          map: initialLabelTex,
          transparent: true,
          depthTest: false,
        });
        const labelSprite = new THREE.Sprite(labelMat);
        labelSprite.position.set(0, deckY + 13.4, 0);
        labelSprite.scale.set(9.8, 3.5, 1);
        labelSprite.userData = { moduleId: node.moduleId };
        group.add(labelSprite);
        interactiveMeshes.push(labelSprite);

        // Generous raycast hitbox covering the whole island
        const hitMesh = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 5.2, 16)),
          trackMat(new THREE.MeshBasicMaterial({ visible: false }))
        );
        hitMesh.position.y = deckY + 2.0;
        hitMesh.userData = { moduleId: node.moduleId };
        group.add(hitMesh);
        interactiveMeshes.push(hitMesh);

        islandHandles.push({
          moduleId: node.moduleId,
          quarter: node.quarter,
          padRingMat,
          padInnerRing,
          padOuterRing,
          beamMesh,
          beamMat,
          cloudVeilGroup,
          labelMat,
          lastStateKey: '',
        });
      });

      // ==================== LUMINOUS GOLDEN FLIGHT-PATH ARCS ====================
      const routeHandles: RouteVisualHandle[] = [];
      SKY_BRIDGES.forEach((br, idx) => {
        const from = SKY_ISLAND_MAP[br.fromModuleId];
        const to = SKY_ISLAND_MAP[br.toModuleId];
        if (!from || !to) return;

        const a = new THREE.Vector3(
          from.position[0] + from.perchOffset[0],
          from.position[1] + 2.6,
          from.position[2] + from.perchOffset[2]
        );
        const b = new THREE.Vector3(
          to.position[0] + to.perchOffset[0],
          to.position[1] + 2.6,
          to.position[2] + to.perchOffset[2]
        );
        const mid = a.clone().lerp(b, 0.5);
        mid.y += 8.2;
        const curve = new THREE.CatmullRomCurve3([a, mid, b]);
        const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 24, 0.14, 6, false));
        const mat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xffdd70,
            transparent: true,
            opacity: 0.44,
          })
        );
        const arc = new THREE.Mesh(tubeGeo, mat);
        scene.add(arc);

        const moteMesh = new THREE.Mesh(moteGeo, mat);
        scene.add(moteMesh);
        routeHandles.push({
          fromModuleId: br.fromModuleId,
          toQuarter: to.quarter,
          mat,
          curve,
          moteMesh,
          motePhase: (idx * 0.21) % 1,
        });
      });

      // ==================== CHARACTER HUB OWL (GREAT HORNED OR BARN OWL, 1:1 CUSTOMIZED!) ====================
      const owlAnchor = new THREE.Group();
      scene.add(owlAnchor);

      let currentSpecies = liveRef.current.owlAppearance?.species ?? 'great_horned';
      let owl = createOwlBySpecies(currentSpecies);
      owl.object.scale.setScalar(OWL_SCALE);
      owlAnchor.add(owl.object);

      // Animated Barn Owl Sonar Pulse Ring on the ocean/sky beneath the owl!
      const sonarRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const sonarRing = new THREE.Mesh(ringGeo, sonarRingMat);
      sonarRing.rotation.x = -Math.PI * 0.5;
      scene.add(sonarRing);

      let currentCosmetic = liveRef.current.equippedCosmetic;
      let currentNatural = Boolean(liveRef.current.owlAppearance?.naturalMode);
      owl.setCosmetic(currentCosmetic);
      owl.setNatural(currentNatural);
      owl.setModuleStyle?.(liveRef.current.owlAppearance?.moduleStyle ?? 'standard');
      owl.setWingPattern?.(
        liveRef.current.owlAppearance?.wingPattern ??
          (currentSpecies === 'barn_owl' ? 'minimal' : 'barred')
      );
      owl.setThemeLighting(
        palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
      );

      // Dual Luminous Wingtip Slipstream Ribbons
      const RIBBON_SEGS = 28;
      const createSlipstreamLine = (hex: string | number) => {
        const positions = new Float32Array(RIBBON_SEGS * 3);
        const geo = trackGeo(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = trackMat(
          new THREE.LineBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const line = new THREE.Line(geo, mat);
        line.frustumCulled = false;
        scene.add(line);
        return { line, geo, mat, positions };
      };

      const initialOwlColors = resolveAeroOwlColors(
        liveRef.current.owlAppearance,
        palette
      );
      const leftPrimaryTrail = createSlipstreamLine(
        currentNatural ? '#f5d08a' : initialOwlColors.trailPrimary
      );
      const rightPrimaryTrail = createSlipstreamLine(
        currentNatural ? '#f5d08a' : initialOwlColors.trailPrimary
      );
      const leftSecondaryTrail = createSlipstreamLine(
        currentNatural ? '#e6b87c' : initialOwlColors.trailSecondary
      );
      const rightSecondaryTrail = createSlipstreamLine(
        currentNatural ? '#e6b87c' : initialOwlColors.trailSecondary
      );
      let lastOwlPaletteKey = getAeroOwlPaletteKey(
        initialOwlColors,
        currentNatural,
        liveRef.current.owlAppearance
      );

      const applyOwlAppearanceToRig = (force = false) => {
        const app = liveRef.current.owlAppearance;
        const wantNatural = Boolean(app?.naturalMode);
        const resolved = resolveAeroOwlColors(app, palette);
        const nextKey = getAeroOwlPaletteKey(resolved, wantNatural, app);
        if (!force && nextKey === lastOwlPaletteKey) return;
        lastOwlPaletteKey = nextKey;

        owl.setModuleStyle?.(app?.moduleStyle ?? 'standard');
        owl.setWingPattern?.(
          app?.wingPattern ?? (currentSpecies === 'barn_owl' ? 'minimal' : 'barred')
        );
        if (wantNatural !== currentNatural || force) {
          currentNatural = wantNatural;
          owl.setNatural(currentNatural);
        }
        if (!currentNatural) {
          owl.setCustomPalette({
            body: resolved.body,
            wingtips: resolved.wingtips,
            accent: resolved.accent,
            coreGlow: resolved.coreGlow,
          });
        }
        leftPrimaryTrail.mat.color.set(
          currentNatural ? '#f5d08a' : resolved.trailPrimary
        );
        rightPrimaryTrail.mat.color.set(
          currentNatural ? '#f5d08a' : resolved.trailPrimary
        );
        leftSecondaryTrail.mat.color.set(
          currentNatural ? '#e6b87c' : resolved.trailSecondary
        );
        rightSecondaryTrail.mat.color.set(
          currentNatural ? '#e6b87c' : resolved.trailSecondary
        );
      };
      applyOwlAppearanceToRig(true);

      const resetSlipstreamTrails = (pos: THREE.Vector3) => {
        [leftPrimaryTrail, rightPrimaryTrail, leftSecondaryTrail, rightSecondaryTrail].forEach(
          (tr) => {
            for (let i = 0; i < RIBBON_SEGS; i++) {
              tr.positions[i * 3] = pos.x;
              tr.positions[i * 3 + 1] = pos.y;
              tr.positions[i * 3 + 2] = pos.z;
            }
            (tr.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          }
        );
      };

      const getPerchWorldPos = (node: SkyIslandNode) =>
        new THREE.Vector3(
          node.position[0] + node.perchOffset[0],
          node.position[1] + 0.22 + OWL_PERCH_LIFT_Y,
          node.position[2] + node.perchOffset[2]
        );

      const startNode =
        SKY_ISLAND_MAP[liveRef.current.activeModuleId] ?? SKY_ISLANDS[0];
      const owlPos = getPerchWorldPos(startNode);
      let owlHeading = Math.atan2(-startNode.position[0], -startNode.position[2]);
      owlAnchor.position.copy(owlPos);
      owlAnchor.rotation.y = owlHeading;
      owl.snapPerch(true);
      resetSlipstreamTrails(owlPos);

      // Cinematic Over-the-Shoulder Coastal Camera
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 12;
      controls.maxDistance = 148;
      controls.maxPolarAngle = Math.PI * 0.455;
      controls.minPolarAngle = 0.22;

      const placeCameraBehindOwl = () => {
        const backX = -Math.sin(owlHeading);
        const backZ = -Math.cos(owlHeading);
        camera.position.set(
          owlPos.x + backX * 28,
          owlPos.y + 17,
          owlPos.z + backZ * 28
        );
        controls.target.set(owlPos.x, owlPos.y + 1.2, owlPos.z);
        controls.update();
      };
      placeCameraBehindOwl();

      // ==================== FLIGHT STATE & INPUT ====================
      interface AutopilotState {
        curve: THREE.CatmullRomCurve3;
        duration: number;
        elapsed: number;
        targetModuleId: string;
        openOnArrival: boolean;
      }
      let autopilot: AutopilotState | null = null;
      let bankAngle = 0;
      let pitchAngle = 0;
      let freeFlightSpeed = 0;
      let lastNearestUnlockedId: string | null = startNode.moduleId;
      let lastLockedNoticeTime = 0;

      const pressedKeys = new Set<string>();
      const virtualInput: VirtualFlightInput = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        glide: false,
      };

      const startAutopilotFlight = (moduleId: string, openOnArrival = true) => {
        const target = SKY_ISLAND_MAP[moduleId];
        if (!target) return;
        const gate = liveRef.current.quarterUnlocks[target.quarter];
        if (gate && !gate.unlocked) {
          soundEngine.gentleHint(liveRef.current.soundEnabled);
          liveRef.current.onSelectLockedIsland(moduleId, gate.reason);
          return;
        }

        const dest = getPerchWorldPos(target);
        const dist = owlPos.distanceTo(dest);

        if (dist < 2.2) {
          owlPos.copy(dest);
          autopilot = null;
          liveRef.current.onArriveAtIsland(moduleId, openOnArrival);
          return;
        }

        const liftY = Math.max(owlPos.y, dest.y) + Math.min(20, 7.5 + dist * 0.16);
        const mid1 = owlPos.clone().lerp(dest, 0.32);
        mid1.y = liftY;
        const mid2 = owlPos.clone().lerp(dest, 0.72);
        mid2.y = liftY * 0.94;

        autopilot = {
          curve: new THREE.CatmullRomCurve3([owlPos.clone(), mid1, mid2, dest]),
          duration: Math.max(1.05, Math.min(2.75, 0.75 + dist / 30)),
          elapsed: 0,
          targetModuleId: moduleId,
          openOnArrival,
        };
        soundEngine.wingFlap(liveRef.current.soundEnabled);
      };

      controllerRef.current = {
        flyToModule: startAutopilotFlight,
        snapToModule: (moduleId: string) => {
          const target = SKY_ISLAND_MAP[moduleId];
          if (!target) return;
          autopilot = null;
          freeFlightSpeed = 0;
          owlPos.copy(getPerchWorldPos(target));
          owlHeading = Math.atan2(-target.position[0], -target.position[2]);
          owlAnchor.position.copy(owlPos);
          owlAnchor.rotation.y = owlHeading;
          owl.snapPerch(true);
          resetSlipstreamTrails(owlPos);
          placeCameraBehindOwl();
        },
        setVirtualInput: (partial) => {
          Object.assign(virtualInput, partial);
          if (
            partial.forward ||
            partial.backward ||
            partial.left ||
            partial.right
          ) {
            autopilot = null;
          }
        },
        focusCameraOnOwl: placeCameraBehindOwl,
      };

      const FLIGHT_CODES = new Set([
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ]);

      const onKeyDown = (e: KeyboardEvent) => {
        if (
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          liveRef.current.isQuestDrawerOpen ||
          isEditableElementActive()
        ) {
          return;
        }
        if (e.code === 'KeyE') {
          if (lastNearestUnlockedId) {
            liveRef.current.onArriveAtIsland(lastNearestUnlockedId, true);
          }
          return;
        }
        if (FLIGHT_CODES.has(e.code)) {
          e.preventDefault();
          pressedKeys.add(e.code);
          if (e.code !== 'Space') autopilot = null;
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        pressedKeys.delete(e.code);
      };

      const onWindowBlur = () => pressedKeys.clear();

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onWindowBlur);

      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      let pointerDownPos: { x: number; y: number } | null = null;

      const pickIsland = (clientX: number, clientY: number): string | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        for (let i = 0; i < hits.length; i++) {
          const modId = hits[i].object.userData?.moduleId as string | undefined;
          if (modId) return modId;
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        if (!pointerDownPos) return;
        const dist = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y
        );
        pointerDownPos = null;
        if (dist < 6) {
          const hitId = pickIsland(e.clientX, e.clientY);
          if (hitId) startAutopilotFlight(hitId, true);
        }
      };
      const onPointerMove = (e: PointerEvent) => {
        const hitId = pickIsland(e.clientX, e.clientY);
        container.style.cursor = hitId ? 'pointer' : 'grab';
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      // ==================== LIVE 8-THEME SYNCHRONIZATION ====================
      const applyThemeToScene = () => {
        palette = readThemePalette();
        const nextSky = createSkyBackdropTexture(
          palette.primaryHex,
          palette.accentHex,
          palette.isDark,
          palette.isHalloween
        );
        scene.background = nextSky;
        skyTex.dispose();
        skyTex = nextSky;

        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(
            palette.isHalloween
              ? 0x1e1036
              : palette.isDark
              ? 0x0b1d36
              : 0xbcd9ec
          );
          scene.fog.density = palette.isDark ? 0.004 : 0.0028;
        }

        archipelago.applyTheme(palette);

        veilCloudMat.color.setHex(
          palette.isHalloween ? 0x6b4b8a : palette.isDark ? 0x334e70 : 0xffffff
        );
        veilCloudMat.opacity = palette.isDark ? 0.65 : 0.88;

        hemiLight.color.setHex(palette.isDark ? 0x8cc8ff : 0xe8f6ff);
        hemiLight.groundColor.setHex(palette.isDark ? 0x142642 : 0x54708a);
        hemiLight.intensity = palette.isDark ? 1.05 : 1.28;
        sunLight.color.setHex(
          palette.isHalloween ? 0xffb36b : palette.isDark ? 0xa5d8ff : 0xfff1d6
        );
        sunLight.intensity = palette.isDark ? 1.25 : 1.38;
        rimLight.color.set(palette.accentHex);

        applyOwlAppearanceToRig(true);
        owl.setThemeLighting(
          palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
        );
      };

      const themeObserver = new MutationObserver(() => applyThemeToScene());
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      const syncIslandStates = () => {
        const {
          modules: mods,
          activeModuleId: curId,
          quarterUnlocks: qUnlocks,
        } = liveRef.current;
        const modMap: Record<string, LearningModule> = {};
        mods.forEach((m) => {
          modMap[m.id] = m;
        });

        for (let i = 0; i < islandHandles.length; i++) {
          const ih = islandHandles[i];
          const node = SKY_ISLANDS[i];
          const mod = modMap[ih.moduleId];
          const unlocked = qUnlocks[ih.quarter]?.unlocked ?? true;
          const isCompleted = mod?.status === 'completed';
          const isActive = ih.moduleId === curId;

          const visualState: 'completed' | 'active' | 'ready' | 'locked' = !unlocked
            ? 'locked'
            : isCompleted
            ? 'completed'
            : isActive
            ? 'active'
            : 'ready';

          const stateKey = `${visualState}:${isActive ? 'act' : 'idle'}:${palette.themeId}`;
          if (ih.lastStateKey === stateKey) continue;
          ih.lastStateKey = stateKey;

          ih.cloudVeilGroup.visible = !unlocked;
          ih.beamMesh.visible = unlocked;
          ih.padInnerRing.visible = unlocked;
          ih.padOuterRing.visible = unlocked;

          if (isCompleted) {
            ih.padRingMat.color.setHex(isActive ? 0xfbbf24 : 0x10b981);
            ih.beamMat.color.setHex(0x10b981);
            ih.beamMat.opacity = 0.28;
          } else if (isActive) {
            ih.padRingMat.color.setHex(0xfbbf24);
            ih.beamMat.color.setHex(0xfbbf24);
            ih.beamMat.opacity = 0.34;
          } else if (unlocked) {
            ih.padRingMat.color.set(palette.accentHex);
            ih.beamMat.color.set(palette.accentHex);
            ih.beamMat.opacity = 0.22;
          }

          const nextTex = createQuestMedallionTexture(
            node.monthNumber,
            node.islandName,
            visualState,
            palette.primaryHex
          );
          ih.labelMat.map?.dispose();
          ih.labelMat.map = nextTex;
          ih.labelMat.needsUpdate = true;
        }

        for (let i = 0; i < routeHandles.length; i++) {
          const rh = routeHandles[i];
          const fromMod = modMap[rh.fromModuleId];
          const toUnlocked = qUnlocks[rh.toQuarter]?.unlocked ?? true;
          if (!toUnlocked) {
            rh.mat.color.setHex(0x64748b);
            rh.mat.opacity = 0.14;
            rh.moteMesh.visible = false;
          } else if (fromMod?.status === 'completed') {
            rh.mat.color.setHex(0x34d399);
            rh.mat.opacity = 0.56;
            rh.moteMesh.visible = true;
          } else {
            rh.mat.color.setHex(0xffdd70);
            rh.mat.opacity = 0.44;
            rh.moteMesh.visible = true;
          }
        }
      };

      const shiftRibbon = (
        tr: { geo: THREE.BufferGeometry; positions: Float32Array },
        headX: number,
        headY: number,
        headZ: number
      ) => {
        for (let i = RIBBON_SEGS - 1; i > 0; i--) {
          tr.positions[i * 3] = tr.positions[(i - 1) * 3];
          tr.positions[i * 3 + 1] = tr.positions[(i - 1) * 3 + 1];
          tr.positions[i * 3 + 2] = tr.positions[(i - 1) * 3 + 2];
        }
        tr.positions[0] = headX;
        tr.positions[1] = headY;
        tr.positions[2] = headZ;
        (tr.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      };

      // ==================== ANIMATION LOOP ====================
      let rafId = 0;
      let prevTime = performance.now();
      let elapsedTotal = 0;
      let trailTick = 0;

      const prevOwlPos = new THREE.Vector3();
      const tmpDelta = new THREE.Vector3();
      const tmpTargetCam = new THREE.Vector3();
      const tmpTangent = new THREE.Vector3();
      const leftTipWorld = new THREE.Vector3();
      const rightTipWorld = new THREE.Vector3();

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        if (!isVisibleRef.current) {
          prevTime = now;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        elapsedTotal += dt;

        syncIslandStates();

        // Live species swap (Great Horned <-> Barn Owl)
        const nextSpecies = liveRef.current.owlAppearance?.species ?? 'great_horned';
        if (nextSpecies !== currentSpecies) {
          currentSpecies = nextSpecies;
          owlAnchor.remove(owl.object);
          owl.dispose();
          owl = createOwlBySpecies(currentSpecies);
          owl.object.scale.setScalar(OWL_SCALE);
          owl.setCosmetic(currentCosmetic);
          owl.setNatural(currentNatural);
          owl.setThemeLighting(
            palette.isHalloween ? 'halloween' : palette.isDark ? 'dark' : 'light'
          );
          owlAnchor.add(owl.object);
          applyOwlAppearanceToRig(true);
        }
        const activeSpeciesProfile = OWL_SPECIES_PROFILES[currentSpecies];

        applyOwlAppearanceToRig(false);

        if (liveRef.current.equippedCosmetic !== currentCosmetic) {
          currentCosmetic = liveRef.current.equippedCosmetic;
          owl.setCosmetic(currentCosmetic);
        }

        prevOwlPos.copy(owlPos);
        let isAirborne = false;
        let isGliding = false;
        let isHovering = false;
        let targetBank = 0;
        let targetPitch = 0;

        const manualBlocked =
          liveRef.current.isQuestDrawerOpen || isEditableElementActive();
        if (manualBlocked && pressedKeys.size > 0) pressedKeys.clear();

        const wantForward =
          !manualBlocked &&
          (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') || virtualInput.forward);
        const wantBackward =
          !manualBlocked &&
          (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') || virtualInput.backward);
        const wantLeft =
          !manualBlocked &&
          (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') || virtualInput.left);
        const wantRight =
          !manualBlocked &&
          (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') || virtualInput.right);
        const wantGlide =
          !manualBlocked && (pressedKeys.has('Space') || virtualInput.glide);

        const moveForwardAxis = (wantForward ? 1 : 0) - (wantBackward ? 1 : 0);
        const moveRightAxis = (wantRight ? 1 : 0) - (wantLeft ? 1 : 0);
        const hasDirectionalInput = moveForwardAxis !== 0 || moveRightAxis !== 0;

        if (autopilot) {
          isAirborne = true;
          autopilot.elapsed += dt;
          const rawT = Math.min(1, autopilot.elapsed / autopilot.duration);
          const t =
            rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

          autopilot.curve.getPointAt(t, owlPos);
          autopilot.curve.getTangentAt(Math.min(0.99, t), tmpTangent);

          const desiredHeading = Math.atan2(tmpTangent.x, tmpTangent.z);
          let angleDiff = desiredHeading - owlHeading;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          owlHeading += angleDiff * Math.min(1, dt * 8);

          targetBank = Math.max(-0.52, Math.min(0.52, -angleDiff * 1.45));
          targetPitch = Math.max(-0.36, Math.min(0.38, tmpTangent.y * 0.85));
          isGliding = rawT >= 0.34 && rawT <= 0.78;

          if (rawT >= 1) {
            const arrivedId = autopilot.targetModuleId;
            const shouldOpen = autopilot.openOnArrival;
            autopilot = null;
            soundEngine.islandLand(liveRef.current.soundEnabled);
            liveRef.current.onArriveAtIsland(arrivedId, shouldOpen);
          }
        } else if (hasDirectionalInput || wantGlide) {
          isAirborne = true;
          isGliding = wantGlide;

          if (hasDirectionalInput) {
            const camFwdX = controls.target.x - camera.position.x;
            const camFwdZ = controls.target.z - camera.position.z;
            const camLen = Math.hypot(camFwdX, camFwdZ) || 1;
            const fx = camFwdX / camLen;
            const fz = camFwdZ / camLen;
            const rx = -fz;
            const rz = fx;

            const dirX = fx * moveForwardAxis + rx * moveRightAxis;
            const dirZ = fz * moveForwardAxis + rz * moveRightAxis;
            const desiredHeading = Math.atan2(dirX, dirZ);

            let angleDiff = desiredHeading - owlHeading;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

            const maxTurnRate = wantGlide ? 4.2 : 5.6;
            const step =
              Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), maxTurnRate * dt);
            owlHeading += step;
            targetBank = Math.max(-0.54, Math.min(0.54, -angleDiff * 1.1));
          }

          const targetSpeed = (wantGlide ? 31.0 : 20.5) * activeSpeciesProfile.flightSpeedMult;
          freeFlightSpeed += (targetSpeed - freeFlightSpeed) * Math.min(1, dt * 5.2);

          const nextX = owlPos.x + Math.sin(owlHeading) * freeFlightSpeed * dt;
          const nextZ = owlPos.z + Math.cos(owlHeading) * freeFlightSpeed * dt;

          const rad = Math.hypot(nextX, nextZ);
          if (rad <= SKY_WORLD_BOUNDS.maxRadius) {
            owlPos.x = nextX;
            owlPos.z = nextZ;
          } else {
            const scale = SKY_WORLD_BOUNDS.maxRadius / rad;
            owlPos.x = nextX * scale;
            owlPos.z = nextZ * scale;
          }

          let hitLockedIsland: { id: string; reason: string } | null = null;
          for (let i = 0; i < SKY_ISLANDS.length; i++) {
            const isl = SKY_ISLANDS[i];
            const d = Math.hypot(owlPos.x - isl.position[0], owlPos.z - isl.position[2]);
            const gate = liveRef.current.quarterUnlocks[isl.quarter];
            if (gate && !gate.unlocked && d < isl.islandRadius + 2.8) {
              const pushX = (owlPos.x - isl.position[0]) / Math.max(0.01, d);
              const pushZ = (owlPos.z - isl.position[2]) / Math.max(0.01, d);
              owlPos.x = isl.position[0] + pushX * (isl.islandRadius + 3.0);
              owlPos.z = isl.position[2] + pushZ * (isl.islandRadius + 3.0);
              hitLockedIsland = { id: isl.moduleId, reason: gate.reason };
            }
          }
          if (hitLockedIsland && now - lastLockedNoticeTime > 2200) {
            lastLockedNoticeTime = now;
            liveRef.current.onSelectLockedIsland(
              hitLockedIsland.id,
              hitLockedIsland.reason
            );
          }

          const desiredY = wantGlide ? 11.4 : 8.8;
          const dy = desiredY - owlPos.y;
          owlPos.y += dy * Math.min(1, dt * 2.8);
          targetPitch = Math.max(-0.26, Math.min(0.3, dy * 0.09));
        } else {
          freeFlightSpeed *= Math.max(0, 1 - dt * 4.5);
          if (freeFlightSpeed > 0.25) {
            owlPos.x += Math.sin(owlHeading) * freeFlightSpeed * dt;
            owlPos.z += Math.cos(owlHeading) * freeFlightSpeed * dt;
          }

          let isPerchedOnIsland = false;
          for (let i = 0; i < SKY_ISLANDS.length; i++) {
            const isl = SKY_ISLANDS[i];
            const d = Math.hypot(owlPos.x - isl.position[0], owlPos.z - isl.position[2]);
            if (d < isl.islandRadius * 0.94 && owlPos.y <= isl.position[1] + OWL_PERCH_LIFT_Y + 1.2) {
              isPerchedOnIsland = true;
              break;
            }
          }

          if (!isPerchedOnIsland) {
            isAirborne = true;
            isHovering = true;
            targetBank = Math.sin(elapsedTotal * 1.35) * 0.08;
            targetPitch = 0.04 + Math.sin(elapsedTotal * 2.4) * 0.03;
          }
        }

        // Drive Character Hub Great Horned Owl!
        bankAngle += (targetBank - bankAngle) * Math.min(1, dt * 7);
        pitchAngle += (targetPitch - pitchAngle) * Math.min(1, dt * 6);
        owl.setMode(isGliding ? 'glide' : isAirborne ? 'fly' : 'perch');
        owl.setBankAndPitch(bankAngle, pitchAngle);

        const lookYaw =
          Math.atan2(camera.position.x - owlPos.x, camera.position.z - owlPos.z) -
          owlHeading;
        owl.update(dt, lookYaw);

        const hoverBobY = isHovering ? Math.sin(elapsedTotal * 3.1) * 0.22 : 0;
        owlAnchor.position.set(owlPos.x, owlPos.y + hoverBobY, owlPos.z);
        owlAnchor.rotation.y = owlHeading;

        const perchProgress = owl.getPerchProgress();
        const airWeight = 1 - Math.min(1, perchProgress / 0.45);

        // Slipstream trails
        trailTick += dt;
        if (trailTick >= 0.018) {
          trailTick = 0;
          owlAnchor.updateMatrixWorld(true);
          owl.getWingTipWorldPositions(leftTipWorld, rightTipWorld);
          shiftRibbon(leftPrimaryTrail, leftTipWorld.x, leftTipWorld.y, leftTipWorld.z);
          shiftRibbon(
            rightPrimaryTrail,
            rightTipWorld.x,
            rightTipWorld.y,
            rightTipWorld.z
          );
          shiftRibbon(
            leftSecondaryTrail,
            leftTipWorld.x * 0.88 + owlPos.x * 0.12,
            leftTipWorld.y - 0.14,
            leftTipWorld.z * 0.88 + owlPos.z * 0.12
          );
          shiftRibbon(
            rightSecondaryTrail,
            rightTipWorld.x * 0.88 + owlPos.x * 0.12,
            rightTipWorld.y - 0.14,
            rightTipWorld.z * 0.88 + owlPos.z * 0.12
          );
        }
        const ribbonAlpha = airWeight * (isGliding ? 0.9 : 0.58);
        leftPrimaryTrail.mat.opacity = ribbonAlpha;
        rightPrimaryTrail.mat.opacity = ribbonAlpha;
        leftSecondaryTrail.mat.opacity = ribbonAlpha * 0.82;
        rightSecondaryTrail.mat.opacity = ribbonAlpha * 0.82;

        // Barn Owl Sonar Detection Pulse Ring
        if (activeSpeciesProfile.hasSonarRadar) {
          const ping = (elapsedTotal * 0.55) % 1;
          sonarRing.visible = true;
          sonarRing.position.set(owlPos.x, Math.max(0.45, owlPos.y - 1.8), owlPos.z);
          sonarRing.scale.setScalar(2.4 + ping * 18.0);
          sonarRingMat.opacity = (1 - ping) * 0.45;
        } else {
          sonarRing.visible = false;
        }

        // Proximity check (Barn Owl gets +60% quest detection lock-on range!)
        const detectPad = 5.5 * activeSpeciesProfile.detectionRadiusMult;
        let nearestId: string | null = null;
        let nearestDist = Infinity;
        for (let i = 0; i < SKY_ISLANDS.length; i++) {
          const isl = SKY_ISLANDS[i];
          const gate = liveRef.current.quarterUnlocks[isl.quarter];
          if (gate && !gate.unlocked) continue;
          const d = Math.hypot(owlPos.x - isl.position[0], owlPos.z - isl.position[2]);
          if (d < isl.islandRadius + detectPad && d < nearestDist) {
            nearestDist = d;
            nearestId = isl.moduleId;
          }
        }
        if (nearestId !== lastNearestUnlockedId) {
          lastNearestUnlockedId = nearestId;
          liveRef.current.onProximityChange(nearestId);
        }

        // Chase camera preserving user orbit angle
        tmpDelta.copy(owlPos).sub(prevOwlPos);
        if (tmpDelta.lengthSq() > 0.000001) {
          camera.position.add(tmpDelta);
          controls.target.add(tmpDelta);
        } else {
          tmpTargetCam.copy(owlPos);
          tmpTargetCam.y += 1.2;
          controls.target.lerp(tmpTargetCam, Math.min(1, dt * 2.5));
        }
        controls.update();

        // Animate Aero Champ archipelago (waves, waterfall, turbines, clouds, lighthouses, shoals)
        archipelago.update(elapsedTotal, dt);

        for (let i = 0; i < islandHandles.length; i++) {
          const ih = islandHandles[i];
          if (ih.padOuterRing.visible) {
            const pulse = 1 + Math.sin(elapsedTotal * 2.8 + i) * 0.08;
            ih.padOuterRing.scale.setScalar(3.3 * pulse);
          }
          if (ih.cloudVeilGroup.visible) {
            ih.cloudVeilGroup.rotation.y += dt * 0.2;
          }
        }

        for (let i = 0; i < routeHandles.length; i++) {
          const rh = routeHandles[i];
          const u = (elapsedTotal * 0.18 + rh.motePhase) % 1;
          rh.curve.getPointAt(u, rh.moteMesh.position);
        }

        liveRef.current.onOwlPositionFrame(
          owlPos.x,
          owlPos.z,
          owlHeading,
          airWeight > 0.2
        );

        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        themeObserver.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onWindowBlur);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        controls.dispose();
        owl.dispose();
        archipelago.dispose();
        skyTex.dispose();
        islandHandles.forEach((ih) => {
          ih.labelMat.map?.dispose();
          ih.labelMat.dispose();
        });
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
        container.style.cursor = 'default';
      };
    },
    [controllerRef]
  );

  return (
    <ThreeCanvasBase
      className="h-[500px] w-full sm:h-[580px] lg:h-[640px]"
      onMountScene={handleMountScene}
      fallback={fallback}
    />
  );
};

export default SkillAcademyWorld3D;
