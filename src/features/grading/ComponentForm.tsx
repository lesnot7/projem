import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useUnsavedChangesGuard } from '@/features/shared/useUnsavedChangesGuard';
import { ActionFooter } from '@/ui/ActionFooter';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/TextField';
import { useScrollIntoView } from '@/ui/useScrollIntoView';
import { deleteMessage } from './deleteMessage';
import { KindPicker } from './KindPicker';
import { KIND_LABEL } from './kindLabel';
import { useComponentForm } from './useComponentForm';

/** Not bileşeni ekleme (componentId yok) ve düzenleme formu. */
export function ComponentForm({ courseId, componentId }: { courseId: string; componentId?: string }) {
  const router = useRouter();
  const form = useComponentForm(courseId, componentId);
  const { scrollRef, scrollViewProps, groupProps, field } = useScrollIntoView();
  useUnsavedChangesGuard(form.isDirty);

  const leave = () => (router.canGoBack() ? router.back() : router.replace(`/course/${courseId}`));
  // Form ders detayının üstündedir; kaydet/sil sonrası detaya dönülür (orada sonuç yenilenir).
  useEffect(() => {
    if (!form.done) return;
    if (router.canGoBack()) router.back();
    else router.replace(`/course/${courseId}`);
  }, [form.done, router, courseId]);

  const confirmDelete = () =>
    Alert.alert('Sınav / ödevi sil', deleteMessage(form.values.name, form.deleteCascades), [
      { text: 'İptal', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void form.remove() },
    ]);

  if (form.loading) return <ActivityIndicator style={styles.center} />;
  if (form.notFound) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Sınav / ödev bulunamadı.</Text>
        <Button title="Geri dön" variant="secondary" onPress={leave} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      enabled={Platform.OS === 'android'}
      behavior={Platform.OS === 'android' ? 'height' : undefined}
    >
      <ScrollView
        ref={scrollRef}
        {...scrollViewProps}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View {...groupProps}>
          {form.isEdit ? (
            <Text style={styles.kind}>Tür: {KIND_LABEL[form.values.kind]}</Text>
          ) : (
            <KindPicker value={form.values.kind} enabled={form.kinds} onChange={form.setKind} />
          )}
          <View onLayout={field('name').onLayout}>
            <TextField
              onFocus={field('name').onFocus}
              onBlur={field('name').onBlur}
              label="Ad"
              value={form.values.name}
              onChangeText={(t) => form.setField('name', t)}
              error={form.errors.name}
              autoCapitalize="words"
            />
          </View>
          {form.showWeight ? (
            <View onLayout={field('weight').onLayout}>
              <TextField
                onFocus={field('weight').onFocus}
                onBlur={field('weight').onBlur}
                label="Ağırlık (%)"
                value={form.values.weight}
                onChangeText={(t) => form.setField('weight', t)}
                error={form.errors.weight}
                keyboardType="decimal-pad"
              />
            </View>
          ) : (
            <Text style={styles.hint}>Bütünleme ayrı ağırlık taşımaz; Final’in ağırlığını devralır.</Text>
          )}
          <View onLayout={field('score').onLayout}>
            <TextField
              onFocus={field('score').onFocus}
              onBlur={field('score').onBlur}
              label="Not (boş = girilmedi)"
              value={form.values.score}
              onChangeText={(t) => form.setField('score', t)}
              error={form.errors.score}
              keyboardType="decimal-pad"
            />
          </View>
        </View>
        {form.saveError ? <Text style={styles.error}>{form.saveError}</Text> : null}
      </ScrollView>
      <ActionFooter>
        <Button title="Kaydet" disabled={form.saving} onPress={() => void form.save()} />
        {form.isEdit ? (
          <Button title="Sil" variant="danger" disabled={form.saving} onPress={confirmDelete} />
        ) : null}
      </ActionFooter>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  message: { fontSize: 16, color: '#374151' },
  scroll: { padding: 16, paddingBottom: 16, width: '100%', maxWidth: 900, alignSelf: 'center' },
  kind: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 14 },
  hint: { fontSize: 13, color: '#6b7280', marginBottom: 14 },
  error: { color: '#dc2626', marginBottom: 12 },
});
