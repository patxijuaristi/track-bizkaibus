import { formatTime, pickLanguage } from './messages';

it.each([
  [['eu', 'es'], 'eu'],
  [['en', 'eu'], 'eu'],
  [['es'], 'es'],
  [['en', null], 'es'],
])('picks a language for %j', (codes, expected) => {
  expect(pickLanguage(codes)).toBe(expected);
});

it('pads the time', () => {
  expect(formatTime(new Date(2026, 0, 1, 7, 5))).toBe('07:05');
});
