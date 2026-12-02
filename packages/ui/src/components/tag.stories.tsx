import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Tag } from './tag.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Data display/Tag',
  component: Tag,
  args: { children: 'ออนไลน์', size: 'md', disabled: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md'] }, icon: { control: false }, children: { control: 'text' } },
  parameters: {
    docs: {
      description: {
        component: `An **interactive** label, in two modes: a **filter chip** (\`selected\` + \`onSelectedChange\`), or a **removable** tag (\`onRemove\`).

**Use** filter chips for quick filters and removable tags for chosen values. For read-only status use **Badge**. Tag groups belong in a list or a labelled group.

**Accessibility:** a filter chip is a toggle button with \`aria-pressed\` plus a check icon when selected. A removable tag has a remove button labelled "ลบ {label}" / "Remove {label}" from the design-system strings; pass \`removeLabel\` when the children aren't plain text.

**Tokens:** \`color.control.*\` (border), \`color.action.primary.subtle*\` (selected), \`radius.control.*\`.

**Products may** choose the mode and size. **Products may not** use a Tag as a plain status label.

**References:** Contract: \`docs/architecture/05 §Tag\``,
      },
    },
  },
} satisfies Meta<typeof Tag>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function FiltersDemo() {
  const t = useT();
  const all = [t('ออนไลน์', 'Online'), t('หน้าร้าน', 'In store'), t('ส่งฟรี', 'Free shipping'), t('ลดราคา', 'On sale')];
  const [on, setOn] = useState<string[]>([all[0]]);
  return (
    <div role="group" aria-label={t('ตัวกรอง', 'Filters')} className="flex flex-wrap gap-inline-xs">
      {all.map((f) => (
        <Tag key={f} selected={on.includes(f)} onSelectedChange={(s) => setOn((cur) => (s ? [...cur, f] : cur.filter((x) => x !== f)))}>{f}</Tag>
      ))}
    </div>
  );
}
export const FilterChips: Story = {
  render: () => <FiltersDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const chip = canvas.getByRole('button', { name: t('ส่งฟรี', 'Free shipping') });
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
  },
};

function RemovableDemo() {
  const t = useT();
  const [tags, setTags] = useState([t('ออกแบบ', 'Design'), t('การตลาด', 'Marketing'), t('วิศวกรรม', 'Engineering')]);
  return (
    <ul className="flex list-none flex-wrap gap-inline-xs p-0">
      {tags.map((x) => <li key={x}><Tag onRemove={() => setTags((cur) => cur.filter((y) => y !== x))}>{x}</Tag></li>)}
    </ul>
  );
}
export const Removable: Story = {
  render: () => <RemovableDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('ลบ การตลาด', 'Remove Marketing') }));
    await expect(canvas.queryByText(t('การตลาด', 'Marketing'))).toBeNull();
  },
};
