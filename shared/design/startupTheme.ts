import { Appearance } from 'react-native';
import { darkTokens, lightTokens } from '@/shared/design/tokens';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';

type ThemeMode = 'light' | 'dark' | 'system';

function readStoredThemeModeSync(): ThemeMode {
  const raw = storage.getString(STORAGE_KEYS.SETTINGS);
  if (!raw) return 'system';

  try {
    const parsed = JSON.parse(raw) as { theme?: unknown };
    if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system') {
      return parsed.theme;
    }
  } catch {
    // fall through to system
  }

  return 'system';
}

export function getStartupResolvedThemeSync(): 'light' | 'dark' {
  const mode = readStoredThemeModeSync();
  if (mode === 'light' || mode === 'dark') return mode;
  return Appearance.getColorScheme() === 'light' ? 'light' : 'dark';
}

export function getStartupThemeModeSync(): ThemeMode {
  return readStoredThemeModeSync();
}

export function getStartupBackgroundColorSync(): string {
  return getStartupResolvedThemeSync() === 'light'
    ? lightTokens['bg-primary']
    : darkTokens['bg-primary'];
}
