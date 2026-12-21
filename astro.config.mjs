import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dericklau3.github.io',
  base: '/english-learns',
  output: 'static',
  // 保持原有的 *.html 地址，GitHub Pages 无需重写路由。
  build: { format: 'file', inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'none'",
        "media-src 'self' blob:",
        "object-src 'none'",
        "form-action 'none'",
      ],
    },
  },
  devToolbar: { enabled: false },
});
