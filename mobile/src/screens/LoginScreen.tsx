import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import Button from '../components/Button';
import TextField from '../components/TextField';
import { colors } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [alertMsg, setAlertMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    setAlertMsg('');
    // Step 3 of use case G7: quick client-side check, no API call if it fails
    const e: { email?: string; password?: string } = {};
    if (!email.trim()) e.email = 'Vui lòng nhập email';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Email không hợp lệ';
    if (!password) e.password = 'Vui lòng nhập mật khẩu';
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      // On success AuthContext sets `user`, and App switches to the main screens by itself.
    } catch (err) {
      // 401 INVALID_CREDENTIALS, 429 too many tries, network error, admin account...
      setAlertMsg(err instanceof ApiError ? err.message : 'Có lỗi xảy ra');
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>TravelSpot</Text>
        <Text style={s.subtitle}>Khám phá địa điểm du lịch Việt Nam</Text>

        {!!alertMsg && (
          <View style={s.alertBox}>
            <Text style={s.alertText}>{alertMsg}</Text>
          </View>
        )}

        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="an@travelspot.local"
        />
        <TextField
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
        />

        <Button title="Đăng nhập" onPress={onSubmit} loading={submitting} />

        <Pressable onPress={() => navigation.navigate('Register')} style={{ marginTop: 16 }}>
          <Text style={s.link}>Chưa có tài khoản? Đăng ký</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 34, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  subtitle: { color: colors.textMuted, textAlign: 'center', marginBottom: 20, marginTop: 4 },
  alertBox: { backgroundColor: colors.primaryBg, borderRadius: 8, padding: 12, marginBottom: 4 },
  alertText: { color: colors.primary },
  link: { color: colors.primary, textAlign: 'center' },
});
