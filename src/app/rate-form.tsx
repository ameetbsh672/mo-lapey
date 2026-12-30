import { useLocalSearchParams } from 'expo-router';

import { RateForm } from '@/screens/rate-form';

export default function RateFormRoute() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: string }>();
  return <RateForm id={id} kind={kind === 'wage' ? 'wage' : 'pay'} />;
}
