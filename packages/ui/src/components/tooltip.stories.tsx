import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Tooltip } from './tooltip.js';
import { Button } from './button.js';

const meta = {
  title: 'Components/Overlays/Tooltip',
  component: Tooltip,
  args: { content: 'คัดลอกลิงก์ไปยังคลิปบอร์ด', side: 'top', open: true, children: <Button variant="secondary">คัดลอกลิงก์</Button> },
  argTypes: { side: { control: 'inline-radio', options: ['top', 'right', 'bottom', 'left'] }, children: { control: false } },
  decorators: [(Story) => <div className="flex min-h-[10rem] items-center justify-center"><Story /></div>],
  parameters: {
    docs: {
      description: {
        component: `A short, **plain-text** label for a control, shown on hover and focus. Built on Radix Tooltip.

**Rules (WCAG 1.4.13):** it opens on hover *and* keyboard focus, Esc closes it, and you can hover over it. It never holds links, rich content, or the only copy of essential information. Touch users don't see tooltips. IconButton uses it automatically for its \`label\`. Rendered in a portal, it takes the theme from \`<html data-brand data-theme>\`.

**Tokens:** \`color.surface.inverse\`, \`color.text.inverse\`, \`typography.caption\`, \`layer.tooltip\`.`,
      },
    },
  },
} satisfies Meta<typeof Tooltip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async () => {
    await expect(await within(document.body).findByRole('tooltip')).toHaveTextContent('คัดลอกลิงก์ไปยังคลิปบอร์ด');
  },
};
