import React, { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CompanionCosmeticId } from '../../types/ecr';
import { ThreeCanvasBase } from './ThreeCanvasBase';

interface CompanionOwl3DProps {
  cosmetic?: CompanionCosmeticId;
  celebrateKey?: string | null;
  reducedMotion?: boolean;
  className?: string;
}

export const CompanionOwl3D: React.FC<CompanionOwl3DProps> = ({
  cosmetic = 'default',
  celebrateKey,
  reducedMotion = false,
  className = 'h-36 w-full',
}) => {
  const celebrateTimerRef = useRef(0);

  useEffect(() => {
    if (celebrateKey) {
      celebrateTimerRef.current = 1.6;
    }
  }, [celebrateKey]);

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
      camera.position.set(0, 0.35, 4.4);

      const ambient = new THREE.AmbientLight(0xffffff, 0.9);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0x5eead4, 2.1);
      keyLight.position.set(3, 4, 4);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0x8b5cf6, 2.5, 10);
      rimLight.position.set(-3, 1.5, -2);
      scene.add(rimLight);

      const owlGroup = new THREE.Group();
      scene.add(owlGroup);

      // Body (stylized low-poly faceted gem-owl)
      const bodyGeo = new THREE.IcosahedronGeometry(0.95, 1);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.35,
        metalness: 0.25,
        flatShading: true,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.scale.set(1, 1.15, 0.92);
      owlGroup.add(body);

      // Belly shield
      const bellyGeo = new THREE.SphereGeometry(0.62, 12, 10);
      const bellyMat = new THREE.MeshStandardMaterial({
        color: 0x99f6e4,
        roughness: 0.45,
        flatShading: true,
      });
      const belly = new THREE.Mesh(bellyGeo, bellyMat);
      belly.position.set(0, -0.18, 0.42);
      belly.scale.set(0.95, 1.05, 0.65);
      owlGroup.add(belly);

      // Glowing Eyes
      const eyeRingGeo = new THREE.TorusGeometry(0.24, 0.05, 8, 20);
      const eyeRingMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.35,
      });
      const pupilGeo = new THREE.SphereGeometry(0.14, 12, 12);
      const pupilMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.85,
      });

      [-0.32, 0.32].forEach((x) => {
        const ring = new THREE.Mesh(eyeRingGeo, eyeRingMat);
        ring.position.set(x, 0.42, 0.78);
        owlGroup.add(ring);

        const pupil = new THREE.Mesh(pupilGeo, pupilMat);
        pupil.position.set(x, 0.42, 0.82);
        owlGroup.add(pupil);
      });

      // Beak
      const beakGeo = new THREE.ConeGeometry(0.14, 0.28, 4);
      const beakMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.2,
        flatShading: true,
      });
      const beak = new THREE.Mesh(beakGeo, beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.24, 0.96);
      owlGroup.add(beak);

      // Ear Tufts
      const tuftGeo = new THREE.ConeGeometry(0.18, 0.45, 4);
      const tuftMat = new THREE.MeshStandardMaterial({
        color: 0x115e59,
        flatShading: true,
      });
      [-0.55, 0.55].forEach((x, idx) => {
        const tuft = new THREE.Mesh(tuftGeo, tuftMat);
        tuft.position.set(x, 0.98, 0.15);
        tuft.rotation.z = idx === 0 ? 0.35 : -0.35;
        owlGroup.add(tuft);
      });

      // Wings
      const wingGeo = new THREE.ConeGeometry(0.32, 0.9, 5);
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x134e4a,
        flatShading: true,
      });
      [-0.95, 0.95].forEach((x, idx) => {
        const wing = new THREE.Mesh(wingGeo, wingMat);
        wing.position.set(x, -0.1, 0);
        wing.rotation.z = idx === 0 ? 2.6 : -2.6;
        owlGroup.add(wing);
      });

      // Cosmetic Attachment
      if (cosmetic === 'scholar_cap') {
        const capBase = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.08, 1.1),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4 })
        );
        capBase.position.set(0, 1.22, 0);
        capBase.rotation.y = Math.PI / 4;
        owlGroup.add(capBase);

        const tassel = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 8, 8),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.6,
          })
        );
        tassel.position.set(0.55, 1.12, 0.15);
        owlGroup.add(tassel);
      } else if (cosmetic === 'cyber_visor') {
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.24, 0.22),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x22d3ee,
            emissiveIntensity: 0.7,
            transparent: true,
            opacity: 0.8,
          })
        );
        visor.position.set(0, 0.42, 0.9);
        owlGroup.add(visor);
      } else if (cosmetic === 'golden_halo') {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.06, 10, 32),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.75,
            metalness: 0.8,
            roughness: 0.2,
          })
        );
        halo.rotation.x = Math.PI / 2.2;
        halo.position.set(0, 1.38, 0);
        owlGroup.add(halo);
      } else if (cosmetic === 'nebula_aura') {
        const aura = new THREE.Mesh(
          new THREE.TorusGeometry(1.35, 0.04, 8, 40),
          new THREE.MeshStandardMaterial({
            color: 0xa855f7,
            emissive: 0x8b5cf6,
            emissiveIntensity: 0.9,
          })
        );
        aura.rotation.x = Math.PI / 3;
        aura.rotation.y = Math.PI / 6;
        owlGroup.add(aura);
      }

      // Floating XP Sparkle Particles
      const particleCount = 24;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const radius = 1.45 + (i % 3) * 0.22;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = ((i % 5) - 2) * 0.45;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particleMat = new THREE.PointsMaterial({
        color: 0x5eead4,
        size: 0.08,
        transparent: true,
        opacity: 0.8,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      let targetMouseX = 0;
      let targetMouseY = 0;
      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
        targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4;
      };
      container.addEventListener('pointermove', onPointerMove);

      let frameId = 0;
      const clock = new THREE.Clock();

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        const dt = clock.getDelta();
        const elapsed = clock.getElapsedTime();

        owlGroup.position.y = Math.sin(elapsed * 2.2) * 0.1;
        particles.rotation.y = elapsed * 0.4;

        if (celebrateTimerRef.current > 0) {
          celebrateTimerRef.current = Math.max(0, celebrateTimerRef.current - dt);
          owlGroup.rotation.y += dt * 10;
          owlGroup.position.y += Math.abs(Math.sin(elapsed * 12)) * 0.2;
        } else {
          owlGroup.rotation.y += (targetMouseX - owlGroup.rotation.y) * 0.08;
          owlGroup.rotation.x += (targetMouseY - owlGroup.rotation.x) * 0.08;
        }

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(frameId);
        container.removeEventListener('pointermove', onPointerMove);
      };
    },
    [cosmetic]
  );

  return (
    <ThreeCanvasBase
      className={className}
      reducedMotion={reducedMotion}
      onMountScene={handleMount}
      fallback={
        <div className="flex h-full w-full items-center justify-center rounded-2xl border border-teal-500/30 bg-slate-900/60 p-3">
          <img
            src="/logo/owl-doctor.svg"
            alt="Dr. Hoot Companion"
            className="h-20 w-20 object-contain"
          />
        </div>
      }
    />
  );
};
