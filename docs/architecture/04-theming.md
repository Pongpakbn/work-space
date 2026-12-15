# 04 — Theming architecture

## 4.1 Theme dimensions

| Dimension | Attribute | Values | Scope of tokens affected | Source files |
|---|---|---|---|---|
| Brand | `data-brand` | `default`, `brand-a`, `brand-b`, … | brand slots → all semantic colors, fonts, radius, component overrides | `brands/<brand>/tokens/*` |
| Color mode | `data-theme` | `light`, `dark` (resolved; never `system` in the DOM) | color + elevation | `semantic/{light,dark}` + `brands/<b>/theme.{mode}` |
| Contrast | `data-contrast` | `standard` (default), `more` | subset: text.secondary/muted, borders, control borders, focus ring width | `semantic/contrast-more.{mode}` |
| Density | `data-density` | `comfortable` (default), `compact`; the default also follows the pointer (see below) | `space.inset/stack/inline`, `size.control`, table row height | `semantic/density-compact` |
| Control border | `data-control-border` | `strong` (default, ≥ 3:1), `soft` | `color.control.border` and `color.action.secondary.border` | `color.control.border-soft` in `semantic/{light,dark}` |
| Platform | build target | `web`, `mobile-web`, `native` | *not* a runtime attribute. Mobile-web = web + breakpoints. Native = separate build output | Style Dictionary platform |
| Locale | `lang` | `th`, `en` | typography line-height and letter-spacing | `semantic/locale-th` → `:lang(th)` |

**Density follows the pointer (default).** Without any attribute, `size.control.md` is 36px and `sm` 32px on a precise pointer (`@media (pointer: fine)`: mouse, trackpad) and md 40px / sm 40px on touch (`pointer: coarse`; sm is raised from 32px). `data-density="compact"` wins over this (md 36px, sm 28px everywhere); `data-density="comfortable"` re-applies the pointer rule. Controls shorter than 44px on touch still meet WCAG 2.5.8 (24px minimum); keep `size.touch-target` hit areas on dense touch toolbars.

**Control border: strong by default, soft by choice.** `color.control.border` is 3:1 against card and canvas (WCAG 1.4.11). A product that wants the lighter look sets `data-control-border="soft"` on `<html>` or a scope: control and secondary-button borders use `color.control.border-soft` (about 1.5:1 in light mode), which is **below 1.4.11**. The product accepts that and should keep another cue (a filled field background, a visible focus ring). Soft never applies under `data-contrast="more"`, so the high-contrast overlay always wins. Set it on the same element as `data-contrast`, or on a descendant scope.

**How brand themes work:** a brand fills the slots, and semantic tokens point at slots, so a brand with good slot values needs **no other files**. Brand theme mapping files exist for the cases where the default *decision* doesn't suit the brand's palette (Brand A's teal needs a darker step for AA) or personality (Brand B's pill buttons and violet dark canvas).

**How light/dark works:** two semantic files with identical keys (enforced) map roles to different slot steps. Dark mode isn't an inversion. Surfaces lighten as they rise, filled actions move to lighter steps with dark foregrounds, and shadows get stronger.

**How they combine:** the build resolves each brand × mode cell into one CSS block (the cascade in 01 §1.4). Contrast and density are separate overlay blocks with higher specificity, which keeps CSS linear (brands × modes + overlays) instead of multiplying out every combination.

## 4.2 Generated CSS (shape of `@pongpakbn/tokens/css/brand-a.css`)

Names: `--wds-` + kebab-cased token path. No primitive variables exist. A token whose value is exactly one reference to another public token (all component tokens, and typography sub-values pointing at font roles) is emitted as a `var()` alias, so it follows theme changes automatically. Everything else is the **resolved value**. The blocks below are illustrative: the real generated files are in `packages/tokens/dist/css/` (run `npm run tokens`), and the exact rules are in [09 §9.3](09-build-and-dx.md#93-how-tokens-become). The `data-density="compact"` and `data-contrast="more"` overlays are generated from `semantic/density-compact.tokens.json` and `semantic/contrast-more.{tokens,light,dark}.tokens.json`. Contrast-more is checked in token-lint against the stricter pairs under `contrast-more` in `contrast-pairs.json` (secondary/muted text ≥ 7:1, borders and control boundaries ≥ 4.5:1).

```css
/* @pongpakbn/tokens/css/base.css — mode- and brand-independent. GENERATED. */
@layer wds.tokens {
  :root {
    /* semantic: space / size / motion / layer */
    --wds-space-inset-md: 1rem;
    --wds-space-stack-md: 1rem;
    --wds-space-inline-md: 0.75rem;
    --wds-size-control-md: 2.5rem;
    --wds-size-touch-target: 2.75rem;
    --wds-motion-duration-fast: 100ms;
    --wds-motion-duration-moderate: 200ms;
    --wds-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);
    --wds-layer-modal: 400;
    --wds-border-width-focus: 2px;
    --wds-focus-offset: 2px;

    /* component tokens → semantic var() refs (follow brand/mode automatically) */
    --wds-button-primary-background-default: var(--wds-color-action-primary-default);
    --wds-button-primary-background-hover: var(--wds-color-action-primary-hover);
    --wds-button-primary-foreground: var(--wds-color-action-primary-foreground);
    --wds-button-radius: var(--wds-radius-control-md);
    --wds-button-height-md: var(--wds-size-control-md);
  }
}

/* @pongpakbn/tokens/css/brand-a.css — GENERATED. One block per mode + overlays. */
@layer wds.tokens {
  /* Brand-scoped, mode-independent: fonts, radius, component overrides */
  [data-brand="brand-a"] {
    --wds-typography-family-body: "IBM Plex Sans", "IBM Plex Sans Thai", system-ui, -apple-system, "Segoe UI", "Leelawadee UI", Thonburi, sans-serif;
    --wds-typography-family-display: var(--wds-typography-family-body);
    --wds-radius-control-md: 0.25rem;
    --wds-radius-container-md: 0.5rem;
  }

  [data-brand="brand-a"][data-theme="light"] {
    color-scheme: light;
    --wds-color-text-primary: #0f172a;
    --wds-color-text-secondary: #475569;
    --wds-color-text-muted: #64748b;
    --wds-color-background-canvas: #f8fafc;
    --wds-color-surface-card: #ffffff;
    --wds-color-border-subtle: #e2e8f0;
    --wds-color-action-primary-default: #0f766e;   /* brand-a light override (700) */
    --wds-color-action-primary-hover: #115e59;
    --wds-color-action-primary-foreground: #ffffff;
    --wds-color-focus-ring: #0f766e;
    --wds-color-control-border: #64748b;
    --wds-color-feedback-danger-foreground: #991b1b;
    --wds-elevation-overlay: 0 4px 12px -2px #0000001f, 0 2px 4px -1px #00000014;
    /* … ~120 more color/elevation vars … */
  }

  [data-brand="brand-a"][data-theme="dark"] {
    color-scheme: dark;
    --wds-color-text-primary: #f8fafc;
    --wds-color-background-canvas: #020617;
    --wds-color-surface-card: #0f172a;
    --wds-color-action-primary-default: #2dd4bf;
    --wds-color-action-primary-foreground: #020617;
    --wds-color-focus-ring: #2dd4bf;
    /* … */
  }

  /* Overlays: higher specificity, only the tokens they change */
  [data-brand="brand-a"][data-theme="light"][data-contrast="more"] {
    --wds-color-text-secondary: #0f172a;
    --wds-color-text-muted: #334155;
    --wds-color-border-default: #475569;
    --wds-color-control-border: #334155;
    --wds-border-width-focus: 3px;
  }
}

/* @pongpakbn/tokens/css/base.css (continued) — orthogonal overlays */
@layer wds.tokens {
  [data-density="compact"] {
    --wds-size-control-md: 2rem;
    --wds-space-inset-md: 0.75rem;
    --wds-table-row-height: 2.25rem;
  }
  :lang(th) {
    --wds-typography-body-md-line-height: 1.75;
    --wds-typography-label-md-line-height: 1.5;
    --wds-typography-heading-lg-letter-spacing: 0em;
  }
  [lang]:not(:lang(th)) {   /* English islands inside Thai pages get Latin metrics back */
    --wds-typography-body-md-line-height: 1.5;
    --wds-typography-label-md-line-height: 1.25;
    --wds-typography-heading-lg-letter-spacing: 0em;
  }
  @media (prefers-reduced-motion: reduce) {
    :root:not([data-motion="full"]) {
      --wds-motion-duration-fast: 0ms;
      --wds-motion-duration-moderate: 0ms;
      --wds-motion-duration-slow: 0ms;
    }
  }
  [data-motion="reduce"] {
    --wds-motion-duration-fast: 0ms;
    --wds-motion-duration-moderate: 0ms;
    --wds-motion-duration-slow: 0ms;
  }
}
```

**Nesting rule:** any element can start a theme scope (an inverse hero, a dark sidebar in a light app). Because the selector is `[data-brand][data-theme]` *on the same element*, every scope must set **both** attributes. `<ThemeScope>` always does this, and the lint rule `wds/theme-scope-complete` flags hand-written partial attributes.

```tsx
<ThemeScope mode="dark">   {/* inherits brand from context, writes data-brand + data-theme */}
  <Sidebar />
</ThemeScope>
```

## 4.3 Tailwind CSS v4 consumption

Tailwind is generated from tokens, and the **whole default theme is reset** (`--*: initial`) so only token-backed utilities exist. Below is an excerpt of the real `dist/tailwind/theme.css`. The full mapping table and the compile test results are in [09 §9.3](09-build-and-dx.md#93-how-tokens-become).

```css
/* @pongpakbn/tokens/dist/tailwind/theme.css — GENERATED (excerpt) */
@theme inline {
  /* Start from nothing: no default palette, numeric spacing, radius, shadows, fonts or type scale. */
  --*: initial;

  /* Preflight defaults */
  --default-font-family: var(--wds-typography-family-body);
  --default-mono-font-family: var(--wds-typography-family-mono);
  --default-transition-duration: var(--wds-motion-duration-fast);
  --default-transition-timing-function: var(--wds-motion-easing-standard);

  --color-action-primary-default: var(--wds-color-action-primary-default);
  --color-surface-card: var(--wds-color-surface-card);
  --color-text-primary: var(--wds-color-text-primary);       /* … every semantic color … */
  --spacing-inset-md: var(--wds-space-inset-md);             /* p-inset-md */
  --spacing-control-md: var(--wds-size-control-md);          /* h-control-md */
  --spacing-touch-target: var(--wds-size-touch-target);      /* min-h-touch-target */
  --container-content: var(--wds-size-container-content);    /* max-w-content */
  --radius-control-md: var(--wds-radius-control-md);
  --shadow-overlay: var(--wds-elevation-overlay);
  --font-body: var(--wds-typography-family-body);
  --ease-standard: var(--wds-motion-easing-standard);

  --breakpoint-sm: 40rem;   /* the one primitive group exposed (media queries can't use var()) */
  --breakpoint-md: 48rem;
  --breakpoint-lg: 64rem;
  --breakpoint-xl: 80rem;
  --breakpoint-2xl: 96rem;
}

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* Roles Tailwind has no theme namespace for become static utilities */
@utility text-body-md {
  font-family: var(--wds-typography-body-md-font-family);
  font-size: var(--wds-typography-body-md-font-size);
  font-weight: var(--wds-typography-body-md-font-weight);
  line-height: var(--wds-typography-body-md-line-height);
  letter-spacing: var(--wds-typography-body-md-letter-spacing);
}
@utility z-modal { z-index: var(--wds-layer-modal); }
@utility duration-fast { transition-duration: var(--wds-motion-duration-fast); }
```

Verified with the real Tailwind CLI: `bg-blue-600`, `p-4`, `rounded-lg`, `shadow-md`, `text-lg`, `font-bold` and others **don't compile**. Arbitrary values (`bg-[#123456]`) and bare-number utilities (`z-50`, `opacity-50`, `border-2`, `duration-300`) still do, because Tailwind accepts them without a theme. Lint has to catch those (08 §8.10).

```css
/* @pongpakbn/tailwind-config/brand-a.css — what a product imports (one line in its app.css) */
@import "tailwindcss";
@import "@pongpakbn/tokens/css/base.css";
@import "@pongpakbn/tokens/css/brand-a.css";
@import "@pongpakbn/tokens/css/locale-th.css";
@import "@pongpakbn/tokens/tailwind/theme.css";
@import "@pongpakbn/themes/css/preflight.css";
@import "@pongpakbn/themes/css/forced-colors.css";
@import "@pongpakbn/brand-a/fonts/fonts.css";
@source "../../node_modules/@pongpakbn/ui/dist";      /* let Tailwind see DS component classes */
/* the dark variant ships inside theme.css */
```

Usage in product code: `className="bg-surface-card text-text-primary p-inset-md rounded-container-md shadow-raised"`. Class names repeat the role word (`text-text-primary`, `border-border-subtle`). That's intentional: the mapping is mechanical and greppable, and a lint rule (`wds/color-utility-role`) blocks cross-role misuse such as `bg-text-primary`.

**shadcn/ui compatibility.** shadcn components expect `--background`, `--primary` and similar names. `@pongpakbn/ui` aliases them once so upstream components drop in unchanged:

```css
@layer wds.tokens {
  :root, [data-brand] {
    --background: var(--wds-color-background-canvas);
    --foreground: var(--wds-color-text-primary);
    --card: var(--wds-color-surface-card);
    --card-foreground: var(--wds-color-text-primary);
    --popover: var(--wds-color-surface-overlay);
    --primary: var(--wds-color-action-primary-default);
    --primary-foreground: var(--wds-color-action-primary-foreground);
    --secondary: var(--wds-color-action-secondary-default);
    --muted: var(--wds-color-background-subtle);
    --muted-foreground: var(--wds-color-text-secondary);
    --destructive: var(--wds-color-action-danger-default);
    --border: var(--wds-color-border-default);
    --input: var(--wds-color-control-border);
    --ring: var(--wds-color-focus-ring);
    --radius: var(--wds-radius-control-md);
  }
}
```

## 4.4 Runtime: `data-*` attributes and ThemeProvider

```tsx
// @pongpakbn/themes — public API (contract; implementation in Phase 1)
export type Brand = 'default' | 'brand-a' | 'brand-b' | (string & {});
export type ModePreference = 'light' | 'dark' | 'system';
export type ResolvedMode = 'light' | 'dark';

export interface ThemeProviderProps {
  brand: Brand;                          // usually fixed per app
  defaultMode?: ModePreference;          // default 'system'
  density?: 'comfortable' | 'compact';   // default 'comfortable'
  contrast?: 'standard' | 'more' | 'system';
  storageKey?: string;                   // default 'wds-theme' (cookie + localStorage)
  children: React.ReactNode;
}

export function useTheme(): {
  brand: Brand;
  mode: ModePreference;          // what the user chose
  resolvedMode: ResolvedMode;    // what's painted
  setMode(m: ModePreference): void;
  density: 'comfortable' | 'compact';
  setDensity(d: 'comfortable' | 'compact'): void;
  contrast: 'standard' | 'more';
};
```

**System color-scheme preference:** the user's *preference* (`system`) is stored, but the DOM always gets the *resolved* value (`light`/`dark`), so CSS only handles two states. A `matchMedia('(prefers-color-scheme: dark)')` listener updates `data-theme` live while the preference is `system`.

## 4.5 Preventing a flash of the wrong theme

Three layers of defense:

1. **Server knows the brand.** Each app renders `<html data-brand="brand-a">` statically.
2. **Server knows the mode if possible.** The preference is mirrored to a `wds-theme` cookie, so SSR/RSC renders the right `data-theme` on first byte.
3. **A blocking inline script** runs before first paint for static or cached HTML:

```html
<!doctype html>
<html lang="th" data-brand="brand-a" data-theme="light" suppressHydrationWarning>
<head>
  <meta name="color-scheme" content="light dark" />
  <script>
  /* @pongpakbn/themes/theme-script — inlined, ~600 bytes minified, no imports */
  (function () {
    try {
      var d = document.documentElement;
      var m = (document.cookie.match(/(?:^|; )wds-theme=([^;]+)/) || [])[1]
           || localStorage.getItem('wds-theme') || 'system';
      if (m === 'system') m = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      d.setAttribute('data-theme', m);
      var c = localStorage.getItem('wds-contrast');
      if (c === 'more' || (c !== 'standard' && matchMedia('(prefers-contrast: more)').matches)) d.setAttribute('data-contrast', 'more');
      var den = localStorage.getItem('wds-density'); if (den) d.setAttribute('data-density', den);
    } catch (e) { /* storage blocked: keep server attributes */ }
  })();
  </script>
  <link rel="preload" href="/fonts/ibm-plex-sans-thai-400.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/app.css" />
</head>
```

Also: theme transitions are disabled during the switch (a `data-theme-switching` attribute sets `transition: none` for one frame), so colors don't animate across the whole page.

## 4.6 Reduced motion

| Layer | Behavior |
|---|---|
| Tokens | Under `prefers-reduced-motion: reduce` (or `data-motion="reduce"`), every `motion.duration.*` except `deliberate` becomes `0ms` (see CSS above). Components that only use duration tokens comply automatically. |
| Components | Movement (slide, scale, parallax) is wrapped in Tailwind `motion-safe:`. Under reduce, Drawer and Modal **fade** instead of sliding, Skeleton shimmer becomes a static tint, Progress (indeterminate) becomes a slow opacity pulse, and Toast appears without a slide. |
| Hooks | `useReducedMotion()` is for JS-driven animation (charts, carousels). Chart enter animations are disabled. |
| User override | `data-motion="full"` lets a user opt back in from in-app settings. `"reduce"` forces reduced motion even if the OS doesn't ask. |

## 4.7 High contrast

| Mode | Trigger | Implementation |
|---|---|---|
| **Increased contrast** | `prefers-contrast: more` (via theme script) or user toggle → `data-contrast="more"` | Token overlay files `contrast-more.{light,dark}.tokens.json` raise text.secondary and muted to ≥7:1, border.default and control.border to ≥4.5:1, focus width to 3px, and drop translucent state layers in favor of solid ones. Contrast pairs re-run with `min × 1.5` targets (AAA-ish) for this overlay. |
| **Forced colors** (Windows High Contrast) | `@media (forced-colors: active)` | `@pongpakbn/themes/css/forced-colors.css`: components keep **transparent borders** (`border: 1px solid transparent`) so system colors make them visible. Focus uses `outline` (not box-shadow, which forced colors strip). Selected states use `Highlight`/`HighlightText`. Icons use `currentColor`. `forced-color-adjust: none` is allowed only on charts and swatches, with a documented reason. |

```css
@media (forced-colors: active) {
  .wds-focus-ring:focus-visible { outline: 2px solid CanvasText; outline-offset: 2px; box-shadow: none; }
  [data-wds-selected="true"]     { background: Highlight; color: HighlightText; }
  .wds-control                   { border-color: ButtonText; }
  [aria-disabled="true"]         { color: GrayText; border-color: GrayText; }
}
```

## 4.8 Validating contrast across every theme combination

Contrast is a **CI gate**, not a review comment.

1. `tools/token-lint/contrast-pairs.json` declares every foreground/background pair that occurs in components, with its WCAG minimum (4.5 text, 3 non-text).
2. `validate.mjs` resolves every brand × mode cell, composites translucent foregrounds over their background, computes WCAG 2.x ratios, and **fails the build** on any miss. It also emits the matrix as Markdown for PR comments.
3. Adding a semantic color token without pairs is blocked in review (PR template checkbox, and a token-lint warning for colors that appear in no pair).
4. Rendered verification: axe `color-contrast` runs on every Storybook story × theme (catches composition bugs the token matrix can't see, like text on an image).
5. APCA scores are reported alongside WCAG for information. WCAG 2.x stays the pass/fail standard until WCAG 3 is final.

Current result (working prototype, this repo):

```text
$ node tools/token-lint/validate.mjs
token-lint: 4 brands × 2 modes = 8 themes
tokens per theme: 253 primitive, 181 semantic, 30 component
contrast: 672 checks, 0 failing
✔ all token checks passed

# Negative test: remove brand-a/theme.light.tokens.json
error [brand-a/light] contrast 3.74:1 < 4.5:1  color.action.primary.foreground (#ffffff) on color.action.primary.default (#0d9488)
```


> **Runtime API (as built):** `<ThemeProvider density contrast>` sets `data-density` and `data-contrast` on `<html>`; `useTheme()` exposes `density`, `setDensity`, `contrast` (`standard | more | system`), `setContrast` and `resolvedContrast`. Choices persist in the `wds-density` and `wds-contrast` cookies, `readTheme` reads them on the server, and `ThemeScript` resolves `system` contrast from `prefers-contrast: more` before first paint. `<ThemeScope density contrast>` applies either to one region.
