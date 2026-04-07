import React from 'react';
import { View, type ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  elevated?: boolean;
  children: React.ReactNode;
}

function CardComponent({ elevated = false, children, className = '', ...rest }: CardProps) {
  const base = elevated
    ? 'bg-bg-tertiary border border-border-default rounded-2xl p-lg'
    : 'bg-bg-secondary border border-border-subtle rounded-2xl p-lg';

  return (
    <View className={`${base} ${className}`} {...rest}>
      {children}
    </View>
  );
}

export const Card = React.memo(CardComponent);
