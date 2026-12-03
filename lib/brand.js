/** Central brand tokens & asset paths — Prime Fast EV */

export const BRAND = {
  name: 'Prime Fast EV',
  shortName: 'Prime Fast',
  tagline: 'Smart • Clean • Future',
  title: 'Prime Fast EV | Smart • Clean • Future',
  /** @deprecated use accent — kept so existing --brand-gold refs keep working */
  gold: '#4D9E18',
  accent: '#4D9E18',
  accentHover: '#3D8212',
  accentBright: '#76C82A',
  accentTint: '#ECFDF5',
  accentSoftBg: '#DCFCE7',
  accentSoftText: '#166534',
  charcoal: '#18181B',
  sectionDark: '#14181F',
  muted: '#52525B',
  surface: '#F8FAFC',
  surfaceMuted: '#F4F6F8',
  border: '#E2E8F0',
  logo: {
    /** Full color logo for light / white backgrounds */
    light: '/logo.png',
    /** Same asset — wrap in white container on dark backgrounds */
    dark: '/logo.png',
  },
  mark: {
    transparent: '/logo-mark.png',
    icon: '/logo-mark.png',
  },
  favicon: {
    '16': '/brand/favicon-16.png',
    '32': '/brand/favicon-32.png',
    apple: '/apple-icon.png',
  },
  ogImage: '/og-default.jpg',
};
