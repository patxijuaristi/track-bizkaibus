import { StyleSheet, Text } from 'react-native';

import { colors } from './theme';

export function LineBadge({ code }: { code: string }) {
  return <Text style={styles.badge}>{code}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.accent,
    color: colors.onAccent,
    borderRadius: 10,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 16,
    fontWeight: '800',
  },
});
