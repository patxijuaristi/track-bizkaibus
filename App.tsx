import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { BusMap } from './src/components/BusMap';
import { LinePicker } from './src/components/LinePicker';
import { StatusPanel } from './src/components/StatusPanel';
import { createFeedClient } from './src/feed/feedClient';
import { usePositions } from './src/feed/usePositions';
import { messages, pickLanguage, type Language } from './src/i18n/messages';
import { linesWithBusCount } from './src/lines/lines';
import { loadPreferences, saveLanguage, saveLine } from './src/preferences/preferences';

const loadPositions = createFeedClient();

const phoneLanguage = () => pickLanguage(getLocales().map((locale) => locale.languageCode));

export default function App() {
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>(phoneLanguage);
  const { positions, error, checkedAt, refresh } = usePositions(loadPositions);

  useEffect(() => {
    loadPreferences().then((saved) => {
      setLine(saved.line);
      if (saved.language) setLanguage(saved.language);
      setReady(true);
    });
  }, []);

  const lines = useMemo(() => linesWithBusCount(positions?.buses ?? []), [positions]);
  const buses = useMemo(
    () => (positions?.buses ?? []).filter((bus) => bus.line === line),
    [positions, line],
  );

  const text = messages[language];
  const otherLanguage: Language = language === 'es' ? 'eu' : 'es';

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.screen}>
        {ready && (
          <>
            <View style={styles.header}>
              <LinePicker
                lines={lines}
                selected={line}
                label={text.line}
                placeholder={text.chooseLine}
                onSelect={(code) => {
                  setLine(code);
                  saveLine(code);
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={otherLanguage === 'eu' ? 'Euskara' : 'Castellano'}
                onPress={() => {
                  setLanguage(otherLanguage);
                  saveLanguage(otherLanguage);
                }}
                style={styles.language}
              >
                <Text style={styles.languageText}>{otherLanguage.toUpperCase()}</Text>
              </Pressable>
            </View>
            <BusMap line={line} buses={buses} busTitle={text.bus} />
            <StatusPanel
              language={language}
              line={line}
              busCount={buses.length}
              positions={positions}
              error={error}
              now={checkedAt}
              onRetry={refresh}
            />
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8 },
  language: { minWidth: 56, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  languageText: { fontSize: 15, fontWeight: '700', color: '#01573c' },
});
