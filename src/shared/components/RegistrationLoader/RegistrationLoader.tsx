import { useEffect, useRef, useState } from 'react';
import './RegistrationLoader.css';

const DEFAULT_STATUS_STEPS = [
  'Please wait as we create your Account',
  'Almost ready',
  "All done, You're good to go",
] as const;

const DEFAULT_STEP_DURATION_MS = 1100;

interface RegistrationLoaderProps {
  onComplete: () => void;
  onMidpoint?: () => void;
  steps?: readonly string[];
  stepDurationMs?: number;
}

export function RegistrationLoader({
  onComplete,
  onMidpoint,
  steps = DEFAULT_STATUS_STEPS,
  stepDurationMs = DEFAULT_STEP_DURATION_MS,
}: RegistrationLoaderProps) {
  const [step, setStep] = useState(0);
  const onCompleteRef = useRef(onComplete);
  const onMidpointRef = useRef(onMidpoint);
  onCompleteRef.current = onComplete;
  onMidpointRef.current = onMidpoint;

  useEffect(() => {
    let currentStep = 0;
    let timer = 0;
    let rafId = 0;
    let midpointFired = false;

    const advance = () => {
      currentStep += 1;
      if (currentStep === 1 && !midpointFired && onMidpointRef.current) {
        midpointFired = true;
        // Let the browser paint step 1 before running any heavy 3D mount work
        rafId = window.requestAnimationFrame(() => {
          onMidpointRef.current?.();
        });
      }
      if (currentStep >= steps.length) {
        onCompleteRef.current();
        return;
      }

      setStep(currentStep);
      timer = window.setTimeout(advance, stepDurationMs);
    };

    timer = window.setTimeout(advance, stepDurationMs);
    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [steps, stepDurationMs]);

  return (
    <div className="cd-reg-loader-overlay">
      <div className="cd-reg-loader" aria-hidden="true">
        <div className="cd-reg-box cd-reg-box0"><div /></div>
        <div className="cd-reg-box cd-reg-box1"><div /></div>
        <div className="cd-reg-box cd-reg-box2"><div /></div>
        <div className="cd-reg-box cd-reg-box3"><div /></div>
        <div className="cd-reg-box cd-reg-box4"><div /></div>
        <div className="cd-reg-box cd-reg-box5"><div /></div>
        <div className="cd-reg-box cd-reg-box6"><div /></div>
        <div className="cd-reg-box cd-reg-box7"><div /></div>
        <div className="cd-reg-ground"><div /></div>
      </div>
      <p
        className="cd-reg-loader-status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {steps[Math.min(step, steps.length - 1)]}
      </p>
    </div>
  );
}
