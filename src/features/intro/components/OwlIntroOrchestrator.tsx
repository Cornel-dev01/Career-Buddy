import React, { useEffect, useMemo } from 'react';
import { useMockStore } from '../../../shared/store/mockStore';
import { RegistrationLoader } from '../../../shared/components/RegistrationLoader/RegistrationLoader';
import { OwlSpeciesPicker } from './OwlSpeciesPicker';
import { OwlOriginCutscene } from './OwlOriginCutscene';
import { CloudCurtainTransition } from './CloudCurtainTransition';
import '../OwlIntroOverlay.css';

const LOADER_STEPS_3D = [
  'Forging your Level 1 Hero Card...',
  'Waking up your owl & 3D valley...',
  'Opening the sky to Origin Camp!',
] as const;

const LOADER_STEPS_2D = [
  'Forging your Level 1 Hero Card...',
  'Opening your Sky Quest map...',
  'All set — welcome to Origin Camp!',
] as const;

export const OwlIntroOrchestrator: React.FC = () => {
  const introStage = useMockStore((s) => s.introStage);
  const introSpecies = useMockStore((s) => s.introSpecies);
  const pendingRegistration = useMockStore((s) => s.pendingRegistration);
  const soundEnabled = useMockStore((s) => s.rewards.soundEnabled ?? true);
  const reducedMotion3D = useMockStore((s) => s.rewards.reducedMotion3D ?? false);

  const selectIntroSpecies = useMockStore((s) => s.selectIntroSpecies);
  const beginIntroLoader = useMockStore((s) => s.beginIntroLoader);
  const commitIntroRegistration = useMockStore((s) => s.commitIntroRegistration);
  const beginPartingClouds = useMockStore((s) => s.beginPartingClouds);
  const finishOwlIntro = useMockStore((s) => s.finishOwlIntro);
  const toggleSound = useMockStore((s) => s.toggleSound);

  // Lock background scroll while any full-screen intro stage is active
  useEffect(() => {
    if (!introStage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [introStage]);

  // Preload the StreetStoryWorld3D chunk silently while the cutscene/loader plays
  useEffect(() => {
    if (introStage === 'cutscene' || introStage === 'loading') {
      void import('../../../shared/components/three/StreetStoryWorld3D');
    }
  }, [introStage]);

  const loaderSteps = useMemo(
    () => (reducedMotion3D ? LOADER_STEPS_2D : LOADER_STEPS_3D),
    [reducedMotion3D]
  );

  if (!introStage) return null;

  if (introStage === 'picking_owl') {
    return (
      <OwlSpeciesPicker
        soundEnabled={soundEnabled}
        onSelectSpecies={selectIntroSpecies}
      />
    );
  }

  if (introStage === 'cutscene') {
    const heroName =
      pendingRegistration?.callsign?.trim() ||
      pendingRegistration?.fullName?.trim().split(/\s+/)[0] ||
      'Explorer';
    return (
      <OwlOriginCutscene
        species={introSpecies}
        heroName={heroName}
        companionName={pendingRegistration?.companionName}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onComplete={beginIntroLoader}
      />
    );
  }

  if (introStage === 'loading') {
    return (
      <RegistrationLoader
        steps={loaderSteps}
        stepDurationMs={1100}
        onMidpoint={commitIntroRegistration}
        onComplete={beginPartingClouds}
      />
    );
  }

  return (
    <CloudCurtainTransition
      species={introSpecies}
      soundEnabled={soundEnabled}
      onComplete={finishOwlIntro}
    />
  );
};
