# @pongpakbn/themes

Runtime theming for apps on `@pongpakbn/tokens`: brand and light/dark/system mode with **no flash of the wrong theme**, plus nested theme regions.

## Next.js (App Router)

```tsx
// app/layout.tsx (server)
import { cookies } from 'next/headers';
import { readTheme, ThemeProvider, ThemeScript } from '@pongpakbn/themes';

export default async function RootLayout({ children }) {
  const jar = await cookies();
  const theme = readTheme((n) => jar.get(n)?.value, { defaultBrand: 'default', fixedBrand: true });
  return (
    <html lang="th" data-brand={theme.brand} data-theme={theme.ssrMode} suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body>
        <ThemeProvider brand={theme.brand} mode={theme.mode}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

```tsx
// any client component
const { mode, setMode, resolvedMode } = useTheme();   // mode: light | dark | system
setMode('dark');                                        // updates <html data-theme> + cookie instantly
```

Other frameworks: `readTheme(cookieGetter(request.headers.get('cookie')), …)`.

## How "no flash" works

1. **Server:** `readTheme` reads the `wds-theme` cookie and renders `data-theme` directly (`ssrMode`). A "system" preference renders light.
2. **Before paint:** `<ThemeScript>` (about 300 bytes, inline, blocking) resolves "system" with `prefers-color-scheme`. It never throws.
3. **Client:** `ThemeProvider` keeps `<html data-brand data-theme>` and the cookies in sync, and follows OS changes live while the mode is "system".

## Nested themes

```tsx
<ThemeScope mode="dark">            {/* inherits brand from the nearest scope */}
  <Sidebar />
  <ThemeScope brand="default">…</ThemeScope>
</ThemeScope>
```

`ThemeScope` always writes **both** `data-brand` and `data-theme`, because the token CSS selects on the pair. It throws if it can't determine either one.

| Export | Where | Purpose |
|---|---|---|
| `readTheme`, `cookieGetter`, `themeScript` | server-safe | read cookies, produce the inline script string |
| `ThemeScript` | server-safe | `<script>` for `<head>` |
| `ThemeProvider`, `useTheme`, `ThemeScope` | client | runtime state, setters, nested regions |
