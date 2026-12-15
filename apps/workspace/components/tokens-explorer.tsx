'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { SearchIcon } from '@pongpakbn/icons';
import { Badge, EmptyState, Input, SegmentedControl } from '@pongpakbn/ui';
import { CopyButton, useCopied } from './copy-button';
import { BRAND_LABELS } from '@/lib/theme';
import { contrastRows, groupColors, pixels, sectionsOf, show, themeId, typographyStyle, valueFor, type TokenEntry, type TokensData, type TypographyValue } from '@/lib/tokens';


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

type CopyFormat = 'css' | 'token' | 'value';

/** What a copy puts on the clipboard: the CSS variable, the dotted token name or the resolved value. */
export function formatToken(token: TokenEntry, theme: string, format: CopyFormat): string {
  if (format === 'token') return token.name;
  if (format === 'css') return `var(--wds-${token.name.replace(/\./g, '-')})`;
  return show(valueFor(token, theme));
}

const FORMAT_HINT: Record<CopyFormat, string> = { css: 'CSS variable', token: 'token name', value: 'value' };

// The specimens below paint the token's own value (a colour, a length, a shadow), so they use inline style: that is the point of this page.
function Swatch({ token, theme, format }: { token: TokenEntry; theme: string; format: CopyFormat }) {
  const value = String(valueFor(token, theme));
  const text = formatToken(token, theme, format);
  const [copied, copy] = useCopied();
  return (
    <li className="flex flex-col gap-stack-xs rounded-container-sm border border-border-subtle bg-surface-card p-inset-sm" data-testid={`token-${token.name}`}>
      <button type="button" aria-label={`Copy ${FORMAT_HINT[format]} ${text}`} onClick={() => void copy(text)} className="wds-focus-ring relative block rounded-control-sm">
        <span aria-hidden="true" className="block h-[3rem] w-full rounded-control-sm border border-border-subtle bg-[conic-gradient(var(--wds-color-border-default)_25%,transparent_0_50%,var(--wds-color-border-default)_0_75%,transparent_0)] bg-[length:12px_12px]">
          <span className="block size-full rounded-control-sm" style={{ backgroundColor: value }} />
        </span>
        {copied && <span role="status" className="absolute inset-x-0 bottom-0 m-inset-xs rounded-control-sm bg-surface-inverse px-inset-xs text-center text-caption text-text-inverse">Copied</span>}
      </button>
      <span className={`${mono} break-all text-text-primary`}>{token.name.replace(/^color\./, '')}</span>
      <span className={`${mono} text-text-secondary`}>{value}</span>
    </li>
  );
}

/** A copy button for a token row, using the page's chosen copy format. */
function TokenCopy({ token, theme, format }: { token: TokenEntry; theme: string; format: CopyFormat }) {
  const text = formatToken(token, theme, format);
  return <CopyButton text={text} label={`Copy ${FORMAT_HINT[format]} for ${token.name}`} />;
}

const NAV_LABELS: Record<string, string> = { colour: 'Colour', typography: 'Typography', 'space-and-size': 'Space', radius: 'Radius', elevation: 'Elevation', motion: 'Motion', contrast: 'Contrast', 'other-tokens': 'Component' };

/** A scoped canvas that renders its children in the chosen brand and mode, whatever mode the page itself is in. */
function PreviewCanvas({ brand, mode, children }: { brand: string; mode: 'light' | 'dark'; children: ReactNode }) {
  return (
    <div data-brand={brand} data-theme={mode} data-testid="preview-canvas" className="rounded-container-md border border-border-subtle bg-background-canvas p-inset-md text-text-primary">
      {children}
    </div>
  );
}

/** Every token of the design system for one brand and mode, read-only: colours, type, space, shape, motion and contrast. */
export function TokensExplorer({ data }: { data: TokensData }) {
  const [brand, setBrand] = useState(data.brands.includes('default') ? 'default' : data.brands[0]!);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState<CopyFormat>('css');
  const [failingOnly, setFailingOnly] = useState(false);
  const theme = themeId(brand, mode);
  const sections = useMemo(() => sectionsOf(data.tokens, query), [data.tokens, query]);
  const rows = useMemo(() => contrastRows(data, theme, query), [data, theme, query]);
  const failing = rows.filter((r) => !r.pass).length;
  const shownRows = failingOnly ? rows.filter((r) => !r.pass) : rows;
  const colorValue = (name: string) => { const t = data.tokens.find((x) => x.name === `color.${name}`); return t ? String(valueFor(t, theme)) : null; };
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
      <div className="sticky top-0 z-10 -mx-inset-sm flex flex-col gap-stack-sm border-b border-border-subtle bg-background-canvas/80 px-inset-sm py-inset-sm backdrop-blur" data-testid="tokens-toolbar">
        <div className="flex flex-wrap items-end gap-inline-md">
          {data.brands.length > 1 && (
            <div className="flex flex-col gap-stack-xs">
              <span className="text-label-sm text-text-secondary" id="brand-label">Brand</span>
              <SegmentedControl aria-label="Brand" size="sm" value={brand} onValueChange={setBrand} options={data.brands.map((b) => ({ value: b, label: BRAND_LABELS[b] ?? b }))} />
            </div>
          )}
          <div className="flex flex-col gap-stack-xs">
            <span className="text-label-sm text-text-secondary" id="mode-label">Mode</span>
            <SegmentedControl aria-label="Mode" size="sm" value={mode} onValueChange={setMode} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
          </div>
          <div className="flex flex-col gap-stack-xs">
            <span className="text-label-sm text-text-secondary" id="format-label">Copy format</span>
            <SegmentedControl aria-label="Copy format" size="sm" value={format} onValueChange={setFormat} options={[{ value: 'css', label: 'CSS var' }, { value: 'token', label: 'Token' }, { value: 'value', label: 'Value' }]} />
          </div>
          <div className="min-w-[14rem] flex-1 sm:max-w-[24rem]">
            <Input aria-label="Filter tokens by name" placeholder="Filter tokens, e.g. text primary" prefix={<SearchIcon size="sm" aria-hidden="true" />} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        <nav aria-label="On this page">
          <ul className="m-0 flex list-none flex-wrap gap-inline-xs p-0 text-body-sm">
            {nav.filter(([, , n]) => n > 0).map(([id, , n]) => (
              <li key={id}>
                <a className="wds-focus-ring inline-block rounded-pill border border-border-subtle bg-surface-card px-inset-sm py-[2px] text-text-secondary hover:bg-background-subtle hover:text-text-primary" href={`#${id}`}>
                  {NAV_LABELS[id]} <span className="text-text-secondary">({n})</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {total === 0 && <EmptyState title="No tokens match" description={`Nothing in ${BRAND_LABELS[brand] ?? brand} ${mode} matches "${query.trim()}".`} />}

      {sections.colors.length > 0 && (
        <Section id="colour" title="Colour" note={`Semantic colour tokens for ${BRAND_LABELS[brand] ?? brand}, ${mode}. Components use these names, never the palette behind them.`}>
          <PreviewCanvas brand={brand} mode={mode}>
          <div className="flex flex-col gap-stack-lg">
            {groupColors(sections.colors).map(({ group, tokens }) => (
              <div key={group} className="flex flex-col gap-stack-xs">
                <h3 className="m-0 text-label-lg capitalize text-text-primary">{group}</h3>
                <ul className="m-0 grid list-none grid-cols-2 gap-stack-sm p-0 md:grid-cols-3 xl:grid-cols-4">
                  {tokens.map((t) => <Swatch key={t.name} token={t} theme={theme} format={format} />)}
                </ul>
              </div>
            ))}
          </div>
          </PreviewCanvas>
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
                  <span className={`${mono} flex items-center gap-inline-sm text-text-secondary`}>{t.name} - {show(v)}<TokenCopy token={t} theme={theme} format={format} /></span>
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
                <li key={t.name} className="grid grid-cols-[minmax(0,16rem)_6rem_auto_1fr] items-center gap-inline-md">
                  <span className={`${mono} break-all text-text-primary`}>{t.name}</span>
                  <span className={`${mono} text-text-secondary`}>{String(v)}</span>
                  <TokenCopy token={t} theme={theme} format={format} />
                  {px !== null && px > 0 && <span aria-hidden="true" className="h-[0.75rem] max-w-full rounded-control-sm bg-action-primary-default" style={{ width: Math.min(px, 560) }} />}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {sections.radius.length > 0 && (
        <Section id="radius" title="Radius">
          <PreviewCanvas brand={brand} mode={mode}>
          <ul className="m-0 flex list-none flex-wrap gap-stack-md p-0">
            {sections.radius.map((t) => (
              <li key={t.name} className="flex flex-col items-start gap-stack-xs">
                <span aria-hidden="true" className="block size-[5rem] border-2 border-border-strong bg-background-subtle" style={{ borderRadius: String(valueFor(t, theme)) }} />
                <span className={`${mono} text-text-primary`}>{t.name}</span>
                <span className={`${mono} text-text-secondary`}>{String(valueFor(t, theme))}</span>
                <TokenCopy token={t} theme={theme} format={format} />
              </li>
            ))}
          </ul>
          </PreviewCanvas>
        </Section>
      )}

      {sections.elevation.length > 0 && (
        <Section id="elevation" title="Elevation">
          <PreviewCanvas brand={brand} mode={mode}>
          <ul className="m-0 flex list-none flex-wrap gap-stack-lg p-0">
            {sections.elevation.map((t) => (
              <li key={t.name} className="flex flex-col items-start gap-stack-xs">
                <span aria-hidden="true" className="block h-[5rem] w-[10rem] rounded-container-sm bg-surface-raised" style={{ boxShadow: String(valueFor(t, theme)) }} />
                <span className={`${mono} text-text-primary`}>{t.name}</span>
                <TokenCopy token={t} theme={theme} format={format} />
              </li>
            ))}
          </ul>
          </PreviewCanvas>
        </Section>
      )}

      {sections.motion.length > 0 && (
        <Section id="motion" title="Motion">
          <ul className="m-0 flex list-none flex-wrap gap-x-inline-lg gap-y-stack-xs p-0">
            {sections.motion.map((t) => <li key={t.name} className="flex gap-inline-sm"><span className={`${mono} text-text-primary`}>{t.name}</span><span className={`${mono} text-text-secondary`}>{String(valueFor(t, theme))}</span><TokenCopy token={t} theme={theme} format={format} /></li>)}
          </ul>
        </Section>
      )}

      {(data.contrast === null || rows.length > 0) && (
        <Section id="contrast" title="Contrast" note={data.contrast ? `${data.contrast.summary} Showing ${BRAND_LABELS[brand] ?? brand} ${mode}: ${failing === 0 ? 'every pair meets its minimum' : `${failing} pair(s) below the minimum`}. Tightest margins first.` : 'The contrast report has not been generated. Run npm run tokens:lint, then rebuild this site.'}>
          {data.contrast && (
            <>
            <div className="flex"><SegmentedControl aria-label="Contrast filter" size="sm" value={failingOnly ? 'failing' : 'all'} onValueChange={(v) => setFailingOnly(v === 'failing')} options={[{ value: 'all', label: 'All' }, { value: 'failing', label: 'Failing only' }]} /></div>
            <div className="overflow-x-auto">
              <table className="w-full text-body-sm">
                <caption className="sr-only">Contrast ratios for {brand} {mode}</caption>
                <thead><tr><th scope="col" className={th}>Specimen</th><th scope="col" className={th}>Foreground</th><th scope="col" className={th}>Background</th><th scope="col" className={th}>Min</th><th scope="col" className={th}>Ratio</th><th scope="col" className={th}>Result</th></tr></thead>
                <tbody>
                  {shownRows.map((r) => {
                    const fg = colorValue(r.fg);
                    const bg = colorValue(r.bg);
                    return (
                    <tr key={`${r.fg}|${r.bg}`} className="border-t border-border-subtle">
                      <td className="py-inset-xs">{fg && bg ? <span aria-hidden="true" data-testid={`specimen-${r.fg}|${r.bg}`} className="inline-flex h-[2rem] w-[3rem] items-center justify-center rounded-control-sm border border-border-subtle text-label-lg" style={{ color: fg, backgroundColor: bg }}>Aa</span> : <span className="text-text-secondary">-</span>}</td>
                      <td className={`py-inset-xs ${mono}`}>{r.fg}</td>
                      <td className={`py-inset-xs ${mono}`}>{r.bg}</td>
                      <td className="py-inset-xs tabular-nums">{r.min}</td>
                      <td className="py-inset-xs tabular-nums">{r.ratio.toFixed(2)}</td>
                      <td className="py-inset-xs"><Badge tone={r.pass ? 'success' : 'danger'} emphasis="tint">{r.pass ? 'Pass' : 'Fail'}</Badge></td>
                    </tr>
                    );
                  })}
                  {shownRows.length === 0 && <tr className="border-t border-border-subtle"><td colSpan={6} className="py-inset-sm text-text-secondary">Every pair meets its minimum in this theme.</td></tr>}
                </tbody>
              </table>
            </div>
            </>
          )}
        </Section>
      )}

      {sections.other.length > 0 && (
        <Section id="other-tokens" title="Component and other tokens" note="Tokens that components build from the semantic ones, plus layers, opacity and other values.">
          <div className="overflow-x-auto">
            <table className="w-full text-body-sm">
              <caption className="sr-only">Component and other tokens for {brand} {mode}</caption>
              <thead><tr><th scope="col" className={th}>Token</th><th scope="col" className={th}>Value</th><th scope="col" className={th}><span className="sr-only">Copy</span></th></tr></thead>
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
                      <td className="py-inset-xs"><TokenCopy token={t} theme={theme} format={format} /></td>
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
