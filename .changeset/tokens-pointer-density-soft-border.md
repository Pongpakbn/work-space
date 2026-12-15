---
"@pongpakbn/tokens": minor
---

Controls follow the pointer by default: `size.control.md` is 36px and `sm` 32px under `@media (pointer: fine)`; on touch `md` stays 40px and `sm` rises from 32px to 40px. `data-density="compact"` still wins. Add `color.control.border-soft` and the opt-in `data-control-border="soft"` attribute (about 1.5:1, below WCAG 1.4.11, never applied under `data-contrast="more"`); the default control border stays at 3:1.
