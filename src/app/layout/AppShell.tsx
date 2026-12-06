import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useMockStore } from '../../shared/store/mockStore';
import { buildAppPath, parseAppPath } from '../router';
import { TopHeader } from './TopHeader';
import { SidebarNav } from './SidebarNav';
import { HomePage } from '../../features/home';
import { OverviewView } from '../../features/overview';
import { DiscoveryView } from '../../features/discovery';
import { DiagnosisView } from '../../features/diagnosis';
import { CurriculumView } from '../../features/curriculum';
import { CheckinsView } from '../../features/checkins';
import { GraduationView } from '../../features/toolkit';
import { ProfileView } from '../../features/profile';

export const AppShell: React.FC = () => {
  const { activeSection, role, setRole, setActiveSection } = useMockStore();
  const previousSection = useRef(activeSection);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [routeReady, setRouteReady] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => window.localStorage.getItem('career-buddy-theme') === 'dark'
  );

  useLayoutEffect(() => {
    if (previousSection.current !== activeSection) {
      window.scrollTo(0, 0);
      previousSection.current = activeSection;
    }
  }, [activeSection]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    window.localStorage.setItem(
      'career-buddy-theme',
      isDarkMode ? 'dark' : 'light'
    );
  }, [isDarkMode]);

  // Hydrate role & section from URL on load and browser history navigation
  useEffect(() => {
    const applyLocation = () => {
      const parsed = parseAppPath(window.location.pathname);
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
    const targetPath = buildAppPath(role, activeSection);
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, [role, activeSection, routeReady]);

  // Official Home Landing Page renders directly at scroll root (no overflow ancestor for OrbitalCards)
  if (activeSection === 'home') {
    return <HomePage />;
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewView />;
      case 'profile':
        return (
          <ProfileView
            isDarkMode={isDarkMode}
            onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
          />
        );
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
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="hud-grid-bg min-h-screen bg-[#F6F8FB] text-slate-800">
      <TopHeader
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <div className="no-print hidden w-72 shrink-0 border-r border-slate-200/80 bg-[#F8FAFC] lg:block">
          <div className="sticky top-[98px] max-h-[calc(100vh-98px)] overflow-y-auto">
            <SidebarNav />
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="no-print fixed inset-0 z-40 flex lg:hidden">
            <button
              type="button"
              aria-label="Close navigation menu"
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-[#F8FAFC] shadow-xl">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src="/logo/owl-doctor.svg"
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-lg border border-teal-200 bg-white object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-slate-900">
                      Career Buddy
                    </p>
                    <p className="text-[10px] text-slate-500">Workspace menu</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <SidebarNav onSelectSection={() => setMobileNavOpen(false)} />
              </div>
            </div>
          </div>
        )}

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {renderSection()}
          </div>
        </main>
      </div>
    </div>
  );
};
