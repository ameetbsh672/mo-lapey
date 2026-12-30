import { useLocalSearchParams } from 'expo-router';

import { OvertimeForm } from '@/screens/overtime-form';

export default function OvertimeFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <OvertimeForm id={id} />;
}
