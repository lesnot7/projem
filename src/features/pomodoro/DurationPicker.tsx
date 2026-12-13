import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { parseMinutes, PRESETS } from '@/core/pomodoro';
import { RevealField } from '@/ui/RevealFieldContext';
import { TextField } from '@/ui/TextField';

interface Durations {
  workMin: number;
  breakMin: number;
}

interface Props extends Durations {
  disabled: boolean;
  onChange: (next: Durations) => void;
}

/** Hazır süreler (25/5, 50/10) ve özel süre (1–180 dk). Sayaç çalışırken değişmez. */
export function DurationPicker({ workMin, breakMin, disabled, onChange }: Props) {
  const preset = PRESETS.find((p) => p.workMin === workMin && p.breakMin === breakMin);
  const [custom, setCustom] = useState(!preset);
  const [work, setWork] = useState(String(workMin));
  const [brk, setBrk] = useState(String(breakMin));
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    const w = parseMinutes(work);
    const b = parseMinutes(brk);
    if (!w.ok || !b.ok) return setError(w.ok ? (b.ok ? null : b.message) : w.message);
    setError(null);
    onChange({ workMin: w.value, breakMin: b.value });
  };

  const chip = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : null, disabled ? styles.disabled : null]}
    >
      <Text style={[styles.text, selected ? styles.textSelected : null]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Süre (çalışma / mola, dakika)</Text>
      <View style={styles.row}>
        {PRESETS.map((p) =>
          chip(p.label, !custom && preset?.id === p.id, () => {
            setCustom(false);
            setWork(String(p.workMin));
            setBrk(String(p.breakMin));
            setError(null);
            onChange({ workMin: p.workMin, breakMin: p.breakMin });
          }),
        )}
        {chip('Özel', custom, () => setCustom(true))}
      </View>
      {custom ? (
        <View style={styles.row}>
          {(
            [
              ['Çalışma (dk)', work, setWork],
              ['Mola (dk)', brk, setBrk],
            ] as const
          ).map(([label, value, set]) => (
            <RevealField key={label} style={styles.flex}>
              {(h) => (
                <TextField
                  label={label}
                  value={value}
                  editable={!disabled}
                  onChangeText={set}
                  onFocus={h.onFocus}
                  onBlur={() => {
                    h.onBlur();
                    commit();
                  }}
                  keyboardType="number-pad"
                />
              )}
            </RevealField>
          ))}
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flex: { flex: 1 },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db' },
  selected: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  disabled: { opacity: 0.5 },
  text: { fontSize: 15, color: '#374151' },
  textSelected: { color: '#ffffff', fontWeight: '600' },
  error: { color: '#dc2626', fontSize: 13 },
});
