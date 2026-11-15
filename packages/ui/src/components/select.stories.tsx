import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Field } from './field.js';
import { Select, type SelectProps } from './select.js';
import { pick, useT } from '../test/story-i18n.js';

function useProvinces() {
  const t = useT();
  return [
    { value: 'bkk', label: t('กรุงเทพมหานคร', 'Bangkok') },
    { value: 'cnx', label: t('เชียงใหม่', 'Chiang Mai') },
    { value: 'kkn', label: t('ขอนแก่น', 'Khon Kaen') },
    { value: 'hkt', label: t('ภูเก็ต (ยังไม่เปิดบริการ)', 'Phuket (coming soon)'), disabled: true },
  ];
}

function SelectDemo({ error, hint, ...props }: SelectProps & { error?: string; hint?: string }) {
  const t = useT();
  return (
    <div className="max-w-prose">
      <Field label={t('จังหวัด', 'Province')} hint={hint ?? t('ใช้สำหรับคำนวณค่าจัดส่ง', 'Used to calculate shipping')} error={error || undefined} required>
        <Select {...props} options={useProvinces()} />
      </Field>
    </div>
  );
}

const meta = {
  title: 'Components/Forms/Select',
  component: Select,
  args: { size: 'md', disabled: false, native: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] }, options: { control: false }, children: { control: false } },
  render: (args) => <SelectDemo {...args} />,
  parameters: {
    docs: {
      description: {
        component: `Pick **one** option from a short, known list (about 15 or fewer). For long or searchable lists use Combobox (Phase 3). Built on Radix Select. Always inside a **Field**, which links label, hint and error.

**Keyboard:** Enter, Space or Arrow opens it. Arrows move, typing jumps to a matching option, Enter selects, and Esc closes and returns focus. Disabled options are skipped.

**\`native\`** renders a real \`<select>\` with the same Field wiring and styling. It's recommended for mobile-first forms (OS picker, Thai input, best screen-reader support).

**Tokens:** \`color.control.*\` (trigger), \`color.surface.overlay\` + \`elevation.overlay\` (list), \`color.interactive.hover/selected\` (options), \`layer.dropdown\`.`,
      },
    },
  },
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const trigger = canvas.getByRole('combobox', { name: new RegExp(t('จังหวัด', 'Province')) });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const listbox = await within(document.body).findByRole('listbox');
    await userEvent.click(within(listbox).getByRole('option', { name: t('เชียงใหม่', 'Chiang Mai') }));
    await expect(trigger).toHaveTextContent(t('เชียงใหม่', 'Chiang Mai'));
    await waitFor(() => expect(trigger).toHaveFocus()); // after the exit animation unmounts the list
  },
};
export const WithError: Story = { render: (args) => <SelectDemo {...args} error="กรุณาเลือกจังหวัด" /> };
export const Native: Story = { args: { native: true } };

function GroupsDemo() {
  const t = useT();
  return (
    <div className="max-w-prose">
      <Field label={t('เขตเวลา', 'Time zone')}>
        <Select
          defaultValue="bkk"
          options={[
            { label: t('เอเชีย', 'Asia'), options: [{ value: 'bkk', label: t('กรุงเทพฯ (GMT+7)', 'Bangkok (GMT+7)') }, { value: 'sgp', label: t('สิงคโปร์ (GMT+8)', 'Singapore (GMT+8)') }, { value: 'tyo', label: t('โตเกียว (GMT+9)', 'Tokyo (GMT+9)') }] },
            { label: t('ยุโรป', 'Europe'), options: [{ value: 'lon', label: t('ลอนดอน (GMT+0)', 'London (GMT+0)') }, { value: 'ber', label: t('เบอร์ลิน (GMT+1)', 'Berlin (GMT+1)') }] },
          ]}
        />
      </Field>
    </div>
  );
}
export const WithGroups: Story = { render: () => <GroupsDemo /> };
