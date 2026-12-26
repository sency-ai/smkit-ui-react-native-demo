import React from 'react';
import { Pressable, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import {
  preloadModels,
  prepareWorkout,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';
import BalanceGameScreen from '../components/BalanceGameScreen';
import { balanceReachGameWorkout } from '../components/demoPresets';

jest.mock('@sency/react-native-smkit-ui', () => ({
  ...jest.requireActual('@sency/react-native-smkit-ui'),
  preloadModels: jest.fn(),
  prepareWorkout: jest.fn(),
}));

const prepare = prepareWorkout as jest.Mock;

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  (preloadModels as jest.Mock).mockReset().mockResolvedValue(undefined);
  prepare.mockReset();
});

afterEach(() => jest.restoreAllMocks());

const render = async (
  workout: SMWorkoutLibrary.SMWorkout,
  onStart = jest.fn().mockResolvedValue(undefined),
) => {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <BalanceGameScreen workout={workout} onStart={onStart} onBack={() => {}} />,
    );
  });
  const text = () =>
    renderer.root
      .findAllByType(Text)
      .map(node => [node.props.children].flat().join(''))
      .join('\n');
  const pressStart = () =>
    ReactTestRenderer.act(async () => {
      renderer.root.findAllByType(Pressable)[0].props.onPress();
    });
  return { text, pressStart, onStart };
};

test('prepares the workout on opening and starts that same workout', async () => {
  prepare.mockResolvedValue(true);
  const workout = balanceReachGameWorkout();
  const screen = await render(workout);
  expect(preloadModels).toHaveBeenCalledTimes(1);
  expect(prepare).toHaveBeenCalledTimes(1);
  expect(prepare.mock.calls[0][0]).toBe(workout);
  expect(screen.text()).toContain('Ready to play');
  await screen.pressStart();
  expect(screen.onStart.mock.calls[0][0]).toBe(workout);
});

test('can start before preparation ends', async () => {
  prepare.mockReturnValue(new Promise(() => {}));
  const screen = await render(balanceReachGameWorkout());
  expect(screen.text()).toContain('Preparing the game');
  await screen.pressStart();
  expect(screen.onStart).toHaveBeenCalledTimes(1);
});

test.each([
  ['fails', () => Promise.reject(new Error('offline'))],
  ['is incomplete', () => Promise.resolve(false)],
])('can start when preparation %s', async (_, result) => {
  prepare.mockImplementation(result);
  const screen = await render(balanceReachGameWorkout());
  expect(screen.text()).toContain('Anything still missing downloads');
  await screen.pressStart();
  expect(screen.onStart).toHaveBeenCalledTimes(1);
});

test('the BOSU round is a 30-second one-foot game', async () => {
  prepare.mockResolvedValue(true);
  const workout = balanceReachGameWorkout({ unstableSurface: true, seconds: 30 });
  const [game] = workout.exercises;
  expect(game.detector).toBe('SingleLegBalanceReachGameRight');
  expect(game.totalSeconds).toBe(30);
  expect(game.options.unstableSurface).toBe(true);
  expect((await render(workout)).text()).toContain('above the white line');
});
