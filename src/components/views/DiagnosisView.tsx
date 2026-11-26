import React from 'react';
import { useMockStore } from '../../store/mockStore';
import { DoctorDiagnosisView } from '../diagnosis/DoctorDiagnosisView';
import { LearnerDiagnosisView } from '../diagnosis/LearnerDiagnosisView';

export const DiagnosisView: React.FC = () => {
  const { role } = useMockStore();

  if (role === 'doctor') {
    return <DoctorDiagnosisView />;
  }

  return <LearnerDiagnosisView />;
};
