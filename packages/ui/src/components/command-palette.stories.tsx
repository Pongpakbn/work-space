import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { CommandPalette, CommandPaletteTrigger, type CommandPaletteItem } from './command-palette.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Navigation/CommandPalette',
  component: CommandPalette,
  // Stories render their own state; placeholders satisfy the required props.
  args: { open: false, onOpenChange: () => {}, items: [], onSelect: () => {} },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Search a list the product already holds (pages, projects, commands, settings) and jump to one result from the keyboard. **CommandPaletteTrigger** is the search button that opens it; Ctrl or Cmd + K opens it from anywhere.

**Use** it as a fast path for people who know what they want. It never replaces visible navigation. Matching is local and synchronous; for server-side search use **Combobox** with \`onSearch\`.

**Accessibility:** a Modal with an ARIA 1.2 combobox: focus stays in the input, arrow keys move the highlighted result, Enter chooses it, Esc closes and returns focus. The result count is announced, including "no results".

**Tokens:** \`dialog.*\` (shared with Modal), \`color.interactive.selected\` (highlighted result).

**Products may** group items, order the groups, add keywords and a custom \`filter\`. **Products may not** put actions that destroy data behind a single Enter without confirming.

**References:** WAI-ARIA APG [Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) and [Dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · Built on Modal ([Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)) · Contract: \`docs/architecture/05 §CommandPalette\``,
      },
    },
  },
  // The open dialog is captured by its own play function and the a11y pass; it needs no visual baseline.
  tags: ['no-visual'],
} satisfies Meta<typeof CommandPalette>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SearchAndJump: Story = {
  render: function Render() {
    const t = useT();
    const [open, setOpen] = useState(false);
    const [chosen, setChosen] = useState('');
    const items: CommandPaletteItem[] = [
      { id: 'p1', group: t('โปรเจกต์', 'Projects'), label: 'Atlas', description: t('ทีมออกแบบ', 'Design team') },
      { id: 'p2', group: t('โปรเจกต์', 'Projects'), label: 'Beacon', description: t('ทีมการตลาด', 'Marketing'), keywords: 'campaign' },
      { id: 'c1', group: t('คำสั่ง', 'Commands'), label: t('เชิญสมาชิก', 'Invite member'), description: 'Atlas', keywords: 'invite team' },
      { id: 'c2', group: t('คำสั่ง', 'Commands'), label: t('สร้างโปรเจกต์', 'Create project') },
      { id: 'd1', group: t('เอกสาร', 'Docs'), label: t('สรุปโปรเจกต์', 'Project brief'), description: 'Atlas', trailing: <ExternalLinkIcon size="sm" aria-label={t('เปิดนอกหน้านี้', 'Opens outside this page')} /> },
    ];
    return (
      <div className="flex max-w-sm flex-col gap-stack-sm">
        <CommandPaletteTrigger onClick={() => setOpen(true)} />
        <p className="text-body-sm text-text-secondary" role="status">{chosen ? t(`เลือก: ${chosen}`, `Chosen: ${chosen}`) : t('ยังไม่ได้เลือก', 'Nothing chosen yet')}</p>
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          items={items}
          groupOrder={[t('โปรเจกต์', 'Projects'), t('คำสั่ง', 'Commands'), t('เอกสาร', 'Docs')]}
          onSelect={(item) => setChosen(item.label)}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const en = globals.locale === 'en';
    await userEvent.click(canvas.getByRole('button', { name: new RegExp(en ? 'Search' : 'ค้นหา') }));
    const dialog = within(document.body);
    const input = await dialog.findByRole('combobox');
    await userEvent.type(input, 'atlas');
    await expect(dialog.getAllByRole('option')).toHaveLength(3);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent(new RegExp(en ? 'Chosen: Invite member' : 'เลือก: เชิญสมาชิก')));
  },
};

export const NoResults: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return <CommandPalette open={open} onOpenChange={setOpen} items={[{ id: 'a', label: 'Atlas' }]} onSelect={() => {}} />;
  },
  play: async ({ userEvent }) => {
    const dialog = within(document.body);
    await userEvent.type(await dialog.findByRole('combobox'), 'zzz');
    await expect(await dialog.findByRole('status')).toBeInTheDocument();
  },
};
