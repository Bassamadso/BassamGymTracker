import type { Muscle } from '../exerciseCatalog';
import { exerciseTargets } from '../exerciseData';
import type { Exercise, MuscleGroup } from '../types';
import { ar } from './ar';
import { CALENDAR } from './calendar';
import { en, MessageKey } from './en';
import { EXERCISE_NAMES_AR } from './exerciseNames.ar';
import type { Lang, Message, Params, PluralCategory } from './types';

export type Translate = (key: MessageKey, params?: Params) => string;

const DICTIONARIES: Record<Lang, Record<MessageKey, Message>> = { en, ar };

/**
 * Which plural form a count takes (CLDR rules). Hermes has no
 * `Intl.PluralRules`, and Arabic needs all six forms, so this is spelled out.
 */
export function pluralCategory(lang: Lang, n: number): PluralCategory {
  if (lang === 'ar') {
    if (!Number.isInteger(n)) return 'other';
    if (n === 0) return 'zero';
    if (n === 1) return 'one';
    if (n === 2) return 'two';
    const rest = n % 100;
    if (rest >= 3 && rest <= 10) return 'few';
    if (rest >= 11) return 'many';
    return 'other';
  }
  return n === 1 ? 'one' : 'other';
}

/** Looks up `key`, picks the plural form for `params.count`, fills `{placeholders}`. */
export function translate(lang: Lang, key: MessageKey, params?: Params) {
  const message = DICTIONARIES[lang][key] ?? en[key];
  const raw =
    typeof message === 'string'
      ? message
      : message[pluralCategory(lang, Number(params?.count))] ?? message.other;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

/** 1440 → "1,440". Always Western digits, in both languages. */
export const groupDigits = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// Bidi isolate marks: keep a sign or range in reading order inside RTL text.
const LRI = '\u2066';
const PDI = '\u2069';

/** Letters Arabic users type without: hamza forms, ta marbuta, diacritics. */
export function normalizeSearch(text: string) {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '') // diacritics, dagger alef, tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

interface Named {
  id: string;
  name: string;
}

/**
 * Everything the UI needs to speak one language. Pure, so it can be tested
 * without React; `useI18n` memoizes one per language.
 */
export function createI18n(
  lang: Lang,
  isRTL: boolean,
  unit: 'kg' | 'lb' = 'kg',
) {
  const unitLabel = translate(lang, `unit.${unit}`);
  const t: Translate = (key, params) =>
    translate(lang, key, { unit: unitLabel, ...params });
  // Keep stored sets and comparisons in kg, including when switching mid-workout.
  const weight = (kg: number) =>
    Number((unit === 'kg' ? kg : kg / 0.45359237).toFixed(3));
  const inputKg = (value: string) =>
    unit === 'kg' || !value || value === '.'
      ? value
      : String(Number(value) * 0.45359237);
  const calendar = CALENDAR[lang];

  /** Built-in exercises have a translation by id; custom ones show as typed. */
  const exerciseName = (exercise: Named) =>
    (lang === 'ar' ? EXERCISE_NAMES_AR[exercise.id] : undefined) ??
    exercise.name;

  const muscleName = (group: MuscleGroup) => t(`muscle.${group}`);
  const targetName = (muscle: Muscle) => t(`target.${muscle}`);
  const targetList = (muscles: Muscle[]) =>
    muscles.map(targetName).join(lang === 'ar' ? '، ' : ', ');

  // Reuse the collator and normalized labels as the user types. A new
  // language or exercise object gets its own search terms.
  const collator =
    typeof Intl !== 'undefined' && Intl.Collator
      ? new Intl.Collator(lang)
      : null;
  const searchTerms = new WeakMap<Exercise, string>();
  const searchableText = (exercise: Exercise) => {
    const cached = searchTerms.get(exercise);
    if (cached !== undefined) return cached;
    const labels = [
      exercise.name,
      exerciseName(exercise),
      exercise.muscle,
      muscleName(exercise.muscle),
    ];
    const targets = exerciseTargets(exercise);
    if (targets) {
      for (const m of [...targets.primary, ...targets.secondary]) {
        labels.push(targetName(m), en[`target.${m}`]);
      }
    }
    const text = normalizeSearch(labels.join('\n'));
    searchTerms.set(exercise, text);
    return text;
  };

  return {
    lang,
    isRTL,
    t,
    unitLabel,
    weight,
    inputKg,

    exerciseName,
    muscleName,
    targetName,
    targetList,
    primaryTarget: (exercise: Exercise) => {
      const targets = exerciseTargets(exercise);
      return targets
        ? targetList(targets.primary)
        : muscleName(exercise.muscle);
    },

    /** "Wed, Nov 12" / "الأربعاء، 12 نوفمبر" */
    formatDate: (ts: number) => {
      const d = new Date(ts);
      return t('date.long', {
        weekday: calendar.weekdays[d.getDay()],
        month: calendar.months[d.getMonth()],
        day: d.getDate(),
      });
    },
    /** "11/12" / "12/11" — compact label for chart axes. */
    formatDateShort: (ts: number) => {
      const d = new Date(ts);
      return t('date.short', { month: d.getMonth() + 1, day: d.getDate() });
    },
    monthShort: (ts: number) => calendar.months[new Date(ts).getMonth()],
    dayInitials: calendar.dayInitials,

    formatDuration: (ms: number) => {
      const totalMin = Math.max(0, Math.floor(ms / 60000));
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      return h > 0 ? t('duration.hm', { h, m }) : t('duration.m', { m });
    },
    /** "1,440 kg", or tonnes for big totals. */
    formatKg: (kg: number) =>
      unit === 'kg' && kg >= 10000
        ? `${(kg / 1000).toFixed(1)} ${t('unit.tonne')}`
        : `${groupDigits(Math.round(weight(kg)))} ${unitLabel}`,

    greeting: (hour = new Date().getHours()) =>
      t(
        hour < 12
          ? 'greeting.morning'
          : hour < 17
          ? 'greeting.afternoon'
          : 'greeting.evening',
      ),
    /** Default name for an ad-hoc workout, e.g. "Morning Workout". */
    workoutName: (hour = new Date().getHours()) =>
      t(
        hour < 12
          ? 'workout.nameMorning'
          : hour < 17
          ? 'workout.nameAfternoon'
          : 'workout.nameEvening',
      ),

    /** Alphabetical order for the language (falls back to code-unit order). */
    compare: (a: string, b: string) =>
      collator ? collator.compare(a, b) : a.localeCompare(b, lang),
    /** Match exercise names and both kinds of targets in English or the UI language. */
    matchesSearch: (exercise: Exercise, query: string) => {
      const q = normalizeSearch(query);
      return !q || searchableText(exercise).includes(q);
    },

    /** Keeps a sign/number token in reading order inside right-to-left text. */
    ltr: (text: string) => (isRTL ? `${LRI}${text}${PDI}` : text),
  };
}

export type I18n = ReturnType<typeof createI18n>;
