import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { AchievementBadge } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';

interface TrophyVault3DProps {
  achievements: AchievementBadge[];
  reducedMotion?: boolean;
}

export const TrophyVault3D: React.FC<TrophyVault3DProps> = ({
  achievements,
  reducedMotion = false,
}) => {
  const [hoveredBadge, setHoveredBadge] = useState<AchievementBadge | null>(null);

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
      camera.position.set(0, 1.8, 7.6);
      camera.lookAt(0, 0.2, 0);

      scene.add(new THREE.AmbientLight(0xffffff, 0.7));
      const goldLight = new THREE.PointLight(0xfbbf24, 3.5, 18);
      goldLight.position.set(2, 4, 4);
      scene.add(goldLight);

      const tealLight = new THREE.PointLight(0x14b8a6, 2.5, 18);
      tealLight.position.set(-4, 2, 2);
      scene.add(tealLight);

      const trophies: THREE.Mesh[] = [];
      const spacing = 2.0;
      const startX = -((achievements.length - 1) * spacing) / 2;

      achievements.forEach((badge, idx) => {
        const x = startX + idx * spacing;
        const group = new THREE.Group();
        group.position.set(x, 0, 0);

        // Pedestal
        const pedestal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.52, 0.62, 0.35, 8),
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            metalness: 0.6,
            roughness: 0.3,
          })
        );
        pedestal.position.y = -0.6;
        group.add(pedestal);

        // Trophy Shape
        const trophy = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.48, 0),
          new THREE.MeshStandardMaterial({
            color: badge.unlocked ? 0xf59e0b : 0x475569,
            emissive: badge.unlocked ? 0xd97706 : 0x000000,
            emissiveIntensity: badge.unlocked ? 0.5 : 0,
            metalness: badge.unlocked ? 0.85 : 0.2,
            roughness: badge.unlocked ? 0.15 : 0.8,
            wireframe: !badge.unlocked,
          })
        );
        trophy.position.y = 0.25;
        trophy.userData = { badge };
        group.add(trophy);
        trophies.push(trophy);

        scene.add(group);
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(trophies, false);
        setHoveredBadge(hits.length > 0 ? (hits[0].object.userData.badge as AchievementBadge) : null);
      };
      container.addEventListener('pointermove', onPointerMove);

      let frameId = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        trophies.forEach((tr, i) => {
          tr.rotation.y = t * 0.9 + i * 0.7;
          tr.position.y = 0.25 + Math.sin(t * 2 + i) * 0.08;
        });
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        container.removeEventListener('pointermove', onPointerMove);
      };
    },
    [achievements]
  );

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-[#090D16] shadow-lg">
      <div className="pointer-events-none absolute left-4 top-3 z-10">
        <span className="rounded-full border border-amber-400/40 bg-slate-900/85 px-3 py-1 font-game text-[11px] font-semibold uppercase tracking-wider text-amber-300">
          3D Trophy Vault · Hover Pedestals to Inspect
        </span>
      </div>

      {hoveredBadge && (
        <div className="pointer-events-none absolute bottom-3 left-4 z-10 rounded-xl border border-amber-400/40 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-100">
          <p className="font-game font-bold text-amber-300">
            {hoveredBadge.title} · {hoveredBadge.unlocked ? 'Unlocked' : 'Locked'}
          </p>
          <p className="text-[11px] text-slate-300">{hoveredBadge.description}</p>
        </div>
      )}

      <ThreeCanvasBase
        className="h-48 w-full sm:h-56"
        reducedMotion={reducedMotion}
        onMountScene={handleMount}
        fallback={null}
      />
    </div>
  );
};
