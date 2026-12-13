import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { deleteCascadesToMakeup, hasWeightField } from '@/core/grading';
import { RevealField } from '@/ui/RevealFieldContext';
import { TextField } from '@/ui/TextField';
import type { GradeComponent } from '@/types/entities';
import { deleteMessage } from './deleteMessage';
import { KIND_LABEL } from './kindLabel';
import { useInlineComponent } from './useInlineComponent';

interface Props {
  component: GradeComponent;
  /** Dersin tüm aktif bileşenleri (silme kaskadı için). */
  all: readonly GradeComponent[];
  /** Bütünleme girildiği için hesapta geçersiz kalan Final mı? */
  replaced: boolean;
  autoFocus: boolean;
  onSaved: () => void;
  onDelete: (id: string) => void;
}

/** Satır içi düzenlenebilir sınav kartı: ad, (tür etiketi), ağırlık, not, sil. */
export function ComponentCard({ component: c, all, replaced, autoFocus, onSaved, onDelete }: Props) {
  const form = useInlineComponent(c, onSaved);
  const { values, errors, setField, commit } = form;

  const confirmDelete = () =>
    Alert.alert('Sınav / ödevi sil', deleteMessage(values.name, deleteCascadesToMakeup(c, all)), [
      { text: 'İptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => onDelete(c.id) },
    ]);

  // Odak/bırakma: klavye açılınca alan görünür kalsın (ders detayı ScrollView'ı sağlar).
  const onBlurWith = (h: { onBlur: () => void }) => () => {
    h.onBlur();
    void commit();
  };

  return (
    <View style={[styles.card, replaced ? styles.replaced : null]}>
      <View style={styles.header}>
        <RevealField style={styles.flex}>
          {(h) => (
            <TextField
              label="Ad"
              placeholder="Vize, Final, Quiz..."
              value={values.name}
              onChangeText={(t) => setField('name', t)}
              onFocus={h.onFocus}
              onBlur={onBlurWith(h)}
              error={errors.name}
              autoFocus={autoFocus}
              selectTextOnFocus={autoFocus}
              autoCapitalize="words"
            />
          )}
        </RevealField>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${values.name || 'Sınav'} sil`}
          onPress={confirmDelete}
          hitSlop={8}
          style={styles.delete}
        >
          <Text style={styles.deleteText}>🗑</Text>
        </Pressable>
      </View>
      {c.kind === 'regular' ? null : <Text style={styles.kind}>{KIND_LABEL[c.kind]}</Text>}
      <View style={styles.row}>
        {hasWeightField(c.kind) ? (
          <RevealField style={styles.flex}>
            {(h) => (
              <TextField
                label="Ağırlık (%)"
                value={values.weight}
                onChangeText={(t) => setField('weight', t)}
                onFocus={h.onFocus}
                onBlur={onBlurWith(h)}
                error={errors.weight}
                keyboardType="decimal-pad"
              />
            )}
          </RevealField>
        ) : (
          <Text style={[styles.flex, styles.hint]}>Final yerine geçer</Text>
        )}
        <RevealField style={styles.flex}>
          {(h) => (
            <TextField
              label="Not (0–100)"
              value={values.score}
              onChangeText={(t) => setField('score', t)}
              onFocus={h.onFocus}
              onBlur={onBlurWith(h)}
              error={errors.score}
              keyboardType="decimal-pad"
            />
          )}
        </RevealField>
      </View>
      {replaced ? <Text style={styles.hint}>(Yerine bütünleme geçerli)</Text> : null}
      {form.saveError ? <Text style={styles.error}>{form.saveError}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12 },
  replaced: { opacity: 0.7 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  delete: { paddingTop: 26, paddingHorizontal: 6 },
  deleteText: { fontSize: 20 },
  kind: { fontSize: 12, fontWeight: '700', color: '#2563eb', marginBottom: 8 },
  hint: { fontSize: 13, color: '#6b7280', fontStyle: 'italic', alignSelf: 'center' },
  error: { color: '#dc2626', fontSize: 13 },
});
