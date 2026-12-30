import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { messages, type Language } from '../i18n/messages';
import { wrappable, type LineStatus } from '../lines/lines';
import { groupLines, searchLines } from '../lines/searchLines';
import { LineBadge } from './LineBadge';
import { colors, gradients } from './theme';

const PRIVACY_URL = 'https://juaristech.com/politica-de-privacidad';

type Props = {
  language: Language;
  lines: LineStatus[];
  /** False until the first positions arrive, when no bus count is known. */
  loaded: boolean;
  selected: string | null;
  favorites: string[];
  recent: string[];
  onToggleFavorite: (line: string) => void;
  onSelect: (line: string) => void;
  onClose: () => void;
};

/** Full-screen line selector. Mount it only while it is open. */
export function LineSheet(props: Props) {
  const { language, loaded, selected, favorites, recent, onSelect, onClose } = props;
  const text = messages[language];
  const [query, setQuery] = useState('');

  // Lines change group as buses come and go. Keep the first loaded list, so that
  // rows don't move under the user's finger.
  const [frozen, setFrozen] = useState<LineStatus[] | null>(loaded ? props.lines : null);
  if (!frozen && loaded) setFrozen(props.lines);
  const lines = frozen ?? props.lines;
  // For the same reason, a line changes group the next time the selector opens.
  const [firstFavorites] = useState(favorites);

  // The data licence requires the source, and Google Play a link to the privacy policy.
  const showAbout = () =>
    Alert.alert(
      text.about,
      text.source,
      [
        { text: text.privacy, onPress: () => Linking.openURL(PRIVACY_URL).catch(() => {}) },
        { text: text.close },
      ],
      { cancelable: true },
    );

  const sections = useMemo(() => {
    const groups = groupLines(searchLines(lines, query), firstFavorites, recent);
    return [
      { title: text.favoriteLines, data: groups.favorite },
      { title: text.recentLines, data: groups.recent },
      { title: text.runningLines, data: groups.running },
      { title: loaded ? text.idleLines : text.allLines, data: groups.idle },
    ].filter((section) => section.data.length > 0);
  }, [lines, query, firstFavorites, recent, loaded, text]);

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <LinearGradient colors={gradients.card} style={styles.screen}>
          <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
            <View style={styles.top}>
              <View style={styles.titleRow}>
                <Image source={require('../../assets/bus/three-quarter.png')} style={styles.titleBus} />
                <Text style={styles.title} accessibilityRole="header">
                  {text.chooseLine}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={text.about}
                  onPress={showAbout}
                  style={styles.about}
                >
                  <Image source={require('../../assets/ui/info.png')} style={styles.aboutIcon} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={text.close}
                  onPress={onClose}
                  style={styles.close}
                >
                  <Image source={require('../../assets/ui/close.png')} style={styles.closeIcon} />
                </Pressable>
              </View>
              {/* No `value`: writing it back on every key scrambles fast typing. */}
              <TextInput
                accessibilityLabel={text.searchLines}
                placeholder={text.searchLines}
                placeholderTextColor={colors.textMuted}
                onChangeText={setQuery}
                autoCorrect={false}
                returnKeyType="search"
                style={styles.search}
              />
            </View>
            <SectionList
              style={styles.list}
              contentContainerStyle={styles.listContent}
              sections={sections}
              keyExtractor={(line) => line.code}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              stickySectionHeadersEnabled
              initialNumToRender={15}
              renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
              renderItem={({ item }) => {
                const favorite = favorites.includes(item.code);
                return (
                  <View style={[styles.row, item.code === selected && styles.rowSelected]}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: item.code === selected }}
                      onPress={() => onSelect(item.code)}
                      style={({ pressed }) => [styles.line, pressed && styles.pressed]}
                    >
                      <LineBadge code={item.code} />
                      <View style={styles.texts}>
                        <Text style={styles.name}>{wrappable(item.name)}</Text>
                        {item.busCount > 0 && (
                          <Text style={styles.count}>{text.busCount(item.busCount)}</Text>
                        )}
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        favorite ? text.removeFavorite(item.code) : text.addFavorite(item.code)
                      }
                      onPress={() => props.onToggleFavorite(item.code)}
                      style={({ pressed }) => [styles.favorite, pressed && styles.pressed]}
                    >
                      <Image
                        source={
                          favorite
                            ? require('../../assets/ui/star.png')
                            : require('../../assets/ui/star-outline.png')
                        }
                        style={[styles.star, favorite && styles.starOn]}
                      />
                    </Pressable>
                  </View>
                );
              }}
              ListEmptyComponent={<Text style={styles.empty}>{text.noLines}</Text>}
            />
          </SafeAreaView>
        </LinearGradient>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titleBus: { width: 76, height: 45, resizeMode: 'contain' },
  title: { flex: 1, fontSize: 24, fontWeight: '800', color: colors.text },
  about: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  aboutIcon: { width: 24, height: 24, tintColor: colors.textMuted },
  close: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.surfaceHigh,
  },
  closeIcon: { width: 22, height: 22, tintColor: colors.text },
  search: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.accent,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
  list: { flex: 1, backgroundColor: colors.background },
  listContent: { paddingHorizontal: 12, paddingBottom: 48 },
  section: {
    paddingHorizontal: 6,
    paddingTop: 14,
    paddingBottom: 8,
    fontSize: 13,
    fontWeight: '800',
    color: colors.accent,
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
  },
  line: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingLeft: 12,
    paddingVertical: 10,
  },
  favorite: { width: 52, alignItems: 'center', justifyContent: 'center' },
  star: { width: 24, height: 24, tintColor: colors.textMuted },
  starOn: { tintColor: colors.accent },
  rowSelected: { borderColor: colors.accent },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  count: { fontSize: 13, fontWeight: '700', color: colors.accent },
  empty: { padding: 24, fontSize: 15, textAlign: 'center', color: colors.textMuted },
});
