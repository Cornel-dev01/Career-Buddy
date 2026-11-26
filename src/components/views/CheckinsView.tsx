import React from 'react';
import { useMockStore } from '../../store/mockStore';
import { DoctorCheckinsHub } from '../checkins/DoctorCheckinsHub';
import { LearnerCheckinsHub } from '../checkins/LearnerCheckinsHub';

export const CheckinsView: React.FC = () => {
  const { role } = useMockStore();

  if (role === 'doctor') {
    return <DoctorCheckinsHub />;
  }

  return <LearnerCheckinsHub />;
};
