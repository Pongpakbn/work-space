# 12 — Illustrations (draft, prototype)

Status: **prototype** on branch `proto/illustrations`. Six sample illustrations, a build step and a gallery page in the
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

## 12.2 Style

One look for every project, in the spirit of the house brand (08, 8.14):

- **One ink, the text colour.** Every line and fill is `currentColor`, so an illustration takes the text colour it sits in,
  follows the brand and turns light in dark mode with no second set. No grey shades, no colour fills.
- **Hand-drawn line.** A single ink line with a gentle wobble, not a sketchy double line. Filled shapes (eyes, hair, a nose)
  are solid ink.
- **Artboard 240 x 180**, transparent background, the subject centred with air around it; a ground line where the subject stands.
- **Line weight 2.4 units** on that artboard. Do not scale an illustration below about 96 px wide; under that, use an icon.
- **Simple and friendly.** Few elements, rounded joins, dot eyes. Readable at a glance at 160 to 240 px.
- **Original drawings only.** No traced or copied artwork from other products or libraries.

## 12.3 How an illustration is made

1. Draw it clean in `packages/illustrations/src/<name>.svg` on the 240 x 180 artboard: straight paths, curves and circles,
   `stroke` only, `fill="currentColor"` for solid parts, optional `stroke-dasharray` for dashed trails.
2. Add it to `src/catalog.json` with a title and when to use it.
3. Run `node packages/illustrations/scripts/sketch.mjs`. It redraws every shape with rough.js as a hand-drawn line (fixed seeds,
   so a rebuild draws the same lines) into `svg/<name>.svg` and the gallery data.

A drawing can also start by hand or in an image tool; it then needs to be traced to clean paths for step 1, so it can take the
text colour and the shared line.

**Prompt for an image tool** (to sketch ideas before tracing):
> Minimal hand-drawn illustration, single black ink line on a transparent background, slightly wobbly pen line of even weight,
> rounded line ends, solid black only for small details like eyes or hair, no shading, no grey, no colour, no text, simple
> friendly shapes, lots of empty space, 4:3 artboard. Subject: <subject>.

## 12.4 Accessibility

- Decorative by default: `aria-hidden="true"`, no alt text, because the heading and text beside it say the same thing.
- If an illustration is the only content that explains something, give it a text alternative instead (`role="img"` and a label).
- Never place doodles behind text; keep text contrast on the plain surface.

## 12.5 Open questions before a package

- Publish as `@pongpakbn/illustrations` (React components like `@pongpakbn/icons`) and add an `illustration` slot to
  `EmptyState` (its `icon` slot puts media in a small round icon box, too small for an illustration).
- Project-specific characters (a mascot per app) live in the same package under the app's name, so every character is drawn to
  the same rules and seen together.
