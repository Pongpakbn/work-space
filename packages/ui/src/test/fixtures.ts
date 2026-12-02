// Shared sample data for every story and pattern: one fictional organisation (teams working on projects,
// with tasks, orders and files), in Thai and English. Stories use this instead of inventing their own, so
// Storybook reads as one consistent product and never borrows a real product's data (bills, statements,
// a bank's name). Amounts are neutral (orders, plans, credits) and come in more than one currency.
//
// Every hook follows the toolbar language through useT(). Values that tests assert on (names, counts)
// are stable: do not reorder or rename entries without updating the play functions that read them.
import { useT } from './story-i18n.js';

export type Status = 'success' | 'warning' | 'danger' | 'info';

export interface Team { id: string; name: string }
export interface Person { id: string; name: string; role: string; email: string }
export interface Project { id: string; name: string; owner: string; status: Status; statusLabel: string; updated: string; tasks: number }
export interface Task { id: string; title: string; project: string; due: string; dueInDays: number }
export interface Order { id: string; customer: string; date: string; amount: number; status: 'paid' | 'refunded' | 'pending'; statusLabel: string }
export interface City { value: string; label: string; description?: string; disabled?: boolean }

export function useTeams(): Team[] {
  const t = useT();
  return [
    { id: 'design', name: t('ทีมออกแบบ', 'Design team') },
    { id: 'marketing', name: t('ทีมการตลาด', 'Marketing') },
    { id: 'engineering', name: t('ทีมวิศวกรรม', 'Engineering') },
    { id: 'sales', name: t('ทีมขาย', 'Sales') },
    { id: 'support', name: t('ทีมดูแลลูกค้า', 'Support') },
  ];
}

export function usePeople(): Person[] {
  const t = useT();
  return [
    { id: 'kanda', name: t('กานดา ศรีสุข', 'Kanda Srisuk'), role: t('นักออกแบบ', 'Designer'), email: 'kanda@example.com' },
    { id: 'niran', name: t('นิรันดร์ ใจดี', 'Niran Jaidee'), role: t('วิศวกร', 'Engineer'), email: 'niran@example.com' },
    { id: 'ploy', name: t('พลอย วงศ์ไทย', 'Ploy Wongthai'), role: t('ผู้จัดการผลิตภัณฑ์', 'Product manager'), email: 'ploy@example.com' },
    { id: 'tawan', name: t('ตะวัน แสงทอง', 'Tawan Saengthong'), role: t('ฝ่ายขาย', 'Sales'), email: 'tawan@example.com' },
  ];
}

/** The first four are the projects the patterns have always shown; the rest fill tables and long lists. */
export function useProjects(): Project[] {
  const t = useT();
  const done = t('เสร็จแล้ว', 'Done');
  const review = t('รอตรวจสอบ', 'In review');
  const blocked = t('ติดปัญหา', 'Blocked');
  const active = t('กำลังทำ', 'In progress');
  return [
    { id: 'atlas', name: 'Atlas', owner: t('ทีมออกแบบ', 'Design team'), status: 'success', statusLabel: done, updated: t('14 พ.ย. 2569', '14 Nov 2026'), tasks: 24 },
    { id: 'beacon', name: 'Beacon', owner: t('ทีมการตลาด', 'Marketing'), status: 'warning', statusLabel: review, updated: t('12 พ.ย. 2569', '12 Nov 2026'), tasks: 18 },
    { id: 'comet', name: 'Comet', owner: t('ทีมวิศวกรรม', 'Engineering'), status: 'danger', statusLabel: blocked, updated: t('9 พ.ย. 2569', '9 Nov 2026'), tasks: 41 },
    { id: 'delta', name: 'Delta', owner: t('ทีมขาย', 'Sales'), status: 'info', statusLabel: active, updated: t('2 พ.ย. 2569', '2 Nov 2026'), tasks: 9 },
    { id: 'ember', name: 'Ember', owner: t('ทีมดูแลลูกค้า', 'Support'), status: 'info', statusLabel: active, updated: t('31 ต.ค. 2569', '31 Oct 2026'), tasks: 15 },
    { id: 'fjord', name: 'Fjord', owner: t('ทีมวิศวกรรม', 'Engineering'), status: 'success', statusLabel: done, updated: t('28 ต.ค. 2569', '28 Oct 2026'), tasks: 33 },
    { id: 'garnet', name: 'Garnet', owner: t('ทีมออกแบบ', 'Design team'), status: 'warning', statusLabel: review, updated: t('25 ต.ค. 2569', '25 Oct 2026'), tasks: 12 },
    { id: 'harbor', name: 'Harbor', owner: t('ทีมการตลาด', 'Marketing'), status: 'info', statusLabel: active, updated: t('21 ต.ค. 2569', '21 Oct 2026'), tasks: 27 },
    { id: 'iris', name: 'Iris', owner: t('ทีมขาย', 'Sales'), status: 'success', statusLabel: done, updated: t('18 ต.ค. 2569', '18 Oct 2026'), tasks: 6 },
    { id: 'juniper', name: 'Juniper', owner: t('ทีมวิศวกรรม', 'Engineering'), status: 'danger', statusLabel: blocked, updated: t('15 ต.ค. 2569', '15 Oct 2026'), tasks: 52 },
    { id: 'kestrel', name: 'Kestrel', owner: t('ทีมดูแลลูกค้า', 'Support'), status: 'info', statusLabel: active, updated: t('11 ต.ค. 2569', '11 Oct 2026'), tasks: 20 },
    { id: 'lumen', name: 'Lumen', owner: t('ทีมออกแบบ', 'Design team'), status: 'success', statusLabel: done, updated: t('7 ต.ค. 2569', '7 Oct 2026'), tasks: 14 },
  ];
}

/** Many rows for virtualised and paged lists: the twelve projects, then numbered workstreams. */
export function useManyProjects(count = 60): Project[] {
  const base = useProjects();
  return Array.from({ length: count }, (_, i) => {
    const p = base[i % base.length]!;
    return i < base.length ? p : { ...p, id: `${p.id}-${i}`, name: `${p.name} ${Math.floor(i / base.length) + 1}`, tasks: (p.tasks * (i + 3)) % 60 + 1 };
  });
}

export function useTasks(): Task[] {
  const t = useT();
  return [
    { id: 't1', title: t('ส่งแบบหน้าแรกให้ลูกค้า', 'Send the home page design to the client'), project: 'Atlas', due: t('พรุ่งนี้', 'Tomorrow'), dueInDays: 1 },
    { id: 't2', title: t('ตรวจข้อความแคมเปญ', 'Review the campaign copy'), project: 'Beacon', due: t('ใน 3 วัน', 'In 3 days'), dueInDays: 3 },
    { id: 't3', title: t('แก้ปัญหาการซิงก์ข้อมูล', 'Fix the data sync issue'), project: 'Comet', due: t('ใน 5 วัน', 'In 5 days'), dueInDays: 5 },
  ];
}

/** Orders in THB. Refunds are the negative examples for SignedAmount. */
export function useOrders(): Order[] {
  const t = useT();
  return [
    { id: 'A-1042', customer: t('บริษัท ฟ้าใส จำกัด', 'Fahsai Co., Ltd.'), date: t('15 ก.ย. 2569', '15 Sep 2026'), amount: 12500, status: 'paid', statusLabel: t('ชำระแล้ว', 'Paid') },
    { id: 'A-1041', customer: t('ร้านดอกไม้บานเย็น', 'Banyen Florist'), date: t('14 ก.ย. 2569', '14 Sep 2026'), amount: 1840.5, status: 'paid', statusLabel: t('ชำระแล้ว', 'Paid') },
    { id: 'A-1039', customer: t('สตูดิโอสองแสง', 'Songsaeng Studio'), date: t('12 ก.ย. 2569', '12 Sep 2026'), amount: 590, status: 'refunded', statusLabel: t('คืนเงินแล้ว', 'Refunded') },
  ];
}

/** Seat and storage limits of a plan: neutral examples for meters and quotas. */
export function usePlanUsage() {
  const t = useT();
  return [
    { id: 'seats', label: t('ที่นั่งสมาชิก', 'Member seats'), value: 18, max: 25 },
    { id: 'storage', label: t('พื้นที่จัดเก็บ (GB)', 'Storage (GB)'), value: 92, max: 100 },
    { id: 'api', label: t('การเรียก API เดือนนี้ (พัน)', 'API calls this month (thousands)'), value: 54, max: 50 },
  ];
}

export function useCities(): City[] {
  const t = useT();
  return [
    { value: 'bkk', label: t('กรุงเทพมหานคร', 'Bangkok') },
    { value: 'cnx', label: t('เชียงใหม่', 'Chiang Mai') },
    { value: 'kkn', label: t('ขอนแก่น', 'Khon Kaen') },
    { value: 'hdy', label: t('หาดใหญ่', 'Hat Yai'), description: t('สงขลา', 'Songkhla') },
    { value: 'pyx', label: t('พัทยา', 'Pattaya'), disabled: true },
  ];
}

/** Weekly active users, web and app: the bar and line chart examples. */
export function useWeeklyActivity() {
  const t = useT();
  const days = [t('จ.', 'Mon'), t('อ.', 'Tue'), t('พ.', 'Wed'), t('พฤ.', 'Thu'), t('ศ.', 'Fri')];
  return days.map((d, i) => ({ d, web: [12, 19, 14, 22, 18][i]!, app: [8, 11, 15, 12, 20][i]! }));
}

export function useMonthlySignups() {
  const t = useT();
  const months = [t('ม.ค.', 'Jan'), t('ก.พ.', 'Feb'), t('มี.ค.', 'Mar'), t('เม.ย.', 'Apr'), t('พ.ค.', 'May'), t('มิ.ย.', 'Jun')];
  return months.map((m, i) => ({ m, web: [12, 19, 14, 22, 18, 26][i]!, app: [8, 11, 15, 12, 20, 17][i]!, partner: [5, 7, 9, 14, 13, 19][i]! }));
}

/** File names for upload examples. */
export const sampleFiles = {
  report: 'project-report-2026-11.pdf',
  assets: 'brand-assets.zip',
};
