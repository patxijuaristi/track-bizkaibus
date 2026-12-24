import { useMemo, useState } from 'react';
import { Image, Modal, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { messages, type Language } from '../i18n/messages';
import type { LineStatus } from '../lines/lines';
import { groupLines, searchLines } from '../lines/searchLines';
import { LineBadge } from './LineBadge';
import { colors } from './theme';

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
        <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
          <View style={styles.top}>
            <View style={styles.titleRow}>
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
                  (pressed || item.code === selected) && styles.rowActive,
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
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand },
  top: { paddingHorizontal: 16, paddingBottom: 14, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 20, fontWeight: '700', color: colors.onBrand },
  close: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { width: 24, height: 24, tintColor: colors.onBrand },
  search: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  list: { flex: 1, backgroundColor: colors.surface },
  listContent: { paddingBottom: 48 },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand,
    backgroundColor: colors.brandLight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowActive: { backgroundColor: '#f3f6fd' },
  name: { flex: 1, fontSize: 15, color: colors.text },
  count: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  empty: { padding: 24, fontSize: 15, textAlign: 'center', color: colors.textMuted },
});
