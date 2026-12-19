/**
 * Gym Tracker — log workouts, sets and exercises.
 *
 * @format
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Pressable,
  StatusBar,
  StyleSheet,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BrandSplash } from './src/components/BrandSplash';
import { Icon, IconName } from './src/components/Icon';
import { RestTimer } from './src/components/RestTimer';
import { Text } from './src/components/Text';
import {
  WorkoutFeedback,
  FeedbackEvent,
} from './src/components/WorkoutFeedback';
import { I18nProvider, useI18n } from './src/i18n';
import type { MessageKey } from './src/i18n/en';
import { ExercisesScreen } from './src/screens/ExercisesScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { PlanScreen } from './src/screens/PlanScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { WorkoutScreen } from './src/screens/WorkoutScreen';
import { StoreProvider, useStore } from './src/store';
import { useWorkoutTimer, workoutTimer } from './src/useWorkoutTimer';
import { colors, spacing } from './src/theme';

type Tab = 'workout' | 'plan' | 'history' | 'exercises' | 'settings';

const TABS: { key: Tab; label: MessageKey; icon: IconName }[] = [
  { key: 'plan', label: 'tab.plan', icon: 'plan' },
  { key: 'history', label: 'tab.history', icon: 'history' },
  { key: 'workout', label: 'common.start', icon: 'playOutline' },
  { key: 'exercises', label: 'tab.library', icon: 'library' },
  { key: 'settings', label: 'settings.title', icon: 'settings' },
];

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <StoreProvider>
        <LocalizedApp />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function LocalizedApp() {
  const { state } = useStore();
  return (
    <I18nProvider unit={state.unit}>
      <Root />
    </I18nProvider>
  );
}

/** Plays the brand intro over the app while saved data and language load. */
function Root() {
  const { state } = useStore();
  const { ready: languageReady } = useI18n();
  const loaded = state.loaded && languageReady;
  const [splash, setSplash] = useState(true);
  const hideSplash = useCallback(() => setSplash(false), []);
  return (
    <View style={styles.root}>
      {loaded ? <AppContent /> : null}
      {splash ? (
        <BrandSplash
          ready={loaded}
          returning={state.returning}
          onFinish={hideSplash}
        />
      ) : null}
    </View>
  );
}

function TabPanel({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  return active || visited ? (
    <View style={active ? styles.root : styles.hidden}>{children}</View>
  ) : null;
}

function AppContent() {
  const timer = useWorkoutTimer();
  const { state, dispatch } = useStore();
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('workout');
  const train = () => setTab('workout');

  const [feedback, setFeedback] = useState<FeedbackEvent>();
  const resting = !!state.rest;
  const training = !!state.active;
  useEffect(() => {
    if (!training) return;
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (url === 'gymtracker://workout') setTab('workout');
    });
    return () => subscription.remove();
  }, [training]);

  useEffect(() => {
    if (!feedback) return;
    if (
      (feedback === 'saved' && training) ||
      (feedback === 'ready' && (!training || resting)) ||
      ((feedback === 'record' || feedback === 'logged') && !resting)
    ) {
      setFeedback(undefined);
      return;
    }
    const timeout = setTimeout(() => setFeedback(undefined), 3500);
    return () => clearTimeout(timeout);
  }, [feedback, resting, training]);

  const stopRest = useCallback(
    (elapsed: boolean) => {
      dispatch({ type: 'stopRest' });
      if (!elapsed || AppState.currentState === 'background') return;
      // Android's alarm handles vibration even when React is suspended.
      if (state.vibration && !workoutTimer?.setVibration) {
        Vibration.vibrate([0, 250, 120, 250]);
      }
      setFeedback('ready');
    },
    [dispatch, state.vibration],
  );

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.root}>
        <TabPanel active={tab === 'workout'}>
          {state.active ? (
            <WorkoutScreen key={state.active.id} onFeedback={setFeedback} />
          ) : (
            <HomeScreen
              onOpenPlan={() => setTab('plan')}
              onOpenLibrary={() => setTab('exercises')}
            />
          )}
        </TabPanel>
        <TabPanel active={tab === 'plan'}>
          <PlanScreen onTrain={train} />
        </TabPanel>
        <TabPanel active={tab === 'history'}>
          <HistoryScreen onTrain={train} />
        </TabPanel>
        <TabPanel active={tab === 'exercises'}>
          <ExercisesScreen onTrain={train} />
        </TabPanel>
        <TabPanel active={tab === 'settings'}>
          <SettingsScreen />
        </TabPanel>
        {state.active && tab !== 'workout' ? (
          <Pressable
            style={styles.resume}
            accessibilityRole="button"
            onPress={train}
          >
            <Icon name="play" color={colors.accent} size={16} />
            <Text style={styles.resumeTitle}>{t('workout.resume')}</Text>
            <Text style={styles.resumeName} numberOfLines={1}>
              {state.active.name}
            </Text>
            <Icon name="next" size={16} color={colors.accent} />
          </Pressable>
        ) : null}
        {state.rest ? (
          <RestTimer
            endsAt={state.rest.endsAt}
            total={state.rest.total}
            onChange={endsAt => dispatch({ type: 'adjustRest', endsAt })}
            onDone={stopRest}
          >
            <WorkoutFeedback
              event={
                feedback === 'logged' || feedback === 'record'
                  ? feedback
                  : 'rest'
              }
              timer={timer}
            />
          </RestTimer>
        ) : feedback === 'ready' || feedback === 'saved' ? (
          <WorkoutFeedback event={feedback} timer={timer} />
        ) : null}
      </View>
      <View style={styles.tabBar} accessibilityRole="tablist">
        <View style={styles.tabSurface} pointerEvents="none" />
        {TABS.map(item => {
          const selected = item.key === tab;
          const start = item.key === 'workout';
          const label = t(item.label);
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.tab,
                !start && styles.sideTab,
                !start && selected && styles.selectedTab,
                pressed && styles.pressed,
              ]}
              onPress={() => setTab(item.key)}
            >
              {start ? (
                <View style={styles.startButton}>
                  <Icon name={item.icon} color={colors.onAccent} size={28} />
                </View>
              ) : (
                <Icon
                  name={item.icon}
                  color={selected ? colors.accent : colors.muted}
                  size={24}
                />
              )}
              <Text
                style={[
                  styles.tabLabel,
                  (start || selected) && styles.accentLabel,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  hidden: { display: 'none' },
  tabBar: {
    flexDirection: 'row',
    alignSelf: 'center',
    width: '92%',
    maxWidth: 560,
    marginVertical: spacing(1),
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
  tabSurface: {
    ...StyleSheet.absoluteFill,
    top: 18,
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingBottom: 6,
  },
  sideTab: {
    marginTop: 24,
    paddingTop: 6,
    paddingHorizontal: 4,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  startButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    boxShadow: `0 5px 16px ${colors.accentBorder}`,
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.95 }] },
  selectedTab: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  accentLabel: { color: colors.accent, fontWeight: '800' },
  resume: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing(4),
    paddingVertical: spacing(3),
    backgroundColor: colors.accentSoft,
    minHeight: 48,
  },
  resumeTitle: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  resumeName: { flex: 1, color: colors.text, textAlign: 'right' },
});

export default App;
