import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { ECRStageId, TaskStatus } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';

export interface WorldStageNode {
  id: ECRStageId;
  step: string;
  label: string;
  status: TaskStatus;
  highlight: string;
}

interface CareerWorldMap3DProps {
  stages: WorldStageNode[];
  onSelectStage: (id: ECRStageId) => void;
  reducedMotion?: boolean;
}

const STAGE_POSITIONS: [number, number, number][] = [
  [-5.2, 0.35, 0.8],
  [-2.6, 0.85, -1.1],
  [0.0, 0.2, 0.6],
  [2.7, 0.9, -0.9],
  [5.2, 0.45, 0.7],
];

const STAGE_COLORS: Record<TaskStatus, number> = {
  completed: 0x10b981,
  in_progress: 0x22d3ee,
  not_started: 0x64748b,
};

export const CareerWorldMap3D: React.FC<CareerWorldMap3DProps> = ({
  stages,
  onSelectStage,
  reducedMotion = false,
}) => {
  const [hoveredStage, setHoveredStage] = useState<WorldStageNode | null>(null);
  const onSelectRef = useRef(onSelectStage);
  onSelectRef.current = onSelectStage;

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
      camera.position.set(0, 3.6, 10.2);
      camera.lookAt(0, 0.2, 0);

      scene.add(new THREE.AmbientLight(0xdbeafe, 0.75));
      const dirLight = new THREE.DirectionalLight(0x5eead4, 2.0);
      dirLight.position.set(5, 8, 6);
      scene.add(dirLight);

      const accentLight = new THREE.PointLight(0x8b5cf6, 3.2, 24);
      accentLight.position.set(-4, 4, -3);
      scene.add(accentLight);

      // Starfield backdrop
      const starCount = 160;
      const starPos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        starPos[i * 3] = (Math.random() - 0.5) * 28;
        starPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
        starPos[i * 3 + 2] = -4 - Math.random() * 12;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0x94a3b8,
        size: 0.08,
        transparent: true,
        opacity: 0.75,
      });
      scene.add(new THREE.Points(starGeo, starMat));

      const worldGroup = new THREE.Group();
      scene.add(worldGroup);

      // Energy Bridges between islands
      const curvePoints = STAGE_POSITIONS.map((p) => new THREE.Vector3(...p));
      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.06, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0x14b8a6,
        transparent: true,
        opacity: 0.45,
      });
      worldGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

      const interactiveMeshes: THREE.Mesh[] = [];
      const beacons: THREE.Mesh[] = [];
      const crystals: THREE.Mesh[] = [];

      stages.forEach((stage, idx) => {
        const pos = STAGE_POSITIONS[idx] ?? [idx * 2 - 4, 0, 0];
        const color = STAGE_COLORS[stage.status];
        const nodeGroup = new THREE.Group();
        nodeGroup.position.set(pos[0], pos[1], pos[2]);

        // Floating Island Base
        const islandGeo = new THREE.CylinderGeometry(0.92, 0.45, 0.65, 7);
        const islandMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.5,
          metalness: 0.3,
          flatShading: true,
        });
        const island = new THREE.Mesh(islandGeo, islandMat);
        island.userData = { stage };
        nodeGroup.add(island);
        interactiveMeshes.push(island);

        // Top Glowing Crystal / Spire
        const crystalGeo = new THREE.OctahedronGeometry(0.45, 0);
        const crystalMat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: stage.status === 'in_progress' ? 0.85 : 0.4,
          roughness: 0.2,
          metalness: 0.5,
          flatShading: true,
        });
        const crystal = new THREE.Mesh(crystalGeo, crystalMat);
        crystal.position.y = 0.88;
        crystal.userData = { stage };
        nodeGroup.add(crystal);
        crystals.push(crystal);
        interactiveMeshes.push(crystal);

        // Beacon Ring
        const ringGeo = new THREE.TorusGeometry(1.08, 0.035, 8, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: stage.status === 'in_progress' ? 0.85 : 0.3,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.2;
        nodeGroup.add(ring);
        if (stage.status === 'in_progress') {
          beacons.push(ring);
        }

        worldGroup.add(nodeGroup);
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let isDragging = false;
      let dragMoved = false;
      let prevX = 0;
      let targetRotY = 0;

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        dragMoved = false;
        prevX = e.clientX;
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        if (isDragging) {
          const dx = e.clientX - prevX;
          if (Math.abs(dx) > 3) dragMoved = true;
          targetRotY = THREE.MathUtils.clamp(targetRotY + dx * 0.005, -0.45, 0.45);
          prevX = e.clientX;
        }

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        if (hits.length > 0) {
          const hitStage = hits[0].object.userData.stage as WorldStageNode | undefined;
          container.style.cursor = 'pointer';
          setHoveredStage(hitStage ?? null);
        } else {
          container.style.cursor = isDragging ? 'grabbing' : 'grab';
          setHoveredStage(null);
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!dragMoved) {
          const rect = container.getBoundingClientRect();
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(interactiveMeshes, false);
          if (hits.length > 0) {
            const hitStage = hits[0].object.userData.stage as WorldStageNode | undefined;
            if (hitStage) {
              onSelectRef.current(hitStage.id);
            }
          }
        }
        isDragging = false;
      };

      container.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      let frameId = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        worldGroup.rotation.y += (targetRotY - worldGroup.rotation.y) * 0.08;

        crystals.forEach((c, idx) => {
          c.rotation.y = t * 0.8 + idx;
          c.position.y = 0.88 + Math.sin(t * 2 + idx * 0.9) * 0.1;
        });

        beacons.forEach((b, idx) => {
          const scale = 1 + Math.sin(t * 3 + idx) * 0.12;
          b.scale.set(scale, scale, 1);
        });

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        container.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };
    },
    [stages]
  );

  return (
    <div className="relative overflow-hidden rounded-2xl border border-teal-500/30 bg-[#090D16] shadow-lg">
      <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2">
        <span className="rounded-full border border-teal-400/40 bg-slate-900/80 px-3 py-1 font-game text-[11px] font-semibold uppercase tracking-wider text-teal-300 backdrop-blur-sm">
          3D Career World Map · Drag to Orbit · Click Island to Travel
        </span>
      </div>

      {hoveredStage && (
        <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-xl border border-cyan-400/40 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-md">
          <p className="font-game font-bold text-cyan-300">
            {hoveredStage.step}: {hoveredStage.label}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-300">{hoveredStage.highlight}</p>
        </div>
      )}

      <ThreeCanvasBase
        className="h-64 w-full sm:h-72"
        reducedMotion={reducedMotion}
        onMountScene={handleMount}
        fallback={
          <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-5">
            {stages.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectStage(s.id)}
                className="rounded-xl border border-teal-500/30 bg-slate-900/80 p-3 text-left text-xs text-slate-100 transition hover:border-cyan-400"
              >
                <p className="font-game text-[10px] font-bold text-teal-400">{s.step}</p>
                <p className="mt-1 font-semibold">{s.label}</p>
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
};
