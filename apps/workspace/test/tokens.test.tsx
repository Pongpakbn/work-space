import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TokensExplorer } from '@/components/tokens-explorer';
import { contrastRows, groupColors, matches, pixels, sectionsOf, show, themeId, valueFor, type TokensData } from '@/lib/tokens';

const themes = ['default', 'mono'].flatMap((brand) => (['light', 'dark'] as const).map((mode) => ({ id: themeId(brand, mode), brand, mode })));

// A small slice of the real shape: one token of every kind the page knows, some per theme and some the same everywhere.
const data: TokensData = {
  brands: ['default', 'mono'],
  themes,
  tokens: [
    { name: 'button.height.md', kind: 'dimension', value: '2.5rem' },
    { name: 'color.action.primary.default', kind: 'color', by: { 'default.light': '#2563eb', 'default.dark': '#60a5fa', 'mono.light': '#171717', 'mono.dark': '#fafafa' } },
    { name: 'color.text.primary', kind: 'color', by: { 'default.light': '#111827', 'default.dark': '#f9fafb', 'mono.light': '#171717', 'mono.dark': '#fafafa' } },
    { name: 'color.text.secondary', kind: 'color', value: '#4b5563' },
    { name: 'elevation.raised', kind: 'shadow', value: '0px 1px 2px 0px rgba(0, 0, 0, 0.08)' },
    { name: 'layer.modal', kind: 'number', value: 400 },
    { name: 'motion.duration.fast', kind: 'duration', value: '100ms' },
    { name: 'radius.control.md', kind: 'dimension', value: '0.5rem' },
    { name: 'size.icon.md', kind: 'dimension', value: '1.25rem' },
    { name: 'space.inset.md', kind: 'dimension', value: '1rem' },
    { name: 'typography.body.md', kind: 'typography', value: { fontFamily: "Inter, 'Noto Sans Thai', sans-serif", fontSize: '1rem', fontWeight: 400, lineHeight: '1.5', letterSpacing: '0' } },
    { name: 'typography.family.body', kind: 'text', value: "Inter, 'Noto Sans Thai', sans-serif" },
  ],
  contrast: {
    summary: '2 pairs × 4 themes = 8 checks, 1 failing.',
    pairs: [
      { fg: 'text.primary', bg: 'background.canvas', min: 4.5, ratios: { 'default.light': 16.98, 'default.dark': 19.27, 'mono.light': 17.93, 'mono.dark': 18.97 } },
      { fg: 'text.muted', bg: 'surface.card', min: 4.5, ratios: { 'default.light': 4.83, 'default.dark': 6.99, 'mono.light': 4.2, 'mono.dark': 7.11 } },
    ],
  },
};

async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  const message = results.violations.map((v) => `${v.id}: ${v.help}\n  ${v.nodes.map((n) => n.html).join('\n  ')}`).join('\n');
  if (results.violations.length) throw new Error(`axe found ${results.violations.length} violation(s):\n${message}`);
}

describe('token helpers', () => {
  it('reads one value for every theme or one per theme', () => {
    const [button, primary] = [data.tokens[0]!, data.tokens[1]!];
    expect(valueFor(button, 'mono.dark')).toBe('2.5rem');
    expect(valueFor(primary, 'default.dark')).toBe('#60a5fa');
  });

  it('shows a typography token like its CSS shorthand and everything else as text', () => {
    expect(show(data.tokens.find((t) => t.name === 'typography.body.md')!.value!)).toBe('400 1rem/1.5 Inter');
    expect(show(400)).toBe('400');
    expect(show('0.5rem')).toBe('0.5rem');
  });

  it('matches when every word is in the name, in any case', () => {
    expect(matches('color.text.primary', 'text primary')).toBe(true);
    expect(matches('color.text.primary', 'TEXT')).toBe(true);
    expect(matches('color.text.primary', 'text muted')).toBe(false);
    expect(matches('anything', '   ')).toBe(true);
  });

  it('turns rem and px into pixels and refuses anything else', () => {
    expect(pixels('1rem')).toBe(16);
    expect(pixels('0.5rem')).toBe(8);
    expect(pixels('12px')).toBe(12);
    expect(pixels('100ms')).toBeNull();
    expect(pixels(400)).toBeNull();
  });

  it('puts every token in exactly one section', () => {
    const s = sectionsOf(data.tokens, '');
    const counted = Object.values(s).reduce((n, list) => n + list.length, 0);
    expect(counted).toBe(data.tokens.length);
    expect(s.colors.map((t) => t.name)).toEqual(['color.action.primary.default', 'color.text.primary', 'color.text.secondary']);
    expect(s.typography.map((t) => t.name)).toEqual(['typography.body.md']);
    expect(s.families.map((t) => t.name)).toEqual(['typography.family.body']);
    expect(s.spacing.map((t) => t.name)).toEqual(['size.icon.md', 'space.inset.md']);
    expect(s.radius.map((t) => t.name)).toEqual(['radius.control.md']);
    expect(s.elevation.map((t) => t.name)).toEqual(['elevation.raised']);
    expect(s.motion.map((t) => t.name)).toEqual(['motion.duration.fast']);
    expect(s.other.map((t) => t.name)).toEqual(['button.height.md', 'layer.modal']);
    expect(sectionsOf(data.tokens, 'text').colors).toHaveLength(2);
  });

  it('groups colours by their second name segment', () => {
    expect(groupColors(sectionsOf(data.tokens, '').colors).map((g) => [g.group, g.tokens.length])).toEqual([['action', 1], ['text', 2]]);
  });

  it('lists the contrast pairs of one theme with failing pairs first, then the tightest margins', () => {
    const rows = contrastRows(data, 'mono.light');
    expect(rows.map((r) => [r.fg, r.pass])).toEqual([['text.muted', false], ['text.primary', true]]);
    expect(contrastRows(data, 'default.light').every((r) => r.pass)).toBe(true);
    expect(contrastRows(data, 'default.light', 'muted').map((r) => r.fg)).toEqual(['text.muted']);
    expect(contrastRows({ ...data, contrast: null }, 'mono.light')).toEqual([]);
  });
});

describe('TokensExplorer', () => {
  it('shows the values of the chosen brand and mode and follows the switches', async () => {
    const { container } = render(<TokensExplorer data={data} />);
    const primary = () => within(screen.getByTestId('token-color.action.primary.default'));
    expect(primary().getByText('#2563eb')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(primary().getByText('#60a5fa')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Mono' }));
    expect(primary().getByText('#fafafa')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows every section, with real specimens, and the contrast table for the chosen theme', async () => {
    render(<TokensExplorer data={data} />);
    for (const name of ['Colour', 'Typography', 'Space and size', 'Radius', 'Elevation', 'Motion', 'Contrast', 'Component and other tokens']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    const contrast = within(screen.getByRole('table', { name: 'Contrast ratios for default light' }));
    expect(contrast.getAllByRole('row')).toHaveLength(3);
    expect(contrast.getAllByText('Pass')).toHaveLength(2);
    await userEvent.click(screen.getByRole('radio', { name: 'Mono' }));
    const mono = within(screen.getByRole('table', { name: 'Contrast ratios for mono light' }));
    expect(mono.getByText('Fail')).toBeInTheDocument();
    expect(screen.getByText(/Showing Mono light: 1 pair\(s\) below the minimum/)).toBeInTheDocument();
  });

  it('filters by name across every section and says when nothing matches', async () => {
    render(<TokensExplorer data={data} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter tokens by name' }), 'text primary');
    expect(screen.getByTestId('token-color.text.primary')).toBeInTheDocument();
    expect(screen.queryByTestId('token-color.text.secondary')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Typography' })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByRole('textbox', { name: 'Filter tokens by name' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter tokens by name' }), 'zzz');
    expect(screen.getByText('No tokens match')).toBeInTheDocument();
  });

  it('says how to get the contrast report when it has not been generated', () => {
    render(<TokensExplorer data={{ ...data, contrast: null }} />);
    expect(screen.getByText(/Run npm run tokens:lint/)).toBeInTheDocument();
  });
});
