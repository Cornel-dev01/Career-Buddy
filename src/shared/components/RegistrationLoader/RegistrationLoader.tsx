import { useEffect, useState } from 'react';
import './RegistrationLoader.css';

const STATUS_STEPS = [
  'Please wait as we create your Account',
  'Almost ready',
  "All done, You're good to go",
] as const;

const STEP_DURATION_MS = 1100;

interface RegistrationLoaderProps {
  onComplete: () => void;
}

export function RegistrationLoader({ onComplete }: RegistrationLoaderProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    let currentStep = 0;
    let timer = 0;

    const advance = () => {
      currentStep += 1;
      if (currentStep === STATUS_STEPS.length) {
        onComplete();
        return;
      }

      setStep(currentStep);
      timer = window.setTimeout(advance, STEP_DURATION_MS);
    };

    timer = window.setTimeout(advance, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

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
        {STATUS_STEPS[step]}
      </p>
    </div>
  );
}
