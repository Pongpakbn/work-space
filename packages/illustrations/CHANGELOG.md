# @pongpakbn/illustrations

## 0.24.0

No changes in this release.

## 0.23.2

No changes in this release.

## 0.23.1

No changes in this release.

## 0.23.0

No changes in this release.

## 0.22.0

No changes in this release.

## 0.21.0

No changes in this release.

## 0.20.0

No changes in this release.

## 0.19.0

No changes in this release.

## 0.18.0

No changes in this release.

## 0.17.2

No changes in this release.

## 0.17.1

No changes in this release.

## 0.17.0

### Minor Changes

- e7ab21e: Central Workspace Platform hardening, accessibility/UX fixes, and standards tooling:

  - `@pongpakbn/auth`: enforce `config.access` in `/auth/token`, guard malformed JWT decoding, merge safe default `publicPaths` (`/auth`, `/wds-workspace.json`, `/api/health`), export `createAuthRouteHandler` catch-all helper, add hub token refresh, and fix form/dialog validation & error handling.
  - `@pongpakbn/ui`: fix P0/P1 crashes and accessibility issues across `AmountInput`, `Calendar`/`DatePicker`, `Textarea`/`Select`, `Combobox`, `CommandPalette`, `DataTable`, `Slider`, `Checkbox`/`Radio`/`Switch`, `Navigation`/`SidebarFrame`, `ActionMenu`, `FileDropzone`, `Toast`, `Chart`, `Progress`/`UsageMeter`, `Tooltip`, and `Button`.
  - `@pongpakbn/tokens`: add `@pongpakbn/tokens/preset/mono.css` single entrypoint, fix WCAG 1.4.11 secondary button border contrast, and scope density/contrast/lang resets.
  - `@pongpakbn/themes`, `@pongpakbn/icons`, `@pongpakbn/illustrations`, `@pongpakbn/cat-avatars`: harden `themeScript`/`cookieGetter`/`ThemeScope`, fix `aria-label` passthrough and `[data-motion="reduce"]`, and add `/* @__PURE__ */` tree-shaking annotations.
  - `@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`: fix `cva()`/`tv()` traversal and `no-outline-none` multi-arg `cn()`, and add `no-custom-auth`, `no-emoji`, and `no-deep-import`.

## 0.16.0

### Minor Changes

- 438c9b2: Add `@pongpakbn/auth` for Workspace SSO: PKCE/OAuth core helpers, redirect allow-lists, cookie and error mapping, JWT verification with a cached JWKS, a composable Next.js proxy with route handlers, hub allow-list and session helpers, browser token helpers, Thai and English copy, and mono-brand auth forms and account controls.

  Sign-in screens are only the form: no header, navigation, language switch or theme toggle (`showLanguage` is removed). They always render in the mono brand (`AuthLayout`, plus `useAuthScope` for portalled dialogs) and follow the page's light or dark mode. Import `@pongpakbn/auth/styles.css` after `@pongpakbn/ui/styles.css` so Tailwind generates the screens' classes. Callback verifies the access token and the ID token separately (same subject); a provider outage answers 503 and keeps the session; sign-out refreshes an expired token before revoking and reports a failed revoke instead of clearing cookies.

  `LoginForm` is sign-in only: the forgot-password link and the sign-up footer are gone, and so are the `forgotHref` and `registerHref` props and their copy (`auth.signIn.forgot`, `auth.signIn.noAccount`, `auth.signIn.registerLink`). Accounts and password resets are handled inside the Workspace. Card screens draw a faint two-cat background behind the form (`unauthorized` on the left, the new `cat-yarn` on the right; decorative, `aria-hidden`), styled by `@pongpakbn/auth/styles.css`, so `@pongpakbn/auth` now depends on `@pongpakbn/illustrations`.

  The sign-in card is wider (`--wds-auth-card-width`, 30rem instead of 25rem). `AuthLayout` and `AuthI18nProvider` now default to English (`lang="en"`); pass `lang="th"` for Thai. `LoginForm` takes an optional `mascotSrc` (`AuthCard perchSrc`): a decorative mascot image clinging to the card's top-right corner.

  `@pongpakbn/illustrations` adds `cat-yarn` (`CatYarnIllustration`): the cat lying on its back, batting a ball of yarn.

## 0.15.1

No changes in this release.

## 0.15.0

### Minor Changes

- 551d88e: Add six cat profile avatars, three wide backgrounds with clear central content areas, and four tapered decorative spot illustrations. All assets use currentColor and work in light and dark themes.
- b8ec4ab: The product categories `riphsa` and `vaultessed` are gone: their eight drawings are now one shared category,
  `activities`, with neutral titles and "use when" text. Three were renamed to match: `BillsDueIllustration` is now
  `DateAheadIllustration`, `StatementImportIllustration` is now `PaperworkIllustration`, and `OverBudgetIllustration` is
  now `OverLimitIllustration` (same drawings; the `svg/` files are renamed the same way). `ConversationIllustration`,
  `CatReadingIllustration`, `ReviewDueIllustration`, `ListeningIllustration` and `SavingsIllustration` keep their names.

## 0.14.0

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

### Minor Changes

- 4a8d5e6: Add the selected Cat waking up loading illustration with gentle head and tail motion, crisp eyelid poses, play/pause controls, and reduced-motion support. Provide a direct waking-cat import and an optional decorative indicator slot in LoadingState while preserving its delay, skeleton behavior, and live announcements.

## 0.10.0

### Minor Changes

- 4c5bc02: The set now stars our own white cat instead of people, and grows to 33 illustrations that cover every page-level state (see
  docs 12.7 for which one to use where and 12.8 for display rules).

  - Same names, new drawings, so apps pick them up with no code change: `empty-box`, `no-results`, `not-found`, `error`,
    `offline`, `done`, `conversation`, `savings`, `avatar` and the `cat` mascot.
  - Error codes: `unauthorized` (401), `forbidden` (403), `too-many-requests` (429), `maintenance` (503), `timeout` (504).
  - Empty and system states: `no-notifications`, `empty-trash`, `no-chart-data`, `upload`, `coming-soon`, `loading`,
    `welcome`, `synced`, `update-available`, `cat-sit`, `cat-waking`.
  - App moments: `cat-reading`, `review-due` and `listening` (riphsa); `bills-due`, `statement-import` and `over-budget`
    (vaultessed).
  - Every generated component is marked `/* @__PURE__ */`, so a bundler keeps only the illustrations an app imports (one
    illustration is about 30 KB minified instead of the whole set).
  - Every catalog entry now has a `category` (`empty`, `errors`, `system`, `riphsa`, `vaultessed`, `character`, `decoration`),
    exported as `illustrationCategories` and `IllustrationCategory`, so galleries and docs can group the set. The Workspace
    gallery's "All illustrations" section is grouped this way.

## 0.9.0

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

### Minor Changes

- e84d5bc: New `@pongpakbn/illustrations`: 11 hand-drawn illustrations in the Notionaly style (empty box, no results, not found, error, offline, done, conversation, savings, avatar, cat, doodles) as React components (`EmptyBoxIllustration`, …). One ink in `currentColor`, decorative by default (`label` gives an accessible name), sized to their container.

  `EmptyState` and `ErrorState` take an `illustration`, shown instead of the icon on page-level states. Illustrations use the primary text colour, and the muted text colour in dark mode (`.wds-illustration` in `styles.css`).
