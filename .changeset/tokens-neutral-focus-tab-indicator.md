---
"@pongpakbn/tokens": minor
---

Focus colour and the active tab marker are neutral by default: `color.focus.ring` and `color.control.border-focus` are gray (neutral 600 light, neutral 400 dark) instead of brand blue, and `color.nav.indicator` is black (neutral 950; neutral 50 in dark). All keep at least 3:1 contrast (checked in the token lint). Brands that want a colored focus ring can re-map these tokens.
