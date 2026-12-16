import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { exerciseDemo } from '../exerciseDemos';
import { exerciseImageUrl } from '../exerciseImages';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';
import type { Exercise } from '../types';
import { ExerciseIcon } from './ExerciseIcon';
import { Text } from './Text';
import { Button } from './ui';

function PlaybackIcon({ playing = false }: { playing?: boolean }) {
  return (
    <View style={styles.badge}>
      <Svg width={14} height={14} viewBox="0 0 16 16">
        <Path
          fill={colors.accent}
          d={playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 1l11 7-11 7z'}
        />
      </Svg>
    </View>
  );
}

type LoadState = 'loading' | 'ready' | 'error';

function DemoPlayer({
  exercise,
  onEnlarge,
  hidden = false,
}: {
  exercise: Exercise;
  onEnlarge?: () => void;
  hidden?: boolean;
}) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [playing, setPlaying] = useState<boolean>();
  const [gifFailed, setGifFailed] = useState(false);
  const [first, setFirst] = useState<LoadState>('loading');
  const [second, setSecond] = useState<LoadState>('loading');
  const [showSecond, setShowSecond] = useState(false);
  const demo = !gifFailed && exerciseDemo(exercise);
  const asset = demo ? Image.resolveAssetSource(demo.gif) : undefined;
  const aspectRatio =
    asset?.width && asset.height ? asset.width / asset.height : 1.32;
  const ready = !!demo || (first === 'ready' && second === 'ready');
  const running = playing && ready && active && !hidden;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (mounted) setPlaying(value => value ?? !reduce);
    });
    const motion = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      reduce => {
        if (reduce) setPlaying(false);
      },
    );
    const app = AppState.addEventListener('change', state =>
      setActive(state === 'active'),
    );
    return () => {
      mounted = false;
      app.remove();
      motion.remove();
    };
  }, []);

  // Keep both catalog photos mounted so swapping poses never refetches or flashes.
  useEffect(() => {
    if (demo || !running) return;
    const timer = setInterval(() => setShowSecond(value => !value), 1000);
    return () => clearInterval(timer);
  }, [demo, running]);

  const failed = first === 'error' && second === 'error';
  const loaded = first === 'ready' || second === 'ready';
  const showEnd = second === 'ready' && (showSecond || first !== 'ready');
  return (
    <View
      style={[
        styles.player,
        onEnlarge
          ? {
              width: Math.min(width * 0.39, 170),
              aspectRatio: Math.max(1.2, aspectRatio),
            }
          : [styles.wide, { aspectRatio, maxHeight: height * 0.62 }],
      ]}
    >
      {demo ? (
        <Image
          key={running ? 'animation' : 'poster'}
          source={running ? demo.gif : demo.poster}
          style={styles.frame}
          resizeMode="contain"
          fadeDuration={0}
          onError={() => setGifFailed(true)}
        />
      ) : (
        <>
          {failed ? (
            <Text style={styles.caption}>{t('demo.unavailable')}</Text>
          ) : !loaded ? (
            <ActivityIndicator color={colors.accent} />
          ) : null}
          {([0, 1] as const).map(frame => {
            const setLoad = frame ? setSecond : setFirst;
            return (
              <Image
                key={frame}
                source={{ uri: exerciseImageUrl(exercise, frame)! }}
                style={[
                  styles.frame,
                  showEnd !== Boolean(frame) && styles.hidden,
                ]}
                resizeMode="contain"
                fadeDuration={0}
                onLoad={() => setLoad('ready')}
                onError={() => setLoad('error')}
              />
            );
          })}
        </>
      )}
      {ready && (
        <Pressable
          style={[StyleSheet.absoluteFill, styles.play]}
          onPress={() => setPlaying(value => !value)}
          accessibilityRole="button"
          accessibilityLabel={t(playing ? 'demo.pause' : 'demo.play')}
        >
          <PlaybackIcon playing={playing} />
        </Pressable>
      )}
      {onEnlarge && (ready || loaded) && (
        <Pressable
          style={styles.enlarge}
          accessibilityRole="button"
          accessibilityLabel={t('demo.enlarge')}
          onPress={onEnlarge}
        >
          <View style={styles.badge}>
            <Svg width={14} height={14} viewBox="0 0 16 16">
              <Path
                stroke={colors.text}
                strokeWidth={2}
                fill="none"
                d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"
              />
            </Svg>
          </View>
        </Pressable>
      )}
    </View>
  );
}

/** Only an open detail or demo mounts a player. Workout cards stay still. */
export function ExerciseDemo({
  exercise,
  thumbnail = false,
}: {
  exercise: Exercise;
  thumbnail?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const { t, exerciseName } = useI18n();
  const demo = exerciseDemo(exercise);
  const name = exerciseName(exercise);
  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert(t('demo.linkError'), url));
  };
  if (!demo && !exerciseImageUrl(exercise)) {
    return <ExerciseIcon exercise={exercise} size={thumbnail ? 48 : 84} />;
  }

  return (
    <>
      {thumbnail ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('demo.open', { name })}
          onPress={() => setExpanded(true)}
        >
          <ExerciseIcon exercise={exercise} size={48} />
          <View style={styles.corner}>
            <PlaybackIcon />
          </View>
        </Pressable>
      ) : (
        <DemoPlayer
          key={exercise.id}
          exercise={exercise}
          hidden={expanded}
          onEnlarge={() => setExpanded(true)}
        />
      )}
      {expanded && (
        <Modal
          visible
          animationType="fade"
          onRequestClose={() => setExpanded(false)}
        >
          <SafeAreaView style={styles.full}>
            <View style={styles.header}>
              <Text style={styles.name} accessibilityRole="header">
                {name}
              </Text>
              <Button
                variant="ghost"
                title={t('common.close')}
                onPress={() => setExpanded(false)}
              />
            </View>
            <ScrollView contentContainerStyle={styles.center}>
              <DemoPlayer exercise={exercise} />
              {demo && (
                <View style={styles.credits}>
                  <Text
                    accessibilityRole="link"
                    style={styles.caption}
                    onPress={() => openLink(demo.sourceUrl)}
                  >
                    {t('demo.credit')}
                  </Text>
                  <Text
                    accessibilityRole="link"
                    style={styles.license}
                    onPress={() =>
                      openLink(
                        'https://creativecommons.org/licenses/by-sa/4.0/',
                      )
                    }
                  >
                    CC BY-SA 4.0
                  </Text>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  wide: { width: '100%' },
  frame: { position: 'absolute', width: '100%', height: '100%' },
  player: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
  },
  hidden: { opacity: 0 },
  play: { justifyContent: 'flex-end', alignItems: 'flex-start', padding: 6 },
  enlarge: {
    position: 'absolute',
    end: 0,
    bottom: 0,
    width: 44,
    height: 44,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 6,
  },
  corner: { position: 'absolute', end: -4, bottom: -3 },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  full: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: spacing(4) },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing(2),
  },
  name: { color: colors.text, fontSize: 20, fontWeight: '800', flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center' },
  credits: { marginTop: spacing(4), alignItems: 'center' },
  caption: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    padding: spacing(2),
  },
  license: { color: colors.accent, fontSize: 13, padding: spacing(2) },
});
