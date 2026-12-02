import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs.js';
import { pick, useT } from '../test/story-i18n.js';

function TabsDemo({ variant }: { variant: 'underline' | 'pill' }) {
  const t = useT();
  return (
    <Tabs defaultValue="overview" variant={variant}>
      <TabsList aria-label={t('ส่วนของโปรเจกต์', 'Project sections')}>
        <TabsTrigger value="overview">{t('ภาพรวม', 'Overview')}</TabsTrigger>
        <TabsTrigger value="activity">{t('กิจกรรม', 'Activity')}</TabsTrigger>
        <TabsTrigger value="settings">{t('ตั้งค่า', 'Settings')}</TabsTrigger>
        <TabsTrigger value="billing" disabled>{t('การชำระเงิน', 'Billing')}</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="text-body-md text-text-secondary">{t('ภาพรวมของโปรเจกต์ทั้งหมด', 'An overview of every project')}</TabsContent>
      <TabsContent value="activity" className="text-body-md text-text-secondary">{t('กิจกรรมล่าสุดของทีม', 'Recent team activity')}</TabsContent>
      <TabsContent value="settings" className="text-body-md text-text-secondary">{t('การตั้งค่าโปรเจกต์', 'Project settings')}</TabsContent>
    </Tabs>
  );
}

const meta = {
  title: 'Components/Navigation/Tabs',
  component: Tabs,
  args: { variant: 'underline' },
  argTypes: { variant: { control: 'inline-radio', options: ['underline', 'pill'] } },
  render: (args) => <TabsDemo variant={args.variant ?? 'underline'} />,
  parameters: {
    docs: {
      description: {
        component: `Switches between views of the **same** context without navigating.

**Use** it for 2–6 panels of related content. Don't use Tabs for URL-addressable sections (use navigation links or **SegmentedNav**) or for steps in a flow (use **Stepper**). Lists that overflow scroll horizontally and never wrap.

**Accessibility:** a single Tab stop. Arrow keys move between tabs and activate them, and disabled tabs are skipped.

**Tokens:** \`color.nav.*\` (item foreground, active foreground, indicator); pill uses \`color.action.primary.subtle*\`.

**Products may** choose the underline or pill variant. **Products may not** load a new page when a tab is chosen.

**References:** WAI-ARIA APG [Tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) · Built on [Radix Tabs](https://www.radix-ui.com/primitives/docs/components/tabs) · Contract: \`docs/architecture/05 §Tabs\``,
      },
    },
  },
} satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('tab', { name: t('ภาพรวม', 'Overview') }));
    await userEvent.keyboard('{ArrowRight}');
    const activity = canvas.getByRole('tab', { name: t('กิจกรรม', 'Activity') });
    await expect(activity).toHaveFocus();
    await expect(activity).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent(t('กิจกรรมล่าสุดของทีม', 'Recent team activity'));
  },
};
export const Pill: Story = { args: { variant: 'pill' } };
