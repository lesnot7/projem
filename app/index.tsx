import { Link, Stack } from 'expo-router';

import { CourseList } from '@/features/courses/CourseList';

export default function CoursesScreen() {
  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/backup" accessibilityRole="button" style={{ color: '#2563eb', fontSize: 16 }}>
              Yedek
            </Link>
          ),
        }}
      />
      <CourseList />
    </>
  );
}
