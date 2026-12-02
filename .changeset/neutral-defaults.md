---
"@pongpakbn/ui": minor
---

Components no longer assume one product's defaults.

- `SignedAmount` has no built-in currency. It takes `currency` from the new `WdsProvider` `currency` prop (`<WdsProvider lang="th" currency="THB">`), or from its own `currency` prop; with neither it shows a plain signed number. **Breaking:** apps that relied on the old THB default must set `currency` on `WdsProvider` (one line) or the `฿` disappears.
- `Stepper` reads its screen-reader status words ("เสร็จแล้ว" / "Completed", "ขั้นตอนปัจจุบัน" / "Current step") from `WdsProvider` like every other component, instead of defaulting to English. `statusText` still overrides them. It is now a client component.
