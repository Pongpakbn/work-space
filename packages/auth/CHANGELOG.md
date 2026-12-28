# @pongpakbn/auth

## 0.19.11

### Patch Changes

- Updated dependencies [6355f82]
- Updated dependencies [d583828]
  - @pongpakbn/ui@0.24.0
  - @pongpakbn/icons@0.24.0
  - @pongpakbn/illustrations@0.24.0
  - @pongpakbn/themes@0.24.0

## 0.19.10

### Patch Changes

- Updated dependencies [1ea690f]
  - @pongpakbn/ui@0.23.2
  - @pongpakbn/icons@0.23.2
  - @pongpakbn/illustrations@0.23.2
  - @pongpakbn/themes@0.23.2

## 0.19.9

### Patch Changes

- Updated dependencies [81efa60]
  - @pongpakbn/ui@0.23.1
  - @pongpakbn/icons@0.23.1
  - @pongpakbn/illustrations@0.23.1
  - @pongpakbn/themes@0.23.1

## 0.19.8

### Patch Changes

- Updated dependencies [c9297ce]
- Updated dependencies [c9297ce]
  - @pongpakbn/ui@0.23.0
  - @pongpakbn/icons@0.23.0
  - @pongpakbn/illustrations@0.23.0
  - @pongpakbn/themes@0.23.0

## 0.19.7

### Patch Changes

- @pongpakbn/ui@0.22.0
  - @pongpakbn/icons@0.22.0
  - @pongpakbn/illustrations@0.22.0
  - @pongpakbn/themes@0.22.0

## 0.19.6

### Patch Changes

- Updated dependencies [da6c82f]
- Updated dependencies [423a11d]
  - @pongpakbn/ui@0.21.0
  - @pongpakbn/icons@0.21.0
  - @pongpakbn/illustrations@0.21.0
  - @pongpakbn/themes@0.21.0

## 0.19.5

### Patch Changes

- Updated dependencies [4f88261]
  - @pongpakbn/ui@0.20.0
  - @pongpakbn/icons@0.20.0
  - @pongpakbn/illustrations@0.20.0
  - @pongpakbn/themes@0.20.0

## 0.19.4

### Patch Changes

- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
- Updated dependencies [5306173]
  - @pongpakbn/icons@0.19.0
  - @pongpakbn/ui@0.19.0
  - @pongpakbn/illustrations@0.19.0
  - @pongpakbn/themes@0.19.0

## 0.19.3

### Patch Changes

- 6e78499: Consolidate to a single ReUI-based design system (`default` brand with Zinc light/dark surfaces, neutral primary/interactive states, and violet/emerald/amber/red bordered-tint status badges), remove the `mono` brand, remove the sidebar left indicator bar, add Cmd/Ctrl+B sidebar toggle, add borderless light/dark Progress and UsageMeter tracks, and add ReUI Badge (`dot`, `outline`, `xs`, `shape`), Alert (`outline`), and Button (`xs`) variants.
- Updated dependencies [6e78499]
  - @pongpakbn/ui@0.18.0
  - @pongpakbn/themes@0.18.0
  - @pongpakbn/icons@0.18.0
  - @pongpakbn/illustrations@0.18.0

## 0.19.2

### Patch Changes

- Updated dependencies [fbb3a74]
  - @pongpakbn/ui@0.17.2
  - @pongpakbn/icons@0.17.2
  - @pongpakbn/illustrations@0.17.2
  - @pongpakbn/themes@0.17.2

## 0.19.1

### Patch Changes

- Updated dependencies [b677a31]
- Updated dependencies [6ab2399]
  - @pongpakbn/ui@0.17.1
  - @pongpakbn/icons@0.17.1
  - @pongpakbn/illustrations@0.17.1
  - @pongpakbn/themes@0.17.1

## 0.19.0

### Minor Changes

- e7ab21e: Central Workspace Platform hardening, accessibility/UX fixes, and standards tooling:

  - `@pongpakbn/auth`: enforce `config.access` in `/auth/token`, guard malformed JWT decoding, merge safe default `publicPaths` (`/auth`, `/wds-workspace.json`, `/api/health`), export `createAuthRouteHandler` catch-all helper, add hub token refresh, and fix form/dialog validation & error handling.
  - `@pongpakbn/ui`: fix P0/P1 crashes and accessibility issues across `AmountInput`, `Calendar`/`DatePicker`, `Textarea`/`Select`, `Combobox`, `CommandPalette`, `DataTable`, `Slider`, `Checkbox`/`Radio`/`Switch`, `Navigation`/`SidebarFrame`, `ActionMenu`, `FileDropzone`, `Toast`, `Chart`, `Progress`/`UsageMeter`, `Tooltip`, and `Button`.
  - `@pongpakbn/tokens`: add `@pongpakbn/tokens/preset/mono.css` single entrypoint, fix WCAG 1.4.11 secondary button border contrast, and scope density/contrast/lang resets.
  - `@pongpakbn/themes`, `@pongpakbn/icons`, `@pongpakbn/illustrations`, `@pongpakbn/cat-avatars`: harden `themeScript`/`cookieGetter`/`ThemeScope`, fix `aria-label` passthrough and `[data-motion="reduce"]`, and add `/* @__PURE__ */` tree-shaking annotations.
  - `@pongpakbn/eslint-plugin`, `@pongpakbn/stylelint-config`: fix `cva()`/`tv()` traversal and `no-outline-none` multi-arg `cn()`, and add `no-custom-auth`, `no-emoji`, and `no-deep-import`.

### Patch Changes

- Updated dependencies [e7ab21e]
- Updated dependencies [e13ce71]
  - @pongpakbn/ui@0.17.0
  - @pongpakbn/themes@0.17.0
  - @pongpakbn/icons@0.17.0
  - @pongpakbn/illustrations@0.17.0

## 0.18.1

### Patch Changes

- bc8cf6b: Fix being signed out, and then unable to sign in, when a second tab opens the same project. Requests that carry the same refresh token now share one refresh instead of each spending it (the provider treats a second use as theft and ends the session), and a refused refresh no longer clears the cookies a parallel request has just rotated. Each login attempt now keeps its own transaction cookie, so two tabs signing in at once no longer overwrite each other's state and fail the callback with `error=session`.

## 0.18.0

### Minor Changes

- b6a4533: Remove the "initials" choice from the avatar picker (`AvatarGrid`, `ProfileDialog`, `AccountPage`). The picker now offers only the cats, and someone without a cat starts with none selected. `AVATAR_INITIALS` and the `initialsLabel` / `initialsMark` props are gone.

## 0.17.2

### Patch Changes

- f3be475: Fix `AccountMenu` crashing with "Primitive.div failed to slot" when the menu opened with an account link; the item now navigates through `onSelect`.

## 0.17.1

### Patch Changes

- f59fd31: `ProfileDialog` starts from the current profile each time the parent opens it, not only when Radix asks to open.

## 0.17.0

### Minor Changes

- 0567b66: Add `ProfileDialog` (display name, cat avatar, link to change the password in the Workspace) and `saveProfile`. The hub profile endpoint now also accepts `displayName`. `AvatarPickerDialog` is replaced by `ProfileDialog`; the avatar choice is a card grid (`AvatarGrid`).

## 0.16.1

### Patch Changes

- 326264b: saveAvatar posts to the hub's /api/profile/ with the trailing slash. The Workspace redirects /api/profile, and a cross-origin preflight cannot follow a redirect, so the picture could not be saved from a project.

## 0.16.0

### Minor Changes

- dd00b03: Change the profile picture from inside a project. Supabase does not let a project's OAuth token edit the account, so the project sends its token to the Workspace (`POST /api/profile`, CORS limited to registered project origins) and the Workspace saves the avatar for the token's owner: `handleAvatarRequest` in `@pongpakbn/auth/hub`, `saveAvatar` in `@pongpakbn/auth/browser`, and an `AvatarPickerDialog` to choose the cat. The project token route also accepts `?refresh=1` to swap in a fresh token so the new picture shows at once.

## 0.15.1

### Patch Changes

- 81e46d2: Fix the password field showing two "show password" buttons in Edge: the browser's own reveal button is hidden, the field's own button stays.
- faf3224: The project token and session routes now include the avatar id the person chose on the Workspace account page, so a project can show the same picture in its account menu.

## 0.15.0

### Minor Changes

- 438c9b2: Add `@pongpakbn/auth` for Workspace SSO: PKCE/OAuth core helpers, redirect allow-lists, cookie and error mapping, JWT verification with a cached JWKS, a composable Next.js proxy with route handlers, hub allow-list and session helpers, browser token helpers, Thai and English copy, and mono-brand auth forms and account controls.

  Sign-in screens are only the form: no header, navigation, language switch or theme toggle (`showLanguage` is removed). They always render in the mono brand (`AuthLayout`, plus `useAuthScope` for portalled dialogs) and follow the page's light or dark mode. Import `@pongpakbn/auth/styles.css` after `@pongpakbn/ui/styles.css` so Tailwind generates the screens' classes. Callback verifies the access token and the ID token separately (same subject); a provider outage answers 503 and keeps the session; sign-out refreshes an expired token before revoking and reports a failed revoke instead of clearing cookies.

  `LoginForm` is sign-in only: the forgot-password link and the sign-up footer are gone, and so are the `forgotHref` and `registerHref` props and their copy (`auth.signIn.forgot`, `auth.signIn.noAccount`, `auth.signIn.registerLink`). Accounts and password resets are handled inside the Workspace. Card screens draw a faint two-cat background behind the form (`unauthorized` on the left, the new `cat-yarn` on the right; decorative, `aria-hidden`), styled by `@pongpakbn/auth/styles.css`, so `@pongpakbn/auth` now depends on `@pongpakbn/illustrations`.

  The sign-in card is wider (`--wds-auth-card-width`, 30rem instead of 25rem). `AuthLayout` and `AuthI18nProvider` now default to English (`lang="en"`); pass `lang="th"` for Thai. `LoginForm` takes an optional `mascotSrc` (`AuthCard perchSrc`): a decorative mascot image clinging to the card's top-right corner.

  `@pongpakbn/illustrations` adds `cat-yarn` (`CatYarnIllustration`): the cat lying on its back, batting a ball of yarn.

### Patch Changes

- Updated dependencies [438c9b2]
  - @pongpakbn/illustrations@0.16.0
  - @pongpakbn/icons@0.16.0
  - @pongpakbn/themes@0.16.0
  - @pongpakbn/ui@0.16.0
