import React from 'react';
import { useMockStore } from '../../../shared/store/mockStore';
import { DoctorCheckinsHub } from './DoctorCheckinsHub';
import { LearnerCheckinsHub } from './LearnerCheckinsHub';

export const CheckinsView: React.FC = () => {
  const { role } = useMockStore();

  if (role === 'doctor') {
    return <DoctorCheckinsHub />;
  }

  return <LearnerCheckinsHub />;
};
