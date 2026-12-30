import { useLocalSearchParams } from 'expo-router';

import { PayslipForm } from '@/screens/payslip-form';

export default function PayslipFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PayslipForm id={id} />;
}
