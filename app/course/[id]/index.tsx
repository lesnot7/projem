import { useLocalSearchParams } from 'expo-router';

import { CourseDetail } from '@/features/courses/CourseDetail';
import { GradingSection } from '@/features/grading/GradingSection';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <CourseDetail courseId={id}>
      <GradingSection courseId={id} />
    </CourseDetail>
  );
}
