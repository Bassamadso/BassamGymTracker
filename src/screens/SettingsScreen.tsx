import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Button, Card, Header } from '../components/ui';
import { LANGUAGES, LANGUAGE_NAMES, useI18n } from '../i18n';
import { useStore } from '../store';
import { spacing, type } from '../theme';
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
        <ExportData />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing(4) },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  option: { flex: 1 },
});
