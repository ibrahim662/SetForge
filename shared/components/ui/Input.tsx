import React from 'react';
import { View, TextInput as RNTextInput, Text, type TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

function InputComponent({ label, error, className = '', ...rest }: InputProps) {
  return (
    <View className="gap-xs">
      {label ? (
        <Text className="text-sm font-sans-medium text-text-secondary">
          {label}
        </Text>
      ) : null}
      <RNTextInput
        className={`bg-bg-tertiary border rounded-lg h-[52px] px-lg text-base text-text-primary font-sans ${
          error ? 'border-danger' : 'border-border-default'
        } ${className}`}
        placeholderTextColor="#555555"
        {...rest}
      />
      {error ? (
        <Text className="text-xs text-danger font-sans">{error}</Text>
      ) : null}
    </View>
  );
}

export const Input = React.memo(InputComponent);
