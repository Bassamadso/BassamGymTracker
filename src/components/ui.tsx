import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors, spacing, type } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
  disabled,
  selected,
  accessibilityLabel,
  big,
  icon,
}: {
  title: string;
  onPress: () => void;
  variant?: Variant;
  style?: ViewStyle;
  disabled?: boolean;
  selected?: boolean;
  accessibilityLabel?: string;
  big?: boolean;
  icon?: IconName;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled, selected }}
      style={({ pressed }) => [
        styles.btn,
        big && styles.big,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? (
        <Icon
          name={icon}
          color={
            variant === 'primary'
              ? colors.onAccent
              : variant === 'ghost'
              ? colors.accent
              : colors.text
          }
          size={big ? 20 : 18}
        />
      ) : null}
      <Text
        style={[
          styles.btnText,
          big && styles.bigText,
          variant === 'primary' && styles.primaryText,
          variant === 'ghost' && styles.ghostText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Header({
  kicker,
  title,
  right,
}: {
  kicker?: string;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.flex}>
        {kicker ? <Text style={type.kicker}>{kicker}</Text> : null}
        <Text
          style={type.display}
          accessibilityRole="header"
          numberOfLines={2}
          adjustsFontSizeToFit
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function StatTile({
  label,
  value,
  unit,
  style,
}: {
  label: string;
  value: string;
  unit?: string;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.tile, style]}>
      <Text style={type.kicker}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={styles.tileUnit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

export function Pill({
  text,
  icon,
  tone = 'accent',
}: {
  text: string;
  icon?: IconName;
  tone?: 'accent' | 'gold';
}) {
  return (
    <View
      style={[
        styles.pill,
        tone === 'gold' ? styles.pillGold : styles.pillAccent,
      ]}
    >
      {icon ? (
        <Icon
          name={icon}
          size={14}
          color={tone === 'gold' ? colors.gold : colors.accent}
        />
      ) : null}
      <Text
        style={[
          styles.pillText,
          { color: tone === 'gold' ? colors.gold : colors.accent },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

export function Empty({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  btn: {
    flexDirection: 'row',
    gap: spacing(2),
    minHeight: 44,
    paddingVertical: spacing(3),
    paddingHorizontal: spacing(4),
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  big: { paddingVertical: spacing(4), borderRadius: 15 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.cardAlt },
  danger: { backgroundColor: colors.danger },
  ghost: { backgroundColor: 'transparent' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  btnText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 15,
    textAlign: 'center',
    flexShrink: 1,
  },
  bigText: { fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },
  primaryText: { color: colors.onAccent },
  ghostText: { color: colors.accent },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: spacing(4),
    marginBottom: spacing(3),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing(4),
    paddingTop: spacing(4),
    paddingBottom: spacing(3),
    gap: spacing(3),
  },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing(3),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tileValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    marginTop: spacing(1),
    fontVariant: ['tabular-nums'],
  },
  tileUnit: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing(2),
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  pillAccent: { backgroundColor: colors.accentSoft },
  pillGold: { backgroundColor: colors.goldSoft },
  pillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  empty: { alignItems: 'center', paddingVertical: spacing(14) },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  emptySub: {
    color: colors.muted,
    marginTop: spacing(2),
    textAlign: 'center',
    paddingHorizontal: spacing(8),
    lineHeight: 20,
  },
});
