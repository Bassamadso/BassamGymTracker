import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { LANGUAGE_NAMES, useI18n } from '../i18n';
import { colors } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

/** Show the other language in its own script, even before a layout restart. */
export function LanguageSwitcher() {
  const { lang, setLanguage } = useI18n();
  const next = lang === 'ar' ? 'en' : 'ar';
  return (
    <Pressable
      onPress={() => setLanguage(next)}
      accessibilityRole="button"
      accessibilityLabel={`Language · اللغة · ${LANGUAGE_NAMES[next]}`}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
      hitSlop={5}
    >
      <Icon name="globe" size={17} color={colors.muted} />
      <Text style={styles.label}>{LANGUAGE_NAMES[next]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 22,
    minHeight: 36,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
