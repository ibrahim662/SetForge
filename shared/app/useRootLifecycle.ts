import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Platform } from 'react-native';
import { usePathname, useRootNavigationState, useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { Notifications, isExpoGo } from './bootstrap';

interface RootLifecycleState {
  updateModalVisible: boolean;
  isDownloadingUpdate: boolean;
  updateError: string;
  setUpdateModalVisible: (value: boolean) => void;
  handleUpdateNow: () => Promise<void>;
}

interface RootLifecycleInput {
  fontsLoaded: boolean;
  isReady: boolean;
  showSplash: boolean;
}

export function useRootLifecycle({
  fontsLoaded,
  isReady,
  showSplash,
}: RootLifecycleInput): RootLifecycleState {
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const pathname = usePathname();

  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [isDownloadingUpdate, setIsDownloadingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState('');

  const updateCheckFiredRef = useRef(false);
  const sessionRecoveryFiredRef = useRef(false);

  const recoverActiveSession = useCallback(() => {
    const session = useActiveSessionStore.getState().session;
    if (!session) return;
    if (pathname === '/workout/active') return;

    router.navigate('/(tabs)');
    router.navigate({
      pathname: '/workout/active',
      params: { routineId: session.routineId, dayId: session.dayId },
    });
  }, [router, pathname]);

  useEffect(() => {
    if (isExpoGo || !Notifications) return;

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (
        data?.notificationType === 'workout' &&
        typeof data.routineId === 'string' &&
        typeof data.dayId === 'string'
      ) {
        router.navigate({
          pathname: '/workout/active',
          params: { routineId: data.routineId, dayId: data.dayId },
        });
        return;
      }

      const session = useActiveSessionStore.getState().session;
      if (session) {
        router.navigate({
          pathname: '/workout/active',
          params: { routineId: session.routineId, dayId: session.dayId },
        });
      }
    });

    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      router.navigate('/(tabs)');
      return true;
    });

    return () => handler.remove();
  }, [router]);

  useEffect(() => {
    if (!navigationState?.key || sessionRecoveryFiredRef.current) return;
    sessionRecoveryFiredRef.current = true;
    recoverActiveSession();
  }, [navigationState?.key, recoverActiveSession]);

  useEffect(() => {
    if (!navigationState?.key) return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') recoverActiveSession();
    });
    return () => sub.remove();
  }, [navigationState?.key, recoverActiveSession]);

  useEffect(() => {
    if (__DEV__) return;
    if (!fontsLoaded || !isReady || showSplash) return;
    if (updateCheckFiredRef.current) return;

    updateCheckFiredRef.current = true;

    const checkForUpdate = async () => {
      try {
        const hasActiveSession = useActiveSessionStore.getState().session != null;
        if (hasActiveSession) return;

        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          setUpdateModalVisible(true);
        }
      } catch (error) {
        console.warn('[Updates] checkForUpdateAsync failed', error);
      }
    };

    void checkForUpdate();
  }, [fontsLoaded, isReady, showSplash]);

  const handleUpdateNow = useCallback(async () => {
    try {
      setUpdateError('');
      setIsDownloadingUpdate(true);
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (error) {
      console.warn('[Updates] fetch/reload failed', error);
      setUpdateError('Update failed. Please try again later.');
      setTimeout(() => {
        setUpdateModalVisible(false);
        setUpdateError('');
      }, 1500);
    } finally {
      setIsDownloadingUpdate(false);
    }
  }, []);

  return {
    updateModalVisible,
    isDownloadingUpdate,
    updateError,
    setUpdateModalVisible,
    handleUpdateNow,
  };
}
