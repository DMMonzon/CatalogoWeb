function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return { r: Number.isNaN(r) ? 24 : r, g: Number.isNaN(g) ? 24 : g, b: Number.isNaN(b) ? 27 : b };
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

/**
 * Calculates WCAG relative luminance to pick an accessible foreground color
 * (#FFFFFF or #111827) for any client-selected --brand-primary color.
 */
export function getBrandTokens(primaryHex: string) {
  const safeHex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(primaryHex)
    ? primaryHex
    : '#18181B';
  const { r, g, b } = hexToRgb(safeHex);

  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  const foreground = luminance > 0.42 ? '#111827' : '#FFFFFF';

  return {
    primary: safeHex,
    foreground,
    soft: `rgba(${r}, ${g}, ${b}, 0.09)`,
    border: `rgba(${r}, ${g}, ${b}, 0.22)`,
  };
}
