import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors, spacing } from '../../theme';
import { AppText } from '../ui/AppText';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

/** Biểu đồ tròn (donut) với nhãn ở giữa và chú thích bên cạnh. */
export function DonutChart({
  segments,
  size = 120,
  thickness = 16,
  centerLabel,
  centerValue,
}: {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const r = (size - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View style={styles.donutRow} accessibilityLabel={segments.map(s => `${s.label}: ${s.value}`).join(', ')}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke="#EEF2F7" strokeWidth={thickness} fill="none" />
            {total > 0
              ? segments.map(segment => {
                  const length = (Math.max(0, segment.value) / total) * circumference;
                  const el = (
                    <Circle
                      key={segment.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={r}
                      stroke={segment.color}
                      strokeWidth={thickness}
                      fill="none"
                      strokeDasharray={`${length} ${circumference - length}`}
                      strokeDashoffset={-offset}
                    />
                  );
                  offset += length;
                  return el;
                })
              : null}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          {centerValue ? <AppText variant="h2">{centerValue}</AppText> : null}
          {centerLabel ? (
            <AppText variant="small" muted>
              {centerLabel}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.legend}>
        {segments.map(segment => (
          <View key={segment.label} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: segment.color }]} />
            <AppText variant="caption" secondary style={styles.flex} numberOfLines={1}>
              {segment.label}
            </AppText>
            <AppText variant="captionStrong">{segment.value}</AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

export interface BarSeries {
  key: string;
  label: string;
  color: string;
}

export interface BarGroup {
  label: string;
  values: Record<string, number>;
}

/** Biểu đồ cột nhóm (VD: số bài đã chấm / chưa chấm theo lớp). */
export function GroupedBarChart({
  groups,
  series,
  height = 180,
  maxValue,
  valueFormatter = v => String(v),
}: {
  groups: BarGroup[];
  series: BarSeries[];
  height?: number;
  maxValue?: number;
  valueFormatter?: (v: number) => string;
}) {
  const [width, setWidth] = React.useState(0);
  const max = Math.max(maxValue ?? 0, ...groups.flatMap(g => series.map(s => g.values[s.key] ?? 0)), 1);
  const chartHeight = height - 28;
  const groupWidth = groups.length ? width / groups.length : 0;
  const barGap = 4;
  const barWidth = Math.max(6, Math.min(22, (groupWidth - 16 - barGap * (series.length - 1)) / series.length));

  return (
    <View>
      <View style={{ height }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {[0.25, 0.5, 0.75, 1].map(t => (
              <Line
                key={t}
                x1={0}
                x2={width}
                y1={chartHeight - chartHeight * t + 4}
                y2={chartHeight - chartHeight * t + 4}
                stroke="#EEF2F7"
                strokeWidth={1}
              />
            ))}
            {groups.map((group, gi) => {
              const totalBars = series.length * barWidth + (series.length - 1) * barGap;
              const startX = gi * groupWidth + (groupWidth - totalBars) / 2;
              return (
                <G key={group.label + gi}>
                  {series.map((s, si) => {
                    const v = group.values[s.key] ?? 0;
                    const h = (v / max) * (chartHeight - 12);
                    const x = startX + si * (barWidth + barGap);
                    const y = chartHeight - h + 4;
                    return (
                      <G key={s.key}>
                        <Rect x={x} y={y} width={barWidth} height={Math.max(h, v > 0 ? 2 : 0)} rx={3} fill={s.color} />
                        {v > 0 ? (
                          <SvgText x={x + barWidth / 2} y={y - 3} fontSize={9} fill={colors.textSecondary} textAnchor="middle">
                            {valueFormatter(v)}
                          </SvgText>
                        ) : null}
                      </G>
                    );
                  })}
                  <SvgText
                    x={gi * groupWidth + groupWidth / 2}
                    y={height - 6}
                    fontSize={10}
                    fill={colors.textSecondary}
                    textAnchor="middle">
                    {group.label.length > 10 ? group.label.slice(0, 9) + '…' : group.label}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
        ) : null}
      </View>
      <View style={styles.seriesLegend}>
        {series.map(s => (
          <View key={s.key} style={styles.legendInline}>
            <View style={[styles.legendDot, { backgroundColor: s.color }]} />
            <AppText variant="small" secondary>
              {s.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  center: { alignItems: 'center', justifyContent: 'center' },
  legend: { flex: 1, gap: spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  seriesLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
  legendInline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
