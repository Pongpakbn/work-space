// Stories follow the toolbar language (WdsProvider), so English layouts can be reviewed too.
// Play functions run with the default Thai locale.
import { useWdsI18n } from '../i18n/provider.js';

export function useT() {
  const { lang } = useWdsI18n();
  return (th: string, en: string) => (lang === 'en' ? en : th);
}

/** Inline bilingual text for JSX. */
export function T({ th, en }: { th: string; en: string }) {
  return <>{useT()(th, en)}</>;
}

/** For play functions: pick the string matching the toolbar language (`globals.locale`). */
export const pick = (globals: Record<string, unknown>) => (th: string, en: string) => (globals.locale === 'en' ? en : th);
