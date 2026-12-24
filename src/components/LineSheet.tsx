import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Image, Modal, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { messages, type Language } from '../i18n/messages';
import type { LineStatus } from '../lines/lines';
import { groupLines, searchLines } from '../lines/searchLines';
import { LineBadge } from './LineBadge';
import { colors, gradients } from './theme';

type Props = {
  language: Language;
  lines: LineStatus[];
  /** False until the first positions arrive, when no bus count is known. */
  loaded: boolean;
  selected: string | null;
  recent: string[];
  onSelect: (line: string) => void;
  onClose: () => void;
};

/** Full-screen line selector. Mount it only while it is open. */
export function LineSheet(props: Props) {
  const { language, loaded, selected, recent, onSelect, onClose } = props;
  const text = messages[language];
  const [query, setQuery] = useState('');

  // Lines change group as buses come and go. Keep the first loaded list, so that
  // rows don't move under the user's finger.
  const [frozen, setFrozen] = useState<LineStatus[] | null>(loaded ? props.lines : null);
  if (!frozen && loaded) setFrozen(props.lines);
  const lines = frozen ?? props.lines;

  const sections = useMemo(() => {
    const groups = groupLines(searchLines(lines, query), recent);
    return [
      { title: text.recentLines, data: groups.recent },
      { title: text.runningLines, data: groups.running },
      { title: loaded ? text.idleLines : text.allLines, data: groups.idle },
    ].filter((section) => section.data.length > 0);
  }, [lines, query, recent, loaded, text]);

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
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: item.code === selected }}
                  onPress={() => onSelect(item.code)}
                  style={({ pressed }) => [
                    styles.row,
                    item.code === selected && styles.rowSelected,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <LineBadge code={item.code} />
                  <Text style={styles.name}>{item.name}</Text>
                  {item.busCount > 0 && (
                    <Text style={styles.count}>{text.busCount(item.busCount)}</Text>
                  )}
                </Pressable>
              )}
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
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
  },
  rowSelected: { borderColor: colors.accent },
  rowPressed: { backgroundColor: colors.surfaceHigh },
  name: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  count: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
    backgroundColor: colors.background,
  },
  empty: { padding: 24, fontSize: 15, textAlign: 'center', color: colors.textMuted },
});
