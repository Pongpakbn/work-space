import { cookies } from 'next/headers';
import { vars } from '@wds/tokens';
import { LANG_COOKIE, parseLang } from '@/lib/theme';
import { formatCurrency, formatDateTime, formatNumber, formatPercent, messages } from '@/lib/i18n';
import { ThemeControls } from '@/components/theme-controls';
import { SettingsForm } from '@/components/settings-form';
import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@wds/ui';

const WEEK = [18, 26, 21, 34, 29, 12, 9];

export default async function Page() {
  const jar = await cookies();
  const lang = parseLang(jar.get(LANG_COOKIE)?.value);
  const t = messages[lang];
  const max = Math.max(...WEEK);

  const stats = [
    { label: t.stats.projects, value: formatNumber(12, lang), delta: 2 / 10 },
    { label: t.stats.spend, value: formatCurrency('48250.75', lang), delta: 0.042 },
    { label: t.stats.completion, value: formatPercent(0.873, lang), delta: 0.051 },
  ];

  return (
    <>
      <header className="sticky top-0 z-sticky border-b border-nav-border bg-nav-background">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-stack-sm px-layout-gutter py-inset-sm">
          <div>
            <p className="text-heading-sm text-text-primary">{t.appName}</p>
            <p className="text-caption text-text-secondary">{t.tagline}</p>
          </div>
          <ThemeControls lang={lang} t={t.controls} />
        </div>
      </header>

      <main className="mx-auto flex max-w-content flex-col gap-stack-lg px-layout-gutter py-stack-lg md:px-layout-gutter-wide">
        <p className="text-caption text-text-muted">
          {t.updated} {formatDateTime(new Date(), lang)}
        </p>

        {/* Stats */}
        <section className="grid gap-stack-md sm:grid-cols-3">
          {stats.map((s) => (
            <Card key={s.label} className="gap-stack-xs">
              <p className="text-label-md text-text-secondary">{s.label}</p>
              <p className="text-heading-xl text-text-primary tabular-nums">{s.value}</p>
              <p className="text-caption text-text-secondary">
                <span className="text-label-sm text-chart-positive">▲ {formatPercent(s.delta, lang, { delta: true })}</span> {t.stats.vsLast}
              </p>
            </Card>
          ))}
        </section>

        <div className="grid items-start gap-stack-md lg:grid-cols-3">
          <div className="flex flex-col gap-stack-md lg:col-span-2">
            {/* Chart — one series, so brand-following `sequential` colors via the TS `vars` map (categorical is the fixed multi-series palette) */}
            <Card>
              <CardHeader>
                <CardTitle>{t.chart.title}</CardTitle>
                <CardDescription>{t.chart.description}</CardDescription>
              </CardHeader>
              <figure aria-label={`${t.chart.title}: ${WEEK.map((n, i) => `${t.chart.days[i]} ${n} ${t.chart.unit}`).join(', ')}`} className="flex flex-col gap-stack-xs">
                {/* wds-allow: fixed chart height belongs inside the @wds/ui Chart component (Phase 3) */}
                <div className="flex h-[10rem] items-end gap-inline-sm border-b border-chart-axis" aria-hidden="true">
                  {WEEK.map((n, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center justify-end gap-stack-xs self-stretch">
                      <span className="text-caption text-chart-label tabular-nums">{n}</span>
                      <span
                        className="w-full rounded-t-control-sm"
                        style={{ height: `${(n / max) * 80}%`, background: n === max ? vars.color.chart.sequential[4] : vars.color.chart.sequential[2] }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-inline-sm" aria-hidden="true">
                  {t.chart.days.map((d) => (
                    <span key={d} className="flex-1 text-center text-caption text-chart-label">{d}</span>
                  ))}
                </div>
              </figure>
            </Card>

            {/* Activity list */}
            <Card>
              <CardTitle>{t.activity.title}</CardTitle>
              <ul className="flex flex-col">
                {t.activity.items.map((item) => (
                  <li key={item.name} className="flex flex-wrap items-center justify-between gap-inline-sm border-b border-border-subtle py-inset-sm last:border-b-0">
                    <span className="text-body-md text-text-primary">{item.name}</span>
                    <span className="flex items-center gap-inline-md">
                      <span className="text-body-sm text-text-secondary tabular-nums">{formatCurrency(item.amount, lang)}</span>
                      <Badge tone={item.status}>{item.label}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Settings */}
          <Card>
            <CardHeader>
              <CardTitle>{t.settings.title}</CardTitle>
              <CardDescription>{t.settings.description}</CardDescription>
            </CardHeader>
            <SettingsForm t={t.settings} lang={lang} />
          </Card>
        </div>

        <footer className="border-t border-border-subtle pt-inset-md text-caption text-text-muted">{t.footer}</footer>
      </main>
    </>
  );
}
