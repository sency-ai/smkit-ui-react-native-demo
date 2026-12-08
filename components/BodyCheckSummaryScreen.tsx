import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {
  BodyCheckCategoryResult,
  BodyCheckMoveResult,
  BodyCheckReport,
  TimelineMark,
  TimelineMarkKind,
} from './bodyCheck';

type Props = {
  report: BodyCheckReport;
  /** The raw SDK summary, shown on demand. */
  rawSummary: string;
  onDone: () => void;
};

const ACCENT = '#7FD8F5';

const formatDate = (iso?: string) => {
  if (!iso) {
    return undefined;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return date
    .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(',', '')
    .toUpperCase();
};

/** A "Your starting point" screen built from a Body check report. */
const BodyCheckSummaryScreen = ({ report, rawSummary, onDone }: Props) => {
  const [showRaw, setShowRaw] = useState(false);
  const date = formatDate(report.startTime);

  return (
    <SafeAreaView style={s.container}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <View style={s.headerText}>
            <Text style={s.eyebrow}>BODY CHECK{date ? ` · ${date}` : ''}</Text>
            <Text style={s.title}>Your starting point</Text>
            <Text style={s.subtitle}>
              {report.minutes} min · {report.movesPerformed} of {report.moves.length} moves
            </Text>
          </View>
          <View style={s.ring}>
            <Text style={s.ringScore}>{report.bodyScore}</Text>
            <Text style={s.ringOf}>of 100</Text>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardEyebrow}>WHERE YOUR BODY IS TODAY</Text>
          <Text style={s.headline}>{report.headline}</Text>
          {report.categories.map(category => (
            <CategoryBar key={category.category} category={category} />
          ))}
          <Text style={s.footnote}>% = the average score of the category's moves, out of 100.</Text>
        </View>

        <Text style={s.sectionTitle}>MOVE BY MOVE</Text>
        {report.moves.map(move => (
          <MoveCard key={move.detector} move={move} />
        ))}

        {(report.heartRate || report.environment) && (
          <View style={s.card}>
            {report.heartRate && (
              <Text style={s.extra}>
                Heart rate: avg {report.heartRate.averageBpm?.toFixed(0) ?? '–'}, max{' '}
                {report.heartRate.maxBpm ?? '–'} bpm
              </Text>
            )}
            {report.environment && <Text style={s.extra}>Trained at: {report.environment}</Text>}
          </View>
        )}

        <Pressable style={s.primary} onPress={onDone}>
          <Text style={s.primaryText}>Done</Text>
        </Pressable>
        <Pressable onPress={() => setShowRaw(!showRaw)}>
          <Text style={s.link}>{showRaw ? 'Hide' : 'Show'} raw SDK summary</Text>
        </Pressable>
        {showRaw && <Text style={s.raw}>{rawSummary}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
};

const CategoryBar = ({ category }: { category: BodyCheckCategoryResult }) => {
  const tag = category.isGoal ? 'Your goal' : category.isStrength ? 'Your strength' : undefined;
  return (
    <View style={s.category}>
      <View style={s.categoryRow}>
        <Text style={[s.categoryName, !tag && s.muted]}>{category.category}</Text>
        {category.measured ? (
          <Text style={[s.categoryScore, !tag && s.muted]}>{category.score}%</Text>
        ) : (
          <Text style={s.categoryNote}>not measured</Text>
        )}
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${category.score}%` }, !tag && s.fillMuted]} />
      </View>
      <View style={s.tags}>
        {tag && <Text style={s.tag}>{tag}</Text>}
        {category.sideGap && (
          <Text style={s.tagMuted}>
            {category.sideGap.weakerSide} side −{category.sideGap.points}
          </Text>
        )}
      </View>
    </View>
  );
};

const MARK_COLORS: Record<TimelineMarkKind, string> = {
  clean: ACCENT,
  corrected: '#FFFFFF',
  outOfPosition: '#8A9BB0',
  untracked: '#5C6F88',
};
const MARK_TITLES: Record<TimelineMarkKind, [rep: string, hold: string]> = {
  clean: ['Clean', 'Clean hold'],
  corrected: ['Corrected', 'Corrected'],
  outOfPosition: ['Out of position', 'Out of position'],
  untracked: ['No tracking', 'No tracking'],
};

/** Color is the form; a hold second is filled by the part spent in position. */
const Mark = ({ kind, fill = 1, width = 14, height = 28 }: {
  kind: TimelineMarkKind;
  fill?: number;
  width?: number;
  height?: number;
}) => {
  const color = MARK_COLORS[kind];
  const filled = kind === 'clean' || kind === 'corrected';
  return (
    <View style={[s.mark, { width, height, borderColor: color }, kind === 'untracked' && s.markDashed]}>
      {filled && <View style={{ backgroundColor: color, height: height * fill }} />}
    </View>
  );
};

/** One mark per rep or held second; tap one for its form, cues and timing. */
const Timeline = ({ move }: { move: BodyCheckMoveResult }) => {
  const [selected, setSelected] = useState(0);
  const marks: TimelineMark[] = move.timeline;
  if (!marks.length) {
    return null;
  }
  const hold = move.timelineTitle?.startsWith('Hold') ?? false;
  const present = Array.from(new Set(marks.map(m => m.mark)));
  const point = marks[Math.min(selected, marks.length - 1)];
  return (
    <View style={s.timeline}>
      <Text style={s.timelineTitle}>{move.timelineTitle?.toUpperCase()}</Text>
      <View style={s.legend}>
        {present.map(kind => (
          <View key={kind} style={s.legendItem}>
            <Mark kind={kind} width={7} height={12} />
            <Text style={s.legendText}>{MARK_TITLES[kind][hold ? 1 : 0]}</Text>
          </View>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {marks.map((mark, i) => (
          <Pressable
            key={`${mark.index}-${i}`}
            onPress={() => setSelected(i)}
            style={[s.markCell, i === selected && s.markCellActive]}
            accessibilityLabel={`${mark.title}, ${mark.status}, ${mark.form}`}
          >
            <Mark kind={mark.mark} fill={mark.fill} />
            <Text style={[s.markIndex, i === selected && s.markIndexActive]}>{mark.index}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={s.markDetail}>
        <Text style={s.markDetailTitle}>
          {point.title}
          {point.bpm !== undefined ? `  ·  ${point.bpm} bpm` : ''}
        </Text>
        {hold && point.status !== point.form && <Text style={s.markDetailText}>{point.status}</Text>}
        <Text style={s.markDetailText}>{point.form}</Text>
        {point.timing ? <Text style={s.markDetailMuted}>{point.timing}</Text> : null}
      </View>
    </View>
  );
};

/** A result card: headline score, then its measured rows, then the timeline. */
const MoveCard = ({ move }: { move: BodyCheckMoveResult }) => (
  <View style={s.card}>
    <View style={s.moveHeader}>
      <View style={s.moveHeaderText}>
        <Text style={s.moveTitle}>{move.title}</Text>
        <Text style={s.moveDetail}>
          {move.category} · {move.headlineTitle}
        </Text>
      </View>
      <Text style={[s.moveScore, !move.performed && s.muted]}>{move.headline}</Text>
    </View>
    {move.metrics.map(metric => (
      <View key={metric.id} style={s.metric}>
        <Text style={s.metricTitle}>{metric.title}</Text>
        <Text style={s.metricValue}>{metric.display}</Text>
      </View>
    ))}
    <Timeline move={move} />
  </View>
);

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#102A4C' },
  content: { padding: 20, paddingBottom: 40 },
  header: { alignItems: 'center', flexDirection: 'row', marginBottom: 20 },
  headerText: { flex: 1, paddingRight: 12 },
  eyebrow: { color: ACCENT, fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 4 },
  subtitle: { color: '#C9D6E8', fontSize: 15, marginTop: 4 },
  ring: {
    alignItems: 'center',
    borderColor: ACCENT,
    borderRadius: 52,
    borderWidth: 8,
    height: 104,
    justifyContent: 'center',
    width: 104,
  },
  ringScore: { color: '#fff', fontSize: 34, fontWeight: '800' },
  ringOf: { color: '#C9D6E8', fontSize: 12 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 16,
    padding: 18,
  },
  cardEyebrow: { color: '#9FB3CC', fontSize: 12, fontWeight: '700', marginBottom: 8 },
  headline: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  category: { marginBottom: 16 },
  categoryRow: { alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between' },
  categoryName: { color: '#fff', fontSize: 17, fontWeight: '600' },
  categoryScore: { color: '#fff', fontSize: 24, fontWeight: '800' },
  categoryNote: { color: '#C9D6E8', fontSize: 13 },
  muted: { color: '#9FB3CC' },
  track: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 6,
    height: 12,
    marginTop: 8,
    overflow: 'hidden',
  },
  fill: { backgroundColor: ACCENT, borderRadius: 6, height: 12 },
  fillMuted: { backgroundColor: '#8A9BB0' },
  tags: { flexDirection: 'row', gap: 8, marginTop: 8 },
  tag: {
    backgroundColor: 'rgba(127,216,245,0.18)',
    borderRadius: 12,
    color: ACCENT,
    fontSize: 13,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagMuted: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    color: '#C9D6E8',
    fontSize: 13,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  footnote: { color: '#9FB3CC', fontSize: 12, marginTop: 4 },
  sectionTitle: { color: '#9FB3CC', fontSize: 12, fontWeight: '700', marginBottom: 8, marginTop: 4 },
  moveHeader: { alignItems: 'center', flexDirection: 'row', marginBottom: 8 },
  moveHeaderText: { flex: 1 },
  moveTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  moveDetail: { color: '#9FB3CC', fontSize: 13, marginTop: 2 },
  moveScore: { color: '#fff', fontSize: 28, fontWeight: '800' },
  metric: {
    borderTopColor: 'rgba(255,255,255,0.08)',
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  metricTitle: { color: '#C9D6E8', flex: 1, fontSize: 14, paddingRight: 8 },
  metricValue: { color: '#fff', fontSize: 14, fontWeight: '700' },
  timeline: { marginTop: 10 },
  timelineTitle: { color: '#9FB3CC', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 8 },
  legendItem: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  legendText: { color: '#9FB3CC', fontSize: 12, fontWeight: '600' },
  mark: { borderRadius: 3, borderWidth: 1.5, justifyContent: 'flex-end', overflow: 'hidden' },
  markDashed: { borderStyle: 'dashed' },
  markCell: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'transparent',
    borderRadius: 10,
    borderWidth: 1.5,
    height: 60,
    justifyContent: 'flex-end',
    marginRight: 5,
    paddingBottom: 6,
    width: 44,
  },
  markCellActive: { backgroundColor: 'rgba(127,216,245,0.12)', borderColor: ACCENT },
  markIndex: { color: '#C9D6E8', fontSize: 11, marginTop: 4 },
  markIndexActive: { color: '#fff', fontWeight: '700' },
  markDetail: { paddingTop: 8 },
  markDetailTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  markDetailText: { color: '#C9D6E8', fontSize: 13, marginTop: 2 },
  markDetailMuted: { color: '#9FB3CC', fontSize: 12, marginTop: 2 },
  extra: { color: '#C9D6E8', fontSize: 14, marginBottom: 4 },
  primary: {
    alignItems: 'center',
    backgroundColor: ACCENT,
    borderRadius: 28,
    marginTop: 8,
    paddingVertical: 16,
  },
  primaryText: { color: '#102A4C', fontSize: 18, fontWeight: '800' },
  link: { color: ACCENT, fontSize: 15, marginTop: 16, textAlign: 'center' },
  raw: { color: '#C9D6E8', fontFamily: 'Courier', fontSize: 11, marginTop: 12 },
});

export default BodyCheckSummaryScreen;
