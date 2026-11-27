import React from 'react';
import { useMockStore } from '../../../shared/store/mockStore';
import { LearnerFirstContactWizard } from './LearnerFirstContactWizard';
import { DoctorEcrPatientView } from './DoctorEcrPatientView';

export const DiscoveryView: React.FC = () => {
  const { role } = useMockStore();

  // Strictly isolate Doctor Clinical Notes & ECR view from Learner View
  if (role === 'doctor') {
    return <DoctorEcrPatientView />;
  }

  return <LearnerFirstContactWizard />;
};
