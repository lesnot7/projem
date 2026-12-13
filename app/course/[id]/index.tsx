import { useLocalSearchParams } from 'expo-router';

import { AttendanceSection } from '@/features/attendance/AttendanceSection';
import { CourseDetail } from '@/features/courses/CourseDetail';
import { GradingSection } from '@/features/grading/GradingSection';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <CourseDetail courseId={id}>
      <GradingSection courseId={id} />
      <AttendanceSection courseId={id} />
    </CourseDetail>
  );
}
