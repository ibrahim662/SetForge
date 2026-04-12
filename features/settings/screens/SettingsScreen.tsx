import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, I18nManager, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Updates from 'expo-updates';
import {
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSettings } from '@/features/settings/hooks/useSettings';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { sheetVars, useTheme } from '@/shared/design/theme';
import type { AppSettings } from '@/shared/types';

// ─── Pill Toggle ────────────────────────────────────────────────────
function PillToggle<T extends string>({
  options,
  value,
  onChange,
  labels,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  labels: Record<T, string>;
}) {
  return (
    <View className="flex-row bg-bg-tertiary rounded-xl p-xs">
      {options.map((opt) => (
        <Pressable
          key={opt}
          onPress={() => onChange(opt)}
          className={`flex-1 py-sm rounded-lg items-center ${
            value === opt ? 'bg-accent' : ''
          }`}
        >
          <Text
            className={`text-sm font-sans-medium ${
              value === opt ? 'text-text-inverse' : 'text-text-secondary'
            }`}
          >
            {labels[opt]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Stepper ────────────────────────────────────────────────────────
function Stepper({
  value,
  step,
  min,
  max,
  onChange,
  formatLabel,
}: {
  value: number;
  step: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  formatLabel: (v: number) => string;
}) {
  return (
    <View className="flex-row items-center gap-md">
      <AnimatedPressable
        scaleValue={0.85}
        onPress={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        className="w-[36px] h-[36px] rounded-full bg-bg-tertiary items-center justify-center"
      >
        <Text className="text-lg font-mono-medium text-text-primary">−</Text>
      </AnimatedPressable>
      <Text className="text-base font-mono-medium text-text-primary min-w-[60px] text-center">
        {formatLabel(value)}
      </Text>
      <AnimatedPressable
        scaleValue={0.85}
        onPress={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        className="w-[36px] h-[36px] rounded-full bg-bg-tertiary items-center justify-center"
      >
        <Text className="text-lg font-mono-medium text-text-primary">+</Text>
      </AnimatedPressable>
    </View>
  );
}

// ─── Setting Row ────────────────────────────────────────────────────
interface SettingRowProps {
  label: string;
  children: React.ReactNode;
}

const SettingRow = React.memo(function SettingRow({ label, children }: SettingRowProps) {
  return (
    <View className="py-md px-lg border-b border-border-subtle">
      <Text className="text-sm font-sans-medium text-text-secondary mb-sm">
        {label}
      </Text>
      {children}
    </View>
  );
});

const SettingsScreen = React.memo(function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { resolved } = useTheme();
  const { settings, update, clearAllData, exportData, importData } = useSettings();
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [pendingBackupJson, setPendingBackupJson] = useState<string | null>(null);
  const [pendingBackupPath, setPendingBackupPath] = useState<string | null>(null);
  const backupOptionsSheetRef = useRef<BottomSheetModal>(null);
  const restoreFailedSheetRef = useRef<BottomSheetModal>(null);
  const restoreSuccessSheetRef = useRef<BottomSheetModal>(null);
  const clearDataSheetRef = useRef<BottomSheetModal>(null);
  const backupOptionsSnapPoints = useMemo(() => ['34%'], []);
  const restoreFailedSnapPoints = useMemo(() => ['36%'], []);
  const restoreSuccessSnapPoints = useMemo(() => ['34%'], []);
  const clearDataSnapPoints = useMemo(() => ['40%'], []);
  const sheetTitleColorClass = resolved === 'dark' ? 'text-text-primary' : 'text-text-inverse';

  const handleLanguage = useCallback(
    (lang: 'en' | 'fr' | 'ar') => {
      update('language', lang);
      i18n.changeLanguage(lang);
      I18nManager.forceRTL(lang === 'ar');
    },
    [update, i18n],
  );

  const createBackupCacheFile = useCallback(async () => {
    const json = await exportData();
    const filePath = `${FileSystem.cacheDirectory ?? ''}setforge-backup.json`;
    await FileSystem.writeAsStringAsync(filePath, json, { encoding: 'utf8' });
    setPendingBackupJson(json);
    setPendingBackupPath(filePath);
    return { json, filePath };
  }, [exportData]);

  const handleShareBackup = useCallback(async () => {
    if (!pendingBackupPath) return;
    backupOptionsSheetRef.current?.dismiss();
    await Sharing.shareAsync(pendingBackupPath, {
      mimeType: 'application/json',
      dialogTitle: 'Save your SetForge backup',
      UTI: 'public.json',
    });
  }, [pendingBackupPath]);

  const handleSaveBackupToDevice = useCallback(async () => {
    if (!pendingBackupJson) return;
    const { StorageAccessFramework } = FileSystem;
    const downloadsUri = StorageAccessFramework.getUriForDirectoryInRoot('Download');
    const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync(downloadsUri);
    if (!permission.granted) {
      backupOptionsSheetRef.current?.dismiss();
      return;
    }
    const fileName = `setforge-backup-${Date.now()}`;
    const targetUri = await StorageAccessFramework.createFileAsync(
      permission.directoryUri,
      fileName,
      'application/json',
    );
    await StorageAccessFramework.writeAsStringAsync(targetUri, pendingBackupJson, {
      encoding: 'utf8',
    });
    backupOptionsSheetRef.current?.dismiss();
  }, [pendingBackupJson]);

  const handleExport = useCallback(async () => {
    if (backupLoading) return;
    setBackupLoading(true);
    try {
      const { filePath } = await createBackupCacheFile();
      if (Platform.OS === 'android') {
        setPendingBackupPath(filePath);
        backupOptionsSheetRef.current?.present();
      } else {
        await Sharing.shareAsync(filePath, {
          mimeType: 'application/json',
          dialogTitle: 'Save your SetForge backup',
          UTI: 'public.json',
        });
      }
    } finally {
      setBackupLoading(false);
    }
  }, [backupLoading, createBackupCacheFile]);

  const openRestorePicker = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const file = result.assets[0];
    if (!file.uri) return;

    setImportLoading(true);
    try {
      const json = await FileSystem.readAsStringAsync(file.uri);
      let parsed: unknown;
      try {
        parsed = JSON.parse(json);
      } catch {
        restoreFailedSheetRef.current?.present();
        return;
      }

      const isSetForgeBackup =
        typeof parsed === 'object' &&
        parsed !== null &&
        ('sf_settings' in parsed || 'sf_sessions' in parsed || 'sf_routines' in parsed);
      if (!isSetForgeBackup) {
        restoreFailedSheetRef.current?.present();
        return;
      }

      await importData(json);
      restoreSuccessSheetRef.current?.present();
    } catch {
      restoreFailedSheetRef.current?.present();
    } finally {
      setImportLoading(false);
    }
  }, [importData]);

  const handleImport = useCallback(async () => {
    if (importLoading) return;
    await openRestorePicker();
  }, [importLoading, openRestorePicker]);

  const handleRetryRestore = useCallback(() => {
    restoreFailedSheetRef.current?.dismiss();
    setTimeout(() => {
      void openRestorePicker();
    }, 150);
  }, [openRestorePicker]);

  const handleReloadAfterRestore = useCallback(() => {
    restoreSuccessSheetRef.current?.dismiss();
    void Updates.reloadAsync();
  }, []);

  const renderBackupBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={() => backupOptionsSheetRef.current?.dismiss()} />,
    [],
  );

  const renderRestoreFailedBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={() => restoreFailedSheetRef.current?.dismiss()} />,
    [],
  );

  const renderRestoreSuccessBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={() => restoreSuccessSheetRef.current?.dismiss()} />,
    [],
  );

  const handleClearData = useCallback(() => {
    clearDataSheetRef.current?.present();
  }, []);

  const handleConfirmClearData = useCallback(async () => {
    clearDataSheetRef.current?.dismiss();
    await clearAllData();
  }, [clearAllData]);

  const renderClearDataBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={() => clearDataSheetRef.current?.dismiss()} />,
    [],
  );

  return (
    <ErrorBoundary>
      <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
        <View className="px-lg py-md">
          <Text className="text-3xl font-sans-bold text-text-primary">
            {t('settings.title')}
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}>
          <Card className="mx-lg mb-lg rounded-xl">
            {/* Weight Unit — pill toggle */}
            <SettingRow label={t('settings.weightUnit')}>
              <PillToggle
                options={['kg', 'lbs'] as const}
                value={settings.weightUnit}
                onChange={(v) => update('weightUnit', v)}
                labels={{ kg: 'KG', lbs: 'LBS' }}
              />
            </SettingRow>

            {/* Default Rest Timer — ±15s stepper */}
            <SettingRow label={t('settings.defaultRest')}>
              <Stepper
                value={settings.defaultRestSeconds}
                step={15}
                min={15}
                max={300}
                onChange={(v) => update('defaultRestSeconds', v)}
                formatLabel={(v) => `${v}s`}
              />
            </SettingRow>

            {/* Theme — pill toggle */}
            <SettingRow label={t('settings.theme')}>
              <PillToggle
                options={['system', 'light', 'dark'] as const}
                value={settings.theme}
                onChange={(v) => update('theme', v)}
                labels={{
                  system: t('settings.themeSystem'),
                  light: t('settings.themeLight'),
                  dark: t('settings.themeDark'),
                }}
              />
            </SettingRow>

            {/* Haptics — pill toggle */}
            <SettingRow label={t('settings.haptics')}>
              <PillToggle
                options={['on', 'off'] as const}
                value={settings.hapticEnabled ? 'on' : 'off'}
                onChange={(v) => update('hapticEnabled', v === 'on')}
                labels={{ on: 'ON', off: 'OFF' }}
              />
            </SettingRow>

            {/* Rest timer countdown buzz — pill toggle */}
            <SettingRow label="Rest timer countdown buzz">
              <PillToggle
                options={['on', 'off'] as const}
                value={settings.restTimerCountdownBuzz ? 'on' : 'off'}
                onChange={(v) => update('restTimerCountdownBuzz', v === 'on')}
                labels={{ on: 'ON', off: 'OFF' }}
              />
            </SettingRow>

            {/* Language — pill toggle */}
            <SettingRow label={t('settings.language')}>
              <PillToggle
                options={['en', 'fr', 'ar'] as const}
                value={settings.language}
                onChange={handleLanguage}
                labels={{ en: 'EN', fr: 'FR', ar: 'عر' }}
              />
            </SettingRow>
          </Card>

          <Card className="mx-lg mb-lg rounded-xl">
            <View className="py-md px-lg">
              <Text className="text-sm font-sans-medium text-text-secondary mb-sm">
                {t('settings.claudeApiKey')}
              </Text>
              <Input
                value={settings.claudeApiKey}
                onChangeText={(text) => update('claudeApiKey', text)}
                secureTextEntry={!apiKeyVisible}
                placeholder="sk-ant-..."
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable onPress={() => setApiKeyVisible(!apiKeyVisible)} className="mt-xs">
                <Text className="text-xs font-sans text-accent">
                  {apiKeyVisible ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
          </Card>

          <Card className="mx-lg mb-lg rounded-xl overflow-hidden">
            <View className="py-md px-lg border-b border-border-subtle">
              <Text className="text-sm font-sans-medium text-text-primary mb-xs">
                Back up my data
              </Text>
              <Text className="text-xs font-sans text-text-tertiary mb-sm">
                Save all your workouts, routines, and progress to a file.
              </Text>
              <Button
                title={backupLoading ? 'Preparing backup…' : 'Back up my data'}
                variant="secondary"
                onPress={handleExport}
                loading={backupLoading}
                disabled={backupLoading}
              />
            </View>
            <View className="py-md px-lg">
              <Text className="text-sm font-sans-medium text-text-primary mb-xs">
                Restore from backup
              </Text>
              <Text className="text-xs font-sans text-text-tertiary mb-sm">
                Restore your data from a previously saved backup file.
              </Text>
              <Button
                title={importLoading ? 'Restoring…' : 'Restore from backup'}
                variant="secondary"
                onPress={handleImport}
                loading={importLoading}
                disabled={importLoading}
              />
            </View>
          </Card>

          {Platform.OS === 'android' && (
            <BottomSheetModal
              ref={backupOptionsSheetRef}
              snapPoints={backupOptionsSnapPoints}
              index={0}
              enablePanDownToClose
              backdropComponent={renderBackupBackdrop}
              style={sheetVars}
              backgroundStyle={{ backgroundColor: '#1A1A1A' }}
              handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            >
              <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 20) }}>
                <Text className={`text-base font-sans-bold mb-md ${sheetTitleColorClass}`}>Back up my data</Text>
                <Button title="Save to device" onPress={handleSaveBackupToDevice} />
                <View className="h-sm" />
                <Button title="Share or send" variant="secondary" onPress={handleShareBackup} />
              </BottomSheetView>
            </BottomSheetModal>
          )}

          <BottomSheetModal
            ref={restoreFailedSheetRef}
            snapPoints={restoreFailedSnapPoints}
            index={0}
            enablePanDownToClose
            backdropComponent={renderRestoreFailedBackdrop}
            style={sheetVars}
            backgroundStyle={{ backgroundColor: '#1A1A1A' }}
            handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 20) }}>
              <View className="items-center mb-md">
                <Text className="text-danger text-2xl font-sans-bold">✕</Text>
              </View>
              <Text className={`text-base font-sans-bold text-center mb-sm ${sheetTitleColorClass}`}>Restore failed</Text>
              <Text className="text-sm font-sans text-text-secondary text-center mb-lg">
                This file doesn't look like a SetForge backup. Please make sure you're selecting the correct file.
              </Text>
              <Button title="Try again" onPress={handleRetryRestore} />
            </BottomSheetView>
          </BottomSheetModal>

          <BottomSheetModal
            ref={restoreSuccessSheetRef}
            snapPoints={restoreSuccessSnapPoints}
            index={0}
            enablePanDownToClose
            backdropComponent={renderRestoreSuccessBackdrop}
            style={sheetVars}
            backgroundStyle={{ backgroundColor: '#1A1A1A' }}
            handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 20) }}>
              <Text className={`text-base font-sans-bold text-center mb-sm ${sheetTitleColorClass}`}>Data restored</Text>
              <Text className="text-sm font-sans text-text-secondary text-center mb-lg">
                Your data has been restored. The app will reload.
              </Text>
              <Button title="Reload app" onPress={handleReloadAfterRestore} />
            </BottomSheetView>
          </BottomSheetModal>

          <BottomSheetModal
            ref={clearDataSheetRef}
            snapPoints={clearDataSnapPoints}
            index={0}
            enablePanDownToClose
            backdropComponent={renderClearDataBackdrop}
            style={sheetVars}
            backgroundStyle={{ backgroundColor: '#1A1A1A' }}
            handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 20) }}>
              <View className="items-center mb-md">
                <Text className="text-danger text-2xl font-sans-bold">⚠</Text>
              </View>
              <Text className={`text-base font-sans-bold text-center mb-sm ${sheetTitleColorClass}`}>Clear all data?</Text>
              <Text className="text-sm font-sans text-text-secondary text-center mb-lg">
                This will permanently delete all your workouts, routines, progress, and settings. This cannot be undone.
              </Text>
              <Button title="Clear everything" variant="danger" onPress={() => void handleConfirmClearData()} />
              <View className="h-sm" />
              <Pressable onPress={() => clearDataSheetRef.current?.dismiss()} className="items-center py-sm">
                <Text className="text-sm font-sans-medium text-text-secondary">Cancel</Text>
              </Pressable>
            </BottomSheetView>
          </BottomSheetModal>

          <Card className="mx-lg mb-lg rounded-xl">
            <View className="py-md px-lg">
              <Button
                title={t('settings.clearData')}
                variant="danger"
                onPress={handleClearData}
              />
            </View>
          </Card>

          <View className="items-center py-xl">
            <Text className="text-xs font-sans text-text-tertiary">
              {t('settings.version', { version: '1.0.0' })}
            </Text>
          </View>
        </ScrollView>
      </View>
    </ErrorBoundary>
  );
});

export default SettingsScreen;
