import { SMWorkoutLibrary } from '@sency/react-native-smkit-ui';
import { buildSkeletonConfig, createDefaultDemoSettings } from '../components/demoSettings';
import {
  BODY_CHECK_SKELETON,
  bodyCheckWorkout,
  bodyCheckReport,
  summaryHighlights,
  timelineMarks,
} from '../components/bodyCheck';

test('Body check runs six holds and high knees as a floor workout', () => {
  const json = JSON.parse(bodyCheckWorkout().toJson());
  const rows = json.exercises.map((e: {
    detector: string; totalSeconds: number; phonePosition: string; shortIntro?: boolean; exerciseIntro: string | null;
    scoringParams: { type: string; scoreFactor: number; targetTime: number | null; targetReps: number | null; targetRom: string | null };
  }) => [e.detector, e.totalSeconds, e.phonePosition, e.scoringParams.type, e.scoringParams.scoreFactor,
    e.scoringParams.targetTime, e.scoringParams.targetReps, e.scoringParams.targetRom, e.shortIntro, e.exerciseIntro]);
  expect(rows).toEqual([
    ['StandingSideBendRight', 20, 'floor', 'rom', 0.5, 20, null, 'StandingSideBendLateralTorsoFlex', undefined, null],
    ['StandingSideBendLeft', 20, 'floor', 'rom', 0.5, 20, null, 'StandingSideBendLateralTorsoFlex', true, 'StandingSideBendLeftShortintro'],
    ['JeffersonCurl', 20, 'floor', 'rom', 0.5, 20, null, 'JeffersonCurlHandsReach', undefined, null],
    ['SquatRegularOverheadStatic', 20, 'floor', 'rom', 0.9, 20, null, 'HipCreaseDepth', undefined, null],
    ['StandingKneeRaiseRight', 20, 'floor', 'time', 0.5, 20, null, null, undefined, null],
    ['StandingKneeRaiseLeft', 20, 'floor', 'time', 0.5, 20, null, null, true, 'StandingKneeRaiseLeftShortintro'],
    ['HighKnees', 20, 'floor', 'reps', 0.8, null, 20, null, undefined, null],
  ]);
  // Every rom move names its target, so the SDK does not throw ScoringParamsErrors.MissingTargetRom.
  expect(json.exercises.every((e: { scoringParams: { type: string; targetRom: string | null } }) =>
    e.scoringParams.type !== 'rom' || Boolean(e.scoringParams.targetRom))).toBe(true);
  expect(json.exercises.map((e: { adaptiveRomFeedbackEnabled: boolean; enableGuidanceModeSuggestion: boolean }) =>
    [e.adaptiveRomFeedbackEnabled, e.enableGuidanceModeSuggestion])).toEqual(Array(7).fill([false, false]));
});

/** `count` hold seconds, each with `inPositionMs` in position and `cleanMs` of it clean. */
const holdRows = (count: number, inPositionMs: number, cleanMs: number) =>
  Array.from({ length: count }, (_, i) => ({
    kind: 'holdSecond', index: i + 1, startMs: i * 1000, endMs: (i + 1) * 1000,
    form: cleanMs >= inPositionMs ? 'clean' : 'correction',
    feedbackIds: cleanMs >= inPositionMs ? [] : ['KneesInward'],
    trackedMs: 1000, inPositionMs, cleanMs,
  }));

const exercise = (exercise_id: string, extra: object) => ({
  exercise_id, start_time: '2026-11-26T10:00:00', total_time: 30, ...extra,
});

const summary = {
  total_time: 245,
  start_time: '2026-11-26T10:00:00',
  exercises: [
    // 20 s held, 90% clean: 55% ROM × 0.9 = 49.
    exercise('JeffersonCurl', { peak_range_of_motion_score: 55, interval_insights: holdRows(20, 1000, 900) }),
    // Side bends show the SDK score as score / 2 + 50.
    exercise('StandingSideBendLeft', { total_score: 60, peak_range_of_motion_score: 61, time_in_position: 25 }),
    exercise('StandingSideBendRight', { total_score: 70, peak_range_of_motion_score: 72, time_in_position: 25 }),
    // No per-second record: technique falls back to perfect / held time (14 / 28) → 96% × 0.5 = 48.
    exercise('SquatRegularOverheadStatic', {
      peak_range_of_motion_score: 96, time_in_position: 28, time_in_position_perfect: 14,
    }),
    exercise('StandingKneeRaiseLeft', { peak_range_of_motion_score: 80, interval_insights: holdRows(30, 1000, 1000) }),
    exercise('StandingKneeRaiseRight', { peak_range_of_motion_score: 70, interval_insights: holdRows(30, 1000, 500) }),
    exercise('HighKnees', {
      reps_performed: 27,
      configured_score: { componentOutputs: { speedScore: 0.88 }, originalScores: {} },
      interval_insights: [
        { kind: 'rep', index: 1, startMs: 0, endMs: 900, form: 'clean', feedbackIds: [] },
        { kind: 'rep', index: 2, startMs: 900, endMs: 1700, form: 'correction', feedbackIds: ['HighKneesLowKnees'] },
      ],
    }),
  ],
};

test('Moves are scored by hold, side-bend and speed rules', () => {
  const report = bodyCheckReport(summary)!;
  const byDetector = Object.fromEntries(report.moves.map(m => [m.detector, m]));

  expect(byDetector.JeffersonCurl).toMatchObject({ headlineTitle: 'Final score', score: 49, headline: '49%' });
  expect(byDetector.JeffersonCurl.metrics.map(m => [m.title, m.display])).toEqual([
    ['Time in position', '20 sec / 30 sec total'],
    ['Max ROM', '55%'],
    ['Average in-position technique', '90%'],
  ]);

  expect(byDetector.StandingSideBendLeft.score).toBe(80);
  expect(byDetector.StandingSideBendRight.score).toBe(85);
  expect(byDetector.StandingSideBendLeft.metrics.map(m => [m.title, m.display])).toEqual([
    ['Flexibility and core activation', '61%'],
    ['Shoulder-elbow postural control', '60%'],
    ['Time in position', '25 sec / 30 sec total'],
    ['Max ROM', '61%'],
  ]);

  expect(byDetector.SquatRegularOverheadStatic.score).toBe(48);
  expect(byDetector.StandingKneeRaiseLeft.score).toBe(80);
  expect(byDetector.StandingKneeRaiseRight.score).toBe(35);

  expect(byDetector.HighKnees).toMatchObject({ headlineTitle: 'Speed score', score: 88, reps: 27 });
  expect(byDetector.HighKnees.metrics).toEqual([
    { id: 'Repetitions', title: 'Repetitions', value: 27, display: '27' },
  ]);
});

test('Body check summary becomes a ready-to-use report', () => {
  const report = bodyCheckReport(JSON.stringify(summary))!;
  expect(report).toMatchObject({
    bodyScore: 66,
    minutes: 4,
    movesPerformed: 7,
    headline: 'Strong cardio. Lower body is the one to work on.',
  });
  expect(report.categories).toEqual([
    { category: 'Mobility', score: 71, measured: true, isGoal: false, isStrength: false, sideGap: { weakerSide: 'left', points: 5 } },
    { category: 'Lower body', score: 48, measured: true, isGoal: true, isStrength: false },
    { category: 'Balance', score: 58, measured: true, isGoal: false, isStrength: false, sideGap: { weakerSide: 'right', points: 45 } },
    { category: 'Cardio', score: 88, measured: true, isGoal: false, isStrength: true },
  ]);
});

test('Per-second and per-rep rows become timeline marks', () => {
  const report = bodyCheckReport(summary)!;
  const knee = report.moves.find(m => m.detector === 'StandingKneeRaiseRight')!;
  expect(knee.timelineTitle).toBe('Hold timeline · seconds');
  expect(knee.timeline[0]).toEqual({
    index: 1, mark: 'corrected', fill: 1, title: 'Hold second 1', status: 'In position',
    form: 'Form correction · Knees Inward', timing: '1.00 s in position of 1.00 s',
  });
  const knees = report.moves.find(m => m.detector === 'HighKnees')!;
  expect(knees.timelineTitle).toBe('Rep timeline');
  expect(knees.timeline.map(m => [m.title, m.mark, m.timing])).toEqual([
    ['Rep 1', 'clean', ''],
    ['Rep 2', 'corrected', '0.80 s since previous rep'],
  ]);
  expect(timelineMarks([
    { kind: 'holdSecond', index: 4, startMs: 3000, endMs: 4000, form: 'outOfPosition', feedbackIds: [], trackedMs: 1000, inPositionMs: 0 },
    { kind: 'holdSecond', index: 5, startMs: 4000, endMs: 5000, form: 'clean', feedbackIds: [], trackedMs: 1000, inPositionMs: 400, cleanMs: 400 },
    { kind: 'holdSecond', index: 6, startMs: 5000, endMs: 6000, form: 'unknown', feedbackIds: [] },
  ]).map(m => [m.mark, m.fill, m.status])).toEqual([
    ['outOfPosition', 0, 'Out of position'],
    ['clean', 0.4, 'Partly in position'],
    ['untracked', 1, 'Tracking unavailable'],
  ]);
});

test('Moves that were skipped or held under 2 s are not performed', () => {
  const report = bodyCheckReport({
    ...summary,
    exercises: summary.exercises
      .filter(e => e.exercise_id !== 'HighKnees')
      .map(e => e.exercise_id === 'StandingKneeRaiseLeft'
        ? { ...e, interval_insights: holdRows(1, 1000, 1000) } : e),
  })!;
  const left = report.moves.find(m => m.detector === 'StandingKneeRaiseLeft')!;
  expect(left).toMatchObject({ performed: false, headlineTitle: 'Not performed', headline: '—', score: 0 });
  // Time in position and Max ROM are still shown.
  expect(left.metrics.map(m => m.id)).toEqual(['TimeInPosition', 'MaxROM']);
  expect(report.moves.find(m => m.detector === 'HighKnees')).toMatchObject({ performed: false });
  expect(report.movesPerformed).toBe(5);
  // A category with nothing performed is not measured and never the goal.
  expect(report.categories.find(c => c.category === 'Cardio')).toMatchObject({ measured: false, isGoal: false });
});

test('Other summaries are not Body check reports', () => {
  expect(bodyCheckReport('Workout cancelled')).toBeNull();
  expect(bodyCheckReport({ exercises: [{ exercise_id: 'PushupRegular' }] })).toBeNull();
});

test('2.4.6 summary fields are listed as highlights', () => {
  const lines = summaryHighlights(JSON.stringify({
    heart_rate_summary: { averageBpm: 121.6, maxBpm: 150, coveredMs: 1, unknownMs: 0 },
    environment: { environment: 'outdoorPark', forced_for_testing: true },
    suggestions: [{ type: 'no_chair_outdoor', outcome: 'accepted', choice: 'no_chair' }],
    exercises: [{
      exercise_id: 'SquatRegular', pretty_name: 'Squat', original_detector: 'ChairSquats',
      switched_to_detector: 'SquatRegular', modification_kind: 'propagated',
      interval_insights: [{ kind: 'rep', form: 'clean' }, { kind: 'rep', form: 'correction' }],
    }],
  }));
  expect(lines).toEqual([
    'Heart rate: avg 122, max 150 bpm',
    'Environment: outdoorPark (forced for testing)',
    'Suggestion no_chair_outdoor: accepted (no_chair)',
    'Squat: switched ChairSquats → SquatRegular (propagated)',
    'Squat: 1/2 clean reps',
  ]);
  expect(summaryHighlights('Workout cancelled')).toEqual([]);
});

test('Body check skeleton is small glowing dots without connecting lines', () => {
  const config = buildSkeletonConfig({ ...createDefaultDemoSettings(), ...BODY_CHECK_SKELETON });
  expect(config).toMatchObject({
    hidden: false,
    preset: SMWorkoutLibrary.SkeletonPreset.MinimalDots,
    connectionStyle: SMWorkoutLibrary.SkeletonConnectionStyle.None,
    dotsGlow: 1,
    lineWidthScale: 0.5,
  });
});
