import React, { useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { Text } from '../components/Text';
import { Button, Card, Header } from '../components/ui';
import { LANGUAGES, LANGUAGE_NAMES, useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { workoutTimer } from '../useWorkoutTimer';
import { RestSetting } from './WorkoutScreen';
import { ExportData } from '../components/ExportData';

export function SettingsScreen() {
  const { state, dispatch } = useStore();
  const { t, lang, setLanguage } = useI18n();
  return (
    <ScrollView>
      <Header title={t('settings.title')} />
      <View style={styles.body}>
        <Card>
          <Text style={type.section}>{t('settings.language')}</Text>
          <View style={styles.row}>
            {LANGUAGES.map(code => (
              <Button
                key={code}
                title={LANGUAGE_NAMES[code]}
                selected={lang === code}
                style={styles.option}
                variant={lang === code ? 'primary' : 'secondary'}
                onPress={() => setLanguage(code)}
              />
            ))}
          </View>
        </Card>
        <Card>
          <Text style={type.section}>{t('settings.units')}</Text>
          <View style={styles.row}>
            {(['kg', 'lb'] as const).map(unit => (
              <Button
                key={unit}
                title={t(`unit.${unit}`)}
                selected={state.unit === unit}
                style={styles.option}
                variant={state.unit === unit ? 'primary' : 'secondary'}
                onPress={() => dispatch({ type: 'setUnit', unit })}
              />
            ))}
          </View>
        </Card>
        <Card>
          <RestSetting />
        </Card>
        <Card>
          <Text style={type.section}>{t('timer.alerts')}</Text>
          {workoutTimer?.supportsPictureInPicture ||
          (Platform.OS === 'android' &&
            Platform.Version >= 26 &&
            workoutTimer?.canDrawOverlays) ? (
            <FloatingTimerSettings />
          ) : null}
          <TimerSwitch
            label={t('timer.vibration')}
            hint={t('timer.vibrationHint')}
            value={state.vibration}
            onChange={enabled => dispatch({ type: 'setVibration', enabled })}
          />
          <Text style={styles.hint}>{t('timer.hint')}</Text>
          <Button
            title={t('timer.settings')}
            variant="secondary"
            onPress={() => Linking.openSettings()}
          />
          {Platform.OS === 'android' &&
          Platform.Version >= 31 &&
          workoutTimer ? (
            <>
              <Text style={styles.hint}>{t('timer.precise')}</Text>
              <Button
                title={t('timer.alarms')}
                variant="secondary"
                onPress={() => workoutTimer?.openAlarmSettings()}
              />
            </>
          ) : null}
        </Card>
        <ExportData />
      </View>
    </ScrollView>
  );
}

function FloatingTimerSettings() {
  const { state, dispatch } = useStore();
  const { t } = useI18n();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      workoutTimer
        ?.canDrawOverlays?.()
        .then(granted => {
          if (mounted) setAllowed(granted);
        })
        .catch(() => {
          if (mounted) setAllowed(false);
        });
    };
    refresh();
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') refresh();
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return (
    <>
      <TimerSwitch
        label={t('timer.floating')}
        hint={t(allowed ? 'timer.miniHint' : 'timer.floatingHint')}
        value={state.floatingTimer}
        onChange={enabled => dispatch({ type: 'setFloatingTimer', enabled })}
      />
      {state.floatingTimer && !allowed && workoutTimer?.openOverlaySettings ? (
        <View style={styles.access}>
          <Text style={styles.detail}>{t('timer.miniPermission')}</Text>
          <Button
            title={t('timer.miniEnable')}
            variant="secondary"
            onPress={() => workoutTimer?.openOverlaySettings?.()}
          />
        </View>
      ) : null}
    </>
  );
}

function TimerSwitch({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <View style={styles.optionRow}>
      <View style={styles.description}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.detail}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        thumbColor={value ? colors.text : colors.muted}
        trackColor={{ false: colors.border, true: colors.accent }}
        onValueChange={onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing(4) },
  access: { gap: 10, paddingVertical: 12 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  description: { flex: 1, gap: 3 },
  label: { color: colors.text, fontSize: 16, fontWeight: '700' },
  detail: { color: colors.muted, fontSize: 13 },
  hint: { marginVertical: spacing(3), color: colors.muted },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  option: { flex: 1 },
});
