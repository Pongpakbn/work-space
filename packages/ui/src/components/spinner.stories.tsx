import type { Meta, StoryObj } from '@storybook/react-vite';
import { Spinner } from './spinner.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Feedback/Spinner',
  component: Spinner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `A decorative spinning indicator. It says nothing by itself: announce the loading state with text elsewhere.

**Use** it inside something that already explains what is loading (a Button's \`loading\` state does this for you). For a region use **LoadingState**; when the layout is known use **Skeleton**.

**Accessibility:** \`aria-hidden\`. Pair it with visible or \`role="status"\` text, or \`aria-busy\` on the region. It only spins when motion is allowed (\`motion-safe\`).

**Tokens:** \`size.icon.sm\`, \`currentColor\` (inherits the text colour), motion tokens.

**Products may** change its size with an icon size utility (\`size-icon-md\`). **Products may not** use it as the only sign that something is happening.

**References:** WAI-ARIA [aria-busy](https://www.w3.org/TR/wai-aria-1.2/#aria-busy) · Source: \`packages/ui/src/components/spinner.tsx\``,
      },
    },
  },
} satisfies Meta<typeof Spinner>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithStatusText: Story = {
  render: function Render() {
    const t = useT();
    return (
      <p role="status" className="flex items-center gap-inline-sm text-body-md text-text-secondary">
        <Spinner /> {t('กำลังซิงก์โปรเจกต์…', 'Syncing projects…')}
      </p>
    );
  },
};
