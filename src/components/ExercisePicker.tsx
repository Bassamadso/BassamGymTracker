import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { equipmentFor, isAlternative } from '../exerciseData';
import { colors, spacing } from '../theme';
import { Exercise, MUSCLE_GROUPS, MuscleGroup } from '../types';
import { useExerciseFilters } from './ExerciseFilters';
import { ExerciseDetail } from './ExerciseDetail';
import { ExerciseForm } from './ExerciseForm';
import { ExerciseIcon } from './ExerciseIcon';
import { ExerciseSearch } from './ExerciseSearch';
import { Icon } from './Icon';
import { Text } from './Text';
import { Button } from './ui';

/** Full-screen modal to pick one or more exercises to add to a workout. */
export function ExercisePicker({
  visible,
  onClose,
  onPick,
  existingIds = [],
  replacing,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (ids: string[]) => void;
  /** Exercises already in the workout/day; shown as added and not selectable. */
  existingIds?: string[];
  replacing?: Exercise;
}) {
  const { t, exerciseName, muscleName, primaryTarget } = useI18n();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Exercise | null>(null);
  const [creating, setCreating] = useState(false);
  const { controls, matches, reset } = useExerciseFilters(query);

  const list = useMemo(
    () =>
      matches.filter(e =>
        replacing
          ? isAlternative(replacing, e)
          : !muscle || e.muscle === muscle,
      ),
    [matches, muscle, replacing],
  );

  const toggle = (id: string) =>
    setSelected(s =>
      s.includes(id) ? s.filter(x => x !== id) : replacing ? [id] : [...s, id],
    );

  const close = () => {
    setSelected([]);
    setQuery('');
    setMuscle(null);
    setCreating(false);
    reset();
    onClose();
  };

  const confirm = () => {
    onPick(selected);
    close();
  };

  if (creating) {
    const cancel = () => setCreating(false);
    return (
      <Modal visible={visible} animationType="slide" onRequestClose={cancel}>
        <SafeAreaView style={styles.root}>
          <ExerciseForm
            initialMuscle={muscle ?? undefined}
            onCancel={cancel}
            onCreated={e => {
              setCreating(false);
              setSelected(s => [...s, e.id]);
              setMuscle(null);
              reset();
              setQuery(e.name);
            }}
          />
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.root}>
        <View style={styles.top}>
          <Button title={t('common.cancel')} variant="ghost" onPress={close} />
          <Text style={styles.title}>
            {replacing ? primaryTarget(replacing) : t('picker.title')}
          </Text>
          <Button
            title={
              replacing
                ? t('common.done')
                : selected.length
                ? t('picker.addCount', { count: selected.length })
                : t('common.add')
            }
            variant="ghost"
            onPress={confirm}
            disabled={!selected.length}
          />
        </View>

        <View style={styles.pad}>
          <ExerciseSearch query={query} onChange={setQuery} />
          {controls}
          {!replacing ? (
            <FlatList
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              data={[null, ...MUSCLE_GROUPS]}
              keyExtractor={m => m ?? 'all'}
              contentContainerStyle={styles.chips}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: muscle === item }}
                  onPress={() => setMuscle(item)}
                  style={[styles.chip, muscle === item && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      muscle === item && styles.chipTextOn,
                    ]}
                  >
                    {item ? muscleName(item) : t('picker.all')}
                  </Text>
                </Pressable>
              )}
            />
          ) : null}
        </View>

        <FlatList
          data={list}
          keyExtractor={e => e.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            !replacing ? (
              <Button
                title={t('picker.create')}
                icon="plus"
                variant="secondary"
                onPress={() => setCreating(true)}
                style={styles.create}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <Text style={styles.noMatches}>{t('library.noMatches')}</Text>
          }
          contentContainerStyle={styles.pad}
          renderItem={({ item }) => {
            const on = selected.includes(item.id);
            const added = existingIds.includes(item.id);
            const equipment = equipmentFor(item);
            return (
              <Pressable
                onPress={added ? undefined : () => toggle(item.id)}
                onLongPress={() => {
                  Keyboard.dismiss();
                  setPreview(item);
                }}
                accessibilityHint={t('picker.previewHint')}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on || added }}
                style={[styles.row, on && styles.rowOn, added && styles.added]}
              >
                <ExerciseIcon exercise={item} size={48} />
                <View style={styles.flex}>
                  <Text style={styles.name}>{exerciseName(item)}</Text>
                  <Text style={styles.muscle}>
                    {primaryTarget(item)}
                    {equipment ? ` · ${t(`equipment.${equipment}`)}` : ''}
                    {added ? ` · ${t('picker.alreadyAdded')}` : ''}
                  </Text>
                </View>
                <View style={[styles.check, (on || added) && styles.checkOn]}>
                  {on || added ? (
                    <Icon name="check" size={16} color={colors.onAccent} />
                  ) : null}
                </View>
              </Pressable>
            );
          }}
        />
        {preview ? (
          <ExerciseDetail exercise={preview} onClose={() => setPreview(null)} />
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing(1),
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  pad: { paddingHorizontal: spacing(4) },
  noMatches: { textAlign: 'center', color: colors.muted, marginTop: 16 },
  create: { marginBottom: spacing(3) },
  chips: { gap: spacing(2), paddingBottom: spacing(3) },
  chip: {
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(1.5),
    borderRadius: 20,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.accent },
  chipTextOn: { color: colors.onAccent, fontWeight: '800' },
  chipText: { color: colors.text, fontSize: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(3),
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing(3),
    marginBottom: spacing(2),
    borderWidth: 1,
    borderColor: 'transparent',
  },
  flex: { flex: 1 },
  rowOn: { borderColor: colors.accent },
  added: { opacity: 0.45 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  muscle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
});
