import React from 'react';
import { Text } from 'react-native';
import { colors } from '../theme';

// Display-only stars: value 4 -> ★★★★☆ (filled in gold, rest grey)
export default function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const full = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <Text style={{ fontSize: size, color: colors.star }}>
      {'★'.repeat(full)}
      <Text style={{ color: colors.inactive }}>{'★'.repeat(5 - full)}</Text>
    </Text>
  );
}
