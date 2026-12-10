import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ProvinceArticle } from '../utils/provinceArticle';
import { colors } from '../theme';

// Same icons as the website's 3 info boxes (data-icon), drawn with emoji (no SVG library in the app)
const FACT_ICONS: Record<string, string> = { calendar: '📅', weather: '🌡️', transport: '🚆' };

// 3 info boxes (best time, climate, getting there) + the detail sections of a province article.
// The short description (lead) is shown by ProvinceScreen under the province name.
export default function ProvinceArticleView({ article }: { article: ProvinceArticle }) {
  return (
    <View>
      {article.facts.length > 0 && (
        <View style={s.facts}>
          {article.facts.map((f, i) => (
            <View key={i} style={s.fact}>
              <Text style={s.factIcon}>{FACT_ICONS[f.icon] ?? '•'}</Text>
              <View style={{ flex: 1 }}>
                {!!f.label && <Text style={s.factLabel}>{f.label}</Text>}
                {!!f.title && <Text style={s.factTitle}>{f.title}</Text>}
                {!!f.text && <Text style={s.factText}>{f.text}</Text>}
              </View>
            </View>
          ))}
        </View>
      )}

      {article.sections.map((sec, i) => (
        <View key={i} style={s.section}>
          {!!sec.title && <Text style={s.sectionTitle}>{sec.title}</Text>}
          {sec.paragraphs.map((p, j) => (
            <Text key={`p${j}`} style={s.paragraph}>
              {p}
            </Text>
          ))}
          {sec.items.map((it, j) => (
            <View key={`i${j}`} style={s.item}>
              <View style={s.bullet} />
              <Text style={s.itemText}>
                {!!it.name && <Text style={s.itemName}>{it.name}</Text>}
                {it.name && it.text ? '\n' : ''}
                {it.text}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  facts: { gap: 10, marginTop: 16 },
  fact: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  factIcon: { fontSize: 24 },
  factLabel: { color: colors.textMuted, fontSize: 12, textTransform: 'uppercase', fontWeight: '600' },
  factTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginTop: 2 },
  factText: { color: colors.textMuted, marginTop: 2, lineHeight: 19 },

  section: { marginTop: 24 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: colors.primary, marginBottom: 8 },
  paragraph: { color: colors.text, lineHeight: 22, marginBottom: 8 },
  item: { flexDirection: 'row', gap: 10, marginTop: 10 },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, marginTop: 8 },
  itemText: { flex: 1, color: colors.textMuted, lineHeight: 21 },
  itemName: { color: colors.text, fontWeight: '700' },
});
