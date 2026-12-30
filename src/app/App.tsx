import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './layout/AppShell';
import { BootPreloader } from '../shared/components/BootPreloader/BootPreloader';
import { RegistrationLoader } from '../shared/components/RegistrationLoader/RegistrationLoader';
import { ThemeSync } from '../shared/theme/ThemeSync';
import { FallingEffectsOverlay } from '../shared/components/FallingEffectsOverlay';
import { PwaInstallPrompt, PwaProvider } from '../shared/pwa';
import { StudentAiChatWidget } from '../features/assistant';
import { OnboardingTourOverlay } from '../features/onboarding';
import { OwlIntroOrchestrator } from '../features/intro';
import { useMockStore } from '../shared/store/mockStore';

const SWITCH_TO_3D_STEPS = [
  'Loading your 3D worlds...',
  'Polishing lighting & textures',
  '3D Mode ready!',
] as const;

export function App() {
  const switchingTo3D = useMockStore((s) => s.switchingTo3D);
  const commitSwitchTo3D = useMockStore((s) => s.commitSwitchTo3D);
  const finishSwitchTo3D = useMockStore((s) => s.finishSwitchTo3D);
  const syncHeartRegen = useMockStore((s) => s.syncHeartRegen);
  const [bootDone, setBootDone] = useState(false);

  const handleBootComplete = useCallback(() => {
    setBootDone(true);
  }, []);

  useEffect(() => {
    syncHeartRegen();
    const id = window.setInterval(() => syncHeartRegen(), 60_000);
    return () => window.clearInterval(id);
  }, [syncHeartRegen]);

  return (
    <PwaProvider>
      <ThemeSync />
      <FallingEffectsOverlay />
      <AppShell />
      <StudentAiChatWidget />
      <PwaInstallPrompt bootDone={bootDone} />
      <OnboardingTourOverlay bootDone={bootDone} />
      <BootPreloader onComplete={handleBootComplete} />
      <OwlIntroOrchestrator />
      {switchingTo3D && (
        <RegistrationLoader
          steps={SWITCH_TO_3D_STEPS}
          stepDurationMs={650}
          onMidpoint={commitSwitchTo3D}
          onComplete={finishSwitchTo3D}
        />
      )}
    </PwaProvider>
  );
}

export default App;
