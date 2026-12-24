import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Language } from '../i18n/messages';

const LINES_KEY = 'recentLines';
const LANGUAGE_KEY = 'language';
const MAX_RECENT = 5;

/** `recentLines` starts with the line in use. */
export type Preferences = { recentLines: string[]; language: Language | null };

/** Preferences are a convenience, so a storage failure never stops the app. */
export async function loadPreferences(): Promise<Preferences> {
  try {
    const [lines, language] = await Promise.all([
      AsyncStorage.getItem(LINES_KEY),
      AsyncStorage.getItem(LANGUAGE_KEY),
    ]);
    const parsed: unknown = JSON.parse(lines ?? '[]');
    return {
      recentLines: Array.isArray(parsed)
        ? parsed.filter((line): line is string => typeof line === 'string')
        : [],
      language: language === 'es' || language === 'eu' ? language : null,
    };
  } catch {
    return { recentLines: [], language: null };
  }
}

export const addRecentLine = (lines: string[], line: string) =>
  [line, ...lines.filter((other) => other !== line)].slice(0, MAX_RECENT);

const save = (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => {});

export const saveRecentLines = (lines: string[]) => save(LINES_KEY, JSON.stringify(lines));
export const saveLanguage = (language: Language) => save(LANGUAGE_KEY, language);
