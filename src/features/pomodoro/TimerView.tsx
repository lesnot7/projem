import { StyleSheet, Text, View } from 'react-native';

import { formatClock, PHASE_LABEL, type Phase, type TimerState } from '@/core/pomodoro';
import { Button } from '@/ui/Button';

interface Props {
  state: TimerState;
  remaining: number;
  workMin: number;
  breakMin: number;
  /** Az önce biten aşama (varsa sonraki öneri gösterilir). */
  finished: Phase | null;
  onStart: (phase: Phase, minutes: number) => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}

/** Büyük sayaç + aşamaya göre düğmeler. Otomatik geçiş yoktur: sonraki aşamayı kullanıcı başlatır. */
export function TimerView({ state, remaining, workMin, breakMin, finished, onStart, onPause, onResume, onCancel }: Props) {
  if (state.status === 'idle') {
    return (
      <View style={styles.wrap}>
        {finished ? (
          <Text accessibilityRole="alert" style={styles.done}>
            {PHASE_LABEL[finished]} bitti. {finished === 'work' ? 'Mola vermeye ne dersin?' : 'Yeni oturuma hazır mısın?'}
          </Text>
        ) : null}
        <Text style={styles.clock}>{formatClock((finished === 'work' ? breakMin : workMin) * 60_000)}</Text>
        <View style={styles.buttons}>
          <Button title={`Çalışmayı başlat (${workMin} dk)`} onPress={() => onStart('work', workMin)} />
          <Button title={`Molayı başlat (${breakMin} dk)`} variant="secondary" onPress={() => onStart('break', breakMin)} />
        </View>
      </View>
    );
  }
  const paused = state.status === 'paused';
  return (
    <View style={styles.wrap}>
      <Text style={styles.phase}>
        {PHASE_LABEL[state.phase]}
        {paused ? ' (duraklatıldı)' : ''}
      </Text>
      <Text accessibilityLabel={`Kalan süre ${formatClock(remaining)}`} style={styles.clock}>
        {formatClock(remaining)}
      </Text>
      <View style={styles.buttons}>
        <Button title={paused ? 'Devam et' : 'Duraklat'} onPress={paused ? onResume : onPause} />
        <Button title="İptal et" variant="danger" onPress={onCancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12 },
  phase: { fontSize: 16, fontWeight: '700', color: '#2563eb' },
  done: { fontSize: 15, color: '#166534', textAlign: 'center' },
  clock: { fontSize: 64, fontWeight: '700', color: '#111827', fontVariant: ['tabular-nums'] },
  buttons: { alignSelf: 'stretch', gap: 8 },
});
