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

import { Button } from '@/ui/Button';
import { TextField } from '@/ui/TextField';
import { useBottomInset } from '@/ui/useBottomInset';
import { useResponsiveLayout } from '@/ui/useResponsiveLayout';
import { COURSE_FORM_FIELDS } from './courseFormFields';
import { useCourseForm } from './useCourseForm';
import { useUnsavedChangesGuard } from './useUnsavedChangesGuard';

/** Yeni ders (courseId yok) ve düzenleme (courseId var) için ortak form. */
export function CourseForm({ courseId }: { courseId?: string }) {
  const router = useRouter();
  const { columns } = useResponsiveLayout();
  const bottomInset = useBottomInset();
  const form = useCourseForm(courseId);
  useUnsavedChangesGuard(form.isDirty);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // Kaydet/sil bittiğinde isDirty zaten false; çıkış uyarı çıkarmaz.
  useEffect(() => {
    if (form.done) {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }
  }, [form.done, router]);

  const confirmDelete = () => {
    const name = form.values.name.trim() || 'Bu ders';
    Alert.alert(
      'Dersi sil',
      `‘${name}’ dersi ve ona bağlı not, devamsızlık ve odak kayıtları silinecek.`,
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Sil', style: 'destructive', onPress: () => void form.remove() },
      ],
    );
  };

  if (form.loading) return <ActivityIndicator style={styles.center} />;
  if (form.notFound) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Ders bulunamadı.</Text>
        <Button title="Geri dön" variant="secondary" onPress={leave} />
      </View>
    );
  }

  // Android: klavye açılınca içerik küçülür (alt alanlar kapanmaz). iOS: ScrollView, odaktaki
  // alanı klavyenin üstüne kendisi kaydırır (başlık yüksekliği ofseti gerektirmez).
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      enabled={Platform.OS === 'android'}
      behavior={Platform.OS === 'android' ? 'height' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 16 + bottomInset }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.grid}>
          {COURSE_FORM_FIELDS.map((spec) => (
            <View key={spec.field} style={columns === 2 && !spec.full ? styles.half : styles.full}>
              <TextField
                label={spec.label}
                value={form.values[spec.field]}
                onChangeText={(text) => form.setField(spec.field, text)}
                error={form.errors[spec.field]}
                keyboardType={spec.numeric ? 'decimal-pad' : 'default'}
                autoCapitalize={spec.numeric ? 'none' : 'words'}
              />
            </View>
          ))}
        </View>
        {form.saveError ? <Text style={styles.error}>{form.saveError}</Text> : null}
        <View style={styles.actions}>
          <Button title="Kaydet" disabled={form.saving} onPress={() => void form.save()} />
          {form.isEdit ? (
            <Button title="Sil" variant="danger" disabled={form.saving} onPress={confirmDelete} />
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  message: { fontSize: 16, color: '#374151' },
  scroll: { padding: 16, width: '100%', maxWidth: 900, alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  full: { width: '100%', paddingHorizontal: 6 },
  half: { width: '50%', paddingHorizontal: 6 },
  error: { color: '#dc2626', marginBottom: 12 },
  actions: { gap: 12, marginTop: 8 },
});
