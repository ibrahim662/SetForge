import React, { useCallback } from 'react';
import { Pressable, Text, ActivityIndicator, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  className?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-accent',
  secondary: 'bg-bg-tertiary border border-border-default',
  ghost: 'bg-transparent',
  danger: 'bg-danger',
};

const VARIANT_TEXT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'text-text-inverse',
  secondary: 'text-text-primary',
  ghost: 'text-accent',
  danger: 'text-text-primary',
};

const SIZE_CLASSES = {
  sm: 'h-[36px] px-md',
  md: 'h-[48px] px-lg',
  lg: 'h-[56px] px-xl',
};

const TEXT_SIZE_CLASSES = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
};

function ButtonComponent({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  size = 'md',
  style,
  className = '',
}: ButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
  }, [scale]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1.0, { damping: 12, stiffness: 300 });
  }, [scale]);

  return (
    <AnimatedPressable
      className={`${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} rounded-lg items-center justify-center flex-row ${disabled ? 'opacity-50' : ''} ${className}`}
      style={[animatedStyle, style]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'secondary' || variant === 'ghost' ? '#D4F53C' : '#0F0F0F'}
          size="small"
        />
      ) : (
        <Text
          className={`${VARIANT_TEXT_CLASSES[variant]} ${TEXT_SIZE_CLASSES[size]} font-sans-bold`}
        >
          {title}
        </Text>
      )}
    </AnimatedPressable>
  );
}

export const Button = React.memo(ButtonComponent);
