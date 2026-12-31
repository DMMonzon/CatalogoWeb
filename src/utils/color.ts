import { StoreAtmosphere } from '../types';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return {
      r: Number.isNaN(r) ? 24 : r,
      g: Number.isNaN(g) ? 24 : g,
      b: Number.isNaN(b) ? 27 : b,
    };
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return {
    r: Number.isNaN(r) ? 24 : r,
    g: Number.isNaN(g) ? 24 : g,
    b: Number.isNaN(b) ? 27 : b,
  };
}

export interface AtmosphereTheme {
  id: StoreAtmosphere;
  label: string;
  shortDesc: string;
  outerBg: string;
  canvasBg: string;
  surfaceBg: string;
  surfaceSubtleBg: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  heroFadeHex: string;
  isDark: boolean;
}

export const ATMOSPHERE_THEMES: Record<StoreAtmosphere, AtmosphereTheme> = {
  minimal: {
    id: 'minimal',
    label: 'Claro Minimalista',
    shortDesc: 'Gris neutro limpio, tarjetas blancas y foco en el producto.',
    outerBg: '#ECEEF1',
    canvasBg: '#F8F9FA',
    surfaceBg: '#FFFFFF',
    surfaceSubtleBg: '#F3F4F6',
    border: '#E5E7EB',
    borderStrong: '#D1D5DB',
    ink: '#111827',
    inkSecondary: '#4B5563',
    inkMuted: '#6B7280',
    heroFadeHex: '#F8F9FA',
    isDark: false,
  },
  dark: {
    id: 'dark',
    label: 'Oscuro Elegante',
    shortDesc: 'Modo nocturno real con superficies grafito y contraste nítido.',
    outerBg: '#07080B',
    canvasBg: '#0F1115',
    surfaceBg: '#181B22',
    surfaceSubtleBg: '#222631',
    border: '#27272A',
    borderStrong: '#3F3F46',
    ink: '#F9FAFB',
    inkSecondary: '#D1D5DB',
    inkMuted: '#9CA3AF',
    heroFadeHex: '#0F1115',
    isDark: true,
  },
  warm: {
    id: 'warm',
    label: 'Cálido / Artesanal',
    shortDesc: 'Tonos crema piedra, bordes cálidos y aire de estudio boutique.',
    outerBg: '#EDE9E2',
    canvasBg: '#FAF8F5',
    surfaceBg: '#FFFFFF',
    surfaceSubtleBg: '#F3EFE9',
    border: '#E7E5E4',
    borderStrong: '#D6D3D1',
    ink: '#1C1917',
    inkSecondary: '#57534E',
    inkMuted: '#78716C',
    heroFadeHex: '#FAF8F5',
    isDark: false,
  },
};

export const ORDERED_ATMOSPHERES: AtmosphereTheme[] = [
  ATMOSPHERE_THEMES.minimal,
  ATMOSPHERE_THEMES.dark,
  ATMOSPHERE_THEMES.warm,
];

/**
 * Calculates WCAG relative luminance to pick an accessible interactive color
 * and foreground (#FFFFFF or #111827) for any client-selected --brand-primary
 * across light and dark atmospheres.
 */
export function getBrandTokens(
  primaryHex: string,
  atmosphere: StoreAtmosphere = 'minimal'
) {
  const safeHex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(primaryHex)
    ? primaryHex
    : '#18181B';
  const { r, g, b } = hexToRgb(safeHex);

  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  // In real Dark Mode, near-black brand colors (e.g. #18181B) lose contrast
  // against #0F1115 / #181B22 surfaces. Elevate interactive accent to crisp off-white
  // while keeping raw primary intact for brand swatches.
  const needsDarkElevation = atmosphere === 'dark' && luminance < 0.08;

  const primary = needsDarkElevation ? '#F4F4F5' : safeHex;
  const foreground = needsDarkElevation
    ? '#111827'
    : luminance > 0.42
      ? '#111827'
      : '#FFFFFF';

  const soft = needsDarkElevation
    ? 'rgba(244, 244, 245, 0.12)'
    : atmosphere === 'dark'
      ? `rgba(${r}, ${g}, ${b}, 0.22)`
      : `rgba(${r}, ${g}, ${b}, 0.09)`;

  const border = needsDarkElevation
    ? 'rgba(244, 244, 245, 0.28)'
    : atmosphere === 'dark'
      ? `rgba(${r}, ${g}, ${b}, 0.42)`
      : `rgba(${r}, ${g}, ${b}, 0.22)`;

  return {
    rawPrimary: safeHex,
    primary,
    foreground,
    soft,
    border,
  };
}
