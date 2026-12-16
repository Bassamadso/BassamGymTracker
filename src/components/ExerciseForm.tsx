import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { Exercise, MUSCLE_GROUPS, MuscleGroup } from '../types';
import { uid } from '../utils';
import { Text } from './Text';
import { Button } from './ui';

/** Shared by Library and the exercise picker. */
export function ExerciseForm({
  onCreated,
  onCancel,
  initialMuscle = 'Chest',
}: {
  onCreated?: (e: Exercise) => void;
  onCancel: () => void;
  initialMuscle?: MuscleGroup;
}) {
  const { dispatch } = useStore();
  const { t, muscleName } = useI18n();
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup>(initialMuscle);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const exercise = { id: uid(), name: trimmed, muscle };
    dispatch({ type: 'addExercise', exercise });
    onCreated?.(exercise);
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.body}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <Text style={type.section} accessibilityRole="header">
        {t('picker.create')}
      </Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={t('form.namePlaceholder')}
        accessibilityLabel={t('form.namePlaceholder')}
        placeholderTextColor={colors.muted}
        style={styles.input}
        autoFocus
      />
      <Text style={type.kicker}>{t('targets.group')}</Text>
      <View style={styles.chips}>
        {MUSCLE_GROUPS.map(m => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected: muscle === m }}
            onPress={() => setMuscle(m)}
            style={[styles.chip, muscle === m && styles.chipActive]}
          >
            <Text style={[styles.chipText, muscle === m && styles.chipTextOn]}>
              {muscleName(m)}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <Button
          title={t('common.cancel')}
          variant="secondary"
          onPress={onCancel}
          style={styles.flex}
        />
        <Button
          title={t('common.save')}
          onPress={save}
          disabled={!name.trim()}
          style={styles.flex}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: spacing(4), gap: spacing(3) },
  input: {
    backgroundColor: colors.cardAlt,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(3),
    fontSize: 16,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing(2),
  },
  chip: {
    paddingHorizontal: spacing(3),
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: colors.cardAlt,
  },
  chipActive: { backgroundColor: colors.accent },
  chipTextOn: { color: colors.onAccent, fontWeight: '800' },
  chipText: { color: colors.text, fontSize: 13 },
  row: { flexDirection: 'row', gap: spacing(3) },
  flex: { flex: 1 },
});
