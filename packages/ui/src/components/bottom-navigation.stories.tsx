import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { CalendarIcon, HomeIcon, ImageIcon, SettingsIcon } from '@pongpakbn/icons';
import { BottomNavigation } from './bottom-navigation.js';
import { Badge } from './badge.js';
import { pick, useT } from '../test/story-i18n.js';

function useItems() {
  const t = useT();
  return [
    { label: t('ภาพรวม', 'Overview'), href: '#overview', icon: <HomeIcon />, current: true },
    { label: t('โปรเจกต์', 'Projects'), href: '#projects', icon: <ImageIcon />, badge: <Badge tone="brand" size="sm">3</Badge> },
    { label: t('ปฏิทิน', 'Calendar'), href: '#calendar', icon: <CalendarIcon /> },
    { label: t('ตั้งค่า', 'Settings'), href: '#settings', icon: <SettingsIcon /> },
  ];
}

const meta = {
  title: 'Components/Navigation/BottomNavigation',
  component: BottomNavigation,
  parameters: {
    docs: {
      description: {
        component: `Primary navigation on phones: 3–5 top-level destinations in a bar at the bottom of the screen. Hidden from \`hideAbove\` (default \`md\`), where the Sidebar or Navigation takes over.

**Use** it for the destinations people switch between all the time. More than five: keep the top four and put the rest on a "More" page.

**Accessibility:** a \`<nav>\` landmark (\`label\`); labels are always visible, never icon-only; the current destination has \`aria-current="page"\`; targets are at least 48px; respects the home-indicator safe area.

**Tokens:** \`nav.*\` (item, active, background), \`layer.sticky\`.

**Products may** add a badge to an item and pass their router link (\`linkAs\`). **Products may not** put actions (create, log out) in the bar; it is for destinations only.

**References:** [Material 3 navigation bar](https://m3.material.io/components/navigation-bar/guidelines) · WAI-ARIA [navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) · Contract: \`docs/architecture/05 §BottomNavigation\``,
      },
    },
  },
} satisfies Meta<typeof BottomNavigation>;
export default meta;
type Story = StoryObj<typeof meta>;

function BottomDemo() {
  const t = useT();
  return (
    <div className="mx-auto max-w-[24rem] overflow-hidden rounded-container-md border border-border-subtle">
      <div className="flex h-[12rem] items-center justify-center bg-background-canvas text-body-sm text-text-secondary">{t('เนื้อหาของหน้า', 'Page content')}</div>
      <BottomNavigation label={t('เมนูหลัก', 'Main navigation')} items={useItems()} hideAbove="never" position="static" />
    </div>
  );
}

export const Mobile: Story = {
  args: { items: [], label: '' },
  render: () => <BottomDemo />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    const nav = canvas.getByRole('navigation', { name: t('เมนูหลัก', 'Main navigation') });
    await expect(within(nav).getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
  },
};
