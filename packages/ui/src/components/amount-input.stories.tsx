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
        label={t('มูลค่าสัญญาโปรเจกต์', 'Project contract value')}
        hint={t(`สูงสุด ${max.toLocaleString('th-TH')}`, `Up to ${max.toLocaleString('en-GB')}`)}
        error={over ? t('เกินมูลค่าสูงสุดที่อนุมัติ', 'Above the approved maximum') : undefined}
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

**Use** it for money and measured quantities. The value is a decimal string (\`"1234.50"\`), never a float, so it never rounds; store that string. Range errors go in the Field's \`error\`.

**Accessibility:** \`inputmode="decimal"\` (not \`type="number"\`, which breaks grouping and screen readers). Grouping shows on blur and is stripped on paste (\`"1,000.50"\` → \`"1000.50"\`); extra decimals are rejected while typing. The narrow currency symbol (฿) is decorative; the spoken currency name ("บาท" / "Thai Baht") joins the description.

**Tokens:** \`control.*\` (shared with Input), \`text.secondary\` (symbol and unit).

**Products may** set the currency or unit, decimals and whether negatives are allowed. **Products may not** parse the formatted text; use the decimal string from \`onValueChange\`.

**References:** MDN [inputmode](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/inputmode) and [Intl.NumberFormat](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat) · GOV.UK [why not type=number](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/) · Contract: \`docs/architecture/05 §AmountInput\``,
      },
    },
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const input = canvas.getByLabelText(t('มูลค่าสัญญาโปรเจกต์', 'Project contract value'));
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
