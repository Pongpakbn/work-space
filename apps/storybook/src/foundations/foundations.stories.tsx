// Foundations pages are generated from @pongpakbn/tokens' token list, so they can't drift from the build.
// Values shown are read from the live CSS variables, so they follow the toolbar brand/mode.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { cssVar, tokens, vars } from '@pongpakbn/tokens';

const meta = { title: 'Foundations', parameters: { docs: { disable: true }, controls: { disable: true }, actions: { disable: true } }, tags: ['!autodocs'] } satisfies Meta;
export default meta;
type Story = StoryObj;

// One shared observer on <html> watches every theme attribute (brand, mode, density, contrast, lang)
// instead of mounting one subtree MutationObserver per token swatch.
let themeVersion = 0;
const themeListeners = new Set<() => void>();
let rootObserver: MutationObserver | null = null;

function subscribeThemeAttrs(listener: () => void) {
  themeListeners.add(listener);
  if (!rootObserver && typeof document !== 'undefined') {
    rootObserver = new MutationObserver(() => {
      themeVersion += 1;
      for (const fn of themeListeners) fn();
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-brand', 'data-theme', 'data-density', 'data-contrast', 'lang'],
    });
  }
  return () => {
    themeListeners.delete(listener);
    if (themeListeners.size === 0 && rootObserver) {
      rootObserver.disconnect();
      rootObserver = null;
    }
  };
}
const getThemeVersion = () => themeVersion;

/** Reads a computed custom property and re-reads when any theme attribute changes. */
function useComputed(name: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('');
  const version = useSyncExternalStore(subscribeThemeAttrs, getThemeVersion, getThemeVersion);
  useEffect(() => {
    if (ref.current) setValue(getComputedStyle(ref.current).getPropertyValue(name).trim());
  }, [name, version]);
  return [ref, value] as const;
}

const toVar = (token: string) => `--wds-${token.replaceAll('.', '-')}`;

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-stack-sm">
      <div>
        <h2 className="text-heading-md">{title}</h2>
        {description && <p className="text-body-sm text-text-secondary">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** The utility class people type for a colour token: text-* for text and foregrounds, border-* for borders, bg-* otherwise. */
function utilityFor(token: string) {
  const name = token.replace(/^color\./, '').replaceAll('.', '-');
  if (token.startsWith('color.text.') || /foreground$/.test(token)) return `text-${name}`;
  if (token.startsWith('color.border.') || /\.border$/.test(token)) return `border-${name}`;
  return `bg-${name}`;
}

function Swatch({ token }: { token: string }) {
  const [ref, value] = useComputed(toVar(token));
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const utility = utilityFor(token);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const copy = () => {
    void navigator.clipboard
      ?.writeText(utility)
      .then(() => {
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  };
  return (
    <div ref={ref} className="flex items-center gap-inline-sm rounded-control-md border border-border-subtle bg-surface-card p-inset-xs">
      <span aria-hidden="true" className="size-control-md shrink-0 rounded-control-sm border border-border-subtle" style={{ background: cssVar(token as never) }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <code className="truncate font-mono text-caption text-text-primary">{utility}</code>
        <code className="truncate font-mono text-caption text-text-secondary">{token} · {value}</code>
      </span>
      <button type="button" onClick={copy} className="wds-focus-ring inline-flex h-control-sm shrink-0 items-center justify-center rounded-control-sm px-inline-sm text-caption text-text-secondary hover:bg-interactive-hover" aria-label={`Copy ${utility}`}>
        {copied ? 'Copied' : 'Copy'}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `Copied ${utility}` : ''}
      </span>
    </div>
  );
}

const colorGroups = [...new Set(tokens.filter((t) => t.startsWith('color.')).map((t) => t.split('.')[1]))];

export const Colors: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-xl">
      <p className="max-w-prose text-body-md text-text-secondary">
        Semantic colour tokens for the current brand and mode (switch them in the toolbar). The first line of each swatch is the utility class to use in code; Copy puts it on the clipboard. Primitives are never exposed. Every text and boundary pair here passes WCAG AA in all themes (tools/token-lint).
      </p>
      {colorGroups.map((group) => (
        <Section key={group} title={group}>
          <div className="grid gap-inline-sm sm:grid-cols-2 xl:grid-cols-3">
            {tokens.filter((t) => t.startsWith(`color.${group}.`)).map((t) => <Swatch key={t} token={t} />)}
          </div>
        </Section>
      ))}
    </div>
  ),
};

const typeRoles = tokens.filter((t) => t.startsWith('typography.') && !t.startsWith('typography.family.'));

/** Thai and English samples read their own computed metrics (Thai gets :lang(th) line-heights). */
function Metrics({ v, lang }: { v: string; lang: 'th' | 'en' }) {
  const [ref, size] = useComputed(`${v}-font-size`);
  const [lhRef, lineHeight] = useComputed(`${v}-line-height`);
  return (
    <span ref={(el) => { ref.current = el as never; lhRef.current = el as never; }} lang={lang} className="font-mono text-caption text-text-secondary">
      {lang} {size} / {lineHeight}
    </span>
  );
}

function TypeRow({ token }: { token: string }) {
  const v = toVar(token);
  // Inline var() styles, not a dynamic `text-${role}` class: Tailwind can't see class names built at
  // runtime, so roles unused elsewhere (display-*, code) would silently not exist.
  const style = Object.fromEntries(
    (['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'] as const).map((p) => [p.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), `var(${v}-${p})`]),
  );
  return (
    <div className="grid gap-inline-md border-b border-border-subtle py-inset-sm md:grid-cols-[12rem_1fr]">
      <div className="flex flex-col">
        <code className="font-mono text-caption text-text-primary">text-{token.slice('typography.'.length).replaceAll('.', '-')}</code>
        <Metrics v={v} lang="th" />
        <Metrics v={v} lang="en" />
      </div>
      <div className="flex min-w-0 flex-col gap-stack-xs">
        <p lang="th" className="text-text-primary" style={style}>ออกแบบครั้งเดียว ใช้ได้ทุกแบรนด์ ปั่นป่วน ฟ้ำ กุ้ง</p>
        <p lang="en" className="text-text-secondary" style={style}>Design once, use for every brand</p>
      </div>
    </div>
  );
}

export const Typography: Story = {
  render: () => (
    <Section title="Typography roles" description="Each role is one utility (text-body-md …). Thai lines get taller line-heights and zero letter-spacing automatically via :lang(th); the English line beside it uses Latin metrics.">
      <div className="flex flex-col">{typeRoles.map((t) => <TypeRow key={t} token={t} />)}</div>
    </Section>
  ),
};

function SpaceRow({ token }: { token: string }) {
  const [ref, value] = useComputed(toVar(token));
  return (
    <div ref={ref} className="flex items-center gap-inline-md">
      <code className="w-[12rem] shrink-0 font-mono text-caption text-text-primary">{token.replace(/^(space|size)\./, '')}</code>
      <span aria-hidden="true" className="h-icon-sm rounded-control-sm bg-action-primary-default" style={{ width: cssVar(token as never) }} />
      <code className="font-mono text-caption text-text-secondary">{value}</code>
    </div>
  );
}

function ShapeTile({ token, kind }: { token: string; kind: 'radius' | 'elevation' }) {
  return (
    <div className="flex flex-col items-center gap-stack-xs">
      <span
        aria-hidden="true"
        className="size-[4.5rem] border border-border-default bg-surface-card"
        style={kind === 'radius' ? { borderRadius: cssVar(token as never) } : { boxShadow: cssVar(token as never), borderRadius: vars.radius.container.md }}
      />
      <code className="font-mono text-caption text-text-secondary">{token.split('.').slice(1).join('.')}</code>
    </div>
  );
}

export const SpacingShapeElevation: Story = {
  name: 'Spacing, shape & elevation',
  render: () => (
    <div className="flex flex-col gap-stack-xl">
      <Section title="Spacing" description="Named by relationship: inset (padding), stack (vertical gap), inline (horizontal gap), layout.">
        <div className="flex flex-col gap-stack-xs">{tokens.filter((t) => t.startsWith('space.')).map((t) => <SpaceRow key={t} token={t} />)}</div>
      </Section>
      <Section title="Control & icon sizes">
        <div className="flex flex-col gap-stack-xs">{tokens.filter((t) => t.startsWith('size.control.') || t.startsWith('size.icon.') || t === 'size.touch-target').map((t) => <SpaceRow key={t} token={t} />)}</div>
      </Section>
      <Section title="Radius" description="Brands remap these: Brand A is crisper, Brand B rounder.">
        <div className="flex flex-wrap gap-inline-lg">{tokens.filter((t) => t.startsWith('radius.')).map((t) => <ShapeTile key={t} token={t} kind="radius" />)}</div>
      </Section>
      <Section title="Elevation" description="Dark mode uses stronger shadows; surfaces also lighten as they rise.">
        <div className="flex flex-wrap gap-inline-lg">{tokens.filter((t) => t.startsWith('elevation.')).map((t) => <ShapeTile key={t} token={t} kind="elevation" />)}</div>
      </Section>
    </div>
  ),
};

function TokenTable({ caption, rows, unit }: { caption: string; rows: { token: string; utility: string; note: string }[]; unit: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full max-w-content border-collapse text-body-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border-subtle text-start text-label-md text-text-secondary">
            <th scope="col" className="py-inset-xs text-start">Token</th>
            <th scope="col" className="py-inset-xs text-start">Utility</th>
            <th scope="col" className="py-inset-xs text-start">{unit}</th>
            <th scope="col" className="py-inset-xs text-start">Use for</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.token} className="border-b border-border-subtle">
              <td className="py-inset-xs"><code className="font-mono text-caption">{r.token}</code></td>
              <td className="py-inset-xs"><code className="font-mono text-caption">{r.utility}</code></td>
              <td className="py-inset-xs"><TokenValue token={r.token} /></td>
              <td className="py-inset-xs text-text-secondary">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TokenValue({ token }: { token: string }) {
  const [ref, value] = useComputed(toVar(token));
  return <code ref={ref as never} className="font-mono text-caption text-text-secondary">{value}</code>;
}

const layerNotes: Record<string, string> = {
  base: 'Page content',
  sticky: 'Sticky headers, bottom navigation',
  overlay: 'Scrims behind dialogs and drawers',
  modal: 'Modal and Drawer panels',
  dropdown: 'Select lists, dropdown menus',
  popover: 'Popovers, combobox lists',
  toast: 'Toasts, above dialogs',
  tooltip: 'Tooltips and the skip link: always on top',
};
const motionNotes: Record<string, string> = {
  instant: 'No animation (state swaps, reduced motion)',
  fast: 'Hover and press feedback (the default transition)',
  moderate: 'Small surfaces opening: menus, tooltips',
  slow: 'Larger surfaces: dialogs, drawers',
  deliberate: 'Rare, emphasised changes',
  standard: 'Elements that move or resize on screen',
  enter: 'Elements appearing',
  exit: 'Elements leaving',
};

export const LayersAndMotion: Story = {
  name: 'Layers & motion',
  render: () => (
    <div className="flex flex-col gap-stack-xl">
      <Section title="Layers" description="Stacking order. Use the z-* utility; numeric z-index is blocked by lint, so a new layer means a new token, not a bigger number.">
        <TokenTable caption="Layer tokens" unit="z-index" rows={tokens.filter((t) => t.startsWith('layer.')).map((t) => { const n = t.split('.')[1]!; return { token: t, utility: `z-${n}`, note: layerNotes[n] ?? '' }; })} />
      </Section>
      <Section title="Motion" description="Durations and easings. Animations run only when the user allows motion (motion-safe); with reduced motion they become instant.">
        <TokenTable caption="Motion tokens" unit="Value" rows={tokens.filter((t) => t.startsWith('motion.')).map((t) => { const n = t.split('.')[2]!; const kind = t.split('.')[1]; return { token: t, utility: kind === 'duration' ? `duration-${n}` : `ease-${n}`, note: motionNotes[n] ?? '' }; })} />
      </Section>
    </div>
  ),
};
