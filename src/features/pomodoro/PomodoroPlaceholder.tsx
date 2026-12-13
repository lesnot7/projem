import { StyleSheet, Text, View } from 'react-native';

/** Faz 4'e kadar yer tutucu; sayaç bu fazda yazılmaz. */
export function PomodoroPlaceholder() {
  return (
    <View style={styles.center}>
      <Text style={styles.text}>Pomodoro yakında gelecek.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { fontSize: 16, color: '#4b5563' },
});
