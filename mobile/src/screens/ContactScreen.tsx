import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import Button from '../components/Button';
import TextField from '../components/TextField';
import { colors } from '../theme';

// M8 — contact info (hard-coded) + feedback form.
// API: POST /api/contacts  { name, email, message }  (token is sent automatically -> saved with user_id)

// TODO: replace with the group's real details (keep the same as web/contact.html)
const CONTACT_INFO = [
  { icon: '✉️', label: 'Email', value: 'travelspot@example.com' },
  { icon: '📞', label: 'Điện thoại', value: '0123 456 789' },
  { icon: '📍', label: 'Địa chỉ', value: 'Địa chỉ nhóm — cập nhật sau' },
  { icon: '🕒', label: 'Giờ hỗ trợ', value: '8:00 – 17:00, Thứ 2 – Thứ 6' },
];
const MIN_MESSAGE = 10;
const MAX_MESSAGE = 2000;

type Errors = { name?: string; email?: string; message?: string };

export default function ContactScreen() {
  const { user } = useAuth();
  // Name and email are pre-filled from the account (still editable) — use case U7
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [alertMsg, setAlertMsg] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    setAlertMsg('');
    setSuccess('');
    // Same rules as the server: name 2-50, valid email, message 10-2000
    const e: Errors = {};
    const n = name.trim();
    const em = email.trim();
    const m = message.trim();
    if (n.length < 2 || n.length > 50) e.name = 'Họ tên từ 2 đến 50 ký tự';
    if (!/^\S+@\S+\.\S+$/.test(em)) e.email = 'Email không hợp lệ';
    if (m.length < MIN_MESSAGE || m.length > MAX_MESSAGE) e.message = `Nội dung từ ${MIN_MESSAGE} đến ${MAX_MESSAGE} ký tự`;
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSubmitting(true);
    try {
      await api('POST', '/contacts', { name: n, email: em, message: m });
      setMessage(''); // clear the text, keep name + email
      setSuccess('Cảm ơn bạn, chúng tôi đã nhận được ý kiến!');
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors({ name: err.fields.name, email: err.fields.email, message: err.fields.message });
      } else {
        // includes 429 "sent too fast" -> server message
        setAlertMsg(err instanceof ApiError ? err.message : 'Có lỗi xảy ra');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.container}>
        <Text style={s.h2}>Thông tin liên hệ</Text>
        {CONTACT_INFO.map((c) => (
          <View key={c.label} style={s.infoRow}>
            <Text style={s.icon}>{c.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.infoLabel}>{c.label}</Text>
              <Text style={s.infoValue}>{c.value}</Text>
            </View>
          </View>
        ))}

        <Text style={[s.h2, { marginTop: 24 }]}>Gửi ý kiến cho chúng tôi</Text>

        {!!alertMsg && (
          <View style={s.alertBox}>
            <Text style={s.alertText}>{alertMsg}</Text>
          </View>
        )}
        {!!success && (
          <View style={s.successBox}>
            <Text style={s.successText}>{success}</Text>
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

        <Text style={s.label}>Nội dung</Text>
        <TextInput
          style={[s.textArea, !!errors.message && { borderColor: colors.primary }]}
          value={message}
          onChangeText={setMessage}
          multiline
          textAlignVertical="top"
          placeholder="Bạn muốn góp ý điều gì?"
          placeholderTextColor={colors.inactive}
        />
        {!!errors.message && <Text style={s.error}>{errors.message}</Text>}
        <Text style={[s.counter, message.length > MAX_MESSAGE && { color: colors.primary }]}>
          {message.length}/{MAX_MESSAGE}
        </Text>

        <Button title="Gửi" onPress={onSubmit} loading={submitting} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  icon: { fontSize: 22 },
  infoLabel: { color: colors.textMuted, fontSize: 12 },
  infoValue: { color: colors.text, fontSize: 15 },
  alertBox: { backgroundColor: colors.primaryBg, borderRadius: 8, padding: 12, marginBottom: 4 },
  alertText: { color: colors.primary },
  successBox: { backgroundColor: '#e8f5e9', borderRadius: 8, padding: 12, marginBottom: 4 },
  successText: { color: '#2e7d32' },
  label: { marginTop: 12, marginBottom: 4, color: colors.text, fontWeight: '600' },
  textArea: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    minHeight: 120,
    fontSize: 16,
    color: colors.text,
  },
  error: { color: colors.primary, marginTop: 4 },
  counter: { alignSelf: 'flex-end', color: colors.textMuted, marginTop: 4 },
});
