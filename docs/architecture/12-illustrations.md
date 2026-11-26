# 12 — Illustrations (draft, prototype)

Status: **prototype** on branch `proto/illustrations`. Six sample illustrations in the Notionaly style, a trace step and a gallery page in the
Workspace (`/illustrations/`). Not a published package yet.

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
light mode. In the prototype this is the `.wds-illustration` class in the Workspace CSS; in a package it ships with the component.

## 12.3 How an illustration is made

1. Generate or draw it as a 4:3 PNG, ink on white, from the brief in `packages/illustrations/art/BRIEF.md` (the Notionaly raster
   spec adapted to this set, plus one subject line). The prototype set was generated with Codex (`codex exec`, built-in image
   generation) from that brief.
2. Save it as `art/<n>-<name>.png` and add it to `art/catalog.json` with a title and when to use it.
3. Run `node packages/illustrations/scripts/build.mjs`. It traces the ink into one SVG fill path in `currentColor` (potrace),
   drops the white, and writes `svg/<name>.svg` and the gallery data.
4. Check it in the Workspace at `/illustrations/`, in light and dark.

## 12.4 Accessibility

- Decorative by default: `aria-hidden="true"`, no alt text, because the heading and text beside it say the same thing.
- If an illustration is the only content that explains something, give it a text alternative instead (`role="img"` and a label).
- Never place doodles behind text; keep text contrast on the plain surface.

## 12.5 Open questions before a package

- Publish as `@pongpakbn/illustrations` (React components like `@pongpakbn/icons`) and add an `illustration` slot to
  `EmptyState` (its `icon` slot puts media in a small round icon box, too small for an illustration).
- Avatars: a few default avatars (hair and build), not one person for everyone.
- Project-specific characters (a mascot per app) live in the same package under the app's name, so every character is drawn to
  the same rules and seen together.
