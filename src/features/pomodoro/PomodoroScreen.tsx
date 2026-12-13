import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Phase } from '@/core/pomodoro';
import { RevealProvider } from '@/ui/RevealFieldContext';
import { useBottomInset } from '@/ui/useBottomInset';
import { useRevealFocused } from '@/ui/useRevealFocused';
import { CoursePicker } from './CoursePicker';
import { DurationPicker } from './DurationPicker';
import { TimerView } from './TimerView';
import { useCourseOptions } from './useCourseOptions';
import { usePomodoro } from './usePomodoro';
import { usePomodoroDurations } from './usePomodoroDurations';
import { useTodayTotals } from './useTodayTotals';

const now = () => Date.now();

/** Pomodoro sekmesi: süre seçimi, ders etiketi, sayaç ve günlük sayaç. */
export function PomodoroScreen() {
  const bottomInset = useBottomInset();
  const { scrollRef, scrollViewProps, keyboardInset, focusField, blurField } = useRevealFocused();
  const [version, setVersion] = useState(0);
  const [courseId, setCourseId] = useState<string | null>(null);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const timer = usePomodoro(now, bump);
  const durations = usePomodoroDurations();
  const today = useTodayTotals(version, now);
  const courses = useCourseOptions();
  const idle = timer.state.status === 'idle';
  const start = (phase: Phase, minutes: number) => void timer.start(phase, minutes, courseId);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      enabled={Platform.OS === 'android'}
      behavior={Platform.OS === 'android' ? 'height' : undefined}
    >
      <ScrollView
        ref={scrollRef}
        {...scrollViewProps}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: 16 + bottomInset + keyboardInset }]}
      >
        <RevealProvider value={{ focusField, blurField }}>
          <Text style={styles.today}>
            Bugün: {today.count} oturum · {today.minutes} dk
          </Text>
          <TimerView
            state={timer.state}
            remaining={timer.remaining}
            workMin={durations.workMin}
            breakMin={durations.breakMin}
            finished={timer.finished}
            onStart={start}
            onPause={() => void timer.pause()}
            onResume={() => void timer.resume()}
            onCancel={() => void timer.cancel()}
          />
          {timer.error ? <Text style={styles.error}>{timer.error}</Text> : null}
          <View style={styles.pickers}>
            <DurationPicker
              workMin={durations.workMin}
              breakMin={durations.breakMin}
              disabled={!idle}
              onChange={(next) => void durations.save(next)}
            />
            <CoursePicker options={courses} value={courseId} disabled={!idle} onChange={setCourseId} />
          </View>
        </RevealProvider>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 20, width: '100%', maxWidth: 600, alignSelf: 'center' },
  today: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
  pickers: { gap: 16 },
  error: { color: '#dc2626', textAlign: 'center' },
});
