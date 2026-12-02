import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Skeleton } from './skeleton.js';
import { Card } from './card.js';

const meta = {
  title: 'Components/Feedback/Skeleton',
  component: Skeleton,
  args: { shape: 'text', lines: 3, textClass: 'text-body-md', loading: true },
  argTypes: {
    shape: { control: 'inline-radio', options: ['text', 'rect', 'circle'] },
    textClass: { control: 'select', options: ['text-body-sm', 'text-body-md', 'text-heading-lg'] },
    children: { control: false },
  },
  decorators: [(Story) => <div className="max-w-prose"><Story /></div>],
  parameters: {
    docs: {
      description: {
        component: `A placeholder that matches the shape of content being loaded, so the page doesn't jump when it arrives.

**Use** it when the final layout is known: mirror the real layout. For anything that takes more than about 3 s, also show progress or a **LoadingState** message.

**Accessibility:** always \`aria-hidden\`. The surrounding region announces loading (wrap it in **LoadingState**, or set \`aria-busy\` and use one status message). Text lines use the \`lh\` unit, so Thai (line-height 1.75) automatically gets taller lines than English. The shimmer runs only under \`motion-safe\`.

**Tokens:** \`color.background.subtle\` (block), motion tokens (shimmer).

**Products may** size blocks and lines to the real content. **Products may not** use a skeleton as the only loading signal for slow loads.

**References:** NN/g [Skeleton screens](https://www.nngroup.com/articles/skeleton-screens/) · Contract: \`docs/architecture/05 §Skeleton\``,
      },
    },
  },
} satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-slot="skeleton"]')).toHaveAttribute('aria-hidden', 'true');
  },
};

export const CardPlaceholder: Story = {
  render: () => (
    <div className="grid gap-stack-md sm:grid-cols-2">
      {[0, 1].map((i) => (
        <Card key={i}>
          <div className="flex items-center gap-inline-sm">
            <Skeleton shape="circle" />
            <div className="flex-1"><Skeleton textClass="text-heading-sm" /><Skeleton textClass="text-caption" className="w-1/2" /></div>
          </div>
          <Skeleton shape="rect" />
          <Skeleton lines={2} />
        </Card>
      ))}
    </div>
  ),
};
