import { useNavigation } from 'expo-router';
import { useEffect } from 'react';
import { Alert } from 'react-native';

/** useNavigation'ın varsayılan tipi `beforeRemove`u içermez; yalnızca kullandığımız alt küme. */
interface GuardNavigation {
  addListener(
    type: 'beforeRemove',
    listener: (event: { preventDefault(): void; data: { action: unknown } }) => void,
  ): () => void;
  dispatch(action: unknown): void;
}

/**
 * Form değiştirilmişken ekrandan çıkışı (geri tuşu, başlık oku, jest) onaya bağlar.
 * Dinleyici yalnızca `isDirty` iken kayıtlıdır; kaydetme/silme sonrası çıkış uyarısız olur.
 */
export function useUnsavedChangesGuard(isDirty: boolean): void {
  const navigation = useNavigation() as unknown as GuardNavigation;

  useEffect(() => {
    if (!isDirty) return;
    return navigation.addListener('beforeRemove', (event) => {
      event.preventDefault();
      Alert.alert('Değişiklikler kaybolacak', 'Kaydedilmemiş değişiklikler var. Çıkılsın mı?', [
        { text: 'Düzenlemeye devam', style: 'cancel' },
        {
          text: 'Çık',
          style: 'destructive',
          onPress: () => navigation.dispatch(event.data.action),
        },
      ]);
    });
  }, [isDirty, navigation]);
}
