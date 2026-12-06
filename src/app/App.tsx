import { AppShell } from './layout/AppShell';
import { BootPreloader } from '../shared/components/BootPreloader/BootPreloader';

export function App() {
  return (
    <>
      <AppShell />
      <BootPreloader />
    </>
  );
}

export default App;
