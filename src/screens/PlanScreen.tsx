import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { PlanSection } from '../components/PlanSection';
import { PlanSetup } from '../components/PlanSetup';
import { nextRoutine } from '../plans';
import { useStore } from '../store';
import { spacing } from '../theme';

export function PlanScreen({ onTrain }: { onTrain: () => void }) {
  const { state, dispatch } = useStore();
  if (!state.routines.length) return <PlanSetup onClose={onTrain} />;

  const next = nextRoutine(
    state.routines.filter(day => day.exercises.length > 0),
    state.history,
  );
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <PlanSection
        nextId={next?.id}
        onStart={id => {
          if (state.active) return;
          dispatch({ type: 'startRoutine', id });
          onTrain();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing(6) },
});
