---
"@pongpakbn/tokens": patch
"@pongpakbn/ui": patch
---

Tabs `pill`: the active tab now uses the `nav.item-background-active` / `nav.item-foreground-active` tokens instead of `action.primary.subtle`, and the `mono` brand's `nav.item-background-active` is stronger (neutral.200 light, neutral.700 dark). Before, the selected pill was nearly the same as the surface in `mono`, so only the text colour showed the active tab.
