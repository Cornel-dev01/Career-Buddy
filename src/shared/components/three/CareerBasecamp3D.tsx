import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Compass } from 'lucide-react';
import { CareerPossibilityReport } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';
import { InteractiveTree2D, TreeNodeItem } from '../InteractiveTree2D';

interface CareerBasecamp3DProps {
  reports: CareerPossibilityReport[];
  activeReportId?: string;
  onSelectReport: (reportId: string) => void;
  reducedMotion?: boolean;
}

function makeBannerSprite(
  title: string,
  matchScore: number,
  isSelected: boolean,
  isDark: boolean
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 380;
  c.height = 104;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isDark ? 'rgba(20, 26, 33, 0.92)' : 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = isSelected ? '#f59e0b' : '#0f766e';
  ctx.lineWidth = isSelected ? 6 : 4;

  ctx.beginPath();
  ctx.roundRect(10, 10, 360, 84, 18);
  ctx.fill();
  ctx.stroke();

  const shortTitle = title.length > 23 ? `${title.slice(0, 22)}…` : title;
  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(shortTitle, 190, 44);

  ctx.fillStyle = isSelected ? '#d97706' : '#059669';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(
    isSelected ? `★ ${matchScore}% Great Fit · Picked` : `${matchScore}% Great Fit`,
    190,
    76
  );

  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    })
  );
  sp.scale.set(5.6, 1.54, 1);
  return sp;
}

export const CareerBasecamp3D: React.FC<CareerBasecamp3DProps> = ({
  reports,
  activeReportId,
  onSelectReport,
  reducedMotion = false,
}) => {
  const [hoveredReport, setHoveredReport] = useState<CareerPossibilityReport | null>(null);
  const onSelectRef = useRef(onSelectReport);
  onSelectRef.current = onSelectReport;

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

      // 1. Scene, Top-Side Isometric Camera, Renderer
      const dayBg = new THREE.Color(0xdce5ec);
      const nightBg = new THREE.Color(0x111827);
      scene.background = (isDark ? nightBg : dayBg).clone();
      const fog = new THREE.Fog(isDark ? 0x111827 : 0xdce5ec, 65, 145);
      scene.fog = fog;

      camera.fov = 42;
      camera.far = 250;
      camera.position.set(21, 17, 21);
      camera.updateProjectionMatrix();

      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enableZoom = false;
      controls.target.set(0, 1.5, 0);
      controls.maxPolarAngle = Math.PI * 0.48;

      // 2. Lighting
      const hemiLight = new THREE.HemisphereLight(
        isDark ? 0x93c5fd : 0xfff8eb,
        isDark ? 0x1e293b : 0x4b5e43,
        isDark ? 0.65 : 0.85
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        isDark ? 0xc7d2fe : 0xfff3d6,
        isDark ? 1.15 : 2.3
      );
      sunLight.position.set(28, 44, 20);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 110;
      const shadowBound = 28;
      sunLight.shadow.camera.left = -shadowBound;
      sunLight.shadow.camera.right = shadowBound;
      sunLight.shadow.camera.top = shadowBound;
      sunLight.shadow.camera.bottom = -shadowBound;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // 3. Shared Materials
      const materials = {
        grass: new THREE.MeshStandardMaterial({ color: 0x5c7a47, roughness: 0.92 }),
        earth: new THREE.MeshStandardMaterial({ color: 0x4e4338, roughness: 0.95 }),
        gravel: new THREE.MeshStandardMaterial({ color: 0xc9c3b8, roughness: 0.9 }),
        stone: new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.85 }),
        darkWood: new THREE.MeshStandardMaterial({ color: 0x3b271c, roughness: 0.78 }),
        warmWood: new THREE.MeshStandardMaterial({ color: 0x8c5a32, roughness: 0.72 }),
        plaster: new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.85 }),
        shoji: new THREE.MeshStandardMaterial({
          color: 0xfff8e7,
          emissive: 0xffb74d,
          emissiveIntensity: isDark ? 0.65 : 0.16,
          roughness: 0.65,
        }),
        roofTile: new THREE.MeshStandardMaterial({
          color: 0x283038,
          roughness: 0.55,
          metalness: 0.2,
        }),
        thatchRoof: new THREE.MeshStandardMaterial({
          color: 0x6b533b,
          roughness: 0.92,
        }),
        roofTrim: new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.6 }),
        water: new THREE.MeshStandardMaterial({
          color: 0x2d6e7e,
          roughness: 0.15,
          metalness: 0.35,
        }),
        vermilion: new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.5 }),
        foliageDark: new THREE.MeshStandardMaterial({
          color: 0x2e4f2f,
          roughness: 0.85,
          flatShading: true,
        }),
        foliageLight: new THREE.MeshStandardMaterial({
          color: 0x4c7c3e,
          roughness: 0.85,
          flatShading: true,
        }),
        bamboo: new THREE.MeshStandardMaterial({ color: 0x6e9e44, roughness: 0.6 }),
      };

      // 4. Expanded Wide Diorama & Seamless Surrounding Meadow (No Empty White Space)
      const diorama = new THREE.Group();
      scene.add(diorama);

      const meadowMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x16241b : 0x7a9964,
        roughness: 0.95,
      });
      const meadow = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), meadowMat);
      meadow.rotation.x = -Math.PI / 2;
      meadow.position.y = -1.25;
      meadow.receiveShadow = true;
      scene.add(meadow);

      const baseBox = new THREE.Mesh(
        new THREE.BoxGeometry(68, 1.2, 54),
        materials.earth
      );
      baseBox.position.y = -0.6;
      baseBox.receiveShadow = true;
      diorama.add(baseBox);

      const grassTop = new THREE.Mesh(
        new THREE.BoxGeometry(67.4, 0.15, 53.4),
        materials.grass
      );
      grassTop.position.y = 0.05;
      grassTop.receiveShadow = true;
      diorama.add(grassTop);

      function addPath(x: number, z: number, w: number, d: number, rotY = 0) {
        const path = new THREE.Mesh(
          new THREE.BoxGeometry(w, 0.06, d),
          materials.gravel
        );
        path.position.set(x, 0.14, z);
        path.rotation.y = rotY;
        path.receiveShadow = true;
        diorama.add(path);
      }

      addPath(0, 0, 24, 2.4);
      addPath(0, -1, 2.4, 24);
      addPath(-8, 6, 8, 2.0, 0.25);
      addPath(8.5, 5.5, 7, 2.0, -0.3);

      // 5. Procedural Japanese House Builder
      function createCurvedRoof(
        width: number,
        depth: number,
        height: number,
        roofMat: THREE.Material
      ) {
        const roofGroup = new THREE.Group();
        const halfW = width * 0.5;
        const shape = new THREE.Shape();
        shape.moveTo(-halfW, 0);
        shape.quadraticCurveTo(-halfW * 0.42, height * 0.35, 0, height);
        shape.quadraticCurveTo(halfW * 0.42, height * 0.35, halfW, 0);
        shape.lineTo(halfW, -0.18);
        shape.quadraticCurveTo(
          halfW * 0.42,
          height * 0.35 - 0.18,
          0,
          height - 0.18
        );
        shape.quadraticCurveTo(
          -halfW * 0.42,
          height * 0.35 - 0.18,
          -halfW,
          -0.18
        );
        shape.closePath();

        const roofGeo = new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.08,
          bevelSize: 0.06,
          bevelSegments: 2,
          curveSegments: 14,
        });
        roofGeo.translate(0, 0, -depth * 0.5);

        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofGroup.add(roofMesh);

        const ridge = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.24, depth + 0.35),
          materials.roofTrim
        );
        ridge.position.set(0, height + 0.06, 0);
        ridge.castShadow = true;
        roofGroup.add(ridge);

        [-depth * 0.5 - 0.15, depth * 0.5 + 0.15].forEach((zPos) => {
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(0.38, 0.36, 0.22),
            materials.roofTrim
          );
          cap.position.set(0, height + 0.1, zPos);
          roofGroup.add(cap);
        });

        const ribCount = Math.floor(depth / 0.45);
        for (let i = 0; i <= ribCount; i++) {
          const z = -depth * 0.5 + (i / ribCount) * depth;
          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(width * 0.96, 0.06, 0.08),
            roofMat
          );
          rib.position.set(0, height * 0.42, z);
          roofGroup.add(rib);
        }

        return roofGroup;
      }

      function createJapaneseHouse(options: {
        width?: number;
        depth?: number;
        wallHeight?: number;
        roofHeight?: number;
        twoStory?: boolean;
        useThatch?: boolean;
        hasWing?: boolean;
      }) {
        const {
          width = 5.4,
          depth = 4.2,
          wallHeight = 2.2,
          roofHeight = 1.65,
          twoStory = false,
          useThatch = false,
          hasWing = false,
        } = options;

        const house = new THREE.Group();
        const roofMat = useThatch ? materials.thatchRoof : materials.roofTile;

        const foundation = new THREE.Mesh(
          new THREE.BoxGeometry(width + 0.7, 0.38, depth + 0.7),
          materials.stone
        );
        foundation.position.y = 0.19;
        foundation.castShadow = true;
        foundation.receiveShadow = true;
        house.add(foundation);

        const engawa = new THREE.Mesh(
          new THREE.BoxGeometry(width + 1.15, 0.14, depth + 1.15),
          materials.warmWood
        );
        engawa.position.y = 0.42;
        engawa.castShadow = true;
        engawa.receiveShadow = true;
        house.add(engawa);

        const wallCore = new THREE.Mesh(
          new THREE.BoxGeometry(width, wallHeight, depth),
          materials.plaster
        );
        wallCore.position.y = 0.48 + wallHeight * 0.5;
        wallCore.castShadow = true;
        wallCore.receiveShadow = true;
        house.add(wallCore);

        const shojiFront = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.76, wallHeight * 0.78, depth + 0.05),
          materials.shoji
        );
        shojiFront.position.y = 0.48 + wallHeight * 0.46;
        house.add(shojiFront);

        [
          [-width * 0.5, -depth * 0.5],
          [width * 0.5, -depth * 0.5],
          [-width * 0.5, depth * 0.5],
          [width * 0.5, depth * 0.5],
          [0, depth * 0.5],
          [0, -depth * 0.5],
        ].forEach(([px, pz]) => {
          const pillar = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, wallHeight + 0.08, 0.18),
            materials.darkWood
          );
          pillar.position.set(px, 0.48 + wallHeight * 0.5, pz);
          pillar.castShadow = true;
          house.add(pillar);
        });

        [
          [-width * 0.5 - 0.45, depth * 0.5 + 0.45],
          [width * 0.5 + 0.45, depth * 0.5 + 0.45],
          [-width * 0.5 - 0.45, -depth * 0.5 - 0.45],
          [width * 0.5 + 0.45, -depth * 0.5 - 0.45],
        ].forEach(([px, pz]) => {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07, 0.07, wallHeight, 8),
            materials.darkWood
          );
          post.position.set(px, 0.48 + wallHeight * 0.5, pz);
          post.castShadow = true;
          house.add(post);
        });

        const topY = 0.48 + wallHeight;

        if (twoStory) {
          const skirtRoof = createCurvedRoof(width + 1.8, depth + 1.8, 0.75, roofMat);
          skirtRoof.position.y = topY - 0.1;
          house.add(skirtRoof);

          const w2 = width * 0.68;
          const d2 = depth * 0.68;
          const h2 = wallHeight * 0.82;

          const upperWalls = new THREE.Mesh(
            new THREE.BoxGeometry(w2, h2, d2),
            materials.plaster
          );
          upperWalls.position.y = topY + 0.35 + h2 * 0.5;
          upperWalls.castShadow = true;
          house.add(upperWalls);

          const upperShoji = new THREE.Mesh(
            new THREE.BoxGeometry(w2 * 0.72, h2 * 0.7, d2 + 0.05),
            materials.shoji
          );
          upperShoji.position.y = topY + 0.35 + h2 * 0.48;
          house.add(upperShoji);

          const mainRoof = createCurvedRoof(
            w2 + 1.7,
            d2 + 1.7,
            roofHeight * 0.9,
            roofMat
          );
          mainRoof.position.y = topY + 0.35 + h2;
          house.add(mainRoof);
        } else {
          const mainRoof = createCurvedRoof(
            width + 1.8,
            depth + 1.8,
            roofHeight,
            roofMat
          );
          mainRoof.position.y = topY;
          house.add(mainRoof);
        }

        if (hasWing) {
          const wingW = width * 0.55;
          const wingD = depth * 0.62;
          const wingH = wallHeight * 0.88;
          const wingGroup = new THREE.Group();

          const wingBase = new THREE.Mesh(
            new THREE.BoxGeometry(wingW + 0.5, 0.38, wingD + 0.5),
            materials.stone
          );
          wingBase.position.y = 0.19;
          wingGroup.add(wingBase);

          const wingWall = new THREE.Mesh(
            new THREE.BoxGeometry(wingW, wingH, wingD),
            materials.plaster
          );
          wingWall.position.y = 0.45 + wingH * 0.5;
          wingWall.castShadow = true;
          wingGroup.add(wingWall);

          const wingRoof = createCurvedRoof(
            wingW + 1.3,
            wingD + 1.3,
            roofHeight * 0.75,
            roofMat
          );
          wingRoof.position.y = 0.45 + wingH;
          wingRoof.rotation.y = Math.PI * 0.5;
          wingGroup.add(wingRoof);

          wingGroup.position.set(width * 0.55, 0, depth * 0.35);
          house.add(wingGroup);
        }

        return house;
      }

      // 6. Place 6 Japanese Houses (First 4 are interactive Career Quest Houses!)
      const houseConfigs = [
        {
          x: 0,
          z: -1.5,
          rot: 0,
          opts: { width: 6.4, depth: 5.0, twoStory: true, hasWing: true },
        },
        {
          x: -10.5,
          z: -10.5,
          rot: Math.PI * 0.25,
          opts: { width: 5.0, depth: 4.0, useThatch: true },
        },
        {
          x: -11.5,
          z: 2.0,
          rot: Math.PI * 0.5,
          opts: { width: 5.6, depth: 4.2, twoStory: false },
        },
        {
          x: 11.5,
          z: 2.5,
          rot: -Math.PI * 0.5,
          opts: { width: 5.2, depth: 4.0, hasWing: true },
        },
        {
          x: 10.5,
          z: -10.0,
          rot: -Math.PI * 0.2,
          opts: { width: 5.4, depth: 4.2, useThatch: true },
        },
        {
          x: 8.5,
          z: 12.0,
          rot: Math.PI * 0.12,
          opts: { width: 4.8, depth: 3.8, twoStory: false },
        },
      ];

      const clickableMeshes: THREE.Object3D[] = [];
      const selectionRings: THREE.Mesh[] = [];

      houseConfigs.forEach(({ x, z, rot, opts }, idx) => {
        const h = createJapaneseHouse(opts);
        h.position.set(x, 0.1, z);
        h.rotation.y = rot;
        diorama.add(h);

        const rep = reports[idx];
        if (rep) {
          const isSelected = rep.id === activeReportId || rep.isSelectedPath;

          h.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.userData = { report: rep };
              clickableMeshes.push(obj);
            }
          });

          const banner = makeBannerSprite(rep.title, rep.matchScore, isSelected, isDark);
          banner.position.set(x, opts.twoStory ? 7.8 : 5.6, z);
          diorama.add(banner);

          if (isSelected) {
            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(4.4, 0.1, 8, 36),
              new THREE.MeshBasicMaterial({
                color: 0xf59e0b,
                transparent: true,
                opacity: 0.85,
              })
            );
            ring.rotation.x = Math.PI / 2;
            ring.position.set(x, 0.2, z);
            diorama.add(ring);
            selectionRings.push(ring);
          }
        }
      });

      // 7. Koi Pond, Wooden Bridge, Torii Gate & Lanterns
      const pondGroup = new THREE.Group();
      pondGroup.position.set(-4.5, 0.12, 12.5);
      diorama.add(pondGroup);

      const pondWater = new THREE.Mesh(
        new THREE.CylinderGeometry(3.6, 3.3, 0.12, 24),
        materials.water
      );
      pondWater.scale.set(1.35, 1, 0.85);
      pondWater.receiveShadow = true;
      pondGroup.add(pondWater);

      // Animated Water Ripple Rings
      const pondRipples: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
      for (let i = 0; i < 3; i++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.54, 24), rMat);
        rMesh.rotation.x = -Math.PI / 2;
        rMesh.position.set(-1.2 + i * 1.1, 0.08, (i % 2 === 0 ? -0.5 : 0.6));
        pondGroup.add(rMesh);
        pondRipples.push({ mesh: rMesh, mat: rMat, phase: i * 0.33 });
      }

      // Swimming Koi Fish in Pond
      const koiList: { group: THREE.Group; phase: number; radiusX: number; radiusZ: number }[] = [];
      const koiColors = [0xea580c, 0xf8fafc, 0xf59e0b];
      for (let i = 0; i < 3; i++) {
        const kg = new THREE.Group();
        const kMat = new THREE.MeshStandardMaterial({ color: koiColors[i], roughness: 0.4 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kMat);
        body.scale.set(0.65, 0.55, 1.8);
        kg.add(body);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), kMat);
        tail.rotation.x = Math.PI / 2;
        tail.position.z = -0.3;
        kg.add(tail);
        kg.position.y = 0.07;
        pondGroup.add(kg);
        koiList.push({
          group: kg,
          phase: i * 2.1,
          radiusX: 2.2 + i * 0.55,
          radiusZ: 1.2 + i * 0.3,
        });
      }

      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2;
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.12, 0),
          materials.stone
        );
        rock.position.set(Math.cos(angle) * 4.7, 0.16, Math.sin(angle) * 2.95);
        rock.rotation.set(i, i * 0.7, 0);
        rock.castShadow = true;
        pondGroup.add(rock);
      }

      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.14, 3.6),
        materials.warmWood
      );
      bridge.position.set(1.2, 0.25, 0);
      bridge.castShadow = true;
      pondGroup.add(bridge);

      const torii = new THREE.Group();
      [-1.1, 1.1].forEach((x) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.16, 3.1, 10),
          materials.vermilion
        );
        post.position.set(x, 1.55, 0);
        post.castShadow = true;
        torii.add(post);
      });
      const kasagi = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.22, 0.34),
        materials.vermilion
      );
      kasagi.position.y = 3.05;
      kasagi.castShadow = true;
      torii.add(kasagi);
      const nuki = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.15, 0.2),
        materials.vermilion
      );
      nuki.position.y = 2.45;
      torii.add(nuki);
      torii.position.set(0, 0.1, 10.5);
      diorama.add(torii);

      function createLantern(lx: number, lz: number) {
        const lantern = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.3, 0.9, 6),
          materials.stone
        );
        base.position.y = 0.45;
        lantern.add(base);
        const lightBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.34, 0.36),
          materials.shoji
        );
        lightBox.position.y = 1.05;
        lantern.add(lightBox);
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.32, 6),
          materials.stone
        );
        cap.position.y = 1.36;
        lantern.add(cap);
        lantern.position.set(lx, 0.1, lz);
        lantern.castShadow = true;
        diorama.add(lantern);
      }

      createLantern(-2.2, 7.2);
      createLantern(2.2, 7.2);
      createLantern(-4.5, -5.5);

      // 8. Cedar Trees & Bamboo Groves
      function createCedarTree(tx: number, tz: number, scale = 1) {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.22, 1.5, 6),
          materials.darkWood
        );
        trunk.position.y = 0.75;
        trunk.castShadow = true;
        tree.add(trunk);
        [1.8, 2.7, 3.5].forEach((y, idx) => {
          const radii = [1.25, 0.95, 0.65];
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(radii[idx], 1.7, 7),
            idx % 2 === 0 ? materials.foliageDark : materials.foliageLight
          );
          cone.position.y = y;
          cone.castShadow = true;
          cone.receiveShadow = true;
          tree.add(cone);
        });
        tree.position.set(tx, 0.1, tz);
        tree.scale.setScalar(scale);
        diorama.add(tree);
      }

      [
        [-16.5, -15.5, 1.25],
        [-14.0, -16.8, 1.05],
        [-17.2, -11.5, 1.15],
        [-17.0, -4.5, 1.3],
        [-16.8, 8.5, 1.1],
        [-15.5, 14.5, 1.2],
        [-11.5, 16.5, 0.95],
        [15.8, -15.5, 1.25],
        [17.0, -11.0, 1.05],
        [16.8, -4.0, 1.2],
        [16.5, 9.5, 1.15],
        [15.0, 15.8, 1.3],
        [-3.5, -16.5, 1.1],
        [3.5, -16.2, 1.25],
        [-24.5, -18.0, 1.4],
        [-26.0, -6.0, 1.3],
        [-25.0, 8.0, 1.35],
        [-22.0, 19.0, 1.2],
        [24.5, -17.0, 1.35],
        [26.5, -4.0, 1.4],
        [25.0, 10.0, 1.25],
        [22.0, 19.5, 1.3],
        [-8.0, -22.0, 1.3],
        [8.0, -21.5, 1.35],
      ].forEach(([tx, tz, ts]) => createCedarTree(tx, tz, ts));

      for (let i = 0; i < 24; i++) {
        const bx = 14.5 + (Math.random() - 0.5) * 4.5;
        const bz = -1.5 + (Math.random() - 0.5) * 6.5;
        const h = 3.2 + Math.random() * 2.2;
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.06, h, 5),
          materials.bamboo
        );
        stalk.position.set(bx, 0.1 + h * 0.5, bz);
        stalk.rotation.z = (Math.random() - 0.5) * 0.08;
        stalk.castShadow = true;
        diorama.add(stalk);
      }

      // Raycasting for Click & Hover on Career Houses
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const rep = hits[0].object.userData.report as CareerPossibilityReport;
          container.style.cursor = 'pointer';
          setHoveredReport(rep);
        } else {
          container.style.cursor = 'grab';
          setHoveredReport(null);
        }
      };

      const onClick = (e: MouseEvent) => {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const rep = hits[0].object.userData.report as CareerPossibilityReport;
          onSelectRef.current(rep.id);
        }
      };

      container.addEventListener('pointerdown', onPointerDown);
      container.addEventListener('pointermove', onPointerMove);
      container.addEventListener('click', onClick);

      const observer = new MutationObserver(() => {
        isDark = checkDark();
        const bg = isDark ? nightBg : dayBg;
        scene.background = bg.clone();
        fog.color.copy(bg);
        meadowMat.color.setHex(isDark ? 0x16241b : 0x7a9964);
        materials.shoji.emissiveIntensity = isDark ? 0.65 : 0.16;
        sunLight.intensity = isDark ? 1.15 : 2.3;
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });

      let frameId = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        selectionRings.forEach((r, idx) => {
          const s = 1 + Math.sin(t * 2.5 + idx) * 0.03;
          r.scale.set(s, s, 1);
        });

        // Animate Pond Water Ripples & Swimming Koi
        pondWater.position.y = Math.sin(t * 1.8) * 0.015;
        pondRipples.forEach((r) => {
          const cycle = (t * 0.35 + r.phase) % 1;
          const s = 0.5 + cycle * 3.2;
          r.mesh.scale.set(s, s, 1);
          r.mat.opacity = (1 - cycle) * 0.45;
        });

        koiList.forEach((k) => {
          const ang = t * 0.65 + k.phase;
          const nx = Math.cos(ang) * k.radiusX;
          const nz = Math.sin(ang) * k.radiusZ;
          const dx = -Math.sin(ang) * k.radiusX;
          const dz = Math.cos(ang) * k.radiusZ;
          k.group.position.x = nx;
          k.group.position.z = nz;
          k.group.rotation.y = Math.atan2(dx, dz);
        });

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
        container.removeEventListener('pointerdown', onPointerDown);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('click', onClick);
        controls.dispose();
      };
    },
    [reports, activeReportId]
  );

  if (reducedMotion) {
    const careerNodes: TreeNodeItem[] = reports.map((r) => ({
      id: r.id,
      meta: `${r.cluster} · ${r.matchScore}% Great Fit`,
      title: r.title,
      subtitle: r.tagline,
      badge: r.isSelectedPath
        ? '★ Picked'
        : r.isShortlisted
        ? 'Shortlisted'
        : `${r.matchScore}% Match`,
      badgeTone: r.isSelectedPath
        ? 'amber'
        : r.isShortlisted
        ? 'emerald'
        : 'teal',
      dotColor: r.isSelectedPath ? '#f59e0b' : '#14b8a6',
      actionLabel: 'Open Quest →',
      onAction: () => onSelectRef.current(r.id),
      highlighted: activeReportId === r.id,
    }));

    return (
      <InteractiveTree2D
        rootTitle="Career Explorer Paths"
        rootSubtitle="2D Career Tree — drag to rank your favorites or click to explore"
        rootBadge={`${reports.length} Matches`}
        rootIcon={<Compass className="h-5 w-5" />}
        nodes={careerNodes}
        selectedId={activeReportId ?? null}
        onSelect={(id) => onSelectRef.current(id)}
      />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-[#dce5ec] shadow-lg">
      <div className="pointer-events-none absolute left-4 top-3 z-10 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-white/90 px-3.5 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-teal-800 shadow-xs backdrop-blur-md">
          Career Village Diorama · Click Any House to Explore
        </span>
      </div>

      <span className="pointer-events-none absolute bottom-3 right-4 z-10 rounded-full bg-slate-900/55 px-3 py-1 font-game text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-xs">
        Drag to orbit village
      </span>

      {hoveredReport && (
        <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-xl border border-teal-200 bg-white/95 px-3.5 py-2 text-xs text-slate-900 shadow-lg backdrop-blur-md">
          <p className="font-game font-bold text-teal-800">
            {hoveredReport.title} · {hoveredReport.matchScore}% Great Fit
          </p>
          <p className="text-[11px] text-slate-600">
            Click house to open Quest Card
          </p>
        </div>
      )}

      <ThreeCanvasBase
        className="h-[430px] w-full sm:h-[490px]"
        reducedMotion={reducedMotion}
        onMountScene={handleMount}
        fallback={
          <div className="flex flex-wrap gap-2 p-4">
            {reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectReport(r.id)}
                className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {r.title} ({r.matchScore}%)
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
};
