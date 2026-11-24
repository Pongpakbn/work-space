import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { CommandPalette, CommandPaletteTrigger, type CommandPaletteItem } from './command-palette.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Command palette',
  parameters: { layout: 'padded' },
  // The open dialog is captured by its own play function and the a11y pass; it needs no visual baseline.
  tags: ['no-visual'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SearchAndJump: Story = {
  render: function Render() {
    const t = useT();
    const [open, setOpen] = useState(false);
    const [chosen, setChosen] = useState('');
    const items: CommandPaletteItem[] = [
      { id: 'p1', group: t('โปรเจกต์', 'Projects'), label: 'Vaultessed', description: t('การเงินส่วนบุคคล', 'Personal finance') },
      { id: 'p2', group: t('โปรเจกต์', 'Projects'), label: 'RiPhSa', description: t('เรียนภาษา', 'Language learning'), keywords: 'vocabulary srs' },
      { id: 'c1', group: t('คำสั่ง', 'Commands'), label: 'npm run dev', description: 'Vaultessed', keywords: 'next dev' },
      { id: 'c2', group: t('คำสั่ง', 'Commands'), label: 'npm run build', description: 'RiPhSa' },
      { id: 'd1', group: t('เอกสาร', 'Docs'), label: 'DEPLOY.md', description: 'Vaultessed', trailing: <ExternalLinkIcon size="sm" aria-label={t('เปิดนอกหน้านี้', 'Opens outside this page')} /> },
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
    await userEvent.type(input, 'vaultessed');
    await expect(dialog.getAllByRole('option')).toHaveLength(3);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent(new RegExp(en ? 'Chosen: npm run dev' : 'เลือก: npm run dev')));
  },
};

export const NoResults: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return <CommandPalette open={open} onOpenChange={setOpen} items={[{ id: 'a', label: 'Alpha' }]} onSelect={() => {}} />;
  },
  play: async ({ userEvent }) => {
    const dialog = within(document.body);
    await userEvent.type(await dialog.findByRole('combobox'), 'zzz');
    await expect(await dialog.findByRole('status')).toBeInTheDocument();
  },
};
