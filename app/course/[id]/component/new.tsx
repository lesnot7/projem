import { useLocalSearchParams } from 'expo-router';

import { ComponentForm } from '@/features/grading/ComponentForm';

export default function NewComponentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ComponentForm courseId={id} />;
}
