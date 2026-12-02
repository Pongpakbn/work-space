// Brands side by side: the same semantic roles resolved in every brand × mode.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { brands, modes, vars } from '@pongpakbn/tokens';
import { Badge, Button } from '@pongpakbn/ui';

const meta = { title: 'Foundations/Brands', parameters: { docs: { disable: true }, controls: { disable: true }, actions: { disable: true } }, tags: ['!autodocs'] } satisfies Meta;
export default meta;

const LABEL: Record<string, string> = { mono: 'Mono', default: 'Default', 'brand-a': 'Brand A', 'brand-b': 'Brand B' };
const ROLES = [
  ['action.primary', vars.color.action.primary.default],
  ['action.primary.subtle', vars.color.action.primary.subtle],
  ['text.link', vars.color.text.link],
  ['background.canvas', vars.color.background.canvas],
  ['surface.card', vars.color.surface.card],
  ['border.strong', vars.color.border.strong],
  ['focus.ring', vars.color.focus.ring],
  ['chart.sequential.4', vars.color.chart.sequential[4]],
] as const;

export const Brands: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-stack-lg">
      <p className="max-w-prose text-body-md text-text-secondary">
        Same components, same semantic roles, and brand files only. Each panel sets its own <code>data-brand</code> and <code>data-theme</code>.
      </p>
      <div className="grid gap-stack-md md:grid-cols-2">
        {brands.flatMap((b) => modes.map((m) => (
          <section key={`${b}/${m}`} data-brand={b} data-theme={m} className="flex flex-col gap-stack-sm rounded-container-md border border-border-subtle bg-background-canvas p-inset-md text-text-primary">
            <div className="flex items-baseline justify-between">
              <h2 className="text-heading-sm font-display">{LABEL[b] ?? b}</h2>
              <span className="font-mono text-caption text-text-muted">{m}</span>
            </div>
            <div className="grid grid-cols-4 gap-inline-xs">
              {ROLES.map(([name, value]) => (
                <div key={name} className="flex flex-col items-center gap-stack-xs">
                  <span aria-hidden="true" className="h-control-md w-full rounded-control-sm border border-border-subtle" style={{ background: value }} />
                  <span className="text-center font-mono text-caption text-text-secondary">{name}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-inline-xs">
              <Button size="sm">บันทึก</Button>
              <Button size="sm" variant="secondary">ยกเลิก</Button>
              <Badge tone="brand">ใหม่</Badge>
              <Badge tone="danger">ติดปัญหา</Badge>
            </div>
          </section>
        )))}
      </div>
    </div>
  ),
};
