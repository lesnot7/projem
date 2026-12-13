import { useLocalSearchParams } from 'expo-router';

import { ComponentForm } from '@/features/grading/ComponentForm';

export default function EditComponentScreen() {
  const { id, componentId } = useLocalSearchParams<{ id: string; componentId: string }>();
  return <ComponentForm courseId={id} componentId={componentId} />;
}
