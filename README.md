This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

## Workout timer

Start a workout and allow notifications. The lock screen shows elapsed workout time, then counts down rest after each set. Adjusting the timer moves the alert. Skipping rest, undoing the set or ending the workout cancels it. The alert uses the phone’s notification tone and respects sound and focus settings.

In the app, brief messages celebrate logged sets, new weight records and saved workouts. A green banner appears when rest ends. **Settings → Rest alerts → Workout vibration** controls the buzz when logging a set and finishing rest. It defaults to on and is saved on the device. Changing it leaves the tone and visual feedback enabled. System notification haptics, including those on a locked iPhone, follow the phone’s notification settings.

- **Android** — For precise timing while locked, go to **Settings → Rest alerts → Alarms & reminders** and allow access. Android can delay the alert without this access.
- **iPhone** — The lock-screen timer requires iOS 16.2 or later with Live Activities enabled. Earlier versions still support the rest alert. When configuring signing in Xcode, use the same team for GymTracker and WorkoutWidget and keep the widget bundle ID prefixed with the app’s bundle ID.

### Using another app during a workout

- **Android 8 or later** — Open **Settings → Rest alerts → Set up mini timer**, select GymTracker and allow display over other apps. Switch apps during a workout to see completed sets, progress and elapsed time or the rest countdown. The mini timer fades after four seconds. Tap it to return to the workout or drag it to move it. To close it, drag it to the circle at the bottom of the screen and release when the circle turns red. The workout keeps running. The timer reappears the next time you leave GymTracker during a workout.
  Without overlay access, supported phones use Android’s picture-in-picture window when you go Home. Turn off both modes with **Settings → Rest alerts → Floating workout timer**.
- **iPhone** — With Live Activities enabled on models with Dynamic Island, the compact view shows completed sets and the current timer. Touch and hold it for the expanded progress bar. The Lock Screen also shows the set count.

Rebuild the native app to pick up timer changes.

## History

- **Workouts** shows weekly totals, personal records and session details. **Calendar** marks training days; select a date to see its workouts.
- **Body weight** stores one weigh-in per local date. Choose a date to backfill it or tap an entry to edit or delete it. Weekly averages use logged days only, starting Monday. The chart shows the latest seven readings or recorded weeks. Changing kg/lb changes the display, not the stored measurements.
- **Exercises** charts the last seven sessions per exercise. Search by exercise and switch between top weight, volume and total reps.

## Exporting data

In **Settings → Export data**, select Excel, CSV or PDF, choose a report and tap **Preview** before saving or sharing. Files are generated locally. Custom dates include both endpoints and use the local workout start date or weigh-in date. The weekly plan always reflects the current plan. Active sessions are excluded.

- **Excel (.xlsx)** includes one sheet per nonempty selection plus `Metadata` (GymTracker schema version 1). `Workouts` has one row per completed set, `BodyWeight` one per date, and `WeeklyPlan` one per planned exercise or empty day. Stable IDs, one-based ordering, UTC timestamps, original kg values, exercise details and rep targets are retained for future imports. Keep the original workbook unchanged. Import is not yet supported.
- **CSV** exports a single table in UTF-8 with kg values. Potential spreadsheet formulas are prefixed with an apostrophe.
- **PDF** uses the selected language and display units and is intended for reading or printing.

Rebuild the native app after installing the dependencies (run `bundle exec pod install` in `ios` on macOS).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
