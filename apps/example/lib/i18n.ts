import type { Lang } from './theme';

/** Formatting follows docs/architecture/07: Thai shows Buddhist-era years, English uses en-GB order. */
export const LOCALE: Record<Lang, string> = { th: 'th-TH', en: 'en-GB' };

/** Amounts are decimal strings end to end; Intl.NumberFormat accepts numeric strings without float rounding. */
export function formatCurrency(amount: string, lang: Lang, currency = 'THB') {
  return new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .format(amount as unknown as number);
}

export function formatPercent(value: number, lang: Lang, { delta = false } = {}) {
  return new Intl.NumberFormat(LOCALE[lang], {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: delta ? 'exceptZero' : 'auto',
  }).format(value);
}

export function formatNumber(value: number, lang: Lang) {
  return new Intl.NumberFormat(LOCALE[lang]).format(value);
}

/** Never dateStyle "short" in Thai: it gives a 2-digit BE year (14/11/69). */
export function formatDateTime(date: Date, lang: Lang) {
  const d = new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }).format(date);
  const t = new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Bangkok' }).format(date);
  return lang === 'th' ? `${d} · ${t} น.` : `${d} · ${t}`;
}

export type Status = 'success' | 'warning' | 'danger' | 'info';

const th = {
  appName: 'Workspace',
  tagline: 'แอปตัวอย่างที่ใช้ @pongpakbn/tokens',
  skipToContent: 'ข้ามไปยังเนื้อหาหลัก',
  controls: {
    brand: 'แบรนด์',
    mode: 'โหมด',
    light: 'สว่าง',
    dark: 'มืด',
    system: 'ตามระบบ',
    density: 'ความหนาแน่น',
    comfortable: 'ปกติ',
    compact: 'กะทัดรัด',
    contrast: 'ความคมชัด',
    standard: 'มาตรฐาน',
    more: 'สูง',
    language: 'ภาษา',
  },
  updated: 'อัปเดตล่าสุด',
  stats: { projects: 'โปรเจกต์ที่ใช้งาน', spend: 'ค่าใช้จ่ายเดือนนี้', completion: 'งานที่เสร็จแล้ว', vsLast: 'เทียบเดือนก่อน' },
  chart: {
    title: 'กิจกรรมรายสัปดาห์',
    description: 'จำนวนงานที่อัปเดตในแต่ละวัน',
    dayLabel: 'วัน',
    days: ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'],
    unit: 'งาน',
  },
  activity: {
    title: 'กิจกรรมล่าสุด',
    items: [
      { name: 'ออกแบบหน้าแรกใหม่', status: 'success', label: 'เสร็จแล้ว', amount: '12500' },
      { name: 'เชื่อมต่อระบบชำระเงิน', status: 'warning', label: 'รอตรวจสอบ', amount: '8900.5' },
      { name: 'แก้ปัญหาการเข้าสู่ระบบ', status: 'danger', label: 'ติดปัญหา', amount: '3200' },
      { name: 'แปลเอกสารเป็นภาษาอังกฤษ', status: 'info', label: 'กำลังทำ', amount: '4750.25' },
    ] as { name: string; status: Status; label: string; amount: string }[],
  },
  settings: {
    title: 'ตั้งค่าโปรเจกต์',
    description: 'การเปลี่ยนแปลงจะมีผลกับสมาชิกทุกคน',
    name: 'ชื่อโปรเจกต์',
    nameHint: 'แสดงให้สมาชิกทุกคนเห็น',
    nameError: 'กรอกชื่อโปรเจกต์',
    email: 'อีเมลสำหรับแจ้งเตือน',
    emailError: 'กรอกอีเมลให้ถูกต้อง เช่น name@example.com',
    budget: 'งบประมาณรายเดือน',
    budgetHint: 'สูงสุด ฿50,000.00',
    budgetError: 'งบประมาณต้องไม่เกิน ฿50,000.00',
    notify: 'แจ้งเตือนทางอีเมล',
    notifyHint: 'สรุปกิจกรรมทุกเช้าวันจันทร์',
    save: 'บันทึก',
    reset: 'คืนค่าเดิม',
    saving: 'กำลังบันทึก…',
    savedTitle: 'บันทึกแล้ว',
    savedBody: 'การตั้งค่าของคุณถูกบันทึกเรียบร้อย',
    errorsTitle: { one: 'กรุณาแก้ไข 1 รายการ', other: 'กรุณาแก้ไข {n} รายการ' },
  },
  footer: 'ทุกสี ระยะ และตัวอักษรมาจาก design token · เปลี่ยนแบรนด์หรือโหมดได้โดยไม่แก้โค้ดคอมโพเนนต์',
};

type Messages = typeof th;

const en: Messages = {
  appName: 'Workspace',
  tagline: 'Sample app built on @pongpakbn/tokens',
  skipToContent: 'Skip to main content',
  controls: {
    brand: 'Brand',
    mode: 'Mode',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    density: 'Density',
    comfortable: 'Comfortable',
    compact: 'Compact',
    contrast: 'Contrast',
    standard: 'Standard',
    more: 'High',
    language: 'Language',
  },
  updated: 'Last updated',
  stats: { projects: 'Active projects', spend: 'Spend this month', completion: 'Tasks completed', vsLast: 'vs last month' },
  chart: { title: 'Weekly activity', description: 'Tasks updated per day', dayLabel: 'Day', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], unit: 'tasks' },
  activity: {
    title: 'Recent activity',
    items: [
      { name: 'Redesign the home page', status: 'success', label: 'Done', amount: '12500' },
      { name: 'Connect payment provider', status: 'warning', label: 'In review', amount: '8900.5' },
      { name: 'Fix sign-in issue', status: 'danger', label: 'Blocked', amount: '3200' },
      { name: 'Translate docs to English', status: 'info', label: 'In progress', amount: '4750.25' },
    ],
  },
  settings: {
    title: 'Project settings',
    description: 'Changes apply to every member',
    name: 'Project name',
    nameHint: 'Visible to all members',
    nameError: 'Enter a project name',
    email: 'Notification email',
    emailError: 'Enter an email like name@example.com',
    budget: 'Monthly budget',
    budgetHint: 'Up to ฿50,000.00',
    budgetError: 'Budget must be at most ฿50,000.00',
    notify: 'Email notifications',
    notifyHint: 'Activity summary every Monday morning',
    save: 'Save',
    reset: 'Reset',
    saving: 'Saving…',
    savedTitle: 'Saved',
    savedBody: 'Your settings were saved.',
    errorsTitle: { one: 'Fix 1 field', other: 'Fix {n} fields' },
  },
  footer: 'Every color, space and font comes from design tokens · switch brand or mode without touching component code',
};

/** Plural-safe interpolation for serializable messages (Thai only has the "other" category). */
export function plural(m: { one: string; other: string }, n: number, lang: Lang) {
  const cat = new Intl.PluralRules(LOCALE[lang]).select(n);
  return (cat === 'one' ? m.one : m.other).replace('{n}', String(n));
}

export const messages: Record<Lang, Messages> = { th, en };
export type { Messages };
