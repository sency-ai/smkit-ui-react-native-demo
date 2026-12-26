import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  preloadModels,
  prepareWorkout,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';

type Props = {
  /** Prepared here and passed to `onStart` unchanged, so the start uses what was downloaded. */
  workout: SMWorkoutLibrary.SMWorkout;
  onStart: (workout: SMWorkoutLibrary.SMWorkout) => Promise<void>;
  onBack: () => void;
};

type Preparation = 'preparing' | 'ready' | 'incomplete';

const ACCENT = '#7FD8F5';

const PREPARATION_TEXT: Record<Preparation, string> = {
  preparing: 'Preparing the game in the background…',
  ready: 'Ready to play',
  incomplete: 'Anything still missing downloads when you start.',
};

/**
 * Instructions for the Balance Reach game. While the player reads them, it downloads the round's
 * videos and voices. Start is never blocked: an early start waits only for what is still missing.
 */
export default function BalanceGameScreen({ workout, onStart, onBack }: Props) {
  const [preparation, setPreparation] = useState<Preparation>('preparing');
  const [starting, setStarting] = useState(false);
  const [game] = workout.exercises;

  useEffect(() => {
    let current = true;
    setPreparation('preparing');
    // Optional: after configure the SDK already prepares its models and shared voice files, unless
    // automaticallyPreloadModels is off. This resolves before the models are ready.
    preloadModels().catch(error => console.log('preloadModels failed:', error));
    prepareWorkout(workout)
      .then(ready => current && setPreparation(ready ? 'ready' : 'incomplete'))
      .catch(error => {
        console.log('prepareWorkout failed:', error);
        if (current) {
          setPreparation('incomplete');
        }
      });
    return () => {
      current = false;
    };
  }, [workout]);

  const start = async () => {
    setStarting(true);
    try {
      await onStart(workout);
    } finally {
      setStarting(false);
    }
  };

  return (
    <SafeAreaView style={s.container}>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{workout.name}</Text>
        <Text style={s.subtitle}>{game.totalSeconds} seconds</Text>
        <View style={s.card}>
          <Text style={s.step}>1. Place the phone so it sees your whole body.</Text>
          <Text style={s.step}>2. Stand on your right leg and lift your left foot.</Text>
          <Text style={s.step}>3. Reach the targets while you keep your balance.</Text>
          {game.options.unstableSurface && (
            <Text style={s.step}>
              On the BOSU, keep your left foot above the white line.
            </Text>
          )}
        </View>
        <Text style={s.status}>{PREPARATION_TEXT[preparation]}</Text>
        <Pressable
          disabled={starting}
          style={[s.btn, starting && s.disabledBtn]}
          onPress={start}
        >
          <Text style={s.btnText}>Start</Text>
        </Pressable>
        <Pressable
          disabled={starting}
          style={[s.btn, s.secondaryBtn]}
          onPress={onBack}
        >
          <Text style={s.secondaryBtnText}>Back</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#102A4C' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#C9D6E8', fontSize: 15, marginBottom: 20, marginTop: 4 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    gap: 12,
    marginBottom: 20,
    padding: 18,
  },
  step: { color: '#fff', fontSize: 17 },
  status: { color: ACCENT, fontSize: 14, marginBottom: 16, textAlign: 'center' },
  btn: {
    alignItems: 'center',
    backgroundColor: ACCENT,
    borderRadius: 10,
    marginBottom: 8,
    paddingVertical: 14,
  },
  btnText: { color: '#102A4C', fontSize: 16, fontWeight: '700' },
  secondaryBtn: { backgroundColor: 'rgba(255,255,255,0.15)' },
  secondaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  disabledBtn: { opacity: 0.55 },
});
