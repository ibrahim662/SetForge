import React from 'react';
import { View, Text } from 'react-native';
import { Button } from '@/shared/components/ui/Button';
import { useTranslation } from 'react-i18next';

interface ErrorViewProps {
  error: Error;
  onRetry?: () => void;
}

function ErrorViewComponent({ error, onRetry }: ErrorViewProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-1 items-center justify-center px-3xl py-6xl">
      <Text className="text-xl font-sans-bold text-text-primary text-center mb-sm">
        {t('common.error')}
      </Text>
      <Text className="text-base font-sans text-text-secondary text-center mb-xl">
        {error.message}
      </Text>
      {onRetry ? (
        <Button
          title={t('common.retry')}
          onPress={onRetry}
          variant="secondary"
        />
      ) : null}
    </View>
  );
}

export const ErrorView = React.memo(ErrorViewComponent);
