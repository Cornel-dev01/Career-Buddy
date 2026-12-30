import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HeartPulse } from 'lucide-react';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { shouldEnableThreeShadows } from './mobilePerf';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

export interface EmotionalMindscape3DProps {
  selectedMood: string;
  anxietyLevel: number;
  confidenceLevel: number;
  clarityLevel: number;
  fearsCount: number;
  hopesCount: number;
  activeStage?: 1 | 2 | 3 | 4;
  celebratingFinish?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Procedural helpers & painterly textures for the Sanctuary Island    */
/* ------------------------------------------------------------------ */

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453123;
  return x - Math.floor(x);
};

function makeOrganicBlobGeo(
  radius: number,
  detail: number,
  sx: number,
  sy: number,
  sz: number,
  jitter: number,
  seed: number
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k =
      Math.round(x * 100) * 12.989 +
      Math.round(y * 100) * 78.233 +
      Math.round(z * 100) * 37.719 +
      seed * 13.7;
    const s = 1 + (hash(k) - 0.5) * jitter;
    pos.setXYZ(i, x * s * sx, y * s * sy, z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Seamless 512px calm ocean shimmer texture with gentle wave reflections. */
function createOceanTexture(isDark: boolean, isHalloween: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isHalloween ? '#18102b' : isDark ? '#0b2239' : '#1b4d6e';
  ctx.fillRect(0, 0, 512, 512);

  // Layered soft ocean wave bands
  for (let i = 0; i < 140; i++) {
    const x = hash(i * 19.1) * 512;
    const y = hash(i * 31.7) * 512;
    const w = 48 + hash(i * 7.3) * 110;
    const h = 5 + hash(i * 11.9) * 11;
    ctx.fillStyle =
      i % 3 === 0
        ? isHalloween
          ? 'rgba(139, 92, 246, 0.14)'
          : isDark
          ? 'rgba(56, 189, 248, 0.13)'
          : 'rgba(125, 211, 252, 0.22)'
        : i % 3 === 1
        ? isDark
          ? 'rgba(15, 23, 42, 0.28)'
          : 'rgba(12, 52, 78, 0.22)'
        : 'rgba(224, 242, 254, 0.1)';

    const drawWave = (xx: number) => {
      ctx.beginPath();
      ctx.ellipse(xx, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawWave(x);
    if (x - w * 0.5 < 0) drawWave(x + 512);
    if (x + w * 0.5 > 512) drawWave(x - 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft radial shoreline water ripple ring texture. */
function createRippleRingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 72, 128, 128, 126);
  grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
  grad.addColorStop(0.35, 'rgba(186, 230, 253, 0.28)');
  grad.addColorStop(0.62, 'rgba(224, 242, 254, 0.42)');
  grad.addColorStop(0.84, 'rgba(125, 211, 252, 0.16)');
  grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft painterly billowing cloud puff sprite texture (256px). */
function createCloudPuffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const drawLobe = (cx: number, cy: number, r: number, alpha: number) => {
    const g = ctx.createRadialGradient(cx, cy - r * 0.15, r * 0.08, cx, cy, r);
    g.addColorStop(0, `rgba(248, 250, 252, ${alpha})`);
    g.addColorStop(0.45, `rgba(216, 226, 236, ${alpha * 0.72})`);
    g.addColorStop(0.78, `rgba(148, 163, 184, ${alpha * 0.28})`);
    g.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };

  drawLobe(128, 128, 92, 0.65);
  drawLobe(96, 134, 68, 0.5);
  drawLobe(162, 132, 66, 0.48);
  drawLobe(126, 98, 64, 0.52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft glowing radial halo sprite texture for Hope Lanterns & Starlight Motes. */
function createGlowSpriteTexture(innerColor: string, outerRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, outerRgba);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface MoodWeatherProfile {
  crystalHex: number;
  skyLightHex: number;
  skyDarkHex: number;
  cloudTintHex: number;
  moteHex: number;
  spinSpeed: number;
  tiltAmp: number;
  floatOffset: number;
  bobAmp: number;
  shiverAmp: number;
  fogBoost: number;
  cloudPull: number;
  cloudOpacityBoost: number;
  cloudDriftSpeed: number;
  rainForce: number; // 0..1 baseline rain intensity even at low anxiety
  lightningChance: number; // 0..1 soft distant cloud flash
  moteRiseSpeed: number;
  moteSwirlSpeed: number;
  gearMul: number;
  lanternSpeed: number;
  sunMul: number;
  haloMode: 'none' | 'sunrise' | 'aurora';
}

const DEFAULT_MOOD_PROFILE: MoodWeatherProfile = {
  crystalHex: 0x2dd4bf,
  skyLightHex: 0x3b6f93,
  skyDarkHex: 0x0b1628,
  cloudTintHex: 0xf1f5f9,
  moteHex: 0xe0f2fe,
  spinSpeed: 0.45,
  tiltAmp: 0.06,
  floatOffset: 0,
  bobAmp: 0.1,
  shiverAmp: 0,
  fogBoost: 0,
  cloudPull: 0,
  cloudOpacityBoost: 0,
  cloudDriftSpeed: 0.03,
  rainForce: 0,
  lightningChance: 0,
  moteRiseSpeed: 0.22,
  moteSwirlSpeed: 0.14,
  gearMul: 1,
  lanternSpeed: 0.11,
  sunMul: 1,
  haloMode: 'none',
};

/** Rich per-mood 3D weather & crystal choreography so every mood visibly transforms the sanctuary. */
function getMoodWeatherProfile(mood: string): MoodWeatherProfile {
  const m = mood.toLowerCase();
  // 1. Quietly Hopeful -> Golden Sunrise
  if (m.includes('hopeful') || m.includes('quietly')) {
    return {
      crystalHex: 0xfbbf24,
      skyLightHex: 0x4d7ea8,
      skyDarkHex: 0x1a1e38,
      cloudTintHex: 0xfef3c7,
      moteHex: 0xfde68a,
      spinSpeed: 0.55,
      tiltAmp: 0.08,
      floatOffset: 0.28,
      bobAmp: 0.14,
      shiverAmp: 0,
      fogBoost: -0.002,
      cloudPull: -0.9,
      cloudOpacityBoost: -0.1,
      cloudDriftSpeed: 0.04,
      rainForce: 0,
      lightningChance: 0,
      moteRiseSpeed: 0.42,
      moteSwirlSpeed: 0.2,
      gearMul: 1.05,
      lanternSpeed: 0.14,
      sunMul: 1.32,
      haloMode: 'sunrise',
    };
  }
  // 2. Curious & Busy -> Breezy Swirl
  if (m.includes('curious') || m.includes('busy') || m.includes('overwhelmed')) {
    return {
      crystalHex: 0x22d3ee,
      skyLightHex: 0x2b7a9b,
      skyDarkHex: 0x0b2238,
      cloudTintHex: 0xe0f2fe,
      moteHex: 0x67e8f9,
      spinSpeed: 1.65,
      tiltAmp: 0.26,
      floatOffset: 0.18,
      bobAmp: 0.18,
      shiverAmp: 0,
      fogBoost: 0,
      cloudPull: 0.25,
      cloudOpacityBoost: 0.05,
      cloudDriftSpeed: 0.14,
      rainForce: 0,
      lightningChance: 0,
      moteRiseSpeed: 0.36,
      moteSwirlSpeed: 0.72,
      gearMul: 2.15,
      lanternSpeed: 0.34,
      sunMul: 1.12,
      haloMode: 'none',
    };
  }
  // 3. Feeling Pressure -> Storm Front
  if (m.includes('pressure') || m.includes('stressed') || m.includes('comparison')) {
    return {
      crystalHex: 0x6366f1,
      skyLightHex: 0x334155,
      skyDarkHex: 0x111827,
      cloudTintHex: 0x64748b,
      moteHex: 0xa5b4fc,
      spinSpeed: 0.24,
      tiltAmp: 0.05,
      floatOffset: -0.24,
      bobAmp: 0.05,
      shiverAmp: 0.032,
      fogBoost: 0.006,
      cloudPull: 1.35,
      cloudOpacityBoost: 0.24,
      cloudDriftSpeed: 0.075,
      rainForce: 0.58,
      lightningChance: 1,
      moteRiseSpeed: 0.1,
      moteSwirlSpeed: 0.26,
      gearMul: 0.55,
      lanternSpeed: 0.07,
      sunMul: 0.62,
      haloMode: 'none',
    };
  }
  // 4. Foggy & Unsure -> Misty Fog
  if (m.includes('foggy') || m.includes('unsure') || m.includes('uncertain')) {
    return {
      crystalHex: 0xa78bfa,
      skyLightHex: 0x64748b,
      skyDarkHex: 0x1e1b2e,
      cloudTintHex: 0xd8d4e8,
      moteHex: 0xddd6fe,
      spinSpeed: 0.16,
      tiltAmp: 0.1,
      floatOffset: -0.08,
      bobAmp: 0.07,
      shiverAmp: 0,
      fogBoost: 0.019,
      cloudPull: 0.95,
      cloudOpacityBoost: 0.2,
      cloudDriftSpeed: 0.018,
      rainForce: 0,
      lightningChance: 0,
      moteRiseSpeed: 0.06,
      moteSwirlSpeed: 0.06,
      gearMul: 0.42,
      lanternSpeed: 0.05,
      sunMul: 0.72,
      haloMode: 'none',
    };
  }
  // 5. Calm & Ready -> Clear Aurora
  if (m.includes('calm') || m.includes('ready')) {
    return {
      crystalHex: 0x10b981,
      skyLightHex: 0x256d7b,
      skyDarkHex: 0x071f26,
      cloudTintHex: 0xd1fae5,
      moteHex: 0x6ee7b7,
      spinSpeed: 0.36,
      tiltAmp: 0.04,
      floatOffset: 0.22,
      bobAmp: 0.09,
      shiverAmp: 0,
      fogBoost: -0.004,
      cloudPull: -1.35,
      cloudOpacityBoost: -0.18,
      cloudDriftSpeed: 0.02,
      rainForce: 0,
      lightningChance: 0,
      moteRiseSpeed: 0.24,
      moteSwirlSpeed: 0.12,
      gearMul: 0.9,
      lanternSpeed: 0.1,
      sunMul: 1.18,
      haloMode: 'aurora',
    };
  }
  return DEFAULT_MOOD_PROFILE;
}

export const EmotionalMindscape3D: React.FC<EmotionalMindscape3DProps> = ({
  selectedMood,
  anxietyLevel,
  confidenceLevel,
  clarityLevel,
  fearsCount,
  hopesCount,
  activeStage = 1,
  celebratingFinish = false,
  reducedMotion = false,
  className = 'h-full w-full',
}) => {
  const stateRef = useRef({
    selectedMood,
    anxietyLevel,
    confidenceLevel,
    clarityLevel,
    fearsCount,
    hopesCount,
    activeStage,
    celebratingFinish,
  });
  stateRef.current = {
    selectedMood,
    anxietyLevel,
    confidenceLevel,
    clarityLevel,
    fearsCount,
    hopesCount,
    activeStage,
    celebratingFinish,
  };

  const finaleTimerRef = useRef(0);

  useEffect(() => {
    if (celebratingFinish) {
      finaleTimerRef.current = 1.0;
    }
  }, [celebratingFinish]);

  const handleMount = useCallback(
    ({
      scene,
      camera,
      renderer,
      isVisibleRef,
    }: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      isVisibleRef: React.MutableRefObject<boolean>;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      const checkHalloween = () => document.documentElement.dataset.theme === 'halloween';
      let isDark = checkDark();
      let isHalloween = checkHalloween();

      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = shouldEnableThreeShadows();
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      const skyColor = new THREE.Color(isHalloween ? 0x160d28 : isDark ? 0x0b1628 : 0x3b6f93);
      scene.background = skyColor;
      const fog = new THREE.FogExp2(skyColor.getHex(), 0.015);
      scene.fog = fog;

      // Closer, heroic framing so the sanctuary island fills the viewport generously
      camera.fov = 45;
      camera.position.set(0, 5.9, 11.0);
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.target.set(0, 1.45, 0);
      const lockedDist = camera.position.distanceTo(controls.target);
      controls.minDistance = lockedDist;
      controls.maxDistance = lockedDist;
      controls.minPolarAngle = Math.PI * 0.18;
      controls.maxPolarAngle = Math.PI * 0.44;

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

      // Atmospheric Lighting
      const hemiLight = new THREE.HemisphereLight(
        isHalloween ? 0xc084fc : 0xdbeafe,
        isHalloween ? 0x24123b : 0x123247,
        isDark ? 0.95 : 1.25
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        isHalloween ? 0xfdba74 : 0xfff3d6,
        isDark ? 1.4 : 1.95
      );
      sunLight.position.set(14, 20, 12);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // Soft central crystal sanctuary light illuminating pedestal, gears, and water
      const crystalLight = new THREE.PointLight(0x38bdf8, 2.4, 14, 1.6);
      crystalLight.position.set(0, 2.6, 0);
      scene.add(crystalLight);

      // Warm lantern accent light casting golden shimmer across the mossy shore
      const lanternWarmLight = new THREE.PointLight(0xfbbf24, 1.6, 13, 1.7);
      lanternWarmLight.position.set(2.2, 2.8, 2.2);
      scene.add(lanternWarmLight);

      // ---------- Calm, Deeply Reflective Rippling Ocean Surface ----------
      let oceanTex = createOceanTexture(isDark, isHalloween);
      const waterGeo = trackGeo(new THREE.PlaneGeometry(170, 170, 44, 44));
      waterGeo.rotateX(-Math.PI / 2);
      const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
      for (let i = 0; i < waterBaseY.length; i++) {
        waterBaseY[i] = waterGeo.attributes.position.getY(i);
      }

      const waterMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: oceanTex,
          roughness: 0.16,
          metalness: 0.34,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
        })
      );
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.y = -0.35;
      water.receiveShadow = true;
      scene.add(water);

      // Luminous Concentric Shoreline Water Ripple Rings (inspired by Image 2)
      const rippleTex = trackTex(createRippleRingTexture());
      const rippleRingMat1 = trackMat(
        new THREE.MeshBasicMaterial({
          map: rippleTex,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const rippleRingMat2 = trackMat(
        new THREE.MeshBasicMaterial({
          map: rippleTex,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const ripplePlaneGeo = trackGeo(new THREE.PlaneGeometry(12.2, 12.2));
      ripplePlaneGeo.rotateX(-Math.PI / 2);
      const rippleRing1 = new THREE.Mesh(ripplePlaneGeo, rippleRingMat1);
      rippleRing1.position.y = -0.24;
      scene.add(rippleRing1);

      const rippleRing2 = new THREE.Mesh(ripplePlaneGeo, rippleRingMat2);
      rippleRing2.position.y = -0.25;
      scene.add(rippleRing2);

      // ---------- Sculpted Mossy Bioluminescent Sanctuary Island ----------
      const islandGroup = new THREE.Group();
      scene.add(islandGroup);

      const rockMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, flatShading: true })
      );
      const rockDarkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.94, flatShading: true })
      );
      const mossMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x4b7738, roughness: 0.88, flatShading: true })
      );
      const mossBrightMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x679444, roughness: 0.86, flatShading: true })
      );
      const rootMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 })
      );
      const stoneTrimMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, flatShading: true })
      );
      const stoneRuinsMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.84, flatShading: true })
      );
      const brassGearMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xc99c52,
          emissive: 0x422a08,
          emissiveIntensity: 0.18,
          roughness: 0.34,
          metalness: 0.78,
        })
      );

      // Main broad sculpted rocky island base
      const rockCore = new THREE.Mesh(
        trackGeo(makeOrganicBlobGeo(3.45, 2, 1.44, 0.44, 1.36, 0.22, 11)),
        rockMat
      );
      rockCore.position.y = -0.14;
      rockCore.receiveShadow = true;
      rockCore.castShadow = true;
      islandGroup.add(rockCore);

      // Surrounding interlocking shoreline cliff crags & mossy turf cushions
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + hash(i * 5.1) * 0.25;
        const dist = 3.1 + hash(i * 9.3) * 1.15;
        const crag = new THREE.Mesh(
          trackGeo(
            makeOrganicBlobGeo(
              1.15 + hash(i * 3.7) * 0.55,
              1,
              1.25,
              0.52 + hash(i * 7.1) * 0.25,
              1.1,
              0.26,
              30 + i
            )
          ),
          i % 2 === 0 ? rockMat : rockDarkMat
        );
        crag.position.set(Math.cos(a) * dist, -0.12 + hash(i * 2.9) * 0.22, Math.sin(a) * dist);
        crag.rotation.y = a;
        crag.receiveShadow = true;
        crag.castShadow = true;
        islandGroup.add(crag);

        // Lush moss cap draping over each terrace rock
        const mossCap = new THREE.Mesh(
          trackGeo(makeOrganicBlobGeo(0.95 + hash(i * 4.1) * 0.4, 1, 1.35, 0.28, 1.15, 0.24, 60 + i)),
          i % 2 === 0 ? mossMat : mossBrightMat
        );
        mossCap.position.set(
          Math.cos(a) * (dist * 0.9),
          0.32 + hash(i * 6.3) * 0.14,
          Math.sin(a) * (dist * 0.9)
        );
        mossCap.receiveShadow = true;
        islandGroup.add(mossCap);
      }

      // Central mossy meadow cap beneath the stone sanctuary
      const centerTurf = new THREE.Mesh(
        trackGeo(makeOrganicBlobGeo(3.25, 2, 1.18, 0.22, 1.14, 0.12, 77)),
        mossMat
      );
      centerTurf.position.y = 0.45;
      centerTurf.receiveShadow = true;
      islandGroup.add(centerTurf);

      // Gnarled Organic Tree Roots curving over the rocky cliffs into the water (inspired by Image 2)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.08 + 0.45;
        const rCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 2.6, 0.52, Math.sin(a) * 2.6),
          new THREE.Vector3(Math.cos(a + 0.12) * 3.75, 0.26, Math.sin(a + 0.12) * 3.75),
          new THREE.Vector3(Math.cos(a - 0.06) * 4.55, -0.05, Math.sin(a - 0.06) * 4.55),
          new THREE.Vector3(Math.cos(a + 0.05) * 5.0, -0.42, Math.sin(a + 0.05) * 5.0),
        ]);
        const root = new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(rCurve, 12, 0.11 - (i % 2) * 0.02, 6, false)),
          rootMat
        );
        root.castShadow = true;
        islandGroup.add(root);
      }

      // Low Weathered Stone Sanctuary Pillars & Stepping Stones (inspired by Image 2)
      [
        { x: -2.95, z: -1.85, h: 1.35 },
        { x: 2.85, z: -2.05, h: 1.65 },
        { x: -2.35, z: 2.2, h: 0.72 },
      ].forEach((pil) => {
        const pillar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.24, 0.3, pil.h, 6)),
          stoneRuinsMat
        );
        pillar.position.set(pil.x, 0.45 + pil.h * 0.5, pil.z);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        islandGroup.add(pillar);

        const cap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.34, 0.28, 0.16, 6)),
          stoneTrimMat
        );
        cap.position.set(pil.x, 0.45 + pil.h + 0.06, pil.z);
        islandGroup.add(cap);
      });

      // Bioluminescent Quartz Crystal Clusters (Cyan & Amethyst — inspired by Image 2)
      const bioCyanMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x67e8f9,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.6,
          roughness: 0.18,
          clearcoat: 1,
          flatShading: true,
        })
      );
      const bioAmethystMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xd8b4fe,
          emissive: 0x9333ea,
          emissiveIntensity: 0.52,
          roughness: 0.2,
          clearcoat: 1,
          flatShading: true,
        })
      );
      const shardGeo = trackGeo(new THREE.ConeGeometry(0.18, 1.05, 5));

      [
        { x: 2.55, z: 1.45, mat: bioCyanMat, s: 1.05 },
        { x: -2.65, z: 1.35, mat: bioAmethystMat, s: 0.92 },
        { x: 1.95, z: -2.55, mat: bioCyanMat, s: 0.88 },
        { x: -1.85, z: -2.65, mat: bioAmethystMat, s: 0.82 },
      ].forEach((cl, idx) => {
        const cluster = new THREE.Group();
        cluster.position.set(cl.x, 0.48, cl.z);
        for (let j = 0; j < 4; j++) {
          const spire = new THREE.Mesh(shardGeo, cl.mat);
          const a = (j / 4) * Math.PI * 2 + idx;
          const sc = cl.s * (j === 0 ? 1.15 : 0.62 + hash(idx * 7 + j) * 0.35);
          spire.scale.set(sc * 0.85, sc, sc * 0.85);
          spire.position.set(Math.cos(a) * 0.18, sc * 0.42, Math.sin(a) * 0.18);
          spire.rotation.set((hash(j + idx) - 0.5) * 0.45, a, (hash(j * 3 + idx) - 0.5) * 0.45);
          cluster.add(spire);
        }
        islandGroup.add(cluster);
      });

      // Glowing Woodland Mushroom Clusters (inspired by Image 2)
      const mushCapMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xa5f3fc,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.65,
          roughness: 0.35,
        })
      );
      const mushStemMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
      );
      const mushCapGeo = trackGeo(
        new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)
      );
      const mushStemGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 0.32, 7));

      [
        [-3.45, 0.35, -0.35, 1.1],
        [-3.1, 0.42, 0.25, 0.72],
        [3.35, 0.36, -0.55, 0.95],
        [0.85, 0.48, 3.05, 0.78],
        [-1.05, 0.46, 2.95, 0.88],
      ].forEach(([mx, my, mz, ms]) => {
        const mg = new THREE.Group();
        const stem = new THREE.Mesh(mushStemGeo, mushStemMat);
        stem.position.y = 0.16;
        mg.add(stem);
        const cap = new THREE.Mesh(mushCapGeo, mushCapMat);
        cap.position.y = 0.3;
        mg.add(cap);
        mg.scale.setScalar(ms);
        mg.position.set(mx, my, mz);
        islandGroup.add(mg);
      });

      // ---------- Central Sanctuary Shrine: Pedestal, Brass Mind Dial Gears, Prism & Geodesic Dome ----------
      const pedestal = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.38, 1.68, 0.64, 6)),
        stoneTrimMat
      );
      pedestal.position.y = 0.82;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      islandGroup.add(pedestal);

      // Build 3 interlocking antique bronze/brass Mind Dial gears inlaid on the pedestal (inspired by Image 1)
      const makeBrassGear = (radius: number, teeth: number) => {
        const gear = new THREE.Group();
        const ring = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(radius * 0.76, radius * 0.15, 6, 18)),
          brassGearMat
        );
        ring.rotation.x = Math.PI / 2;
        gear.add(ring);

        const hub = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, 0.08, 10)),
          brassGearMat
        );
        gear.add(hub);

        const toothGeo = trackGeo(new THREE.BoxGeometry(radius * 0.2, 0.07, radius * 0.24));
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * Math.PI * 2;
          const tooth = new THREE.Mesh(toothGeo, brassGearMat);
          tooth.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
          tooth.rotation.y = -a;
          gear.add(tooth);
        }
        return gear;
      };

      const gears: { mesh: THREE.Group; dir: number; speed: number }[] = [
        { mesh: makeBrassGear(0.42, 10), dir: 1, speed: 0.38 },
        { mesh: makeBrassGear(0.32, 8), dir: -1, speed: 0.5 },
        { mesh: makeBrassGear(0.28, 7), dir: 1, speed: 0.56 },
      ];
      gears[0].mesh.position.set(0.55, 1.16, 0.58);
      gears[1].mesh.position.set(-0.52, 1.16, 0.66);
      gears[2].mesh.position.set(0.08, 1.16, -0.78);
      gears.forEach((g) => islandGroup.add(g.mesh));

      // Multi-Faceted Luminous Prism Crystal (calm breathing float)
      const crystalGroup = new THREE.Group();
      crystalGroup.position.y = 2.35;
      islandGroup.add(crystalGroup);

      const prismOuterMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.42,
          roughness: 0.1,
          metalness: 0.15,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: 0.88,
          flatShading: true,
        })
      );
      const prismOuter = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.86, 0)),
        prismOuterMat
      );
      prismOuter.scale.set(0.86, 1.38, 0.86);
      prismOuter.castShadow = true;
      crystalGroup.add(prismOuter);

      const prismCoreMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xa5f3fc,
          transparent: true,
          opacity: 0.9,
        })
      );
      const prismCore = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.46, 0)),
        prismCoreMat
      );
      prismCore.scale.set(0.82, 1.3, 0.82);
      crystalGroup.add(prismCore);

      // Delicate Luminous Geodesic Sanctuary Dome (crisp thin LineSegments + subtle glass sheen — Image 1)
      const domeGeo = trackGeo(new THREE.IcosahedronGeometry(2.38, 1));
      const domeEdgesGeo = trackGeo(new THREE.EdgesGeometry(domeGeo));
      const domeLineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.48,
        })
      );
      const domeLines = new THREE.LineSegments(domeEdgesGeo, domeLineMat);
      domeLines.position.y = 2.15;
      islandGroup.add(domeLines);

      const domeGlassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          roughness: 0.12,
          metalness: 0.05,
          transparent: true,
          opacity: 0.07,
          depthWrite: false,
        })
      );
      const domeGlass = new THREE.Mesh(domeGeo, domeGlassMat);
      domeGlass.position.y = 2.15;
      islandGroup.add(domeGlass);

      // ---------- Floating Warm Paper/Brass Hope Lanterns (inspired by Image 1) ----------
      const lanternHaloTex = trackTex(
        createGlowSpriteTexture('rgba(254, 243, 199, 0.95)', 'rgba(251, 191, 36, 0.36)')
      );
      const lanternBodyGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.17, 0.42, 10));
      const lanternCapGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.23, 0.09, 10));
      const lanternBaseGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.14, 0.07, 10));
      const lanternBodyMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.35,
          roughness: 0.4,
        })
      );
      const lanternFrameMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.55, metalness: 0.65 })
      );
      const lanternHaloMat = trackMat(
        new THREE.SpriteMaterial({
          map: lanternHaloTex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );

      interface LanternRig {
        group: THREE.Group;
        baseAngle: number;
        radius: number;
        baseY: number;
        phase: number;
      }
      const lanterns: LanternRig[] = [];
      for (let i = 0; i < 8; i++) {
        const lg = new THREE.Group();
        lg.add(new THREE.Mesh(lanternBodyGeo, lanternBodyMat));
        const cap = new THREE.Mesh(lanternCapGeo, lanternFrameMat);
        cap.position.y = 0.25;
        lg.add(cap);
        const base = new THREE.Mesh(lanternBaseGeo, lanternFrameMat);
        base.position.y = -0.24;
        lg.add(base);

        const halo = new THREE.Sprite(lanternHaloMat);
        halo.scale.set(1.55, 1.55, 1);
        lg.add(halo);

        lg.visible = i < 3;
        scene.add(lg);
        lanterns.push({
          group: lg,
          baseAngle: (i / 8) * Math.PI * 2 + 0.5,
          radius: 2.95 + (i % 3) * 0.62,
          baseY: 2.35 + (i % 3) * 0.65,
          phase: i * 1.4,
        });
      }

      // ---------- Soft Billowing Organic Storm-Wisp Cloud Banks (inspired by Image 1) ----------
      const cloudPuffTex = trackTex(createCloudPuffTexture());
      const cloudSprites: {
        sprite: THREE.Sprite;
        armSide: number;
        tParam: number;
        baseY: number;
        baseScale: number;
        phase: number;
      }[] = [];
      const cloudSpriteMat = trackMat(
        new THREE.SpriteMaterial({
          map: cloudPuffTex,
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.68,
          depthWrite: false,
        })
      );

      // Two graceful curved billowing mist arms hugging the left & right flanks of the island
      [-1, 1].forEach((armSide) => {
        for (let i = 0; i < 14; i++) {
          const tParam = i / 13; // 0 (back flank) -> 1 (front sweeping curl)
          const sp = new THREE.Sprite(cloudSpriteMat);
          const baseScale = 2.6 + Math.sin(tParam * Math.PI) * 1.9 + hash(i * 7.1 + armSide) * 0.7;
          sp.scale.set(baseScale * 1.18, baseScale, 1);
          scene.add(sp);
          cloudSprites.push({
            sprite: sp,
            armSide,
            tParam,
            baseY: 1.35 + Math.sin(tParam * Math.PI) * 1.7 + (hash(i * 11.3) - 0.5) * 0.6,
            baseScale,
            phase: i * 0.65 + (armSide > 0 ? 1.8 : 0),
          });
        }
      });

      // Delicate falling rain mist (only appears softly when Anxiety >= 6)
      const RAIN_COUNT = 64;
      const rainPos = new Float32Array(RAIN_COUNT * 3);
      for (let i = 0; i < RAIN_COUNT; i++) {
        rainPos[i * 3] = (hash(i * 13.7) - 0.5) * 13;
        rainPos[i * 3 + 1] = hash(i * 7.3) * 7.5;
        rainPos[i * 3 + 2] = (hash(i * 19.1) - 0.5) * 13;
      }
      const rainGeo = trackGeo(new THREE.BufferGeometry());
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
      const rainMat = trackMat(
        new THREE.PointsMaterial({
          color: 0xbae6fd,
          size: 0.11,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      scene.add(new THREE.Points(rainGeo, rainMat));

      // ---------- Twinkling Starlight & Bioluminescent Motes ----------
      const MOTE_COUNT = 46;
      const motePos = new Float32Array(MOTE_COUNT * 3);
      const motePhases = new Float32Array(MOTE_COUNT);
      for (let i = 0; i < MOTE_COUNT; i++) {
        const a = hash(i * 5.7) * Math.PI * 2;
        const r = 1.6 + hash(i * 11.3) * 6.4;
        motePos[i * 3] = Math.cos(a) * r;
        motePos[i * 3 + 1] = 0.6 + hash(i * 17.9) * 4.4;
        motePos[i * 3 + 2] = Math.sin(a) * r;
        motePhases[i] = hash(i * 23.1) * Math.PI * 2;
      }
      const moteGeo = trackGeo(new THREE.BufferGeometry());
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteTex = trackTex(
        createGlowSpriteTexture('rgba(255, 255, 255, 1)', 'rgba(125, 211, 252, 0.55)')
      );
      const moteMat = trackMat(
        new THREE.PointsMaterial({
          map: moteTex,
          color: 0xe0f2fe,
          size: 0.36,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      scene.add(new THREE.Points(moteGeo, moteMat));

      // Mood-Reactive Expanding Aura Ring (Sunrise Golden Pulse / Calm Emerald Aurora)
      const moodHaloMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: rippleTex,
          color: 0xfde68a,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      );
      const moodHalo = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(5.6, 5.6)).rotateX(-Math.PI / 2),
        moodHaloMat
      );
      moodHalo.position.y = 2.35;
      scene.add(moodHalo);

      // Serene Clear-Sky Finale Halo
      const finaleHaloMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: rippleTex,
          color: 0xfde68a,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
      );
      const finaleHalo = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(8.5, 8.5)).rotateX(-Math.PI / 2),
        finaleHaloMat
      );
      finaleHalo.position.y = 2.1;
      scene.add(finaleHalo);

      const syncTheme = () => {
        isDark = checkDark();
        isHalloween = checkHalloween();
        oceanTex.dispose();
        oceanTex = createOceanTexture(isDark, isHalloween);
        waterMat.map = oceanTex;
        waterMat.needsUpdate = true;
        hemiLight.color.setHex(isHalloween ? 0xc084fc : 0xdbeafe);
        hemiLight.groundColor.setHex(isHalloween ? 0x24123b : 0x123247);
        hemiLight.intensity = isDark ? 0.95 : 1.25;
        sunLight.color.setHex(isHalloween ? 0xfdba74 : 0xfff3d6);
        sunLight.intensity = isDark ? 1.4 : 1.95;
      };

      const observer = new MutationObserver(() => {
        if (checkDark() !== isDark || checkHalloween() !== isHalloween) {
          syncTheme();
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });

      let frameId = 0;
      const clock = new THREE.Clock();
      const targetCrystalColor = new THREE.Color();
      const targetCloudTint = new THREE.Color();
      const targetSkyColor = new THREE.Color();
      const targetMoteColor = new THREE.Color();
      let crystalSpinAngle = 0;
      let cloudOrbitAngle = 0;
      let lanternOrbitAngle = 0;

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        if (!isVisibleRef.current) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.getElapsedTime();
        const st = stateRef.current;
        const moodProfile = getMoodWeatherProfile(st.selectedMood);

        const isFinale = finaleTimerRef.current > 0;
        if (isFinale) {
          finaleTimerRef.current = Math.max(0, finaleTimerRef.current - dt * 0.42);
          const progress = 1 - finaleTimerRef.current;
          finaleHaloMat.opacity = Math.sin(progress * Math.PI) * 0.85;
          finaleHalo.scale.setScalar(1 + progress * 1.9);
          finaleHalo.position.y = 2.0 + progress * 2.4;
        } else {
          finaleHaloMat.opacity = 0;
        }

        const effectiveAnxiety = isFinale ? 1 : st.anxietyLevel;
        const effectiveClarity = isFinale ? 10 : st.clarityLevel;
        const effectiveConfidence = isFinale ? 10 : st.confidenceLevel;
        const anxietyRatio = Math.max(0, (effectiveAnxiety - 2) / 8);

        // Sky, lighting & atmospheric fog transform dramatically with active Mood + Anxiety
        const baseSkyHex = isHalloween
          ? 0x1a0f2e
          : isDark
          ? moodProfile.skyDarkHex
          : moodProfile.skyLightHex;
        const stormHex = isHalloween ? 0x27123d : isDark ? 0x161d36 : 0x475569;
        targetSkyColor.setHex(baseSkyHex).lerp(new THREE.Color(stormHex), anxietyRatio * 0.52);
        skyColor.lerp(targetSkyColor, 0.05);
        scene.background = skyColor;
        fog.color.copy(skyColor);

        const targetFogDensity = Math.max(
          0.007,
          0.011 + (10 - effectiveClarity) * 0.0012 + (isFinale ? -0.004 : moodProfile.fogBoost)
        );
        fog.density += (targetFogDensity - fog.density) * 0.05;

        // Soft distant storm-cloud lightning shimmer on Feeling Pressure
        const lightningPulse =
          !isFinale && moodProfile.lightningChance > 0 && Math.sin(t * 2.7) > 0.94 && Math.sin(t * 17.3) > 0.55
            ? 0.95
            : 0;
        const baseSun = (isDark ? 1.4 : 1.95) * (isFinale ? 1.25 : moodProfile.sunMul);
        sunLight.intensity += (baseSun + lightningPulse - sunLight.intensity) * 0.12;

        // Gentle organic ocean wave undulation & slow shimmer drift
        const wPos = waterGeo.attributes.position;
        for (let i = 0; i < wPos.count; i++) {
          const wx = wPos.getX(i);
          const wz = wPos.getZ(i);
          const wave =
            Math.sin(wx * 0.28 + t * 0.85) * 0.07 +
            Math.cos(wz * 0.24 - t * 0.7) * 0.06;
          wPos.setY(i, waterBaseY[i] + wave);
        }
        wPos.needsUpdate = true;
        oceanTex.offset.x = t * 0.014;
        oceanTex.offset.y = t * 0.009;

        // Breathing concentric shoreline ripple rings
        const rip1 = (t * 0.26) % 1;
        const rip2 = (t * 0.26 + 0.5) % 1;
        rippleRing1.scale.setScalar(0.92 + rip1 * 0.28);
        rippleRingMat1.opacity = Math.sin(rip1 * Math.PI) * 0.42;
        rippleRing2.scale.setScalar(0.92 + rip2 * 0.28);
        rippleRingMat2.opacity = Math.sin(rip2 * Math.PI) * 0.34;

        // Central Faceted Prism Crystal (expressive per-mood color, spin, tilt, shiver & height!)
        targetCrystalColor.setHex(moodProfile.crystalHex);
        prismOuterMat.color.lerp(targetCrystalColor, 0.06);
        prismOuterMat.emissive.lerp(targetCrystalColor, 0.06);
        crystalLight.color.lerp(targetCrystalColor, 0.06);

        crystalSpinAngle += dt * moodProfile.spinSpeed;
        crystalGroup.rotation.y = crystalSpinAngle;
        crystalGroup.rotation.x = Math.sin(t * 1.4) * moodProfile.tiltAmp;
        crystalGroup.rotation.z =
          Math.cos(t * 1.15) * moodProfile.tiltAmp +
          (moodProfile.shiverAmp > 0 ? Math.sin(t * 26) * moodProfile.shiverAmp : 0);

        const targetCrystalY =
          2.28 +
          moodProfile.floatOffset +
          (effectiveConfidence / 10) * 0.26 +
          Math.sin(t * 1.7) * moodProfile.bobAmp;
        crystalGroup.position.y += (targetCrystalY - crystalGroup.position.y) * 0.08;
        prismOuterMat.emissiveIntensity =
          0.34 + (effectiveConfidence / 10) * 0.52 + lightningPulse * 0.35;
        crystalLight.intensity = 2.0 + (effectiveConfidence / 10) * 1.4 + lightningPulse * 0.8;

        // Mood Aura Ring (Golden Sunrise expanding pulse OR Clear Aurora hovering ring)
        if (!isFinale && moodProfile.haloMode === 'sunrise') {
          const pulse = (t * 0.45) % 1;
          moodHaloMat.color.setHex(0xfde68a);
          moodHaloMat.opacity = Math.sin(pulse * Math.PI) * 0.52;
          moodHalo.scale.setScalar(0.65 + pulse * 1.05);
          moodHalo.position.y = crystalGroup.position.y - 0.15 + pulse * 0.55;
        } else if (!isFinale && moodProfile.haloMode === 'aurora') {
          moodHaloMat.color.setHex(0x34d399);
          moodHaloMat.opacity = 0.28 + Math.sin(t * 1.3) * 0.1;
          moodHalo.scale.setScalar(1.08 + Math.sin(t * 0.9) * 0.08);
          moodHalo.position.y = 3.85 + Math.sin(t * 0.8) * 0.14;
        } else {
          moodHaloMat.opacity *= 0.9;
        }

        // Delicate Geodesic Sanctuary Dome (calm, airy, responsive to Confidence)
        domeLines.rotation.y = -t * (0.06 + moodProfile.spinSpeed * 0.06);
        domeGlass.rotation.y = domeLines.rotation.y;
        domeLineMat.opacity = 0.24 + (effectiveConfidence / 10) * 0.4;
        domeGlassMat.opacity = 0.03 + (effectiveConfidence / 10) * 0.07;

        // Interlocking Brass Mind Dial Gears (responsive to Clarity + Mood energy)
        const gearSpeedMul = (0.65 + (effectiveClarity / 10) * 0.7) * moodProfile.gearMul;
        brassGearMat.emissiveIntensity = st.activeStage === 2 ? 0.38 : 0.16;
        gears.forEach((g) => {
          g.mesh.rotation.y += dt * g.speed * gearSpeedMul * g.dir;
        });

        // Bioluminescent crystal clusters glow brighter with Clarity
        const bioIntensity = 0.35 + (effectiveClarity / 10) * 0.55 + Math.sin(t * 1.8) * 0.08;
        bioCyanMat.emissiveIntensity = bioIntensity;
        bioAmethystMat.emissiveIntensity = bioIntensity * 0.88;
        mushCapMat.emissiveIntensity = 0.45 + Math.sin(t * 1.4 + 1) * 0.14;

        // Floating Warm Hope Lanterns (orbit speed responds to breezy vs calm moods)
        const visibleLanterns = Math.max(3, Math.min(8, 3 + st.hopesCount + (isFinale ? 2 : 0)));
        const stage4Lift = st.activeStage === 4 ? 0.32 : 0;
        lanternOrbitAngle += dt * moodProfile.lanternSpeed;
        lanternBodyMat.emissiveIntensity = st.activeStage === 4 ? 1.65 : 1.25;
        lanterns.forEach((l, idx) => {
          l.group.visible = idx < visibleLanterns;
          if (l.group.visible) {
            const ang = l.baseAngle + lanternOrbitAngle;
            const r = l.radius + Math.sin(t * 0.6 + l.phase) * 0.15;
            l.group.position.set(
              Math.cos(ang) * r,
              l.baseY + stage4Lift + Math.sin(t * 1.15 + l.phase) * 0.24 + (isFinale ? 0.65 : 0),
              Math.sin(ang) * r
            );
            l.group.rotation.y = -ang;
          }
        });
        lanternWarmLight.position.set(
          Math.cos(lanternOrbitAngle + 0.5) * 3.1,
          2.6 + stage4Lift,
          Math.sin(lanternOrbitAngle + 0.5) * 3.1
        );

        // Soft Organic Billowing Flank Clouds (react strongly to active Mood, Anxiety & Worries)
        const fearPull = Math.min(1.4, st.fearsCount * 0.18 + anxietyRatio * 0.6 + moodProfile.cloudPull * 0.55);
        const cloudRadiusBase = isFinale ? 9.4 : Math.max(4.6, Math.min(8.6, 6.7 - fearPull * 1.2));
        targetCloudTint
          .setHex(moodProfile.cloudTintHex)
          .lerp(new THREE.Color(0x64748b), anxietyRatio * 0.45);
        if (lightningPulse > 0) {
          targetCloudTint.lerp(new THREE.Color(0xe0e7ff), 0.55);
        }
        cloudSpriteMat.color.lerp(targetCloudTint, 0.08);
        const targetCloudOp = isFinale
          ? 0.22
          : Math.max(
              0.2,
              Math.min(
                0.86,
                0.44 +
                  anxietyRatio * 0.24 +
                  moodProfile.cloudOpacityBoost +
                  (st.activeStage === 3 ? 0.08 : 0)
              )
            );
        cloudSpriteMat.opacity += (targetCloudOp - cloudSpriteMat.opacity) * 0.06;

        cloudOrbitAngle += dt * moodProfile.cloudDriftSpeed;
        cloudSprites.forEach((cs) => {
          const arcAngle =
            cs.armSide > 0
              ? -0.85 + cs.tParam * 2.05
              : Math.PI + 0.85 - cs.tParam * 2.05;
          const drift = Math.sin(t * 0.22 + cs.phase) * 0.16;
          const r = cloudRadiusBase + Math.sin(cs.tParam * Math.PI) * 0.85 + drift;
          cs.sprite.position.set(
            Math.cos(arcAngle + cloudOrbitAngle) * r,
            cs.baseY + Math.sin(t * 0.55 + cs.phase) * 0.18,
            Math.sin(arcAngle + cloudOrbitAngle) * r
          );
        });

        // Rain showers driven by EITHER Storm Front mood OR Anxiety >= 6
        const anxietyRain = effectiveAnxiety >= 6 ? ((effectiveAnxiety - 5) / 5) * 0.45 : 0;
        const rainTarget = isFinale ? 0 : Math.max(moodProfile.rainForce, anxietyRain);
        rainMat.opacity += (rainTarget - rainMat.opacity) * 0.08;
        if (rainMat.opacity > 0.01) {
          const fallSpeed = 5.4 + rainTarget * 4.2;
          for (let i = 0; i < RAIN_COUNT; i++) {
            rainPos[i * 3 + 1] -= dt * fallSpeed;
            if (rainPos[i * 3 + 1] < -0.2) rainPos[i * 3 + 1] = 7.4;
          }
          rainGeo.attributes.position.needsUpdate = true;
        }

        // Drifting Starlight / Bioluminescent Motes (color & swirl respond to active Mood!)
        targetMoteColor.setHex(moodProfile.moteHex);
        moteMat.color.lerp(targetMoteColor, 0.06);
        for (let i = 0; i < MOTE_COUNT; i++) {
          motePos[i * 3 + 1] += dt * moodProfile.moteRiseSpeed;
          if (motePos[i * 3 + 1] > 5.4) motePos[i * 3 + 1] = 0.55;
          motePos[i * 3] += Math.sin(t * 0.9 + motePhases[i]) * dt * moodProfile.moteSwirlSpeed;
          motePos[i * 3 + 2] += Math.cos(t * 0.9 + motePhases[i]) * dt * moodProfile.moteSwirlSpeed;
        }
        moteGeo.attributes.position.needsUpdate = true;

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        controls.dispose();
        oceanTex.dispose();
        disposableTexs.forEach((tx) => tx.dispose());
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      };
    },
    []
  );

  if (reducedMotion) {
    const calmness = Math.max(1, 11 - anxietyLevel);
    const mindNodes: TreeNodeItem[] = [
      {
        id: 'mind-confidence',
        meta: 'Signal 1',
        title: `Confidence · ${confidenceLevel}/10`,
        subtitle:
          confidenceLevel >= 7
            ? 'Feeling steady and ready to explore.'
            : 'Growing one small quest at a time.',
        badge: `${confidenceLevel * 10}%`,
        badgeTone: 'emerald',
        dotColor: '#10b981',
      },
      {
        id: 'mind-calmness',
        meta: 'Signal 2',
        title: `Calmness · ${calmness}/10`,
        subtitle: `Stress level is ${anxietyLevel}/10 — take a breath whenever you need.`,
        badge: `${calmness * 10}%`,
        badgeTone: 'cyan',
        dotColor: '#06b6d4',
      },
      {
        id: 'mind-clarity',
        meta: 'Signal 3',
        title: `Clarity · ${clarityLevel}/10`,
        subtitle: 'How clear your future direction feels right now.',
        badge: `${clarityLevel * 10}%`,
        badgeTone: 'teal',
        dotColor: '#14b8a6',
      },
      ...(hopesCount > 0 || fearsCount > 0
        ? [
            {
              id: 'mind-journal',
              meta: 'Reflections',
              title: `${hopesCount} Hopes · ${fearsCount} Worries Recorded`,
              subtitle: 'Shared safely with your mentor to guide your roadmap.',
              badge: `${hopesCount + fearsCount} Notes`,
              badgeTone: 'amber' as const,
              dotColor: '#f59e0b',
            },
          ]
        : []),
    ];

    return (
      <InteractiveTree2D
        rootTitle={`Mindscape Sanctuary · ${selectedMood}`}
        rootSubtitle="2D Emotional Map — updates live as you adjust your sliders"
        rootBadge="2D Tree"
        rootIcon={<HeartPulse className="h-5 w-5" />}
        nodes={mindNodes}
        className="border-0 shadow-none rounded-none"
      />
    );
  }

  return (
    <ThreeCanvasBase
      className={className}
      reducedMotion={reducedMotion}
      onMountScene={handleMount}
    />
  );
};
