import type { Meta, StoryObj } from '@storybook/react-vite';
import { UsageMeter } from './usage-meter.js';
import { usePlanUsage } from '../test/fixtures.js';

const meta = {
  title: 'Components/Feedback/UsageMeter',
  component: UsageMeter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `How much of a limit is used: seats in a plan, storage, a quota, a budget. Unlike Progress it can go past 100%: the bar stops at full while the text shows the true percentage ("108%"), and the tone moves from success to warning to danger at thresholds.

**Use** it for a value against a limit. For progress through a task that ends at 100% use **Progress**.

**Accessibility:** \`role="progressbar"\` with a localised \`aria-valuetext\`; \`label\` names it. The percentage is always written, so the tone colour is never the only cue.

**Tokens:** \`color.feedback.{tone}.icon\` (fill), \`color.background.subtle\` (track).

**Products may** set \`warnAt\` and \`dangerAbove\`, or fix the tone. **Products may not** use it for loading or task progress.

**References:** WAI-ARIA APG [Meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/) (it reads as a progressbar here because that role is better supported) · Built on Progress ([Radix Progress](https://www.radix-ui.com/primitives/docs/components/progress)) · Contract: \`docs/architecture/05 §UsageMeter\``,
      },
    },
  },
} satisfies Meta<typeof UsageMeter>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { label: 'Storage (GB)', value: 92, max: 100, warnAt: 0.8, dangerAbove: 1 },
};

export const PlanLimits: Story = {
  args: { label: '', value: 0, max: 1 },
  render: function Render() {
    return (
      <div className="flex max-w-sm flex-col gap-stack-lg">
        {usePlanUsage().map((u) => <UsageMeter key={u.id} label={u.label} value={u.value} max={u.max} />)}
      </div>
    );
  },
};
