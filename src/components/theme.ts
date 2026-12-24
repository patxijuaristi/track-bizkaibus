/** Colours taken from the app icon. */
export const colors = {
  brand: '#173789',
  brandLight: '#e8edfb',
  onBrand: '#ffffff',
  text: '#1b2130',
  textMuted: '#5a6275',
  border: '#d9deea',
  surface: '#ffffff',
  warning: '#a12a00',
};

/**
 * Android markers only take the hue of a colour, so these are pure colours to
 * make the legend match. Blue and orange stay distinct with colour blindness.
 */
export const directionColors = { 0: '#007fff', 1: '#ff8000', unknown: '#aa00ff' } as const;
