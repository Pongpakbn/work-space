import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { CopyIcon, EditIcon, MoreHorizontalIcon, TrashIcon } from '@pongpakbn/icons';
import { IconButton } from './icon-button.js';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from './dropdown-menu.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Overlays/DropdownMenu',
  component: DropdownMenuContent,
  parameters: {
    docs: {
      description: {
        component: `A list of actions or options opened from a trigger: items with icons and shortcuts, checkbox and radio items, labels and separators.

**Use** it for a set of actions on one thing, or view options (sort, show archived). For the "…" menu of a row use **ActionMenu**, which builds on this. To choose a form value use **Select**.

**Accessibility:** menu button pattern. Arrow keys and typeahead move, Home/End jump, Enter activates, Esc returns focus to the trigger. Checkbox and radio items announce their state. \`destructive\` items use danger tokens and should open a confirmation.

**Tokens:** \`color.surface.overlay\`, \`elevation.overlay\`, \`color.interactive.hover\`, \`layer.dropdown\`.

**Products may** group items, add shortcuts and icons. **Products may not** put form fields inside a menu (use Popover).

**References:** WAI-ARIA APG [Menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) · Built on [Radix Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu)`,
      },
    },
  },
} satisfies Meta<typeof DropdownMenuContent>;
export default meta;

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

export const ActionsAndOptions: StoryObj<{ onAction: (a: string) => void }> = {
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
