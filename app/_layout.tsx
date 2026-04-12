import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { DMMono_400Regular, DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import {
  BarlowCondensed_500Medium,
  BarlowCondensed_700Bold,
} from '@expo-google-fonts/barlow-condensed';
import * as SplashScreen from 'expo-splash-screen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AppSplash } from '@/shared/components/AppSplash';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { getStartupBackgroundColorSync, getStartupThemeModeSync } from '@/shared/design/startupTheme';
import { appReady } from '@/shared/app/bootstrap';
import { repos } from '@/shared/app/repositories';
import { AppProviders } from '@/shared/app/AppProviders';
import { RootStackNavigator } from '@/shared/app/RootStackNavigator';
import { UpdateModal } from '@/shared/app/UpdateModal';
import { useRootLifecycle } from '@/shared/app/useRootLifecycle';
import '../global.css';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const startupThemeMode = getStartupThemeModeSync();
  const startupBg = getStartupBackgroundColorSync();
  const [isReady, setIsReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const theme = useSettingsStore((s) => s.theme);
  const settingsLoaded = useSettingsStore((s) => s.isLoaded);
  const blurTargetRef = useRef<View | null>(null);

  const [fontsLoaded] = useFonts({
    DM_Sans_400Regular: DMSans_400Regular,
    DM_Sans_500Medium: DMSans_500Medium,
    DM_Sans_700Bold: DMSans_700Bold,
    DM_Mono_400Regular: DMMono_400Regular,
    DM_Mono_500Medium: DMMono_500Medium,
    BarlowCondensed_500Medium,
    BarlowCondensed_700Bold,
  });

  const {
    updateModalVisible,
    isDownloadingUpdate,
    updateError,
    setUpdateModalVisible,
    handleUpdateNow,
  } = useRootLifecycle({ fontsLoaded, isReady, showSplash });

  useEffect(() => {
    let active = true;
    void appReady.then(() => {
      if (active) setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (fontsLoaded && isReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isReady]);

  if (!fontsLoaded || !isReady) {
    return null;
  }

  if (showSplash) {
    return (
      <View style={{ flex: 1, backgroundColor: startupBg }}>
        <AppSplash onDone={() => setShowSplash(false)} />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <AppProviders
        repos={repos}
        startupBg={startupBg}
        settingsLoaded={settingsLoaded}
        theme={theme}
        startupThemeMode={startupThemeMode}
        blurTargetRef={blurTargetRef}
      >
        <StatusBar style="auto" />
        <RootStackNavigator startupBg={startupBg} />
        <UpdateModal
          visible={updateModalVisible}
          isDownloadingUpdate={isDownloadingUpdate}
          updateError={updateError}
          onUpdateNow={() => void handleUpdateNow()}
          onClose={() => setUpdateModalVisible(false)}
        />
      </AppProviders>
    </ErrorBoundary>
  );
}
