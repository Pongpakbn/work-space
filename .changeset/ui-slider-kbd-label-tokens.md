---
"@pongpakbn/tokens": minor
"@pongpakbn/ui": minor
---

Gaps found while migrating a real app:

- **`color.label.{success,warning,danger,info}.{background,foreground,solid}`**: categorical chip/mark colours that stay coloured in every brand. The Mono brand turns `feedback.success` and `info` gray on purpose, so a label that must keep its meaning (a memory status, a tag) can't use them. 4 hues x 3 roles, contrast-gated in all 8 themes (foreground on its background, the page and the card at 4.5:1; solid marks at 3:1).
- **`radius.container.xl`** (24px) for large hero surfaces such as a flashcard.
- **`Slider`**: Radix slider (single value or a range) with a visible label or `aria-label`, `showValue`, `onValueCommit`; same control tokens as Switch.
- **`Kbd`**: keyboard key / shortcut hint at the 12px caption size.
- **`SegmentedControl`**: new `scrollable` prop for a row of short options (e.g. 6+ language codes); the track scrolls sideways instead of overflowing.
- Docs: "Using the packages in a product" in the README (private GitHub Packages: token, `.npmrc`, CI, Vercel, which styles to import).
