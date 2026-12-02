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
        component: `A short, **plain-text** label for a control, shown on hover and focus.

**Use** it to name an icon-only control or add a brief hint. IconButton uses it automatically for its \`label\`. It never holds links, rich content or the only copy of essential information, and touch users don't see tooltips.

**Accessibility:** opens on hover *and* keyboard focus, Esc closes it, and you can hover over it (WCAG 1.4.13). Rendered in a portal, it takes the theme from \`<html data-brand data-theme>\`.

**Tokens:** \`color.surface.inverse\`, \`color.text.inverse\`, \`typography.caption\`, \`layer.tooltip\`.

**Products may** set the text and side. **Products may not** put interactive content in a tooltip (use Popover).

**References:** WAI-ARIA APG [Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) · Built on [Radix Tooltip](https://www.radix-ui.com/primitives/docs/components/tooltip) · Contract: \`docs/architecture/05 §Tooltip\``,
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
