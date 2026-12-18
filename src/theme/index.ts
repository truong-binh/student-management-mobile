import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  // Đỏ thương hiệu PTIT, khớp với bản Web (brandb.base = #b71c1c)
  primary: '#B71C1C',
  primaryDark: '#951515',
  primarySoft: '#FDEDED',
  primaryTint: '#FEE2E2',
  accent: '#F97316',
  accentSoft: '#FFF1E6',

  background: '#F7F5F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  divider: '#EEF1F4',

  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  success: '#16A34A',
  successSoft: '#E7F7EE',
  warning: '#D97706',
  warningSoft: '#FEF4E2',
  danger: '#DC2626',
  dangerSoft: '#FDECEC',
  info: '#0284C7',
  infoSoft: '#E3F3FB',
  purple: '#7C3AED',
  purpleSoft: '#F1EAFE',

  // Bảng màu biểu đồ của bản Web
  chartRed: '#E53E3E',
  chartBlue: '#4299E1',
  chartTeal: '#38B2AC',
  chartAmber: '#D69E2E',

  overlay: 'rgba(15, 23, 42, 0.45)',
  skeleton: '#E9EDF3',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Kích thước chạm tối thiểu theo khuyến nghị Material/HIG. */
export const TOUCH_MIN = 44;

export const typography = {
  display: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  h2: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  captionStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  small: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const shadow = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.06,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    },
    default: { elevation: 2 },
  }),
  raised: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.12,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    default: { elevation: 6 },
  }),
};

export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  primary: { fg: colors.primary, bg: colors.primarySoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
  neutral: { fg: colors.textSecondary, bg: colors.surfaceMuted },
  purple: { fg: colors.purple, bg: colors.purpleSoft },
};
