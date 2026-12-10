# Backlog — Workspace Design System

รายการงานที่ยังเหลือ เรียงตามความสำคัญ อัปเดตล่าสุด: 2026-11-16 (หลังรอบที่ทำคอมโพเนนต์/เครื่องมือ/token ครบ)

ขนาดงาน: **S** เล็ก · **M** กลาง · **L** ใหญ่

---

## [Done] เสร็จแล้ว (รอบล่าสุด)

- [x] **Batch 7 จากโปรเจกต์จริง (vaultessed):** `Label`, `Table` + `TableHeader/Body/Row/Head/Cell` (ส่วนประกอบตารางที่บังคับ caption สำหรับรายการที่ต้องคลิกทั้งแถว มีสถานะรายแถว หรือมีเลย์เอาต์มือถือเอง) และ `Pagination` — เทสต์ `batch7.test.tsx` 9 เคส + stories

- [x] **Batch 6 จากโปรเจกต์จริง (vaultessed):** `SectionCard` + `SectionCardLink`, `ActionMenu`, `FileDropzone`, `SignedAmount`, `UsageMeter` — เทสต์ `batch6.test.tsx` 14 เคส + stories ผ่าน a11y ทุกแบรนด์/โหมด/ภาษา

- [x] Build แพ็กเกจใหม่ทั้งหมด (`npm run packages:build`): `@pongpakbn/ui` 35 โมดูล รวม batch 2–4
- [x] อัปเดตเอกสาร: README, roadmap, สัญญาคอมโพเนนต์ (05), เอกสาร build (09), README ของแพ็กเกจ
- [x] สร้าง git repo และ commit แรก (`main`) แล้วย้ายเข้า `Documents\wds-workspace\workspace-design-system`

- [x] **Layout primitives, Combobox, Chart, DataTable, DatePicker/DateRangePicker (พ.ศ.), Stepper** (`packages/ui`, เทสต์ใน `batch5.test.tsx` 20 เคส + stories)
- [x] **Pattern 4 อัน:** เข้าสู่ระบบ/สมัคร (OTP วางได้), ตั้งค่าแบบรายการ, ฟอร์มหลายขั้นตอน, แถบเครื่องมือของตาราง
- [x] **เครื่องมือกันหลุด:** `@pongpakbn/eslint-plugin` (6 กฎ, 51 เทสต์), `@pongpakbn/stylelint-config` (8 เทสต์), CI/visual/release workflows, Turborepo, Changesets (fixed group)
- [x] **Token:** overlay high contrast + compact, component tokens (card, badge, control, nav, table), คู่สี Progress, ตรวจคำศัพท์ชื่อ token + เตือน `$description`, ฟอนต์โฮสต์เอง `@pongpakbn/fonts`

---

## [P0] ต้องทำก่อนเอาไปใช้จริง

| | งาน | ขนาด | หมายเหตุ |
|---|---|---|---|
| [ ] | **ออก 0.8.0 (app frame Inset Content)** | S | `@pongpakbn/ui` 0.8.0 ยังไม่เคย release (commit ล่าสุดเป็น 0.7.0) — มี `SidebarFrame`/`SidebarInset`/`SidebarInsetHeader`/`SidebarTrigger`/`useSidebarFrame` + สกอร์บาร์บาง ใช้ใน Workspace, riphsa, vaultessed แล้ว |
| [ ] | **อัปเดต visual baseline ของ App shell + Sidebar** | S | หน้าตา `patterns-app-shell--desktop` เปลี่ยนเป็น Inset Content และมี story ใหม่ `components-navigation-sidebar--inset-content` — baseline ต้องสร้างบน Linux: รัน workflow `visual.yml` แบบ update |
| [ ] | **riphsa / vaultessed กลับไปติดตั้งจาก registry** | S | ตอนนี้ทั้งคู่ติดตั้ง 0.8.0 จาก `vendor/*.tgz` (ไม่ได้ PR อัปเดตอัตโนมัติ) — หลัง publish 0.8.0 ให้เปลี่ยนเป็นเวอร์ชัน แล้วลบ `vendor/` ตามขั้นตอนใน docs/architecture/11 |
| [x] | **ติดตั้ง dependencies หลังย้ายโฟลเดอร์** | S | `node_modules` ไม่ได้ถูก copy มา ให้รัน `npm install` ใน repo และ `npx playwright install chromium` สำหรับเทสต์ Storybook |
| [x] | **สร้าง remote และ push ขึ้น GitHub** | S | เสร็จ: `Pongpakbn/work-space` (CI, Visual regression และ Release รันผ่านบน GitHub แล้ว) |
| [ ] | **ดูโค้ดของ 3 โปรเจกต์จริง** | S | หาว่าใช้คอมโพเนนต์อะไรที่ยังไม่มี, เวอร์ชัน Tailwind/React, หน้าจอที่ควรทำเป็น pattern |
| [x] | **Theme แบบ compat** | S | ไฟล์ theme อีกแบบที่ไม่ปิด class เดิมของ Tailwind (`bg-blue-600`, `p-4`) ให้โปรเจกต์เดิมย้ายทีละหน้าได้โดยหน้าเก่าไม่พัง (แก้ `packages/tokens/build/build.mjs`) — เสร็จ: `@pongpakbn/tokens/tailwind/theme-compat.css` |
| [x] | **แบรนด์ของโปรเจกต์** | S | ตัดสินใจแล้ว (2026-11-26): ทุกโปรเจกต์ใช้แบรนด์กลาง `mono` ร่วมกัน แยกแต่ละแอปด้วย `accent` ใน manifest และไอคอนของแอป จะแยกแบรนด์เฉพาะเมื่อมีแอปที่ปล่อยให้คนอื่นใช้ ดู 08 governance ข้อ 8.14 |
| [ ] | **อัปเกรดโปรเจกต์ที่ยังเก่า** | M | `@pongpakbn/ui` ต้องการ Tailwind v4 และ React 19 (Next.js 15 ขึ้นไป) |

---

## [P1] คอมโพเนนต์ (ครบ 32 จาก 32 ตัวตามสัญญา) — ที่ค้างจากรอบนี้

| | งาน | ขนาด | รายละเอียด |
|---|---|---|---|
| [x] | **ThemeProvider/ThemeScope + toolbar ของ Storybook ตั้ง `data-density` และ `data-contrast` ได้** | S | เสร็จ: `useTheme()` มี `density/setDensity`, `contrast/setContrast/resolvedContrast`; `readTheme` อ่านจาก cookie; `ThemeScript` ตั้ง contrast ก่อน paint ตาม `prefers-contrast`; ThemeScope รับ `density`/`contrast` |
| [ ] | **ลองใช้ Combobox/DataTable/DatePicker กับโปรเจกต์จริง** | M | เขียนจากสัญญาและเทสต์ใน jsdom + Chromium แล้ว ยังไม่เคยเจอข้อมูลจริง (เช่น virtualize 10k แถว, ทดสอบ DST/timezone) |
| [x] | **กราฟตัวอย่างใน `apps/example` ใช้ `<Chart>` แล้ว** | S | เสร็จ: ไม่มี `h-[10rem]` และไม่มี `wds-allow` เหลือในแอป; มีปุ่ม "ดูเป็นตาราง" |
| [ ] | **ให้ Next.js แอปตัวอย่างใช้คอมโพเนนต์ batch 2–5** | S | |
| [ ] | ทดสอบ DataTable บนมือถือจริง/อีมูเลเตอร์ (มุมมองการ์ด) และ `virtualize` กับตารางที่มีแถวสูงไม่เท่ากัน | S | |
| [x] | **Table / DataTable** | L | ตารางบน TanStack: เรียงลำดับ, เลือกแถว, แบ่งหน้า, virtualize, แสดงเป็นรายการบนมือถือ, `<caption>` และ `aria-sort` |
| [x] | **DatePicker** | L | เลือกวันที่/ช่วงวันที่, แสดง พ.ศ. แต่เก็บเป็น ISO, พิมพ์วันที่ได้, บนมือถือเป็น bottom sheet, keyboard แบบ grid |
| [x] | **Combobox** | M | dropdown ค้นหาได้, เลือกหลายค่า, โหลดจาก server, ค้นหาภาษาไทยได้ถูกต้อง |
| [x] | **Chart** | M | ครอบ Recharts, สีจาก token, มี "ดูเป็นตาราง" สำหรับ a11y, ไม่เกิน 6 ชุดข้อมูล |
| [x] | **Layout primitives** | S | `Stack`, `Inline`, `Grid`, `Container` ที่รับระยะเป็น token เท่านั้น |

---

## [P1] Pattern เพิ่มเติม (มีแล้ว 5: App shell, ลบ+เลิกทำ, ฟอร์ม+สรุป error, หน้ารายการทุกสถานะ, ตัวกรอง)

| | Pattern | ขนาด | หมายเหตุ |
|---|---|---|---|
| [x] | หน้าเข้าสู่ระบบ / สมัครสมาชิก | S | รองรับ password manager, วาง OTP ได้ (WCAG 3.3.8) |
| [x] | หน้าตั้งค่าแบบรายการ | S | ใช้ `List` + `ListItem` + `Switch` |
| [x] | ฟอร์มหลายขั้นตอน (wizard) | M | ต้องมีคอมโพเนนต์ Stepper เพิ่ม |
| [x] | แถบเครื่องมือของตาราง | M | ต้องมี Table ก่อน |

---

## [P2] เครื่องมือกันหลุดมาตรฐาน (ควรมีก่อนให้หลายทีมใช้)

| | งาน | ขนาด | หมายเหตุ |
|---|---|---|---|
| [x] | **ESLint plugin** (`@pongpakbn/eslint-plugin`) | M | กฎ: `no-arbitrary-values` (`bg-[#…]`), `no-raw-scale-utilities` (`z-50`, `opacity-50`, `border-2`), `no-dynamic-classnames` (`` `text-${x}` ``), `no-visual-override`, `color-utility-role`, `no-outline-none` |
| [x] | **Stylelint config** | S | กันสีตายตัว, `!important`, `z-index` เป็นตัวเลขในไฟล์ CSS |
| [x] | **CI (GitHub Actions)** | M | ทุก PR: `npm run tokens` → `packages:build` → `packages:test` → Storybook browser tests — **เขียนแล้วแต่ยังไม่เคยรันบน GitHub** (ยังไม่มี remote) ขั้นตอนเทียบเท่าทั้งหมดรันผ่านในเครื่องแล้ว |
| [x] | **Visual regression** | M | เทียบภาพหน้าจอ story หลัก ต้องรันบน Linux ใน CI เพื่อให้ภาพตรงกัน — **runner เสร็จและลองในเครื่องแล้ว แต่ยังไม่มี baseline**: หลัง push ให้รัน workflow "Visual regression" ด้วย `update=true` ครั้งแรก |
| [x] | **การจัดเวอร์ชันและ publish** | M | Changesets (fixed group สำหรับแพ็กเกจหลัก), registry (GitHub Packages) — **ต้องแก้ `OWNER`** ใน `.changeset/config.json` และ `repository.url` ของแพ็กเกจ และ scope `@pongpakbn` ต้องตรงกับชื่อ owner บน GitHub (เป็นข้อกำหนดของ GitHub Packages) ยังไม่เคย publish จริง |
| [x] | Turborepo | S | cache การ build/test ให้เร็วขึ้นเมื่อมีหลายแอป |

---

## [P2] เก็บงานฝั่ง token

| | งาน | ขนาด | หมายเหตุ |
|---|---|---|---|
| [x] | โหมด high contrast (`data-contrast="more"`) | M | ไฟล์ `semantic/contrast-more.{light,dark}.tokens.json` + เกณฑ์ contrast สูงขึ้น |
| [x] | โหมด compact (`data-density="compact"`) | S | ไฟล์ `semantic/density-compact.tokens.json` |
| [x] | Component tokens ที่เหลือ | M | `nav`, `control`, `card`, `badge`, `table` เสร็จและใช้ใน Sidebar/Card/Badge/Input/DataTable แล้ว (`control` ใช้แค่ radius/gap/padding-inline ของ Input; Textarea/Select ยังใช้ `controlBox` ร่วมกัน ซึ่งใช้ token แล้ว) |
| [x] | คู่สีแถบ Progress ใน token-lint | S | ตรวจ contrast ระหว่างสีแถบกับพื้นราง |
| [x] | ตรวจชื่อ token อัตโนมัติ | S | `tools/token-lint/vocabulary.json` + เตือนเมื่อไม่มี `$description` |
| [x] | โฮสต์ฟอนต์เอง | S | แยกชุดอักษรไทยด้วย `unicode-range` แทนการโหลดจาก Google Fonts |

---

## [Later] ทีหลัง

| | งาน | ขนาด |
|---|---|---|
| [ ] | Figma library ให้ตรงกับโค้ด + Code Connect | L |
| [ ] | `create-brand`: เครื่องมือสร้างแบรนด์ใหม่อัตโนมัติ | S |
| [ ] | Dashboard ติดตามการใช้ design system ในแต่ละโปรเจกต์ (`usage-scanner`) | M |
| [ ] | ทดสอบกับโปรแกรมอ่านหน้าจอจริง (VoiceOver, NVDA) ทั้งไทยและอังกฤษ | M |
| [ ] | Typography สำหรับ native (Swift/Compose) | S |
| [ ] | Codemods สำหรับ breaking changes | M |

---

## [Notes] เรื่องที่ควรรู้ / ปัญหาที่ยังเปิดอยู่

- **Storybook ครั้งแรกหลังติดตั้ง:** Vite อาจโหลดหน้าใหม่ระหว่างที่ play test รัน ทำให้ขึ้น FAIL ครั้งแรก กด Rerun แล้วผ่าน (`npm run storybook:test` ไม่มีปัญหานี้)
- **เปิด story ผ่าน URL ที่มี `globals=`:** Storybook อาจ render ใหม่ระหว่างเทสต์ ผลลัพธ์เดียวกับข้อบน
- **แอปตัวอย่าง (`apps/example`):** ใช้ `<Chart>` แล้ว แต่ยังไม่ได้ใช้คอมโพเนนต์ batch 2–5 ตัวอื่น (ฟอนต์เปลี่ยนเป็น `@pongpakbn/fonts` แล้ว และ build ผ่าน)
- **`apps/preview`:** ลบแล้ว (ซ้ำซ้อนกับ Storybook)
- **dev server ของ Next.js หลัง rebuild แพ็กเกจ:** ถ้าเจอ error "no valid target file" ให้ลบ `apps/example/.next` แล้วเปิดใหม่
