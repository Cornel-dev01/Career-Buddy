import React, { useState } from 'react';
import {
  Award,
  FileText,
  FolderKanban,
  GraduationCap,
} from 'lucide-react';
import { YearEndSummaryDashboard } from './YearEndSummaryDashboard';
import { CareerToolkitGenerator } from './CareerToolkitGenerator';
import { useMockStore } from '../../../shared/store/mockStore';
import { DoctorOutcomesView } from '../../mentor/components/DoctorOutcomesView';

export type GraduationTab = 'vault' | 'builds' | 'cv' | 'opportunities';

export const GraduationView: React.FC = () => {
  const role = useMockStore((s) => s.role);
  const [activeTab, setActiveTab] = useState<GraduationTab>('vault');

  if (role === 'doctor') {
    return <DoctorOutcomesView />;
  }

  const tabs: {
    id: GraduationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'vault', label: 'Trophy Vault & Stats', icon: Award },
    { id: 'builds', label: 'My Story & Builds', icon: FolderKanban },
    { id: 'cv', label: 'Career CV', icon: FileText },
    { id: 'opportunities', label: 'Opportunities', icon: GraduationCap },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Anti-Overwhelm Stage 5 Tab Switcher */}
      <nav
        aria-label="Trophy Case Sections"
        className="no-print flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2 shadow-xs"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-[var(--cb-text-muted)] hover:bg-[var(--cb-surface-alt)] hover:text-[var(--cb-text)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {(activeTab === 'vault' || activeTab === 'builds') && (
        <YearEndSummaryDashboard section={activeTab} />
      )}

      {(activeTab === 'cv' || activeTab === 'opportunities') && (
        <CareerToolkitGenerator controlledTab={activeTab} />
      )}
    </div>
  );
};
