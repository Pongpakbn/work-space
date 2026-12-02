import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { CopyIcon, EditIcon, TrashIcon } from '@pongpakbn/icons';
import { ActionMenu } from './action-menu.js';
import { Badge } from './badge.js';
import { useProjects } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Actions/ActionMenu',
  component: ActionMenu,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `The "more actions" (…) menu of a table row, card or list item. Secondary actions live here, so a row shows at most one primary button next to it.

**Use** it when a row has more than one secondary action. With a single action, show that action as an IconButton instead.

**Accessibility:** a menu button: arrow keys, typeahead, Esc returns focus to the trigger. \`label\` names the trigger for its row ("Options for Atlas"), so a list of triggers is still distinguishable. Destructive items are drawn last, after a separator; the action itself must still confirm (Modal) before it destroys anything.

**Tokens:** \`color.surface.overlay\`, \`elevation.overlay\`, \`layer.dropdown\`, \`color.action.danger.*\` (destructive items).

**Products may** add icons and disable items. **Products may not** put the only way to do an action in here; the main action of a row stays visible.

**References:** WAI-ARIA APG [Menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) · Built on DropdownMenu ([Radix Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu)) · Contract: \`docs/architecture/05 §ActionMenu\``,
      },
    },
  },
} satisfies Meta<typeof ActionMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnARow: Story = {
  args: { label: '', items: [] },
  render: function Render() {
    const t = useT();
    const project = useProjects()[0]!;
    const [last, setLast] = useState('');
    return (
      <div className="flex max-w-md items-center justify-between gap-inline-md rounded-container-sm border border-border-subtle p-inset-sm">
        <span className="flex items-center gap-inline-sm">{project.name}<Badge tone={project.status}>{project.statusLabel}</Badge></span>
        <span className="text-caption text-text-secondary">{last}</span>
        <ActionMenu
          label={t(`ตัวเลือกของ ${project.name}`, `Options for ${project.name}`)}
          items={[
            { label: t('แก้ไข', 'Edit'), icon: <EditIcon />, onSelect: () => setLast('edit') },
            { label: t('ทำสำเนา', 'Duplicate'), icon: <CopyIcon />, onSelect: () => setLast('duplicate') },
            { label: t('ลบ', 'Delete'), icon: <TrashIcon />, destructive: true, onSelect: () => setLast('delete') },
          ]}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button');
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(await within(document.body).findAllByRole('menuitem')).toHaveLength(3);
    // Close it again: an open modal menu hides the page from AT, which the a11y pass after play would
    // report. Focus returns to the trigger after the exit animation.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};
