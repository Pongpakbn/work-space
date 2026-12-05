# 12 — Illustrations

Status: **`@pongpakbn/illustrations`**, 46 illustrations in the Notionaly style, React components like `@pongpakbn/icons`, shown
through the `illustration` slot of `EmptyState` and `ErrorState` (`@pongpakbn/ui`). Gallery: the Workspace at `/illustrations/`.

```tsx
import { EmptyState } from '@pongpakbn/ui';
import { EmptyBoxIllustration } from '@pongpakbn/illustrations';

<EmptyState illustration={<EmptyBoxIllustration />} title="ยังไม่มีรายจ่าย" description="บันทึกรายการแรกได้เลย" primaryAction={…} />
```

## 12.1 What they are for

The selected **Cat waking up** loading companion is available as
`@pongpakbn/illustrations/waking-cat`. It uses the existing cat drawing, two gentle head/tail transforms,
and a crisp two-pose eyelid blink; there is no animation runtime or frame-by-frame JavaScript.
`motion="auto"` respects reduced motion, with explicit `play` and `pause` for previews.
Pass it to `<LoadingState indicator={<WakingCatIllustration />} />` to replace the spinner while keeping
the loading delay, localized live announcement, slow-loading message, and skeleton precedence.
The Workspace shows the selected animation at `/illustrations/#cat-loading` with a play/pause control.
No alternative loading poses are included.

The Workspace gallery includes a separate **Logo** category for the four selected identity marks:
Workspace C (“แมวเฝ้าหน้า Workspace”), Clovork's latest F half-body cat pressing a C stopwatch,
and the published RiPhSa and Vaultessed cat logos. Files live in `apps/workspace/public/logos/`:
`workspace.webp` (15,912 bytes), `clovork-f.webp` (17,696 bytes), `riphsa.png`, and `vaultessed.png`.
The published sources are `https://riphsa.vercel.app/logo.png` and
`https://vaultessed.vercel.app/brand/logo.png`, verified on 2026-11-29.

`lib/project-logos.ts` supplies the selected marks to the sidebar, home tiles/list, project detail
headings, and Logo gallery. Workspace uses `SidebarBrand`'s logo slot; its `app/favicon.ico`,
`app/icon.png`, and `app/apple-icon.png` provide browser metadata. White logo tiles stay readable in
both themes, including the collapsed sidebar. Logo assets stay separate from the shared illustration
catalog. Only selected assets ship; draft option galleries and unused candidates are excluded.
Source masters and prompts remain under `icon-drafts/gpt-cat/logos/` in the parent workspace.
The approved Clovork mark is also deployed to its app and app icons through
[Clovork PR #6](https://github.com/Pongpakbn/clovork/pull/6).

Icons stay as they are (`@pongpakbn/icons`, clean line icons). Illustrations are the friendlier, hand-drawn layer that gives a
page some character:

| Use | Example |
|---|---|
| Empty states | nothing created yet, no search results, all done |
| Error pages | 404, offline |
| Characters | a project mascot, a default avatar, personas in onboarding |
| Decoration | doodles in a corner or an empty background |

They are decorative: the heading and text next to them carry the meaning (12.4).

## 12.2 Style: Notionaly

The set follows **Niyam's Notionaly** (github.com/niyamvora/niyam-notionaly, MIT, Copyright (c) 2026 Niyam Vora), a measured spec
for monochrome hand-drawn illustration in the Notion style. Every illustration matches it so the set reads as one family:

- **One ink.** Warm near-black brush-pen ink and white paper, no colour, no grey values (a mid-tone is the same ink, faded).
  In the product the ink becomes `currentColor`, so it follows the brand and the mode.
- **Tapered line.** Strokes swell in the middle and thin to a point at each end, with a slight confident wobble and small gaps.
  Not an even monoline (that is what icons use).
- **One or two solid black masses** anchor the picture: the cat's collar. Everything else stays white with an outline.
- **Faces almost empty.** Small open eyes with a solid pupil under a slightly heavy lid (awake, calm, a little unimpressed),
  a tiny nose, a few whiskers.
- **Sparse.** Ink covers about 10% of the frame, the subject about 60%, with margins all round; a scatter of tiny dots, dashes
  and tick lines; no scenery, no ground line, no frame.
- **Our cat doing one ordinary thing.** Every illustration stars the same character, a fluffy white long-haired cat with
  tufted ears and a collar with a round tag, drawn from the owner's photos. No people (since 2026-11-28; the first set used
  adults). Long fur only as light strokes on the outline, never texture. Not chibi, not kawaii.
- **4:3 landscape**, shown at 200 px wide or more; smaller than that, use an icon.
- **Original drawings only.** Match the style, never another illustration's composition.

Dark mode: a single ink inverts, so the ink becomes light on the dark surface (as Notion does) rather than a bright "paper"
card that glares on a dark page. To keep the solid masses (the collar) from becoming the brightest thing on the page, the ink
uses the muted text colour in dark mode (`--wds-color-text-muted`, about 7.6:1 on a card in mono) and the primary text colour in
light mode. The rule is the `.wds-illustration` class in `@pongpakbn/ui` styles.css, which every app already imports; each illustration carries the class.

## 12.3 How an illustration is made

1. Generate or draw it as a 4:3 PNG, ink on white, from the brief in `packages/illustrations/art/BRIEF.md` (the Notionaly raster
   spec adapted to this set, plus one subject line). The prototype set was generated with Codex (`codex exec`, built-in image
   generation) from that brief.
2. Save it as `art/<n>-<name>.png` and add it to `art/catalog.json` with a category, a title and when to use it.
3. `npm run trace --workspace @pongpakbn/illustrations`: traces the ink into one SVG fill path (potrace) and drops the white,
   writing `svg/<name>.svg`.
4. `npm run generate --workspace @pongpakbn/illustrations`: lints the SVGs against the catalog and writes the React components
   (`<Name>Illustration`, `illustrationCatalog`). CI fails if the generated file is stale.
5. Check it in the Workspace at `/illustrations/`, in light and dark, then add a changeset (the package versions with the core group).

## 12.4 Accessibility

- Decorative by default: `aria-hidden="true"`, no alt text, because the heading and text beside it say the same thing.
- If an illustration is the only content that explains something, give it a text alternative instead (`role="img"` and a label).
- Never place doodles behind text; keep text contrast on the plain surface.

## 12.5 Open questions
- Avatars: `avatar` is the original sample. The six square `avatar-*` assets form the new profile collection (12.9).
- Project-specific characters (a mascot per app) live in the same package under the app's name, so every character is drawn to
  the same rules and seen together.

## 12.6 Where illustrations go (survey of vaultessed and riphsa, 2026-11-26)

Read from both apps' `master`. Rule: illustrations go on **page-level** empty, error and done states (`EmptyState` /
`ErrorState` at the default size, error and 404 pages). Small states inside a card or a dialog (`size="sm"`) keep the icon.

| Situation | Where today | Illustration |
|---|---|---|
| Nothing created yet | vaultessed: expenses, incomes, bills, budgets of the month, savings goals, upcoming bills · riphsa: empty vault | `empty-box` (have) |
| A search or filter matched nothing | vaultessed: expenses, incomes (filters) · riphsa: vault search "ไม่พบ…ที่ตรงกับ" | `no-results` (have) |
| Page not found | vaultessed `not-found.tsx` · riphsa has none (Next.js default) | `not-found` (have) |
| Something went wrong / could not load | both `error.tsx` "เกิดข้อผิดพลาด", riphsa vault load failed, vaultessed finance settings | **`error`** (new) |
| Offline | riphsa offline page "ไม่มีอินเทอร์เน็ต" | **`offline`** (new) |
| All done | riphsa review complete "ทบทวนครบแล้ว!" | **`done`** (new) |
| Start a conversation | riphsa chat "ฝึกสนทนา" before the first message | **`conversation`** (new, riphsa) |
| No savings goal yet | vaultessed goals "ยังไม่มีเป้าหมายออม" | **`savings`** (new, vaultessed) |
| No chart data yet | vaultessed cash flow and report charts | `empty-box`, or a later `chart-empty` if the reports page wants its own |
| Welcome / sign in | both login pages | `cat` as a mascot is optional; not needed for the first release |

The original survey did not require avatar variants. A profile collection was subsequently requested on 2026-12-02;
it is available in the gallery for profile use without changing either app's account interface (12.9).

Next order (same `art/BRIEF.md`, one subject line each):
1. `error`: a person calmly untangling a knotted string or picking up spilled papers, unbothered.
2. `offline`: a person holding a phone up, looking at a small dashed cloud with a gap in it, patient.
3. `done`: a person stretching both arms up, relaxed and pleased, a few tick lines around.
4. `conversation` (riphsa): two empty speech-bubble outlines, one from a person speaking, no letters inside.
5. `savings` (vaultessed): a person dropping a coin into a jar, a few coins inside.

## 12.7 The full set: which illustration for which state (2026-11-28)

The cat covers every page-level state both apps meet. Pick the row, use its component and illustration, and write the copy in
the app's voice (the Thai lines are starting points: say what happened and what to do next, never blame the user).

### Error codes and failures (`ErrorState`)

| Situation | Code | `ErrorState kind` | Illustration | Title / description (TH) | Action |
|---|---|---|---|---|---|
| Page or record not found | 404 | `not-found` | `not-found` | ไม่พบหน้านี้ / ลิงก์อาจเก่า หรือหน้าถูกย้ายไปแล้ว | กลับหน้าแรก |
| Signed out, session expired | 401 | `forbidden` | `unauthorized` | เซสชันหมดอายุ / เข้าสู่ระบบอีกครั้งเพื่อทำต่อ | เข้าสู่ระบบ |
| No permission | 403 | `forbidden` | `forbidden` | ไม่มีสิทธิ์เข้าถึง / ขอสิทธิ์จากเจ้าของ หรือกลับไปหน้าก่อน | กลับหน้าก่อน |
| Too many requests | 429 | `generic` | `too-many-requests` | ช้าลงหน่อยนะ / รอสักครู่แล้วลองใหม่ | ลองอีกครั้ง |
| Something broke | 500 | `server` | `error` | เกิดข้อผิดพลาด / ลองอีกครั้ง ถ้ายังไม่ได้ ส่งรหัสด้านล่างให้เรา | ลองอีกครั้ง + `errorId` |
| Down for maintenance | 503 | `server` | `maintenance` | กำลังปรับปรุงระบบ / กลับมาใหม่ในอีกสักครู่ | ลองอีกครั้ง |
| Took too long | 504, client timeout | `generic` | `timeout` | ใช้เวลานานเกินไป / การเชื่อมต่ออาจช้า ลองอีกครั้งได้เลย | ลองอีกครั้ง |
| No connection | offline | `offline` | `offline` | ไม่มีอินเทอร์เน็ต / ลองใหม่เมื่อกลับมาออนไลน์ | ลองอีกครั้ง |

### Empty states (`EmptyState`)

| Situation | `variant` | Illustration | Title / description (TH) |
|---|---|---|---|
| Nothing created yet | `first-use` | `empty-box` | ยังไม่มีรายการ / เพิ่มรายการแรกแล้วจะเห็นสรุปที่นี่ |
| Search or filter matched nothing | `no-results` | `no-results` | ไม่พบสิ่งที่ค้นหา / ลองคำที่สั้นลง หรือล้างตัวกรอง |
| Queue empty for now | `cleared` | `cat-waking` | ยังไม่มีอะไรให้ทำ / เดี๋ยวมีงานใหม่จะขึ้นที่นี่ |
| All done | `cleared` | `done` | เสร็จครบแล้ว / พักได้เลย |
| No notifications | `cleared` | `no-notifications` | ไม่มีการแจ้งเตือนใหม่ |
| Trash is empty | `cleared` | `empty-trash` | ถังขยะว่าง |
| No chart data yet | `first-use` | `no-chart-data` | ยังไม่มีข้อมูลพอสำหรับกราฟ / บันทึกรายการเพิ่มแล้วกราฟจะขึ้นเอง |
| Drop a file to import | `first-use` | `upload` | ลากไฟล์มาวางที่นี่ / หรือเลือกไฟล์จากเครื่อง |
| Feature not built yet | `first-use` | `coming-soon` | เร็ว ๆ นี้ / กำลังทำอยู่ |

### System moments (a `Card` or a page section, not an error)

| Moment | Illustration | Where |
|---|---|---|
| Welcome, first sign-in | `welcome` (or `cat` as a smaller mascot) | login, onboarding |
| A long wait (more than about 2 s) | `loading` | page-level loading only; short waits keep the skeleton or spinner |
| Saved and synced | `synced` | a confirmation page or sheet; a toast keeps the icon |
| Something new | `update-available` | "what's new" card, service-worker update prompt |
| A calm pause | `cat-sit` | welcome back, quiet pages |
| A playful pause | `cat-yarn` | the sign-in background (with `unauthorized`), quiet pages |
| Default avatar | `avatar` | in a round crop (see the gallery) |
| Decoration | `doodles` | corners only, never behind text |

### Activities (category `activities`)

Drawn first for one product, now shared: every drawing here is a general moment, named and described without a product
(2026-12-03). A product picks the one that fits its own copy; none belongs to a product.

| Situation | Illustration | First drawn for |
|---|---|---|
| A chat or thread before the first message | `conversation` | riphsa chat |
| A reading list or library with nothing to read yet | `cat-reading` | riphsa articles |
| Items waiting for the person (cards to review, tasks to check) | `review-due` | riphsa review |
| Audio, voice or microphone prompt | `listening` | riphsa listen and repeat |
| A goal to save or build toward, before there is one | `savings` | vaultessed goals |
| Something due soon: deadline, renewal, payment, event | `date-ahead` (was `bills-due`) | vaultessed bills |
| Importing or processing a long document or list | `paperwork` (was `statement-import`) | vaultessed statement import |
| A limit, quota or budget went over | `over-limit` (was `over-budget`; calm: say how much is over and what to do) | vaultessed budgets |

A new drawing goes into the shared set only when it reads as a general moment. A drawing that only makes sense in one
product stays in that product.

## 12.8 Display rules

- **Page level only.** An illustration goes on full pages and page-level states at the default (`md`) or `lg` size of
  `EmptyState`/`ErrorState`. A state inside a card, a dialog, a table row or a toast (`size="sm"`) keeps the icon.
- **Size.** At least 200 px wide; about 240 px in a page state, up to 320 px on a full error page (404, 500, offline,
  maintenance). Never below 200 px: use the icon instead. Keep the 4:3 box; do not crop, except `avatar` in a round frame.
- **One per screen.** Never two illustrations in view at once; `doodles` count as one.
- **Order.** Illustration, then the heading, then one or two lines of description, then at most one primary and one secondary
  action. The heading says what happened; the illustration never carries meaning on its own (decorative, `aria-hidden`).
- **Errors show a code only when support needs it:** pass `errorId` to `ErrorState` for 500-class failures; 401, 403 and 404
  need no code on screen.
- **Tone.** Calm, never alarming: no red, no warning icons next to the cat. The kind's danger tone stays on the icon variant only.
- **Light and dark.** Nothing to do: the ink is `currentColor` through `.wds-illustration` and follows the mode.
- **Exception: the sign-in background.** `AuthBackdrop` in `@pongpakbn/auth` shows `unauthorized` and `cat-yarn`
  together, cropped to their ink, at 10-15% opacity behind the sign-in card (docs/design/auth-screens.md decision 12).
  It follows the background rules (faint, `aria-hidden`, no pointer input, never behind text) rather than this list.
- **Motion.** None by default. If a page animates the `loading` cat, respect `prefers-reduced-motion`.

## 12.9 Profile collection (2026-12-02)

Six original 1:1 cat portraits: `avatar-calm`, `avatar-curious`, `avatar-glasses`, `avatar-listening`,
`avatar-cozy`, `avatar-wave`. Unlike page illustrations, these are designed for profile sizes of 32–128 px and circular crops;
use the square viewBox as supplied, without the original landscape avatar's scale/translate workaround.
Use a plain surface behind the single ink so the white face stays readable. In dark mode the React SVG ink follows
`currentColor` with the existing muted-ink treatment. Give an avatar a `label` when it identifies a person; omit it when
an adjacent name already provides that information. Do not use these illustrations as status indicators.

Three 1600×640 background compositions (`background-corners`, `background-orbits`, `background-confetti`) leave the
central content area clear. Render with 10–15% opacity and keep text within the central 60%; side-aligned text needs a
separate solid surface. Decorative backgrounds must remain `aria-hidden` and must not capture pointer input.
They are wide compositions, not seamless repeating tiles. Mobile layouts may crop out the decoration.

Four 512×512 native SVG spots (`spot-spark`, `spot-leaf`, `spot-orbit`, `spot-notes`) decorate covers and headings.
They use tapered filled shapes adapted from the upstream MIT `taper.py` method. Existing UI icons stay unchanged.

The source portraits were generated separately with the built-in image tool, then traced with potrace into the package's
single-path SVG format. Original masters are `art/34-avatar-calm.png` through `art/39-avatar-wave.png`.
The parent workspace's `icon-drafts/avatar-suite/` contains the reproducible export tool, prompts, preview and SVG/PNG/WebP
downloads. All assets are original; no upstream reference-library or excluded showcase artwork is redistributed.
The initial avatar/background pairing prototype remains in the parent workspace's `icon-drafts/avatar-suite/`.
Production profile selection uses the approved eight-color-cat component described below.

## 12.10 Color cat profiles (2026-12-02)

The requested color exploration adds eight distinct cat portraits: ginger, Siamese, calico, tuxedo, British shorthair,
cream Persian, bicolor Ragdoll, and brown tabby. Natural flat fur colors and tapered warm ink keep them related to the
original drawing family while face shapes, ears, coat lengths and markings distinguish each cat.

These are full-color raster portraits with real alpha; they preserve fur colors in both themes. The shared maintained
source is now `packages/cat-avatars`, exported as `@pongpakbn/cat-avatars`. It includes `CatAvatar`, the catalog and stable
cat IDs, sizes, background presets and a copy-assets command. It stays separate from the single-path, currentColor
illustration catalog. The Workspace gallery at `/illustrations/#profile-colors` imports the shared component directly;
its predev/prebuild steps copy the package's eight optimized 512 px WebP files into `public/cat-avatars/` automatically.
Storybook also maps the same package assets. The package joins the fixed release group and the root build/test pipeline.

Image files are original, generated individually with the built-in image tool. Approved 1024 px masters are preserved in
`packages/cat-avatars/design/masters/`; optimized assets total about 196 KB. The parent workspace's
`icon-drafts/avatar-suite/color/brief.json` preserves the prompt set and its `exports/` directory holds the earlier PNG
and WebP downloads. Previous app-local catalogs and duplicate image copies were archived outside the repository;
the production gallery depends only on the shared package.

## 12.11 Marmalade expressions (2026-12-02)

The selected ginger cat, Marmalade, now has a dedicated six-pose collection: the original front-facing portrait,
curious three-quarter head tilt, round glasses, over-ear headphones, gently closed eyes, and a raised greeting paw.
All retain the original orange-tabby palette, cream muzzle and chest, amber eyes, charcoal collar and golden tag.
The five new portraits are individual image edits using the original Marmalade master as reference; the calm portrait
reuses that original. PNG/WebP assets retain real transparency and their original colors in both themes.

This expression exploration stays outside the production avatar collection. The parent workspace's
`icon-drafts/avatar-suite/marmalade/` holds the complete prompts, raw edits, transparent and white-background 1024 px
exports, a six-up sheet, and the local pairing preview. Production uses the eight distinct cats selected by the user.
