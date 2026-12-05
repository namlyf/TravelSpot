import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import Button from '../components/Button';
import TextField from '../components/TextField';
import { colors } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;
type Errors = { name?: string; email?: string; password?: string; confirm?: string };

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [alertMsg, setAlertMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    setAlertMsg('');
    // Same rules as the server (api.md): name 2-50, email valid <=100, password 6-72
    const e: Errors = {};
    const n = name.trim();
    const em = email.trim();
    if (n.length < 2 || n.length > 50) e.name = 'Họ tên từ 2 đến 50 ký tự';
    if (!/^\S+@\S+\.\S+$/.test(em) || em.length > 100) e.email = 'Email không hợp lệ';
    if (password.length < 6 || password.length > 72) e.password = 'Mật khẩu từ 6 đến 72 ký tự';
    if (confirm !== password) e.confirm = 'Mật khẩu nhập lại không khớp';
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSubmitting(true);
    try {
      await register(n, em, password);
      // Server logs us in on register, so App switches to the main screens by itself.
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors({ name: err.fields.name, email: err.fields.email, password: err.fields.password });
        else if (err.code === 'EMAIL_EXISTS') setErrors({ email: err.message });
        else setAlertMsg(err.message);
      } else {
        setAlertMsg('Có lỗi xảy ra');
      }
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Tạo tài khoản</Text>

        {!!alertMsg && (
          <View style={s.alertBox}>
            <Text style={s.alertText}>{alertMsg}</Text>
          </View>
        )}

        <TextField label="Họ tên" value={name} onChangeText={setName} error={errors.name} />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextField label="Mật khẩu" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry />
        <TextField label="Nhập lại mật khẩu" value={confirm} onChangeText={setConfirm} error={errors.confirm} secureTextEntry />

        <Button title="Đăng ký" onPress={onSubmit} loading={submitting} />

        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={s.link}>Đã có tài khoản? Đăng nhập</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 28, fontWeight: '800', color: colors.primary, textAlign: 'center', marginBottom: 12 },
  alertBox: { backgroundColor: colors.primaryBg, borderRadius: 8, padding: 12, marginBottom: 4 },
  alertText: { color: colors.primary },
  link: { color: colors.primary, textAlign: 'center' },
});
