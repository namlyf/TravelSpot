import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import Button from '../components/Button';
import { colors } from '../theme';
import { formatDate } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

// M9 — profile. `user` comes from GET /auth/me (loaded at app start, see AuthContext).
export default function AccountScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();

  return (
    <View style={s.container}>
      <View style={s.avatar}>
        <Text style={s.avatarText}>{(user?.name ?? '?').charAt(0).toUpperCase()}</Text>
      </View>
      <Text style={s.name}>{user?.name}</Text>
      <Text style={s.email}>{user?.email}</Text>
      {user && <Text style={s.muted}>Tham gia {formatDate(user.created_at)}</Text>}

      <Button title="Liên hệ / Góp ý" onPress={() => navigation.navigate('Contact')} />
      <Button title="Đăng xuất" onPress={logout} variant="outline" />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: colors.bg },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  email: { color: colors.textMuted, marginTop: 4 },
  muted: { color: colors.textMuted, marginTop: 2, marginBottom: 8 },
});
