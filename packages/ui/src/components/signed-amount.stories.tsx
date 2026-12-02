import type { Meta, StoryObj } from '@storybook/react-vite';
import { SignedAmount } from './signed-amount.js';
import { useOrders } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Data display/SignedAmount',
  component: SignedAmount,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `An amount of money with an explicit direction: "+฿1,200.00" or "−฿120.00" on screen, "plus 1,200 Thai baht" to a screen reader. Uses the true minus sign (U+2212); an amount that rounds to zero is never shown as negative.

**Use** it wherever money moves in or out (payments and refunds, credits and charges). For an amount with no direction use \`sign="none"\`. Set the app's currency once with \`<WdsProvider currency="THB">\`, or pass \`currency\` (ISO 4217) per amount. There is no built-in currency: with neither, it shows a plain signed number.

**Accessibility:** screen readers skip or mispronounce "−฿", so the spoken text says "plus" or "minus" and the currency name. \`colored\` adds success or danger colour, but the sign is always shown too, so colour is never the only cue.

**Tokens:** \`feedback.success.foreground\` and \`feedback.danger.foreground\` when \`colored\`.

**Products may** choose the sign mode, currency, decimals and colour. **Products may not** build the sign or symbol themselves next to a plain number.

**References:** MDN [Intl.NumberFormat](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat) · Contract: \`docs/architecture/05 §SignedAmount\``,
      },
    },
  },
} satisfies Meta<typeof SignedAmount>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { amount: 1250, sign: 'auto', currency: 'THB', fractionDigits: 2, colored: true },
  argTypes: { sign: { control: 'inline-radio', options: ['auto', '+', '-', 'none'] }, currency: { control: 'select', options: ['THB', 'USD', 'EUR', 'JPY'] } },
};

export const PaymentsAndRefunds: Story = {
  args: { amount: 0 },
  render: function Render() {
    const t = useT();
    return (
      <ul className="flex max-w-md flex-col gap-stack-sm text-body-md">
        {useOrders().map((o) => (
          <li key={o.id} className="flex justify-between gap-inline-md">
            <span>{o.customer}<span className="block text-caption text-text-secondary">{o.id} · {o.statusLabel}</span></span>
            <SignedAmount amount={o.amount} currency="THB" sign={o.status === 'refunded' ? '-' : '+'} colored />
          </li>
        ))}
        <li className="flex justify-between gap-inline-md text-text-secondary">
          <span>{t('ค่าบริการรายเดือน (USD)', 'Monthly plan (USD)')}</span>
          <SignedAmount amount={49} currency="USD" sign="none" />
        </li>
      </ul>
    );
  },
};
