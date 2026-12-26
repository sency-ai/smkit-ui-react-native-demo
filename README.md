# [react-native-smkit-ui demo](https://github.com/sency-ai/smkit-sdk)

This demo uses the published `@sency/react-native-smkit-ui` `2.5.2` release from npm.

Native versions declared by the React Native package:
- iOS: `SMBase` / `SMKit` / `SMKitUI` `2.8.5`
- Android: `com.sency.smkitui:smkitui` / `com.sency.smkit:smkit` / `com.sency.smbase.nativeclient:smbase-native-client` `2.1.3`

The iOS bridge uses the `exitSDK(completion:)` API. See [What's new in 2.5.2](#whats-new-in-252), [What's new in 2.5.0](#whats-new-in-250), [What's new in 2.4.7](#whats-new-in-247) and [What's new in 2.4.6](#whats-new-in-246) for the features this demo adds.

The demo configures voice, feedback frequency, assessment insights, optional customer code, and Mandarin. After configuration, it can request a customer asset by identifier and show its local path.

The app mirrors the native iOS demo structure with a Settings screen, a Build Workout flow, assessment examples, custom assessment examples, and workout-from-program examples.

## Table of Contents

1. [Installation](#installation)
2. [Setup](#setup)
3. [Configure](#configure)
4. [Start](#start)
5. [UI Customization and Phone Calibration](#ui-customization-and-phone-calibration)
6. [Excluding Feedback](#excluding-feedback)
7. [Setting Text Language](#setting-text-language)
8. [Setting Pause Types](#setting-pause-types)
9. [Advanced Configuration](#advanced-configuration)
10. [Exercise and Workout Options](#exercise-and-workout-options)
11. [Prepare a workout in the background](#prepare-a-workout-in-the-background)
12. [What's new in 2.5.2](#whats-new-in-252)
13. [What's new in 2.5.0](#whats-new-in-250)
14. [What's new in 2.4.7](#whats-new-in-247)
15. [What's new in 2.4.6](#whats-new-in-246)
16. [Body check summaries](#body-check-summaries)
17. [Platform Notes](#platform-notes)
18. [Run this demo on a phone](#run-this-demo-on-a-phone)

## Installation

Install the React Native package from npm:

```json
"@sency/react-native-smkit-ui": "2.5.2"
```

Then install native dependencies. The Podfile resolves SMBase, SMKit and SMKitUI 2.8.5 from `https://bitbucket.org/sencyai/ios_sdks_release.git`, and Gradle resolves the Android 2.1.3 artifacts from `https://artifacts.sency.ai/artifactory/release/`:

```sh
npm ci
cd ios
pod install
cd ..
```

The iOS 2.8.5 frameworks contain only an x86_64 simulator slice, so the Xcode project and Podfile exclude arm64 from simulator builds. On Apple Silicon the simulator runs the app under Rosetta; device builds are unaffected.

## Local authentication key

The demo reads its default auth key from a local, Git-ignored `.env` file. Create
it from the example and enter the auth key locally:

```sh
cp .env.example .env
```

```dotenv
API_PUBLIC_KEY=YOUR_INTERNAL_KEY
```

When `.env` sets a key, the app configures the SDK on launch. If that fails, or
no key is set, the Configure screen stays open with the key prefilled, where it
can be changed for the current app session. Do not commit `.env`; values compiled
into a mobile app can be recovered by its users.

The [Expo example](expo/README.md) renders this same app and reads its key from
`expo/.env` (`EXPO_PUBLIC_API_PUBLIC_KEY`).

## Setup

- [iOS Setup](docs/ios-setup.md)
- [Android Setup](docs/android-setup.md)

The native setup must include camera permissions, the Sency iOS pod source, and the Sency Android Maven repository described in those guides.

## Configure

Configure SMKitUI as early as possible, usually on app launch:

```ts
import { configure, SMWorkoutLibrary } from '@sency/react-native-smkit-ui';

await configure('YOUR_AUTH_KEY', SMWorkoutLibrary.Language.English, {
  customerCode: 'YOUR_CUSTOMER_CODE', // optional; .env: CUSTOMER_CODE
  voiceFeedbackVoice: 'male_1',
  feedbackFrequency: 'normal',
  includeAssessmentInsights: true,
});
```

To reduce wait time, call `configure` before the user starts an assessment or workout.

**Important:** SMKitUI will not start a session until `configure` succeeds.

## Start

The demo includes examples for the main SDK entry points:

- [Start Assessment](Assessment.md)
- [Start Workout](Workout.md)
- [Build Your Own Assessment](CustomizedAssessment.md)
- [Workout From Program](wfp.md)
- Build Workout, implemented in [components/WorkoutBuilderScreen.tsx](components/WorkoutBuilderScreen.tsx)
- Mobility Flow and Example workout, preset buttons at the top of the main screen that run in the blue theme, defined in [components/demoPresets.ts](components/demoPresets.ts)

### Start Assessment

```ts
import {
  startAssessment,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';

const result = await startAssessment(
  SMWorkoutLibrary.AssessmentTypes.Fitness,
  true,
  null,
  false,
  '',
  JSON.stringify({
    primaryColor: '#4CAF50',
    phoneCalibration: { enabled: true },
  })
);
```

### Start a Custom Workout

```ts
import {
  startCustomWorkout,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';

const workout = new SMWorkoutLibrary.SMWorkout(
  'demo-workout',
  'Demo Workout',
  null,
  null,
  [
    new SMWorkoutLibrary.SMExercise(
      'Squat Regular',
      30,
      'SquatRegularInstructionVideo',
      null,
      [
        SMWorkoutLibrary.UIElement.Timer,
        SMWorkoutLibrary.UIElement.RepsCounter,
        SMWorkoutLibrary.UIElement.GaugeOfMotion,
      ],
      'SquatRegular',
      null,
      null
    ),
  ],
  null,
  null,
  null
);

const result = await startCustomWorkout(
  workout,
  JSON.stringify({
    phoneCalibration: { enabled: true },
  })
);
```

## UI Customization and Phone Calibration

Use the `modifications` JSON string when starting a session to customize simple UI values and phone calibration:

```ts
const modifications = JSON.stringify({
  primaryColor: '#4CAF50',
  phoneCalibration: {
    enabled: true,
  },
  showProgressBar: true,
  showCounters: true,
});
```

The demo keeps these values in `DemoSettings` and applies them to assessments, custom workouts, custom assessments, and workout-from-program sessions.

## Excluding Feedback

You can exclude feedback from the in-session UI:

```ts
import { setFeedbacksUIToExclude } from '@sency/react-native-smkit-ui';

await setFeedbacksUIToExclude(['PushupKneesOnFloor']);
```

You can also exclude feedback from data and UI where supported:

```ts
import { setExcludedFeedbacks } from '@sency/react-native-smkit-ui';

await setExcludedFeedbacks(['PushupKneesOnFloor']);
```

Platform note: data-level feedback exclusion depends on native platform support. UI-only exclusion is the safer cross-platform default.

## Setting Text Language

Set session text and phone calibration text before starting a session:

```ts
import {
  setPhoneCalibrationLanguage,
  setSessionLanguage,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';

await setSessionLanguage(SMWorkoutLibrary.Language.English);
await setPhoneCalibrationLanguage(SMWorkoutLibrary.Language.English);
```

Currently advertised demo languages are English and Hebrew.

## Setting Pause Types

Choose the pause dialog buttons before a session starts:

```ts
import { setPauseTypes, SMWorkoutLibrary } from '@sency/react-native-smkit-ui';

await setPauseTypes([
  SMWorkoutLibrary.PauseType.Resume,
  SMWorkoutLibrary.PauseType.Skip,
  SMWorkoutLibrary.PauseType.Quit,
]);
```

## Advanced Configuration

Set advanced SDK behavior before starting a session. The demo exposes these controls in the UI Settings screen.

```ts
import {
  setColorTheme,
  setCounterPreferences,
  setEnableButtonTutorial,
  setEnableHeartRateRest,
  setEnableWatchCompanion,
  setEndExercisePreferences,
  setFeedbacksUIToExclude,
  setExerciseSummaryTimingMetricsEnabled,
  setGuidanceDebugLogging,
  setGuidanceModeSuggestionEnabled,
  setHeartRateRestThreshold,
  setIncludeAssessmentInsights,
  setInstructionVideoConfig,
  setIntelligenceRestEnabled,
  setPhoneMovementCountPreventionEnabled,
  setPlayBodyCalibrationAudio,
  setPlayPhoneCalibrationAudio,
  setPoseModelChoice,
  setSkeletonSettings,
  setSmallBodyPartFocusEnabled,
  setStartTimerOnFirstActivity,
  setShowDebugBoundingBox,
  setUseDefaultGuidanceMode,
  setVariationMismatchFeedbackEnabled,
  setWorkoutContinuationTimerDuration,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';

await setIntelligenceRestEnabled(true);
await setPlayPhoneCalibrationAudio(true);
await setPlayBodyCalibrationAudio(true);
await setEnableButtonTutorial(true);
await setShowDebugBoundingBox(false);
await setEnableWatchCompanion(true);
await setEnableHeartRateRest(true);
await setHeartRateRestThreshold(160);
await setStartTimerOnFirstActivity(true);
await setPhoneMovementCountPreventionEnabled(true);
await setVariationMismatchFeedbackEnabled(true);
await setWorkoutContinuationTimerDuration(8);
await setColorTheme(SMWorkoutLibrary.ColorTheme.Green);
await setCounterPreferences(SMWorkoutLibrary.CounterPreferences.PerfectOnly);
await setEndExercisePreferences(
  SMWorkoutLibrary.EndExercisePreferences.TargetBased
);
await setInstructionVideoConfig({
  displayMode: 'mediumCycle',
  mediumSizeCycles: 3,
});
await setSkeletonSettings({
  hidden: false,
  preset: SMWorkoutLibrary.SkeletonPreset.NeonGlow,
  connectionStyle: SMWorkoutLibrary.SkeletonConnectionStyle.Solid,
  jointShape: SMWorkoutLibrary.SkeletonJointShape.Circle,
  dotsOpacity: 1,
  connectionsOpacity: 0.8,
});
await setUseDefaultGuidanceMode(true);
await setGuidanceDebugLogging(false);
await setFeedbacksUIToExclude(['PushupKneesOnFloor']);
```

### Android Configure-Time Options

Choose these options before `configure()`. The demo exposes them from UI Settings before initialization; timing metrics and insight inclusion affect the next configuration only.

```ts
import {
  setExerciseSummaryTimingMetricsEnabled,
  setGuidanceModeSuggestionEnabled,
  setIncludeAssessmentInsights,
  setPoseModelChoice,
  setSmallBodyPartFocusEnabled,
  SMWorkoutLibrary,
} from '@sency/react-native-smkit-ui';

await setPoseModelChoice(SMWorkoutLibrary.PoseModelChoice.AdaptiveChoice); // or ProPlus (2.0.3)
await setGuidanceModeSuggestionEnabled(true);
await setSmallBodyPartFocusEnabled(true);
await setExerciseSummaryTimingMetricsEnabled(true);
await setIncludeAssessmentInsights(true);
```

### Android Guidance Config

Android also supports an optional native config string:

```ts
import { setConfigString } from '@sency/react-native-smkit-ui';

await setConfigString('key=value');
```

### Runtime Controls

```ts
import {
  clearAdaptiveRomCache,
  quitWorkout,
} from '@sency/react-native-smkit-ui';

await quitWorkout();
await clearAdaptiveRomCache();
```

From 2.4.6, `performWorkoutCommand()` and `getWorkoutCommandToken()` work on Android too, along with `isWorkoutRunning()` and `showWorkoutStatusMessage()`. Android suggestions are accept or decline: `answer: 'resume'` declines and the other answers accept.

Platform note: `pauseSDK()` and `resumeSDK()` are iOS-only. On Android, use the in-session pause UI.

## Exercise and Workout Options

The Build Workout screen starts empty, loads supported movements on iOS, falls back to the demo catalog on Android, filters out Rowing, and lets you add, remove, reorder, configure, and start exercises. On iOS it also displays the native exercise type returned by `getExerciseType()` when an exercise is added.

The builder exposes:
- Duration
- Phone position
- Guidance mode
- Wide angle camera (both platforms from 2.4.6)
- Visual form-feedback overlays for the exercise
- Heart-rate recovery measurement on a `Rest` exercise
- Short intro
- Pre-exercise countdown audio
- Rep milestone voice and interval
- Sound on each rep
- Android target-reps completion voice and intent voice feedback
- Android target-reps progress (with a reps scoring target)
- Adaptive ROM feedback and warmup reps
- Stretch-set repetitions, seconds, and rest
- Android position repetitions, with target reps and seconds per rep
- Android display context (warm-up/main-set circuit titles) and insight export
- Workout continuation


### Adaptive ROM

```ts
new SMWorkoutLibrary.SMExercise(
  'Squat Regular',
  30,
  'SquatRegularInstructionVideo',
  null,
  [SMWorkoutLibrary.UIElement.Timer, SMWorkoutLibrary.UIElement.RepsCounter],
  'SquatRegular',
  null,
  null,
  {
    adaptiveRomFeedbackEnabled: true,
    adaptiveRomWarmupReps: 2,
  }
);
```

### Per-Exercise Audio

```ts
new SMWorkoutLibrary.SMExercise(
  'High Knees',
  30,
  'HighKneesInstructionVideo',
  null,
  [SMWorkoutLibrary.UIElement.Timer, SMWorkoutLibrary.UIElement.RepsCounter],
  'HighKnees',
  null,
  null,
  {
    playPreExerciseCountdown: true,
    playRepMilestoneVoice: true,
    repMilestoneInterval: 5,
    playSoundOnEachRep: true,
  }
);
```

### Stretch Sets

```ts
new SMWorkoutLibrary.SMExercise(
  'Downward Dog',
  40,
  'DownwardDogStretchInstructionVideo',
  null,
  [SMWorkoutLibrary.UIElement.Timer],
  'DownwardDogStretch',
  null,
  null,
  {
    stretchSetConfig: new SMWorkoutLibrary.StretchSetConfig(3, 8, {
      restSecondsBetweenStretches: 4,
    }),
  }
);
```

### Workout Continuation

```ts
const continuation = new SMWorkoutLibrary.WorkoutContinuation(
  '',
  [
    new SMWorkoutLibrary.SMExercise(
      'Jumping Jacks',
      20,
      'JumpingJacksInstructionVideo',
      null,
      [SMWorkoutLibrary.UIElement.Timer, SMWorkoutLibrary.UIElement.RepsCounter],
      'JumpingJacks',
      null,
      null
    ),
  ],
  null
);
```

The demo Build Workout mode does not attach custom workout sounds.

## Prepare a workout in the background

The **Balance Reach Game** buttons open an instruction screen ([components/BalanceGameScreen.tsx](components/BalanceGameScreen.tsx)) that prepares the round while the player reads. After `configure` succeeds, call `prepareWorkout` with the same workout you will start:

```js
useEffect(() => {
  preloadModels().catch(() => {}); // optional
  prepareWorkout(workout).catch(() => {}); // the start downloads what is still missing
}, [workout]);
```

- `prepareWorkout(workout)` downloads the videos and voices the workout needs. It resolves to `true` once they are downloaded and verified.
- `preloadModels()` prepares the motion models and downloads the voice files every workout shares. The SDK already does this after `configure`, unless `automaticallyPreloadModels` is `false`. It resolves before the models are ready.
- Don't block the Start button. An early start waits only for what is still missing.

## What's new in 2.5.2

RN 2.5.2 pins iOS SMBase, SMKit and SMKitUI 2.8.5 and the Android artifacts 2.1.3.

- **Smaller downloads before a workout.** A workout no longer downloads side-switch, easier-exercise and combination voice files for exercises it does not contain. The voice files every workout shares download in the background after `configure`. No app change is needed.
- **Network errors.** `isNetworkError(error)` tells whether a workout failed because a download dropped, timed out or the device was offline, so an app can ask the user to check the connection and start again.
- **An exercise's own `uiElements` on Android.** They are now used when the exercise supports them. Earlier releases always used the defaults. Pass `null` to get the defaults.

## What's new in 2.5.0

RN 2.5.0 pins iOS SMBase, SMKit and SMKitUI 2.8.2 and the Android artifacts 2.0.9.

- **Balance Reach game on a BOSU.** The **Balance Reach Game on BOSU (30 s)** button opens the instructions for a 30-second `SingleLegBalanceReachGameRight` round with `unstableSurface: true`, the one-foot game for a player on a BOSU or balance pad. It checks only that the lifted (left) foot is above the white line drawn beside it and that the standing foot stays put; soft knees, leaning and wobbling are fine. While the foot is down, the line is dashed with rising arrows and the targets dim. Stance coaching is muted, and the small instruction video is not shown during play. The summary entry reports `unstable_surface: true` alongside `balance_reach_game`.
- **`unstableSurface` on other exercises.** Single-leg stance (`SingleLegStanceLeft`/`Right`) allows a softer standing knee, more lean and more sway, and Balance Reach keeps targets closer. Other exercises ignore it.

## What's new in 2.4.7

RN 2.4.7 pins iOS SMBase, SMKit and SMKitUI 2.7.9 and the Android artifacts 2.0.6.

- **Balance Reach game.** The **Balance Reach Game (60 s)** button opens the instructions for one `SingleLegBalanceReachGameRight` round, with the timer and reps counter, and shows its own summary: score, hits, misses, best streak, gold hits, average reaction time and time played. Like the Body check, the round uses the Ocean theme and a skeleton of small glowing dots with no lines; other sessions keep the theme and skeleton chosen in UI settings. Build Workout lists `SingleLegBalanceReachGameLeft` and `SingleLegBalanceReachGameRight` with a 30-second default.
- **Game results in the summary.** The game exercise's summary entry has a `balance_reach_game` object (`score`, `hits`, `misses`, `best_streak`, `gold_hits`, `average_reaction_seconds`) on both platforms. The final score stays on screen for 3 seconds after the round.
- **Phone calibration switch.** The UI Settings phone calibration switch sends `phoneCalibration: { enabled }` in the start call's `modifications`. Turning it off hides the SDK's phone placement screen, so an app can show its own; body calibration still runs.
- **Session lifecycle.** Await each start call. Starting a session while another is active or stopping rejects with `E_SESSION_BUSY` and leaves the first one running. On Android, a start whose SDK screen does not open within 60 seconds rejects with `E_SESSION_START_TIMEOUT`.

## What's new in 2.4.6

UI Settings exposes each of these, and they apply on both platforms.

```ts
import {
  addWorkoutEventListener,
  setAdaptiveCorrectionEasing,
  setHeartRateProfile,
  setHeartRateRecoveryRestEnabled,
  setLightingHintsEnabled,
  setPropagateExerciseSwitches,
  setPropagateHostExerciseSwitches,
  setReplayIntegrity,
  setSmartHeartRateRestEnabled,
  setVisualFeedbacksEnabled,
} from '@sency/react-native-smkit-ui';

// Heart rate (needs fresh readings from the Watch companion or updateLiveHeartRate)
await setSmartHeartRateRestEnabled(true); // with setEnableHeartRateRest(true)
await setHeartRateRecoveryRestEnabled(true); // end inserted rests once recovered
await setHeartRateProfile({ age: 40, restingHeartRate: 60 });

// Coaching
await setVisualFeedbacksEnabled(true);
await setAdaptiveCorrectionEasing(true);
await setPropagateExerciseSwitches(true);
await setPropagateHostExerciseSwitches(true);

// Calibration
await setLightingHintsEnabled(true); // backlight, glare and low-light hints

// Replay integrity (a workout video filmed off a screen)
await setReplayIntegrity({ enabled: true, blocksCounting: false, challengesEnabled: true });

const sub = addWorkoutEventListener(event => {
  if (event.type === 'replayIntegrityChanged') console.log(event.state.suspicious, event.state.reasons);
});
```

Per-exercise options:

```ts
new SMWorkoutLibrary.SMExercise('Rest', 60, null, null, [UIElement.Timer], 'Rest', null, null, {
  measureHeartRateRecovery: true,
});
new SMWorkoutLibrary.SMExercise('Squats', 30, null, null, [UIElement.RepsCounter], 'SquatRegular', null, null, {
  enableVisualFeedbacks: true,
});
```

New in the summary, and shown above the raw JSON in the demo's summary dialog:
- Workout: `heart_rate_summary` (with `recoveryMeasurements`), `suggestions`, `modifications`.
- Exercise: `heart_rate_summary`, `heart_rate_avg`, `heart_rate_peak`, `original_detector`, `switched_to_detector`, `modification_source`, `modification_kind`, `rest_suggestion_reason`, `rest_end_reason`, `summary_breakdown`, and `interval_insights` (one row per rep or per held second, also inside Mobility Flow blocks).
- `peak_range_of_motion_score` is 0–100 on both platforms.

Also new: `SMWorkoutLibrary.ColorTheme.Ocean`, `SMWorkoutLibrary.PoseModelChoice.ProPlus` (Android), and a 77-combo catalog (`Combo01`–`Combo77`). `Combo05`–`Combo54` changed movement pairs since 2.4.5, so check stored combo IDs.

## Body check summaries

The **Body check (7 moves, own summary)** button runs a regular workout with `startCustomWorkout`, so there is no age and gender screen, and the app shows its own summary screen. The moves are in `components/bodyCheck.ts`, 20 seconds each, with the phone on the floor, the Ocean color theme, and a skeleton of small glowing dots without connecting lines (`BODY_CHECK_SKELETON`). The theme and skeleton apply to this session only:

| Move | Detector | Category | SDK scoring params | Score shown |
| --- | --- | --- | --- | --- |
| Standing Side Bend — Right / Left | `StandingSideBendRight` / `StandingSideBendLeft` | Mobility | `rom`, 0.5, `StandingSideBendLateralTorsoFlex` | SDK score shown as `score / 2 + 50` |
| Jefferson Curl | `JeffersonCurl` | Mobility | `rom`, 0.5, `JeffersonCurlHandsReach` | Max ROM × average in-position technique |
| Overhead Squat | `SquatRegularOverheadStatic` | Lower body | `rom`, 0.9, `HipCreaseDepth` | Max ROM × average in-position technique |
| Single-Leg Raise — Right / Left | `StandingKneeRaiseRight` / `StandingKneeRaiseLeft` | Balance | `time`, 0.5, 20 s | Max ROM × average in-position technique |
| High Knees | `HighKnees` | Cardio | `reps`, 0.8, 20 reps | Speed score, plus the reps done |

Adaptive ROM and guidance suggestions are off, and the Left side of a Right→Left pair gets its short intro. `rom` scoring needs a `targetRom` feedback type: without one the SDK throws `ScoringParamsErrors.MissingTargetRom` (error 3).

Each move card shows:
- **Holds:** "Final score", then Time in position (`15 sec / 20 sec total`), Max ROM, and Average in-position technique.
- **Side bends:** "Final score", then Flexibility and core activation, Shoulder-elbow postural control, Time in position, and Max ROM.
- **High knees:** "Speed score" (the configured `speedScore`, else `total_score`, else reps / 20), then Repetitions.

A hold under 2 seconds in position is "Not performed" (—), but still shows its time and Max ROM.

The per-rep and per-held-second record (`interval_insights`) drives the details:
- **Hold time** is the sum of each second's `inPositionMs`, capped at the exercise length.
- **Average in-position technique** is the clean share of in-position time (`cleanMs / inPositionMs`). Without the record, it falls back to `time_in_position_perfect / time_in_position`.
- **The timeline** has one mark per rep or second: clean, corrected, out of position, or no tracking. A hold second is filled by the part spent in position. Tap a mark for its form cues and timing.

`bodyCheckReport(summary)` returns all of this as data:

```ts
const result = await startCustomWorkout(bodyCheckWorkout(), modifications);
const report = bodyCheckReport(result.summary);
// report.bodyScore      66 (average of the performed moves' scores)
// report.headline       'Strong cardio. Lower body is the one to work on.'
// report.categories[1]  { category: 'Lower body', score: 48, measured: true, isGoal: true, isStrength: false }
// report.moves[6]       { title: 'High knees', headlineTitle: 'Speed score', score: 88, headline: '88%', reps: 27,
//                         metrics: [{ id: 'Repetitions', title: 'Repetitions', value: 27, display: '27' }],
//                         timelineTitle: 'Rep timeline', timeline: [{ title: 'Rep 1', mark: 'clean', ... }] }
```

Categories average the scores of their performed moves. A category with nothing performed has `measured: false` and is never the goal or the strength. For left/right pairs, `sideGap` gives the weaker side and the gap in points.

## Platform Notes

- iOS-only: `pauseSDK`, `resumeSDK`, `getSupportedMovements`, `getExerciseType`, rowing phone calibration, accurate pose estimation, debug bounding box, and the Watch companion. The matching settings resolve as no-ops on Android for API parity.
- Android-only: `clearAdaptiveRomCache`, `setConfigString`, `setPoseModelChoice`, guidance-mode suggestions, small-body-part focus, exercise-summary timing metrics, assessment insights, target-reps completion voice, intent voice feedback, position reps, and pause buttons `Rest` / `Switch`.
- iOS-focused: audio mixing and external audio control depend on native iOS audio session behavior.
- Cross-platform: phone calibration, session language, core pause buttons, instruction video config, skeleton styling, adaptive ROM, guidance mode, countdown audio, rep audio, stretch sets, phone movement prevention, variation mismatch feedback, button tutorial, workout continuation, the Balance Reach game, and everything in [What's new in 2.4.6](#whats-new-in-246), including heart-rate rest, visual feedbacks, wide-angle camera and workout commands.

Having issues? [Contact us](mailto:support@sency.ai) and let us know what the problem is.

## Run this demo on a phone

This demo uses the published React Native 2.5.2 release, which
declares Android SMKitUI 2.1.3 and iOS SMKitUI 2.8.5. The Android pose model defaults to Adaptive
Choice; no Basic model override is applied.

From the demo root, run `npm ci` to install the 2.5.2 package. Start Metro in a terminal with `npm start` and keep it running while using a Debug build.

For iPhone, connect and unlock the phone, open `ios/RNSMKitUIDemoApp.xcworkspace` in Xcode, select your development team and iPhone, then press Run. Install the iOS pods as shown above first.

For a standalone iPhone build with JavaScript bundled, run `npx react-native run-ios --device --mode Release` from the demo root after installing pods. This Release build does not need Metro.

For Android, connect and unlock the phone, then run:

```sh
adb devices
adb reverse tcp:8081 tcp:8081
cd android
./gradlew :app:installDebug
cd ..
adb shell am start -n com.rnsmkituidemoapp/.MainActivity
```

If more than one device is listed, pass `-s SERIAL` to each `adb` command and
run `./gradlew :app:assembleDebug` followed by
`adb -s SERIAL install -r android/app/build/outputs/apk/debug/app-debug.apk`
from the demo root. Alternatively, run
`npx react-native run-android --device SERIAL --no-packager` after starting
Metro. Keep the device online for the first SDK configuration.

Allow camera access when prompted. Configure the SDK with your key before starting an assessment.

For Expo SDK 57 and Expo Router, see the [Expo example](expo/README.md).
