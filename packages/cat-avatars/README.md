# @pongpakbn/cat-avatars

Eight approved color cats in one shared React 19 component. Part of the Workspace Design System's fixed release group;
runtime dependency: React only. Artwork retains its fur colors in light and dark themes.

## Install in another app

Use the same private GitHub Packages setup as the other `@pongpakbn/*` packages, then:

```sh
npm install @pongpakbn/cat-avatars
npx cat-avatars-copy --to public/cat-avatars
```

Add the copy command to the app's prebuild step. Assets are served by that app; they do not load from Workspace or a
local computer. The copy command skips identical files and checks all conflicts before writing. On a deliberate package
upgrade, use `--force` to replace the previous images, or copy into a versioned folder and pass its URL as `assetBaseUrl`.

```tsx
import { CatAvatar } from '@pongpakbn/cat-avatars';

<CatAvatar cat="ginger" size={64} background="cream" alt="โปรไฟล์ของ Max" />

// A visible adjacent user name already identifies the person: keep alt empty.
<div>
  <CatAvatar cat="calico" size="md" background="sage" />
  <span>Mint</span>
</div>
```

## Stable cat IDs

| ID | Name | Portrait |
| --- | --- | --- |
| `ginger` | Marmalade | ส้มลายเสือ |
| `siamese` | Mocha | วิเชียรมาศ |
| `calico` | Peaches | สามสี |
| `tuxedo` | Domino | ทักซิโด้ |
| `british` | Pebble | บริติช ชอร์ตแฮร์ |
| `persian` | Cloud | เปอร์เซียครีม |
| `ragdoll` | Bluebell | แร็กดอลล์ |
| `tabby` | Maple | น้ำตาลลายเสือ |

Save these IDs in profile data, not file URLs or display names. `catAvatars` exposes the complete catalog; `isCatAvatarId`
validates persisted values. An unknown legacy ID falls back to Marmalade. The component does not store account data.

## Props

| Prop | Default | Values |
| --- | --- | --- |
| `cat` | `ginger` | The eight stable IDs above |
| `size` | `md` | `xs` 24, `sm` 32, `md` 40, `lg` 64, `xl` 96, `2xl` 128, or a positive pixel number |
| `background` | `cream` | `cream`, `sage`, `sky`, `rose`, `white`, `transparent`, or a CSS color |
| `alt` | `""` | User's accessible name when the image identifies them on its own |
| `assetBaseUrl` | `/cat-avatars` | Public directory URL, including an app base path or CDN if needed |
| `className`, `style` | — | Consumer customization without a package stylesheet |

Supports normal image attributes and React 19 `ref`. Fixed image dimensions prevent layout shift. No hooks or browser
APIs are used, so server rendering and Server Components work without a client boundary. Custom event handlers belong
in a client consumer as usual. The package excludes login, profile persistence, uploads and status indicators.

For a base path, copy the assets into the corresponding public folder and pass `assetBaseUrl="/portal/cat-avatars"`.
For a CDN use its real directory URL. `getCatAvatarSrc()` supplies the same URL logic for non-React image consumers.

## Workspace integration

`apps/workspace` imports this package and automatically copies assets before dev/build using `npm run avatars:copy`.
Try `/illustrations/#profile-colors`. Storybook has Playground, AllCats, Sizes, Backgrounds and BesideName stories;
its static asset mapping also uses the package's own images. The eight-cat collection is the shared set; Marmalade's
extra expressions remain separate design explorations.

The approved art palette is part of the avatar artwork, not a brand's feedback or action colors. Product surfaces still
use the Design System tokens. The avatar is a plain image, and interactive wrappers must supply their own accessible
button/link labels and focus indication.

## Development

From the repository root:

```sh
npm run avatars:build
npm run typecheck --workspace @pongpakbn/cat-avatars
npm run test --workspace @pongpakbn/cat-avatars
```

`npm run packages:build` and `npm run packages:test` include this package. Tests cover all eight assets, transparency and
circular crops, accessible labels, sizing, URLs under other app roots, SSR, React Server Components imports and safe
asset copying. 512 px WebP assets total about 196 KB; the 1024 px masters remain in `design/masters/` and are excluded
from the published npm files. Use `npm run assets:prepare --workspace @pongpakbn/cat-avatars` only when updating masters.

This directory is now the maintained source; the earlier standalone folder in the parent workspace is an archive.
