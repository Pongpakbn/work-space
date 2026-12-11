# UI/UX Design Checklist & Lessons Learned (Workspace Design System — ReUI)

Checklist ถาวรที่รวบรวมจากเคสจริงระหว่างพัฒนาและตรวจ UX/UI ของ `workspace-design-system` และ `vaultessed` เพื่อใช้ตรวจทุกโปรเจกต์ใหม่ใน Workspace ไม่ให้เกิดปัญหาซ้ำ

---

## 1. Theme & Surface Discipline (Single ReUI Theme — Light & Dark)
- **Single Brand (`default` = ReUI):** ใช้ชุดสี Zinc Light/Dark เป็นดีไซน์เดียวของทั้ง Workspace ไม่ต้องทำ multi-brand switcher ที่ไม่จำเป็น
- **Neutral Primary & Interactive States:**
  - ปุ่ม Primary ใน Dark Mode ต้องเป็น **Neutral สว่างคม** (`zinc-50` + ข้อความ `zinc-950`) และ Light Mode เป็น `zinc-900` + ข้อความ `white` — **ห้ามปล่อยให้ `action.primary` หรือ `interactive.selected` ใน Dark Mode ติดสีน้ำเงิน/ม่วง**
  - Hover state ของรายการใน Sidebar, ชื่อบัญชี/โปรไฟล์, และ Settings sub-nav ต้องใช้ `bg-nav-item-background-active` / `hover:bg-interactive-selected` ที่เป็น **Zinc neutral** เสมอ (ห้ามใช้ `text-text-brand` บนเมนูที่เลือก)
- **Alert Contrast in Dark Mode:**
  - ห้ามใส่ข้อความ `text-text-secondary` หรือกล่อง `bg-background-subtle` ซ้อนลงบน `bg-feedback-warning-background` (สีน้ำตาลเข้มใน Dark Mode) เพราะสีจะจมและขุ่น — ให้ใช้ `Alert variant="outline"` หรือพื้น `bg-surface-card` + ขอบ/ไอคอนสี semantic แทน

---

## 2. Navigation, Sidebar & Global Top Navbar
- **Sidebar Active Item:** ใช้พื้นหลังมนโทน Zinc neutral (`bg-nav-item-background-active` + `font-medium`) เท่านั้น — **ไม่ต้องมีแถบเส้นสีแนวตั้งด้านซ้าย** และรองรับคีย์ลัด `Ctrl+B` / `Cmd+B`
- **Global Top Navbar (`SidebarInsetHeader`):**
  - **แจ้งเตือน (Notification Bell):** วางไว้มุมบนขวาสุดของ Top Navbar ให้กดดูได้จาก **ทุกหน้า** และใช้ปุ่ม `variant="ghost"` (ไม่มีเส้นขอบ) แทนการวางกล่อง alert ใหญ่กลางหน้า Home
  - **Account / Card Switcher:** วางไว้ใน Top Navbar ข้างปุ่มแจ้งเตือน (compact pill) แทนการวางทับพื้นที่ Sidebar และ **ห้ามสร้าง dropdown เลือกบัญชีซ้ำในหน้าย่อย** (เช่น หน้ารายงาน)
- **Mobile Brand Logo:** โลโก้บนแถบมือถือต้องมีขนาดอย่างน้อย **`32px`** (เท่ากับใน Desktop Sidebar) ไม่ใช่ `24px` ที่เล็กจนมองไม่เห็นรายละเอียด
- **IA Consolidation:** หากมี 2 หน้าที่จัดการเรื่องเดียวกันและใช้ไอคอนซ้ำ (เช่น `กระเป๋าบัตร` และ `บัญชีและเงินโอน`) ให้ยุบเป็น **1 เมนูใน Sidebar** แล้วใช้แท็บ 2 แท็บด้านใน (แบบ `รายจ่าย | รายรับ`)

---

## 3. Status Badges & Chips (ReUI Tinted-Border Style)
- **รูปร่าง:** ใช้มุมมนสี่เหลี่ยม **`rounded-control-sm` (~6px)** (`badge.radius`), ไม่ใช่ `rounded-full` pill
- **สีและขอบ:** พื้นทินต์อ่อน + ขอบสีเดียวกัน 1px + ตัวอักษรสีเดียวกัน (เข้มใน Light Mode, สดชัดใน Dark Mode ผ่าน WCAG ≥ 4.5:1):
  - `info`: Violet (`violet-50/200/700` light, `violet-950/800/300` dark)
  - `success`: Emerald (`emerald-50/200/800` light, `emerald-950/800/300` dark)
  - `warning`: Amber (`amber-50/200/800` light, `amber-950/800/300` dark)
  - `danger`: Red (`red-50/200/700` light, `red-950/800/300` dark)
- **Adapter Rule:** ห้าม override `rounded-full` หรือ `bg-transparent` ทับ `<Badge>` ของ `@pongpakbn/ui`

---

## 4. Progress Bars, Meters & Charts (All-or-Nothing Consistency)
- **แก้ให้ครบทุกตัวพร้อมกันเสมอ:** เมื่อปรับสีหรือ track ของ Progress Bar ต้องตรวจและแก้ให้ครบทุกจุด (`Progress`, `UsageMeter`, `BudgetUsageChart`, `ExpenseByCategoryChart`) ไม่แก้แค่บางหน้า
- **Borderless Track in Light & Dark:** Track ของ Progress Bar ทุกตัวใช้พื้นเรียบ `bg-background-subtle` **ห้ามมีเส้นขอบ/ring ใน Light Mode**
- **Harmonious Dark Mode Charts:**
  - แถบสถานะปกติ (`ok`) ของงบ/เป้าหมาย และกราฟรายจ่ายตามหมวดที่มีชื่อหมวดกำกับทุกแถวแล้ว ให้ใช้สีโทนเดียวกัน (`CHART_METER` / `action-primary`) แทนสีรุ้ง 6 สีที่แย่งความสนใจใน Dark Mode
  - คงสี `warning` / `danger` เฉพาะตอนใกล้เกินงบหรือเกินงบจริง
  - กราฟที่วางคู่กันใน Bento Grid ต้องใช้ `flex flex-col` + `ResponsiveContainer height="100%"` เพื่อให้ความสูงยืดเต็มการ์ดเสมอกับการ์ดข้างเคียง

---

## 5. Toggles, Segmented Controls & Dialogs
- **Toggle Track & Pill:**
  - Track ใช้พื้นจมสีอ่อน (`bg-background-subtle`: `#f4f4f5` light, `#27272a` dark)
  - ปุ่มที่เลือกเป็นแบบ **ไร้เส้นขอบ** (`bg-surface-card` + เงาใน Light, `bg-surface-overlay` ใน Dark)
  - ใช้ `fullWidth` เมื่อวางคู่กับช่องกรอกในฟอร์ม/Dialog (เช่น `วิธีบันทึก` ใน Dialog บันทึกจ่ายบิล)
- **Cross-Route Sliding Animation:** หากแท็บสลับระหว่าง 2 route แยกกัน (เช่น `/expenses` ↔ `/incomes`) ต้องเก็บตำแหน่ง pill ล่าสุดไว้ใน module cache ตาม `groupKey` เพื่อเลื่อนซ้าย–ขวาจริงโดยไม่กระพริบตอน remount
- **Dialog Buttons:** ปุ่มยืนยันใช้ `default` (หรือ `destructive` เมื่อลบ) ส่วนปุ่ม **ยกเลิก (`Cancel`) ทุก Dialog** ต้องเป็น **`variant="ghost"` (ไม่มีเส้นขอบ)**

---

## 6. Layout, Tables & Empty States
- **Centered Empty States:** การ์ด Empty State ที่วางอยู่ใน Grid สูง/กว้าง (เช่น Bento Grid ในหน้ารายงาน) ต้องใส่ `h-full` บน `Card` และ `flex flex-1 items-center justify-center py-8` บน `CardContent` เสมอ ห้ามปล่อยให้ลอยชิดด้านบน
- **Clean Tables & Headers:**
  - ตัดคอลัมน์ที่ไม่จำเป็นออก (เช่น `ที่มา` ย้ายไปดูใน detail dialog) และไม่ใส่แถวคั่นวันที่ซ้ำเมื่อแต่ละแถวมีวันที่กำกับอยู่แล้ว
  - ตัดหัวข้อ/subtitle ที่ซ้ำกับ dropdown หรือ Sidebar ออก
  - แผงจัดการหลายรายการ (Bulk panels) วางคู่กันซ้าย–ขวา (`md:grid-cols-2 items-start`)
- **Physical Card UI (`/wallet`):** ไม่มีแถบสีด้านบนหรือลายเส้นรก ใช้สัดส่วนบัตรจริง `1.586:1` + เงา sheen เบาๆ + จัดเลย์เอาต์บนเป็น `8 คอลัมน์ (บัตร) + 4 คอลัมน์ (ข้อมูลบัตร)` แล้วย้ายรายการ/บิล/รายละเอียดอื่นๆ ลงด้านล่างเต็มความกว้าง
- **Mobile Clearance:** `PageHeader` ใช้ `min-w-0` และ `main` เผื่อ `pb-28` กันปุ่ม `+` ลอยของ Bottom Nav บังเนื้อหา
