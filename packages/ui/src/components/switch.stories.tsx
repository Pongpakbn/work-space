import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Switch } from './switch.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/Switch',
  component: Switch,
  args: { label: 'แจ้งเตือนทางอีเมล', description: 'สรุปกิจกรรมทุกเช้าวันจันทร์', defaultChecked: true, disabled: false },
  decorators: [(Story) => <div className="max-w-prose"><Story /></div>],
  parameters: {
    docs: {
      description: {
        component: `Turns a setting on or off **immediately**: no Save button.

**Use** it for settings that apply at once. For options submitted with a form use **Checkbox**. Label the setting, not the action ("Notifications", not "Turn on notifications").

**Accessibility:** \`role="switch"\`. State is shown by thumb position *and* track colour. The thumb keeps ≥3:1 against the track in both states and every theme (checked by token-lint).

**Tokens:** \`color.control.track\` (off), \`color.control.checked\` (on), \`color.control.thumb\`.

**Products may** add a description and disable it. **Products may not** use a Switch inside a form that needs a Save button.

**References:** WAI-ARIA APG [Switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) · Built on [Radix Switch](https://www.radix-ui.com/primitives/docs/components/switch) · Contract: \`docs/architecture/05 §Switch\``,
      },
    },
  },
} satisfies Meta<typeof Switch>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function StatesDemo() {
  const t = useT();
  return (
    <div className="flex flex-col gap-stack-md">
      <Switch label={t('แจ้งเตือนทางอีเมล', 'Email notifications')} description={t('สรุปกิจกรรมทุกเช้าวันจันทร์', 'Activity summary every Monday')} defaultChecked />
      <Switch label={t('โหมดประหยัดข้อมูล', 'Data saver')} />
      <Switch label={t('ซิงก์อัตโนมัติ', 'Auto-sync')} disabled />
    </div>
  );
}

export const States: Story = {
  render: () => <StatesDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const sw = canvas.getByRole('switch', { name: t('โหมดประหยัดข้อมูล', 'Data saver') });
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(sw);
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    sw.focus();
    await userEvent.keyboard(' ');
    await expect(sw).toHaveAttribute('aria-checked', 'false');
  },
};
