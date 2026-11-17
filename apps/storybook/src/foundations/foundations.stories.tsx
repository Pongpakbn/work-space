// Foundations pages are generated from @pongpakbn/tokens' token list, so they can't drift from the build.
// Values shown are read from the live CSS variables, so they follow the toolbar brand/mode.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { cssVar, tokens, vars } from '@pongpakbn/tokens';

const meta = { title: 'Foundations', parameters: { docs: { disable: true } }, tags: ['!autodocs'] } satisfies Meta;
export default meta;
type Story = StoryObj;

/** Reads a computed custom property and re-reads when the theme attributes change. */
function useComputed(name: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState('');
  useEffect(() => {
    const read = () => ref.current && setValue(getComputedStyle(ref.current).getPropertyValue(name).trim());
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-brand', 'data-theme', 'lang'] });
    return () => mo.disconnect();
  }, [name]);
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

function Swatch({ token }: { token: string }) {
  const [ref, value] = useComputed(toVar(token));
  return (
    <div ref={ref} className="flex items-center gap-inline-sm rounded-control-md border border-border-subtle bg-surface-card p-inset-xs">
      <span aria-hidden="true" className="size-control-md shrink-0 rounded-control-sm border border-border-subtle" style={{ background: cssVar(token as never) }} />
      <span className="flex min-w-0 flex-col">
        <code className="truncate font-mono text-caption text-text-primary">{token.replace(/^color\./, '')}</code>
        <code className="font-mono text-caption text-text-secondary">{value}</code>
      </span>
    </div>
  );
}

const colorGroups = [...new Set(tokens.filter((t) => t.startsWith('color.')).map((t) => t.split('.')[1]))];

export const Colors: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-xl">
      <p className="max-w-prose text-body-md text-text-secondary">
        Semantic color tokens for the current brand and mode (switch them in the toolbar). Primitives are never exposed. Every text and boundary pair here passes WCAG AA in all themes (tools/token-lint).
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
