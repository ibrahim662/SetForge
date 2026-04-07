import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';

interface LoadingScreenProps {
  message?: string;
}

function LoadingScreenComponent({ message }: LoadingScreenProps) {
  return (
    <View className="flex-1 bg-bg-primary items-center justify-center">
      <ActivityIndicator size="large" color="#D4F53C" />
      {message ? (
        <Text className="text-text-secondary text-sm font-sans mt-lg">
          {message}
        </Text>
      ) : null}
    </View>
  );
}

export const LoadingScreen = React.memo(LoadingScreenComponent);
