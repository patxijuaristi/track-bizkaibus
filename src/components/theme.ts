import type { ImageRequireSource } from 'react-native';

/** Navy and neon green, taken from the app icon. */
export const colors = {
  background: '#0a1636',
  surface: '#122252',
  surfaceHigh: '#1b2f6b',
  border: '#2c4487',
  text: '#ffffff',
  textMuted: '#a9b8e0',
  accent: '#17e68a',
  onAccent: '#04261a',
  warning: '#ffb38a',
};

/** Same for both cards of the lower panel, so that changing between them keeps its height. */
export const PANEL_CARD_HEIGHT = 102;

export const gradients = {
  card: ['#1d3580', '#111f4d'],
  screen: ['#1e47b4', '#122661', '#0a1636'],
} as const;

type DirectionStyle = {
  color: string;
  marker: ImageRequireSource;
  selectedMarker: ImageRequireSource;
};

/** Cyan and orange stay distinct with colour blindness. */
export const directionStyles: Record<0 | 1 | 'unknown', DirectionStyle> = {
  0: {
    color: '#38d6f5',
    marker: require('../../assets/markers/0.png'),
    selectedMarker: require('../../assets/markers/0-selected.png'),
  },
  1: {
    color: '#ffa733',
    marker: require('../../assets/markers/1.png'),
    selectedMarker: require('../../assets/markers/1-selected.png'),
  },
  unknown: {
    color: '#cda0ff',
    marker: require('../../assets/markers/unknown.png'),
    selectedMarker: require('../../assets/markers/unknown-selected.png'),
  },
};
