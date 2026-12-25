// Values come from the Figma page "00 — Foundations" (light and dark swatches),
// or from colors bound to variables on the Figma screens (light only).

const light = {
  background: '#F7F5F0',
  card: '#FFFFFF',
  subtleSurface: '#EEF2F3',
  border: '#D6DDE2',
  textPrimary: '#202833',
  textSecondary: '#4B5563',
  textMuted: '#606B76',
  primary: '#245A68',
  primarySurface: '#DCECEF',
  emergency: '#B42318',
  emergencySurface: '#FDE8E7',
  warningSurface: '#F5EBD5',
  successSurface: '#E4F2EA',
  informationSurface: '#E4EEF6',
  onAction: '#FFFFFF',
  onEmergencySurface: '#8A1C13',
  onWarningSurface: '#5F4718',
  onSuccessSurface: '#216047',
  onInformationSurface: '#244A68',
  navInactive: '#66727D',
  navActive: '#245A68',
};

export type ColorRole = keyof typeof light;
export type ThemeColors = Record<ColorRole, string>;
export type ColorScheme = 'light' | 'dark';

const dark: ThemeColors = {
  background: '#111820',
  card: '#1C2732',
  subtleSurface: '#253340',
  border: '#364553',
  textPrimary: '#F4F6F8',
  textSecondary: '#C2CBD3',
  textMuted: '#9AA8B5',
  primary: '#83C1CA',
  emergency: '#FF7B70',
  warningSurface: '#3D3320',
  successSurface: '#203C32',
  informationSurface: '#23384A',
  // PROPOSED: Figma shows no dark value for these. Pending owner approval.
  primarySurface: '#1F3F47',
  emergencySurface: '#43211F',
  onAction: '#111820',
  onEmergencySurface: '#FFB4AC',
  onWarningSurface: '#F0D9A8',
  onSuccessSurface: '#A9DBC2',
  onInformationSurface: '#B5D3EC',
  navInactive: '#9AA8B5',
  navActive: '#83C1CA',
};

export const colors: Record<ColorScheme, ThemeColors> = { light, dark };

export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 } as const;

export const radii = { icon: 12, row: 14, button: 16, notice: 18, card: 20, pill: 999 } as const;

export const minTouchTarget = 48;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  title: { fontFamily: fonts.bold, fontSize: 25, lineHeight: 30 },
  heading: { fontFamily: fonts.semiBold, fontSize: 16, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, lineHeight: 18 },
  // Figma uses 10-11 px in places; 12 is the smallest size used in the app.
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 16 },
} as const;
