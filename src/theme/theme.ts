export const palette = {
  primary: {
    50: '#FDEFF0', 100: '#FBD8D9', 200: '#F6B0B3', 300: '#F18185', 400: '#EB4C52',
    500: '#E62229', 600: '#D4181E', 700: '#C4161C', 800: '#9E0B0F', 900: '#7B090C', 950: '#5F0709',
  },
  secondary: {
    50: '#F8F8F8', 100: '#EDEEEE', 200: '#D9D9DA', 300: '#BDBEBF', 400: '#959699',
    500: '#6D6E71', 600: '#5D5E60', 700: '#4C4D4F', 800: '#3C3D3E', 900: '#2C2C2D',
  },
} as const;

/** Accessible status colours (text/background pairs meet WCAG AA). */
const tones = {
  neutral: { fg: palette.secondary[700], bg: palette.secondary[100], border: palette.secondary[200] },
  brand: { fg: palette.primary[800], bg: palette.primary[50], border: palette.primary[200] },
  success: { fg: '#146C34', bg: '#E6F5EB', border: '#A5D9B8' },
  warning: { fg: '#8A4F00', bg: '#FFF3D6', border: '#F2D189' },
  info: { fg: '#175A9E', bg: '#E7F0FA', border: '#A9CBEE' },
  danger: { fg: '#A4170F', bg: '#FDECEA', border: '#F4B4AE' },
  purple: { fg: '#5B21B6', bg: '#F3E8FF', border: '#D8B4FE' },
  blue: { fg: '#175A9E', bg: '#E7F0FA', border: '#A9CBEE' },
  orange: { fg: '#9A4A00', bg: '#FFF1E2', border: '#F5C28F' },
} as const;

export const theme = {
  mode: 'light',
  palette,
  colors: {
    bg: palette.secondary[50],
    surface: '#FFFFFF',
    surfaceAlt: palette.secondary[100],
    border: palette.secondary[200],
    borderStrong: palette.secondary[300],
    textPrimary: palette.secondary[900],
    textSecondary: palette.secondary[700],
    textMuted: palette.secondary[500],
    textOnBrand: '#FFFFFF',
    brand: palette.primary[600],
    brandHover: palette.primary[700],
    brandActive: palette.primary[800],
    brandSoft: palette.primary[50],
    focusRing: palette.primary[300],
    overlay: 'rgba(44, 44, 45, 0.55)',
    sidebarBg: palette.secondary[900],
    sidebarText: palette.secondary[200],
    sidebarActiveBg: palette.primary[600],
    success: tones.success.fg,
    warning: tones.warning.fg,
    info: tones.info.fg,
    danger: tones.danger.fg,
  },
  tones,
  spacing: {
    0: '0', 1: '0.25rem', 2: '0.5rem', 3: '0.75rem', 4: '1rem', 5: '1.25rem',
    6: '1.5rem', 8: '2rem', 10: '2.5rem', 12: '3rem', 16: '4rem',
  },
  radius: { sm: '4px', md: '8px', lg: '12px', xl: '16px', pill: '999px' },
  shadow: {
    sm: '0 1px 2px rgba(44, 44, 45, 0.08)',
    md: '0 4px 12px rgba(44, 44, 45, 0.10)',
    lg: '0 12px 32px rgba(44, 44, 45, 0.16)',
    focus: `0 0 0 3px ${palette.primary[200]}`,
  },
  typography: {
    fontFamily: "'Vazirmatn', 'Segoe UI', Tahoma, system-ui, sans-serif",
    size: { xs: '0.75rem', sm: '0.8125rem', md: '0.9375rem', lg: '1.0625rem', xl: '1.25rem', '2xl': '1.5rem', '3xl': '1.875rem' },
    weight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
    lineHeight: { tight: 1.4, normal: 1.75, relaxed: 1.9 },
  },
  zIndex: { base: 0, dropdown: 1000, sticky: 1100, sidebar: 1200, overlay: 1300, modal: 1400, toast: 1500 },
  breakpoints: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px' },
  media: {
    up: {
      sm: '@media (min-width: 640px)',
      md: '@media (min-width: 768px)',
      lg: '@media (min-width: 1024px)',
      xl: '@media (min-width: 1280px)',
    },
    down: {

      sm: '@media (max-width: 639.98px)',
      md: '@media (max-width: 767.98px)',
      lg: '@media (max-width: 1023.98px)',
    },
  },
  layout: { sidebarWidth: '272px', sidebarCollapsedWidth: '76px', headerHeight: '64px', contentMaxWidth: '1360px' },
  transition: { fast: '120ms ease', base: '200ms ease' },
} as const;

export type AppTheme = Omit<typeof theme, 'colors' | 'tones' | 'shadow' | 'mode'> & {
  mode: 'light' | 'dark';
  colors: Record<keyof typeof theme.colors, string>;
  tones: Record<keyof typeof tones, { fg: string; bg: string; border: string }>;
  shadow: Record<keyof typeof theme.shadow, string>;
};

const darkTones = {
  neutral: { fg: '#D5D6DB', bg: '#303136', border: '#51535B' },
  brand: { fg: '#FFACAE', bg: '#412328', border: '#80444B' },
  success: { fg: '#92DFAD', bg: '#183326', border: '#37644A' },
  warning: { fg: '#F6CB82', bg: '#392D1B', border: '#715738' },
  info: { fg: '#A3CEFF', bg: '#1C3047', border: '#385C80' },
  danger: { fg: '#FFADA7', bg: '#402425', border: '#824846' },
  purple: { fg: '#D8B4FE', bg: '#2E1B45', border: '#6B3FA0' },
  blue: { fg: '#A3CEFF', bg: '#1C3047', border: '#385C80' },
  orange: { fg: '#FFC48A', bg: '#3B2614', border: '#7A4E28' },
};

export const darkTheme: AppTheme = {
  ...theme,
  mode: 'dark',
  colors: {
    ...theme.colors,
    bg: '#161719', surface: '#202125', surfaceAlt: '#2A2B30',
    border: '#414248', borderStrong: '#70727D',
    textPrimary: '#F3F3F5', textSecondary: '#D1D2D7', textMuted: '#ADB0BA',
    brand: '#FF9095', brandHover: '#FFAFB3', brandActive: '#F57C82',
    textOnBrand: '#251214', brandSoft: darkTones.brand.bg, focusRing: '#FFA4A8',
    overlay: 'rgba(0, 0, 0, 0.65)', sidebarBg: '#1B1C20',
    success: darkTones.success.fg, warning: darkTones.warning.fg,
    info: darkTones.info.fg, danger: darkTones.danger.fg,
  },
  tones: darkTones,
  shadow: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.25)', md: '0 4px 12px rgba(0, 0, 0, 0.3)',
    lg: '0 12px 32px rgba(0, 0, 0, 0.4)', focus: '0 0 0 3px #B85D65',
  },
};
export type Tone = keyof typeof tones;
