import React, { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../api/client';
import type { PlaceDetail, Review, ReviewList } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import Button from '../components/Button';
import CoverImage from '../components/CoverImage';
import Stars from '../components/Stars';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { CATEGORY_NAMES, colors } from '../theme';
import { formatDate, ratingText } from '../utils/format';
import type { MainStackParamList } from '../navigation/types';

// M5 — place detail, rating summary, review form (create / edit), review list
// API: GET /places/:id + GET /places/:id/reviews (both at once)
//      POST /places/:id/reviews (first time)   PUT /places/:id/reviews/me (edit)

type Props = NativeStackScreenProps<MainStackParamList, 'Place'>;
const MAX_CONTENT = 1000;
const REVIEWS_PER_PAGE = 5;

export default function PlaceScreen({ route }: Props) {
  const { id } = route.params;
  const { user } = useAuth();

  const [place, setPlace] = useState<PlaceDetail | null>(null);
  const [reviews, setReviews] = useState<ReviewList | null>(null);
  const [status, setStatus] = useState<'loading' | 'error' | 'notfound' | 'ready'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [visibleCount, setVisibleCount] = useState(REVIEWS_PER_PAGE);

  // review form
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState('');
  const [ratingError, setRatingError] = useState('');
  const [formAlert, setFormAlert] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // `silent` = reload after submitting: no full-screen spinner, and keep old data if it fails
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setStatus('loading');
      try {
        const [p, r] = await Promise.all([
          api<PlaceDetail>('GET', `/places/${id}`),
          api<ReviewList>('GET', `/places/${id}/reviews`),
        ]);
        setPlace(p);
        setReviews(r);
        // Already reviewed? -> pre-fill the form with the old stars and text (edit mode)
        if (p.my_review) {
          setRating(p.my_review.rating);
          setContent(p.my_review.content ?? '');
        }
        setStatus('ready');
      } catch (err) {
        if (silent) return;
        if (err instanceof ApiError && err.status === 404) {
          setStatus('notfound');
        } else {
          setErrorMsg(err instanceof ApiError ? err.message : 'Không tải được dữ liệu');
          setStatus('error');
        }
      }
    },
    [id],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const editing = !!place?.my_review;

  const onSubmit = async () => {
    setFormAlert('');
    setSuccess('');
    setRatingError('');
    // Client-side checks (use case U2, steps 3a / 3b)
    if (rating < 1) {
      setRatingError('Vui lòng chọn số sao');
      return;
    }
    if (content.length > MAX_CONTENT) return; // counter is already red

    setSubmitting(true);
    try {
      const body = { rating, content: content.trim() };
      if (editing) await api('PUT', `/places/${id}/reviews/me`, body);
      else await api('POST', `/places/${id}/reviews`, body);
      setSuccess(editing ? 'Đã cập nhật đánh giá' : 'Cảm ơn bạn đã đánh giá!');
      await load(true); // refresh average, counts, list and my_review
    } catch (err) {
      if (err instanceof ApiError && err.code === 'REVIEW_EXISTS') {
        // Reviewed from another device: reload, the form switches to edit mode by itself
        await load(true);
        setFormAlert('Bạn đã đánh giá địa điểm này, hãy cập nhật đánh giá.');
      } else if (err instanceof ApiError && err.status === 404) {
        setStatus('notfound');
      } else if (err instanceof ApiError) {
        if (err.fields?.rating) setRatingError(err.fields.rating);
        else setFormAlert(err.message);
      } else {
        setFormAlert('Có lỗi xảy ra');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'loading') return <LoadingView />;
  if (status === 'notfound') return <EmptyView message="Không tìm thấy địa điểm" />;
  if (status === 'error') return <ErrorView message={errorMsg} onRetry={() => load()} />;
  if (!place || !reviews) return null;

  const shownReviews = reviews.items.slice(0, visibleCount);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
        <CoverImage uri={place.cover_image} style={s.cover} emoji="📍" />

        {/* ---- info ---- */}
        <View style={s.section}>
          <Text style={s.category}>{CATEGORY_NAMES[place.category] ?? place.category}</Text>
          <Text style={s.title}>{place.name}</Text>
          <View style={s.row}>
            {place.avg_rating !== null && <Stars value={place.avg_rating} size={18} />}
            <Text style={s.muted}>{ratingText(place.avg_rating, place.review_count)}</Text>
          </View>
          <Text style={s.address}>📍 {place.address}</Text>
          {!!place.description && <Text style={s.description}>{place.description}</Text>}
        </View>

        {/* ---- rating summary: bars 5★ -> 1★ ---- */}
        <View style={s.section}>
          <Text style={s.h2}>Đánh giá</Text>
          {reviews.total === 0 ? (
            <Text style={s.muted}>Chưa có đánh giá nào. Hãy là người đầu tiên!</Text>
          ) : (
            [5, 4, 3, 2, 1].map((star) => {
              const count = reviews.rating_counts[String(star)] ?? 0;
              const pct = (count / reviews.total) * 100;
              return (
                <View key={star} style={s.barRow}>
                  <Text style={s.barLabel}>{star} ★</Text>
                  <View style={s.barTrack}>
                    <View style={[s.barFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={s.barCount}>{count}</Text>
                </View>
              );
            })
          )}
        </View>

        {/* ---- review form (app has no guest mode, so the user is always logged in) ---- */}
        <View style={s.section}>
          <Text style={s.h2}>{editing ? 'Sửa đánh giá của bạn' : 'Viết đánh giá'}</Text>

          {!!formAlert && (
            <View style={s.alertBox}>
              <Text style={s.alertText}>{formAlert}</Text>
            </View>
          )}
          {!!success && (
            <View style={s.successBox}>
              <Text style={s.successText}>{success}</Text>
            </View>
          )}

          {/* read-only account info; not sent to the server */}
          <Text style={s.readOnly}>
            {user?.name} · {user?.email}
          </Text>

          <View style={s.starPicker}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => {
                  setRating(n);
                  setRatingError('');
                }}
                hitSlop={6}
              >
                <Text style={[s.pickStar, { color: n <= rating ? colors.star : colors.inactive }]}>★</Text>
              </Pressable>
            ))}
          </View>
          {!!ratingError && <Text style={s.error}>{ratingError}</Text>}

          <TextInput
            style={s.textArea}
            value={content}
            onChangeText={setContent}
            multiline
            placeholder="Chia sẻ trải nghiệm của bạn (không bắt buộc)"
            placeholderTextColor={colors.inactive}
            textAlignVertical="top"
          />
          <Text style={[s.counter, content.length > MAX_CONTENT && { color: colors.primary }]}>
            {content.length}/{MAX_CONTENT}
          </Text>

          <Button
            title={editing ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
            onPress={onSubmit}
            loading={submitting}
          />
        </View>

        {/* ---- review list ---- */}
        <View style={s.section}>
          <Text style={s.h2}>Tất cả đánh giá ({reviews.total})</Text>
          {shownReviews.map((r) => (
            <ReviewItem key={r.id} review={r} />
          ))}
          {reviews.items.length > visibleCount && (
            <Pressable onPress={() => setVisibleCount((c) => c + REVIEWS_PER_PAGE)}>
              <Text style={s.more}>Xem thêm</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// One review. React Native's <Text> shows text as-is, so a review containing
// "<script>alert(1)</script>" is just displayed as plain text (no XSS in the app).
function ReviewItem({ review }: { review: Review }) {
  return (
    <View style={s.review}>
      <View style={s.reviewHead}>
        <Text style={s.reviewName}>{review.user.name}</Text>
        <Text style={s.muted}>{formatDate(review.created_at)}</Text>
      </View>
      <View style={s.row}>
        <Stars value={review.rating} />
        {review.updated_at !== null && <Text style={s.muted}>(đã sửa)</Text>}
      </View>
      {!!review.content && <Text style={s.reviewContent}>{review.content}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  cover: { width: '100%', height: 230 },
  section: { padding: 16, borderBottomWidth: 1, borderBottomColor: colors.bgSoft },
  category: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  muted: { color: colors.textMuted },
  address: { color: colors.text, marginTop: 10 },
  description: { color: colors.text, marginTop: 12, lineHeight: 22 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 10 },

  barRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 },
  barLabel: { width: 34, color: colors.text },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.bgSoft, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: colors.star },
  barCount: { width: 24, textAlign: 'right', color: colors.textMuted },

  alertBox: { backgroundColor: colors.primaryBg, borderRadius: 8, padding: 12, marginBottom: 8 },
  alertText: { color: colors.primary },
  successBox: { backgroundColor: '#e8f5e9', borderRadius: 8, padding: 12, marginBottom: 8 },
  successText: { color: '#2e7d32' },
  readOnly: { color: colors.textMuted, marginBottom: 8 },
  starPicker: { flexDirection: 'row', gap: 6 },
  pickStar: { fontSize: 36 },
  error: { color: colors.primary, marginTop: 4 },
  textArea: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    fontSize: 16,
    color: colors.text,
    marginTop: 10,
  },
  counter: { alignSelf: 'flex-end', color: colors.textMuted, marginTop: 4 },

  review: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.bgSoft },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewName: { fontWeight: '700', color: colors.text },
  reviewContent: { color: colors.text, marginTop: 6, lineHeight: 20 },
  more: { color: colors.primary, textAlign: 'center', fontWeight: '600', marginTop: 8 },
});
