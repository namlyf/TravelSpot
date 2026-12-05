import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api, ApiError } from '../api/client';
import type { ListResponse, Province, VisitedResponse, VisitToggleResponse } from '../api/types';
import { ErrorView, LoadingView } from '../components/StateView';
import { colors } from '../theme';

// M7 — Travel Map: grid of all 63 provinces in 3 colours (no SVG map in the app).
//   visited (red, ✓)  ·  open but not visited (light red, tappable)  ·  not open yet (grey)
// API: GET /provinces (63, each with is_visited) + GET /me/visited (counts)
//      tap -> PUT /me/visited/:code (mark) or DELETE (unmark)

export default function TravelMapScreen() {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [visitedCount, setVisitedCount] = useState(0);
  const [total, setTotal] = useState(63);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null); // province being saved
  const [message, setMessage] = useState('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setStatus('loading');
    try {
      const [list, visited] = await Promise.all([
        api<ListResponse<Province>>('GET', '/provinces'),
        api<VisitedResponse>('GET', '/me/visited'),
      ]);
      setProvinces(list.items);
      setVisitedCount(visited.visited_count);
      setTotal(visited.total);
      setStatus('ready');
    } catch (err) {
      if (silent) return;
      setErrorMsg(err instanceof ApiError ? err.message : 'Không tải được dữ liệu');
      setStatus('error');
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Reload every time this tab is shown (the web might have changed the data)
  useFocusEffect(
    useCallback(() => {
      void load(provinces.length > 0);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load]),
  );

  const onTap = async (p: Province) => {
    if (busyCode) return; // ignore taps while a request is running
    setMessage('');

    // Not visited and not open -> only a hint, no API call (use case U4, 3b)
    if (!p.is_visited && !p.is_active) {
      setMessage(`${p.name}: chưa mở`);
      return;
    }

    setBusyCode(p.code);
    try {
      const result = await api<VisitToggleResponse>(p.is_visited ? 'DELETE' : 'PUT', `/me/visited/${p.code}`);
      // Update just this province and the counter from the server's answer
      setProvinces((prev) => prev.map((x) => (x.code === result.code ? { ...x, is_visited: result.is_visited } : x)));
      setVisitedCount(result.visited_count);
      setTotal(result.total);
    } catch (err) {
      // On error nothing changed locally, so the tile keeps its old state
      setMessage(err instanceof ApiError ? err.message : 'Có lỗi xảy ra');
    } finally {
      setBusyCode(null);
    }
  };

  if (status === 'loading') return <LoadingView />;
  if (status === 'error') return <ErrorView message={errorMsg} onRetry={() => load()} />;

  const percent = total > 0 ? Math.round((visitedCount / total) * 100) : 0;

  const header = (
    <View style={s.header}>
      <Text style={s.count}>
        {visitedCount} / {total} tỉnh
      </Text>
      <View style={s.track}>
        <View style={[s.fill, { width: `${percent}%` }]} />
      </View>
      <Text style={s.muted}>Đã khám phá {percent}% Việt Nam</Text>

      <View style={s.legend}>
        <LegendItem color={colors.primary} label="Đã đến" />
        <LegendItem color={colors.primaryLight} label="Đang mở" />
        <LegendItem color={colors.disabledBg} label="Chưa mở" />
      </View>

      {!!message && <Text style={s.message}>{message}</Text>}
    </View>
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      data={provinces}
      keyExtractor={(p) => p.code}
      numColumns={3}
      ListHeaderComponent={header}
      columnWrapperStyle={{ gap: 8, paddingHorizontal: 12 }}
      contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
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
      renderItem={({ item }) => {
        const visited = !!item.is_visited;
        const bg = visited ? colors.primary : item.is_active ? colors.primaryLight : colors.disabledBg;
        const fg = visited ? '#fff' : item.is_active ? colors.text : colors.textMuted;
        return (
          <Pressable
            onPress={() => onTap(item)}
            style={[s.tile, { backgroundColor: bg }, busyCode === item.code && { opacity: 0.5 }]}
          >
            <Text style={[s.tileText, { color: fg }]} numberOfLines={2}>
              {visited ? '✓ ' : ''}
              {item.name}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={s.legendItem}>
      <View style={[s.dot, { backgroundColor: color }]} />
      <Text style={s.muted}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  header: { padding: 16 },
  count: { fontSize: 28, fontWeight: '800', color: colors.primary },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.bgSoft, overflow: 'hidden', marginTop: 8 },
  fill: { height: 10, backgroundColor: colors.primary },
  muted: { color: colors.textMuted },
  legend: { flexDirection: 'row', gap: 16, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  message: { color: colors.primary, marginTop: 10, fontWeight: '600' },
  tile: {
    flex: 1,
    minHeight: 56,
    maxWidth: '33.3%',
    borderRadius: 8,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
