import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Checkbox } from './checkbox.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/Checkbox',
  component: Checkbox,
  args: { label: 'จดจำอุปกรณ์นี้', description: '', disabled: false, invalid: false },
  argTypes: { checked: { control: 'select', options: [undefined, true, false, 'indeterminate'] } },
  parameters: {
    docs: {
      description: {
        component: `Toggles an independent option, or selects items in a list. Built on Radix Checkbox.

**Accessibility:** \`role="checkbox"\`, indeterminate → \`aria-checked="mixed"\`. Space toggles it, and the whole label row is clickable (≥44px tall on touch). Group related checkboxes in a \`<fieldset>\` with a \`<legend>\`.

**Don't** use a checkbox for settings that apply immediately. Use **Switch**.

**Tokens:** \`color.control.*\` (border 3:1, checked fill, checkmark color), \`color.focus.ring\`.`,
      },
    },
  },
} satisfies Meta<typeof Checkbox>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function GroupDemo() {
  const t = useT();
  return (
    <fieldset className="flex max-w-prose flex-col gap-stack-sm">
      <legend className="mb-stack-xs text-label-md">{t('การแจ้งเตือน', 'Notifications')}</legend>
      <Checkbox label={t('จดจำอุปกรณ์นี้', 'Remember this device')} />
      <Checkbox label={t('ส่งสรุปรายสัปดาห์', 'Weekly summary')} description={t('ทุกเช้าวันจันทร์ เวลา 08:00 น.', 'Every Monday at 08:00')} defaultChecked />
      <Checkbox label={t('เลือกทั้งหมด', 'Select all')} checked="indeterminate" />
      <Checkbox label={t('ยอมรับเงื่อนไข', 'Accept the terms')} invalid />
      <Checkbox label={t('ปิดใช้งาน', 'Disabled')} disabled />
    </fieldset>
  );
}

export const States: Story = {
  render: () => <GroupDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const box = canvas.getByRole('checkbox', { name: t('จดจำอุปกรณ์นี้', 'Remember this device') });
    await userEvent.click(canvas.getByText(t('จดจำอุปกรณ์นี้', 'Remember this device')));
    await expect(box).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await expect(box).toHaveAttribute('aria-checked', 'false');
    await expect(canvas.getByRole('checkbox', { name: t('เลือกทั้งหมด', 'Select all') })).toHaveAttribute('aria-checked', 'mixed');
  },
};
