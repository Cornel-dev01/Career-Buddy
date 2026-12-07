import { AppShell } from './layout/AppShell';
import { BootPreloader } from '../shared/components/BootPreloader/BootPreloader';
import { ThemeSync } from '../shared/theme/ThemeSync';
import { FallingEffectsOverlay } from '../shared/components/FallingEffectsOverlay';

export function App() {
  return (
    <>
      <ThemeSync />
      <FallingEffectsOverlay />
      <AppShell />
      <BootPreloader />
    </>
  );
}

export default App;
