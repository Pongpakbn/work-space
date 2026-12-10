'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { SearchIcon } from '@pongpakbn/icons';
import { Badge, EmptyState, Input, SegmentedControl } from '@pongpakbn/ui';
import { contrastRows, groupColors, pixels, sectionsOf, show, themeId, typographyStyle, valueFor, type TokenEntry, type TokensData, type TypographyValue } from '@/lib/tokens';

const BRAND_LABELS: Record<string, string> = { default: 'Default', 'brand-a': 'Brand A', 'brand-b': 'Brand B', mono: 'Mono' };

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="flex scroll-mt-[6rem] flex-col gap-stack-sm">
      <h2 className="m-0 text-heading-md text-text-primary">{title}</h2>
      {note && <p className="m-0 max-w-prose text-body-sm text-text-secondary">{note}</p>}
      {children}
    </section>
  );
}

const mono = 'font-(family-name:--wds-typography-family-mono) text-caption';
const th = 'py-inset-xs text-start font-normal text-text-secondary';

// The specimens below paint the token's own value (a colour, a length, a shadow), so they use inline style: that is the point of this page.
function Swatch({ token, theme }: { token: TokenEntry; theme: string }) {
  const value = String(valueFor(token, theme));
  return (
    <li className="flex flex-col gap-stack-xs rounded-container-sm border border-border-subtle bg-surface-card p-inset-sm" data-testid={`token-${token.name}`}>
      <span aria-hidden="true" className="block h-[3rem] w-full rounded-control-sm border border-border-subtle bg-[conic-gradient(var(--wds-color-border-default)_25%,transparent_0_50%,var(--wds-color-border-default)_0_75%,transparent_0)] bg-[length:12px_12px]">
        <span className="block size-full rounded-control-sm" style={{ backgroundColor: value }} />
      </span>
      <span className={`${mono} break-all text-text-primary`}>{token.name.replace(/^color\./, '')}</span>
      <span className={`${mono} text-text-secondary`}>{value}</span>
    </li>
  );
}

/** Every token of the design system for one brand and mode, read-only: colours, type, space, shape, motion and contrast. */
export function TokensExplorer({ data }: { data: TokensData }) {
  const [brand, setBrand] = useState(data.brands.includes('default') ? 'default' : data.brands[0]!);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [query, setQuery] = useState('');
  const theme = themeId(brand, mode);
  const sections = useMemo(() => sectionsOf(data.tokens, query), [data.tokens, query]);
  const rows = useMemo(() => contrastRows(data, theme, query), [data, theme, query]);
  const failing = rows.filter((r) => !r.pass).length;
  const total = Object.values(sections).reduce((n, list) => n + list.length, 0) + rows.length;

  const nav: [string, string, number][] = [
    ['colour', 'Colour', sections.colors.length],
    ['typography', 'Typography', sections.typography.length + sections.families.length],
    ['space-and-size', 'Space and size', sections.spacing.length],
    ['radius', 'Radius', sections.radius.length],
    ['elevation', 'Elevation', sections.elevation.length],
    ['motion', 'Motion', sections.motion.length],
    ['contrast', 'Contrast', rows.length],
    ['other-tokens', 'Component and other tokens', sections.other.length],
  ];

  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-wrap items-end gap-inline-md">
        <div className="flex flex-col gap-stack-xs">
          <span className="text-label-sm text-text-secondary" id="brand-label">Brand</span>
          <SegmentedControl aria-label="Brand" size="sm" value={brand} onValueChange={setBrand} options={data.brands.map((b) => ({ value: b, label: BRAND_LABELS[b] ?? b }))} />
        </div>
        <div className="flex flex-col gap-stack-xs">
          <span className="text-label-sm text-text-secondary" id="mode-label">Mode</span>
          <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={setMode} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
        </div>
        <div className="min-w-[14rem] flex-1 sm:max-w-[24rem]">
          <Input aria-label="Filter tokens by name" placeholder="Filter tokens, e.g. text primary" prefix={<SearchIcon size="sm" aria-hidden="true" />} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <nav aria-label="On this page">
        <ul className="m-0 flex list-none flex-wrap gap-x-inline-md gap-y-stack-xs p-0 text-body-sm">
          {nav.filter(([, , n]) => n > 0).map(([id, label, n]) => <li key={id}><a className="text-text-link underline" href={`#${id}`}>{label} <span className="text-text-secondary">({n})</span></a></li>)}
        </ul>
      </nav>

      {total === 0 && <EmptyState title="No tokens match" description={`Nothing in ${BRAND_LABELS[brand] ?? brand} ${mode} matches "${query.trim()}".`} />}

      {sections.colors.length > 0 && (
        <Section id="colour" title="Colour" note={`Semantic colour tokens for ${BRAND_LABELS[brand] ?? brand}, ${mode}. Components use these names, never the palette behind them.`}>
          <div className="flex flex-col gap-stack-lg">
            {groupColors(sections.colors).map(({ group, tokens }) => (
              <div key={group} className="flex flex-col gap-stack-xs">
                <h3 className="m-0 text-label-lg capitalize text-text-primary">{group}</h3>
                <ul className="m-0 grid list-none grid-cols-2 gap-stack-sm p-0 md:grid-cols-3 xl:grid-cols-4">
                  {tokens.map((t) => <Swatch key={t.name} token={t} theme={theme} />)}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}

      {(sections.typography.length > 0 || sections.families.length > 0) && (
        <Section id="typography" title="Typography" note="Each style is shown at its real size, weight and line height. Thai uses the same scale with its own line heights.">
          {sections.families.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-stack-xs p-0">
              {sections.families.map((f) => <li key={f.name} className="flex flex-wrap gap-x-inline-md"><span className={`${mono} text-text-primary`}>{f.name}</span><span className={`${mono} text-text-secondary`}>{show(valueFor(f, theme))}</span></li>)}
            </ul>
          )}
          <ul className="m-0 flex list-none flex-col gap-stack-md p-0">
            {sections.typography.map((t) => {
              const v = valueFor(t, theme) as TypographyValue;
              return (
                <li key={t.name} className="flex flex-col gap-stack-xs border-t border-border-subtle pt-stack-sm">
                  <span className={`${mono} text-text-secondary`}>{t.name} - {show(v)}</span>
                  <span style={typographyStyle(v)} className="text-text-primary">The quick brown fox jumps over the lazy dog / ตัวอย่างข้อความภาษาไทย</span>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {sections.spacing.length > 0 && (
        <Section id="space-and-size" title="Space and size" note="Lengths in rem; the bar is drawn at the real width (1rem = 16px).">
          <ul className="m-0 flex list-none flex-col gap-stack-xs p-0">
            {sections.spacing.map((t) => {
              const v = valueFor(t, theme);
              const px = pixels(v);
              return (
                <li key={t.name} className="grid grid-cols-[minmax(0,16rem)_6rem_1fr] items-center gap-inline-md">
                  <span className={`${mono} break-all text-text-primary`}>{t.name}</span>
                  <span className={`${mono} text-text-secondary`}>{String(v)}</span>
                  {px !== null && px > 0 && <span aria-hidden="true" className="h-[0.75rem] max-w-full rounded-control-sm bg-action-primary-default" style={{ width: Math.min(px, 560) }} />}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {sections.radius.length > 0 && (
        <Section id="radius" title="Radius">
          <ul className="m-0 flex list-none flex-wrap gap-stack-md p-0">
            {sections.radius.map((t) => (
              <li key={t.name} className="flex flex-col items-start gap-stack-xs">
                <span aria-hidden="true" className="block size-[5rem] border-2 border-border-strong bg-background-subtle" style={{ borderRadius: String(valueFor(t, theme)) }} />
                <span className={`${mono} text-text-primary`}>{t.name}</span>
                <span className={`${mono} text-text-secondary`}>{String(valueFor(t, theme))}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {sections.elevation.length > 0 && (
        <Section id="elevation" title="Elevation">
          <ul className="m-0 flex list-none flex-wrap gap-stack-lg p-0">
            {sections.elevation.map((t) => (
              <li key={t.name} className="flex flex-col items-start gap-stack-xs">
                <span aria-hidden="true" className="block h-[5rem] w-[10rem] rounded-container-sm bg-surface-raised" style={{ boxShadow: String(valueFor(t, theme)) }} />
                <span className={`${mono} text-text-primary`}>{t.name}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {sections.motion.length > 0 && (
        <Section id="motion" title="Motion">
          <ul className="m-0 flex list-none flex-wrap gap-x-inline-lg gap-y-stack-xs p-0">
            {sections.motion.map((t) => <li key={t.name} className="flex gap-inline-sm"><span className={`${mono} text-text-primary`}>{t.name}</span><span className={`${mono} text-text-secondary`}>{String(valueFor(t, theme))}</span></li>)}
          </ul>
        </Section>
      )}

      {(data.contrast === null || rows.length > 0) && (
        <Section id="contrast" title="Contrast" note={data.contrast ? `${data.contrast.summary} Showing ${BRAND_LABELS[brand] ?? brand} ${mode}: ${failing === 0 ? 'every pair meets its minimum' : `${failing} pair(s) below the minimum`}. Tightest margins first.` : 'The contrast report has not been generated. Run npm run tokens:lint, then rebuild this site.'}>
          {data.contrast && (
            <div className="overflow-x-auto">
              <table className="w-full text-body-sm">
                <caption className="sr-only">Contrast ratios for {brand} {mode}</caption>
                <thead><tr><th scope="col" className={th}>Foreground</th><th scope="col" className={th}>Background</th><th scope="col" className={th}>Min</th><th scope="col" className={th}>Ratio</th><th scope="col" className={th}>Result</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={`${r.fg}|${r.bg}`} className="border-t border-border-subtle">
                      <td className={`py-inset-xs ${mono}`}>{r.fg}</td>
                      <td className={`py-inset-xs ${mono}`}>{r.bg}</td>
                      <td className="py-inset-xs tabular-nums">{r.min}</td>
                      <td className="py-inset-xs tabular-nums">{r.ratio.toFixed(2)}</td>
                      <td className="py-inset-xs"><Badge tone={r.pass ? 'success' : 'danger'}>{r.pass ? 'Pass' : 'Fail'}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {sections.other.length > 0 && (
        <Section id="other-tokens" title="Component and other tokens" note="Tokens that components build from the semantic ones, plus layers, opacity and other values.">
          <div className="overflow-x-auto">
            <table className="w-full text-body-sm">
              <caption className="sr-only">Component and other tokens for {brand} {mode}</caption>
              <thead><tr><th scope="col" className={th}>Token</th><th scope="col" className={th}>Value</th></tr></thead>
              <tbody>
                {sections.other.map((t) => {
                  const v = valueFor(t, theme);
                  return (
                    <tr key={t.name} className="border-t border-border-subtle">
                      <th scope="row" className={`py-inset-xs text-start font-normal ${mono}`}>{t.name}</th>
                      <td className={`py-inset-xs ${mono} text-text-secondary`}>
                        {t.kind === 'color' && <span aria-hidden="true" className="me-inline-xs inline-block size-[0.75rem] rounded-control-sm border border-border-subtle align-middle" style={{ backgroundColor: String(v) }} />}
                        {show(v)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
