import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { LoadingState } from './loading-state.js';
import { Skeleton } from './skeleton.js';
import { pick } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Feedback/LoadingState',
  component: LoadingState,
  parameters: {
    docs: {
      description: {
        component: `A region or page that is loading when its layout is not known yet. Shows nothing for fast loads (\`delayMs\`, 300 ms), then announces once and, after \`stillLoadingMs\` (10 s), switches to "still loading" so people know it has not stalled.

**Use** it when you cannot draw the final layout. When you can, pass a **Skeleton** as children so the page does not jump when content arrives.

**Accessibility:** announces once via \`role="status"\`; the label stays available to screen readers while a Skeleton is shown.

**Tokens:** \`color.text.secondary\`; a Skeleton child uses \`color.background.subtle\`.

**Products may** set the label, delays and a skeleton. **Products may not** show a spinner for loads that finish under the delay.

**References:** WAI-ARIA [status role](https://www.w3.org/TR/wai-aria-1.2/#status) · NN/g [Response time limits](https://www.nngroup.com/articles/response-times-3-important-limits/) (why 300 ms and 10 s) · Contract: \`docs/architecture/05 §LoadingState\``,
      },
    },
  },
} satisfies Meta<typeof LoadingState>;
export default meta;

export const Default: StoryObj = {
  render: () => <LoadingState />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    const status = canvas.getByRole('status');
    await expect(await within(status).findByText(t('กำลังโหลด…', 'Loading…'))).toBeInTheDocument();
  },
};

export const LoadingWithSkeleton: StoryObj = {
  render: () => (
    <LoadingState delayMs={0}>
      <div className="flex max-w-prose flex-col gap-stack-sm"><Skeleton textClass="text-heading-md" className="w-1/2" /><Skeleton lines={3} /></div>
    </LoadingState>
  ),
};

export const StillLoading: StoryObj = {
  name: 'Still loading after a while',
  render: () => <LoadingState delayMs={0} stillLoadingMs={1200} />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    await expect(await canvas.findByText(t('ยังโหลดอยู่ อาจใช้เวลาสักครู่…', 'Still loading. This may take a moment…'), {}, { timeout: 3000 })).toBeInTheDocument();
  },
};

