# @pongpakbn/fonts

Self-hosted fonts for every brand, split by script with `unicode-range`. A Thai page with some English text downloads the Thai and Latin files only, never Cyrillic or Vietnamese, and nothing is requested from Google.

```css
@import "@pongpakbn/fonts/styles.css";
```

or, in a Next.js / Vite entry: `import '@pongpakbn/fonts/styles.css';`

| Family | Weights |
|---|---|
| IBM Plex Sans, IBM Plex Sans Thai, Inter, Noto Sans Thai, Noto Sans Thai Looped | 400 500 600 700 |
| Prompt | 500 600 700 |
| IBM Plex Mono, JetBrains Mono | 400 |

Family names match the brand tokens, so no token changes are needed. All faces are SIL OFL 1.1 (via `@fontsource/*`).

**Only need one brand?** Copy the `@import` lines for its families into your own CSS instead of importing the whole file; unused families are never downloaded anyway (the browser fetches a face only when text uses it), but they do add `@font-face` rules to your CSS.

Preload the one or two files above the fold with `<link rel="preload" as="font" type="font/woff2" crossorigin>`. Check the file names under `node_modules/@fontsource/<family>/files/`.
