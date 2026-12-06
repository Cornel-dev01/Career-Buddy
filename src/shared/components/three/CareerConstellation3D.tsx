import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { CareerPossibilityReport } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';

interface CareerConstellation3DProps {
  reports: CareerPossibilityReport[];
  activeReportId?: string;
  onSelectReport: (reportId: string) => void;
  reducedMotion?: boolean;
}

export const CareerConstellation3D: React.FC<CareerConstellation3DProps> = ({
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
      camera.position.set(0, 2.2, 8.2);
      camera.lookAt(0, 0, 0);

      scene.add(new THREE.AmbientLight(0xffffff, 0.75));
      const keyLight = new THREE.PointLight(0x22d3ee, 3.5, 20);
      keyLight.position.set(0, 3, 4);
      scene.add(keyLight);

      const group = new THREE.Group();
      scene.add(group);

      // Central Learner Core
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.8, 1),
        new THREE.MeshStandardMaterial({
          color: 0x14b8a6,
          emissive: 0x0f766e,
          emissiveIntensity: 0.7,
          wireframe: true,
        })
      );
      group.add(core);

      const nodeMeshes: THREE.Mesh[] = [];
      const radius = 3.2;

      reports.forEach((rep, idx) => {
        const angle = (idx / Math.max(reports.length, 1)) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = idx % 2 === 0 ? 0.45 : -0.45;

        const isSelected = rep.id === activeReportId || rep.isSelectedPath;
        const color = isSelected ? 0xf59e0b : rep.isShortlisted ? 0x22d3ee : 0x8b5cf6;
        const size = 0.42 + (rep.matchScore / 100) * 0.25;

        const mesh = new THREE.Mesh(
          new THREE.DodecahedronGeometry(size, 0),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: isSelected ? 0.7 : 0.35,
            roughness: 0.25,
            metalness: 0.5,
            flatShading: true,
          })
        );
        mesh.position.set(x, y, z);
        mesh.userData = { report: rep };
        group.add(mesh);
        nodeMeshes.push(mesh);

        // Line tether to core
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(x, y, z),
        ]);
        const lineMat = new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: isSelected ? 0.8 : 0.35,
        });
        group.add(new THREE.Line(lineGeo, lineMat));
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(nodeMeshes, false);
        if (hits.length > 0) {
          const rep = hits[0].object.userData.report as CareerPossibilityReport;
          container.style.cursor = 'pointer';
          setHoveredReport(rep);
        } else {
          container.style.cursor = 'default';
          setHoveredReport(null);
        }
      };

      const onClick = (e: MouseEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(nodeMeshes, false);
        if (hits.length > 0) {
          const rep = hits[0].object.userData.report as CareerPossibilityReport;
          onSelectRef.current(rep.id);
        }
      };

      container.addEventListener('pointermove', onPointerMove);
      container.addEventListener('click', onClick);

      let frameId = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        group.rotation.y = t * 0.18;
        core.rotation.x = t * 0.4;
        nodeMeshes.forEach((m, i) => {
          m.rotation.y = t * 0.6 + i;
        });
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('click', onClick);
      };
    },
    [reports, activeReportId]
  );

  return (
    <div className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-[#090D16] shadow-lg">
      <div className="pointer-events-none absolute left-4 top-3 z-10">
        <span className="rounded-full border border-indigo-400/40 bg-slate-900/85 px-3 py-1 font-game text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
          3D Career Constellation · Click Node to Inspect Path
        </span>
      </div>

      {hoveredReport && (
        <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-xl border border-amber-400/40 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-100">
          <p className="font-game font-bold text-amber-300">
            {hoveredReport.title} · {hoveredReport.matchScore}% Match
          </p>
          <p className="text-[11px] text-slate-300">{hoveredReport.cluster}</p>
        </div>
      )}

      <ThreeCanvasBase
        className="h-56 w-full sm:h-64"
        reducedMotion={reducedMotion}
        onMountScene={handleMount}
        fallback={
          <div className="flex flex-wrap gap-2 p-4">
            {reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectReport(r.id)}
                className="rounded-xl border border-indigo-500/30 bg-slate-900 px-3 py-2 text-xs text-slate-100"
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
