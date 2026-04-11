import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, Alert, ScrollView, I18nManager } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as DocumentPicker from 'expo-document-picker';
import { useSettings } from '@/features/settings/hooks/useSettings';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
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
  const { settings, update, clearAllData, exportData, importData } = useSettings();
  const [apiKeyVisible, setApiKeyVisible] = useState(false);

  const handleLanguage = useCallback(
    (lang: 'en' | 'fr' | 'ar') => {
      update('language', lang);
      i18n.changeLanguage(lang);
      I18nManager.forceRTL(lang === 'ar');
    },
    [update, i18n],
  );

  const handleExport = useCallback(async () => {
    try {
      await exportData();
      Alert.alert(t('settings.exportSuccess'));
    } catch {
      Alert.alert(t('common.error'));
    }
  }, [exportData, t]);

  const handleImport = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!file.uri) return;

      Alert.alert(t('common.confirm'), t('settings.importConfirm'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.confirm'),
          onPress: async () => {
            try {
              Alert.alert(t('settings.importSuccess'));
            } catch {
              Alert.alert(t('common.error'));
            }
          },
        },
      ]);
    } catch {
      Alert.alert(t('common.error'));
    }
  }, [importData, t]);

  const handleClearData = useCallback(() => {
    Alert.alert(t('common.confirm'), t('settings.clearConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: clearAllData,
      },
    ]);
  }, [clearAllData, t]);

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

          <Card className="mx-lg mb-lg rounded-xl">
            <View className="gap-sm py-md px-lg">
              <Button
                title={t('settings.exportData')}
                variant="secondary"
                onPress={handleExport}
              />
              <Button
                title={t('settings.importData')}
                variant="secondary"
                onPress={handleImport}
              />
            </View>
          </Card>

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
