import React from 'react';
import { useMockStore } from '../../../shared/store/mockStore';
import { DoctorDiagnosisView } from './DoctorDiagnosisView';
import { LearnerDiagnosisView } from './LearnerDiagnosisView';

export const DiagnosisView: React.FC = () => {
  const { role } = useMockStore();

  if (role === 'doctor') {
    return <DoctorDiagnosisView />;
  }

  return <LearnerDiagnosisView />;
};
