/**
 * Categorical palette derived from AccuLynx brand hues, adjusted to pass the
 * dataviz six-check validator on a white surface (lightness band, chroma floor,
 * adjacent-pair CVD separation, 3:1 contrast). Assign in fixed order — never
 * cycle; series beyond MAX_SERIES fold into "Other".
 */
export const CATEGORICAL_COLORS = [
  '#4680BF', // AccuLynx primary blue
  '#B87514', // amber (darkened from --accu-gold for contrast)
  '#AB55A0', // AccuLynx purple
  '#5E9732', // green (darkened from --accu-green)
  '#1291C6', // cyan (darkened from --accu-cyan)
  '#8F5E9E', // violet
] as const

export const MAX_SERIES = 8

// CSS-var names (kept for any SVG/DOM consumers of the theme).
export const CHART_TEXT = 'var(--accu-gray-5)'
export const CHART_GRID = 'var(--accu-gray-1)'
export const CHART_AXIS = 'var(--accu-gray-3)'

/**
 * Resolve a DS CSS variable to a literal color string. ECharts renders to
 * canvas and cannot read CSS vars, so axes/grid/tooltip chrome must be resolved
 * to concrete values at option-build time. Falls back to a neutral when the var
 * is unavailable (SSR / tests).
 */
export function readCssVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

/** DS neutrals resolved to literals for ECharts axis/grid/tooltip chrome. */
export function chartNeutrals() {
  return {
    grid: readCssVar('--accu-gray-1', '#EDEFF2'),
    axis: readCssVar('--accu-gray-3', '#C7CDD4'),
    label: readCssVar('--accu-gray-5', '#6E7680'),
    title: readCssVar('--accu-gray-7', '#2B3138'),
    border: readCssVar('--accu-gray-2', '#DDE1E6'),
    surface: readCssVar('--accu-white', '#FFFFFF'),
  }
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

/** Parse #RGB or #RRGGBB into [r, g, b]. Only called on the known-hex palette. */
function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

/** Mix a hex color toward white by amount (0..1). Keeps hue identity, adds pop. */
export function lighten(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex)
  const mix = (c: number) => clampByte(c + (255 - c) * amount)
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

/** Hex color expressed as rgba with the given alpha (0..1). */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Vertical (top→bottom) linear gradient in ECharts' object form. */
export function verticalGradient(topColor: string, bottomColor: string) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: topColor },
      { offset: 1, color: bottomColor },
    ],
  }
}
