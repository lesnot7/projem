import { useNavigation } from 'expo-router';
import { useEffect } from 'react';

/** useNavigation'ın varsayılan tipi `beforeRemove`u içermez; yalnızca kullandığımız alt küme. */
interface BlockNavigation {
  addListener(type: 'beforeRemove', listener: (event: { preventDefault(): void }) => void): () => void;
}

/**
 * `active` iken ekrandan çıkışı (donanım geri tuşu, başlık oku, jest) sessizce engeller.
 * Dinleyici yalnızca `active` iken kayıtlıdır.
 */
export function useBlockLeavingWhile(active: boolean): void {
  const navigation = useNavigation() as unknown as BlockNavigation;

  useEffect(() => {
    if (!active) return;
    return navigation.addListener('beforeRemove', (event) => event.preventDefault());
  }, [active, navigation]);
}
