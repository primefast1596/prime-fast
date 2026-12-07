/** Central brand tokens & asset paths — Prime Fast EV */

export const BRAND = {
  name: 'Prime Fast EV',
  shortName: 'Prime Fast',
  tagline: 'Smart • Clean • Future',
  title: 'Prime Fast EV | Smart • Clean • Future',
  /** @deprecated use accent — kept so existing --brand-gold refs keep working */
  gold: '#AE9367',
  accent: '#AE9367',
  accentHover: '#8F764E',
  accentBright: '#C4B08A',
  accentTint: '#F6F1E8',
  accentSoftBg: '#F6F1E8',
  accentSoftText: '#8F764E',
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
    transparent: '/brand/navbar-mark.png',
    icon: '/brand/navbar-mark.png',
  },
  favicon: {
    '16': '/brand/favicon-16.png',
    '32': '/brand/favicon-32.png',
    apple: '/apple-icon.png',
  },
  ogImage: '/og-default.jpg',
};
