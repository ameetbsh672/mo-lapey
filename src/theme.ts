import { useColorScheme } from 'react-native';

const light = {
  bg: '#F2F3F8',
  card: '#FFFFFF',
  ink: '#191C33',
  muted: '#555A75',
  line: '#D3D6E4',
  accent: '#3A3F9E',
  onAccent: '#FFFFFF',
  accentSoft: '#DFE1F6',
  warn: '#A3341F',
  warnSoft: '#FAE4DE',
  ok: '#23693F',
};
const dark: typeof light = {
  bg: '#10121F',
  card: '#1A1D30',
  ink: '#ECEDF7',
  muted: '#A6AAC4',
  line: '#343953',
  accent: '#A9AFFF',
  onAccent: '#14173A',
  accentSoft: '#2B2F55',
  warn: '#FF9C85',
  warnSoft: '#40211B',
  ok: '#7CCB98',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
