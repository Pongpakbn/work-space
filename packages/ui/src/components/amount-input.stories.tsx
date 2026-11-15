import { useState, type ComponentType } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Field } from './field.js';
import { AmountInput } from './amount-input.js';
import { pick, useT } from '../test/story-i18n.js';

interface Args { currency: string; unit: string; decimalScale: number; allowNegative: boolean; max: number; initial: string }

function AmountDemo({ currency, unit, decimalScale, allowNegative, max, initial }: Args) {
  const t = useT();
  const [value, setValue] = useState(initial);
  const over = value !== '' && Number(value) > max;
  return (
    <div className="flex max-w-prose flex-col gap-stack-sm">
      <Field
        label={t('งบประมาณรายเดือน', 'Monthly budget')}
        hint={t(`สูงสุด ${max.toLocaleString('th-TH')}`, `Up to ${max.toLocaleString('en-GB')}`)}
        error={over ? t('เกินงบประมาณสูงสุด', 'Over the maximum budget') : undefined}
      >
        <AmountInput currency={currency || undefined} unit={unit || undefined} decimalScale={decimalScale} allowNegative={allowNegative} value={value} onValueChange={(c) => setValue(c.value)} />
      </Field>
      <p className="font-mono text-caption text-text-muted">value: {JSON.stringify(value)}</p>
    </div>
  );
}

const meta = {
  title: 'Components/Forms/AmountInput',
  // Custom controls (initial/max) differ from the component's props; cast keeps the Docs props table.
  component: AmountInput as unknown as ComponentType<Args>,
  args: { currency: 'THB', unit: '', decimalScale: 2, allowNegative: false, max: 50000, initial: '42000' },
  argTypes: { currency: { control: 'select', options: ['THB', 'USD', 'EUR', 'JPY', ''] } },
  render: (args) => <AmountDemo key={`${args.currency}-${args.decimalScale}`} {...args} />,
  parameters: {
    docs: {
      description: {
        component: `Generic quantity entry with locale grouping and an optional currency or unit. It has no domain rules: fees and rates belong in product code.

**Value is a decimal string** (\`"1234.50"\`), never a float, so it never rounds. It uses \`inputmode="decimal"\` (not \`type="number"\`, which breaks grouping and screen readers). Grouping shows on blur and is stripped on paste (\`"1,000.50"\` → \`"1000.50"\`). Extra decimals are rejected while typing.

**Accessibility:** the narrow currency symbol (฿) is decorative. The spoken currency name ("บาท" / "Thai Baht") joins the description. Range errors go in the Field's \`error\`.`,
      },
    },
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const input = canvas.getByLabelText(t('งบประมาณรายเดือน', 'Monthly budget'));
    await expect(input).toHaveValue('42,000.00');
    await userEvent.clear(input);
    await userEvent.type(input, '1234.567');
    await expect(input).toHaveValue('1234.56');
    await userEvent.tab();
    await expect(input).toHaveValue('1,234.56');
    await expect(input).toHaveAccessibleDescription(new RegExp(t('บาท', 'Thai Baht')));
  },
};
export const OverLimit: Story = { args: { initial: '75000' } };
export const WithUnit: Story = { args: { currency: '', unit: 'kg', decimalScale: 1, initial: '12.5' } };
