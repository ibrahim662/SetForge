import React from 'react';
import { View, Text } from 'react-native';
import { Button } from '@/shared/components/ui/Button';

interface EmptyStateProps {
  icon?: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function EmptyStateComponent({
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-3xl py-6xl">
      <Text className="text-xl font-sans-bold text-text-primary text-center mb-sm">
        {title}
      </Text>
      <Text className="text-base font-sans text-text-secondary text-center mb-xl">
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="primary" />
      ) : null}
    </View>
  );
}

export const EmptyState = React.memo(EmptyStateComponent);
