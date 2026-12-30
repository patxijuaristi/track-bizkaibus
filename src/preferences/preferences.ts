import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Language } from '../i18n/messages';

const LINES_KEY = 'recentLines';
const FAVORITES_KEY = 'favoriteLines';
const LANGUAGE_KEY = 'language';
const MAX_RECENT = 5;

/** `recentLines` starts with the line in use. */
export type Preferences = {
  recentLines: string[];
  favoriteLines: string[];
  language: Language | null;
};

/** Damaged data counts as an empty list, without losing the other preferences. */
function parseLines(value: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((line): line is string => typeof line === 'string')
      : [];
  } catch {
    return [];
  }
}

/** Preferences are a convenience, so a storage failure never stops the app. */
export async function loadPreferences(): Promise<Preferences> {
  try {
    const [recent, favorites, language] = await Promise.all([
      AsyncStorage.getItem(LINES_KEY),
      AsyncStorage.getItem(FAVORITES_KEY),
      AsyncStorage.getItem(LANGUAGE_KEY),
    ]);
    return {
      recentLines: parseLines(recent),
      favoriteLines: parseLines(favorites),
      language: language === 'es' || language === 'eu' ? language : null,
    };
  } catch {
    return { recentLines: [], favoriteLines: [], language: null };
  }
}

export const addRecentLine = (lines: string[], line: string) =>
  [line, ...lines.filter((other) => other !== line)].slice(0, MAX_RECENT);

export const toggleFavorite = (lines: string[], line: string) =>
  lines.includes(line) ? lines.filter((other) => other !== line) : [...lines, line];

const save = (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => {});

export const saveRecentLines = (lines: string[]) => save(LINES_KEY, JSON.stringify(lines));
export const saveFavoriteLines = (lines: string[]) => save(FAVORITES_KEY, JSON.stringify(lines));
export const saveLanguage = (language: Language) => save(LANGUAGE_KEY, language);
