import React, { useEffect, useState } from 'react';
import { useMockStore } from '../../shared/store/mockStore';
import { buildAppPath, parseAppPath } from '../router';
import { TopHeader } from './TopHeader';
import { SidebarNav } from './SidebarNav';
import { OverviewView } from '../../features/overview';
import { DiscoveryView } from '../../features/discovery';
import { DiagnosisView } from '../../features/diagnosis';
import { CurriculumView } from '../../features/curriculum';
import { CheckinsView } from '../../features/checkins';
import { GraduationView } from '../../features/toolkit';
import { LandingPage } from '../../features/overview/components/LandingPage';
import { UserRole } from '../../shared/types/ecr';

export const AppShell: React.FC = () => {
  const { activeSection, role, setRole, setActiveSection } = useMockStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [routeReady, setRouteReady] = useState(false);
  const [isLanding, setIsLanding] = useState(() => window.location.pathname === '/');

  // Hydrate role & section from URL on load and browser history navigation
  useEffect(() => {
    const applyLocation = () => {
      const parsed = parseAppPath(window.location.pathname);
      setIsLanding(window.location.pathname === '/');
      if (parsed.role) setRole(parsed.role);
      if (parsed.section) setActiveSection(parsed.section);
    };

    applyLocation();
    setRouteReady(true);

    window.addEventListener('popstate', applyLocation);
    return () => window.removeEventListener('popstate', applyLocation);
  }, [setRole, setActiveSection]);

  // Keep browser URL synced with active role + section
  useEffect(() => {
    if (!routeReady || isLanding) return;
    const targetPath = buildAppPath(role, activeSection);
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, [role, activeSection, routeReady, isLanding]);

  const enterWorkspace = (nextRole: UserRole) => {
    setRole(nextRole);
    setActiveSection('overview');
    setIsLanding(false);
    window.history.pushState(null, '', nextRole === 'doctor' ? '/doctor/patient/alex/overview' : '/overview');
  };

  if (isLanding) {
    return <LandingPage onEnter={enterWorkspace} />;
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewView />;
      case 'discovery':
        return <DiscoveryView />;
      case 'diagnosis':
        return <DiagnosisView />;
      case 'curriculum':
        return <CurriculumView />;
      case 'checkins':
        return <CheckinsView />;
      case 'graduation':
        return <GraduationView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-800">
      <div className="no-print">
        <TopHeader
          mobileNavOpen={mobileNavOpen}
          onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        />
      </div>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <div className="no-print hidden w-72 shrink-0 border-r border-slate-200/80 bg-[#F8FAFC] lg:block">
          <div className="sticky top-[93px] max-h-[calc(100vh-93px)] overflow-y-auto">
            <SidebarNav />
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="no-print fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-50 w-72 max-w-[85vw] overflow-y-auto border-r border-slate-200 bg-[#F8FAFC] shadow-xl">
              <SidebarNav onSelectSection={() => setMobileNavOpen(false)} />
            </div>
          </div>
        )}

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{renderSection()}</div>
        </main>
      </div>
    </div>
  );
};
