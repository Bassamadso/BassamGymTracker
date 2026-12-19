import React from 'react';
import {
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
          <View style={styles.vibration}>
            <View style={styles.description}>
              <Text style={styles.label}>{t('timer.vibration')}</Text>
              <Text style={styles.detail}>{t('timer.vibrationHint')}</Text>
            </View>
            <Switch
              accessibilityLabel={t('timer.vibration')}
              value={state.vibration}
              thumbColor={state.vibration ? colors.text : colors.muted}
              trackColor={{ false: colors.border, true: colors.accent }}
              onValueChange={enabled =>
                dispatch({ type: 'setVibration', enabled })
              }
            />
          </View>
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

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing(4) },
  vibration: {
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
