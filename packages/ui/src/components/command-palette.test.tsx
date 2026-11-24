import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WdsProvider } from '../i18n/provider.js';
import { expectNoAxeViolations } from '../test/axe.js';
import { CommandPalette, CommandPaletteTrigger, filterCommands, type CommandPaletteItem } from './command-palette.js';

const items: CommandPaletteItem[] = [
  { id: 'p1', group: 'Projects', label: 'Vaultessed', description: 'Personal finance' },
  { id: 'p2', group: 'Projects', label: 'RiPhSa', description: 'Language learning', keywords: 'vocabulary srs' },
  { id: 'c1', group: 'Commands', label: 'npm run dev', description: 'Vaultessed', keywords: 'next dev -p 4000' },
  { id: 'n1', group: 'Notes', label: 'ฐานข้อมูลไม่มีประวัติ migration', description: 'Vaultessed', lang: 'th' },
  { id: 'x1', label: 'Ungrouped result', description: 'no heading' },
];

function Harness({ onSelect = () => {}, shortcut, initialOpen = true }: { onSelect?: (i: CommandPaletteItem) => void; shortcut?: boolean; initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <>
      <CommandPaletteTrigger onClick={() => setOpen(true)} />
      <CommandPalette open={open} onOpenChange={setOpen} items={items} onSelect={onSelect} groupOrder={['Projects', 'Commands', 'Notes']} shortcut={shortcut} />
    </>
  );
}

describe('filterCommands', () => {
  it('needs every word, in any case, in the label, description, keywords or group', () => {
    expect(filterCommands(items, 'vaultessed').map((i) => i.id)).toEqual(['p1', 'c1', 'n1']);
    expect(filterCommands(items, 'FINANCE').map((i) => i.id)).toEqual(['p1']);
    expect(filterCommands(items, 'vocabulary').map((i) => i.id)).toEqual(['p2']);
    expect(filterCommands(items, 'vaultessed finance').map((i) => i.id)).toEqual(['p1']);
    expect(filterCommands(items, 'commands dev').map((i) => i.id)).toEqual(['c1']);
    expect(filterCommands(items, 'zzz')).toEqual([]);
  });

  it('matches nothing for an empty query, so the palette starts empty', () => {
    expect(filterCommands(items, '')).toEqual([]);
    expect(filterCommands(items, '   ')).toEqual([]);
  });

  it('keeps each group together in the given order, then first appearance, with label matches first inside a group', () => {
    const results = filterCommands(items, 'e', { groupOrder: ['Notes', 'Projects'] });
    const groups = results.map((i) => i.group);
    expect(groups.filter((g, i) => i === 0 || g !== groups[i - 1])).toEqual([...new Set(groups)]);
    expect(groups[0]).toBe('Notes');
    const inProjects = filterCommands(items, 'language', { groupOrder: ['Projects'] });
    expect(inProjects[0]?.id).toBe('p2');
  });

  it('caps the list at the limit', () => {
    expect(filterCommands(items, 'e', { limit: 2 })).toHaveLength(2);
  });

  it('matches Thai text exactly as typed (NFC)', () => {
    expect(filterCommands(items, 'ประวัติ').map((i) => i.id)).toEqual(['n1']);
  });
});

describe('CommandPalette', () => {
  it('is a modal with a combobox named Search, an empty listbox until something is typed, and no axe violations', async () => {
    const { baseElement } = render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'ค้นหา' });
    expect(screen.getByRole('dialog', { name: 'ค้นหา' })).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    await userEvent.type(input, 'vaultessed');
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    await expectNoAxeViolations(baseElement);
  });

  it('moves the highlight with the arrow keys, keeps focus in the input, and chooses with Enter', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const input = screen.getByRole('combobox');
    await userEvent.type(input, 'vaultessed');
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('chooses a result on click, and closes and clears on Escape', async () => {
    const onSelect = vi.fn();
    const { unmount } = render(<Harness onSelect={onSelect} />);
    await userEvent.type(screen.getByRole('combobox'), 'riphsa');
    await userEvent.click(screen.getByRole('option', { name: /RiPhSa/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'p2' }));
    unmount();

    render(<Harness />);
    await userEvent.type(screen.getByRole('combobox'), 'riphsa');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /ค้นหา/ }));
    expect(screen.getByRole('combobox')).toHaveValue('');
  });

  it('does not choose while an IME composition is in progress', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const input = screen.getByRole('combobox');
    await userEvent.type(input, 'vaultessed');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('shows group headings once per group, Thai text marked with its language, and says when nothing matches', async () => {
    render(<Harness />);
    await userEvent.type(screen.getByRole('combobox'), 'vaultessed');
    expect(screen.getAllByText('Projects')).toHaveLength(1);
    expect(screen.getByText('ฐานข้อมูลไม่มีประวัติ migration')).toHaveAttribute('lang', 'th');
    await userEvent.clear(screen.getByRole('combobox'));
    await userEvent.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent('ไม่พบผลลัพธ์สำหรับ "zzz"');
  });

  it('opens and closes from Ctrl K, unless the product owns the shortcut', async () => {
    const { unmount } = render(<Harness initialOpen={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    unmount();

    render(<Harness initialOpen={false} shortcut={false} />);
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens from the trigger, which shows the shortcut', async () => {
    render(<Harness initialOpen={false} />);
    const trigger = screen.getByRole('button', { name: /ค้นหา/ });
    expect(trigger).toHaveTextContent('Ctrl K');
    await userEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('localizes its strings and takes its own label and placeholder', () => {
    render(
      <WdsProvider lang="en">
        <CommandPalette open onOpenChange={() => {}} items={items} onSelect={() => {}} label="Find a project" placeholder="Project or command" />
      </WdsProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Find a project' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Find a project' })).toHaveAttribute('placeholder', 'Project or command');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('names the results listbox once there are results, and keeps the empty message outside any listbox', async () => {
    render(
      <WdsProvider lang="en">
        <CommandPalette open onOpenChange={() => {}} items={items} onSelect={() => {}} />
      </WdsProvider>,
    );
    await userEvent.type(screen.getByRole('combobox'), 'ledger');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('No results for "ledger"');
    await userEvent.clear(screen.getByRole('combobox'));
    await userEvent.type(screen.getByRole('combobox'), 'vaultessed');
    expect(screen.getByRole('listbox', { name: 'Results' })).toBeInTheDocument();
  });

  it('can use the product\'s own matching', async () => {
    render(<CommandPalette open onOpenChange={() => {}} items={items} onSelect={() => {}} filter={(all, q) => all.filter((i) => i.id === q)} />);
    await userEvent.type(screen.getByRole('combobox'), 'c1');
    expect(screen.getAllByRole('option')).toHaveLength(1);
  });
});
