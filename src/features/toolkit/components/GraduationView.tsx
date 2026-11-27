import React from 'react';
import { YearEndSummaryDashboard } from './YearEndSummaryDashboard';
import { CareerToolkitGenerator } from './CareerToolkitGenerator';

export const GraduationView: React.FC = () => {
  return (
    <div className="space-y-6">
      <YearEndSummaryDashboard />
      <CareerToolkitGenerator />
    </div>
  );
};
