import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { messages, type Language } from '../i18n/messages';
import { LineBadge } from './LineBadge';
import { colors } from './theme';

type Props = {
  language: Language;
  line: string | null;
  lineName: string;
  onOpenLines: () => void;
  onChangeLanguage: (language: Language) => void;
};

export function Header({ language, line, lineName, onOpenLines, onChangeLanguage }: Props) {
  const text = messages[language];
  const other: Language = language === 'es' ? 'eu' : 'es';

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={line ? `${text.changeLine}: ${line} ${lineName}` : text.chooseLine}
        onPress={onOpenLines}
        style={({ pressed }) => [styles.line, pressed && styles.pressed]}
      >
        {line && <LineBadge code={line} />}
        <Text style={styles.name} numberOfLines={2}>
          {line ? lineName : text.chooseLine}
        </Text>
        <Image source={require('../../assets/ui/chevron-down.png')} style={styles.chevron} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={other === 'eu' ? 'Euskara' : 'Castellano'}
        onPress={() => onChangeLanguage(other)}
        style={({ pressed }) => [styles.language, pressed && styles.languagePressed]}
      >
        <Text style={styles.languageText}>{other.toUpperCase()}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 10,
    backgroundColor: colors.brand,
  },
  line: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.brandLight },
  name: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  chevron: { width: 24, height: 24, tintColor: colors.brand },
  language: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  languagePressed: { backgroundColor: '#ffffff33' },
  languageText: { fontSize: 15, fontWeight: '700', color: colors.onBrand },
});
