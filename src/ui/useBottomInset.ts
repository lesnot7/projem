import { useContext } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

/**
 * Alt sistem çubuğu / jest alanı yüksekliği (dp). Ekranların alttaki butonları gezinti
 * çubuğuna yapışmasın diye içerik alt boşluğuna eklenir. SafeAreaProvider yoksa
 * (ör. testler) 0 döner; expo-router uygulamada provider'ı zaten kurar.
 */
export function useBottomInset(): number {
  return useContext(SafeAreaInsetsContext)?.bottom ?? 0;
}
