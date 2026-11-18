---
"@pongpakbn/ui": patch
---

Docs and tests only: the install guide and the `@pongpakbn/ui` README now tell products to use the design system's `cn` instead of stock `tailwind-merge` (which silently drops `text-caption` and the other type roles before a text colour, so text renders at 16px). Added tests covering `text-caption` with a colour and with a product CSS variable.
