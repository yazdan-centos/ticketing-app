import { createGlobalStyle } from 'styled-components';

export const GlobalStyle = createGlobalStyle`
  *, *::before, *::after { box-sizing: border-box; }

  /* Data-table theming: the component reads these --dt-* variables (see dataTable.css). */
  :root {
    color-scheme: ${({ theme }) => theme.mode};
    --dt-font-family: ${({ theme }) => theme.typography.fontFamily};
    --dt-font-size: ${({ theme }) => theme.typography.size.sm};
    --dt-color-text: ${({ theme }) => theme.colors.textPrimary};
    --dt-color-muted: ${({ theme }) => theme.colors.textMuted};
    --dt-color-bg: ${({ theme }) => theme.colors.surface};
    --dt-color-header-bg: ${({ theme }) => theme.colors.bg};
    --dt-color-border: ${({ theme }) => theme.colors.border};
    --dt-color-hover: ${({ theme }) => theme.colors.brandSoft};
    --dt-color-selected: ${({ theme }) => theme.colors.brandSoft};
    --dt-color-primary: ${({ theme }) => theme.colors.brand};
    --dt-color-primary-contrast: ${({ theme }) => theme.colors.textOnBrand};
    --dt-color-focus: ${({ theme }) => theme.colors.brand};
    --dt-color-danger: ${({ theme }) => theme.colors.danger};
    --dt-color-skeleton: ${({ theme }) => theme.colors.border};
    --dt-radius: ${({ theme }) => theme.radius.lg};
    --dt-shadow: ${({ theme }) => theme.shadow.lg};
    --dt-cell-padding-x: ${({ theme }) => theme.spacing[4]};
    --dt-cell-padding-y: ${({ theme }) => theme.spacing[3]};
    --dt-z-popover: ${({ theme }) => theme.zIndex.dropdown};
  }

  html {
    font-size: 16px;
    -webkit-text-size-adjust: 100%;
    scroll-behavior: smooth;
  }

  body {
    margin: 0;
    min-height: 100vh;
    direction: rtl;
    font-family: ${({ theme }) => theme.typography.fontFamily};
    font-size: ${({ theme }) => theme.typography.size.md};
    line-height: ${({ theme }) => theme.typography.lineHeight.normal};
    color: ${({ theme }) => theme.colors.textPrimary};
    background: ${({ theme }) => theme.colors.bg};
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  #root { min-height: 100vh; }

  h1, h2, h3, h4, h5, h6, p { margin: 0; }
  h1, h2, h3, h4 { line-height: ${({ theme }) => theme.typography.lineHeight.tight}; }

  a { color: ${({ theme }) => theme.colors.brand}; text-decoration: none; }
  a:hover { color: ${({ theme }) => theme.colors.brandHover}; }

  button, input, select, textarea { font: inherit; color: inherit; }
  button { cursor: pointer; }
  button:disabled { cursor: not-allowed; }

  table { border-collapse: collapse; width: 100%; }

  :focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.brand};
    outline-offset: 2px;
  }

  ::selection {
    background: ${({ theme }) => theme.palette.primary[100]};
    color: ${({ theme }) => theme.palette.primary[950]};
  }

  /* Latin content (emails, codes, usernames) inside an RTL layout */
  .ltr { direction: ltr; unicode-bidi: isolate; text-align: start; }

  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }

  body.scroll-locked { overflow: hidden; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
`;
