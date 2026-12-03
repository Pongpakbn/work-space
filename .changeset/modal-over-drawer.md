---
'@pongpakbn/ui': patch
---

A `Modal` opened from inside a `Drawer` now opens above it. The Modal's scrim, which also holds the dialog, was on
`layer.overlay` (300); the dialog's own `z-modal` only counted inside that layer, so it stayed below the Drawer's content
(`layer.modal`, 400) and opened behind it. The scrim is now on `layer.modal`, so the later Modal paints on top and its
scrim dims the Drawer too.
