import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/shared/components/ui/Button';

export default function NotFoundScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-bg-primary items-center justify-center px-lg"
      style={{ paddingTop: insets.top }}
    >
      <Text className="text-6xl mb-lg">🔍</Text>
      <Text className="text-xl font-sans-bold text-text-primary mb-sm">
        Page Not Found
      </Text>
      <Text className="text-base font-sans text-text-secondary text-center mb-xl">
        The page you're looking for doesn't exist.
      </Text>
      <Button
        title="Go Home"
        onPress={() => router.replace('/(tabs)')}
        variant="primary"
        size="lg"
      />
    </View>
  );
}
