import { useEffect, useRef } from 'react';
import {
  AppState,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { useI18n } from './i18n';
import { useStore } from './store';
import { completedSets, totalSets } from './utils';

interface WorkoutTimer {
  sync(
    start: number,
    end: number,
    workout: string,
    rest: string,
    done: string,
    progress: {
      logged: number;
      total: number;
      setsLabel: string;
      workoutLabel: string;
      restLabel: string;
      floating: boolean;
    },
  ): void;
  supportsPictureInPicture?: boolean;
  canDrawOverlays?(): Promise<boolean>;
  openOverlaySettings?(): void;
  setVibration?(enabled: boolean): void;
  openAlarmSettings(): void;
}

export const workoutTimer: WorkoutTimer | undefined =
  NativeModules.WorkoutTimer;

// Send absolute dates only when the session changes. The system clocks keep
// running even when React Native is suspended behind the lock screen.
export function useWorkoutTimer() {
  const {
    state: { active, rest, vibration, floatingTimer },
  } = useStore();
  const { t } = useI18n();
  const start = active?.startedAt ?? 0;
  const end = rest?.endsAt ?? 0;
  const logged = active ? completedSets(active) : 0;
  const total = active ? totalSets(active) : 0;
  const left = total - logged;
  const finished = logged > 0 && left === 0;
  const lastSet = logged > 0 && left === 1;
  const workout = !logged
    ? t('timer.start')
    : finished
    ? t('timer.complete')
    : lastSet
    ? t('timer.lastSet')
    : t('timer.workout');
  const resting = t(finished ? 'timer.finalRest' : 'timer.rest');
  const alert = finished
    ? t('timer.finalDone')
    : lastSet
    ? t('timer.lastReady')
    : t('timer.done');
  const asked = useRef(false);
  const previous = useRef(0);

  useEffect(() => {
    workoutTimer?.setVibration?.(vibration);
  }, [vibration]);

  useEffect(() => {
    if (!workoutTimer) return;
    const timer = workoutTimer;
    const sync = () => {
      // A shortened timer can finish immediately. Ignore old saved deadlines.
      const now = Date.now();
      const deadline =
        end > now ? end : end && previous.current > now ? now : 0;
      previous.current = deadline;
      timer.sync(start, deadline, workout, resting, alert, {
        logged,
        total,
        setsLabel: t('home.sets'),
        workoutLabel: t('summary.unnamed'),
        restLabel: t('rest.label'),
        floating: floatingTimer && !!start,
      });
    };
    sync();
    if (!start && !end) return;

    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') sync();
    });
    let current = true;
    if (Platform.OS === 'android' && Platform.Version >= 33 && !asked.current) {
      asked.current = true;
      PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      )
        .then(result => {
          if (current && result === PermissionsAndroid.RESULTS.GRANTED) sync();
        })
        .catch(() => {
          // A permission dialog needs a foreground activity.
          asked.current = false;
        });
    }
    return () => {
      current = false;
      subscription.remove();
    };
  }, [start, end, workout, resting, alert, logged, total, floatingTimer, t]);

  return { logged, finished, lastSet, alert };
}
