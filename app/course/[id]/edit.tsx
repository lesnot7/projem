import { useLocalSearchParams } from 'expo-router';

import { CourseForm } from '@/features/courses/CourseForm';

export default function EditCourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CourseForm courseId={id} />;
}
