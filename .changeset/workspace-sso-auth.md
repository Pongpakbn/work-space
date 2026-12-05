---
"@pongpakbn/auth": minor
"@pongpakbn/illustrations": minor
---

Add `@pongpakbn/auth` for Workspace SSO: PKCE/OAuth core helpers, redirect allow-lists, cookie and error mapping, JWT verification with a cached JWKS, a composable Next.js proxy with route handlers, hub allow-list and session helpers, browser token helpers, Thai and English copy, and mono-brand auth forms and account controls.

Sign-in screens are only the form: no header, navigation, language switch or theme toggle (`showLanguage` is removed). They always render in the mono brand (`AuthLayout`, plus `useAuthScope` for portalled dialogs) and follow the page's light or dark mode. Import `@pongpakbn/auth/styles.css` after `@pongpakbn/ui/styles.css` so Tailwind generates the screens' classes. Callback verifies the access token and the ID token separately (same subject); a provider outage answers 503 and keeps the session; sign-out refreshes an expired token before revoking and reports a failed revoke instead of clearing cookies.

`LoginForm` is sign-in only: the forgot-password link and the sign-up footer are gone, and so are the `forgotHref` and `registerHref` props and their copy (`auth.signIn.forgot`, `auth.signIn.noAccount`, `auth.signIn.registerLink`). Accounts and password resets are handled inside the Workspace. Card screens draw a faint two-cat background behind the form (`unauthorized` on the left, the new `cat-yarn` on the right; decorative, `aria-hidden`), styled by `@pongpakbn/auth/styles.css`, so `@pongpakbn/auth` now depends on `@pongpakbn/illustrations`.

The sign-in card is wider (`--wds-auth-card-width`, 30rem instead of 25rem). `AuthLayout` and `AuthI18nProvider` now default to English (`lang="en"`); pass `lang="th"` for Thai. `LoginForm` takes an optional `mascotSrc` (`AuthCard perchSrc`): a decorative mascot image clinging to the card's top-right corner.

`@pongpakbn/illustrations` adds `cat-yarn` (`CatYarnIllustration`): the cat lying on its back, batting a ball of yarn.
