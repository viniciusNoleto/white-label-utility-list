import { createTheme } from '@mantine/core'
import {
  INK_NEUTRAL_PALETTE,
  PRIMARY_COLOR_PALETTE,
  SECONDARY_COLOR_PALETTE,
  TERTIARY_COLOR_PALETTE,
  colorVariations
} from '../../shared/constants/colors'

const DARK_SCALE = [
  INK_NEUTRAL_PALETTE[200],
  INK_NEUTRAL_PALETTE[300],
  INK_NEUTRAL_PALETTE[400],
  INK_NEUTRAL_PALETTE[500],
  INK_NEUTRAL_PALETTE[600],
  INK_NEUTRAL_PALETTE[700],
  INK_NEUTRAL_PALETTE[800],
  INK_NEUTRAL_PALETTE[900],
  INK_NEUTRAL_PALETTE[950],
  '#090d14',
]

export const mantineTheme = createTheme({
  primaryColor: 'primary',
  primaryShade: 5,
  colors: {
    primary: Object.values(PRIMARY_COLOR_PALETTE) as any,
    secondary: Object.values(SECONDARY_COLOR_PALETTE) as any,
    tertiary: Object.values(TERTIARY_COLOR_PALETTE) as any,
    red: Object.values(colorVariations('#b3261e')) as any,
    dark: DARK_SCALE as any,
  },
  fontFamily: 'var(--font-sans), system-ui, sans-serif',
  fontFamilyMonospace: 'var(--font-mono), ui-monospace, monospace',
  headings: {
    fontFamily: 'var(--font-serif), Georgia, serif',
    fontWeight: '600',
  },
  radius: {
    xs: '2px',
    sm: '4px',
    md: '6px',
    lg: '8px',
    xl: '12px',
  },
  defaultRadius: 'sm',
  cursorType: 'pointer',
  components: {
    Modal: {
      defaultProps: {
        overlayProps: { backgroundOpacity: 0.45, blur: 2 },
      },
      classNames: {
        header: 'border-b border-gray-200 dark:border-neutral-800 mb-5',
        title: 'font-serif! text-xl! font-semibold! grow text-gray-900 dark:text-gray-100',
      },
    },
    Button: {
      classNames: {
        root: 'font-medium! transition-[background-color,box-shadow,transform]! duration-150!',
      },
    },
    Tooltip: {
      defaultProps: { openDelay: 250 },
    },
    Pagination: {
      defaultProps: { radius: 'sm' },
    },
    SegmentedControl: {
      defaultProps: { radius: 'sm' },
    },
    Badge: {
      defaultProps: { radius: 'sm', variant: 'light' },
    },
  },
})
