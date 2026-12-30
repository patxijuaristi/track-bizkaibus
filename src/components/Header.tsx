import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { messages, type Language } from '../i18n/messages';
import { wrappable } from '../lines/lines';
import { LineBadge } from './LineBadge';
import { colors, gradients } from './theme';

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
        style={({ pressed }) => [styles.shadow, styles.line, pressed && styles.pressed]}
      >
        <LinearGradient colors={gradients.card} style={styles.lineCard}>
          {line && <LineBadge code={line} />}
          <Text style={styles.name} numberOfLines={2}>
            {line ? wrappable(lineName) : text.chooseLine}
          </Text>
          <Image source={require('../../assets/ui/chevron-down.png')} style={styles.chevron} />
        </LinearGradient>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={other === 'eu' ? 'Euskara' : 'Castellano'}
        onPress={() => onChangeLanguage(other)}
        style={({ pressed }) => [styles.shadow, styles.language, pressed && styles.pressed]}
      >
        <Text style={styles.languageText}>{other.toUpperCase()}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'stretch', gap: 10, paddingHorizontal: 12 },
  shadow: { borderRadius: 20, elevation: 8, backgroundColor: colors.surface },
  pressed: { opacity: 0.8 },
  line: { flex: 1 },
  lineCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  chevron: { width: 24, height: 24, tintColor: colors.accent },
  language: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  languageText: { fontSize: 15, fontWeight: '800', color: colors.accent },
});
