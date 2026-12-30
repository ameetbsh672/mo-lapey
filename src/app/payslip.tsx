import { useLocalSearchParams } from 'expo-router';

import { PayslipScreen } from '@/screens/payslip';

export default function PayslipRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <PayslipScreen id={id} />;
}
