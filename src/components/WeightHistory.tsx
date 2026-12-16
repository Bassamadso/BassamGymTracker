import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { initialState, useStore } from '../store';
import { colors, type } from '../theme';
import { startOfWeek, toAsciiDigits } from '../utils';
import { TrendChart } from './TrendChart';
import { dateKey, HistoryCalendar } from './HistoryCalendar';
import { Icon } from './Icon';
import { Text } from './Text';
import { Button, Card } from './ui';

function weightHistory(weighIns: Record<string, number>) {
  const entries = Object.keys(weighIns)
    .sort()
    .reverse()
    .map(key => ({
      key,
      date: new Date(`${key}T12:00:00`).getTime(),
      kg: weighIns[key],
    }));
  const weeks = new Map<number, typeof entries>();
  for (const entry of entries) {
    const start = startOfWeek(entry.date);
    const week = weeks.get(start);
    if (week) week.push(entry);
    else weeks.set(start, [entry]);
  }
  const sections = Array.from(weeks, ([start, data]) => ({
    start,
    data,
    key: String(start),
    average: data.reduce((sum, e) => sum + e.kg, 0) / data.length,
  }));
  return { entries, sections };
}

export function WeightHistory() {
  const {
    state: { weighIns = initialState.weighIns },
  } = useStore();
  const { t, formatDate, weight, unitLabel, ltr } = useI18n();
  const [editing, setEditing] = useState<number | null>(null);
  const [weekly, setWeekly] = useState(false);
  const { entries, sections } = useMemo(
    () => weightHistory(weighIns),
    [weighIns],
  );
  const latest = entries[0];
  const change = latest
    ? weight(latest.kg - entries[entries.length - 1].kg)
    : 0;
  const points = weekly
    ? sections
        .slice(0, 7)
        .reverse()
        .map(s => ({ date: s.start, kg: s.average }))
    : entries.slice(0, 7).reverse();
  const display = (kg: number) =>
    `${Number(weight(kg).toFixed(2))} ${unitLabel}`;
  return (
    <>
      <SectionList
        sections={sections}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.stack}>
            {latest ? (
              <Card style={styles.stack}>
                <View style={styles.row}>
                  {[false, true].map(avg => (
                    <Pressable
                      key={String(avg)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: weekly === avg }}
                      style={[styles.tab, weekly === avg && styles.active]}
                      onPress={() => setWeekly(avg)}
                    >
                      <Text
                        style={weekly === avg ? styles.accent : styles.muted}
                      >
                        {t(avg ? 'history.average' : 'history.entries')}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <TrendChart
                  key={`${weekly}-${latest.key}-${entries.length}`}
                  metric={t(weekly ? 'history.average' : 'history.body')}
                  readings={points.map(p => ({
                    date: p.date,
                    value: p.kg,
                    display: display(p.kg),
                    caption: weekly
                      ? t('history.weekOf', { date: formatDate(p.date) })
                      : undefined,
                  }))}
                />
                {entries.length > 1 && (
                  <Text style={styles.muted}>
                    {t('history.change')}:{' '}
                    {ltr(
                      `${change > 0 ? '+' : ''}${Number(change.toFixed(2))}`,
                    )}{' '}
                    {unitLabel}
                  </Text>
                )}
              </Card>
            ) : (
              <Text style={styles.muted}>{t('history.noWeight')}</Text>
            )}
            <Button
              title={t('history.log')}
              icon="plus"
              onPress={() => setEditing(Date.now())}
            />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.week}>
            <Text style={type.kicker}>
              {t('history.weekOf', { date: formatDate(section.start) })}{' '}
              {new Date(section.start).getFullYear()}
            </Text>
            <Text style={styles.accent}>
              {t('history.average')}: {display(section.average)}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            style={styles.entry}
            onPress={() => setEditing(item.date)}
          >
            <Text style={styles.muted}>{formatDate(item.date)}</Text>
            <Text style={styles.value}>{display(item.kg)}</Text>
            <Icon name="edit" size={16} color={colors.muted} />
          </Pressable>
        )}
      />
      {editing !== null && (
        <WeightEditor initial={editing} close={() => setEditing(null)} />
      )}
    </>
  );
}

function WeightEditor({
  initial,
  close,
}: {
  initial: number;
  close: () => void;
}) {
  const {
    state: { weighIns = initialState.weighIns },
    dispatch,
  } = useStore();
  const { t, weight, inputKg, formatDate } = useI18n();
  const [selected, setSelected] = useState(initial);
  const date = dateKey(selected);
  const existing = weighIns[date];
  const valueFor = (ts: number) => {
    const kg = weighIns[dateKey(ts)];
    return kg ? String(weight(kg)) : '';
  };
  const [value, setValue] = useState(() => valueFor(initial));
  const save = (kg: number | null) => {
    dispatch({ type: 'weighIn', date, kg });
    close();
  };
  const submit = () => {
    const normalized = toAsciiDigits(value.trim()).replace(',', '.');
    const kg = Number(inputKg(normalized));
    if (
      !/^\d*\.?\d{0,3}$/.test(normalized) ||
      !Number.isFinite(kg) ||
      !(kg > 0)
    ) {
      Alert.alert(t('set.weightError'));
      return;
    }
    save(existing && value === valueFor(selected) ? existing : kg);
  };
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.root}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.list, styles.stack]}
        >
          <View style={styles.row}>
            <Text style={type.section}>
              {t(existing ? 'history.edit' : 'history.log')}
            </Text>
            <Button
              variant="ghost"
              title={t('common.cancel')}
              onPress={close}
            />
          </View>
          <HistoryCalendar
            selected={selected}
            marked={new Set(Object.keys(weighIns))}
            onSelect={ts => {
              setSelected(ts);
              setValue(valueFor(ts));
            }}
          />
          <Text style={styles.muted}>
            {formatDate(selected)} · {t('set.weight')}
          </Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            accessibilityLabel={t('set.weight')}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={submit}
          />
          <Button title={t('common.save')} onPress={submit} />
          {existing ? (
            <Button
              variant="danger"
              title={t('common.delete')}
              onPress={() =>
                Alert.alert(t('history.remove'), t('history.deleteBody'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  {
                    text: t('common.delete'),
                    style: 'destructive',
                    onPress: () => save(null),
                  },
                ])
              }
            />
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  stack: { gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12 },
  active: { backgroundColor: colors.accentSoft },
  week: { marginTop: 24, gap: 5, marginBottom: 10 },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 6,
  },
  value: { flex: 1, textAlign: 'right', color: colors.text, fontWeight: '700' },
  muted: { color: colors.muted },
  accent: { color: colors.accent, fontWeight: '700' },
  input: {
    ...type.number,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.cardAlt,
  },
});
