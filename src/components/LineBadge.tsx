import { StyleSheet, Text } from 'react-native';

import { colors } from './theme';

export function LineBadge({ code }: { code: string }) {
  return <Text style={styles.badge}>{code}</Text>;
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.brand,
    color: colors.onBrand,
    borderRadius: 6,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 15,
    fontWeight: '700',
  },
});
