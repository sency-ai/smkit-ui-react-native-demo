import { SMWorkoutLibrary } from '@sency/react-native-smkit-ui';

const { UIElement, ScoringType } = SMWorkoutLibrary;

export type BodyCheckCategory = 'Mobility' | 'Lower body' | 'Balance' | 'Cardio';

/**
 * How a move is scored:
 * - `measuredHold`: Max ROM × average in-position technique.
 * - `sideBend`: the SDK score shown as `score / 2 + 50`.
 * - `speed`: the SDK speed score, with the reps done.
 */
export type BodyCheckScoring = 'measuredHold' | 'sideBend' | 'speed';

export type BodyCheckMove = {
  detector: string;
  title: string;
  category: BodyCheckCategory;
  seconds: number;
  scoring: BodyCheckScoring;
  uiElements: SMWorkoutLibrary.UIElement[];
  /** The SDK scoring params for this move. */
  params: {
    type: SMWorkoutLibrary.ScoringType;
    scoreFactor: number;
    targetTime: number | null;
    targetReps: number | null;
    /** The feedback type whose range is scored; required by `rom` scoring. */
    targetRom: string | null;
  };
  summaryTitle: string;
  summarySubTitle: string;
  summaryMainMetricTitle: string;
  options?: SMWorkoutLibrary.ExerciseOptions;
};

const HOLD_UI = [UIElement.Timer, UIElement.GaugeOfMotion, UIElement.CountdownTimer];
const rom = (targetRom: string, scoreFactor = 0.5) =>
  ({ type: ScoringType.Rom, scoreFactor, targetTime: 20, targetReps: null, targetRom });
const time = () => ({ type: ScoringType.Time, scoreFactor: 0.5, targetTime: 20, targetReps: null, targetRom: null });

/**
 * The Body check: six mobility and balance holds and High knees, 20 seconds each, with the
 * phone on the floor. Categories are this app's choice.
 */
export const BODY_CHECK_MOVES: BodyCheckMove[] = [
  {
    detector: 'StandingSideBendRight', title: 'Standing Side Bend — Right', category: 'Mobility', seconds: 20,
    scoring: 'sideBend', uiElements: HOLD_UI, params: rom('StandingSideBendLateralTorsoFlex'),
    summaryTitle: 'Standing Side Bend — Right', summarySubTitle: 'Right-side lateral flexion assessment',
    summaryMainMetricTitle: 'Range of motion', options: { side: 'right', internalInsightsKey: 'StandingSideBend' },
  },
  {
    detector: 'StandingSideBendLeft', title: 'Standing Side Bend — Left', category: 'Mobility', seconds: 20,
    scoring: 'sideBend', uiElements: HOLD_UI, params: rom('StandingSideBendLateralTorsoFlex'),
    summaryTitle: 'Standing Side Bend — Left', summarySubTitle: 'Left-side lateral flexion assessment',
    summaryMainMetricTitle: 'Range of motion', options: { side: 'left', internalInsightsKey: 'StandingSideBend' },
  },
  {
    detector: 'JeffersonCurl', title: 'Jefferson Curl', category: 'Mobility', seconds: 20,
    scoring: 'measuredHold', uiElements: HOLD_UI, params: rom('JeffersonCurlHandsReach'),
    summaryTitle: 'Jefferson Curl', summarySubTitle: 'Controlled forward-flexion assessment',
    summaryMainMetricTitle: 'Range of motion', options: { internalInsightsKey: 'JeffersonCurl' },
  },
  {
    detector: 'SquatRegularOverheadStatic', title: 'Overhead Squat', category: 'Lower body', seconds: 20,
    scoring: 'measuredHold', uiElements: HOLD_UI, params: rom('HipCreaseDepth', 0.9),
    summaryTitle: 'Overhead Squat', summarySubTitle: 'Static overhead-squat mobility assessment',
    summaryMainMetricTitle: 'Hip crease depth',
  },
  {
    detector: 'StandingKneeRaiseRight', title: 'Single-Leg Raise — Right', category: 'Balance', seconds: 20,
    scoring: 'measuredHold', uiElements: HOLD_UI, params: time(),
    summaryTitle: 'Single-Leg Raise — Right', summarySubTitle: 'Right knee-raise balance assessment',
    summaryMainMetricTitle: 'Time in position', options: { side: 'right' },
  },
  {
    detector: 'StandingKneeRaiseLeft', title: 'Single-Leg Raise — Left', category: 'Balance', seconds: 20,
    scoring: 'measuredHold', uiElements: HOLD_UI, params: time(),
    summaryTitle: 'Single-Leg Raise — Left', summarySubTitle: 'Left knee-raise balance assessment',
    summaryMainMetricTitle: 'Time in position', options: { side: 'left' },
  },
  {
    detector: 'HighKnees', title: 'High Knees', category: 'Cardio', seconds: 20,
    scoring: 'speed', uiElements: [UIElement.Timer, UIElement.RepsCounter],
    params: { type: ScoringType.Reps, scoreFactor: 0.8, targetTime: null, targetReps: 20, targetRom: null },
    summaryTitle: 'High Knees', summarySubTitle: 'High knees for 20 seconds',
    summaryMainMetricTitle: 'Repetitions', options: { guidanceMode: false },
  },
];

/**
 * The Body check skeleton: small glowing dots with no connecting lines. The other skeleton values
 * keep their defaults.
 */
export const BODY_CHECK_SKELETON = {
  skeletonHidden: false,
  skeletonPreset: SMWorkoutLibrary.SkeletonPreset.MinimalDots,
  skeletonConnectionStyle: SMWorkoutLibrary.SkeletonConnectionStyle.None,
  skeletonDotsGlow: 1,
  skeletonLineWidthScale: 0.5,
} as const;

/** High knees reps that count as a full speed score when the SDK reports none. */
export const HIGH_KNEES_FULL_SPEED_REPS = 20;

export const BODY_CHECK_CATEGORIES: Record<string, BodyCheckCategory> = Object.fromEntries(
  BODY_CHECK_MOVES.map(move => [move.detector, move.category]),
);

/**
 * The Body check as a regular workout, started with `startCustomWorkout`, so no user-data
 * (age/gender) screen is shown. The phone is on the floor, adaptive ROM and guidance suggestions
 * are off, and the second side of a Right→Left pair gets the short intro.
 */
export const bodyCheckWorkout = () =>
  new SMWorkoutLibrary.SMWorkout(
    'demo-body-check',
    'Body check',
    null,
    null,
    BODY_CHECK_MOVES.map((move, index) => {
      const previous = BODY_CHECK_MOVES[index - 1]?.detector;
      const secondSide = previous !== undefined && previous.replace('Right', 'Left') === move.detector
        && previous !== move.detector;
      const { type, scoreFactor, targetTime, targetReps, targetRom } = move.params;
      return new SMWorkoutLibrary.SMExercise(
        move.title,
        move.seconds,
        move.detector,
        secondSide ? `${move.detector}Shortintro` : null,
        move.uiElements,
        move.detector,
        null,
        new SMWorkoutLibrary.SMScoringParams(type, scoreFactor, targetTime, targetReps, targetRom, null),
        {
          phonePosition: SMWorkoutLibrary.PhonePosition.Floor,
          adaptiveRomFeedbackEnabled: false,
          enableGuidanceModeSuggestion: false,
          ...(secondSide ? { shortIntro: true } : {}),
          ...move.options,
        },
      );
    }),
    null,
    null,
    null,
  );

type Json = Record<string, unknown>;

const num = (value: unknown): number | undefined => {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined;
};
const clamp01 = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
/** SDK scores are 0–100 or 0–1; this returns 0–1. */
const normalize = (value: unknown): number | undefined => {
  const n = num(value);
  return n === undefined ? undefined : clamp01(n > 1 ? n / 100 : n);
};
const percent = (value01: number) => Math.round(clamp01(value01) * 100);
const average = (values: number[]) =>
  values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : undefined;

// ---------- Per-rep / per-held-second record (interval_insights) ----------

/** One row of `interval_insights`: a rep, or one second of a hold. Offsets in ms from the exercise start. */
export type FormIntervalRow = {
  kind: string;
  index: number;
  startMs: number;
  endMs: number;
  form: string;
  feedbackIds: string[];
  trackedMs?: number;
  inPositionMs?: number;
  cleanMs?: number;
  bpm?: number;
};

export type TimelineMarkKind = 'clean' | 'corrected' | 'outOfPosition' | 'untracked';

/** One mark of the rep or hold timeline. */
export type TimelineMark = {
  index: number;
  mark: TimelineMarkKind;
  /** 0–1: the part of a hold second spent in position (1 for reps). */
  fill: number;
  title: string;
  status: string;
  /** Form and cues, e.g. "Form correction · Knees Inward". */
  form: string;
  timing: string;
  bpm?: number;
};

const readRows = (value: unknown): FormIntervalRow[] =>
  (Array.isArray(value) ? value : []).flatMap(row => {
    if (!row || typeof row !== 'object') {
      return [];
    }
    const r = row as Json;
    const startMs = num(r.startMs) ?? 0;
    const endMs = num(r.endMs) ?? startMs;
    return [{
      kind: String(r.kind ?? ''),
      index: num(r.index) ?? 0,
      startMs,
      endMs,
      form: String(r.form ?? 'unknown'),
      feedbackIds: Array.isArray(r.feedbackIds) ? r.feedbackIds.map(String) : [],
      trackedMs: num(r.trackedMs),
      inPositionMs: num(r.inPositionMs),
      cleanMs: num(r.cleanMs),
      bpm: num(r.bpm),
    }];
  });

const spaced = (id: string) => id.replace(/([a-z])([A-Z])/g, '$1 $2');
const secondsText = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

export function timelineMarks(rows: FormIntervalRow[]): TimelineMark[] {
  return rows.map(row => {
    const hold = row.kind === 'holdSecond';
    const length = row.endMs - row.startMs;
    const tracked = (row.trackedMs ?? 0) > 0;
    const held = row.inPositionMs ?? 0;
    let mark: TimelineMarkKind;
    let status: string;
    if (hold) {
      mark = !tracked ? 'untracked' : held <= 0 ? 'outOfPosition' : row.form === 'correction' ? 'corrected' : 'clean';
      status = !tracked ? 'Tracking unavailable' : held <= 0 ? 'Out of position'
        : held >= length ? 'In position' : 'Partly in position';
    } else {
      mark = row.form === 'clean' ? 'clean' : row.form === 'correction' ? 'corrected' : 'untracked';
      status = row.form === 'clean' ? 'Clean form' : row.form === 'correction' ? 'Form correction' : 'Tracking unavailable';
    }
    const formStatus = { clean: 'Clean form', correction: 'Form correction', outOfPosition: 'Out of position' }[
      row.form as 'clean' | 'correction' | 'outOfPosition'
    ] ?? 'Tracking unavailable';
    const timing = hold
      ? tracked ? `${secondsText(held)} in position of ${secondsText(length)}` : secondsText(length)
      : row.startMs > 0 && length > 0 ? `${secondsText(length)} since previous rep` : '';
    return {
      index: row.index,
      mark,
      fill: hold && row.inPositionMs !== undefined && length > 0 ? clamp01(held / length) : 1,
      title: `${hold ? 'Hold second' : 'Rep'} ${row.index}`,
      status,
      form: [formStatus, ...row.feedbackIds.map(spaced)].join(' · '),
      timing,
      ...(row.bpm !== undefined ? { bpm: row.bpm } : {}),
    };
  });
}

/** Seconds in position from the per-second record, capped to the exercise length. */
const heldSecondsFrom = (rows: FormIntervalRow[], limitSeconds: number) => {
  const seconds = rows.filter(r => r.kind === 'holdSecond');
  if (!seconds.some(r => (r.trackedMs ?? 0) > 0)) {
    return undefined;
  }
  const ms = seconds.reduce((sum, r) => sum + Math.max(0, r.inPositionMs ?? 0), 0);
  return Math.min(ms / 1000, limitSeconds);
};

/**
 * Average in-position technique from the per-second record: the share of in-position time
 * with clean form.
 */
const inPositionTechniqueFrom = (rows: FormIntervalRow[]) => {
  const seconds = rows.filter(r => r.kind === 'holdSecond' && (r.inPositionMs ?? 0) > 0);
  const inPosition = seconds.reduce((sum, r) => sum + (r.inPositionMs ?? 0), 0);
  if (inPosition <= 0) {
    return undefined;
  }
  const clean = seconds.reduce((sum, r) => sum + Math.min(r.cleanMs ?? 0, r.inPositionMs ?? 0), 0);
  return clamp01(clean / inPosition);
};

// ---------- Report ----------

export type BodyCheckMetric = {
  id: string;
  title: string;
  /** 0–1 for percentages and time, the count for repetitions. */
  value: number;
  display: string;
};

export type BodyCheckMoveResult = {
  detector: string;
  title: string;
  category: BodyCheckCategory;
  performed: boolean;
  /** "Final score", "Speed score" or "Not performed". */
  headlineTitle: string;
  /** 0–100; 0 when not performed. */
  score: number;
  /** "62%", or "—" when not performed. */
  headline: string;
  metrics: BodyCheckMetric[];
  /** High knees: reps done. */
  reps?: number;
  timeline: TimelineMark[];
  /** "Hold timeline · seconds" or "Rep timeline". */
  timelineTitle?: string;
};

export type BodyCheckCategoryResult = {
  category: BodyCheckCategory;
  /** 0–100: average score of the category's performed moves; 0 when none. */
  score: number;
  measured: boolean;
  isGoal: boolean;
  isStrength: boolean;
  /** For left/right pairs: the side difference in points, when both sides were performed. */
  sideGap?: { weakerSide: 'left' | 'right'; points: number };
};

export type BodyCheckReport = {
  /** 0–100: average of the performed moves' scores. */
  bodyScore: number;
  headline: string;
  categories: BodyCheckCategoryResult[];
  moves: BodyCheckMoveResult[];
  movesPerformed: number;
  minutes: number;
  startTime?: string;
  heartRate?: { averageBpm?: number; maxBpm?: number };
  environment?: string;
};

/** Under this many seconds in position a hold was not performed. */
const MINIMUM_PERFORMED_SECONDS = 2;

const timeRow = (seconds: number, total: number): BodyCheckMetric => {
  const held = Math.floor(Math.min(seconds, total) * 10 + 0.000001) / 10;
  const label = Number.isInteger(held) ? String(held) : held.toFixed(1);
  return { id: 'TimeInPosition', title: 'Time in position', value: total > 0 ? held / total : 0, display: `${label} sec / ${total} sec total` };
};
const pctRow = (id: string, title: string, value01: number): BodyCheckMetric =>
  ({ id, title, value: clamp01(value01), display: `${percent(value01)}%` });

function moveResult(move: BodyCheckMove, data: Json | undefined): BodyCheckMoveResult {
  const rows = readRows(data?.interval_insights);
  const timeline = timelineMarks(rows);
  const timelineTitle = rows.length ? (rows[0].kind === 'holdSecond' ? 'Hold timeline · seconds' : 'Rep timeline') : undefined;
  const base = { detector: move.detector, title: move.title, category: move.category, timeline, ...(timelineTitle ? { timelineTitle } : {}) };
  const notPerformed = (metrics: BodyCheckMetric[] = []): BodyCheckMoveResult => ({
    ...base, performed: false, headlineTitle: 'Not performed', score: 0, headline: '—', metrics,
  });
  if (!data) {
    return notPerformed();
  }

  const configured = ((data.configured_score as Json | undefined)?.componentOutputs ?? {}) as Json;
  const breakdown = data.summary_breakdown as Json | undefined;
  const totalSeconds = Math.round(num(data.total_time) ?? 0) || move.seconds;

  if (move.scoring === 'speed') {
    const reps = Math.max(0, Math.round(num(data.reps_performed)
      ?? num((breakdown?.performance as Json | undefined)?.performed_reps) ?? 0));
    const raw = normalize(configured.speedScore) ?? normalize(configured.totalScore) ?? normalize(data.total_score)
      ?? clamp01(reps / HIGH_KNEES_FULL_SPEED_REPS);
    const repsRow: BodyCheckMetric = { id: 'Repetitions', title: 'Repetitions', value: reps, display: String(reps) };
    if (reps === 0 && !rows.length) {
      return { ...notPerformed([repsRow]), reps };
    }
    const score = Math.floor(clamp01(raw) * 100);
    return { ...base, performed: true, headlineTitle: 'Speed score', score, headline: `${score}%`, metrics: [repsRow], reps };
  }

  // Holds: time in position from the per-second record when present, else the SDK total.
  const heldSeconds = heldSecondsFrom(rows, totalSeconds) ?? num(data.time_in_position) ?? 0;
  const peakValue = num(data.peak_range_of_motion_score)
    ?? num((breakdown?.performance as Json | undefined)?.peak_range_of_motion_score);
  const peak = peakValue !== undefined && peakValue >= 0 ? clamp01(peakValue / 100) : undefined;
  const measured: BodyCheckMetric[] = [timeRow(heldSeconds, totalSeconds)];
  if (peak !== undefined) {
    measured.push(pctRow('MaxROM', 'Max ROM', peak));
  }
  if (heldSeconds < MINIMUM_PERFORMED_SECONDS) {
    return notPerformed(measured);
  }

  if (move.scoring === 'sideBend') {
    const raw = [data.total_score, data.total_score_segmented, data.technique_score, data.performance_score,
      (breakdown?.technique as Json | undefined)?.technique_score,
      (breakdown?.performance as Json | undefined)?.performance_score]
      .map(normalize).find(v => v !== undefined)
      ?? clamp01((num(data.time_in_position_perfect) ?? heldSeconds) / move.seconds);
    const score = raw > 0 ? Math.floor((raw * 100) / 2 + 50) : 0;
    const metrics = [
      pctRow('FlexibilityAndCoreMusslesActivity', 'Flexibility and core activation',
        normalize(configured.FlexibilityAndCoreMusslesActivity) ?? Math.max(raw, peak ?? 0)),
      pctRow('ShoulderElbowPostureControl', 'Shoulder-elbow postural control',
        normalize(configured.ShoulderElbowPostureControl) ?? raw),
      ...measured,
    ];
    return { ...base, performed: true, headlineTitle: 'Final score', score, headline: `${score}%`, metrics };
  }

  // Measured hold: Max ROM × average in-position technique.
  const perfect = num(data.time_in_position_perfect);
  const quality = inPositionTechniqueFrom(rows)
    ?? (perfect !== undefined && heldSeconds > 0 ? clamp01(perfect / heldSeconds) : 0);
  const score = Math.floor(clamp01(peak ?? 0) * clamp01(quality) * 100);
  const metrics = [...measured, pctRow('AverageTechnique', 'Average in-position technique', quality)];
  return { ...base, performed: true, headlineTitle: 'Final score', score, headline: `${score}%`, metrics };
}

const sideOf = (detector: string) =>
  detector.endsWith('Left') ? 'left' : detector.endsWith('Right') ? 'right' : undefined;

/** Builds the Body check report from the SDK summary (the JSON string or the parsed object). */
export function bodyCheckReport(summaryInput: string | Json): BodyCheckReport | null {
  let summary: Json;
  try {
    summary = typeof summaryInput === 'string' ? (JSON.parse(summaryInput) as Json) : summaryInput;
  } catch {
    return null;
  }
  const exercises = (Array.isArray(summary?.exercises) ? summary.exercises : []) as Json[];
  const byDetector = new Map(exercises.map(e => [String(e.exercise_id ?? ''), e]));
  if (!BODY_CHECK_MOVES.some(move => byDetector.has(move.detector))) {
    return null;
  }

  const moves = BODY_CHECK_MOVES.map(move => moveResult(move, byDetector.get(move.detector)));

  const order: BodyCheckCategory[] = [];
  for (const move of BODY_CHECK_MOVES) {
    if (!order.includes(move.category)) {
      order.push(move.category);
    }
  }
  const scored = order.map(category => {
    const performed = moves.filter(m => m.category === category && m.performed);
    const left = performed.find(m => sideOf(m.detector) === 'left');
    const right = performed.find(m => sideOf(m.detector) === 'right');
    return {
      category,
      score: Math.round(average(performed.map(m => m.score)) ?? 0),
      measured: performed.length > 0,
      ...(left && right && left.score !== right.score
        ? { sideGap: { weakerSide: (left.score < right.score ? 'left' : 'right') as 'left' | 'right', points: Math.abs(left.score - right.score) } }
        : {}),
    };
  });
  // One goal and one strength among measured categories; ties go to the earlier category.
  const measured = scored.filter(c => c.measured);
  const goal = measured.reduce<typeof measured[number] | undefined>((best, c) => (!best || c.score < best.score ? c : best), undefined);
  const strength = measured.reduce<typeof measured[number] | undefined>((best, c) => (!best || c.score > best.score ? c : best), undefined);
  const distinct = Boolean(goal && strength && goal.score !== strength.score);
  const categories: BodyCheckCategoryResult[] = scored.map(c => ({
    ...c,
    isGoal: distinct && c === goal,
    isStrength: distinct && c === strength,
  }));

  const headline = distinct && goal && strength
    ? `Strong ${strength.category.toLowerCase()}. ${goal.category} is the one to work on.`
    : measured.length ? 'Balanced across the board. Keep it up.' : 'No moves were tracked. Try the Body check again.';

  const performedMoves = moves.filter(m => m.performed);
  const seconds = num(summary.total_time) ?? exercises.reduce((sum, e) => sum + (num(e.total_time) ?? 0), 0);
  const heartRate = summary.heart_rate_summary as Json | undefined;
  const environment = summary.environment as Json | undefined;

  return {
    bodyScore: Math.round(average(performedMoves.map(m => m.score)) ?? 0),
    headline,
    categories,
    moves,
    movesPerformed: performedMoves.length,
    minutes: Math.max(1, Math.round(seconds / 60)),
    ...(typeof summary.start_time === 'string' && summary.start_time ? { startTime: summary.start_time } : {}),
    ...(heartRate ? { heartRate: { averageBpm: num(heartRate.averageBpm), maxBpm: num(heartRate.maxBpm) } } : {}),
    ...(environment && typeof environment.environment === 'string' ? { environment: environment.environment } : {}),
  };
}

/**
 * Readable lines for the 2.4.6 summary fields of any session: heart rate, suggestions,
 * environment, switches, rest reasons and clean-rep counts. Empty for a summary without them.
 */
export function summaryHighlights(summaryJson: string): string[] {
  let summary: Json;
  try {
    summary = JSON.parse(summaryJson) as Json;
  } catch {
    return [];
  }
  if (!summary || typeof summary !== 'object') {
    return [];
  }
  const lines: string[] = [];
  const exercises = (Array.isArray(summary.exercises) ? summary.exercises : []) as Json[];

  const heartRate = summary.heart_rate_summary as Json | undefined;
  if (heartRate) {
    lines.push(`Heart rate: avg ${num(heartRate.averageBpm)?.toFixed(0) ?? '–'}, ` +
      `max ${num(heartRate.maxBpm) ?? '–'} bpm`);
    for (const r of (heartRate.recoveryMeasurements ?? []) as Json[]) {
      lines.push(`  Recovery after ${r.detector}: ${r.status}` +
        (num(r.dropBpm) !== undefined ? `, −${r.dropBpm} bpm` : ''));
    }
  }

  const environment = summary.environment as Json | undefined;
  if (environment) {
    lines.push(`Environment: ${environment.environment}` +
      (environment.forced_for_testing ? ' (forced for testing)' : ''));
  }

  for (const suggestion of (summary.suggestions ?? []) as Json[]) {
    lines.push(`Suggestion ${suggestion.type}: ${suggestion.outcome}` +
      (suggestion.choice ? ` (${suggestion.choice})` : ''));
  }

  for (const exercise of exercises) {
    const name = String(exercise.pretty_name ?? exercise.exercise_id ?? 'exercise');
    if (exercise.switched_to_detector || exercise.original_detector) {
      lines.push(`${name}: switched ${exercise.original_detector ?? ''} → ` +
        `${exercise.switched_to_detector ?? exercise.exercise_id} (${exercise.modification_kind ?? 'switched'})`);
    }
    if (exercise.rest_end_reason) {
      lines.push(`${name}: rest ended early (${exercise.rest_end_reason})`);
    }
    const rows = readRows(exercise.interval_insights);
    if (rows.length) {
      const clean = rows.filter(row => row.form === 'clean').length;
      const unit = rows[0].kind === 'holdSecond' ? 'seconds' : 'reps';
      lines.push(`${name}: ${clean}/${rows.length} clean ${unit}`);
    }
  }
  return lines;
}
