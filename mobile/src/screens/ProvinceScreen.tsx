import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../api/client';
import type { Category, ListResponse, PlaceCardData, ProvinceDetail } from '../api/types';
import Chip from '../components/Chip';
import CoverImage from '../components/CoverImage';
import PlaceCard from '../components/PlaceCard';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { CATEGORY_NAMES, colors } from '../theme';
import type { MainStackParamList } from '../navigation/types';

// M4 — province info + category chips + places of that province
// API: GET /api/provinces/:code  and  GET /api/places?province=<code>  (both at once)
// (No "Đã đến" button here: decided 28/11, marking is done on the Travel Map.)

type Props = NativeStackScreenProps<MainStackParamList, 'Province'>;
type Filter = 'ALL' | Category;
const CATEGORIES: Category[] = ['EAT', 'VISIT', 'STAY'];

export default function ProvinceScreen({ route, navigation }: Props) {
  const { code } = route.params;
  const [province, setProvince] = useState<ProvinceDetail | null>(null);
  const [places, setPlaces] = useState<PlaceCardData[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'notfound' | 'ready'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [p, list] = await Promise.all([
        api<ProvinceDetail>('GET', `/provinces/${code}`),
        api<ListResponse<PlaceCardData>>('GET', `/places?province=${code}`),
      ]);
      setProvince(p);
      setPlaces(list.items);
      setStatus('ready');
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setStatus('notfound');
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : 'Không tải được dữ liệu');
        setStatus('error');
      }
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  // Chip counts and filtering are done in the app (we fetched all places once)
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { ALL: places.length, EAT: 0, VISIT: 0, STAY: 0 };
    places.forEach((p) => {
      c[p.category] += 1;
    });
    return c;
  }, [places]);

  const shown = filter === 'ALL' ? places : places.filter((p) => p.category === filter);

  if (status === 'loading') return <LoadingView />;
  if (status === 'notfound') return <EmptyView message="Không tìm thấy tỉnh" />;
  if (status === 'error') return <ErrorView message={errorMsg} onRetry={load} />;
  if (!province) return null;

  const header = (
    <View>
      <CoverImage uri={province.cover_image} style={s.cover} />
      <View style={s.info}>
        <Text style={s.name}>{province.name}</Text>
        <Text style={s.muted}>{province.place_count} địa điểm</Text>
        <Text style={s.sectionTitle}>Địa điểm ở {province.name}</Text>
        <View style={s.chips}>
          <Chip label={`Tất cả (${counts.ALL})`} selected={filter === 'ALL'} onPress={() => setFilter('ALL')} />
          {CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={`${CATEGORY_NAMES[c]} (${counts[c]})`}
              selected={filter === c}
              onPress={() => setFilter(c)}
            />
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      data={shown}
      keyExtractor={(p) => String(p.id)}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyView message="Chưa có địa điểm nào" />}
      contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: 12 }}>
          <PlaceCard place={item} onPress={() => navigation.navigate('Place', { id: item.id, name: item.name })} />
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  cover: { width: '100%', height: 200 },
  info: { padding: 16 },
  name: { fontSize: 26, fontWeight: '800', color: colors.primary },
  muted: { color: colors.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 20, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
