import { Pressable, StyleSheet, Text } from 'react-native';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Verilmezse başlık okunur; aynı başlıklı düğmeleri ayırt etmek için (ör. listedeki "Paylaş"). */
  accessibilityLabel?: string;
}

export function Button({ title, onPress, variant = 'primary', disabled = false, accessibilityLabel }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.text, variant === 'secondary' ? styles.textSecondary : null]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  primary: { backgroundColor: '#2563eb' },
  secondary: { backgroundColor: '#e5e7eb' },
  danger: { backgroundColor: '#dc2626' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  text: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  textSecondary: { color: '#111827' },
});
