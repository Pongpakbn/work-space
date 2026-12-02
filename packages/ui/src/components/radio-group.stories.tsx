import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { Radio, RadioGroup, type RadioGroupProps } from './radio-group.js';
import { pick, useT } from '../test/story-i18n.js';

function ShippingDemo(props: Partial<RadioGroupProps>) {
  const t = useT();
  return (
    <div className="max-w-prose">
      <RadioGroup legend={t('วิธีจัดส่ง', 'Delivery method')} defaultValue="std" {...props}>
        <Radio value="std" label={t('มาตรฐาน', 'Standard')} description={t('3–5 วันทำการ · ฟรี', '3–5 business days · Free')} />
        <Radio value="exp" label={t('ด่วน', 'Express')} description={t('1–2 วันทำการ · ฿60', '1–2 business days · ฿60')} />
        <Radio value="pick" label={t('รับที่ร้าน', 'Store pickup')} description={t('ยังไม่เปิดให้บริการ', 'Not available yet')} disabled />
      </RadioGroup>
    </div>
  );
}

const meta = {
  title: 'Components/Forms/RadioGroup',
  component: RadioGroup,
  // legend/children are rendered by the demo; placeholders satisfy the component's required props.
  args: { legend: '', children: null, variant: 'default', orientation: 'vertical', error: '', required: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'card'] },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    legend: { control: false },
    children: { control: false },
  },
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  render: ({ legend, children, ...args }) => <ShippingDemo {...args} error={args.error || undefined} />,
  parameters: {
    docs: {
      description: {
        component: `Choose **exactly one** of 2–7 visible options, inside a \`<fieldset>\` with a \`<legend>\`.

**Use** it when people should see all options at once. \`variant="card"\` turns each option into a bordered, fully clickable card for richer choices. For more than 7 options use **Select**. Give the group a default when one option is clearly safe.

**Accessibility:** a single Tab stop. Arrow keys move **and** select, and disabled options are skipped. The accessible name is the label only; the description is linked separately (\`aria-describedby\`), so screen readers read "Express, radio, 2 of 3" and then the details.

**Tokens:** \`color.control.*\` (ring, checked dot), \`color.focus.ring\`, \`card.*\` (card variant).

**Products may** add descriptions, a card layout and a horizontal layout for 2–3 short options. **Products may not** use radios for independent options (use Checkbox).

**References:** WAI-ARIA APG [Radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) · Built on [Radix Radio Group](https://www.radix-ui.com/primitives/docs/components/radio-group) · Contract: \`docs/architecture/05 §Radio\``,
      },
    },
  },
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const std = canvas.getByRole('radio', { name: t('มาตรฐาน', 'Standard') });
    await userEvent.click(std);
    await expect(std).toHaveFocus();
    await userEvent.keyboard('{ArrowDown>}'); // hold, like a physical key press
    const exp = canvas.getByRole('radio', { name: t('ด่วน', 'Express') });
    await expect(exp).toHaveFocus();
    await waitFor(() => expect(exp).toHaveAttribute('aria-checked', 'true')); // arrow keys select
    await userEvent.keyboard('{/ArrowDown}');
    await expect(exp).toHaveAccessibleDescription(t('1–2 วันทำการ · ฿60', '1–2 business days · ฿60'));
  },
};
export const Cards: Story = { args: { variant: 'card' } };
export const Horizontal: Story = { args: { orientation: 'horizontal' } };
export const WithError: Story = { args: { error: 'กรุณาเลือกวิธีจัดส่ง', required: true } };
