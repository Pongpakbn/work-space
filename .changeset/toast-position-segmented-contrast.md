---
"@pongpakbn/ui": minor
"@pongpakbn/tokens": patch
---

- `Toaster` takes `position` (`bottom-end` default, `top-end`, `top-center`, `bottom-center`). Toasts are easier to
  read: label-lg title, body-md description, a 20px icon, more padding and a tone stripe on the start edge.
- `SegmentedControl` `subtle`: the selected segment has a `border-strong` border. Its fill alone was about 1.1:1
  (light) and 1.2:1 (dark) against the track, and its shadow does not show in dark mode (WCAG 1.4.11).
  Contrast pairs now check `border.strong` against `background.subtle` and `surface.overlay`.
