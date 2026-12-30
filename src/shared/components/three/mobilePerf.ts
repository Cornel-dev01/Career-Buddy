/**
 * Mobile GPU detection and Three.js rendering quality budgets.
 * Keeps desktop 3D fidelity untouched while cutting mobile WebGL fragment load
 * by ~60%+ and avoiding expensive soft-shadow and PMREM stalls on phone GPUs.
 */

export function isMobileThreeDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const narrowViewport = window.innerWidth < 1024;
  const lowCores =
    typeof navigator !== 'undefined' &&
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;
  return coarsePointer || narrowViewport || lowCores;
}

/**
 * Caps mobile pixel ratio to 1.25 (vs 2 on desktop), reducing pixel shader work
 * by ~61% on high-DPI phones while keeping edges crisp.
 */
export function getOptimalPixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  const dpr = window.devicePixelRatio || 1;
  return isMobileThreeDevice() ? Math.min(dpr, 1.25) : Math.min(dpr, 2);
}

/**
 * Real-time soft shadow maps double geometry draw calls and stall mobile tile GPUs.
 * Keep soft shadows enabled on desktop and disabled on mobile.
 */
export function shouldEnableThreeShadows(): boolean {
  return !isMobileThreeDevice();
}

/**
 * On high-DPI mobile screens (DPR >= 2), disabling WebGL MSAA cuts memory bandwidth
 * substantially with minimal visual difference.
 */
export function shouldEnableThreeAntialias(): boolean {
  if (typeof window === 'undefined') return true;
  if (!isMobileThreeDevice()) return true;
  return (window.devicePixelRatio || 1) < 2;
}

/**
 * Synchronous RoomEnvironment PMREM baking freezes mid-range phones for 400–900ms;
 * mobile scenes rely on lightweight hemisphere + directional lighting instead.
 */
export function shouldEnableThreePMREM(): boolean {
  return !isMobileThreeDevice();
}
