import React from 'react';
import { YearEndSummaryDashboard } from '../toolkit/YearEndSummaryDashboard';
import { CareerToolkitGenerator } from '../toolkit/CareerToolkitGenerator';

export const GraduationView: React.FC = () => {
  return (
    <div className="space-y-6">
      <YearEndSummaryDashboard />
      <CareerToolkitGenerator />
    </div>
  );
};
