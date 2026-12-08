import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import BodyCheckSummaryScreen from '../components/BodyCheckSummaryScreen';
import { bodyCheckReport } from '../components/bodyCheck';

test('renders the score, categories, move cards and timelines', async () => {
  const report = bodyCheckReport({
    total_time: 240,
    start_time: '2026-11-26T10:00:00',
    exercises: [
      {
        exercise_id: 'JeffersonCurl', start_time: 't', total_time: 30, peak_range_of_motion_score: 62,
        interval_insights: Array.from({ length: 10 }, (_, i) => ({
          kind: 'holdSecond', index: i + 1, startMs: i * 1000, endMs: (i + 1) * 1000, form: 'clean',
          feedbackIds: [], trackedMs: 1000, inPositionMs: 1000, cleanMs: 1000,
        })),
      },
      { exercise_id: 'StandingSideBendLeft', start_time: 't', total_time: 30, total_score: 90, time_in_position: 20 },
      { exercise_id: 'HighKnees', start_time: 't', total_time: 30, reps_performed: 24, total_score: 75 },
    ],
  });
  expect(report).not.toBeNull();
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <BodyCheckSummaryScreen report={report!} rawSummary="{}" onDone={() => {}} />,
    );
  });
  const text = renderer!.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''))
    .join('\n');
  expect(text).toContain('Your starting point');
  expect(text).toContain('Strong mobility. Cardio is the one to work on.');
  expect(text).toContain('Your goal');
  expect(text).toContain('Your strength');
  expect(text).toContain('not measured');
  // Move cards
  expect(text).toContain('Jefferson Curl');
  expect(text).toContain('Max ROM');
  expect(text).toContain('Average in-position technique');
  expect(text).toContain('Shoulder-elbow postural control');
  expect(text).toContain('Speed score');
  expect(text).toContain('Repetitions');
  expect(text).toContain('24');
  expect(text).toContain('Not performed');
  // Hold timeline with the selected second's details
  expect(text).toContain('HOLD TIMELINE · SECONDS');
  expect(text).toContain('Hold second 1');
  expect(text).toContain('1.00 s in position of 1.00 s');
});
