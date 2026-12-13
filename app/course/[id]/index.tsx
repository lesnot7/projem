import { useLocalSearchParams } from 'expo-router';

import { CourseDetail } from '@/features/courses/CourseDetail';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CourseDetail courseId={id} />;
}
