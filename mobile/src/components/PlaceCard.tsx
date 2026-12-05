import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PlaceCardData } from '../api/types';
import { CATEGORY_NAMES, colors } from '../theme';
import { ratingText } from '../utils/format';
import CoverImage from './CoverImage';
import Stars from './Stars';

// One row in the places list: photo | category, name, address, rating
export default function PlaceCard({ place, onPress }: { place: PlaceCardData; onPress: () => void }) {
  return (
    <Pressable style={s.card} onPress={onPress}>
      <CoverImage uri={place.cover_image} style={s.image} emoji="📍" />
      <View style={s.body}>
        <Text style={s.category}>{CATEGORY_NAMES[place.category] ?? place.category}</Text>
        <Text style={s.name} numberOfLines={2}>
          {place.name}
        </Text>
        <Text style={s.address} numberOfLines={1}>
          {place.address}
        </Text>
        <View style={s.ratingRow}>
          {place.avg_rating !== null && <Stars value={place.avg_rating} />}
          <Text style={s.ratingText}>{ratingText(place.avg_rating, place.review_count)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  image: { width: 100, height: 100 },
  body: { flex: 1, padding: 10, justifyContent: 'center' },
  category: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  name: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 2 },
  address: { color: colors.textMuted, marginTop: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  ratingText: { color: colors.textMuted, fontSize: 12 },
});
