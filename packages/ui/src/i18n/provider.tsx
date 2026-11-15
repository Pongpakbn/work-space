'use client';
// DS-internal strings and locale (docs/architecture/07 §7.1). Products bridge their own i18n library
// into this provider; @wds/ui never depends on one. Without a provider, Thai is the default.
import { createContext, use, useMemo, type ReactNode } from 'react';

export type WdsLang = 'th' | 'en';

const defaults = {
  th: {
    loading: 'กำลังโหลด…',
    required: 'จำเป็น',
    optional: 'ไม่บังคับ',
    characterCount: '{count}/{max} ตัวอักษร',
    characterLimit: 'เหลืออีก {remaining} ตัวอักษร',
    close: 'ปิด',
    remove: 'ลบ {label}',
    selectPlaceholder: 'เลือก…',
    notifications: 'การแจ้งเตือน',
    dismiss: 'ปิดการแจ้งเตือน',
    stillLoading: 'ยังโหลดอยู่ อาจใช้เวลาสักครู่…',
    retry: 'ลองอีกครั้ง',
    errorCode: 'รหัสข้อผิดพลาด',
    errorGenericTitle: 'เกิดข้อผิดพลาด',
    errorGenericDescription: 'ระบบขัดข้องชั่วคราว โปรดลองอีกครั้ง',
    errorOfflineTitle: 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต',
    errorOfflineDescription: 'ตรวจสอบการเชื่อมต่อ แล้วลองอีกครั้ง',
    errorNotFoundTitle: 'ไม่พบหน้าที่ต้องการ',
    errorNotFoundDescription: 'หน้านี้อาจถูกย้ายหรือลบไปแล้ว',
    errorForbiddenTitle: 'ไม่มีสิทธิ์เข้าถึง',
    errorForbiddenDescription: 'ติดต่อผู้ดูแลเพื่อขอสิทธิ์เข้าถึงหน้านี้',
    errorServerTitle: 'เซิร์ฟเวอร์ขัดข้อง',
    errorServerDescription: 'ทีมงานกำลังแก้ไข โปรดลองใหม่ภายหลัง',
    skipToContent: 'ข้ามไปยังเนื้อหาหลัก',
    mainNavigation: 'เมนูหลัก',
    openMenu: 'เปิดเมนู',
    collapseSidebar: 'ย่อแถบเมนู',
    expandSidebar: 'ขยายแถบเมนู',
  },
  en: {
    loading: 'Loading…',
    required: 'required',
    optional: 'optional',
    characterCount: '{count}/{max} characters',
    characterLimit: '{remaining} characters left',
    close: 'Close',
    remove: 'Remove {label}',
    selectPlaceholder: 'Select…',
    notifications: 'Notifications',
    dismiss: 'Dismiss notification',
    stillLoading: 'Still loading. This may take a moment…',
    retry: 'Try again',
    errorCode: 'Error code',
    errorGenericTitle: 'Something went wrong',
    errorGenericDescription: 'The system had a temporary problem. Please try again.',
    errorOfflineTitle: 'You’re offline',
    errorOfflineDescription: 'Check your connection, then try again.',
    errorNotFoundTitle: 'Page not found',
    errorNotFoundDescription: 'This page may have been moved or deleted.',
    errorForbiddenTitle: 'You don’t have access',
    errorForbiddenDescription: 'Ask an admin for access to this page.',
    errorServerTitle: 'Server problem',
    errorServerDescription: 'We’re working on it. Please try again later.',
    skipToContent: 'Skip to main content',
    mainNavigation: 'Main navigation',
    openMenu: 'Open menu',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
  },
} satisfies Record<WdsLang, Record<string, string>>;

export type WdsMessages = (typeof defaults)['th'];

const LOCALE: Record<WdsLang, string> = { th: 'th-TH', en: 'en-GB' };

interface WdsI18n {
  lang: WdsLang;
  /** BCP 47 locale for Intl (th → th-TH, en → en-GB). */
  locale: string;
  t: WdsMessages;
}

const Ctx = createContext<WdsI18n>({ lang: 'th', locale: LOCALE.th, t: defaults.th });

export function WdsProvider({ lang = 'th', messages, children }: { lang?: WdsLang; messages?: Partial<WdsMessages>; children: ReactNode }) {
  const value = useMemo(() => ({ lang, locale: LOCALE[lang], t: { ...defaults[lang], ...messages } }), [lang, messages]);
  return <Ctx value={value}>{children}</Ctx>;
}

export const useWdsI18n = () => use(Ctx);

export const format = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
