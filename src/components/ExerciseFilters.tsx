import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Equipment, EQUIPMENT } from '../exerciseCatalog';
import { equipmentFor } from '../exerciseData';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors } from '../theme';
import { Text } from './Text';

export function useExerciseFilters(query: string) {
  const { state } = useStore();
  const { t, matchesSearch, compare, exerciseName } = useI18n();
  const [scope, setScope] = useState<'recent' | 'favorites'>();
  const [equipment, setEquipment] = useState<Equipment>();
  const matches = useMemo(() => {
    const recent = new Map<string, number>();
    if (scope === 'recent') {
      for (const workout of state.history.slice(0, 10)) {
        for (const { exerciseId } of workout.exercises) {
          if (!recent.has(exerciseId)) recent.set(exerciseId, recent.size);
        }
      }
    }
    return state.exercises
      .filter(
        e =>
          !e.archived &&
          (!equipment || equipmentFor(e) === equipment) &&
          (scope !== 'favorites' || state.favorites.includes(e.id)) &&
          (scope !== 'recent' || recent.has(e.id)) &&
          matchesSearch(e, query),
      )
      .sort((a, b) =>
        scope === 'recent'
          ? recent.get(a.id)! - recent.get(b.id)!
          : compare(exerciseName(a), exerciseName(b)),
      );
  }, [
    scope,
    equipment,
    state.exercises,
    state.history,
    state.favorites,
    query,
    matchesSearch,
    compare,
    exerciseName,
  ]);

  const chip = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.on]}
      onPress={onPress}
    >
      <Text style={[styles.text, selected && styles.active]}>{label}</Text>
    </Pressable>
  );
  const controls = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
    >
      {(['recent', 'favorites'] as const).map(key =>
        chip(t(`discovery.${key}`), scope === key, () =>
          setScope(scope === key ? undefined : key),
        ),
      )}
      {EQUIPMENT.map(key =>
        chip(t(`equipment.${key}`), equipment === key, () =>
          setEquipment(equipment === key ? undefined : key),
        ),
      )}
    </ScrollView>
  );
  const reset = () => {
    setEquipment(undefined);
    setScope(undefined);
  };
  return { controls, matches, scope, reset };
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 8 },
  chip: {
    borderRadius: 18,
    backgroundColor: colors.cardAlt,
    paddingHorizontal: 12,
    minHeight: 38,
    justifyContent: 'center',
  },
  on: { backgroundColor: colors.accent },
  text: { color: colors.text, fontWeight: '600', fontSize: 13 },
  active: { color: colors.onAccent },
});
