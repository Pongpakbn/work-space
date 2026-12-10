'use client';
// Brand / mode / density / contrast / language controls. A real product has a fixed brand; mode, density,
// contrast and language are user settings. Theme attributes come from @pongpakbn/themes (cookies + <html data-*>,
// no flash); language is the app's own cookie.
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Brand } from '@pongpakbn/tokens';
import { useTheme, type ContrastPreference, type Density, type ModePreference } from '@pongpakbn/themes';
import { SegmentedControl } from '@pongpakbn/ui';
import { LANG_COOKIE, type Lang } from '@/lib/theme';
import type { Messages } from '@/lib/i18n';

const BRANDS: { value: Brand; label: string }[] = [
  { value: 'mono', label: 'Mono' },
  { value: 'default', label: 'Default' },
  { value: 'brand-a', label: 'Brand A' },
  { value: 'brand-b', label: 'Brand B' },
];

export function ThemeControls({ lang, t }: { lang: Lang; t: Messages['controls'] }) {
  const router = useRouter();
  const { brand, setBrand, mode, setMode, density, setDensity, contrast, setContrast } = useTheme();
  const [, startTransition] = useTransition();

  const changeLang = (next: Lang) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    startTransition(() => router.refresh()); // server components re-render with the new messages
  };

  return (
    <div className="flex flex-wrap items-center gap-inline-sm">
      <SegmentedControl<Brand>
        aria-label={t.brand}
        size="sm"
        variant="solid"
        pill
        value={brand as Brand}
        options={BRANDS}
        onValueChange={setBrand}
      />
      <SegmentedControl<ModePreference>
        aria-label={t.mode}
        size="sm"
        variant="solid"
        pill
        value={mode}
        options={[
          { value: 'light', label: t.light },
          { value: 'dark', label: t.dark },
          { value: 'system', label: t.system },
        ]}
        onValueChange={setMode}
      />
      <SegmentedControl<Density>
        aria-label={t.density}
        size="sm"
        variant="solid"
        pill
        value={density}
        options={[
          { value: 'comfortable', label: t.comfortable },
          { value: 'compact', label: t.compact },
        ]}
        onValueChange={setDensity}
      />
      <SegmentedControl<ContrastPreference>
        aria-label={t.contrast}
        size="sm"
        variant="solid"
        pill
        value={contrast}
        options={[
          { value: 'standard', label: t.standard },
          { value: 'more', label: t.more },
          { value: 'system', label: t.system },
        ]}
        onValueChange={setContrast}
      />
      <SegmentedControl<Lang>
        aria-label={t.language}
        size="sm"
        variant="solid"
        pill
        value={lang}
        options={[
          { value: 'th', label: 'ไทย' },
          { value: 'en', label: 'English' },
        ]}
        onValueChange={changeLang}
      />
    </div>
  );
}
