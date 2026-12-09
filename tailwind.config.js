import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'surface-container': 'rgb(var(--color-surface-container) / <alpha-value>)',
        'surface-container-high': 'rgb(var(--color-surface-container-high) / <alpha-value>)',
        'on-surface': 'rgb(var(--color-on-surface) / <alpha-value>)',
        'on-surface-variant': 'rgb(var(--color-on-surface-variant) / <alpha-value>)',
        outline: 'rgb(var(--color-outline) / <alpha-value>)',
        'outline-variant': 'rgb(var(--color-outline-variant) / <alpha-value>)',

        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        'on-primary': 'rgb(var(--color-on-primary) / <alpha-value>)',
        'primary-container': 'rgb(var(--color-primary-container) / <alpha-value>)',
        'on-primary-container': 'rgb(var(--color-on-primary-container) / <alpha-value>)',

        intelecto: 'rgb(var(--color-intelecto) / <alpha-value>)',
        'on-intelecto': 'rgb(var(--color-on-intelecto) / <alpha-value>)',
        'intelecto-container': 'rgb(var(--color-intelecto-container) / <alpha-value>)',
        'on-intelecto-container': 'rgb(var(--color-on-intelecto-container) / <alpha-value>)',

        vitalidade: 'rgb(var(--color-vitalidade) / <alpha-value>)',
        'on-vitalidade': 'rgb(var(--color-on-vitalidade) / <alpha-value>)',
        'vitalidade-container': 'rgb(var(--color-vitalidade-container) / <alpha-value>)',
        'on-vitalidade-container': 'rgb(var(--color-on-vitalidade-container) / <alpha-value>)',

        ordem: 'rgb(var(--color-ordem) / <alpha-value>)',
        'on-ordem': 'rgb(var(--color-on-ordem) / <alpha-value>)',
        'ordem-container': 'rgb(var(--color-ordem-container) / <alpha-value>)',
        'on-ordem-container': 'rgb(var(--color-on-ordem-container) / <alpha-value>)',

        criacao: 'rgb(var(--color-criacao) / <alpha-value>)',
        'on-criacao': 'rgb(var(--color-on-criacao) / <alpha-value>)',
        'criacao-container': 'rgb(var(--color-criacao-container) / <alpha-value>)',
        'on-criacao-container': 'rgb(var(--color-on-criacao-container) / <alpha-value>)',

        moeda: 'rgb(var(--color-moeda) / <alpha-value>)',
        'on-moeda': 'rgb(var(--color-on-moeda) / <alpha-value>)',
        'moeda-container': 'rgb(var(--color-moeda-container) / <alpha-value>)',
        'on-moeda-container': 'rgb(var(--color-on-moeda-container) / <alpha-value>)',

        lendario: 'rgb(var(--color-lendario) / <alpha-value>)',
        'on-lendario': 'rgb(var(--color-on-lendario) / <alpha-value>)',
        'lendario-container': 'rgb(var(--color-lendario-container) / <alpha-value>)',
        'on-lendario-container': 'rgb(var(--color-on-lendario-container) / <alpha-value>)',

        error: 'rgb(var(--color-error) / <alpha-value>)',
        'on-error': 'rgb(var(--color-on-error) / <alpha-value>)',
        'error-container': 'rgb(var(--color-error-container) / <alpha-value>)',
        'on-error-container': 'rgb(var(--color-on-error-container) / <alpha-value>)',
        penalty: 'rgb(var(--color-penalty) / <alpha-value>)',
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '16px',
        lg: '20px',
        xl: '28px',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        section: '28px',
        'page-margin': '16px',
      },
      fontFamily: {
        display: ['"Google Sans"', '"Plus Jakarta Sans"', 'sans-serif'],
        headline: ['"Google Sans"', '"Plus Jakarta Sans"', 'sans-serif'],
        title: ['"Google Sans"', '"Plus Jakarta Sans"', 'sans-serif'],
        body: ['"Google Sans"', '"Plus Jakarta Sans"', 'sans-serif'],
        label: ['"Google Sans"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-lg-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg': ['24px', { lineHeight: '32px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-md': ['20px', { lineHeight: '28px', letterSpacing: '-0.15px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.3px', fontWeight: '600' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '240ms',
        'surface-exit': '160ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
    },
  },
  plugins: [forms],
};
