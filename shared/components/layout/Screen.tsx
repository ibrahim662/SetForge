import React from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenProps {
  title?: string;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
}

function ScreenComponent({ title, children, headerRight }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
      {title ? (
        <View className="flex-row items-center justify-between px-lg py-md">
          <Text className="text-3xl font-sans-bold text-text-primary">
            {title}
          </Text>
          {headerRight}
        </View>
      ) : null}
      <View className="flex-1">{children}</View>
    </View>
  );
}

export const Screen = React.memo(ScreenComponent);
