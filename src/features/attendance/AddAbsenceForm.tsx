import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TYPE_LABEL, type AbsenceInput, type AbsenceType } from '@/core/attendance';
import { Button } from '@/ui/Button';
import { RevealField } from '@/ui/RevealFieldContext';
import { TextField } from '@/ui/TextField';
import { useAbsenceForm } from './useAbsenceForm';

const TYPES: AbsenceType[] = ['theory', 'practice'];

interface Props {
  allowed: Record<AbsenceType, boolean>;
  onSubmit: (input: AbsenceInput) => Promise<boolean>;
  now?: () => Date;
}

/** Devamsızlık ekleme: tarih (GG.AA.YYYY + Bugün/Dün), ders saati, tür, not. Saati olmayan tür kapalıdır. */
export function AddAbsenceForm({ allowed, onSubmit, now }: Props) {
  const form = useAbsenceForm(allowed, onSubmit, now);
  const { values, errors } = form;
  const openTypes = TYPES.filter((t) => allowed[t]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Devamsızlık ekle</Text>
      <RevealField>
        {(h) => (
          <TextField
            label="Tarih (GG.AA.YYYY)"
            value={values.date}
            onChangeText={(t) => form.setField('date', t)}
            onFocus={h.onFocus}
            onBlur={h.onBlur}
            error={errors.date}
            keyboardType="numbers-and-punctuation"
          />
        )}
      </RevealField>
      <View style={styles.row}>
        <Chip label="Bugün" onPress={() => form.setDaysAgo(0)} />
        <Chip label="Dün" onPress={() => form.setDaysAgo(1)} />
      </View>
      <RevealField>
        {(h) => (
          <TextField
            label="Ders saati"
            value={values.hours}
            onChangeText={(t) => form.setField('hours', t)}
            onFocus={h.onFocus}
            onBlur={h.onBlur}
            error={errors.hours}
            keyboardType="decimal-pad"
          />
        )}
      </RevealField>
      <View style={styles.row} accessibilityRole="radiogroup">
        {TYPES.map((t) => (
          <Chip
            key={t}
            label={TYPE_LABEL[t]}
            selected={values.type === t && allowed[t]}
            disabled={!allowed[t]}
            onPress={() => form.setField('type', t)}
          />
        ))}
      </View>
      {errors.type || openTypes.length === 0 ? (
        <Text style={styles.error}>{errors.type ?? 'Bu derste teori veya uygulama saati yok.'}</Text>
      ) : null}
      <RevealField>
        {(h) => (
          <TextField
            label="Not (opsiyonel)"
            value={values.note}
            onChangeText={(t) => form.setField('note', t)}
            onFocus={h.onFocus}
            onBlur={h.onBlur}
          />
        )}
      </RevealField>
      <Button title="Ekle" disabled={form.saving || openTypes.length === 0} onPress={() => void form.submit()} />
    </View>
  );
}

function Chip(props: { label: string; onPress: () => void; selected?: boolean; disabled?: boolean }) {
  const { label, onPress, selected = false, disabled = false } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : null, disabled ? styles.disabled : null]}
    >
      <Text style={[styles.chipText, selected ? styles.selectedText : null]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12, gap: 8 },
  title: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db' },
  selected: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  disabled: { opacity: 0.4 },
  chipText: { fontSize: 15, color: '#374151' },
  selectedText: { color: '#ffffff', fontWeight: '600' },
  error: { color: '#dc2626', fontSize: 13 },
});
