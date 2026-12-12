/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#5b3fb0';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

/** Colores del diseño de Expresarte (Figma). */
export const palette = {
  primary: '#5b3fb0',
  primaryPressed: '#4b3297',
  accent: '#6b4ac5',
  soft: '#eee8f8',
  softBorder: '#d7caeb',
  softText: '#50358c',
  link: '#533593',
  background: '#f7f6fa',
  surface: '#ffffff',
  surfaceMuted: '#f7f5fb',
  tray: '#faf8fd',
  text: '#242139',
  textMuted: '#554d66',
  textButton: '#3d3555',
  border: '#e1d9ee',
  fieldBorder: '#a79ab9',
  dashed: '#ad99ce',
  disabled: '#eee8f8',
  disabledText: '#534368',
  danger: '#84344f',
  warning: '#fff1c0',
  backdrop: 'rgba(34, 26, 63, 0.45)',
};

/** Colores por categoría gramatical. */
export const tones = {
  pronoun: { label: 'Pronombres', background: '#fff1c0', border: '#edda94' },
  verb: { label: 'Verbos', background: '#dcf2e3', border: '#b9dec6' },
  noun: { label: 'Sustantivos', background: '#ffead6', border: '#efcfad' },
  adjective: { label: 'Adjetivos', background: '#e4edff', border: '#c4d3f3' },
  social: { label: 'Palabras sociales', background: '#f9e1ee', border: '#ebc4db' },
  link: { label: 'Conectores', background: '#ede5fc', border: '#d9c9f3' },
};

const neutralTone = { label: 'Sin categoría', background: '#f2eff7', border: '#ddd6e8' };

const tonePrefixes: [string, keyof typeof tones][] = [
  ['pronom', 'pronoun'],
  ['verb', 'verb'],
  ['sustant', 'noun'],
  ['adjet', 'adjective'],
  ['adverb', 'link'],
  ['interj', 'social'],
  ['art', 'link'],
  ['determin', 'link'],
  ['prepos', 'link'],
  ['conj', 'link'],
];

/** Clave del tono de una categoría a partir del nombre que envía el servidor ("Verbo", "Artículo"...). */
export function toneKeyForPos(name?: string | null) {
  const key = (name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return tonePrefixes.find(([prefix]) => key.startsWith(prefix))?.[1] ?? null;
}

export function toneForPos(name?: string | null) {
  const key = toneKeyForPos(name);
  return key ? tones[key] : neutralTone;
}