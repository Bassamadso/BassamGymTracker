import React, { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { Icon } from '../components/Icon';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { RoutineEditor } from '../components/RoutineEditor';
import { Text } from '../components/Text';
import { Button, Card } from '../components/ui';
import { WeeklyProgress } from '../components/WeeklyProgress';
import { useI18n } from '../i18n';
import { estimatedMinutes, nextRoutine } from '../plans';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import type { Routine } from '../types';
import { completedSets } from '../utils';

type Props = {
  onOpenLibrary: () => void;
  onOpenPlan: () => void;
};

export function HomeScreen({ onOpenLibrary, onOpenPlan }: Props) {
  const { state, dispatch, exerciseById } = useStore();
  const { t, lang, isRTL, greeting, workoutName, exerciseName, formatDate } =
    useI18n();
  const { history, routines } = state;
  const [selectedId, setSelectedId] = useState<string>();
  const [editing, setEditing] = useState(false);
  const next = nextRoutine(
    routines.filter(r => r.exercises.length > 0),
    history,
  );
  const day = routines.find(r => r.id === selectedId) ?? next ?? routines[0];
  const repeat = !day ? history[0] : undefined;
  const featured = day ?? repeat;
  const items = featured?.exercises ?? [];
  const exercises = items.map(e => exerciseById(e.exerciseId));
  const sets = day
    ? day.exercises.reduce((n, e) => n + e.sets, 0)
    : repeat
    ? completedSets(repeat)
    : 0;
  const startEmpty = () =>
    dispatch({ type: 'startWorkout', name: workoutName() });
  const start = () => {
    if (day) {
      if (!day.exercises.length) setEditing(true);
      else dispatch({ type: 'startRoutine', id: day.id });
    } else if (repeat) {
      dispatch({ type: 'startWorkout', name: repeat.name });
      dispatch({
        type: 'addToWorkout',
        exerciseIds: repeat.exercises.map(e => e.exerciseId),
      });
    } else startEmpty();
  };

  const label = day
    ? [
        day === next ? t('plan.nextUp') : '',
        t('plan.dayNum', { n: routines.indexOf(day) + 1 }),
      ]
        .filter(Boolean)
        .join(' · ')
    : repeat
    ? t('home.lastSession', { date: formatDate(repeat.startedAt) })
    : t('home.quick');
  const action = day
    ? items.length
      ? t('home.startDay', {
          name: lang === 'en' ? day.name.toUpperCase() : day.name,
        })
      : t('editor.editDay')
    : repeat
    ? t('home.repeat')
    : t('home.startWorkout');

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Image
          source={require('../../assets/brand/logo-mark.png')}
          style={styles.mark}
          accessible={false}
        />
        <View style={styles.flex}>
          <Text style={styles.greeting}>{greeting()}</Text>
          <Text style={styles.date}>{formatDate(Date.now())}</Text>
        </View>
        <LanguageSwitcher />
      </View>
      {routines.length > 1 ? (
        <RoutineTabs
          routines={routines}
          activeId={day.id}
          onSelect={setSelectedId}
        />
      ) : null}
      <View style={styles.hero}>
        <View style={[styles.art, isRTL && styles.mirror]} pointerEvents="none">
          <Image
            source={require('../../assets/brand/dumbbell.jpg')}
            style={styles.photo}
            accessible={false}
          />
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="shade" x2="100%" y2="0%">
                <Stop offset="0" stopColor={heroColor} stopOpacity={0.45} />
                <Stop offset="0.5" stopColor={heroColor} stopOpacity={0.5} />
                <Stop offset="0.75" stopColor={heroColor} stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id="fade" x2="0%" y2="100%">
                <Stop offset="0.64" stopColor={heroColor} stopOpacity={0} />
                <Stop offset="1" stopColor={heroColor} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#shade)" />
            <Rect width="100%" height="100%" fill="url(#fade)" />
          </Svg>
        </View>
        <View style={styles.copy}>
          <View style={styles.eyebrow}>
            <Icon name="bolt" color={colors.accent} size={15} />
            <Text style={styles.label}>{label}</Text>
          </View>
          <Text
            style={styles.name}
            accessibilityRole="header"
            numberOfLines={3}
            adjustsFontSizeToFit
            minimumFontScale={0.65}
          >
            {featured ? featured.name || t('summary.unnamed') : t('home.title')}
          </Text>
          {items.length ? (
            <>
              <Text style={styles.meta}>
                {t('count.exercise', { count: items.length })} ·{' '}
                {t('count.set', { count: sets })}
              </Text>
              {featured ? (
                <View style={styles.time}>
                  <Icon name="time" size={15} color={colors.muted} />
                  <Text style={styles.duration}>
                    {t('home.estimate', {
                      minutes: estimatedMinutes(featured, state.restSeconds),
                    })}
                  </Text>
                </View>
              ) : null}
            </>
          ) : day ? (
            <Text style={styles.meta}>{t('home.editDay')}</Text>
          ) : null}
        </View>
        <Button
          big
          style={styles.start}
          icon={day && !items.length ? 'edit' : 'play'}
          title={action}
          onPress={start}
        />
      </View>
      {featured ? (
        <Button
          title={t('home.startEmpty')}
          icon="plus"
          variant="ghost"
          onPress={startEmpty}
          style={styles.empty}
        />
      ) : null}
      {items.length ? (
        <Card>
          <View style={styles.sectionHead}>
            <Text style={type.section}>{t('workout.exercises')}</Text>
            {day ? (
              <Button
                icon="edit"
                title={t('common.edit')}
                variant="ghost"
                style={styles.edit}
                onPress={() => setEditing(true)}
              />
            ) : null}
          </View>
          <View style={styles.preview}>
            {exercises.slice(0, 5).map((e, i) => (
              <ExerciseIcon key={items[i].id} exercise={e} size={44} />
            ))}
          </View>
          <Text style={styles.names}>
            {exercises
              .map(e => (e ? exerciseName(e) : t('workout.deleted')))
              .join(' · ')}
          </Text>
        </Card>
      ) : null}
      {history.length ? (
        <WeeklyProgress history={history} goal={routines.length} />
      ) : null}
      {!day ? (
        <View style={styles.guide}>
          <Text style={type.section} accessibilityRole="header">
            {history.length ? t('plan.weekly') : t('home.prepare')}
          </Text>
          <Shortcut
            icon="plan"
            title={t('plan.setupTitle')}
            hint={t('home.planHint')}
            onPress={onOpenPlan}
          />
          {!history.length ? (
            <Shortcut
              icon="library"
              title={t('home.explore')}
              hint={t('home.exploreHint')}
              onPress={onOpenLibrary}
            />
          ) : null}
        </View>
      ) : null}
      {editing && day ? (
        <RoutineEditor routine={day} onClose={() => setEditing(false)} />
      ) : null}
    </ScrollView>
  );
}

function RoutineTabs({
  routines,
  activeId,
  onSelect,
}: {
  routines: Routine[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const viewport = useRef(0);
  const centers = useRef(new Map<string, number>()).current;

  // Use measured positions so custom names and RTL order both work.
  const reveal = (id: string, animated: boolean) => {
    const center = centers.get(id);
    if (center === undefined || !viewport.current) return;
    scroll.current?.scrollTo({
      x: Math.max(0, center - viewport.current / 2),
      animated,
    });
  };

  // Android sets the initial RTL offset as the content finishes laying out.
  const alignAfterLayout = () => {
    requestAnimationFrame(() => reveal(activeId, false));
  };

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.dayStrip}
      contentContainerStyle={styles.days}
      onLayout={({ nativeEvent }) => {
        viewport.current = nativeEvent.layout.width;
        alignAfterLayout();
      }}
    >
      {routines.map(r => {
        const selected = r.id === activeId;
        return (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.day, selected && styles.selected]}
            onLayout={({ nativeEvent }) => {
              const { x, width } = nativeEvent.layout;
              centers.set(r.id, x + width / 2);
              if (selected) alignAfterLayout();
            }}
            onPress={() => {
              onSelect(r.id);
              reveal(r.id, true);
            }}
          >
            <Text
              numberOfLines={1}
              style={[styles.dayName, selected && styles.active]}
            >
              {r.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Shortcut({
  icon,
  title,
  hint,
  onPress,
}: {
  icon: 'plan' | 'library';
  title: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Icon name={icon} color={colors.accent} size={23} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.shortcutTitle}>{title}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <Icon name="next" size={18} color={colors.muted} />
    </Pressable>
  );
}

const heroColor = '#101113';
const styles = StyleSheet.create({
  scroll: { paddingHorizontal: spacing(4), paddingBottom: spacing(7) },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },
  mark: { width: 40, height: 40, tintColor: colors.accent },
  greeting: { ...type.section, fontSize: 21 },
  date: { color: colors.muted, fontSize: 13, marginTop: 1, fontWeight: '500' },
  dayStrip: { marginHorizontal: -spacing(4), marginBottom: 14 },
  days: { flexGrow: 1, gap: 8, paddingHorizontal: spacing(4) },
  day: {
    minWidth: 96,
    flexGrow: 1,
    paddingHorizontal: spacing(4),
    paddingVertical: 5,
    minHeight: 44,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayName: {
    maxWidth: 220,
    color: colors.muted,
    fontWeight: '700',
    fontSize: 14,
    textAlign: 'center',
  },
  selected: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  active: { color: colors.accent },
  hero: {
    backgroundColor: heroColor,
    borderRadius: 24,
    overflow: 'hidden',
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  art: {
    position: 'absolute',
    top: 0,
    end: 0,
    width: '100%',
    maxWidth: 480,
    aspectRatio: 2,
  },
  photo: { position: 'absolute', width: '100%', height: '100%' },
  start: { marginHorizontal: 16, marginBottom: 16 },
  mirror: { transform: [{ scaleX: -1 }] },
  copy: {
    minHeight: 128,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 10,
    marginTop: 16,
    marginStart: 18,
    width: '54%',
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  label: { ...type.kicker, color: colors.accent, flexShrink: 1 },
  name: { ...type.display, fontSize: 36, letterSpacing: -1.2, lineHeight: 40 },
  meta: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 5,
    textShadowColor: '#000',
    textShadowRadius: 5,
  },
  time: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  duration: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.muted,
    flexShrink: 1,
  },
  empty: { marginVertical: 5 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  edit: { paddingHorizontal: 2, marginVertical: -8 },
  preview: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  names: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  guide: { marginTop: 16, gap: 10 },
  shortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  icon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: 13,
  },
  shortcutTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  hint: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 4 },
});
