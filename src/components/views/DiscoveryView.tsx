import React from 'react';
import { useMockStore } from '../../store/mockStore';
import { LearnerFirstContactWizard } from '../discovery/LearnerFirstContactWizard';
import { DoctorEcrPatientView } from '../discovery/DoctorEcrPatientView';

export const DiscoveryView: React.FC = () => {
  const { role } = useMockStore();

  // Strictly isolate Doctor Clinical Notes & ECR view from Learner View
  if (role === 'doctor') {
    return <DoctorEcrPatientView />;
  }

  return <LearnerFirstContactWizard />;
};
