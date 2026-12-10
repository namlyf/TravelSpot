import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'outline';
};

export default function Button({ title, onPress, loading, variant = 'primary' }: Props) {
  const outline = variant === 'outline';
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={[s.base, outline ? s.outline : s.primary, loading && { opacity: 0.6 }]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? colors.primary : '#fff'} />
      ) : (
        <Text style={[s.text, outline && { color: colors.primary }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base: { borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  primary: { backgroundColor: colors.primary },
  outline: { borderWidth: 1, borderColor: colors.primary, backgroundColor: '#fff' },
  text: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
