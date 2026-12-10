import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api, ApiError } from '../api/client';
import type { Category, ListResponse, PlaceCardData, ProvinceDetail } from '../api/types';
import Chip from '../components/Chip';
import CoverImage from '../components/CoverImage';
import PlaceCard from '../components/PlaceCard';
import ProvinceArticleView from '../components/ProvinceArticle';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { loadProvinceArticle, type ProvinceArticle } from '../utils/provinceArticle';
import { CATEGORY_NAMES, colors } from '../theme';
import type { MainStackParamList } from '../navigation/types';

// M4 — province info + article + category chips + places of that province (same order as web W2)
// API: GET /api/provinces/:code  and  GET /api/places?province=<code>  (both at once),
//      then the article file at `content_url` (same static HTML as the website, see utils/provinceArticle.ts)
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
  // Article is optional: if it is missing or fails to load, the rest of the screen still works
  const [article, setArticle] = useState<ProvinceArticle | null>(null);
  const [articleStatus, setArticleStatus] = useState<'loading' | 'none' | 'error' | 'ready'>('loading');

  const loadArticle = useCallback(async (contentUrl: string) => {
    setArticleStatus('loading');
    try {
      const a = await loadProvinceArticle(contentUrl);
      setArticle(a);
      setArticleStatus(a ? 'ready' : 'none');
    } catch {
      setArticleStatus('error');
    }
  }, []);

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
      void loadArticle(p.content_url);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setStatus('notfound');
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : 'Không tải được dữ liệu');
        setStatus('error');
      }
    }
  }, [code, loadArticle]);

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

        {/* ---- article (static HTML of the website, shown as text) ---- */}
        {articleStatus === 'loading' && (
          <View style={s.articleState}>
            <ActivityIndicator color={colors.primary} />
            <Text style={s.muted}>Đang tải bài giới thiệu…</Text>
          </View>
        )}
        {articleStatus === 'none' && <Text style={[s.muted, { marginTop: 12 }]}>Chưa có bài giới thiệu.</Text>}
        {articleStatus === 'error' && (
          <Pressable onPress={() => loadArticle(province.content_url)} style={{ marginTop: 12 }}>
            <Text style={s.retry}>Không tải được bài giới thiệu. Chạm để thử lại</Text>
          </Pressable>
        )}
        {articleStatus === 'ready' && article && (
          <>
            {!!article.lead && <Text style={s.lead}>{article.lead}</Text>}
            <ProvinceArticleView article={article} />
          </>
        )}

        <Text style={[s.sectionTitle, { marginTop: 28 }]}>Địa điểm ở {province.name}</Text>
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
  lead: { color: colors.text, fontSize: 16, lineHeight: 24, marginTop: 12 },
  articleState: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  retry: { color: colors.primary, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
