import Color from 'color'

const LIGHTEST = 97
const DARKEST = 4

const LIGHT_STEPS = { 50: 0.97, 100: 0.88, 200: 0.74, 300: 0.56, 400: 0.31 }
const DARK_STEPS = { 600: 0.2, 700: 0.4, 800: 0.58, 900: 0.73, 950: 0.86 }

function shade(color: string, target: number, amount: number) {
  const base = Color(color).hsl()
  const lightness = base.lightness()

  return base.lightness(lightness + (target - lightness) * amount).hex()
}

export function colorVariations(color: string): Record<50|100|200|300|400|500|600|700|800|900|950, string> {
  const palette: any = { 500: Color(color).hex() }

  for (const [step, amount] of Object.entries(LIGHT_STEPS)) palette[step] = shade(color, LIGHTEST, amount)
  for (const [step, amount] of Object.entries(DARK_STEPS)) palette[step] = shade(color, DARKEST, amount)

  return palette
}


export const PRIMARY_COLOR = '#264f86'

export const PRIMARY_COLOR_PALETTE = colorVariations(PRIMARY_COLOR)

export const SECONDARY_COLOR = '#a8792a'

export const SECONDARY_COLOR_PALETTE = colorVariations(SECONDARY_COLOR)

export const TERTIARY_COLOR = '#4b6a7f'

export const TERTIARY_COLOR_PALETTE = colorVariations(TERTIARY_COLOR)

export const INK_NEUTRAL_COLOR = '#636d7e'

export const INK_NEUTRAL_PALETTE = colorVariations(INK_NEUTRAL_COLOR)
