import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Button from './Button';
import { colors } from '../theme';

// The 3 non-data states every screen needs: loading, error (with retry), empty
export function LoadingView() {
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={s.muted}>Đang tải…</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={s.center}>
      <Text style={s.error}>{message}</Text>
      <View style={{ width: 160 }}>
        <Button title="Thử lại" onPress={onRetry} variant="outline" />
      </View>
    </View>
  );
}

export function EmptyView({ message }: { message: string }) {
  return (
    <View style={s.center}>
      <Text style={s.muted}>{message}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  muted: { color: colors.textMuted, marginTop: 8, textAlign: 'center' },
  error: { color: colors.primary, textAlign: 'center' },
});
