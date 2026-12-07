import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass } from 'lucide-react';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

export interface StreetStoryWorld3DProps {
  checkpoint: 1 | 2 | 3 | 4;
  boostKey: number;
  completedCount: number;
  allCompleted: boolean;
  celebratingFinish?: boolean;
  hobbies: string[];
  lovedSubjects: string[];
  hatedSubjects: string[];
  dreamText: string;
  farFetchedLevel: number;
  creators: string[];
  reducedMotion?: boolean;
  className?: string;
}

function makeSkyTexture(isDark: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (isDark) {
    g.addColorStop(0, '#090d1a');
    g.addColorStop(0.55, '#1e1b4b');
    g.addColorStop(0.88, '#312e81');
    g.addColorStop(1, '#1e293b');
  } else {
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(0.52, '#bae6fd');
    g.addColorStop(0.84, '#e0f2fe');
    g.addColorStop(1, '#fef9c3');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  return new THREE.CanvasTexture(c);
}

function makeLabelSprite(text: string, borderColor: string, isDark: boolean): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 80;
  const x = c.getContext('2d')!;
  const t = text.length > 22 ? `${text.slice(0, 21)}…` : text;
  x.font = 'italic 700 28px sans-serif';
  const w = Math.min(280, x.measureText(t).width + 32);

  x.fillStyle = isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.94)';
  x.strokeStyle = borderColor;
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(160 - w / 2 + 14, 14);
  x.lineTo(160 + w / 2 + 14, 14);
  x.lineTo(160 + w / 2 - 14, 66);
  x.lineTo(160 - w / 2 - 14, 66);
  x.closePath();
  x.fill();
  x.stroke();

  x.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(t, 160, 41);

  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    })
  );
  sp.scale.set(4.5, 1.12, 1);
  return sp;
}

export const StreetStoryWorld3D: React.FC<StreetStoryWorld3DProps> = ({
  checkpoint,
  boostKey,
  completedCount,
  allCompleted,
  celebratingFinish = false,
  hobbies,
  lovedSubjects,
  hatedSubjects,
  dreamText,
  farFetchedLevel,
  creators,
  reducedMotion = false,
  className = 'h-full w-full',
}) => {
  const stateRef = useRef({
    checkpoint,
    completedCount,
    allCompleted,
    hobbies,
    lovedSubjects,
    hatedSubjects,
    dreamText,
    farFetchedLevel,
    creators,
  });
  stateRef.current = {
    checkpoint,
    completedCount,
    allCompleted,
    hobbies,
    lovedSubjects,
    hatedSubjects,
    dreamText,
    farFetchedLevel,
    creators,
  };

  const boostRef = useRef(0);
  const victoryRollRef = useRef(0);
  const sparkRequestRef = useRef<'none' | 'mini' | 'grand'>('none');
  const prevAllCompletedRef = useRef(allCompleted);

  useEffect(() => {
    boostRef.current = 1.1;
    sparkRequestRef.current = 'mini';
  }, [checkpoint]);

  useEffect(() => {
    if (boostKey > 0) {
      boostRef.current = 1.3;
      sparkRequestRef.current = 'mini';
    }
  }, [boostKey]);

  useEffect(() => {
    if (allCompleted && !prevAllCompletedRef.current) {
      victoryRollRef.current = 1.0;
      sparkRequestRef.current = 'mini';
    }
    prevAllCompletedRef.current = allCompleted;
  }, [allCompleted]);

  useEffect(() => {
    if (celebratingFinish) {
      victoryRollRef.current = 1.0;
      boostRef.current = 1.8;
      sparkRequestRef.current = 'grand';
    }
  }, [celebratingFinish]);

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
      container: HTMLDivElement;
    }) => {
      const checkDark = () => document.documentElement.classList.contains('dark');
      let isDark = checkDark();

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;

      let skyTex = makeSkyTexture(isDark);
      scene.background = skyTex;
      const fog = new THREE.FogExp2(isDark ? 0x161233 : 0xdbeafe, 0.0055);
      scene.fog = fog;

      camera.fov = 54;
      camera.far = 600;
      camera.position.set(0, 8.6, -18.5);
      camera.updateProjectionMatrix();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.target.set(0, 5.05, -0.5);
      const lockedOrbitDistance = camera.position.distanceTo(controls.target);
      controls.minDistance = lockedOrbitDistance;
      controls.maxDistance = lockedOrbitDistance;

      const hemiLight = new THREE.HemisphereLight(
        isDark ? 0x93c5fd : 0xffffff,
        isDark ? 0x1e293b : 0x166534,
        isDark ? 0.8 : 1.15
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        isDark ? 0xc7d2fe : 0xfffbeb,
        isDark ? 1.1 : 2.1
      );
      sunLight.position.set(45, 75, 30);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      scene.add(sunLight);

      // Rolling Valley Terrain (moving along -Z as jet flies toward +Z)
      const valleyGeo = new THREE.PlaneGeometry(220, 260, 40, 40);
      valleyGeo.rotateX(-Math.PI / 2);
      const posAttr = valleyGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const distFromStream = Math.abs(vx - Math.sin(vz * 0.05) * 6.5);
        const hill =
          Math.max(0, (distFromStream - 8) * 0.18) +
          Math.sin(vx * 0.08 + vz * 0.06) * 0.85;
        posAttr.setY(i, -1.5 + hill);
      }
      valleyGeo.computeVertexNormals();

      const groundMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x14532d : 0x3f7d3a,
        roughness: 0.9,
        flatShading: true,
      });
      const ground = new THREE.Mesh(valleyGeo, groundMat);
      ground.receiveShadow = true;
      ground.position.z = 40;
      scene.add(ground);

      // Winding Sparkling Stream with Water Ripples
      const streamMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x0284c7 : 0x38bdf8,
        emissive: isDark ? 0x0369a1 : 0x0284c7,
        emissiveIntensity: 0.2,
        roughness: 0.15,
        metalness: 0.45,
      });
      const streamSegments: THREE.Mesh[] = [];
      const rippleStrips: THREE.Mesh[] = [];
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.65,
      });
      for (let i = 0; i < 34; i++) {
        const z = -26 + i * 5.8;
        const x = Math.sin(i * 0.42) * 6.5;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.4), streamMat);
        seg.rotation.x = -Math.PI / 2;
        seg.rotation.z = Math.cos(i * 0.42) * 0.3;
        seg.position.set(x, -1.32, z);
        seg.receiveShadow = true;
        scene.add(seg);
        streamSegments.push(seg);

        const rip = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), rippleMat);
        rip.rotation.x = -Math.PI / 2;
        rip.position.set(x + (i % 2 === 0 ? -0.8 : 0.8), -1.28, z);
        scene.add(rip);
        rippleStrips.push(rip);
      }

      // Previous Varied Forest: 3-Tiered Alpine Pines + Rounded Leafy Oaks & Autumn Birches
      const trees: THREE.Group[] = [];
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
      const pineMats = [0x14532d, 0x166534, 0x15803d, 0x1e4d2b].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true })
      );
      const oakMats = [0x4d7c0f, 0x65a30d, 0xca8a04, 0x16a34a].map(
        (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true })
      );

      for (let i = 0; i < 140; i++) {
        const z = -30 + Math.random() * 190;
        const streamX = Math.sin(((z + 26) / 5.8) * 0.42) * 6.5;
        let x = (Math.random() - 0.5) * 110;
        if (Math.abs(x - streamX) < 5.2) {
          x += x >= streamX ? 6.0 : -6.0;
        }
        const hillY = Math.max(0, (Math.abs(x - streamX) - 8) * 0.16);

        const tree = new THREE.Group();
        const scale = 1.0 + Math.random() * 1.45;
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.28, 1.5, 6),
          trunkMat
        );
        trunk.position.y = 0.75;
        trunk.castShadow = true;
        tree.add(trunk);

        if (i % 3 === 0) {
          const oMat = oakMats[i % oakMats.length];
          const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), oMat);
          crown1.position.y = 2.2;
          crown1.castShadow = true;
          tree.add(crown1);
          const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), oMat);
          crown2.position.set(0.5, 1.85, 0.2);
          tree.add(crown2);
        } else {
          const pMat = pineMats[i % pineMats.length];
          const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.0, 7), pMat);
          c1.position.y = 1.9;
          c1.castShadow = true;
          tree.add(c1);
          const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.8, 7), pMat);
          c2.position.y = 2.9;
          tree.add(c2);
          const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.45, 7), pMat);
          c3.position.y = 3.8;
          tree.add(c3);
        }

        tree.scale.setScalar(scale);
        tree.position.set(x, -1.45 + hillY, z);
        scene.add(tree);
        trees.push(tree);
      }

      // Diverse Wildlife (Stags with Antlers, Bears, Foxes, Rabbits)
      const wildlife: { group: THREE.Group; phase: number; kind: string }[] = [];
      const stagMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
      const bearMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
      const foxMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75 });
      const rabbitMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 });
      const antlerMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

      for (let i = 0; i < 16; i++) {
        const z = -15 + i * 11;
        const streamX = Math.sin(((z + 26) / 5.8) * 0.42) * 6.5;
        const side = i % 2 === 0 ? 1 : -1;
        const animal = new THREE.Group();
        const kindIdx = i % 4;
        let kind = 'stag';

        if (kindIdx === 0) {
          kind = 'stag';
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 1.25), stagMat);
          body.position.y = 0.72;
          animal.add(body);
          const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.58, 0.28), stagMat);
          neck.position.set(0, 1.15, 0.45);
          animal.add(neck);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.45), stagMat);
          head.position.set(0, 1.45, 0.58);
          animal.add(head);
          [-0.18, 0.18].forEach((ax) => {
            const antler = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.22), antlerMat);
            antler.position.set(ax, 1.75, 0.5);
            animal.add(antler);
          });
        } else if (kindIdx === 1) {
          kind = 'bear';
          const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 1.5), bearMat);
          body.position.y = 0.65;
          animal.add(body);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.52, 0.6), bearMat);
          head.position.set(0, 0.95, 0.9);
          animal.add(head);
        } else if (kindIdx === 2) {
          kind = 'fox';
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.9), foxMat);
          body.position.y = 0.45;
          animal.add(body);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.38), foxMat);
          head.position.set(0, 0.68, 0.52);
          animal.add(head);
          const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), foxMat);
          tail.rotation.x = -Math.PI / 2.5;
          tail.position.set(0, 0.5, -0.6);
          animal.add(tail);
        } else {
          kind = 'rabbit';
          const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), rabbitMat);
          body.position.y = 0.3;
          animal.add(body);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), rabbitMat);
          head.position.set(0, 0.5, 0.22);
          animal.add(head);
          [-0.08, 0.08].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), rabbitMat);
            ear.position.set(ex, 0.72, 0.2);
            animal.add(ear);
          });
        }

        animal.position.set(streamX + side * (4.5 + (i % 3) * 1.2), -1.35, z);
        animal.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(animal);
        wildlife.push({ group: animal, phase: i * 1.3, kind });
      }

      // Flying Birds (Hawks & White Flocks)
      interface BirdRig {
        group: THREE.Group;
        leftWing: THREE.Mesh;
        rightWing: THREE.Mesh;
        speed: number;
        phase: number;
      }
      const birds: BirdRig[] = [];
      const whiteBirdMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      const hawkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
      const birdWingGeo = new THREE.BoxGeometry(0.95, 0.05, 0.32);

      for (let i = 0; i < 18; i++) {
        const bg = new THREE.Group();
        const isHawk = i % 4 === 0;
        const mat = isHawk ? hawkMat : whiteBirdMat;
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 5), mat);
        body.rotation.x = Math.PI / 2;
        bg.add(body);

        const leftWing = new THREE.Mesh(birdWingGeo, mat);
        leftWing.position.x = -0.45;
        bg.add(leftWing);

        const rightWing = new THREE.Mesh(birdWingGeo, mat);
        rightWing.position.x = 0.45;
        bg.add(rightWing);

        bg.scale.setScalar(isHawk ? 1.4 : 0.95);
        bg.position.set(
          (Math.random() - 0.5) * 44,
          6.5 + Math.random() * 8,
          -20 + Math.random() * 140
        );
        scene.add(bg);
        birds.push({
          group: bg,
          leftWing,
          rightWing,
          speed: 10 + Math.random() * 8,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Fluffy Daytime Clouds
      const clouds: THREE.Group[] = [];
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        transparent: true,
        opacity: isDark ? 0.18 : 0.92,
      });
      for (let i = 0; i < 14; i++) {
        const cg = new THREE.Group();
        [
          [0, 0, 0, 2.4],
          [-1.8, -0.3, 0.2, 1.7],
          [1.9, -0.2, -0.1, 1.9],
        ].forEach(([cx, cy, cz, r]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
          puff.position.set(cx, cy, cz);
          cg.add(puff);
        });
        cg.position.set((Math.random() - 0.5) * 90, 17 + Math.random() * 5, -10 + i * 16);
        scene.add(cg);
        clouds.push(cg);
      }

      // Exact Fixed Eurofighter Typhoon Model (Nose pointing toward +Z)
      const jet = new THREE.Group();
      scene.add(jet);

      const fuselageMat = new THREE.MeshStandardMaterial({
        color: 0x9aa3ad,
        roughness: 0.42,
        metalness: 0.35,
      });
      const darkMetalMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.5,
        metalness: 0.7,
      });
      const canopyMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.15,
        metalness: 0.85,
      });

      const bodyGeo = new THREE.CylinderGeometry(0.62, 0.78, 8.2, 16);
      bodyGeo.rotateX(Math.PI / 2);
      const bodyMesh = new THREE.Mesh(bodyGeo, fuselageMat);
      bodyMesh.castShadow = true;
      jet.add(bodyMesh);

      const noseGeo = new THREE.ConeGeometry(0.62, 3.2, 16);
      noseGeo.rotateX(Math.PI / 2);
      const noseMesh = new THREE.Mesh(noseGeo, fuselageMat);
      noseMesh.position.set(0, 0, 5.7);
      noseMesh.castShadow = true;
      jet.add(noseMesh);

      const canopyGeo = new THREE.SphereGeometry(
        0.52,
        16,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.55
      );
      canopyGeo.scale(0.85, 0.75, 2.5);
      const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
      canopyMesh.position.set(0, 0.48, 2.5);
      jet.add(canopyMesh);

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.6, 0.8);
      wingShape.lineTo(5.4, -2.6);
      wingShape.lineTo(5.4, -3.4);
      wingShape.lineTo(0.6, -3.4);
      wingShape.closePath();

      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      wingGeo.rotateX(Math.PI / 2);

      const rightWing = new THREE.Mesh(wingGeo, fuselageMat);
      rightWing.position.set(0, -0.05, 0.6);
      rightWing.castShadow = true;
      jet.add(rightWing);

      const leftWing = rightWing.clone();
      leftWing.scale.x = -1;
      jet.add(leftWing);

      const canardShape = new THREE.Shape();
      canardShape.moveTo(0.55, 0.6);
      canardShape.lineTo(2.1, -0.4);
      canardShape.lineTo(2.1, -0.9);
      canardShape.lineTo(0.55, -0.9);
      canardShape.closePath();

      const canardGeo = new THREE.ExtrudeGeometry(canardShape, {
        depth: 0.07,
        bevelEnabled: false,
      });
      canardGeo.rotateX(Math.PI / 2);

      const rightCanard = new THREE.Mesh(canardGeo, fuselageMat);
      rightCanard.position.set(0, 0.18, 3.6);
      rightCanard.castShadow = true;
      jet.add(rightCanard);

      const leftCanard = rightCanard.clone();
      leftCanard.scale.x = -1;
      jet.add(leftCanard);

      const finShape = new THREE.Shape();
      finShape.moveTo(0, -2.4);
      finShape.lineTo(0, 2.7);
      finShape.lineTo(-1.3, 2.7);
      finShape.lineTo(-2.3, -2.4);
      finShape.closePath();

      const finGeo = new THREE.ExtrudeGeometry(finShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 1,
      });
      finGeo.rotateY(Math.PI / 2);

      const tailFin = new THREE.Mesh(finGeo, fuselageMat);
      tailFin.position.set(-0.05, 0.5, -1.2);
      tailFin.castShadow = true;
      jet.add(tailFin);

      const nozzleGeo = new THREE.CylinderGeometry(0.36, 0.42, 1.1, 14);
      nozzleGeo.rotateX(Math.PI / 2);
      const flameGeo = new THREE.ConeGeometry(0.3, 1.8, 12);
      flameGeo.rotateX(-Math.PI / 2);
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.82,
      });

      const flames: THREE.Mesh[] = [];
      [-0.38, 0.38].forEach((xPos) => {
        const nozzle = new THREE.Mesh(nozzleGeo, darkMetalMat);
        nozzle.position.set(xPos, -0.05, -4.3);
        jet.add(nozzle);

        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(xPos, -0.05, -5.5);
        jet.add(flame);
        flames.push(flame);
      });

      const machRingMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const machRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.3, 32), machRingMat);
      machRing.position.set(0, 0, -1.5);
      jet.add(machRing);

      jet.position.set(0, 5.2, -0.5);
      jet.scale.setScalar(1.22);

      // 3D Milestone Sparks Particle System (Gold, Cyan, Emerald)
      const SPARK_COUNT = 90;
      const sparkPositions = new Float32Array(SPARK_COUNT * 3);
      const sparkVelocities = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
      const sparkColors = new Float32Array(SPARK_COUNT * 3);
      const sparkPalette = [
        new THREE.Color(0xfbbf24),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0x34d399),
      ];
      for (let i = 0; i < SPARK_COUNT; i++) {
        const col = sparkPalette[i % sparkPalette.length];
        sparkColors[i * 3] = col.r;
        sparkColors[i * 3 + 1] = col.g;
        sparkColors[i * 3 + 2] = col.b;
      }
      const sparkGeo = new THREE.BufferGeometry();
      sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
      sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
      const sparkMat = new THREE.PointsMaterial({
        size: 0.45,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
      scene.add(sparkPoints);
      let sparkLife = 0;
      let activeSparkCount = 0;

      const triggerSparks = (kind: 'mini' | 'grand') => {
        activeSparkCount = kind === 'grand' ? SPARK_COUNT : 32;
        sparkLife = kind === 'grand' ? 1.0 : 0.65;
        const speedScale = kind === 'grand' ? 18 : 10;
        for (let i = 0; i < SPARK_COUNT; i++) {
          if (i < activeSparkCount) {
            sparkPositions[i * 3] = jet.position.x + (Math.random() - 0.5) * 1.4;
            sparkPositions[i * 3 + 1] = jet.position.y + (Math.random() - 0.5) * 0.8;
            sparkPositions[i * 3 + 2] = jet.position.z - 2.5 + (Math.random() - 0.5) * 1.5;
            const theta = Math.random() * Math.PI * 2;
            const phi = (Math.random() - 0.35) * Math.PI;
            const v = (0.4 + Math.random() * 0.8) * speedScale;
            sparkVelocities[i].set(
              Math.cos(theta) * Math.cos(phi) * v,
              Math.sin(phi) * v + 2.5,
              Math.sin(theta) * Math.cos(phi) * v - 4
            );
          } else {
            sparkPositions[i * 3 + 1] = -999;
          }
        }
        sparkGeo.attributes.position.needsUpdate = true;
      };

      // Dynamic 3D Sky Answer Tags & Dream Sky-Banner
      const tagGroup = new THREE.Group();
      scene.add(tagGroup);
      let lastTagSig = '';

      const dreamCanvas = document.createElement('canvas');
      dreamCanvas.width = 512;
      dreamCanvas.height = 200;
      const dCtx = dreamCanvas.getContext('2d')!;
      const dreamTex = new THREE.CanvasTexture(dreamCanvas);
      const dreamSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: dreamTex,
          transparent: true,
          depthWrite: false,
        })
      );
      dreamSprite.scale.set(7.5, 2.9, 1);
      dreamSprite.position.set(-7.5, 7.8, 2);
      scene.add(dreamSprite);

      const syncSkyTags = (darkMode: boolean) => {
        const st = stateRef.current;
        const sig = JSON.stringify({
          cp: st.checkpoint,
          h: st.hobbies,
          l: st.lovedSubjects,
          d: st.hatedSubjects,
          c: st.creators,
          dr: st.dreamText,
          dk: darkMode,
        });
        if (sig === lastTagSig) return;
        lastTagSig = sig;

        while (tagGroup.children.length > 0) {
          const child = tagGroup.children[0] as THREE.Sprite;
          child.material.map?.dispose();
          child.material.dispose();
          tagGroup.remove(child);
        }

        let activeItems: { text: string; color: string }[] = [];
        if (st.checkpoint === 1) {
          activeItems = st.hobbies.map((text) => ({ text, color: '#dc2626' }));
        } else if (st.checkpoint === 2) {
          activeItems = [
            ...st.lovedSubjects.map((text) => ({ text: `♥ ${text}`, color: '#059669' })),
            ...st.hatedSubjects.map((text) => ({ text: `⚡ ${text}`, color: '#d97706' })),
          ];
        } else if (st.checkpoint === 4) {
          activeItems = st.creators.map((text) => ({ text, color: '#059669' }));
        }

        activeItems.slice(0, 6).forEach((item, i) => {
          const sp = makeLabelSprite(item.text, item.color, darkMode);
          const side = i % 2 === 0 ? -1 : 1;
          const row = Math.floor(i / 2);
          sp.position.set(side * 8.2, 8.8 - row * 1.45, 2.5);
          tagGroup.add(sp);
        });

        const dt = st.dreamText.trim();
        dCtx.clearRect(0, 0, 512, 200);
        dreamSprite.visible = st.checkpoint === 3 && Boolean(dt);
        if (dreamSprite.visible) {
          dCtx.fillStyle = darkMode ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)';
          dCtx.strokeStyle = '#d97706';
          dCtx.lineWidth = 6;
          dCtx.beginPath();
          dCtx.moveTo(22, 10);
          dCtx.lineTo(500, 10);
          dCtx.lineTo(482, 174);
          dCtx.lineTo(10, 174);
          dCtx.closePath();
          dCtx.fill();
          dCtx.stroke();

          dCtx.fillStyle = darkMode ? '#fef3c7' : '#0f172a';
          dCtx.font = 'italic 700 26px sans-serif';
          dCtx.textAlign = 'center';
          dCtx.textBaseline = 'middle';
          const words = dt.split(/\s+/);
          const lines: string[] = [];
          let line = '';
          words.forEach((w) => {
            if (line && dCtx.measureText(`${line} ${w}`).width > 420) {
              lines.push(line);
              line = w;
            } else {
              line = line ? `${line} ${w}` : w;
            }
          });
          lines.push(line);
          lines.slice(0, 3).forEach((ln, i) => {
            dCtx.fillText(ln, 256, 92 + (i - (Math.min(lines.length, 3) - 1) / 2) * 34);
          });
        }
        dreamTex.needsUpdate = true;
      };

      const applyTheme = (darkMode: boolean) => {
        isDark = darkMode;
        skyTex.dispose();
        skyTex = makeSkyTexture(darkMode);
        scene.background = skyTex;
        fog.color.setHex(darkMode ? 0x161233 : 0xdbeafe);
        hemiLight.color.setHex(darkMode ? 0x93c5fd : 0xffffff);
        hemiLight.groundColor.setHex(darkMode ? 0x1e293b : 0x166534);
        hemiLight.intensity = darkMode ? 0.8 : 1.15;
        sunLight.color.setHex(darkMode ? 0xc7d2fe : 0xfffbeb);
        sunLight.intensity = darkMode ? 1.1 : 2.1;
        groundMat.color.setHex(darkMode ? 0x14532d : 0x3f7d3a);
        streamMat.color.setHex(darkMode ? 0x0284c7 : 0x38bdf8);
        cloudMat.opacity = darkMode ? 0.18 : 0.92;
        syncSkyTags(darkMode);
      };

      const observer = new MutationObserver(() => {
        const nextDark = checkDark();
        if (nextDark !== isDark) applyTheme(nextDark);
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });

      // Smooth Mouse-Hover Steering & Camera Parallax
      const mouse = { x: 0, y: 0 };
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        mouse.x = (e.clientX - rect.left) / rect.width - 0.5;
        mouse.y = (e.clientY - rect.top) / rect.height - 0.5;
      };
      container.addEventListener('pointermove', onPointerMove);

      syncSkyTags(isDark);

      const clock = new THREE.Clock();
      let frameId = 0;

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();
        const st = stateRef.current;

        syncSkyTags(isDark);

        boostRef.current = Math.max(0, boostRef.current - dt * 1.1);
        const revFactor = st.checkpoint === 3 ? st.farFetchedLevel / 10 : 0.2;

        // Progressive speed increase per completed step!
        const speed = 22 + st.completedCount * 12 + boostRef.current * 24 + revFactor * 10;

        // Scroll Forest, Stream, Wildlife & Clouds (moving toward -Z as jet flies toward +Z)
        trees.forEach((tr) => {
          tr.position.z -= speed * dt;
          if (tr.position.z < -30) tr.position.z += 190;
        });

        streamSegments.forEach((seg, idx) => {
          seg.position.z -= speed * dt;
          rippleStrips[idx].position.z -= speed * dt;
          if (seg.position.z < -26) {
            seg.position.z += 34 * 5.8;
            rippleStrips[idx].position.z = seg.position.z;
          }
        });

        wildlife.forEach((w) => {
          w.group.position.z -= speed * dt;
          if (w.kind === 'rabbit') {
            w.group.position.y = -1.35 + Math.abs(Math.sin(elapsed * 6 + w.phase)) * 0.35;
          } else {
            w.group.position.y = -1.35 + Math.abs(Math.sin(elapsed * 3 + w.phase)) * 0.08;
          }
          if (w.group.position.z < -26) w.group.position.z += 176;
        });

        clouds.forEach((c) => {
          c.position.z -= speed * 0.32 * dt;
          if (c.position.z < -30) c.position.z += 224;
        });

        birds.forEach((b) => {
          b.group.position.z -= (speed * 0.45 + b.speed * 0.3) * dt;
          b.group.position.x += Math.sin(elapsed * 0.8 + b.phase) * 0.02;
          const flap = Math.sin(elapsed * 11 + b.phase) * 0.55;
          b.leftWing.rotation.z = flap;
          b.rightWing.rotation.z = -flap;
          if (b.group.position.z < -30) {
            b.group.position.z = 120;
            b.group.position.x = (Math.random() - 0.5) * 44;
          }
        });

        // Milestone Sparks Burst & Update
        if (sparkRequestRef.current !== 'none') {
          triggerSparks(sparkRequestRef.current);
          sparkRequestRef.current = 'none';
        }
        if (sparkLife > 0) {
          sparkLife = Math.max(0, sparkLife - dt * 0.55);
          sparkMat.opacity = Math.min(1, sparkLife * 1.4);
          for (let i = 0; i < activeSparkCount; i++) {
            sparkVelocities[i].y -= 6.5 * dt;
            sparkPositions[i * 3] += sparkVelocities[i].x * dt;
            sparkPositions[i * 3 + 1] += sparkVelocities[i].y * dt;
            sparkPositions[i * 3 + 2] += sparkVelocities[i].z * dt;
          }
          sparkGeo.attributes.position.needsUpdate = true;
        } else {
          sparkMat.opacity = 0;
        }

        // Completion Barrel Roll + Mach Ring
        let rollAngle = 0;
        if (victoryRollRef.current > 0) {
          victoryRollRef.current = Math.max(0, victoryRollRef.current - dt * 0.55);
          const progress = 1 - victoryRollRef.current;
          rollAngle = progress * Math.PI * 2;
          machRingMat.opacity = Math.sin(progress * Math.PI) * 0.85;
          machRing.scale.setScalar(1 + progress * 3.5);
        } else {
          machRingMat.opacity = 0;
        }

        // Smooth Mouse-Hover Steering & Banking around the Jet
        const targetX = -mouse.x * 3.8 + Math.sin(elapsed * 0.9) * 0.45;
        const targetY = 5.2 - mouse.y * 1.4 + Math.sin(elapsed * 1.3) * 0.28;
        jet.position.x = THREE.MathUtils.lerp(jet.position.x, targetX, 0.07);
        jet.position.y = THREE.MathUtils.lerp(jet.position.y, targetY, 0.07);

        const targetBank = -(targetX - jet.position.x) * 0.45 + Math.sin(elapsed * 0.9) * 0.12;
        const targetPitch = (targetY - jet.position.y) * 0.2;
        jet.rotation.z =
          rollAngle + THREE.MathUtils.lerp(jet.rotation.z - rollAngle, targetBank, 0.08);
        jet.rotation.x = THREE.MathUtils.lerp(jet.rotation.x, targetPitch, 0.08);

        const plumeBoost = 0.85 + st.completedCount * 0.18 + boostRef.current * 0.7;
        flames.forEach((flame, idx) => {
          const s = plumeBoost + Math.sin(elapsed * 35 + idx * 2) * 0.2;
          flame.scale.set(1, 1, s);
        });

        // Smooth OrbitControls anchored to the jet (locked orbit radius prevents shrinking)
        controls.target.set(
          jet.position.x * 0.35,
          jet.position.y - 0.15,
          jet.position.z
        );
        controls.update();

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        container.removeEventListener('pointermove', onPointerMove);
        controls.dispose();
        skyTex.dispose();
        dreamTex.dispose();
      };
    },
    []
  );

  if (reducedMotion) {
    const storyNodes: TreeNodeItem[] = [
      {
        id: 'story-hobbies',
        meta: 'Checkpoint 1',
        title: 'Hobbies & Sparks',
        subtitle:
          hobbies.length > 0
            ? 'Activities that give you energy.'
            : 'Add your favorite hobbies below.',
        badge: `${hobbies.length} added`,
        badgeTone: hobbies.length > 0 ? 'emerald' : 'slate',
        dotColor: checkpoint === 1 ? '#14b8a6' : '#10b981',
        chips: hobbies.slice(0, 6),
        highlighted: checkpoint === 1,
      },
      {
        id: 'story-subjects',
        meta: 'Checkpoint 2',
        title: 'School Subjects',
        subtitle: `${lovedSubjects.length} loved · ${hatedSubjects.length} challenging`,
        badge: lovedSubjects.length > 0 ? 'Mapped' : 'Up Next',
        badgeTone: lovedSubjects.length > 0 ? 'cyan' : 'slate',
        dotColor: checkpoint === 2 ? '#14b8a6' : '#06b6d4',
        chips: lovedSubjects.slice(0, 6),
        highlighted: checkpoint === 2,
      },
      {
        id: 'story-dream',
        meta: 'Checkpoint 3',
        title: 'Wildest Dream',
        subtitle: dreamText.trim()
          ? dreamText.trim()
          : 'Share a bold future dream below.',
        badge: dreamText.trim() ? 'Dream Set' : 'Open',
        badgeTone: dreamText.trim() ? 'amber' : 'slate',
        dotColor: checkpoint === 3 ? '#14b8a6' : '#f59e0b',
        highlighted: checkpoint === 3,
      },
      {
        id: 'story-creators',
        meta: 'Checkpoint 4',
        title: 'Role Models & Creators',
        subtitle:
          creators.length > 0
            ? 'People whose work inspires your path.'
            : 'Add people you admire below.',
        badge: `${creators.length} listed`,
        badgeTone: creators.length > 0 ? 'teal' : 'slate',
        dotColor: checkpoint === 4 ? '#14b8a6' : '#8b5cf6',
        chips: creators.slice(0, 5),
        highlighted: checkpoint === 4,
      },
    ];

    return (
      <InteractiveTree2D
        rootTitle={`Sky Quest Story Tree · Checkpoint ${checkpoint}/4`}
        rootSubtitle="2D Story Map — adapts live as you fill in your story"
        rootBadge={`${completedCount}/4 Complete`}
        rootIcon={<Compass className="h-5 w-5" />}
        nodes={storyNodes}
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
