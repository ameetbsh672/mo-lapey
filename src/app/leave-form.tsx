import { useLocalSearchParams } from 'expo-router';

import { LeaveForm } from '@/screens/leave-form';

export default function LeaveFormRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <LeaveForm id={id} />;
}
