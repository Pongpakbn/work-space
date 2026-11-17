import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { CopyIcon, EditIcon, ExternalLinkIcon, MoreHorizontalIcon, TrashIcon } from '@pongpakbn/icons';
import { Button } from './button.js';
import { Field } from './field.js';
import { Input } from './input.js';
import { IconButton } from './icon-button.js';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover.js';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from './dropdown-menu.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Overlays/Popover & Menu',
  component: PopoverContent,
  parameters: {
    docs: {
      description: {
        component: `**Popover** is a non-modal panel with interactive content (share, quick edit), anchored to a trigger. The trigger exposes \`aria-expanded\`, Esc closes it and returns focus, and placement is collision-aware. Give it an \`aria-label\` when there's no heading.

**DropdownMenu** is a list of **actions** (menu button pattern). Arrow keys and typeahead navigate, Enter activates. Checkbox and radio items announce their state. \`destructive\` items use danger tokens and should open a confirmation.

Both are portalled and take the theme from \`<html data-brand data-theme>\`. Tokens: \`color.surface.overlay\`, \`elevation.overlay\`, \`color.interactive.hover\`, \`layer.popover\` / \`layer.dropdown\`.`,
      },
    },
  },
} satisfies Meta<typeof PopoverContent>;
export default meta;
type Story = StoryObj<typeof meta>;

function ShareDemo() {
  const t = useT();
  return (
    <div className="flex min-h-[16rem] items-start">
      <Popover>
        <PopoverTrigger asChild><Button variant="secondary" iconStart={<ExternalLinkIcon size="sm" />}>{t('แชร์', 'Share')}</Button></PopoverTrigger>
        <PopoverContent aria-label={t('แชร์โปรเจกต์', 'Share project')} align="start">
          <p className="text-label-md">{t('ลิงก์สำหรับผู้มีสิทธิ์', 'Link for people with access')}</p>
          <Field label={t('ลิงก์', 'Link')} labelHidden><Input readOnly defaultValue="https://atlas.example.com/p/42" /></Field>
          <div className="flex justify-end gap-inline-sm">
            <PopoverClose asChild><Button size="sm" variant="ghost">{t('ปิด', 'Close')}</Button></PopoverClose>
            <Button size="sm" iconStart={<CopyIcon size="sm" />}>{t('คัดลอก', 'Copy')}</Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export const PopoverShare: Story = {
  name: 'Popover',
  render: () => <ShareDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const trigger = canvas.getByRole('button', { name: t('แชร์', 'Share') });
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await within(document.body).findByRole('dialog', { name: t('แชร์โปรเจกต์', 'Share project') });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(trigger).toHaveFocus()); // after the exit animation
  },
};

function MenuDemo({ onAction }: { onAction: (a: string) => void }) {
  const t = useT();
  const [archived, setArchived] = useState(false);
  const [sort, setSort] = useState('recent');
  return (
    <div className="flex min-h-[20rem] items-start">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={t('ตัวเลือกโปรเจกต์', 'Project options')} icon={<MoreHorizontalIcon />} variant="secondary" tooltip={false} />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem icon={<EditIcon />} shortcut="E" onSelect={() => onAction('rename')}>{t('เปลี่ยนชื่อ', 'Rename')}</DropdownMenuItem>
          <DropdownMenuItem icon={<CopyIcon />} shortcut="⌘D" onSelect={() => onAction('duplicate')}>{t('ทำสำเนา', 'Duplicate')}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>{t('มุมมอง', 'View')}</DropdownMenuLabel>
          <DropdownMenuCheckboxItem checked={archived} onCheckedChange={setArchived}>{t('แสดงที่เก็บถาวร', 'Show archived')}</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
            <DropdownMenuRadioItem value="recent">{t('ล่าสุด', 'Most recent')}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="name">{t('ตามชื่อ', 'By name')}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive icon={<TrashIcon />} onSelect={() => onAction('delete')}>{t('ลบโปรเจกต์', 'Delete project')}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export const Menu: StoryObj<{ onAction: (a: string) => void }> = {
  args: { onAction: fn() },
  render: (args) => <MenuDemo onAction={args.onAction} />,
  play: async ({ canvas, userEvent, globals, args }) => {
    const t = pick(globals);
    canvas.getByRole('button', { name: t('ตัวเลือกโปรเจกต์', 'Project options') }).focus();
    await userEvent.keyboard('{Enter}');
    const menu = await within(document.body).findByRole('menu');
    await expect(within(menu).getByRole('menuitemradio', { name: t('ล่าสุด', 'Most recent') })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(within(menu).getByRole('menuitem', { name: new RegExp(t('ทำสำเนา', 'Duplicate')) }));
    await expect(args.onAction).toHaveBeenCalledWith('duplicate');
    await waitFor(() => {
      expect(within(document.body).queryByRole('menu')).toBeNull();
      expect(document.querySelector('[data-aria-hidden]')).toBeNull();
    });
  },
};
