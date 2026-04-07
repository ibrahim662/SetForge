import React, { useCallback, useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

interface NumericInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  value: number;
  onValueChange: (value: number) => void;
  allowDecimal?: boolean;
}

function NumericInputComponent({
  value,
  onValueChange,
  allowDecimal = true,
  className = '',
  ...rest
}: NumericInputProps) {
  const [text, setText] = useState(value === 0 ? '' : String(value));

  const handleChange = useCallback(
    (input: string) => {
      const cleaned = allowDecimal
        ? input.replace(/[^0-9.]/g, '')
        : input.replace(/[^0-9]/g, '');
      setText(cleaned);
      const num = parseFloat(cleaned);
      if (!isNaN(num)) {
        onValueChange(num);
      } else if (cleaned === '') {
        onValueChange(0);
      }
    },
    [onValueChange, allowDecimal],
  );

  const handleFocus = useCallback(() => {
    if (value === 0) setText('');
  }, [value]);

  const handleBlur = useCallback(() => {
    setText(value === 0 ? '' : String(value));
  }, [value]);

  return (
    <TextInput
      className={`bg-bg-tertiary rounded-lg h-[64px] text-center font-mono-medium text-2xl text-text-primary ${className}`}
      keyboardType="decimal-pad"
      value={text}
      onChangeText={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholderTextColor="#555555"
      selectTextOnFocus
      {...rest}
    />
  );
}

export const NumericInput = React.memo(NumericInputComponent);
