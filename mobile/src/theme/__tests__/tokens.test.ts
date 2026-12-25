import { colors, minTouchTarget, spacing, type ColorRole } from '../tokens';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Swatches on the Figma page "00 — Foundations".
const figma: [ColorRole, string, string][] = [
  ['background', '#F7F5F0', '#111820'],
  ['card', '#FFFFFF', '#1C2732'],
  ['subtleSurface', '#EEF2F3', '#253340'],
  ['textPrimary', '#202833', '#F4F6F8'],
  ['textSecondary', '#4B5563', '#C2CBD3'],
  ['textMuted', '#606B76', '#9AA8B5'],
  ['primary', '#245A68', '#83C1CA'],
  ['emergency', '#B42318', '#FF7B70'],
  ['warningSurface', '#F5EBD5', '#3D3320'],
  ['successSurface', '#E4F2EA', '#203C32'],
  ['informationSurface', '#E4EEF6', '#23384A'],
  ['border', '#D6DDE2', '#364553'],
];

const textPairs: [ColorRole, ColorRole][] = [
  ['textPrimary', 'background'],
  ['textPrimary', 'card'],
  ['textPrimary', 'primarySurface'],
  ['textSecondary', 'background'],
  ['textSecondary', 'card'],
  ['textSecondary', 'primarySurface'],
  ['textMuted', 'background'],
  ['textMuted', 'card'],
  ['primary', 'background'],
  ['primary', 'card'],
  ['primary', 'primarySurface'],
  ['emergency', 'background'],
  ['onAction', 'primary'],
  ['onAction', 'emergency'],
  ['onEmergencySurface', 'emergencySurface'],
  ['onWarningSurface', 'warningSurface'],
  ['onSuccessSurface', 'successSurface'],
  ['onInformationSurface', 'informationSurface'],
  ['navInactive', 'card'],
  ['navActive', 'card'],
];

describe('color tokens', () => {
  it.each(figma)('%s matches the Figma foundations', (role, light, dark) => {
    expect(colors.light[role]).toBe(light);
    expect(colors.dark[role]).toBe(dark);
  });

  it('defines the same roles in both themes', () => {
    expect(Object.keys(colors.dark).sort()).toEqual(Object.keys(colors.light).sort());
  });

  describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
    it.each(textPairs)('%s on %s meets WCAG AA', (text, surface) => {
      expect(contrast(colors[scheme][text], colors[scheme][surface])).toBeGreaterThanOrEqual(4.5);
    });
  });
});

describe('layout tokens', () => {
  it('uses the Figma spacing scale', () => {
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 20, 24, 32]);
  });

  it('keeps touch targets at 48 or more', () => {
    expect(minTouchTarget).toBeGreaterThanOrEqual(48);
  });
});
