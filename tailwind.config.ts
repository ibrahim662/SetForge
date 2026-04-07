import type { Config } from 'tailwindcss';
import { darkTokens } from './shared/design/tokens';

// Build color map from token keys → CSS variables
const colors = Object.fromEntries(
  Object.keys(darkTokens).map(key => [key, `var(--color-${key})`])
);

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './shared/**/*.{ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      fontFamily: {
        // Body + UI
        'sans':           ['DM_Sans_400Regular'],
        'sans-medium':    ['DM_Sans_500Medium'],
        'sans-bold':      ['DM_Sans_700Bold'],
        // Headings + large numeric displays
        'heading':        ['BarlowCondensed_700Bold'],
        'heading-medium': ['BarlowCondensed_500Medium'],
        'heading-bold':   ['BarlowCondensed_700Bold'],
        // Monospace numbers
        'mono':           ['DM_Mono_400Regular'],
        'mono-medium':    ['DM_Mono_500Medium'],
      },
      fontSize: {
        'xs':   ['11px', { lineHeight: '16px' }],
        'sm':   ['13px', { lineHeight: '18px' }],
        'base': ['15px', { lineHeight: '22px' }],
        'lg':   ['17px', { lineHeight: '24px' }],
        'xl':   ['19px', { lineHeight: '26px' }],
        '2xl':  ['22px', { lineHeight: '28px' }],
        '3xl':  ['28px', { lineHeight: '34px' }],
        '4xl':  ['34px', { lineHeight: '40px' }],
        '5xl':  ['42px', { lineHeight: '48px' }],
      },
      spacing: {
        'xs':  '4px',
        'sm':  '8px',
        'md':  '12px',
        'lg':  '16px',
        'xl':  '20px',
        '2xl': '24px',
        '3xl': '32px',
        '4xl': '40px',
        '5xl': '48px',
        '6xl': '64px',
      },
      borderRadius: {
        'none': '0px',
        'sm':   '4px',
        'md':   '8px',
        'lg':   '12px',
        'xl':   '16px',
        '2xl':  '24px',
        'full': '9999px',
      },
    },
  },
};

export default config;
