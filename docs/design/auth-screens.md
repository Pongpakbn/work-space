# Auth screens: design spec (Workspace sign-in, SSO)

> **Status (2026-12-19):** this document was written for the removed `mono` brand. The system now has one brand, `default` (ReUI Zinc, see 08 section 8.14), so "mono" below means the neutral look of `default`. Hex values in brackets and the "mono rule" notes were measured on `mono` and must be re-checked against `default` before use.

Status: **design spec, ready to build** (4 Dec 2026). Covers Designer tasks G1 to G5 in
[13-auth-sso.md §13.16](../architecture/13-auth-sso.md#1316-tasks). Developer task D4 builds the components in
`@pongpakbn/auth/ui` from this file; D6 wires them into `apps/workspace`. G6 (Storybook review) comes after D4.

Plan defaults used for open decisions (13.15): sign in with **username only**, **public registration**, sign-out =
**all devices**, hub pages stay public.

Related files:
- Static mockups: [auth-mockups/index.html](auth-mockups/index.html) (token-driven, open in a browser from this repo)
- Icon proposals: [auth-icons/log-in.svg](auth-icons/log-in.svg), [auth-icons/shield-check.svg](auth-icons/shield-check.svg)

---

## 0. Decisions in one list

1. **One frame for every auth screen**: `AuthLayout` (the form, centred, nothing else) + `AuthCard` (title, description,
   optional project context, body, footer). Every screen below is a body. **Revised 4 Dec 2026:** no page header, no
   navigation, no language switch and no dark-mode toggle on auth screens: a sign-in page is only its form. The language
   is the one chosen earlier (cookie) or the browser's `Accept-Language` (Thai when neither is th or en); light or dark
   follows the page. The header wireframes and `LanguageSwitch` notes below are superseded by this.
2. **Mobile first**: below `sm` (640px) the card has no border and no shadow; it is the page. From `sm` up it is a
   bordered, elevated card, centered, max width `--wds-auth-card-width` (30rem, set in `@pongpakbn/auth/styles.css`;
   widened from 25rem on 5 Dec 2026 so the form is not cramped).
3. **Mono everywhere on the hub**: auth routes render inside `data-brand="default"`. Light and dark follow the user's
   theme. No colour comes from anywhere but semantic tokens; red and amber appear only for danger and warning (mono's
   approved exception), success and info stay neutral and carry meaning with icon + text.
4. **Project context**: when a sign-in starts from a project, the card shows a `ProjectContext` row ("to continue to
   RiPhSa" with that project's logo). This is the one visual hint that this is SSO, not a per-app login.
5. **No toasts on auth screens.** Every message is inline (Alert or field error), announced once. vaultessed showed
   both a toast and an inline message; that double announcement goes away. The account page may use one success toast.
6. **Primary action is 48px tall** (`Button size="lg" fullWidth`) at every width.
7. **Raw server text is never shown.** vaultessed's fallback `เกิดข้อผิดพลาด: ${message}` becomes a generic message
   plus a copyable error ID (07 §7.10.5).
8. **Sign out always says its scope**: the label is "Sign out on all devices" everywhere (13.14 risk row).
9. **AccountMenu adopts the host project's brand.** It uses semantic tokens only, so it is mono on the hub and
   the project's own brand (`default`, `mono`, ...) inside a project. It is the only auth piece not forced to mono.
10. Two new icons: `log-in` and `shield-check` (§8). No emoji anywhere.
11. **Sign-in only (5 Dec 2026).** `LoginForm` has no forgot-password link and no sign-up footer: creating accounts and
    resetting passwords are handled inside the Workspace, not on the shared sign-in screen. The `RegisterForm` and
    `ForgotPasswordForm` components and the hub's `/register` and `/forgot-password` routes still exist; nothing on the
    sign-in screen links to them. The wireframes, §3.1 rows and §7.2 keys that show those links are superseded.
12. **Two-cat background (5 Dec 2026).** Card screens (`AuthLayout width="card"`) draw `AuthBackdrop` behind the card:
    `unauthorized` (the cat reaching for the door handle) at the bottom left, so the door stands next to the card, and
    `cat-yarn` (the cat on its back with a ball of yarn) at the bottom right. Each is cropped to its ink, 12% opacity
    (10% below `md`), `aria-hidden`, no pointer input, behind the opaque card; heights 52vh and 32vh from `md`, 15vh
    and 10vh below. Placement lives in `@pongpakbn/auth/styles.css` (`.wds-auth-backdrop`). The account page (`width="page"`)
    has none. This is the one agreed exception to "one illustration per screen, never cropped" (12-illustrations 12.8).
13. **English on the Workspace (5 Dec 2026).** The hub renders every auth and account screen in English, like the rest
    of the Workspace (`readAuthLang` returns `en`; no cookie or `Accept-Language` lookup). `AuthLayout` and
    `AuthI18nProvider` default to `en`; the Thai copy stays in the package for a project that passes `lang="th"`. This
    supersedes the language rule in decision 1.
14. **Mascot on the sign-in card (5 Dec 2026).** `LoginForm mascotSrc` (`AuthCard perchSrc`) puts a cat on the card's
    top-right corner: head above the top edge, front paws hanging over it. The Workspace passes its own icon cat
    (`apps/workspace/public/logos/workspace-perch.webp`, drawn with Codex from `workspace.webp`, transparent, in the
    icon's colours). The art's chest line sits at 84.5% of its width from the top; `.wds-auth-perch` in
    `@pongpakbn/auth/styles.css` puts that line on the card border (7rem wide from `md`, 5.5rem below, with room added
    above the card on phones). Decorative: empty `alt`, no pointer input. Without `mascotSrc` the card is unchanged.

---

## 1. Foundations used

All values below are existing tokens. Values in brackets are the mono resolved values, for reference only; never
hard-code them.

### 1.1 Colour (semantic tokens only)

| Use | Token | Mono light | Mono dark |
|---|---|---|---|
| Page background | `color.background.canvas` | white | `#0f1011` |
| Card surface | `--wds-card-background` (= `surface.card`) | white | `#161719` |
| Card border, shadow | `--wds-card-border`, `--wds-card-elevation` | | |
| Title, body text | `text.primary` | `#161719` | `#f7f8f8` |
| Description, hints | `text.secondary` | `#525252` | `#d4d4d4` |
| Footer caption, timestamps | `text.muted` (only on canvas/card, see 9.4) | `#737373` | `#a3a3a3` |
| Links | `text.link` / `text.link-hover`, **always underlined** in mono | ink | ink |
| Inputs | `control.*` via `Input` | | |
| Primary button | `--wds-button-primary-*` via `Button` | black on white | white on black |
| Errors | `feedback.danger.*` via `Alert tone="danger"` and `Field error` | red | red |
| Warnings (service down, third-party consent) | `feedback.warning.*` via `Alert tone="warning"` | amber | amber |
| Success, info notices | `feedback.success.*`, `feedback.info.*` via `Alert` | neutral | neutral |
| Focus ring | `focus.ring`, `focus.ring-offset` via `wds-focus-ring` | | |
| Avatar initials (AccountMenu) | `action.primary.subtle` bg, `action.primary.subtle-foreground` text | | |
| Logo tile in dark mode | `surface.inverse` behind the logo (same as `ProjectMark`) | | |

### 1.2 Type

| Element | Token (utility) | Notes |
|---|---|---|
| Wordmark "Workspace" | `typography.heading.sm` | `lang="en"` inside Thai UI, `white-space: nowrap` |
| Card title (`h1`) | `typography.heading.lg` (24px) mobile and desktop | `text-wrap: balance` |
| Description | `typography.body.md` (16px) | Thai body never below 16px (07 §7.3) |
| Labels | `typography.label.md` via `Field` | |
| Hints, field errors | `typography.caption` via `Field` | Thai line-height 1.5 from `:lang(th)` overlay |
| Footer links | `typography.body.sm` (14px) | Thai secondary minimum 14px |
| Buttons | `--wds-button-label-lg-*` | |

Thai line-height and letter-spacing come from `locale-th.css` automatically through `<html lang="th">`.

### 1.3 Space, size, radius

| Use | Token |
|---|---|
| Page gutter | `space.layout.gutter` (16px) mobile, `space.layout.gutter-wide` (32px) from `md` |
| Card padding | `--wds-card-padding-lg` (24px) mobile and `sm`; `space.inset.xl` (32px) from `md` |
| Gap between card regions (header, body, footer) | `--wds-card-gap-lg` (24px) |
| Gap between fields | `space.stack.md` (16px) |
| Label to control | `space.stack.xs` (built into `Field`) |
| Card radius | `--wds-card-radius` |
| Card width | `max-width: var(--wds-size-dialog-sm)` (25rem) |
| Account page width | `max-width: var(--wds-size-container-prose)` (48rem) |
| Primary button height | `--wds-button-height-lg` (48px) |
| Touch targets | `size.touch-target` (44px) for icon buttons, menu trigger, language switch |
| Icons | `size.icon.sm` in captions, `size.icon.md` in buttons and menus, `size.icon.lg` in status headers |

### 1.4 Components reused from `@pongpakbn/ui`

`Card`, `Button` (`loading`, `loadingLabel`, `iconStart`, `fullWidth`), `IconButton`, `Field`, `Input` (`suffix`,
`invalid`), `Alert`, `Badge`, `SegmentedControl`, `DropdownMenu*`, `Modal*`, `SectionCard`, `List`/`ListItem`,
`LoadingState`, `ErrorState`, `Spinner`, `Tooltip`, `Toaster`/`toast` (account page only), `WdsProvider` (DS strings).
From `@pongpakbn/cat-avatars`: `CatAvatar`. From `@pongpakbn/icons`: see §8.

No new primitive is needed in `@pongpakbn/ui`. The pieces below are composites inside `@pongpakbn/auth/ui`.

---

## 2. Page frame and AuthCard (G1)

### 2.1 Anatomy

```text
AuthLayout  <div data-brand="default" data-theme=…>  min-height: 100svh; background: canvas
├─ <header>  (banner)
│   ├─ WorkspaceMark  logo tile 36px + "Workspace" wordmark; links to hub "/"
│   └─ end: LanguageSwitch (ไทย | English)  ·  DarkModeToggle (IconButton moon/sun, aria-pressed)
├─ <main id="main">
│   └─ AuthCard
│       ├─ [status icon]           optional: only on notice screens (check email, done, denied, error)
│       ├─ <h1> title
│       ├─ description             text.secondary
│       ├─ [ProjectContext]        optional: project logo 28px + "to continue to RiPhSa"
│       ├─ [form-level Alert]      optional: server error, service down, notice after redirect
│       ├─ body                    form or notice content
│       └─ footer                  centered links, text.secondary, body.sm
└─ <footer>  (contentinfo)  "One account for every Workspace project" caption, text.muted
```

### 2.2 Mobile (default, below 640px)

```text
┌──────────────────────────────────┐ 360
│ [cat] Workspace      ไทย|EN  (moon) │ header: 56px, gutter 16
│                                  │
│ เข้าสู่ระบบ                        │ h1 heading.lg
│ กรอกชื่อผู้ใช้และรหัสผ่านเพื่อเข้าใช้งาน │ body.md secondary
│ [R] เพื่อไปยัง RiPhSa              │ ProjectContext (optional)
│                                  │ 24
│ ชื่อผู้ใช้                          │
│ [ เช่น max.b                   ] │ Input md (40px), touch area 44
│                                  │ 16
│ รหัสผ่าน            ลืมรหัสผ่าน?   │ label row: label start, link end
│ [ ••••••••               (eye) ] │ Input + reveal IconButton
│                                  │ 24
│ [        เข้าสู่ระบบ           ] │ Button lg 48px, full width
│                                  │ 24
│   ยังไม่มีบัญชี? สมัครสมาชิก        │ footer, centered
│                                  │
│ บัญชีเดียวใช้ได้ทุกโปรเจกต์ใน Workspace │ page footer caption
└──────────────────────────────────┘
```

- Card: `Card variant="outlined"` with border and background **removed below `sm`** (`max-sm:border-0
  max-sm:bg-transparent max-sm:shadow-none max-sm:p-0`), so the form sits on the canvas.
- Content starts right under the header (no vertical centering on phones; the keyboard would push it around).
- Footer links wrap; never truncate (07 §7.4).
- At 320px width and 400% zoom everything reflows in one column; the label row (password + forgot link) wraps the
  link under the label.

### 2.3 Tablet and desktop (640px and up)

```text
┌──────────────────────────────────────────────────────────────────┐
│ [cat] Workspace                                    ไทย|EN   (moon) │ header, gutter-wide from md
│                                                                  │
│                  ┌────────────────────────────┐                  │
│                  │ เข้าสู่ระบบ                   │ 25rem max       │
│                  │ description                │ Card elevated   │
│                  │ [R] เพื่อไปยัง RiPhSa         │ padding 24 / 32 │
│                  │ fields …                   │                 │
│                  │ [ เข้าสู่ระบบ ]              │                 │
│                  │ ยังไม่มีบัญชี? สมัครสมาชิก      │                 │
│                  └────────────────────────────┘                  │
│                                                                  │
│           บัญชีเดียวใช้ได้ทุกโปรเจกต์ใน Workspace                      │
└──────────────────────────────────────────────────────────────────┘
```

- `Card variant="elevated"`, centered horizontally; vertically centered in the remaining height with
  `min-height: 100svh` grid (`grid-rows: auto 1fr auto`, card `place-self: center`), top/bottom padding
  `space.layout.section` so tall forms (register) scroll naturally.
- The mono light card is white on a white canvas: separation comes from `--wds-card-border` and
  `--wds-card-elevation` (mono rule: cards separate by border, not fill). In dark, `surface.card` `#161719` on canvas
  `#0f1011` separates by fill.

### 2.4 WorkspaceMark

- Image: `apps/workspace/public/logos/workspace.webp` (the selected Workspace cat), rendered at 36px inside a
  `rounded-control-md` tile, `alt=""` (the wordmark next to it is the text). Same tile treatment as `ProjectMark`:
  `bg-surface-card`, and `dark:bg-surface-inverse` so the black line art stays readable.
- The link wraps mark + wordmark, accessible name "Workspace", goes to the hub home `/`.
- The logo has small pink and green details. That is the brand asset and is allowed as an image; it is not a UI
  colour. Open item 11.1 asks whether a strict black-and-white export is wanted for mono.

### 2.5 ProjectContext

Shown when the request carries a registered `client_id` (from `auth-clients.generated.json`), never from free text.

```text
[logo 28px]  เพื่อไปยัง RiPhSa          body.sm, text.secondary; project name text.primary, nowrap, lang="en"
```

- Logo from the registration (`PROJECT_LOGOS`) with the same tile rules as `ProjectMark size="sm"`; fallback = the
  project's registry icon.
- Not a link (the user must not jump to the project before signing in).
- Third-party (non-registered) clients never get this row; they get the consent screen with a warning (§3.7).

### 2.6 LanguageSwitch and DarkModeToggle

- `LanguageSwitch`: `SegmentedControl size="sm"` with two options labelled in their own language: "ไทย" (`lang="th"`)
  and "English" (`lang="en"`); group label "ภาษา" / "Language" (visually hidden). Changing it keeps the route and the
  `next` / `authorization_id` query untouched and stores the choice (cookie `wds-lang`). Each option keeps a 44px hit
  area on touch. 07 §7.10.3 requires it on auth screens.
- `DarkModeToggle`: `IconButton` with `moon` icon (light mode) / `sun` icon (dark mode), label "โหมดมืด" / "Dark mode",
  `pressed` = dark is on. Default follows the hub theme cookie, else `prefers-color-scheme`. Optional for D6 if the hub
  theme switcher already covers it.

### 2.7 AuthCard props (for D4)

```ts
type AuthCardProps = {
  title: string;
  description?: ReactNode;
  status?: 'mail' | 'success' | 'denied' | 'error' | 'consent' | 'progress'; // icon above the title, §8
  project?: { name: string; logoSrc?: string; icon?: IconName };            // ProjectContext
  alert?: ReactNode;          // form-level Alert slot, rendered above the body; receives focus when it changes
  footer?: ReactNode;
  children: ReactNode;
};
```

Status icon block: 48px circle `bg-background-subtle` (neutral in every theme), icon `size.icon.lg`,
`text-text-primary`; for `error` and `denied` the icon colour is `feedback.danger.icon`. Always `aria-hidden`; the
title says it.

---

## 3. Screens (G2)

Every screen uses `AuthLayout` + `AuthCard`. Copy keys refer to §7. "Loading" means the user's action is in flight;
"disabled" means the screen cannot be used right now (service down, missing data), not a greyed-out button waiting
for input.

**Shared state rules (apply to every form below)**

| State | Rule |
|---|---|
| Default | All fields empty and enabled. Submit always enabled (never disabled just because fields are empty: a disabled button gives no reason). No autofocus (keeps the screen-reader reading order; avoids popping the phone keyboard). |
| Loading | `Button loading loadingLabel=…`: keeps width, shows spinner, `aria-busy`, announces the loading label once. The whole form is inside `<fieldset disabled>` so fields cannot change mid-request. Links in the footer stay active. |
| Error, field | On submit (and on blur for format only): `Field error` under the field (icon + text + red border), `aria-invalid`, linked by `aria-describedby`. Forms with 3 or more fields also show an error summary `Alert tone="danger"` at the top listing each error as a link to its field, and focus moves to the summary. Forms with 1 or 2 fields skip the summary and move focus to the first invalid field (its error is read with it). Errors stay until the next submit or the next valid blur. |
| Error, server | `Alert tone="danger" role="alert"` in the `alert` slot, focus moves to it (`tabIndex={-1}`). Mapped to a field error instead when it belongs to one field (username taken, wrong current password). Typed values are kept, except password fields, which are cleared after "incorrect username or password". |
| Disabled (service) | `Alert tone="warning"` with `auth.common.unavailable`, form inside `<fieldset disabled>`, submit disabled. Developer detail (missing env names) only in development builds, in a `<details>` under the alert. |

### 3.1 Login (`/login`, `LoginForm`)

| | |
|---|---|
| Title / description | `auth.login.title` / `auth.login.description` |
| Context | `ProjectContext` when `next` points into an OAuth authorization from a registered client |
| Fields | Username (`autocomplete="username"`, `autocapitalize="none"`, `spellcheck=false`, placeholder example). Password (`type="password"`, `autocomplete="current-password"`, reveal button §4.1, no placeholder). No forgot-password link (decision 11). |
| Primary | `auth.login.submit` (`Button size="lg" fullWidth iconStart={<LogInIcon/>}` optional) |
| Footer | None: no sign-up link (decision 11). |

| State | What the user sees |
|---|---|
| Default | As above. |
| Loading | `auth.login.submitting`. |
| Error: empty fields | `auth.login.usernameRequired` / `auth.login.passwordRequired`; focus first invalid. |
| Error: wrong credentials | Alert `auth.login.invalid` (same text for unknown username and wrong password); password field cleared; focus to the alert. |
| Error: email not confirmed | Alert `auth.login.emailNotConfirmed` with action link "Resend confirmation" (`auth.checkEmail.resend`) if D6 supports resend; else text only. |
| Error: rate limited | Alert `auth.login.rateLimited`; submit stays enabled. |
| Error: network | Alert `auth.common.network`. |
| Notice: arrived from a failed email link (`?error=callback`) | Alert tone `warning`, `auth.login.callbackFailed`, shown on load (static, not role=alert). |
| Notice: arrived after password reset or sign-out | Alert tone `success`: `auth.passwordChanged.title` or `auth.signedOut.title` (only when the hub redirects here instead of the dedicated screens). |
| Disabled | Service warning (shared rule). |
| Already signed in | Never shown: the server redirects to `next` (or through consent). |

### 3.2 Register (`/register`, `RegisterForm`)

| | |
|---|---|
| Title / description | `auth.register.title` / `auth.register.description` |
| Fields (order) | Username (hint `auth.register.usernameHint`), Display name (hint `auth.register.displayNameHint`), Email (`type="email"`, hint `auth.register.emailHint`), Password (`autocomplete="new-password"`, hint `auth.register.passwordHint`, reveal), Confirm password (`autocomplete="new-password"`, reveal). All required: one convention, the DS `Field required` marker "(จำเป็น)" / "(required)"; no bare asterisks (06 §6.9). |
| Primary | `auth.register.submit` |
| Footer | `auth.register.haveAccount` + `auth.register.signIn` (keeps `next`) |

| State | What the user sees |
|---|---|
| Default | As above. Hints visible under username, display name, email, password. |
| Loading | `auth.register.submitting`. |
| Error: validation | Error summary at top (5 fields) + inline errors; focus to the summary. Messages: `auth.register.username*`, `auth.register.displayName*`, `auth.register.emailInvalid`, `auth.common.passwordTooShort`, `auth.common.passwordMismatch`. When a field has an error, its hint is replaced by the error (vaultessed behaviour). |
| Error: username taken | Field error on username, `auth.register.usernameTaken`, focus to username. |
| Error: email registered | Field error on email, `auth.register.emailTaken`, with the sign-in link in the footer. |
| Error: weak password | Field error on password, `auth.common.passwordWeak`. |
| Success, confirmation needed | Replace the card with **Check your email** (3.3, variant `confirm`). |
| Success, signed in (confirmation off) | Continue to `next` through the signing-in interstitial (3.9) or the hub home. |
| Disabled | Service warning. |

### 3.3 Check your email (`CheckEmailNotice`)

Used after register (`variant="confirm"`) and after forgot password (`variant="reset"`).

| | |
|---|---|
| Status icon | `mail` |
| Title | `auth.checkEmail.title` |
| Body | confirm: `auth.checkEmail.confirmBody` with the email in `text.primary` + `font-weight: 600`, `overflow-wrap: anywhere`. reset: `auth.checkEmail.resetBody` + `auth.checkEmail.resetHint` (does not confirm that the account exists). |
| Secondary | `Button variant="secondary" fullWidth` `auth.checkEmail.resend` (needs D6 support; hide if not built) |
| Footer | confirm: `auth.checkEmail.confirmed` + `auth.common.signIn`. reset: `auth.common.backToLogin`. |

| State | What the user sees |
|---|---|
| Default | Body + resend button. Root of the body is `role="status"` so the change from form to notice is announced once. |
| Loading (resend) | Button `loading`, `auth.checkEmail.resending`. |
| Cooldown (after resend) | Button disabled with `auth.checkEmail.cooldown` (60 s countdown, updated every second visually, announced only at start and end). A success line `auth.checkEmail.resent` (`role="status"`). |
| Error | Inline `Alert tone="danger"` with the mapped message (rate limit, network). |

### 3.4 Forgot password (`/forgot-password`, `ForgotPasswordForm`)

| | |
|---|---|
| Title / description | `auth.forgot.title` / `auth.forgot.description` (says "email, not username": users only know their username) |
| Field | `auth.forgot.emailLabel`, `type="email"`, `autocomplete="email"`, placeholder `you@example.com` |
| Primary | `auth.forgot.submit` |
| Footer | `auth.common.backToLogin` |

| State | What the user sees |
|---|---|
| Default / Loading | As shared rules; loading label `auth.forgot.submitting`. |
| Error | `auth.forgot.emailRequired`, `auth.register.emailInvalid` (format, on blur), Alert `auth.forgot.sendFailed` or `auth.login.rateLimited`. |
| Success | Card becomes Check your email (`variant="reset"`). Same result whether or not the email has an account. |
| Disabled | Service warning. |

### 3.5 Reset password (`/reset-password`, `ResetPasswordForm`)

| | |
|---|---|
| Title / description | `auth.reset.title` / `auth.reset.description` |
| Fields | New password + confirm, both `autocomplete="new-password"`, reveal buttons. A visually hidden `username` input with the account's username (`autocomplete="username"`, `readonly`) so password managers save the right entry. |
| Primary | `auth.reset.submit` |

| State | What the user sees |
|---|---|
| Checking the link | `LoadingState label={auth.reset.checking}` inside the card (shown after 300 ms), title still visible. |
| Default | Form. |
| Loading | `auth.reset.submitting`. |
| Error: validation | `auth.common.passwordTooShort`, `auth.common.passwordMismatch`, `auth.common.samePassword`; focus first invalid (2 fields, no summary). |
| Error: server | Alert `auth.reset.saveFailed` or mapped message. |
| Link invalid or expired | Status icon `alert-circle` (danger), title `auth.reset.invalidTitle`, description `auth.reset.invalidDescription`, body `auth.reset.invalidBody`, primary `Button` `auth.reset.requestNew` to `/forgot-password`. |
| Success | Go to **Password changed** (3.6). |

### 3.6 Password changed (`PasswordChangedNotice`)

| | |
|---|---|
| Status icon | `check-circle` (neutral, mono success) |
| Title / description | `auth.passwordChanged.title` / `auth.passwordChanged.description` |
| Primary | `auth.common.continueToProject` when a `next` is known, else `auth.common.goToWorkspace` |
| Secondary | `Button variant="secondary"` `auth.passwordChanged.signOutOthers` = sign out on all devices (useful when the reset was because of a leak); it ends this session too, so the label says all devices |

States: default only; secondary button has the sign-out loading label `auth.signOut.submitting`.

### 3.7 Consent (`/oauth/consent`, `ConsentScreen`, third-party clients only)

First-party workspace clients never see this; the hub auto-approves (13.6). This screen exists for non-registered
clients.

```text
[shield-check]
อนุญาตให้ Acme Notes เข้าถึงบัญชีของคุณ?          h1, client name nowrap
[!] แอปนี้ไม่ใช่โปรเจกต์ใน Workspace …            Alert warning (always for unregistered clients)
Acme Notes จะเห็น                                 h2 label.md
  [check] ยืนยันว่าคุณคือใคร (รหัสบัญชี)           list, one row per requested scope
  [check] อีเมลของคุณ
  [check] ชื่อที่แสดงและชื่อผู้ใช้
หลังจากนี้คุณจะไปที่ notes.acme.example             caption, host in code font, overflow-wrap anywhere
[avatar] เข้าสู่ระบบเป็น แม็กซ์ (@max.b) · เปลี่ยนบัญชี  SignedInAs row
[        อนุญาต        ]                           primary lg, full width
[       ไม่อนุญาต       ]                           secondary lg, full width
```

- Desktop keeps the two buttons stacked full width (equal weight, no hunting); DOM order: Allow, then Deny.
- Only scopes from the authorization details are listed; unknown scopes show their raw name in code font under
  "อื่น ๆ" / "Other".
- The client name comes from Supabase's client record; it is user-controlled text, so never treat it as HTML and
  always show the redirect host.

| State | What the user sees |
|---|---|
| Loading details | `LoadingState label={auth.consent.loading}` in the card. |
| Default | As above. |
| Loading | The pressed button shows `loading` (`auth.consent.allowing` / `auth.consent.denying`); both are disabled. |
| Error: request expired | Replace body with `ErrorState kind="generic"` title `auth.consent.expiredTitle`, description `auth.consent.expired`, no retry (the app must restart the flow). |
| Error: server | Alert `auth.common.generic` + error ID. |

### 3.8 Access denied (`AccessDenied`)

Shown by the hub when a signed-in user may not enter a `members` project (13.9).

| | |
|---|---|
| Status icon | `lock` (danger icon colour) |
| Title / description | `auth.denied.title` / `auth.denied.description` with the project name |
| SignedInAs row | avatar + `auth.common.signedInAs` |
| Primary | `auth.common.backToWorkspace` (hub home) |
| Secondary | `auth.common.switchAccount`: signs out (all devices) and returns to `/login?next=<same authorization>`; its helper caption says `auth.denied.switchHint` so the scope is clear |

States: default; switch-account loading (`auth.signOut.submitting`). No error state of its own (failures fall to 3.11).
The hub has already called `denyAuthorization`; the page never offers "try again".

### 3.9 Signing-in interstitial (`SigningIn`)

Shown on the hub during auto-approve, and on the project at `/auth/callback` while the code is exchanged.

| | |
|---|---|
| Body | Project logo 48px (or Workspace mark), title `auth.signingIn.title`, `Spinner` under it |
| Live region | `LoadingState` (`role="status"`, polite) with the title text, `delayMs` 300 (fast redirects show nothing) |
| Fallback | After `stillLoadingMs` 8000: a line `auth.signingIn.still` + link `auth.signingIn.continue` to the same redirect URL (works without JavaScript via `<noscript>` meta refresh as well) |

States: default (spinner), slow (fallback link), error (navigate to 3.11). No form, no footer. Reduced motion: the
spinner keeps rotating only through the DS `Spinner` (which follows `motion` tokens); nothing else animates.

### 3.10 Signed out (`SignedOutNotice`)

Shown by the hub `/logout` when there is no valid `return_to`, and as the landing after the hub's own sign-out.

| | |
|---|---|
| Status icon | `log-out` |
| Title / description | `auth.signedOut.title` / `auth.signedOut.description` |
| Primary | `auth.signedOut.signInAgain` (hub `/login`) |
| Footer | link `auth.signedOut.browse` (public hub home) |

States: default only. The page sends `Cache-Control: no-store`.

### 3.11 Sign-in error (`SignInError`)

One component, four variants, built on `ErrorState` inside `AuthCard` (status icon `alert-circle`).

| Variant | When | Title / description | Actions |
|---|---|---|---|
| `callback` | State mismatch, code expired or reused at `/auth/callback` | `auth.error.callbackTitle` / `auth.error.callbackDescription` | Primary `auth.common.tryAgain` (restarts authorize with the same `next`); link `auth.common.backToWorkspace` |
| `cancelled` | Project callback receives `error=access_denied` after Deny | `auth.error.cancelledTitle` / `auth.error.cancelledDescription` | Primary `auth.common.tryAgain` |
| `misconfigured` | 503 missing config, redirect URI mismatch, unknown client, preview host not allowed | `auth.error.configTitle` / `auth.error.configDescription` (or `auth.error.previewDescription`) | Error ID box (copyable), link `auth.common.backToWorkspace`. No retry: retrying cannot fix config. |
| `offline` | `navigator.onLine === false` or fetch failed before the IdP answered | `auth.error.offlineTitle` / `auth.error.offlineDescription` | Primary `auth.common.tryAgain` |

- Error ID: `ErrorState errorId`, shown as `Error ID: 7F3A-21C9` in `typography.code`, with a copy `IconButton`
  (`copy` icon, label `auth.common.copyErrorId`). Never show stack traces or provider text.
- `ErrorState autoFocus` moves focus to the title when the page loads (it is the whole page's message).

### 3.12 Account page (`/account`, hub)

Not an AuthCard: a narrow settings page in mono, `max-width: var(--wds-size-container-prose)`, same `AuthLayout`
header with `AccountMenu` added at the end, after the language switch and dark-mode toggle.

```text
header: [cat] Workspace                         ไทย|EN  (moon)  [avatar]
h1  บัญชีของฉัน
SectionCard  ข้อมูลส่วนตัว
  [avatar 64]  Profile picture: choose a cat or initials (radio cards, 8 cats + initials)
  Display name  [ แม็กซ์ ]
  Username      max.b          read-only text + hint "Usernames cannot be changed"
  Email         max@…          read-only text + hint
  [ บันทึก ]                    primary md, end-aligned on desktop, full width on mobile
SectionCard  เปลี่ยนรหัสผ่าน
  Current / New / Confirm  (reveal buttons)            [ เปลี่ยนรหัสผ่าน ]
SectionCard  โปรเจกต์ที่เข้าได้
  List: [logo] Vaultessed   Badge "เปิดให้ทุกบัญชี"     [external-link]
        [logo] RiPhSa       Badge "สมาชิก"             [external-link]
SectionCard  การเข้าสู่ระบบ
  "Sign out of every project on every device, including this one"   [log-out] ออกจากระบบทุกอุปกรณ์ (secondary)
SectionCard  ลบบัญชี  (border feedback.danger.border)
  description …                                       [ ลบบัญชีถาวร ] (danger)
```

Section by section:

| Section | Components | States |
|---|---|---|
| Profile | `SectionCard`, avatar picker = `RadioGroup` of `CatAvatar size="lg"` tiles + an initials tile (each tile has a visible name from `catAvatars` catalog), `Field` + `Input` display name, read-only username and email as `<dl>` text (not disabled inputs: disabled text fails contrast and is skipped by screen readers) | default; saving (`Button loading` `auth.account.saving`); saved (`toast` tone success `auth.account.saved` + `role="status"` text next to the button); error (field error `auth.register.displayName*` or Alert `auth.common.generic`) |
| Change password | `SectionCard`, 3 `Field`s with reveal, error summary (3 fields) | default; loading `auth.account.passwordSubmitting`; errors `auth.account.currentRequired`, `auth.account.wrongCurrent`, `auth.common.passwordTooShort`, `auth.common.samePassword`, `auth.common.passwordMismatch`, `auth.account.reauth`; success: fields cleared, success Alert `auth.passwordChanged.title` (`role="status"`) inside the section |
| Projects | `List` of `ListItem` (leading `ProjectMark`, title, `Badge` neutral: `auth.account.accessOpen` / `auth.account.accessMember`, trailing `external-link` icon); link opens the project in the same tab | default; empty never happens (open projects are always listed) |
| Sign-in | `SectionCard`, description `auth.account.signOutDescription`, `Button variant="secondary" iconStart={<LogOutIcon/>}` | default; loading `auth.signOut.submitting` |
| Delete account | `SectionCard` with danger border, `Button variant="danger"` opens `Modal`: title `auth.account.deleteConfirmTitle`, body `auth.account.deleteConfirmBody` (lists Vaultessed data: `auth.account.deleteVaultessedNote`), `Field` "Account email" (`auth.account.deleteEmailLabel`), footer Cancel (secondary, receives initial focus) + Delete (danger, enabled only when the email matches, case-insensitive, trimmed) | default; typing (Delete disabled with `aria-describedby` hint `auth.account.deleteEmailHint`); loading `auth.account.deleting` (modal cannot be closed); error Alert `auth.account.deleteFailed` inside the modal; done: redirect to `SignedOutNotice` with title `auth.account.deletedTitle` |

Signed-out visitors to `/account` go to `/login?next=/account`.

---

## 4. Shared pieces

### 4.1 PasswordInput (reveal)

```tsx
<Field label={t('auth.login.passwordLabel')} error={…}>
  <Input type={shown ? 'text' : 'password'} autoComplete="current-password"
         suffix={<IconButton icon={shown ? <EyeOffIcon/> : <EyeIcon/>} label={t('auth.common.showPassword')}
                             pressed={shown} size="sm" tooltip={false} onClick={toggle} />} />
</Field>
```

- Label stays "Show password"; the state is `aria-pressed` (no label swap, so speech users can always say it).
- `type="button"`; does not submit. Hit area 44px on coarse pointers (`::before` inset).
- Paste is always allowed (WCAG 2.2 3.3.8, adopted in 06 §6.1). Never block autofill.
- Optional Caps Lock hint: when `getModifierState('CapsLock')` is true while focused, show `auth.common.capsLock` as the
  field hint (`aria-live="polite"` on the hint element, once per change).
- Shown password reverts to hidden on submit.

### 4.2 SignedInAs row

`[CatAvatar xs or initials 24px] เข้าสู่ระบบเป็น แม็กซ์ (@max.b) · เปลี่ยนบัญชี` in `body.sm`, `text.secondary`, name
in `text.primary`. The switch link is a real `<a>`/`<button>` with underline.

### 4.3 Avatar (initials fallback)

Used by AccountMenu, SignedInAs and the account page.

- If the profile has a cat (`avatar_cat` in user metadata, proposal 11.3): `CatAvatar cat={id} size=…
  background="transparent"` inside a circular `bg-background-subtle` frame (no cream/sage hard-coded backgrounds, so it
  sits correctly in every brand and in dark mode).
- Else initials in a circle: background `action.primary.subtle`, text `action.primary.subtle-foreground`,
  `typography.label.md` (or `label.sm` at 24px), `aria-hidden`.
  - Latin names: first letters of the first two words, upper case ("Max Boon" -> "MB").
  - Thai names: one character, the first Thai consonant of the first word, skipping leading vowels เ แ โ ใ ไ and
    dropping combining marks ("แม็กซ์" -> "ม", "สมชาย" -> "ส"). Use `Intl.Segmenter` graphemes, never `slice()`.
  - Empty name: the first letter of the username.
- Sizes: 24 (SignedInAs), 32 (AccountMenu trigger), 40 (menu header), 64 (account page).

### 4.4 Links

All text links in mono use `text.link`, underlined (`underline underline-offset-2`), hover `text.link-hover`. The
forgot-password link sits in the label row but is outside the `<label>` element.

---

## 5. AccountMenu for project headers (G3)

### 5.1 Anatomy

```text
Trigger (header end)                         Menu (DropdownMenuContent align="end", min-width 16rem)
┌──────────────────────────┐                 ┌──────────────────────────────────┐
│ (avatar 32)  แม็กซ์  [v]  │  ≥ md           │ (avatar 40)  แม็กซ์                │ DropdownMenuLabel, not focusable
└──────────────────────────┘                 │              @max.b              │ caption, text.secondary
┌──────┐                                     ├──────────────────────────────────┤
│ (32) │  < md (avatar only, 44px target)    │ [grid]     ไปที่ Workspace     [ext] │ item, opens hub home
└──────┘                                     │ [user]     บัญชีของฉัน          [ext] │ item, opens hub /account
                                             ├──────────────────────────────────┤
                                             │ [log-out]  ออกจากระบบทุกอุปกรณ์    │ item, form POST /auth/logout
                                             └──────────────────────────────────┘
```

- Trigger: `DropdownMenuTrigger asChild` on a ghost button, height `size.touch-target` (44px), radius
  `radius.pill`, padding `space.inline.xs`; shows avatar, and from `md` the display name (`label.md`, max width 12rem,
  ellipsis with `title` + `Tooltip`) and `chevron-down` (`size.icon.sm`).
- Accessible name: `auth.accountMenu.trigger` = "{name}, account menu" (starts with the visible text, 2.5.3).
- Items use `DropdownMenuItem icon={…}`; the two hub links carry a trailing `external-link` icon (`size.icon.sm`,
  `text.muted`) because they leave the project. They open in the same tab.
- Sign-out item: not `destructive` (it removes no data) but it is last and separated. It renders `SignOutButton`
  (`asChild` form submit, POST, CSRF-safe). While submitting: spinner replaces the icon, label
  `auth.signOut.submitting`, menu stays open and other items are disabled until navigation happens.
- Keyboard: Enter/Space/ArrowDown opens and focuses the first item; arrows move; Esc closes and returns focus to the
  trigger; Tab closes (Radix default).

### 5.2 Works inside each project's brand

- Uses only semantic tokens (`surface.overlay`, `text.*`, `interactive.hover`, `focus.ring`, `action.primary.subtle`
  for initials). It is **not** wrapped in `data-brand="default"`; it inherits the project's brand and theme.
- Must pass axe in both brands (`default`, `mono`) in light and dark, and in
  `data-contrast="more"`. Stories for each (D4, G6).
- Copy comes from the package's own th/en messages; the project passes `lang`.
- Signed-out state (project public pages): `AccountMenu` renders a `Button variant="secondary" size="sm"
  iconStart={<LogInIcon/>}` "Sign in" (`auth.login.submit`) linking to the project's protected entry, which starts
  the flow.

### 5.3 SignOutButton (standalone)

For project settings pages: `Button variant="secondary" iconStart={<LogOutIcon/>}` `auth.signOut.label`, with caption
`auth.signOut.hint` under it. Icon-only variant (sidebar footer): `IconButton` label `auth.signOut.label`.

---

## 6. Light and dark notes

| Topic | Light | Dark |
|---|---|---|
| Page | white canvas | `#0f1011` canvas |
| Card | white + border + soft elevation (from `sm`) | `#161719` card on canvas; elevation token is subtle; border from token |
| Primary button | black fill, white label | white fill, black label (from tokens; nothing special to do) |
| Logo tile | `surface.card` (white) | `surface.inverse` behind the logo so black line art stays visible |
| Danger / warning | red / amber tinted backgrounds | deep red / deep amber backgrounds, light text (token values) |
| Success / info | neutral grey surfaces, icon carries meaning | same, inverted |
| Focus ring | `#161719` ring, white offset | `#f7f8f8` ring, black offset |
| Status icon circle | `background.subtle` | `background.subtle` (resolves dark) |
| Avatar initials | `action.primary.subtle` (light grey in mono) | `action.primary.subtle` (dark grey in mono) |

Theme attribute is set on the same element as `data-brand="default"` (`[data-brand="default"][data-theme="dark"]` is how
the tokens are scoped). `color-scheme` comes from the tokens, so native password reveal and autofill colours follow.
Do not use the browser autofill yellow override beyond what `Input` already does.

---

## 7. Copy deck (G4)

Rules (07 §7.9): no ครับ/ค่ะ, no full stop at the end of Thai UI text, verb-first buttons, sentence case in English,
brand names in Latin (`Workspace`, `RiPhSa`, `Vaultessed`, `Clovork`) wrapped in `<span lang="en">` with `nowrap` in
Thai text. Variables use ICU syntax. **Source** says where the Thai comes from: `V` = reused from vaultessed
unchanged, `V*` = vaultessed with a small edit (reason in the note), `N` = new.

### 7.1 Common

| Key | th | en | Source |
|---|---|---|---|
| `auth.brand.name` | Workspace | Workspace | N |
| `auth.brand.tagline` | บัญชีเดียวใช้ได้ทุกโปรเจกต์ใน Workspace | One account for every Workspace project | N |
| `auth.common.continueTo` | เพื่อไปยัง {project} | to continue to {project} | N |
| `auth.common.continueToProject` | ไปต่อที่ {project} | Continue to {project} | N |
| `auth.common.goToWorkspace` | ไปที่ Workspace | Go to Workspace | N |
| `auth.common.backToWorkspace` | กลับไปที่ Workspace | Back to Workspace | N |
| `auth.common.backToLogin` | กลับไปหน้าเข้าสู่ระบบ | Back to sign in | V |
| `auth.common.signIn` | เข้าสู่ระบบ | Sign in | V |
| `auth.common.signedInAs` | เข้าสู่ระบบเป็น {name} (@{username}) | Signed in as {name} (@{username}) | N |
| `auth.common.switchAccount` | เปลี่ยนบัญชี | Switch account | N |
| `auth.common.tryAgain` | ลองอีกครั้ง | Try again | N |
| `auth.common.showPassword` | แสดงรหัสผ่าน | Show password | N |
| `auth.common.capsLock` | Caps Lock เปิดอยู่ | Caps Lock is on | N |
| `auth.common.languageLabel` | ภาษา | Language | N |
| `auth.common.darkMode` | โหมดมืด | Dark mode | N |
| `auth.common.errorSummary` | กรุณาแก้ไข {count} รายการด้านล่าง | {count, plural, one {Fix 1 field below} other {Fix # fields below}} | N |
| `auth.common.errorId` | รหัสข้อผิดพลาด | Error ID | N |
| `auth.common.copyErrorId` | คัดลอกรหัสข้อผิดพลาด | Copy error ID | N |
| `auth.common.copied` | คัดลอกแล้ว | Copied | N |
| `auth.common.passwordTooShort` | รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร | Password must be at least 8 characters | V |
| `auth.common.passwordWeak` | รหัสผ่านนี้คาดเดาง่ายเกินไป กรุณาใช้รหัสผ่านที่ยาวขึ้นหรือผสมตัวอักษร ตัวเลข และสัญลักษณ์ | This password is too easy to guess. Use a longer one or mix letters, numbers and symbols | V |
| `auth.common.passwordMismatch` | รหัสผ่านทั้งสองช่องไม่ตรงกัน | The passwords do not match | V |
| `auth.common.samePassword` | รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม | Your new password must be different from the old one | V |
| `auth.common.network` | เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่ | Could not reach the server. Check your connection and try again | V |
| `auth.common.unavailable` | ระบบเข้าสู่ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง | Sign-in is not available right now. Try again later | N (replaces vaultessed's env-variable message, which was for developers) |
| `auth.common.generic` | เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง | Something went wrong. Try again | V* (drops the raw `: {message}` suffix) |

### 7.2 Login

| Key | th | en | Source |
|---|---|---|---|
| `auth.login.title` | เข้าสู่ระบบ | Sign in | V |
| `auth.login.description` | กรอกชื่อผู้ใช้และรหัสผ่านเพื่อเข้าใช้งาน | Enter your username and password to continue | V |
| `auth.login.usernameLabel` | ชื่อผู้ใช้ | Username | V |
| `auth.login.usernamePlaceholder` | เช่น max.b | e.g. max.b | V |
| `auth.login.passwordLabel` | รหัสผ่าน | Password | V |
| `auth.login.forgot` | ลืมรหัสผ่าน? | Forgot password? | V |
| `auth.login.submit` | เข้าสู่ระบบ | Sign in | V |
| `auth.login.submitting` | กำลังเข้าสู่ระบบ… | Signing in… | V |
| `auth.login.noAccount` | ยังไม่มีบัญชี? | No account yet? | V |
| `auth.login.createAccount` | สมัครสมาชิก | Create account | V |
| `auth.login.usernameRequired` | กรุณากรอกชื่อผู้ใช้ | Enter your username | V |
| `auth.login.passwordRequired` | กรุณากรอกรหัสผ่าน | Enter your password | V |
| `auth.login.invalid` | ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง | The username or password is incorrect | V |
| `auth.login.emailNotConfirmed` | กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ (ตรวจสอบกล่องจดหมายของคุณ) | Confirm your email before signing in (check your inbox) | V |
| `auth.login.rateLimited` | พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง | Too many attempts. Wait a moment and try again | V |
| `auth.login.callbackFailed` | ลิงก์ยืนยันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบอีกครั้ง | That link has expired or is not valid. Sign in again | V |

### 7.3 Register

| Key | th | en | Source |
|---|---|---|---|
| `auth.register.title` | สมัครสมาชิก | Create account | V |
| `auth.register.description` | บัญชีเดียว ใช้ได้ทุกโปรเจกต์ใน Workspace | One account for every project in the Workspace | V* (vaultessed's line was about its own finance app) |
| `auth.register.usernameLabel` | ชื่อผู้ใช้ | Username | V |
| `auth.register.usernameHint` | ใช้เข้าสู่ระบบ 3–20 ตัว: a–z ตัวเลข _ และ . | Used to sign in. 3–20 characters: a–z, numbers, _ and . | V |
| `auth.register.displayNameLabel` | ชื่อที่แสดง | Display name | V |
| `auth.register.displayNamePlaceholder` | เช่น แม็กซ์ | e.g. Max | V |
| `auth.register.displayNameHint` | แสดงในทุกโปรเจกต์ เปลี่ยนได้ภายหลัง | Shown in every project. You can change it later | N |
| `auth.register.emailLabel` | อีเมล | Email | V |
| `auth.register.emailHint` | ใช้ยืนยันบัญชีและรีเซ็ตรหัสผ่าน | Used to confirm your account and reset your password | V |
| `auth.register.passwordLabel` | รหัสผ่าน | Password | V |
| `auth.register.passwordHint` | อย่างน้อย 8 ตัวอักษร | At least 8 characters | V* (was the placeholder; moved to a hint so it stays visible) |
| `auth.register.confirmLabel` | ยืนยันรหัสผ่าน | Confirm password | V |
| `auth.register.submit` | สมัครสมาชิก | Create account | V |
| `auth.register.submitting` | กำลังสมัครสมาชิก… | Creating account… | V |
| `auth.register.haveAccount` | มีบัญชีอยู่แล้ว? | Already have an account? | V |
| `auth.register.signIn` | เข้าสู่ระบบ | Sign in | V |
| `auth.register.usernameRequired` | กรุณากรอกชื่อผู้ใช้ | Enter a username | V |
| `auth.register.usernameLength` | ชื่อผู้ใช้ต้องยาว 3–20 ตัวอักษร | Usernames must be 3–20 characters | V |
| `auth.register.usernamePattern` | ชื่อผู้ใช้ใช้ได้เฉพาะ a–z ตัวเลข ขีดล่าง (_) และจุด (.) | Use only a–z, numbers, underscore (_) and dot (.) | V |
| `auth.register.usernameTaken` | ชื่อผู้ใช้นี้ถูกใช้แล้ว กรุณาเลือกชื่ออื่น | That username is taken. Choose another | V |
| `auth.register.displayNameRequired` | กรุณาระบุชื่อที่ต้องการแสดง | Enter a display name | V |
| `auth.register.displayNameTooLong` | ชื่อที่แสดงยาวได้ไม่เกิน 100 ตัวอักษร | Display names can be up to 100 characters | V |
| `auth.register.emailInvalid` | กรุณากรอกอีเมลที่ถูกต้อง เช่น name@example.com | Enter an email like name@example.com | V* (adds the example, per 06 §6.9) |
| `auth.register.emailTaken` | อีเมลนี้ถูกใช้สมัครสมาชิกแล้ว ลองเข้าสู่ระบบแทน | This email already has an account. Try signing in | V |

### 7.4 Check your email

| Key | th | en | Source |
|---|---|---|---|
| `auth.checkEmail.title` | ตรวจสอบอีเมล | Check your email | V |
| `auth.checkEmail.confirmBody` | เปิดลิงก์ในอีเมลที่ส่งไปยัง {email} เพื่อยืนยันบัญชี แล้วกลับมาเข้าสู่ระบบ | Open the link we sent to {email} to confirm your account, then come back and sign in | V* ("คลิก" -> "เปิด", works for touch) |
| `auth.checkEmail.resetBody` | ถ้ามีบัญชีของ {email} ระบบส่งลิงก์ไปแล้ว | If {email} has an account, we have sent a link | V |
| `auth.checkEmail.resetHint` | เปิดลิงก์ในอีเมลด้วยเบราว์เซอร์นี้ภายใน 1 ชั่วโมง ถ้าไม่เห็นให้ดูในโฟลเดอร์สแปม | Open the link in this browser within 1 hour. If you cannot find it, check your spam folder | V |
| `auth.checkEmail.resend` | ส่งลิงก์อีกครั้ง | Resend link | N |
| `auth.checkEmail.resending` | กำลังส่ง… | Sending… | V |
| `auth.checkEmail.cooldown` | ส่งอีกครั้งได้ใน {seconds} วินาที | {seconds, plural, one {Resend in # second} other {Resend in # seconds}} | N |
| `auth.checkEmail.resent` | ส่งลิงก์ใหม่แล้ว | We sent a new link | N |
| `auth.checkEmail.confirmed` | ยืนยันแล้ว? | Confirmed? | V |

### 7.5 Forgot and reset password

| Key | th | en | Source |
|---|---|---|---|
| `auth.forgot.title` | ลืมรหัสผ่าน | Forgot password | V |
| `auth.forgot.description` | กรอกอีเมลที่ใช้สมัคร (ไม่ใช่ชื่อผู้ใช้) ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ | Enter the email you signed up with (not your username). We will send you a link to set a new password | V |
| `auth.forgot.emailLabel` | อีเมลที่ใช้สมัคร | Sign-up email | V |
| `auth.forgot.submit` | ส่งลิงก์ตั้งรหัสผ่านใหม่ | Send reset link | V |
| `auth.forgot.submitting` | กำลังส่ง… | Sending… | V |
| `auth.forgot.emailRequired` | กรุณากรอกอีเมล | Enter your email | V |
| `auth.forgot.sendFailed` | ส่งลิงก์ไม่สำเร็จ กรุณาตรวจการเชื่อมต่อแล้วลองใหม่ | Could not send the link. Check your connection and try again | V |
| `auth.reset.title` | ตั้งรหัสผ่านใหม่ | Set a new password | V |
| `auth.reset.description` | รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร | Your new password must be at least 8 characters | V |
| `auth.reset.newLabel` | รหัสผ่านใหม่ | New password | V |
| `auth.reset.confirmLabel` | ยืนยันรหัสผ่านใหม่ | Confirm new password | V |
| `auth.reset.submit` | บันทึกรหัสผ่านใหม่ | Save new password | V |
| `auth.reset.submitting` | กำลังบันทึก… | Saving… | V |
| `auth.reset.checking` | กำลังตรวจสอบลิงก์… | Checking your link… | N |
| `auth.reset.saveFailed` | บันทึกรหัสผ่านไม่สำเร็จ กรุณาตรวจการเชื่อมต่อแล้วลองใหม่ | Could not save your password. Check your connection and try again | V |
| `auth.reset.invalidTitle` | ลิงก์ใช้ไม่ได้แล้ว | This link no longer works | V |
| `auth.reset.invalidDescription` | ลิงก์ตั้งรหัสผ่านหมดอายุ หรือเปิดคนละเบราว์เซอร์กับที่ขอไว้ | The reset link has expired or was opened in a different browser | V |
| `auth.reset.invalidBody` | ขอลิงก์ใหม่แล้วเปิดจากอีเมลในเบราว์เซอร์เดียวกัน | Request a new link and open it from the email in the same browser | V |
| `auth.reset.requestNew` | ขอลิงก์ใหม่ | Request a new link | V |
| `auth.passwordChanged.title` | เปลี่ยนรหัสผ่านแล้ว | Password changed | V |
| `auth.passwordChanged.description` | ใช้รหัสผ่านใหม่เมื่อเข้าสู่ระบบครั้งถัดไปในทุกโปรเจกต์ | Use your new password the next time you sign in to any project | N |
| `auth.passwordChanged.signOutOthers` | ออกจากระบบทุกอุปกรณ์ | Sign out on all devices | N |

### 7.6 Consent

| Key | th | en | Source |
|---|---|---|---|
| `auth.consent.title` | อนุญาตให้ {client} เข้าถึงบัญชีของคุณ? | Allow {client} to access your account? | N |
| `auth.consent.notWorkspace` | แอปนี้ไม่ใช่โปรเจกต์ใน Workspace อนุญาตเฉพาะแอปที่คุณเชื่อถือ | This app is not a Workspace project. Only allow apps you trust | N |
| `auth.consent.scopesTitle` | {client} จะเห็น | {client} will be able to see | N |
| `auth.consent.scope.openid` | ยืนยันว่าคุณคือใคร (รหัสบัญชี) | Who you are (your account ID) | N |
| `auth.consent.scope.email` | อีเมลของคุณ | Your email address | N |
| `auth.consent.scope.profile` | ชื่อที่แสดงและชื่อผู้ใช้ | Your display name and username | N |
| `auth.consent.scope.other` | อื่น ๆ | Other | N |
| `auth.consent.redirectNote` | หลังจากนี้คุณจะไปที่ {host} | Next, you will go to {host} | N |
| `auth.consent.allow` | อนุญาต | Allow | N |
| `auth.consent.allowing` | กำลังอนุญาต… | Allowing… | N |
| `auth.consent.deny` | ไม่อนุญาต | Deny | N |
| `auth.consent.denying` | กำลังยกเลิก… | Cancelling… | N |
| `auth.consent.loading` | กำลังโหลดรายละเอียด… | Loading details… | N |
| `auth.consent.expiredTitle` | คำขอนี้หมดอายุแล้ว | This request has expired | N |
| `auth.consent.expired` | กลับไปที่แอปแล้วเริ่มเข้าสู่ระบบใหม่ | Go back to the app and start signing in again | N |

### 7.7 Access, interstitial, sign-out, errors

| Key | th | en | Source |
|---|---|---|---|
| `auth.denied.title` | คุณยังไม่มีสิทธิ์เข้า {project} | You do not have access to {project} | N (en from the plan) |
| `auth.denied.description` | {project} เปิดให้เฉพาะสมาชิกที่ได้รับสิทธิ์ ติดต่อเจ้าของโปรเจกต์เพื่อขอสิทธิ์ | {project} is open to its members only. Ask the project owner for access | N |
| `auth.denied.switchHint` | การเปลี่ยนบัญชีจะออกจากระบบทุกอุปกรณ์ก่อน | Switching account signs you out on all devices first | N |
| `auth.signingIn.title` | กำลังพาคุณเข้าสู่ {project} | Signing you in to {project} | N (en from the plan) |
| `auth.signingIn.still` | ยังไม่ไปต่ออัตโนมัติ? | Still waiting? | N |
| `auth.signingIn.continue` | ไปต่อเลย | Continue | N |
| `auth.signedOut.title` | ออกจากระบบแล้ว | You are signed out | N |
| `auth.signedOut.description` | คุณออกจากระบบทุกโปรเจกต์ในทุกอุปกรณ์แล้ว | You are signed out of every project on every device | N |
| `auth.signedOut.signInAgain` | เข้าสู่ระบบอีกครั้ง | Sign in again | N |
| `auth.signedOut.browse` | ดูโปรเจกต์ใน Workspace | Browse Workspace projects | N |
| `auth.signOut.label` | ออกจากระบบทุกอุปกรณ์ | Sign out on all devices | N (en from the plan) |
| `auth.signOut.hint` | ออกจากทุกโปรเจกต์ในทุกอุปกรณ์ รวมถึงเครื่องนี้ | Signs you out of every project on every device, including this one | N |
| `auth.signOut.submitting` | กำลังออกจากระบบ… | Signing out… | V |
| `auth.error.callbackTitle` | เข้าสู่ระบบไม่สำเร็จ | Sign-in did not finish | N |
| `auth.error.callbackDescription` | ลิงก์เข้าสู่ระบบหมดอายุหรือถูกใช้ไปแล้ว กรุณาลองอีกครั้ง | The sign-in link expired or was already used. Try again | N |
| `auth.error.cancelledTitle` | ยกเลิกการเข้าสู่ระบบแล้ว | Sign-in cancelled | N |
| `auth.error.cancelledDescription` | คุณยังไม่ได้อนุญาตให้แอปนี้เข้าถึงบัญชี | You did not allow this app to use your account | N |
| `auth.error.configTitle` | ยังเข้าสู่ระบบ {project} ไม่ได้ | {project} cannot sign you in yet | N |
| `auth.error.configDescription` | การตั้งค่าการเข้าสู่ระบบของโปรเจกต์นี้ยังไม่ถูกต้อง บัญชีของคุณไม่มีปัญหา แจ้งเจ้าของโปรเจกต์พร้อมรหัสข้อผิดพลาดด้านล่าง | This project's sign-in is not set up correctly. Your account is fine. Send the error ID below to the project owner | N |
| `auth.error.previewDescription` | ลิงก์ทดสอบนี้เข้าสู่ระบบไม่ได้ ใช้ลิงก์หลักของโปรเจกต์แทน | This preview link cannot sign in. Use the project's main link instead | N |
| `auth.error.offlineTitle` | ไม่มีการเชื่อมต่ออินเทอร์เน็ต | You are offline | N |
| `auth.error.offlineDescription` | ต้องเชื่อมต่ออินเทอร์เน็ตเพื่อเข้าสู่ระบบ | Signing in needs an internet connection | N |

### 7.8 Account page and AccountMenu

| Key | th | en | Source |
|---|---|---|---|
| `auth.account.title` | บัญชีของฉัน | My account | N |
| `auth.account.profileTitle` | ข้อมูลส่วนตัว | Profile | N |
| `auth.account.avatarLabel` | รูปโปรไฟล์ | Profile picture | N |
| `auth.account.avatarInitials` | ใช้อักษรย่อ | Use initials | N |
| `auth.account.usernameHint` | เปลี่ยนชื่อผู้ใช้ไม่ได้ | Usernames cannot be changed | N |
| `auth.account.save` | บันทึก | Save | N |
| `auth.account.saving` | กำลังบันทึก… | Saving… | V |
| `auth.account.saved` | บันทึกแล้ว | Saved | N |
| `auth.account.passwordTitle` | เปลี่ยนรหัสผ่าน | Change password | V |
| `auth.account.passwordDescription` | กรอกรหัสผ่านปัจจุบันเพื่อยืนยันตัวตน รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร | Enter your current password to confirm it is you. Your new password must be at least 8 characters | V |
| `auth.account.currentLabel` | รหัสผ่านปัจจุบัน | Current password | V |
| `auth.account.passwordSubmit` | เปลี่ยนรหัสผ่าน | Change password | V |
| `auth.account.passwordSubmitting` | กำลังเปลี่ยนรหัสผ่าน… | Changing password… | V |
| `auth.account.currentRequired` | กรุณากรอกรหัสผ่านปัจจุบัน | Enter your current password | V |
| `auth.account.wrongCurrent` | รหัสผ่านปัจจุบันไม่ถูกต้อง | Your current password is incorrect | V |
| `auth.account.reauth` | เพื่อความปลอดภัย กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่ก่อนเปลี่ยนรหัสผ่าน | For your security, sign out and sign in again before changing your password | V |
| `auth.account.projectsTitle` | โปรเจกต์ที่เข้าได้ | Projects you can open | N |
| `auth.account.accessOpen` | เปิดให้ทุกบัญชี | Open to all | N |
| `auth.account.accessMember` | สมาชิก | Member | N |
| `auth.account.signOutTitle` | การเข้าสู่ระบบ | Signing in | N |
| `auth.account.signOutDescription` | ออกจากระบบทุกโปรเจกต์ในทุกอุปกรณ์ รวมถึงเครื่องนี้ | Sign out of every project on every device, including this one | N |
| `auth.account.deleteTitle` | ลบบัญชี | Delete account | V |
| `auth.account.deleteDescription` | ลบบัญชี Workspace ถาวร บัญชีนี้จะใช้เข้าโปรเจกต์ใดไม่ได้อีก และข้อมูลที่ผูกกับบัญชีในทุกโปรเจกต์จะถูกลบ กู้คืนไม่ได้ | Permanently delete your Workspace account. You will lose access to every project, and data linked to your account in every project is deleted. This cannot be undone | V* (vaultessed's line listed only its own data) |
| `auth.account.deleteVaultessedNote` | รวมถึงรายจ่าย รายรับ บิล งบประมาณ และการตั้งค่าใน Vaultessed | This includes your expenses, income, bills, budgets and settings in Vaultessed | V* (from vaultessed's description) |
| `auth.account.deleteButton` | ลบบัญชีถาวร | Delete account permanently | V |
| `auth.account.deleteConfirmTitle` | ลบบัญชีถาวร? | Delete your account permanently? | V |
| `auth.account.deleteConfirmBody` | พิมพ์อีเมลของบัญชี ({email}) เพื่อยืนยัน | Type your account email ({email}) to confirm | N |
| `auth.account.deleteEmailLabel` | อีเมลของบัญชี | Account email | V |
| `auth.account.deleteEmailHint` | ปุ่มลบจะใช้ได้เมื่ออีเมลตรงกับบัญชีนี้ | The delete button works once the email matches this account | N |
| `auth.account.cancel` | ยกเลิก | Cancel | V |
| `auth.account.deleteConfirm` | ลบบัญชี | Delete account | V |
| `auth.account.deleting` | กำลังลบ… | Deleting… | V |
| `auth.account.deleteFailed` | ลบบัญชีไม่สำเร็จ กรุณาลองอีกครั้ง | Could not delete your account. Try again | V* ("โปรด" -> "กรุณา" for consistency) |
| `auth.account.deletedTitle` | ลบบัญชีแล้ว | Your account is deleted | N |
| `auth.accountMenu.trigger` | {name}, เมนูบัญชี | {name}, account menu | N |
| `auth.accountMenu.workspace` | ไปที่ Workspace | Go to Workspace | N |
| `auth.accountMenu.account` | บัญชีของฉัน | My account | N |
| `auth.accountMenu.signOut` | ออกจากระบบทุกอุปกรณ์ | Sign out on all devices | N |

Error mapping (port of vaultessed `authErrorMessage`, D6): same regex table, but it returns **keys**, not Thai text,
and the last branch returns `auth.common.generic` + an error ID instead of the raw message.

---

## 8. Icons (G5)

### 8.1 Existing icons used

| Icon | Where |
|---|---|
| `lock` | Access denied status icon |
| `log-out` | Sign-out item, SignOutButton, signed-out status icon |
| `user` | AccountMenu "My account" item |
| `mail` | Check-your-email status icon |
| `eye` / `eye-off` | Password reveal |
| `check-circle` | Password changed status, consent scope rows (or `check`), success Alerts (inside `Alert`) |
| `check` | Consent scope rows |
| `alert-circle` | Errors (inside `Field`/`Alert`/`ErrorState`), sign-in error and invalid link status |
| `alert-triangle` | Warning Alerts (service down, third-party consent) |
| `grid` | AccountMenu "Go to Workspace" item |
| `external-link` | Trailing icon on menu items and project rows that leave the current site |
| `chevron-down` | AccountMenu trigger (from `md`) |
| `copy` | Copy error ID |
| `moon` / `sun` | Dark-mode toggle |
| `languages` | Not used (the switch is labelled in text) |
| `cloud-off` / `wifi-off` | Offline variant illustration inside `ErrorState kind="offline"` (already built in) |

### 8.2 New icons for `@pongpakbn/icons`

Drawn to the package rules (24 grid, 1.75 stroke from `<Icon>`, round caps and joins, no fills, only allowed tags and
attributes). Both pass the generator's lint rules (checked with the same tag/attribute/viewBox rules). Files are in
`docs/design/auth-icons/`; D4 (or an icons PR) moves them to `packages/icons/svg/` and runs `generate`.

| Name | File | Drawing | Used for | Directional |
|---|---|---|---|---|
| `log-in` | [auth-icons/log-in.svg](auth-icons/log-in.svg) | Mirror partner of `log-out`: same door frame on the end side, arrow pointing **into** the door | Signed-out AccountMenu "Sign in" button, optional on the login submit | **Yes**: add `'log-in'` to `DIRECTIONAL` in `packages/icons/scripts/generate.mjs` |
| `shield-check` | [auth-icons/shield-check.svg](auth-icons/shield-check.svg) | Shield outline with the check geometry of `check-circle` | Consent status icon; later MFA and security settings | No |

```svg
<!-- log-in.svg -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4M10 8l4 4-4 4M4.5 12H14"/></svg>
<!-- shield-check.svg -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3.5l7 2.75v5.5c0 4.25-2.9 7.6-7 8.75-4.1-1.15-7-4.5-7-8.75v-5.5L12 3.5z"/><path d="M9 12.25l2.25 2.25L15.25 10.5"/></svg>
```

Package README count goes from 89 to 91 icons. Add both to the Storybook icon gallery (automatic).

---

## 9. Accessibility (WCAG 2.1 AA, plus the 2.2 items adopted in 06 §6.1)

### 9.1 Structure and labels

- One `<h1>` per screen (the card title). Landmarks: `header` (banner), `main`, `footer` (contentinfo). Page
  `<title>` = "{screen title} · Workspace" in both languages, updated on state changes that
  replace the card (e.g. "Check your email").
- `<html lang>` = UI language; brand names in Thai text wrapped with `lang="en"`.
- Every input has a visible `<label>` through `Field` (no placeholder-only labels). Required marker in text.
- Autocomplete tokens: `username`, `current-password`, `new-password`, `email`, `name` (display name) for 1.3.5.
- Icon-only controls have names: reveal button, dark-mode toggle, copy, menu trigger.

### 9.2 Focus

- DS focus ring (`wds-focus-ring`): 2px `focus.ring` with 2px offset, `outline`-based, visible in forced colours.
  Inputs show border colour **and** ring (06 §6.3.6).
- Logical order: header (mark, language, theme), then the card. The forgot-password link is placed **after** the
  password input in the DOM and shown in the label row with CSS grid, so Tab goes username -> password -> reveal ->
  forgot -> submit (the user is not pulled out of the form before typing the password).
- On submit errors: focus moves to the error summary (3+ fields) or the first invalid field (1 to 2 fields).
- On server error: focus moves to the form-level Alert.
- When the card is replaced (check email, password changed, link invalid): focus moves to the new `<h1>`
  (`tabIndex={-1}`).
- Modal (delete account): focus trapped, initial focus on Cancel, Esc closes (except while deleting), focus returns to
  the trigger.
- No focus obscured: the header is not sticky on auth pages; on the account page the sticky header sets
  `scroll-padding-top`.

### 9.3 Announcing errors and status

| Event | How it is announced |
|---|---|
| Field error after submit | Through focus: the focused field's `aria-describedby` includes its error. No `role="alert"` on each field (avoids five announcements at once). |
| Error summary | `Alert tone="danger" role="alert"`, focus moved to it, links jump to fields. |
| Server error | `Alert role="alert"`, focus moved to it. |
| Loading | `Button loading` sets `aria-busy` and announces the loading label once (polite). |
| Check email, resend done, saved | `role="status"` (polite), once. |
| Signing in | `LoadingState` `role="status"`, once; "still loading" once after 8 s. |
| Cooldown countdown | Announced at start and end only, never every second. |
| Format errors on blur | Shown inline, not announced until the field is focused again (avoids interrupting the next field). |

### 9.4 Contrast (mono, measured from the built tokens)

| Pair | Light | Dark | Need |
|---|---|---|---|
| `text.primary` on card | 17.9 | 17.2 | 4.5 |
| `text.secondary` on card | 7.8 | 12.1 | 4.5 |
| `text.muted` on card/canvas | 4.7 | 7.1 / 7.9 | 4.5 |
| `text.muted` on `surface.sunken` / `background.subtle` | **4.35 (fails)** | 6.0 (on raised) | 4.5 |
| `feedback.danger.foreground` on danger background | 7.6 | 11.2 | 4.5 |
| `feedback.danger.icon` on danger background | 4.4 | 5.8 | 3 |
| `control.border-invalid` on card | 4.8 | 6.5 | 3 |
| `control.border` on card | 4.7 | 3.8 | 3 |
| `focus.ring` on card | 17.9 | 16.4 | 3 |
| Primary button label on fill | 17.9 | 19.0 | 4.5 |
| `feedback.warning.foreground` on warning background | 8.8 | 12.0 | 4.5 |

Rule from the table: **never put `text.muted` on `background.subtle` or `surface.sunken` in light mode** (status
icon circle, read-only rows). Use `text.secondary` there. Placeholders use `control.placeholder` (4.7 light) on
`control.background` only.

Mono links are the same ink as body text, so they are told apart by underline (1.4.1). Never remove the underline.

### 9.5 Other checks

- Target size: all icon buttons and the menu trigger 44px on coarse pointers; inline links exempt but line-height 1.75
  in Thai.
- 320px width and 400% zoom: single column, no horizontal scroll; long emails and hosts use
  `overflow-wrap: anywhere` on that element only (never `word-break: break-all` on Thai).
- Text spacing override (1.4.12): no fixed heights on cards, alerts or buttons; Thai stacked marks not clipped.
- Forced colours: card border, input borders, focus ring and status icons remain visible (all `outline`/`border`).
- Reduced motion: no slide-in for card replacement; a fade via `wds-anim-fade` (duration 0 under reduce).
- Timing (2.2.1): the 10-minute sign-in transaction has no visible timer; if it expires, the callback error screen
  offers Try again. Reset links expire in 1 hour and say so.
- Accessible authentication (3.3.8): no cognitive test; paste and password managers allowed; CAPTCHA (if the owner
  enables Turnstile) must be the invisible or managed mode with a non-visual path.
- Language of parts (3.1.2): `lang="en"` on brand names and on the "English" option; `lang="th"` on "ไทย".

---

## 10. Build checklist and stories (D4, review in G6)

Stories per component, each in `th` and `en`, mono light and mono dark (AccountMenu: all brands), with play + axe:

| Component | Stories |
|---|---|
| `AuthCard` | Default, WithProject, WithAlert, Status variants (mail, success, denied, error, consent, progress), Mobile 360 |
| `LoginForm` | Default, Submitting, EmptyFields, InvalidCredentials, EmailNotConfirmed, RateLimited, CallbackNotice, Unavailable, WithProject |
| `RegisterForm` | Default, Submitting, ValidationSummary, UsernameTaken, EmailTaken, Unavailable |
| `CheckEmailNotice` | Confirm, Reset, Resending, Cooldown, ResendError |
| `ForgotPasswordForm` | Default, Submitting, EmailRequired, SendFailed |
| `ResetPasswordForm` | Checking, Default, Submitting, Mismatch, LinkInvalid |
| `PasswordChangedNotice` | WithProject, Hub |
| `ConsentScreen` | Loading, Default (3 scopes), UnknownScope, Allowing, Expired |
| `AccessDenied` | Default, Switching |
| `SigningIn` | Default, Slow |
| `SignedOutNotice` | Default |
| `SignInError` | Callback, Cancelled, Misconfigured, Preview, Offline |
| `AccountMenu` | SignedIn (cat), SignedIn (initials Thai), SignedIn (initials Latin), LongName, SigningOut, SignedOut, per brand |
| `SignOutButton` | Default, IconOnly, Loading |
| Account page sections | Profile, Password (errors), Projects, SignOut, DeleteModal (typing, enabled, deleting, error) |

Play functions to include: Tab order on login (username, password, reveal, forgot, submit); submit empty -> focus on
username; reveal toggles `aria-pressed` and input type; AccountMenu opens with Enter, arrows move, Esc returns focus;
delete modal enables only on matching email.

Lint: no hex values, no Tailwind palette colours, no emoji characters (a simple `\p{Extended_Pictographic}` check in
the package test is cheap and enforces the workspace rule).

---

## 11. Open items (designer recommendations, owner may change)

1. **Mono logo**: the Workspace cat has small pink and green details. Recommendation: keep it (brand asset). If a strict
   black-and-white mark is wanted for mono, an icon-drafts task can export a 1-colour version; the spec does not
   depend on it.
2. **Resend confirmation link** (3.3): needs a hub server action calling Supabase `auth.resend`. If D6 skips it,
   hide the button; the screen still works.
3. **Avatar choice** (4.3): needs one profile field (`avatar_cat`, one of the 8 catalog ids, nullable). Without it,
   initials are used everywhere and the picker section is hidden.
4. **Email taken on register** reveals that an email has an account (vaultessed does this today). Recommendation:
   keep for v1 (Supabase behaviour, helps real users); revisit if abuse appears.
5. **Dark-mode toggle on auth pages**: keep unless the hub's existing theme control is already reachable there.
