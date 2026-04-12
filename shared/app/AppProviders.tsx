import React, { type RefObject } from 'react';
import { View } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { ThemeProvider } from '@/shared/design/theme';
import { RepositoryProvider, type Repositories } from '@/shared/context/RepositoryContext';
import { BlurTargetContext } from '@/shared/context/BlurTargetContext';

interface AppProvidersProps {
  repos: Repositories;
  startupBg: string;
  settingsLoaded: boolean;
  theme: 'light' | 'dark' | 'system';
  startupThemeMode: 'light' | 'dark' | 'system';
  blurTargetRef: RefObject<View | null>;
  children: React.ReactNode;
}

export function AppProviders({
  repos,
  startupBg,
  settingsLoaded,
  theme,
  startupThemeMode,
  blurTargetRef,
  children,
}: AppProvidersProps) {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: startupBg }}>
      <SafeAreaProvider>
        <RepositoryProvider repos={repos}>
          <ThemeProvider mode={settingsLoaded ? theme : startupThemeMode}>
            <BlurTargetContext.Provider value={blurTargetRef}>
              <BlurTargetView ref={blurTargetRef} style={{ flex: 1, backgroundColor: startupBg }}>
                <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
              </BlurTargetView>
            </BlurTargetContext.Provider>
          </ThemeProvider>
        </RepositoryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
