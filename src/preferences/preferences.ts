import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Language } from '../i18n/messages';

const LINE_KEY = 'line';
const LANGUAGE_KEY = 'language';

export type Preferences = { line: string | null; language: Language | null };

/** Preferences are a convenience, so a storage failure never stops the app. */
export async function loadPreferences(): Promise<Preferences> {
  try {
    const [line, language] = await Promise.all([
      AsyncStorage.getItem(LINE_KEY),
      AsyncStorage.getItem(LANGUAGE_KEY),
    ]);
    return { line, language: language === 'es' || language === 'eu' ? language : null };
  } catch {
    return { line: null, language: null };
  }
}

const save = (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => {});

export const saveLine = (line: string) => save(LINE_KEY, line);
export const saveLanguage = (language: Language) => save(LANGUAGE_KEY, language);
