import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';
import { darkTokens, lightTokens } from './tokens';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: 'light' | 'dark';
  tokens: typeof darkTokens | typeof lightTokens;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system',
  resolved: 'dark',
  tokens: darkTokens,
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function useThemeVars(): Record<string, string> {
  const { resolved } = useContext(ThemeContext);
  return resolved === 'light' ? lightVars : darkVars;
}

function buildVars(tokenMap: Record<string, string>) {
  const entries: Record<string, string> = {};
  for (const [k, v] of Object.entries(tokenMap)) {
    entries[`--color-${k}`] = v;
  }
  return vars(entries);
}

const darkVars = buildVars(darkTokens);
const lightVars = buildVars(lightTokens);

/** Fixed dark-theme CSS-var style. Use on portal surfaces (e.g. bottom sheets)
 *  whose background is always dark regardless of the current app theme. */
export const sheetVars = darkVars;

interface ThemeProviderProps {
  mode: ThemeMode;
  children: React.ReactNode;
}

export function ThemeProvider({ mode, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();

  const resolved = useMemo<'light' | 'dark'>(() => {
    if (mode === 'system') return systemScheme === 'light' ? 'light' : 'dark';
    return mode;
  }, [mode, systemScheme]);

  const themeVars = resolved === 'light' ? lightVars : darkVars;
  const tokens = resolved === 'light' ? lightTokens : darkTokens;

  const contextValue = useMemo<ThemeContextValue>(
    () => ({ mode, resolved, tokens }),
    [mode, resolved, tokens],
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <View style={[{ flex: 1 }, themeVars]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}
