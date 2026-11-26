# 12 — Illustrations

Status: **`@pongpakbn/illustrations`**, 11 illustrations in the Notionaly style, React components like `@pongpakbn/icons`, shown
through the `illustration` slot of `EmptyState` and `ErrorState` (`@pongpakbn/ui`). Gallery: the Workspace at `/illustrations/`.

```tsx
import { EmptyState } from '@pongpakbn/ui';
import { EmptyBoxIllustration } from '@pongpakbn/illustrations';

<EmptyState illustration={<EmptyBoxIllustration />} title="ยังไม่มีรายจ่าย" description="บันทึกรายการแรกได้เลย" primaryAction={…} />
```

## 12.1 What they are for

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
- **One or two solid black masses** anchor the picture, normally hair and trousers. Garments stay white with an outline.
- **Faces almost empty.** Closed eyes as two short downward arcs, a tiny hook nose, a small curved mouth.
- **Sparse.** Ink covers about 10% of the frame, the subject about 60%, with margins all round; a scatter of tiny dots, dashes
  and tick lines; no scenery, no ground line, no frame.
- **People doing one ordinary thing.** Adults about 6.5 heads tall, tube limbs, mitten hands. Not chibi, not kawaii.
- **4:3 landscape**, shown at 200 px wide or more; smaller than that, use an icon.
- **Original drawings only.** Match the style, never another illustration's composition.

Dark mode: a single ink inverts, so the ink becomes light on the dark surface (as Notion does) rather than a bright "paper"
card that glares on a dark page. To keep the solid masses (hair, trousers) from becoming the brightest thing on the page, the ink
uses the muted text colour in dark mode (`--wds-color-text-muted`, about 7.6:1 on a card in mono) and the primary text colour in
light mode. The rule is the `.wds-illustration` class in `@pongpakbn/ui` styles.css, which every app already imports; each illustration carries the class.

## 12.3 How an illustration is made

1. Generate or draw it as a 4:3 PNG, ink on white, from the brief in `packages/illustrations/art/BRIEF.md` (the Notionaly raster
   spec adapted to this set, plus one subject line). The prototype set was generated with Codex (`codex exec`, built-in image
   generation) from that brief.
2. Save it as `art/<n>-<name>.png` and add it to `art/catalog.json` with a title and when to use it.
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
- Avatars: a few default avatars (hair and build), not one person for everyone.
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

Not needed now: **avatars**. Neither app shows a user avatar, so no avatar variants until one does. `avatar` stays in the set
as a sample.

Next order (same `art/BRIEF.md`, one subject line each):
1. `error`: a person calmly untangling a knotted string or picking up spilled papers, unbothered.
2. `offline`: a person holding a phone up, looking at a small dashed cloud with a gap in it, patient.
3. `done`: a person stretching both arms up, relaxed and pleased, a few tick lines around.
4. `conversation` (riphsa): two empty speech-bubble outlines, one from a person speaking, no letters inside.
5. `savings` (vaultessed): a person dropping a coin into a jar, a few coins inside.
