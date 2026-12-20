import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Config from 'react-native-config';
import {
  addWorkoutEventListener,
  configure,
  setColorTheme,
  setSkeletonSettings,
  prepareWorkout,
  requestCustomerAssetPath,
  startAssessment,
  startCustomAssessment,
  startCustomWorkout,
  startWorkoutProgram,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';
import type { BalanceReachGameResult } from '@sency/react-native-smkit-ui';
import UISettingsScreen from './components/UISettingsScreen';
import WorkoutBuilderScreen from './components/WorkoutBuilderScreen';
import {
  applyDemoSettings,
  applyPreconfigureDemoSettings,
  buildModifications,
  buildSkeletonConfig,
  createDefaultDemoSettings,
  DemoSettings,
} from './components/demoSettings';
import { exampleWorkout, mobilityFlowWorkout } from './components/demoPresets';
import {
  bodyCheckReport,
  BODY_CHECK_SKELETON,
  BodyCheckReport,
  bodyCheckWorkout,
  summaryHighlights,
} from './components/bodyCheck';
import BodyCheckSummaryScreen from './components/BodyCheckSummaryScreen';

const ASSESSMENT_TYPES = [
  { label: 'Fitness', value: SMWorkoutLibrary.AssessmentTypes.Fitness },
  { label: 'Body360', value: SMWorkoutLibrary.AssessmentTypes.Body360 },
  { label: 'Cardio', value: SMWorkoutLibrary.AssessmentTypes.Cardio },
  { label: 'Strength', value: SMWorkoutLibrary.AssessmentTypes.Strength },
  { label: 'Custom', value: SMWorkoutLibrary.AssessmentTypes.Custom },
];

const SUCCESS_SOUND =
  'https://cdn.pixabay.com/download/audio/2024/07/04/audio_5fd8f48411.mp3?filename=success-221935.mp3';
const FAILED_SOUND =
  'https://cdn.pixabay.com/download/audio/2024/12/20/audio_9ce4f6c763.mp3?filename=cartoon-fail-trumpet-278822.mp3';

const App = () => {
  const [settings, setSettings] = useState<DemoSettings>(() =>
    createDefaultDemoSettings(),
  );
  const [didConfig, setDidConfig] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authKey, setAuthKey] = useState(() => Config.API_PUBLIC_KEY ?? '');
  const [customerAssetIdentifier, setCustomerAssetIdentifier] = useState('');
  const [preparingPreset, setPreparingPreset] = useState<string | null>(null);

  const [showSummary, setShowSummary] = useState(true);
  const [selectedAssessmentType, setSelectedAssessmentType] = useState(
    SMWorkoutLibrary.AssessmentTypes.Fitness,
  );
  const [assessmentId, setAssessmentId] = useState('');

  const [showUISettings, setShowUISettings] = useState(false);
  const [showWorkoutBuilder, setShowWorkoutBuilder] = useState(false);
  const [showWFPUI, setWPFUI] = useState(false);

  const [week, setWeek] = useState('1');
  const [bodyZone, setBodyZone] = useState(SMWorkoutLibrary.BodyZone.FullBody);
  const [difficulty, setDifficulty] = useState(
    SMWorkoutLibrary.WorkoutDifficulty.LowDifficulty,
  );
  const [duration, setDuration] = useState(
    SMWorkoutLibrary.WorkoutDuration.Long,
  );
  const [language, setLanguage] = useState(SMWorkoutLibrary.Language.English);
  const [programName, setProgramName] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [summaryMessage, setSummaryMessage] = useState('');
  // The last Balance Reach game round, shown in its own summary.
  const [gameSummary, setGameSummary] = useState<BalanceReachGameSummary | null>(null);
  // Latest replay-integrity signal from the running session (a 2.4.6 workout event).
  const [liveSignals, setLiveSignals] = useState<string[]>([]);
  const [bodyCheck, setBodyCheck] = useState<{
    report: BodyCheckReport;
    raw: string;
  } | null>(null);

  // Configure once on launch when .env provides a key, as the Flutter demo does.
  // If it fails, the configure card stays so the key can be fixed by hand.
  useEffect(() => {
    if ((Config.API_PUBLIC_KEY ?? '').trim()) {
      configureSdk(language);
    }
    // Launch only: later configures come from the Configure SDK button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const didExitWorkoutSub = DeviceEventEmitter.addListener(
      'didExitWorkout',
      params => {
        showSummaryModal(summaryFromParams(params));
      },
    );
    const workoutDidFinishSub = DeviceEventEmitter.addListener(
      'workoutDidFinish',
      params => {
        showSummaryModal(summaryFromParams(params));
      },
    );
    const workoutErrorSub = DeviceEventEmitter.addListener(
      'workoutError',
      params => {
        console.log('workoutError:', summaryFromParams(params));
      },
    );
    const exerciseDidFinishSub = DeviceEventEmitter.addListener(
      'exerciseDidFinish',
      params => {
        console.log('exerciseDidFinish:', summaryFromParams(params));
      },
    );
    const workoutEventsSub = addWorkoutEventListener(event => {
      if (event.type === 'replayIntegrityChanged') {
        const { suspicious, reasons, activeChallenge } = event.state;
        setLiveSignals(prev => [
          ...prev.filter(line => !line.startsWith('Replay integrity')),
          `Replay integrity: ${suspicious ? `suspicious (${reasons.join(', ')})` : 'live'}` +
            (activeChallenge ? `, challenge ${activeChallenge}` : ''),
        ]);
      } else if (event.type === 'exerciseWillStart') {
        console.log('exerciseWillStart:', event.detector);
      }
    });
    return () => {
      workoutEventsSub.remove();
      didExitWorkoutSub.remove();
      workoutDidFinishSub.remove();
      workoutErrorSub.remove();
      exerciseDidFinishSub.remove();
    };
  }, []);

  const showSummaryModal = (summary: string) => {
    setSummaryMessage(summary);
    setModalVisible(true);
  };

  const highlights = [...summaryHighlights(summaryMessage), ...liveSignals];

  const closeSummaryModal = () => {
    setModalVisible(false);
    setLiveSignals([]);
  };

  if (bodyCheck) {
    return (
      <BodyCheckSummaryScreen
        report={bodyCheck.report}
        rawSummary={bodyCheck.raw}
        onDone={() => {
          setBodyCheck(null);
          setLiveSignals([]);
        }}
      />
    );
  }

  if (showUISettings) {
    return (
      <UISettingsScreen
        settings={settings}
        onChange={setSettings}
        onDone={() => setShowUISettings(false)}
      />
    );
  }

  if (showWorkoutBuilder) {
    return (
      <WorkoutBuilderScreen
        settings={settings}
        onChangeSettings={setSettings}
        onBack={() => setShowWorkoutBuilder(false)}
        onResult={showSummaryModal}
      />
    );
  }

  if (showWFPUI) {
    return (
      <SafeAreaView style={s.safeArea}>
        <ScrollView contentContainerStyle={s.wfpContainer}>
          <Text style={s.wfpLabel}>Workout ID:</Text>
          <TextInput
            style={s.wfpInput}
            value={programName}
            onChangeText={setProgramName}
            placeholder="Program name"
            placeholderTextColor="#999"
          />
          <Text style={s.wfpLabel}>Week:</Text>
          <TextInput
            style={s.wfpInput}
            value={week}
            onChangeText={setWeek}
            keyboardType="numeric"
            placeholder="Week number"
            placeholderTextColor="#999"
          />
          <Text style={s.wfpLabel}>Duration:</Text>
          <SegmentRow
            value={duration}
            options={[
              ['Long', SMWorkoutLibrary.WorkoutDuration.Long],
              ['Short', SMWorkoutLibrary.WorkoutDuration.Short],
            ]}
            onChange={setDuration}
          />
          <Text style={s.wfpLabel}>Body Zone:</Text>
          <SegmentRow
            value={bodyZone}
            options={[
              ['Upper Body', SMWorkoutLibrary.BodyZone.UpperBody],
              ['Lower Body', SMWorkoutLibrary.BodyZone.LowerBody],
              ['Full Body', SMWorkoutLibrary.BodyZone.FullBody],
            ]}
            onChange={setBodyZone}
          />
          <Text style={s.wfpLabel}>Language:</Text>
          <SegmentRow
            value={language}
            options={[
              ['Hebrew', SMWorkoutLibrary.Language.Hebrew],
              ['Mandarin', SMWorkoutLibrary.Language.Mandarin],
              ['English', SMWorkoutLibrary.Language.English],
            ]}
            onChange={setLanguage}
          />
          <Text style={s.wfpLabel}>Difficulty:</Text>
          <SegmentRow
            value={difficulty}
            options={[
              ['Low', SMWorkoutLibrary.WorkoutDifficulty.LowDifficulty],
              ['Mid', SMWorkoutLibrary.WorkoutDifficulty.MidDifficulty],
              ['High', SMWorkoutLibrary.WorkoutDifficulty.HighDifficulty],
            ]}
            onChange={setDifficulty}
          />
          <Pressable style={s.btn} onPress={startWorkoutProgramSession}>
            <Text style={s.btnText}>Start</Text>
          </Pressable>
          <Pressable
            style={[s.btn, s.secondaryBtn]}
            onPress={() => setWPFUI(false)}
          >
            <Text style={s.btnText}>Back</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safeArea}>
      <ScrollView contentContainerStyle={s.mainContainer}>
        {isLoading && (
          <ActivityIndicator size="large" color="#007AFF" style={s.loader} />
        )}

        <Modal
          transparent
          visible={modalVisible}
          animationType="slide"
          onRequestClose={closeSummaryModal}
        >
          <View style={s.modalBg}>
            <View style={s.modalCard}>
              <ScrollView style={s.modalScroll}>
                {highlights.length > 0 && (
                  <Text style={s.highlightText}>{highlights.join('\n')}</Text>
                )}
                <Text style={s.modalText}>{summaryMessage}</Text>
              </ScrollView>
              <TouchableOpacity style={s.closeBtn} onPress={closeSummaryModal}>
                <Text style={s.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal
          transparent
          visible={gameSummary !== null}
          animationType="slide"
          onRequestClose={() => setGameSummary(null)}
        >
          <View style={s.modalBg}>
            <View style={s.modalCard}>
              <Text style={s.gameTitle}>Balance Reach</Text>
              {gameSummary?.result ? (
                <>
                  <Text style={s.gameScoreCaption}>SCORE</Text>
                  <Text style={s.gameScore}>{gameSummary.result.score}</Text>
                  <View style={s.gameStats}>
                    {[
                      ['Hits', gameSummary.result.hits],
                      ['Misses', gameSummary.result.misses],
                      ['Best streak', gameSummary.result.best_streak],
                      ['Gold hits', gameSummary.result.gold_hits],
                      [
                        'Avg reaction',
                        gameSummary.result.average_reaction_seconds == null
                          ? '—'
                          : `${gameSummary.result.average_reaction_seconds.toFixed(2)} s`,
                      ],
                      ['Time', gameSummary.seconds == null ? '—' : `${Math.round(gameSummary.seconds)} s`],
                    ].map(([label, value]) => (
                      <View key={String(label)} style={s.gameStatRow}>
                        <Text style={s.gameStatLabel}>{label}</Text>
                        <Text style={s.gameStatValue}>{value}</Text>
                      </View>
                    ))}
                  </View>
                  {!gameSummary.didFinish && (
                    <Text style={s.gameNote}>Ended before the round finished.</Text>
                  )}
                </>
              ) : (
                <Text style={s.gameNote}>
                  No game result in the summary. The round may have ended before it started.
                </Text>
              )}
              <TouchableOpacity
                style={[s.closeBtn, s.gameSecondaryBtn]}
                onPress={() => {
                  const raw = gameSummary?.raw ?? '';
                  setGameSummary(null);
                  showSummaryModal(raw);
                }}
              >
                <Text style={s.closeBtnText}>Full summary</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.closeBtn} onPress={() => setGameSummary(null)}>
                <Text style={s.closeBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {didConfig ? (
          <>
            <Pressable
              disabled={preparingPreset !== null}
              style={[s.btn, preparingPreset !== null && s.disabledBtn]}
              onPress={() =>
                startPreset('Mobility Flow', mobilityFlowWorkout(), {
                  prepareFirst: true,
                })
              }
            >
              <Text style={s.btnText}>
                {preparingPreset === 'Mobility Flow'
                  ? 'Preparing Mobility Flow…'
                  : 'Mobility Flow'}
              </Text>
            </Pressable>
            <Pressable
              style={s.btn}
              onPress={() =>
                startPreset('Example workout', exampleWorkout(), {
                  guidanceSuggestion: true,
                })
              }
            >
              <Text style={s.btnText}>Example workout</Text>
            </Pressable>

            <Text style={s.sectionLabel}>Assessment Type:</Text>
            <SegmentRow
              value={selectedAssessmentType}
              options={ASSESSMENT_TYPES.map(({ label, value }) => [
                label,
                value,
              ])}
              onChange={setSelectedAssessmentType}
            />

            <View style={s.toggleRow}>
              <Text style={s.toggleLabel}>Show Summary</Text>
              <Switch value={showSummary} onValueChange={setShowSummary} />
            </View>

            <Pressable
              style={s.uiSettingsBtn}
              onPress={() => setShowUISettings(true)}
            >
              <Text style={s.uiSettingsBtnText}>UI Settings</Text>
            </Pressable>

            <TextInput
              style={s.textInput}
              value={customerAssetIdentifier}
              onChangeText={setCustomerAssetIdentifier}
              placeholder="Customer asset identifier"
              placeholderTextColor="#999"
            />
            <Pressable
              style={s.uiSettingsBtn}
              onPress={async () => {
                try {
                  const path = await requestCustomerAssetPath(
                    customerAssetIdentifier.trim(),
                  );
                  Alert.alert('Customer asset', path ?? 'Asset unavailable');
                } catch (error) {
                  Alert.alert('Customer asset failed', String(error));
                }
              }}
              disabled={!customerAssetIdentifier.trim()}
            >
              <Text style={s.uiSettingsBtnText}>Download Customer Asset</Text>
            </Pressable>
            <Pressable
              style={s.btn}
              onPress={() => setShowWorkoutBuilder(true)}
            >
              <Text style={s.btnText}>Build Workout</Text>
            </Pressable>

            <Pressable
              style={s.btn}
              onPress={() =>
                startAssessmentSession(
                  selectedAssessmentType,
                  showSummary,
                  assessmentId,
                )
              }
            >
              <Text style={s.btnText}>Start Sency Assessment</Text>
            </Pressable>

            <Pressable style={s.btn} onPress={startExampleCustomWorkout}>
              <Text style={s.btnText}>Example Custom Workout</Text>
            </Pressable>

            <Pressable style={s.btn} onPress={() => startBalanceReachGame()}>
              <Text style={s.btnText}>Balance Reach Game (60 s)</Text>
            </Pressable>

            <Pressable style={s.btn} onPress={() => startBalanceReachGame({ unstableSurface: true })}>
              <Text style={s.btnText}>Balance Reach Game on BOSU (60 s)</Text>
            </Pressable>

            <Pressable style={s.btn} onPress={startExampleCustomAssessment}>
              <Text style={s.btnText}>Customized Assessment</Text>
            </Pressable>

            <Pressable style={s.btn} onPress={startBodyCheck}>
              <Text style={s.btnText}>Body check (7 moves, own summary)</Text>
            </Pressable>

            <TextInput
              style={s.textInput}
              value={assessmentId}
              onChangeText={setAssessmentId}
              placeholder="Assessment ID"
              placeholderTextColor="#999"
            />
            <Pressable
              style={s.btn}
              onPress={() =>
                startAssessmentSession(
                  SMWorkoutLibrary.AssessmentTypes.Custom,
                  showSummary,
                  assessmentId,
                )
              }
            >
              <Text style={s.btnText}>Custom Assessment</Text>
            </Pressable>

            <Pressable
              style={[s.btn, s.secondaryBtn]}
              onPress={() => setWPFUI(true)}
            >
              <Text style={s.btnText}>Workout From Program</Text>
            </Pressable>
          </>
        ) : (
          <View style={s.configureCard}>
            <Text style={s.sectionLabel}>SDK Language:</Text>
            <SegmentRow
              value={language}
              options={[
                ['English', SMWorkoutLibrary.Language.English],
                ['Hebrew', SMWorkoutLibrary.Language.Hebrew],
              ['Mandarin', SMWorkoutLibrary.Language.Mandarin],
              ]}
              onChange={setLanguage}
            />
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setAuthKey}
              placeholder="SMKitUI auth key (.env: API_PUBLIC_KEY)"
              secureTextEntry
              style={s.textInput}
              value={authKey}
            />
            <Pressable
              style={s.uiSettingsBtn}
              onPress={() => setShowUISettings(true)}
            >
              <Text style={s.uiSettingsBtnText}>UI Settings</Text>
            </Pressable>
            <Pressable
              disabled={isLoading || authKey.trim().length === 0}
              style={[
                s.btn,
                (isLoading || authKey.trim().length === 0) && s.disabledBtn,
              ]}
              onPress={() => configureSdk(language)}
            >
              <Text style={s.btnText}>
                {isLoading ? 'Configuring...' : 'Configure SDK'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );

  async function configureSdk(selectedLanguage: SMWorkoutLibrary.Language) {
    setIsLoading(true);
    try {
      const apiKey = authKey.trim();
      const nextSettings = {
        ...settings,
        sessionLanguage: selectedLanguage,
        phoneCalibrationLanguage: selectedLanguage,
      };
      setLanguage(selectedLanguage);
      setSettings(nextSettings);
      await applyPreconfigureDemoSettings(nextSettings);
      await configure(apiKey, selectedLanguage, {
        customerCode: Config.CUSTOMER_CODE?.trim() || undefined,
        feedbackFrequency: nextSettings.feedbackFrequency,
        voiceFeedbackVoice: nextSettings.voiceFeedbackVoice,
        includeAssessmentInsights: nextSettings.includeAssessmentInsights,
      });
      await applyDemoSettings(nextSettings);
      setDidConfig(true);
    } catch (error) {
      Alert.alert('Configure Failed', String(error));
    } finally {
      setIsLoading(false);
    }
  }

  async function startAssessmentSession(
    type: SMWorkoutLibrary.AssessmentTypes,
    showSum: boolean,
    customId: string,
  ) {
    try {
      await applyDemoSettings(settings);
      const result = await startAssessment(
        type,
        showSum,
        null,
        false,
        customId || '',
        buildModifications(settings),
      );
      showSummaryModal(result.summary || JSON.stringify(result, null, 2));
    } catch (error) {
      Alert.alert('Unable to start assessment', String(error));
    }
  }

  async function startExampleCustomWorkout() {
    try {
      await applyDemoSettings(settings);
      const exercises = [
        new SMWorkoutLibrary.SMExercise(
          'Squat Regular',
          30,
          'SquatRegularInstructionVideo',
          null,
          [
            SMWorkoutLibrary.UIElement.RepsCounter,
            SMWorkoutLibrary.UIElement.Timer,
            SMWorkoutLibrary.UIElement.GaugeOfMotion,
          ],
          'SquatRegular',
          null,
          null,
          {
            shortIntro: true,
            playPreExerciseCountdown: true,
            playRepMilestoneVoice: true,
            repMilestoneInterval: 5,
            playSoundOnEachRep: true,
            adaptiveRomFeedbackEnabled: true,
            adaptiveRomWarmupReps: 2,
          },
        ),
        new SMWorkoutLibrary.SMExercise(
          'Jefferson Curl',
          20,
          'JeffersonCurlInstructionVideo',
          null,
          [
            SMWorkoutLibrary.UIElement.GaugeOfMotion,
            SMWorkoutLibrary.UIElement.Timer,
          ],
          'JeffersonCurl',
          null,
          null,
          {
            guidanceMode: true,
            phonePosition: SMWorkoutLibrary.PhonePosition.Floor,
            stretchSetConfig: new SMWorkoutLibrary.StretchSetConfig(3, 8, {
              restSecondsBetweenStretches: 4,
            }),
          },
        ),
      ];
      const workout = new SMWorkoutLibrary.SMWorkout(
        'example-workout',
        'Example Custom Workout',
        null,
        null,
        exercises,
        null,
        null,
        null,
        null,
        { exportInternalInsights: settings.exportAssessmentInsights },
      );
      const result = await startCustomWorkout(
        workout,
        buildModifications(settings),
      );
      showSummaryModal(result.summary || JSON.stringify(result, null, 2));
    } catch (error) {
      Alert.alert('Custom workout error', String(error));
    }
  }

  /**
   * One 60-second Balance Reach game round, started straight away, with its own summary. Like the
   * Body check, it uses the Ocean theme and a skeleton of small glowing dots with no lines.
   */
  /**
   * The Balance Reach game. With `unstableSurface` (a BOSU or balance pad) it is the one-foot game: it only
   * checks that the lifted (left) foot is above the on-screen line and the standing foot stays put.
   */
  async function startBalanceReachGame({ unstableSurface = false }: { unstableSurface?: boolean } = {}) {
    const defaults = createDefaultDemoSettings();
    const gameSettings: DemoSettings = {
      ...settings,
      ...Object.fromEntries(
        Object.entries(defaults).filter(([key]) => key.startsWith('skeleton')),
      ),
      ...BODY_CHECK_SKELETON,
      colorTheme: SMWorkoutLibrary.ColorTheme.Ocean,
    };
    try {
      await applyDemoSettings(gameSettings);
      const exercise = new SMWorkoutLibrary.SMExercise(
        'Balance Reach Game',
        60,
        'SingleLegBalanceReachGameRightInstructionVideo',
        null,
        // The SDK's defaults for the game: the reps counter shows the running score.
        [
          SMWorkoutLibrary.UIElement.Timer,
          SMWorkoutLibrary.UIElement.RepsCounter,
        ],
        'SingleLegBalanceReachGameRight',
        null,
        null,
        { shortIntro: true, unstableSurface },
      );
      const workout = new SMWorkoutLibrary.SMWorkout(
        unstableSurface ? 'balance-reach-game-bosu' : 'balance-reach-game',
        unstableSurface ? 'Balance Reach Game on BOSU' : 'Balance Reach Game',
        null,
        null,
        [exercise],
        null,
        null,
        null,
      );
      const result = await startCustomWorkout(
        workout,
        buildModifications(gameSettings),
      );
      const raw = result.summary || JSON.stringify(result, null, 2);
      setGameSummary({ ...parseBalanceReachSummary(raw), didFinish: result.didFinish, raw });
    } catch (error) {
      Alert.alert('Balance Reach game error', String(error));
    } finally {
      // Other workouts keep the theme and skeleton chosen in UI settings.
      await setColorTheme(settings.colorTheme).catch(() => {});
      await setSkeletonSettings(buildSkeletonConfig(settings)).catch(() => {});
    }
  }

  async function startPreset(
    name: string,
    workout: SMWorkoutLibrary.SMWorkout,
    {
      guidanceSuggestion = false,
      prepareFirst = false,
    }: { guidanceSuggestion?: boolean; prepareFirst?: boolean } = {},
  ) {
    // Blue for this session only; the demo's settings are restored after it.
    const presetSettings = {
      ...settings,
      colorTheme: SMWorkoutLibrary.ColorTheme.Blue,
      guidanceModeSuggestion:
        guidanceSuggestion || settings.guidanceModeSuggestion,
    };
    try {
      await applyDemoSettings(presetSettings);
      if (prepareFirst) {
        setPreparingPreset(name);
        try {
          // A first download can take ~25 s; on stage, start after 15 s anyway.
          await Promise.race([
            prepareWorkout(workout),
            new Promise<void>(resolve => setTimeout(resolve, 15000)),
          ]);
        } catch (error) {
          // Start anyway; the session downloads what it still needs.
          console.log(`prepareWorkout(${name}) failed:`, error);
        } finally {
          setPreparingPreset(null);
        }
      }
      const result = await startCustomWorkout(
        workout,
        buildModifications(presetSettings),
      );
      showSummaryModal(result.summary || JSON.stringify(result, null, 2));
    } catch (error) {
      Alert.alert(`Unable to start ${name}`, String(error));
    } finally {
      applyDemoSettings(settings).catch(error =>
        console.log('Restoring demo settings failed:', error),
      );
    }
  }

  async function startExampleCustomAssessment() {
    try {
      await applyDemoSettings(settings);
      const exercises = [
        new SMWorkoutLibrary.SMAssessmentExercise(
          'SquatRegular',
          35,
          'SquatRegularInstructionVideo',
          null,
          [
            SMWorkoutLibrary.UIElement.RepsCounter,
            SMWorkoutLibrary.UIElement.Timer,
          ],
          'SquatRegular',
          SUCCESS_SOUND,
          new SMWorkoutLibrary.SMScoringParams(
            SMWorkoutLibrary.ScoringType.Reps,
            0.3,
            null,
            5,
            null,
            null,
          ),
          FAILED_SOUND,
          'SquatRegular',
          'Subtitle',
          'Reps',
          'clean reps',
          { shortIntro: true, playPreExerciseCountdown: true },
        ),
        new SMWorkoutLibrary.SMAssessmentExercise(
          'LungeFront',
          35,
          'LungeFrontInstructionVideo',
          null,
          [
            SMWorkoutLibrary.UIElement.RepsCounter,
            SMWorkoutLibrary.UIElement.Timer,
          ],
          'LungeFront',
          SUCCESS_SOUND,
          new SMWorkoutLibrary.SMScoringParams(
            SMWorkoutLibrary.ScoringType.Reps,
            0.3,
            null,
            5,
            null,
            null,
          ),
          FAILED_SOUND,
          'LungeFront',
          'Subtitle',
          'Reps',
          'clean reps',
          { playRepMilestoneVoice: true, repMilestoneInterval: 5 },
        ),
        new SMWorkoutLibrary.SMAssessmentExercise(
          'PlankHighStatic',
          35,
          'PlankHighStaticInstructionVideo',
          null,
          [SMWorkoutLibrary.UIElement.Timer],
          'PlankHighStatic',
          SUCCESS_SOUND,
          new SMWorkoutLibrary.SMScoringParams(
            SMWorkoutLibrary.ScoringType.Time,
            0.3,
            15,
            null,
            null,
            null,
          ),
          FAILED_SOUND,
          'PlankHighStatic',
          'Subtitle',
          'Time',
          'seconds held',
          {
            guidanceMode: true,
            ...(Platform.OS === 'ios' ? { useWideAngleCamera: false } : {}),
          },
        ),
      ];

      const assessment = new SMWorkoutLibrary.SMWorkout(
        'example-assessment',
        'Example Custom Assessment',
        null,
        null,
        exercises,
        null,
        null,
        null,
        null,
        { exportInternalInsights: settings.exportAssessmentInsights },
      );
      const result = await startCustomAssessment(
        assessment,
        null,
        true,
        showSummary,
        buildModifications(settings),
      );
      showSummaryModal(result.summary || JSON.stringify(result, null, 2));
    } catch (error) {
      Alert.alert('Custom assessment error', String(error));
    }
  }

  async function startBodyCheck() {
    // The Body check always uses the Ocean theme and its own skeleton; the other sessions keep
    // the chosen ones. Unset skeleton values use the demo defaults.
    const defaults = createDefaultDemoSettings();
    const bodyCheckSettings: DemoSettings = {
      ...settings,
      ...Object.fromEntries(
        Object.entries(defaults).filter(([key]) => key.startsWith('skeleton')),
      ),
      ...BODY_CHECK_SKELETON,
      colorTheme: SMWorkoutLibrary.ColorTheme.Ocean,
    };
    try {
      await applyDemoSettings(bodyCheckSettings);
      // A regular workout, so there is no user-data screen; the app shows its own summary screen.
      const result = await startCustomWorkout(
        bodyCheckWorkout(),
        buildModifications(bodyCheckSettings),
      );
      const raw = result.summary || JSON.stringify(result, null, 2);
      const report = bodyCheckReport(raw);
      if (report) {
        setBodyCheck({ report, raw });
      } else {
        showSummaryModal(raw);
      }
    } catch (error) {
      Alert.alert('Body check error', String(error));
    } finally {
      await setColorTheme(settings.colorTheme).catch(() => {});
      await setSkeletonSettings(buildSkeletonConfig(settings)).catch(() => {});
    }
  }

  async function startWorkoutProgramSession() {
    try {
      const parsedWeek = parseInt(week, 10);
      if (Number.isNaN(parsedWeek)) {
        throw new Error('Invalid week');
      }
      const nextSettings = {
        ...settings,
        sessionLanguage: language,
        phoneCalibrationLanguage: language,
      };
      setSettings(nextSettings);
      await applyDemoSettings(nextSettings);
      const config = new SMWorkoutLibrary.WorkoutConfig(
        parsedWeek,
        bodyZone,
        difficulty,
        duration,
        language,
        programName,
        {
          phonePosition: SMWorkoutLibrary.PhonePosition.Floor,
          shortIntro: false,
        },
      );
      const result = await startWorkoutProgram(
        config,
        buildModifications(nextSettings),
      );
      const summary = result.summary || JSON.stringify(result, null, 2);
      showSummaryModal(summary);
    } catch (error) {
      Alert.alert('Unable to start workout program', String(error));
    }
  }
};

const SegmentRow = <T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: [string, T][];
  onChange: (value: T) => void;
}) => (
  <View style={s.segmentRow}>
    {options.map(([label, option]) => {
      const selected = value === option;
      return (
        <Pressable
          key={label}
          style={[s.segmentBtn, selected && s.segmentBtnActive]}
          onPress={() => onChange(option)}
        >
          <Text style={[s.segmentBtnText, selected && s.segmentBtnTextActive]}>
            {label}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

const summaryFromParams = (params: unknown) => {
  if (params && typeof params === 'object') {
    const payload = params as Record<string, unknown>;
    if (typeof payload.summary === 'string') {
      return payload.summary;
    }
    if (typeof payload.data === 'string') {
      return payload.data;
    }
    if (typeof payload.error === 'string') {
      return payload.error;
    }
    return JSON.stringify(payload, null, 2);
  }
  return String(params ?? '');
};

type BalanceReachGameSummary = {
  /** Null when the summary has no round, such as a quit before Go. */
  result: BalanceReachGameResult | null;
  seconds: number | null;
  didFinish: boolean;
  raw: string;
};

/** Reads the round's `balance_reach_game` from a workout summary; same keys on iOS and Android. */
const parseBalanceReachSummary = (
  raw: string,
): Pick<BalanceReachGameSummary, 'result' | 'seconds'> => {
  try {
    const exercises: any[] = JSON.parse(raw)?.exercises ?? [];
    const game = exercises.find(e => e?.balance_reach_game);
    return game
      ? { result: game.balance_reach_game, seconds: typeof game.total_time === 'number' ? game.total_time : null }
      : { result: null, seconds: null };
  } catch {
    return { result: null, seconds: null };
  }
};

const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F2F2F7' },
  mainContainer: { alignItems: 'stretch', padding: 20 },
  wfpContainer: { padding: 20 },
  loader: { marginBottom: 12 },
  sectionLabel: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  segmentBtn: {
    alignItems: 'center',
    backgroundColor: '#E5E5EA',
    borderRadius: 8,
    flex: 1,
    minWidth: 72,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  segmentBtnActive: { backgroundColor: '#007AFF' },
  segmentBtnText: { color: '#333', fontSize: 13, fontWeight: '600' },
  segmentBtnTextActive: { color: '#fff' },
  toggleRow: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toggleLabel: { color: '#000', fontSize: 15 },
  uiSettingsBtn: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderColor: '#007AFF',
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    paddingVertical: 10,
  },
  uiSettingsBtnText: { color: '#007AFF', fontSize: 15, fontWeight: '700' },
  btn: {
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 10,
    marginBottom: 8,
    paddingVertical: 12,
  },
  secondaryBtn: { backgroundColor: '#555' },
  disabledBtn: { opacity: 0.55 },
  btnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  configureCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  textInput: {
    backgroundColor: '#fff',
    borderColor: '#C7C7CC',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    color: '#000',
    fontSize: 15,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  wfpLabel: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    marginTop: 8,
  },
  wfpInput: {
    backgroundColor: '#fff',
    borderColor: '#C7C7CC',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    color: '#000',
    fontSize: 14,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modalBg: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    flex: 1,
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    maxHeight: '80%',
    padding: 20,
    width: '85%',
  },
  modalScroll: { maxHeight: 400 },
  modalText: { color: '#007AFF', fontSize: 14, marginBottom: 8 },
  highlightText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 12,
  },
  closeBtn: {
    alignItems: 'center',
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    paddingVertical: 10,
  },
  closeBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  pendingText: { color: '#999', textAlign: 'center' },
  gameTitle: { color: '#111', fontSize: 20, fontWeight: '700', textAlign: 'center' },
  gameScoreCaption: {
    color: '#666',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 3,
    marginTop: 16,
    textAlign: 'center',
  },
  gameScore: {
    color: '#007AFF',
    fontSize: 64,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    textAlign: 'center',
  },
  gameStats: { marginBottom: 12, marginTop: 8 },
  gameStatRow: {
    borderBottomColor: '#eee',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  gameStatLabel: { color: '#444', fontSize: 15 },
  gameStatValue: { color: '#111', fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600' },
  gameNote: { color: '#666', fontSize: 14, marginVertical: 12, textAlign: 'center' },
  gameSecondaryBtn: { backgroundColor: '#007AFF', marginBottom: 8 },
});

export default App;
