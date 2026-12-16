import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { useI18n } from '../i18n';
import { colors, type } from '../theme';
import { Text } from './Text';

type Reading = {
  date: number;
  value: number;
  display: string;
  caption?: string;
};

const height = 134;
const bottom = height - 12;

export function TrendChart({
  readings,
  metric,
  bars = false,
}: {
  readings: Reading[];
  metric: string;
  bars?: boolean;
}) {
  const { isRTL, formatDate, formatDateShort, ltr } = useI18n();
  const [picked, setPicked] = useState<number>();
  const [width, setWidth] = useState(320);
  const last = readings.length - 1;
  if (last < 0) return null;
  const selected = picked !== undefined && picked <= last ? picked : last;
  const values = readings.map(r => r.value);
  const max = Math.max(...values);
  const min = bars ? 0 : Math.min(...values);
  const step = width / readings.length;
  const points = readings.map((r, i) => ({
    ...r,
    x: ((isRTL ? last - i : i) + 0.5) * step,
    y:
      max === min
        ? bars
          ? bottom
          : height / 2
        : bottom - ((r.value - min) / (max - min)) * (bottom - 14),
    period: r.caption ?? formatDate(r.date),
  }));
  const current = points[selected];
  const first = points[0];
  // Horizontal tangents keep the curve within the measured range.
  const curve = points.reduce((path, p, i) => {
    if (!i) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const mid = (p.x + prev.x) / 2;
    return `${path} C ${mid} ${prev.y} ${mid} ${p.y} ${p.x} ${p.y}`;
  }, '');
  const barWidth = Math.min(24, step * 0.56);
  return (
    <View style={styles.chart}>
      <View style={styles.readout}>
        <Text style={type.number}>{current.display}</Text>
        <Text style={styles.period}>{current.period}</Text>
      </View>
      {last > 0 && (
        <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
          <Svg width="100%" height={height}>
            <Defs>
              <LinearGradient id="trend" x1="0" x2="0" y1="0" y2="1">
                <Stop offset="0" stopColor={colors.accent} stopOpacity={0.24} />
                <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {[14, 68, bottom].map(y => (
              <Line
                key={y}
                x1={0}
                x2={width}
                y1={y}
                y2={y}
                stroke={colors.border}
                strokeDasharray="3 5"
              />
            ))}
            {bars ? (
              points.map((p, i) => (
                <Rect
                  key={i}
                  x={p.x - barWidth / 2}
                  y={Math.min(p.y, bottom - 4)}
                  width={barWidth}
                  height={Math.max(4, bottom - p.y)}
                  rx={6}
                  fill={
                    p.value || selected === i ? colors.accent : colors.border
                  }
                  opacity={selected === i || !p.value ? 1 : 0.42}
                />
              ))
            ) : (
              <>
                <Path
                  d={`${curve} L ${points[last].x} ${height} L ${first.x} ${height} Z`}
                  fill="url(#trend)"
                />
                <Line
                  x1={current.x}
                  x2={current.x}
                  y1={current.y}
                  y2={height}
                  stroke={colors.accent}
                  strokeOpacity={0.5}
                  strokeDasharray="3 4"
                />
                <Path
                  d={curve}
                  stroke={colors.accent}
                  strokeWidth={3}
                  fill="none"
                />
                <Circle
                  cx={current.x}
                  cy={current.y}
                  r={11}
                  fill={colors.accent}
                  fillOpacity={0.2}
                />
                {points.map((p, i) => (
                  <Circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={selected === i ? 5 : 3}
                    stroke={colors.accent}
                    strokeWidth={2}
                    fill={selected === i ? colors.accent : colors.card}
                  />
                ))}
              </>
            )}
          </Svg>
          <View style={styles.targets}>
            {points.map((p, i) => (
              <Pressable
                key={i}
                style={styles.target}
                accessibilityRole="button"
                accessibilityState={{ selected: i === selected }}
                accessibilityLabel={`${p.period}, ${metric}: ${p.display}`}
                onPress={() => setPicked(i)}
              >
                {(i === 0 ||
                  i === last ||
                  (last >= 4 && i === Math.round(last / 2))) && (
                  <Text
                    style={[styles.date, selected === i && styles.active]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {ltr(formatDateShort(p.date))}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 10 },
  readout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  period: { fontSize: 13, fontWeight: '600', color: colors.muted },
  targets: { flexDirection: 'row', marginTop: -height },
  target: { flex: 1, paddingTop: height + 4, alignItems: 'center' },
  date: { fontSize: 11, color: colors.muted, fontVariant: ['tabular-nums'] },
  active: { color: colors.accent, fontWeight: '700' },
});
