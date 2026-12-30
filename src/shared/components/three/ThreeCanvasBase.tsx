import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  getOptimalPixelRatio,
  shouldEnableThreeAntialias,
} from './mobilePerf';

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  container: HTMLDivElement;
  /** True only while this canvas is intersecting the viewport AND the document is visible */
  isVisibleRef: React.MutableRefObject<boolean>;
}

interface ThreeCanvasBaseProps {
  className?: string;
  reducedMotion?: boolean;
  fallback?: React.ReactNode;
  onMountScene: (ctx: ThreeSceneContext) => () => void;
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const ThreeCanvasBase: React.FC<ThreeCanvasBaseProps> = ({
  className = '',
  reducedMotion = false,
  fallback,
  onMountScene,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglSupported] = useState(() => isWebGLAvailable());
  const mountCallbackRef = useRef(onMountScene);
  mountCallbackRef.current = onMountScene;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !webglSupported || reducedMotion) return;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({
      antialias: shouldEnableThreeAntialias(),
      alpha: true,
      powerPreference: 'default',
    });

    renderer.setPixelRatio(getOptimalPixelRatio());
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Pause 3D rendering automatically when scrolled off-screen or tab/app is backgrounded
    const isVisibleRef = { current: !document.hidden };
    let inViewport = true;
    const syncVisibility = () => {
      isVisibleRef.current = inViewport && !document.hidden;
    };

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              inViewport = entry ? entry.isIntersecting : true;
              syncVisibility();
            },
            { rootMargin: '80px' }
          )
        : null;
    intersectionObserver?.observe(container);
    document.addEventListener('visibilitychange', syncVisibility);

    const cleanupScene = mountCallbackRef.current({
      scene,
      camera,
      renderer,
      container,
      isVisibleRef,
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(getOptimalPixelRatio());
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    return () => {
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', syncVisibility);
      resizeObserver.disconnect();
      cleanupScene?.();
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.Line
        ) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglSupported, reducedMotion]);

  if (!webglSupported || reducedMotion) {
    return <div className={className}>{fallback ?? null}</div>;
  }

  return <div ref={containerRef} className={className} />;
};
