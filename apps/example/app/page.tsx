import { cookies } from 'next/headers';
import { LANG_COOKIE, parseLang } from '@/lib/theme';
import { formatCurrency, formatDateTime, formatNumber, formatPercent, messages } from '@/lib/i18n';
import { ThemeControls } from '@/components/theme-controls';
import { SettingsForm } from '@/components/settings-form';
import { Badge, Card, CardDescription, CardHeader, CardTitle, Chart } from '@pongpakbn/ui';

const WEEK = [18, 26, 21, 34, 29, 12, 9];

export default async function Page() {
  const jar = await cookies();
  const lang = parseLang(jar.get(LANG_COOKIE)?.value);
  const t = messages[lang];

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
            {/* Chart: the @pongpakbn/ui Chart owns height, token colors, legend and the view-as-table alternative */}
            <Card>
              <Chart
                type="bar"
                title={t.chart.title}
                description={t.chart.description}
                xKey="day"
                xLabel={t.chart.dayLabel}
                data={WEEK.map((n, i) => ({ day: t.chart.days[i]!, tasks: n }))}
                series={[{ key: 'tasks', label: t.chart.unit }]}
              />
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
