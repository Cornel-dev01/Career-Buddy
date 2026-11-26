import React, { useEffect, useState } from 'react';
import { useMockStore } from '../../store/mockStore';
import { NavSectionId, UserRole } from '../../types/ecr';
import { TopHeader } from './TopHeader';
import { SidebarNav } from './SidebarNav';
import { OverviewView } from '../views/OverviewView';
import { DiscoveryView } from '../views/DiscoveryView';
import { DiagnosisView } from '../views/DiagnosisView';
import { CurriculumView } from '../views/CurriculumView';
import { CheckinsView } from '../views/CheckinsView';
import { GraduationView } from '../views/GraduationView';

const VALID_STAGES: NavSectionId[] = [
  'overview',
  'discovery',
  'diagnosis',
  'curriculum',
  'checkins',
  'graduation',
];

function parsePath(pathname: string): { role?: UserRole; section?: NavSectionId } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/doctor/patient/alex') {
    return { role: 'doctor', section: 'discovery' };
  }
  if (clean === '/doctor/diagnosis') {
    return { role: 'doctor', section: 'diagnosis' };
  }
  if (clean === '/doctor/check-ins' || clean === '/doctor/checkins') {
    return { role: 'doctor', section: 'checkins' };
  }
  if (clean === '/doctor/toolkit' || clean === '/doctor/graduation') {
    return { role: 'doctor', section: 'graduation' };
  }
  if (clean.startsWith('/doctor/patient/alex/')) {
    const seg = clean.replace('/doctor/patient/alex/', '') as NavSectionId;
    if (VALID_STAGES.includes(seg)) {
      return { role: 'doctor', section: seg };
    }
    return { role: 'doctor', section: 'discovery' };
  }
  if (clean === '/check-ins') {
    return { role: 'learner', section: 'checkins' };
  }
  if (clean === '/toolkit') {
    return { role: 'learner', section: 'graduation' };
  }
  const learnerSeg = clean.slice(1) as NavSectionId;
  if (VALID_STAGES.includes(learnerSeg)) {
    return { role: 'learner', section: learnerSeg };
  }
  return {};
}

function buildPath(role: UserRole, section: NavSectionId): string {
  if (role === 'doctor') {
    if (section === 'discovery') return '/doctor/patient/alex';
    if (section === 'diagnosis') return '/doctor/diagnosis';
    if (section === 'checkins') return '/doctor/check-ins';
    if (section === 'graduation') return '/doctor/toolkit';
    return `/doctor/patient/alex/${section}`;
  }
  if (section === 'overview') return '/';
  if (section === 'checkins') return '/check-ins';
  if (section === 'graduation') return '/toolkit';
  return `/${section}`;
}

export const AppShell: React.FC = () => {
  const { activeSection, role, setRole, setActiveSection } = useMockStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [routeReady, setRouteReady] = useState(false);

  // Hydrate role & section from URL if explicitly navigated to /discovery or /doctor/patient/alex
  useEffect(() => {
    const applyLocation = () => {
      const parsed = parsePath(window.location.pathname);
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
    if (!routeReady) return;
    const targetPath = buildPath(role, activeSection);
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, [role, activeSection, routeReady]);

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
