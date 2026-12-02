import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Slider } from './slider.js';
import { Kbd } from './kbd.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/Slider',
  component: Slider,
  args: { label: 'ระดับเสียง', defaultValue: [40], showValue: true, disabled: false },
  decorators: [(Story) => <div className="max-w-prose"><Story /></div>],
  parameters: {
    docs: {
      description: {
        component: `Pick a number, or a range of two, on a scale where **direction matters more than the exact value** (volume, brightness, duration).

**Use** \`onValueCommit\` to **save** (it fires once when the thumb is released); \`onValueChange\` fires continuously while dragging. When the exact value matters, use **Input** or **AmountInput** instead.

**Accessibility:** one \`role="slider"\` per thumb; arrow keys, Home/End and PageUp/PageDown move it. Give it a label and, for ranges, a label per thumb.

**Tokens:** the same as Switch (\`color.control.track\`, \`color.control.checked\`, \`color.control.thumb\`), so contrast is already gated in every brand and mode.

**Products may** set the range, step and key hints. **Products may not** save on every \`onValueChange\`.

**References:** WAI-ARIA APG [Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) · Built on [Radix Slider](https://www.radix-ui.com/primitives/docs/components/slider)`,
      },
    },
  },
} satisfies Meta<typeof Slider>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function ControlledDemo() {
  const t = useT();
  const [v, setV] = useState([30]);
  return (
    <div className="flex flex-col gap-stack-lg">
      <Slider label={t('ระดับเสียง', 'Volume')} value={v} onValueChange={setV} showValue formatValue={(n) => `${n}%`} />
      <Slider label={t('ช่วงราคา', 'Price range')} defaultValue={[20, 80]} showValue />
      <Slider label={t('ความสว่าง (ปิดใช้งาน)', 'Brightness (disabled)')} defaultValue={[50]} disabled />
    </div>
  );
}

export const States: Story = {
  render: () => <ControlledDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const volume = canvas.getByRole('slider', { name: t('ระดับเสียง', 'Volume') });
    await expect(volume).toHaveAttribute('aria-valuenow', '30');
    volume.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect(volume).toHaveAttribute('aria-valuenow', '32');
    await expect(canvas.getAllByRole('slider')).toHaveLength(4);
  },
};

export const KeyHints: Story = {
  render: () => (
    <p className="flex flex-wrap items-center gap-inline-sm text-caption text-text-secondary">
      <Kbd>/</Kbd> ค้นหา <Kbd>n</Kbd> เพิ่มรายการ <Kbd>Space</Kbd> พลิกการ์ด <Kbd>1–4</Kbd> ให้คะแนน
    </p>
  ),
  parameters: { docs: { description: { story: '`Kbd` names a key beside the action it triggers. It stays at the 12px caption size on purpose; smaller keycaps are hard to read.' } } },
};
