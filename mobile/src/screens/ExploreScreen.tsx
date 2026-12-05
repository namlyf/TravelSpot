import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api, ApiError } from '../api/client';
import type { ListResponse, Province } from '../api/types';
import CoverImage from '../components/CoverImage';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { normalize } from '../utils/format';
import { colors } from '../theme';
import type { MainStackParamList } from '../navigation/types';

// M1 — grid of active provinces + search by name
// API: GET /api/provinces?active=1

type Props = { navigation: NativeStackNavigationProp<MainStackParamList, 'Tabs'> };

export default function ExploreScreen({ navigation }: Props) {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setStatus('loading');
    try {
      const data = await api<ListResponse<Province>>('GET', '/provinces?active=1');
      setProvinces(data.items);
      setStatus('ready');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Không tải được dữ liệu');
      setStatus('error');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return q ? provinces.filter((p) => normalize(p.name).includes(q)) : provinces;
  }, [provinces, query]);

  if (status === 'loading') return <LoadingView />;
  if (status === 'error') return <ErrorView message={errorMsg} onRetry={() => load()} />;

  return (
    <View style={s.screen}>
      <TextInput
        style={s.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Tìm tỉnh / thành phố…"
        placeholderTextColor={colors.inactive}
        autoCorrect={false}
      />
      <FlatList
        data={filtered}
        keyExtractor={(p) => p.code}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 12, gap: 12, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load(true);
            }}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={<EmptyView message="Không tìm thấy tỉnh phù hợp" />}
        renderItem={({ item }) => (
          <Pressable
            style={s.card}
            onPress={() => navigation.navigate('Province', { code: item.code, name: item.name })}
          >
            <CoverImage uri={item.cover_image} style={s.image} />
            <View style={s.cardBody}>
              <Text style={s.name} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={s.count}>{item.place_count} địa điểm</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  search: {
    margin: 12,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  card: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    maxWidth: '50%',
  },
  image: { width: '100%', height: 110, backgroundColor: colors.bgSoft },
  cardBody: { padding: 10 },
  name: { fontWeight: '700', color: colors.text, fontSize: 16 },
  count: { color: colors.textMuted, marginTop: 2 },
});
