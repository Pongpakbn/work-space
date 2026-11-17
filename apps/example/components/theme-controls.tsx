'use client';
// Brand / mode / language controls. A real product has a fixed brand; mode and language are user settings.
// Brand and mode come from @pongpakbn/themes (cookies + <html data-*>, no flash); language is the app's own cookie.
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Brand } from '@pongpakbn/tokens';
import { useTheme, type ModePreference } from '@pongpakbn/themes';
import { LANG_COOKIE, type Lang } from '@/lib/theme';
import type { Messages } from '@/lib/i18n';
import { Segmented } from './ui/segmented';

const BRANDS: { value: Brand; label: string }[] = [
  { value: 'mono', label: 'Mono' },
  { value: 'default', label: 'Default' },
  { value: 'brand-a', label: 'Brand A' },
  { value: 'brand-b', label: 'Brand B' },
];

export function ThemeControls({ lang, t }: { lang: Lang; t: Messages['controls'] }) {
  const router = useRouter();
  const { brand, setBrand, mode, setMode } = useTheme();
  const [, startTransition] = useTransition();

  const changeLang = (next: Lang) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    startTransition(() => router.refresh()); // server components re-render with the new messages
  };

  return (
    <div className="flex flex-wrap items-center gap-inline-sm">
      <Segmented label={t.brand} value={brand as Brand} options={BRANDS} onChange={setBrand} />
      <Segmented<ModePreference>
        label={t.mode}
        value={mode}
        options={[
          { value: 'light', label: t.light },
          { value: 'dark', label: t.dark },
          { value: 'system', label: t.system },
        ]}
        onChange={setMode}
      />
      <Segmented
        label={t.language}
        value={lang}
        options={[
          { value: 'th', label: 'ไทย' },
          { value: 'en', label: 'English' },
        ]}
        onChange={changeLang}
      />
    </div>
  );
}
