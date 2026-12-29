import { Platform } from 'react-native';

export type FontThemeId = 'bricolage' | 'instrument' | 'fraunces' | 'playfair';

export type FontTokens = {
  display: string;
  displayRegular: string;
  displaySemiBold: string;
  body: string;
  bodyMedium: string;
  bodySemiBold: string;
  bodyBold: string;
  gujarati: string;
  gujaratiMedium: string;
  gujaratiSemiBold: string;
};

export type FontThemeDefinition = {
  id: FontThemeId;
  displayName: string;
  bodyName: string;
  label: string;
  sampleHeading: string;
  sampleGujarati: string;
  fonts: FontTokens;
};

function withGujaratiFallback(primary: string, gujaratiWeight: string, fallback: 'serif' | 'sans-serif'): string {
  if (Platform.OS === 'web') {
    return `${primary}, ${gujaratiWeight}, ${fallback}`;
  }
  return primary;
}

export const GUJARATI_FONTS = {
  regular: 'NotoSansGujarati_400Regular',
  medium: 'NotoSansGujarati_500Medium',
  semiBold: 'NotoSansGujarati_600SemiBold',
  bold: 'NotoSansGujarati_700Bold',
} as const;

export const FONT_THEMES: FontThemeDefinition[] = [
  {
    id: 'bricolage',
    displayName: 'Bricolage Grotesque',
    bodyName: 'DM Sans',
    label: 'Bricolage Grotesque + DM Sans',
    sampleHeading: 'Purusharth Studio',
    sampleGujarati: 'પુરુષાર્થ સ્ટુડિયો',
    fonts: {
      display: withGujaratiFallback('BricolageGrotesque_600SemiBold', GUJARATI_FONTS.semiBold, 'sans-serif'),
      displayRegular: withGujaratiFallback('BricolageGrotesque_400Regular', GUJARATI_FONTS.regular, 'sans-serif'),
      displaySemiBold: withGujaratiFallback('BricolageGrotesque_700Bold', GUJARATI_FONTS.bold, 'sans-serif'),
      body: withGujaratiFallback('DMSans_400Regular', GUJARATI_FONTS.regular, 'sans-serif'),
      bodyMedium: withGujaratiFallback('DMSans_500Medium', GUJARATI_FONTS.medium, 'sans-serif'),
      bodySemiBold: withGujaratiFallback('DMSans_600SemiBold', GUJARATI_FONTS.semiBold, 'sans-serif'),
      bodyBold: withGujaratiFallback('DMSans_700Bold', GUJARATI_FONTS.bold, 'sans-serif'),
      gujarati: GUJARATI_FONTS.regular,
      gujaratiMedium: GUJARATI_FONTS.medium,
      gujaratiSemiBold: GUJARATI_FONTS.semiBold,
    },
  },
  {
    id: 'instrument',
    displayName: 'Instrument Serif',
    bodyName: 'DM Sans',
    label: 'Instrument Serif + DM Sans',
    sampleHeading: 'Purusharth Studio',
    sampleGujarati: 'પુરુષાર્થ સ્ટુડિયો',
    fonts: {
      display: withGujaratiFallback('InstrumentSerif_400Regular', GUJARATI_FONTS.medium, 'serif'),
      displayRegular: withGujaratiFallback('InstrumentSerif_400Regular', GUJARATI_FONTS.regular, 'serif'),
      displaySemiBold: withGujaratiFallback('InstrumentSerif_400Regular', GUJARATI_FONTS.semiBold, 'serif'),
      body: withGujaratiFallback('DMSans_400Regular', GUJARATI_FONTS.regular, 'sans-serif'),
      bodyMedium: withGujaratiFallback('DMSans_500Medium', GUJARATI_FONTS.medium, 'sans-serif'),
      bodySemiBold: withGujaratiFallback('DMSans_600SemiBold', GUJARATI_FONTS.semiBold, 'sans-serif'),
      bodyBold: withGujaratiFallback('DMSans_700Bold', GUJARATI_FONTS.bold, 'sans-serif'),
      gujarati: GUJARATI_FONTS.regular,
      gujaratiMedium: GUJARATI_FONTS.medium,
      gujaratiSemiBold: GUJARATI_FONTS.semiBold,
    },
  },
  {
    id: 'fraunces',
    displayName: 'Fraunces',
    bodyName: 'Manrope',
    label: 'Fraunces + Manrope',
    sampleHeading: 'Purusharth Studio',
    sampleGujarati: 'પુરુષાર્થ સ્ટુડિયો',
    fonts: {
      display: withGujaratiFallback('Fraunces_500Medium', GUJARATI_FONTS.medium, 'serif'),
      displayRegular: withGujaratiFallback('Fraunces_400Regular', GUJARATI_FONTS.regular, 'serif'),
      displaySemiBold: withGujaratiFallback('Fraunces_600SemiBold', GUJARATI_FONTS.semiBold, 'serif'),
      body: withGujaratiFallback('Manrope_400Regular', GUJARATI_FONTS.regular, 'sans-serif'),
      bodyMedium: withGujaratiFallback('Manrope_500Medium', GUJARATI_FONTS.medium, 'sans-serif'),
      bodySemiBold: withGujaratiFallback('Manrope_600SemiBold', GUJARATI_FONTS.semiBold, 'sans-serif'),
      bodyBold: withGujaratiFallback('Manrope_700Bold', GUJARATI_FONTS.bold, 'sans-serif'),
      gujarati: GUJARATI_FONTS.regular,
      gujaratiMedium: GUJARATI_FONTS.medium,
      gujaratiSemiBold: GUJARATI_FONTS.semiBold,
    },
  },
  {
    id: 'playfair',
    displayName: 'Playfair Display',
    bodyName: 'Lato',
    label: 'Playfair Display + Lato',
    sampleHeading: 'Purusharth Studio',
    sampleGujarati: 'પુરુષાર્થ સ્ટુડિયો',
    fonts: {
      display: withGujaratiFallback('PlayfairDisplay_500Medium', GUJARATI_FONTS.medium, 'serif'),
      displayRegular: withGujaratiFallback('PlayfairDisplay_400Regular', GUJARATI_FONTS.regular, 'serif'),
      displaySemiBold: withGujaratiFallback('PlayfairDisplay_600SemiBold', GUJARATI_FONTS.semiBold, 'serif'),
      body: withGujaratiFallback('Lato_400Regular', GUJARATI_FONTS.regular, 'sans-serif'),
      bodyMedium: withGujaratiFallback('Lato_400Regular', GUJARATI_FONTS.medium, 'sans-serif'),
      bodySemiBold: withGujaratiFallback('Lato_700Bold', GUJARATI_FONTS.semiBold, 'sans-serif'),
      bodyBold: withGujaratiFallback('Lato_700Bold', GUJARATI_FONTS.bold, 'sans-serif'),
      gujarati: GUJARATI_FONTS.regular,
      gujaratiMedium: GUJARATI_FONTS.medium,
      gujaratiSemiBold: GUJARATI_FONTS.semiBold,
    },
  },
];

export const DEFAULT_FONT_THEME_ID: FontThemeId = 'instrument';

export function getFontTheme(id: FontThemeId): FontThemeDefinition {
  return FONT_THEMES.find((t) => t.id === id) ?? FONT_THEMES[0];
}
