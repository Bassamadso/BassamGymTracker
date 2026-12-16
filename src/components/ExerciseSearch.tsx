import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors } from '../theme';
import { Icon } from './Icon';

export function ExerciseSearch({
  query,
  onChange,
}: {
  query: string;
  onChange: (text: string) => void;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.box}>
      <Icon name="search" color={colors.muted} size={19} />
      <TextInput
        value={query}
        onChangeText={onChange}
        accessibilityLabel={t('library.search')}
        placeholder={t('library.search')}
        placeholderTextColor={colors.muted}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.search}
      />
      {query ? (
        <Pressable
          onPress={() => onChange('')}
          accessibilityRole="button"
          accessibilityLabel={t('library.clearSearch')}
          style={styles.clear}
        >
          <Icon name="close" color={colors.muted} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: 12,
    gap: 7,
    borderRadius: 14,
    minHeight: 48,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  search: {
    flex: 1,
    color: colors.text,
    padding: 0,
    minHeight: 46,
    fontSize: 15,
  },
  clear: {
    minWidth: 42,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
