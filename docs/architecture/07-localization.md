# 07 — Localization architecture (Thai + English)

**Assumptions:** Thai (`th-TH`) is the primary locale and English (`en`) is secondary. Display timezone is `Asia/Bangkok` and data is stored as UTC ISO 8601. English formatting follows `en-GB` conventions (day-month order, 24-hour clock) to match Thai expectations and avoid MM/DD ambiguity. Every example output below was produced by the Node 24 `Intl` APIs, except rows marked "DS formatter", which specify `@pongpakbn/i18n` behavior.

## 7.1 Ownership

| Concern | Owner | Location |
|---|---|---|
| Formatting functions (number, currency, percent, date, relative time) | DS | `@pongpakbn/i18n/format` |
| DS-internal strings ("Close", "Next month", "Loading…", "Remove {label}") | DS | `@pongpakbn/i18n/messages/{th,en}.json` |
| Script-specific typography (line-height, letter-spacing) | DS | `semantic/locale-th.tokens.json` → `:lang(th)` |
| Font stacks and files | Brand package | `brands/<b>/tokens/primitives.tokens.json`, `brands/<b>/fonts/` |
| Product copy, translation keys, i18n library choice (FormatJS/next-intl/i18next) | Product | `apps/<p>/src/locales/` |

The DS doesn't depend on a product's i18n library. `<I18nProvider locale="th" messages={overrides}>` from `@pongpakbn/i18n` provides the locale and DS-string overrides, and products bridge their library into it in one line.

## 7.2 Font stack and fallback strategy

```text
font-family: "<Brand Latin>", "<Brand Thai>", system-ui, -apple-system, "Segoe UI",
             "Leelawadee UI", Thonburi, sans-serif;
```

| Rule | Why |
|---|---|
| **Latin face first, Thai face second** | Browsers pick per glyph. Latin glyphs come from the Latin face (better Latin design) and Thai from the Thai face. If one family covers both well (IBM Plex Sans Thai, Prompt), list it alone. |
| Thai faces are chosen **per brand** from a vetted list: Noto Sans Thai (loopless, neutral UI), Noto Sans Thai Looped (looped, long-form readability), IBM Plex Sans Thai, Sarabun, Prompt/Kanit (display only), Anuphan | Licensed (OFL), complete Thai coverage incl. rare tone/vowel combos, matching weights 400–700 |
| OS fallbacks `Leelawadee UI` (Windows) and `Thonburi` (Apple) before `sans-serif` | Avoids Tahoma/old Angsana fallback, which has much smaller metrics |
| Self-host WOFF2 with `unicode-range` split: Thai `U+0E00-0E7F, U+200B-200D` and Latin | Thai pages download only what they use. Thai subsets are ~30–40 KB per weight. |
| Preload only the body regular + semibold Thai and Latin files | LCP |
| `font-display: swap` plus a metric-matched fallback `@font-face` (`size-adjust`, `ascent-override`, `descent-override`) | Prevents layout shift, critical for Thai because fallback metrics differ a lot |
| Max 2 families × 3 weights per brand | Performance budget: ≤ 150 KB fonts on first load |

## 7.3 Thai typography rules

| Rule | Value / detail |
|---|---|
| Line height | Body **1.75**, labels **1.5**, headings 1.5, display 1.4 (vs 1.5 / 1.25 / 1.25 / 1.1 for English), applied automatically by `:lang(th)` token overlay. Thai stacks up to 4 levels (consonant, upper vowel, tone mark, lower vowel), so Latin line-heights clip marks. |
| Letter spacing | Always **0** under `:lang(th)`. Tracking detaches combining marks from their consonants. |
| Minimum size | Thai body ≥16px, secondary ≥14px. 12px (`caption`) only for numerals and short labels. Thai x-height reads ~10–15% smaller than Latin at the same size. |
| Weight | Avoid 300 and below (thin Thai strokes break up). Bold emphasis uses semibold (600). |
| Italic | Don't use for Thai emphasis (most Thai faces have no true italic, so the browser synthesizes an oblique). Use weight or color. `font-synthesis: none` on `:lang(th)`. |
| Uppercase | `text-transform: uppercase` has no effect on Thai, so labels look inconsistent between languages. Don't rely on case for hierarchy. |
| Line breaking | Thai has no spaces between words. Browsers use dictionary segmentation (ICU), so keep `word-break: normal`. **Never** `word-break: break-all` on Thai content. For long URLs or IDs use `overflow-wrap: anywhere` on that element only. Brand names that mustn't split: `white-space: nowrap` on a `<span>`. |
| Wrapping quality | `text-wrap: pretty` on paragraphs, `text-wrap: balance` on headings (both degrade gracefully). |
| Vertical rhythm | Controls use the same height in both languages. Labels are vertically centered by line-height, not padding hacks. Verify with stacked-mark strings like "ปั่นป่วน", "ฟ้ำ", "กุ้ง". |

## 7.4 Truncation and line-height rules

| Situation | Rule |
|---|---|
| Single-line truncation | CSS `text-overflow: ellipsis` + `overflow: hidden` + `white-space: nowrap`. Full text available via `title` **and** a Tooltip on focus. |
| Multi-line truncation | `line-clamp: N` (with `-webkit-` prefix). The container height comes from the line-height token, so Thai (1.75) gets taller boxes automatically. Never fixed pixel heights. |
| JS truncation | Only with `Intl.Segmenter(locale, { granularity: 'grapheme' })`. Never `str.slice()`, which can strip a tone mark off its consonant. Word-aware: `granularity: 'word'` (`"สวัสดีครับยินดีต้อนรับ"` → `["สวัสดี","ครับ","ยินดี","ต้อนรับ"]`). |
| Buttons, Tabs, nav labels | **Don't truncate.** Allow wrapping to 2 lines on mobile, or shorten the copy. Design for the longer of th/en. |
| Table cells | Truncate with Tooltip, or wrap for primary columns. Numbers never truncate. |
| Overflow clipping | `overflow: hidden` containers need ≥0.1em vertical padding on Thai text, or upper marks clip. Built into Input, Select and Badge. |

## 7.5 Number, currency and percentage formatting

`@pongpakbn/i18n` wraps `Intl` with cached formatters and DS defaults. Products never call `toFixed()` or concatenate symbols.

| Function | th-TH | en | Notes |
|---|---|---|---|
| `formatNumber(1234567.891)` | `1,234,567.891` | `1,234,567.891` | Western digits by default. Thai digits (`๑,๒๓๔.๕`) opt-in only (`numberingSystem: 'thai'`) for formal or ceremonial content. |
| `formatCurrency("1234.5", "THB")` | `฿1,234.50` | `฿1,234.50` | DS default `currencyDisplay: 'narrowSymbol'`. Plain `en` would give `THB 1,234.50`. Input is a **decimal string**, formatted with `Intl.NumberFormat` and string-safe rounding (no float math). |
| `formatCurrency("-1234.5", "THB")` | `-฿1,234.50` | `-฿1,234.50` | `signDisplay` configurable. Accounting style `(฿1,234.50)` opt-in. |
| `formatCurrency("1234.5", "USD")` | `US$1,234.50` | `$1,234.50` | When several currencies appear on one screen, use `currencyDisplay: 'code'` → `USD 1,234.50`. |
| `formatPercent(0.125, { delta: true })` | `+12.5%` | `+12.5%` | `signDisplay: 'exceptZero'` for changes. Max 1 decimal by default. |
| `formatCompact(1250000)` | `1.25 ล้าน` (DS formatter) | `1.3M` | `Intl` compact output for Thai depends on the engine's ICU data (Node 24 returns `1.3M`), so `@pongpakbn/i18n` ships its own Thai compact units (พัน, หมื่น, แสน, ล้าน) with tests. |
| Units | `formatUnit(2.5, 'kilogram')` → `2.5 กก.` | `2.5 kg` | `Intl.NumberFormat` `style: 'unit'` |

Display rules: numbers in tables and amounts use `font-variant-numeric: tabular-nums` and are right-aligned. Negative values show a sign *and* tone (never color only).

## 7.6 Date and time formatting

| Function | th-TH (default: Buddhist calendar) | en (en-GB conventions) |
|---|---|---|
| `formatDate(d, 'medium')` | `14 พ.ย. 2569` | `14 Nov 2026` |
| `formatDate(d, 'long')` | `14 พฤศจิกายน 2569` | `14 November 2026` |
| `formatDate(d, 'full')` | `วันเสาร์ที่ 14 พฤศจิกายน พ.ศ. 2569` | `Saturday, 14 November 2026` |
| `formatDate(d, 'numeric')` | `14/11/2569` (DS forces 4-digit year) | `14/11/2026` |
| `formatTime(d)` | `22:54` (`22:54 น.` in long form) | `22:54` |
| `formatRelative(-1, 'day')` | `เมื่อวาน` | `yesterday` |
| Gregorian in Thai UI | `14 พ.ย. 2026` via `th-TH-u-ca-gregory` (product setting) | — |

| Rule | Detail |
|---|---|
| Storage and APIs | Always Gregorian ISO 8601 (`2026-11-14`, `2026-11-14T15:54:00Z`). Buddhist era (BE = CE + 543) is **display only**. |
| Calendar choice | Thai UI shows BE by default (common in Thai consumer and government contexts). A product can switch to Gregorian per product. Never mix within one product. |
| Never use `dateStyle: 'short'` in Thai | It yields `14/11/69`, a 2-digit BE year that users misread as 1969 or 2069. |
| Week start | From locale data: Thailand → Sunday (`firstDay: 7`). |
| Date input | DatePicker accepts typed `DD/MM/YYYY`. In Thai it accepts BE years (2569) and converts; a year < 2400 in Thai mode is treated as CE and shown as a hint. |
| Time zone | Display in `Asia/Bangkok` unless the user setting differs. Show the zone only when it differs from the user's. |

## 7.7 Direction and layout

- Both locales are LTR, but the DS uses **logical properties everywhere** (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`, `border-s`) so a future RTL locale only needs `dir="rtl"`. Lint: `wds/prefer-logical-properties`.
- Direction-implying icons (chevrons, arrows, back) carry `data-directional` and flip under `[dir=rtl]`.
- Layouts must tolerate **±40% text length** and **taller Thai line boxes**. No fixed heights on text containers.

## 7.8 Translation key structure

```text
{namespace}.{feature}.{element}.{qualifier}

wds.dialog.close                       → DS-internal (owned by @pongpakbn/i18n)
wds.datePicker.nextMonth
common.actions.save                    → shared product vocabulary (per product, may be shared via a package)
common.validation.email.invalid
orders.list.empty.title                → feature copy
orders.list.empty.description
orders.detail.status.shipped
```

| Rule | Detail |
|---|---|
| Keys are semantic, in English, camelCase segments | Never the English text itself as the key |
| One file per namespace per locale | `locales/th/orders.json`, `locales/en/orders.json` |
| ICU MessageFormat | Variables, plurals, select. Thai has only the `other` plural category, but English still needs `one`, so always write the full plural. |
| No string concatenation | Word order differs: "ลบ {name} แล้ว" vs "{name} deleted" |
| Context for translators | Every key has a `description` in the source file (screen, max length, tone) |
| Missing key behavior | Dev: throw and show the key highlighted. Prod: fall back to the other locale and log. |
| Pseudo-localization | Storybook locale toolbar includes `pseudo` (+40% length, accents) and `th-stress` (stacked-mark strings) to test layouts |

```json
// apps/product-a/src/locales/th/orders.json
{
  "list": {
    "empty": {
      "title": { "message": "ยังไม่มีคำสั่งซื้อ", "description": "EmptyState title, ≤ 30 chars" },
      "description": { "message": "เมื่อคุณสั่งซื้อ รายการจะแสดงที่นี่" }
    },
    "count": { "message": "{count, plural, other {# รายการ}}" }
  }
}
// en: "count": { "message": "{count, plural, one {# order} other {# orders}}" }
```

## 7.9 Content tone rules

| | Thai | English |
|---|---|---|
| Register | Polite and warm, not royal or bureaucratic (avoid ท่าน in UI, prefer คุณ sparingly or omit the subject) | Plain, friendly, direct |
| Gendered particles | **Never** ครับ/ค่ะ in UI labels or messages (the product has no gender). Allowed only in brand-voice marketing copy, decided per brand. | — |
| Case | — | Sentence case for everything (buttons, titles, menus) |
| Buttons | Verb first: "บันทึก", "ส่งคำขอ" | Verb first: "Save", "Send request" |
| Loanwords | Use established Thai spellings (อีเมล, แอป, ล็อกอิน → prefer เข้าสู่ระบบ). Keep acronyms Latin (OTP, PIN, QR). | — |
| Numbers | Digits, not words: "3 รายการ" | "3 items" |
| Errors | What happened + how to fix. No blame, no technical codes in the main text. | Same |
| Punctuation | No period at the end of Thai labels or sentences in UI. Thai uses a space as the sentence separator. Avoid ๆ ambiguity in short labels. | Periods only in full sentences |

## 7.10 Rules for bilingual UI

1. **One language per screen.** Don't show stacked th/en duplicates, except legal names, brand names, and documents that require both.
2. `<html lang>` matches the UI locale. Inline other-language text gets `lang` so font, line-height and screen-reader voice switch (`<span lang="en">API Key</span>`).
3. The language switch is reachable from every screen (settings and auth screens at minimum). It's labelled in its *own* language ("ไทย", "English"), persists per user, and doesn't reset the current route.
4. User-generated content keeps its language. Wrap it in `lang` only if detectably known; otherwise leave it inherited.
5. API and server messages are mapped to translation keys on the client. Raw server text is never shown.
6. Every component story renders in **both** locales in Storybook (locale toolbar), and visual regression covers `th` for text-heavy components.
7. Search and filtering are locale-aware and Thai-safe (`Intl.Collator('th')` for sorting, `Intl.Segmenter` for word matching).
8. Images containing text are banned. Text overlays use HTML.
