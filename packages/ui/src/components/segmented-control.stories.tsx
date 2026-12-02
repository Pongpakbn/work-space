import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { SegmentedControl, SegmentedNav } from './segmented-control.js';
import { useT } from '../test/story-i18n.js';

function Demo({ variant, pill, size, fullWidth }: { variant: 'subtle' | 'solid'; pill: boolean; size: 'sm' | 'md'; fullWidth: boolean }) {
  const t = useT();
  const [value, setValue] = useState('week');
  return (
    <div className="flex max-w-md flex-col gap-stack-sm">
      <SegmentedControl
        aria-label={t('ช่วงเวลา', 'Time range')}
        value={value}
        onValueChange={setValue}
        variant={variant}
        pill={pill}
        size={size}
        fullWidth={fullWidth}
        options={[
          { value: 'day', label: t('วัน', 'Day') },
          { value: 'week', label: t('สัปดาห์', 'Week'), count: 3 },
          { value: 'month', label: t('เดือน', 'Month') },
          { value: 'year', label: t('ปี', 'Year'), disabled: true },
        ]}
      />
      <p className="text-body-sm text-text-secondary">{t('ที่เลือก', 'Selected')}: {value}</p>
    </div>
  );
}

const meta = {
  title: 'Components/Navigation/SegmentedControl',
  component: SegmentedControl,
  args: { options: [], 'aria-label': 'Time range', variant: 'subtle', pill: false, size: 'md', fullWidth: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['subtle', 'solid'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    pill: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
  },
  render: (args) => (
    <Demo variant={args.variant ?? 'subtle'} pill={args.pill ?? false} size={args.size ?? 'md'} fullWidth={args.fullWidth ?? false} />
  ),
  parameters: {
    docs: {
      description: {
        component: `**SegmentedControl** chooses exactly **one** of 2–5 short options that change a setting or a view of the same content (list/grid, sort order, range). **SegmentedNav** has the same look for links between sibling pages.

**Use** SegmentedControl for a view setting; use SegmentedNav when each option is its own URL. Don't use it to switch between panels of content (use **Tabs**), or for more than ~5 options (use **Select**). The one exception is a row of short codes such as languages (EN, JA, KO…): add \`scrollable\` so the track scrolls sideways, up to about 8 options.

**Accessibility:** SegmentedControl is a single Tab stop; arrow keys move between options, disabled options are skipped, and the selected option cannot be cleared by pressing it again. SegmentedNav is a list of links: Tab moves through them and the current one has \`aria-current="page"\`.

**Tokens:** \`color.background.subtle\` track, \`color.surface.overlay\` selected segment, \`color.action.primary.*\` for the solid variant.

**Products may** choose the variant, size and full width. **Products may not** mix links and settings in one control.

**References:** WAI-ARIA APG [Radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) (SegmentedControl) and [navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) (SegmentedNav) · Built on [Radix Toggle Group](https://www.radix-ui.com/primitives/docs/components/toggle-group)`,
      },
    },
  },
} satisfies Meta<typeof SegmentedControl>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: /Month|เดือน/ }));
    await expect(canvas.getByRole('radio', { name: /Month|เดือน/ })).toHaveAttribute('aria-checked', 'true');
  },
};
export const Solid: Story = { args: { variant: 'solid', pill: true } };
export const FullWidthSmall: Story = { args: { fullWidth: true, size: 'sm' } };

export const ManyShortOptions: Story = {
  render: () => {
    const langs = ['EN', 'JA', 'KO', 'ZH', 'ID', 'DE', 'FR', 'ES'].map((c) => ({ value: c, label: c }));
    return (
      <div className="max-w-xs">
        <SegmentedControl aria-label="Language" options={langs} defaultValue="JA" size="sm" scrollable />
      </div>
    );
  },
  parameters: { docs: { description: { story: '`scrollable`: the track gets `max-w-full overflow-x-auto` and the segments stop shrinking.' } } },
};

export const AsPageNavigation: Story = {
  render: function Render() {
    const t = useT();
    return (
      <SegmentedNav
        aria-label={t('มุมมองโปรเจกต์', 'Project views')}
        variant="solid"
        items={[
          { href: '#overview', label: t('ภาพรวม', 'Overview'), current: true },
          { href: '#activity', label: t('กิจกรรม', 'Activity') },
        ]}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story: '`SegmentedNav`: the same look for links between sibling pages. The current link has `aria-current="page"`; Tab moves through the links (no arrow-key radio behaviour, because it navigates).',
      },
    },
  },
};
