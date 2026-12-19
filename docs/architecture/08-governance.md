# 08 — Governance model

Goal: products move fast, and the system stays coherent. Governance is mostly **automated guard rails** plus a **small number of human decisions** with response-time commitments (SLAs).

## 8.1 Roles

| Role | Who (typical) | Responsibilities | Decides |
|---|---|---|---|
| **Design-system owner** | 1 lead (design or eng), accountable | Roadmap, priorities, final call on disputes, release approval for majors, health metrics | Breaking changes, new token categories, deprecations |
| **DS designer** | 1–2 | Token decisions, component specs, Figma library, contrast and visual QA, contract authoring | Semantic token names and values, variant visuals |
| **UI engineer (DS)** | 2–4 | Components, token pipeline, tooling, lint rules, Storybook, releases, codemods | API shape, implementation, technical feasibility |
| **Accessibility champion** | 1 (can be part-time from DS) | A11y review of new components and patterns, manual QA sign-off | A11y blockers (veto on a11y regressions) |
| **Product designer** | per product | Uses the system, proposes tokens and components, owns brand slot values with the product team | Product patterns, brand palette (within contrast rules) |
| **Product team** (PM + engineers) | per product | Builds domain UI from DS, owns brand package, reports bugs, contributes | Domain components, product copy, when to upgrade (within support window) |
| **Reviewer** | any DS designer or engineer per CODEOWNERS | Reviews PRs against the review matrix | Approve / request changes |

## 8.2 Which changes require which review

| Change | Example | Required approvals | RFC? | SemVer |
|---|---|---|---|---|
| Primitive value tweak (non-brand) | `color.blue.600` hex adjust | 1 DS designer + 1 DS engineer; contrast matrix green | No | patch (visual) |
| New primitive step | `space.700` | 1 DS designer + 1 DS engineer | No | minor |
| **New semantic token** | `color.feedback.neutral.background` | DS designer + DS engineer + owner | **Yes** (token RFC) | minor |
| Semantic value change | `text.muted` → neutral.600 | DS designer + DS engineer; visual diff reviewed | No | minor (visual change noted) |
| Rename or remove semantic token | `surface.raised` → `surface.elevated` | Owner + DS designer + DS engineer + codemod | Yes | **major** (after deprecation) |
| New component token | `badge.radius` | DS designer + DS engineer; must meet §03 policy | Light (issue) | minor |
| Brand primitive values | Brand A teal shades | Product designer + 1 DS reviewer; token-lint green | No | brand package: minor |
| Brand theme override | Brand B dark canvas | Product designer + DS designer | No | brand package: minor |
| New component | `Stepper` | Owner + DS designer + DS engineer + a11y champion | **Yes** (component RFC) | minor |
| New variant or prop | `Button` `variant="link"` | DS designer + DS engineer | Light (issue) | minor |
| Prop rename or removal, behavior change | `isLoading` → `loading` | Owner + DS engineer + codemod | Yes | **major** (after deprecation) |
| Bug fix | focus ring missing on Tag | 1 DS engineer | No | patch |
| Docs / stories only | — | 1 DS member | No | none |
| Lint rule (new error) | `no-arbitrary-values` | Owner + DS engineer; ships as **warn** first | Light | minor (warn) → major (error) |

## 8.3 Contribution workflow

```text
 Need ──► Check Storybook / registry ──► exists? ──yes──► use it
                     │ no
                     ▼
        Open issue (token-request / component-request template)
        - problem, screenshots, ≥3 use cases or products, a11y notes
                     │  DS triage within 2 business days
        ┌────────────┼──────────────────────┬──────────────────────┐
        ▼            ▼                      ▼                      ▼
   Use existing   Product-specific      Incubate              Accept into DS
   (DS shows how) → build in product    → build in product    → RFC (if required)
                    from DS primitives     _incubating/ with     → design spec + contract
                                           DS review; revisit    → PR (DS or contributor)
                                           in 1 quarter          → review matrix §8.2
                                                                 → changeset → release
```

**Definition of done for a DS PR:** contract updated, stories for all variants × states, play tests for keyboard, axe clean in all themes, unit tests, th/en strings, changeset with migration notes, visual baselines approved, docs page.

## 8.4 Semantic versioning strategy

Core packages (`@pongpakbn/tokens`, `themes`, `ui`, `icons`, `illustrations`, `cat-avatars`, `fonts`) are versioned **together** (Changesets `fixed` group). Brand packages version independently.

| Bump | Triggers |
|---|---|
| **Major** `x.0.0` | Removing or renaming a token, component, prop or export. Changing default behavior. Raising peer deps (React, Tailwind majors). Turning a lint warning into an error. Changing CSS variable prefix or naming. |
| **Minor** `0.x.0` | New tokens, components, props or variants. Deprecations (with warnings). **Intentional visual changes** to existing tokens (called out under "Visual changes" in the changelog). |
| **Patch** `0.0.x` | Bug fixes, a11y fixes that don't change the API, docs, internal refactors, perf. |

Pre-releases: `next` dist-tag (`2.3.0-next.4`) from `main` on demand, for product teams to test early.

## 8.5 Breaking-change policy

1. **Max 2 majors per year**, batched and scheduled (e.g. March and September). Emergency majors only for security issues.
2. Every breaking change is **deprecated in a prior minor** first (§8.6). No surprise removals.
3. Every breaking change ships with a **codemod** (`npx @pongpakbn/codemods v3`) or a documented manual step if a codemod isn't feasible.
4. The **migration guide** is written *before* the major is cut and tried on at least one product app in the monorepo.
5. **Support window:** the previous major gets security and a11y patches for 6 months after the new major.
6. Visual changes aren't "breaking" in SemVer terms, but large ones (>5% of visual baselines changed) need owner sign-off and a heads-up 2 weeks before release.

## 8.6 Deprecation policy

| Step | Tokens | Components / props |
|---|---|---|
| 1. Mark | `$deprecated: "Use color.surface.raised. Removal in v3."` (DTCG `$deprecated`) | `@deprecated` JSDoc + Storybook "Deprecated" badge |
| 2. Keep working | Old token aliases the new one (`{color.surface.raised}`). CSS var still emitted. | Old prop mapped to new internally |
| 3. Warn | token-lint warning in DS. `@pongpakbn/eslint-plugin/no-deprecated` warns in products. Build prints usage counts. | Dev-only `console.warn` once per session, plus the lint rule |
| 4. Measure | `tools/usage-scanner` dashboard tracks remaining usages per product | Same |
| 5. Remove | Next major, at least **1 minor release and 60 days** after step 1 | Same |

## 8.7 Changelog requirements

Every PR that changes a published package includes a changeset. Changesets are rendered into `CHANGELOG.md` with these mandatory sections:

```markdown
## 2.4.0
### New
- `Tag`: `selected` + `onSelectedChange` for filter chips (#412)
### Visual changes
- `color.text.muted` (light) moves from neutral.500 to neutral.600 for 7:1 on canvas. Affects captions, helper text. Before/after: <link to Storybook diff>
### Deprecated
- `Button` prop `isLoading` → use `loading`. Removal in 3.0. Codemod: `wds-codemod button-loading`.
### Fixed
- `Select`: focus returns to trigger after Esc in Safari (#418)
### Tokens
- Added: `color.feedback.neutral.{background,border,foreground,icon}`
- Changed (value): `color.text.muted` (light)
```

The `### Tokens` section is generated automatically by diffing the resolved token JSON between releases.

## 8.8 Release process

```text
PR merged to main ──► Changesets bot updates "Version Packages" PR (accumulates)
                                │
             release cadence: every 2 weeks (Tuesday), or on demand for patches
                                ▼
 DS owner/engineer reviews Version PR: changelog sections complete? visual changes called out?
                                ▼
 Merge ──► release.yml: build → full test matrix → publish to GitHub Packages
         → git tags → Storybook deploy (versioned URL /v2.4/) → Figma Variables sync
         → Slack #design-system announcement with highlights + migration notes
                                ▼
 Product apps in the monorepo upgrade automatically (workspace:*); external
 consumers get Dependabot PRs grouped as `design-system` (see 11.16).
```

## 8.9 Handling one-off style requests

| Request | Response |
|---|---|
| "We need this exact hex for a campaign banner" | Marketing or illustration surfaces may use **brand accent slots** (`color.brand.accent.*`) via a sanctioned `Illustration`/`Campaign` surface component. Still no raw hex. |
| "Our button needs to be 52px tall" | Ask why. If it's a touch target, `lg` is 48px plus hit area. If it's brand personality, propose a brand override of `button.height.lg`, which applies to the whole brand, not one screen. |
| "This one card needs a gradient" | Domain component in the product using `background-image` built from semantic tokens (`linear-gradient(var(--wds-color-action-primary-default), …)`). Allowed in product code as long as it uses only `var(--wds-*)`. |
| "Just this once, a custom color for a chart" | Use `chart.categorical.*` or `sequential.*`. If none fit, file a token request: chart palettes are shared by design. |
| Genuinely unique, used once | Domain component, built only from tokens. **No new token** until a second product needs it (three-consumer rule). |

**Escape hatch (rare, tracked):** `/* wds-allow: <reason> <issue-link> */` suppresses a lint rule on one line. Every suppression is counted by `usage-scanner`, and a quarterly review turns repeated ones into system features or removes them.

## 8.10 Preventing teams from bypassing the system

| Guard rail | What it blocks | Where |
|---|---|---|
| Primitives never emitted (ADR-003) | `var(--wds-color-blue-600)`, which doesn't exist | Build |
| Tailwind defaults reset (ADR-008) | `bg-blue-600`, `p-4`, `rounded-lg`, `shadow-md`, `text-lg`, `font-bold` don't compile (verified by `check-dist` with the real Tailwind CLI) | Build |
| `@pongpakbn/eslint-plugin/no-dynamic-classnames` | class names built at runtime (`` `text-${role}` ``): Tailwind can't see them, so the utility silently doesn't exist. Found in our own Storybook foundations page. | Lint (error) |
| `@pongpakbn/eslint-plugin/no-raw-scale-utilities` | bare-number utilities Tailwind still accepts without a theme: `z-50`, `opacity-50`, `border-2`, `duration-300` | Lint (error) |
| `@pongpakbn/eslint-plugin/no-arbitrary-values` | `bg-[#123]`, `p-[13px]`, `text-[15px]`, `z-[999]` | Lint (error) |
| `@pongpakbn/eslint-plugin/no-raw-style-values` | hex/rgb/hsl, px values in `style={{…}}` | Lint |
| `@pongpakbn/eslint-plugin/no-visual-override` | color, typography or radius classes on `@pongpakbn/ui` components | Lint |
| `@pongpakbn/eslint-plugin/color-utility-role` | `bg-text-primary`, `text-surface-card` (role mismatch) | Lint |
| `@pongpakbn/eslint-plugin/no-deep-import` | `@pongpakbn/ui/src/...` imports and copies of DS components | Lint |
| `@pongpakbn/stylelint-config` | raw colors, `!important`, `z-index: <number>`, `font-family` declarations in product CSS | Lint |
| npm `overrides` + committed `package-lock.json` + CODEOWNERS | forking/patching `@pongpakbn/ui` (`patch-package` blocked in CI) | CI |
| `usage-scanner` dashboard | Tracks per-product adoption %, suppressions, deprecated usage, non-DS buttons/inputs (detects `<button className=` outside DS) | Weekly report |
| Design review checklist | Figma files detached from the library | Design QA |

Lint rules start as **warnings** for one minor release, then become errors.

## 8.11 Adding a new semantic token safely

1. **Search first.** Is there an existing token that expresses the intent? (Most requests end here.)
2. **RFC issue** with: proposed name (following §03 naming), purpose, ≥3 concrete usages (ideally across ≥2 products), and light and dark values.
3. **DS designer decision** within 2 business days: accept, map to existing, or decline with reasoning.
4. **PR** adds the token to **both** `light` and `dark` (token-lint enforces completeness), adds contrast pairs to `contrast-pairs.json`, and updates `vocabulary.json` if a new segment is needed.
5. CI: token-lint (refs, layers, completeness, contrast in all brands), build, visual tests.
6. Brand check: token-lint runs every brand automatically. If a brand fails contrast, that brand's owner is pinged to add an override **before** merge.
7. Docs: `$description` filled in, the Storybook Foundations page picks it up automatically.
8. Changeset (minor), Figma sync on release.

## 8.12 Adding a new component safely

1. Component RFC: problem, usage evidence, prior art (APG pattern, shadcn/Radix availability), API sketch, a11y plan, token needs (prefer semantic; justify any component tokens against the §03.3 policy).
2. Design spec in Figma using only library tokens and components.
3. Contract (`<name>.contract.md`) reviewed by DS designer, DS engineer and a11y champion **before code**.
4. Implementation behind the base contract (§05.2). Stories, play tests, axe in all themes, th/en, unit tests.
5. Released as **`@experimental`** (exported from `@pongpakbn/ui/experimental`, API may change in minors) for at least one minor, with ≥1 product using it.
6. Promoted to stable: moved to the main export, and SemVer guarantees apply.

## 8.13 Deprecating a token or component safely

1. Owner approves the deprecation (issue linked to the replacement).
2. Add `$deprecated` / `@deprecated`, alias to the replacement, and add a codemod (§8.6).
3. Announce in the changelog and Slack, and show usage counts per product.
4. Product teams migrate (DS offers pairing for the largest consumer).
5. At the next major: remove, leaving the codemod in place, and keep a "removed tokens" map in docs for one more major so search finds the replacement.

## 8.14 Brand policy: one house brand

Decided 2026-11-26, updated 2026-12-19. Every project uses the same brand, `default` (ReUI: Zinc neutrals with a neutral primary
action, light and dark). The earlier `mono`, `brand-a` and `brand-b` brands were removed when the system was consolidated into a
single ReUI design system (PR #85, 2026-12-12). `packages/brands/default` is now the only brand. See
[ui-checklist-and-lessons](../design/ui-checklist-and-lessons.md) for the rules that keep it consistent.

| Shared by every project | Per project |
|---|---|
| brand (`data-brand="default"`): colours, type, shape, density | `accent` (1 to 6) in the manifest: the project's tile colour in the Workspace |
| components, patterns, icons from `@pongpakbn/icons` | its own app icon and name |

Why: the projects are personal tools built and maintained by one person, not products sold or branded apart. One brand means one
set of colours to keep contrast-safe in light and dark, and a change lands in every app at once. Suites that share one look
(an office suite, a cloud console) tell their apps apart by an accent and an icon, not by a brand each.

The build still supports several brands (`packages/brands/<name>`, checked by token-lint). Add a separate brand only when a project:
- ships to other people as a product with its own name and identity, or
- is built for a client or organisation that has its own brand, or
- serves an audience clearly different from the rest.

Growing the house brand is a change to `default` itself, reviewed like any brand primitive change (8.2), so every project follows
it with no code change in the apps.
