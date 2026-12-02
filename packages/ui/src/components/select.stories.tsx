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
        component: `Pick **one** option from a short, known list (about 15 or fewer). Always inside a **Field**, which links the label, hint and error.

**Use** it for short lists. For long or searchable lists use **Combobox**; for 2–7 options people should see at once use **RadioGroup**. \`native\` renders a real \`<select>\` with the same Field wiring and styling, recommended for mobile-first forms (OS picker, Thai input, best screen-reader support).

**Accessibility:** Enter, Space or Arrow opens it. Arrows move, typing jumps to a matching option, Enter selects, and Esc closes and returns focus. Disabled options are skipped.

**Tokens:** \`color.control.*\` (trigger), \`color.surface.overlay\` + \`elevation.overlay\` (list), \`color.interactive.hover/selected\` (options), \`layer.dropdown\`.

**Products may** group options and choose \`native\`. **Products may not** use Select to trigger actions (use DropdownMenu).

**References:** WAI-ARIA APG [Select-only combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/) · Built on [Radix Select](https://www.radix-ui.com/primitives/docs/components/select) · Contract: \`docs/architecture/05 §Select\``,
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
