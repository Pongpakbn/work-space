import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { BellIcon, SearchIcon, UserIcon } from '@pongpakbn/icons';
import { Navigation } from './navigation.js';
import { IconButton } from './icon-button.js';
import { Badge } from './badge.js';
import { HomeIcon, CalendarIcon, ImageIcon, SettingsIcon } from '@pongpakbn/icons';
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

function Actions() {
  const t = useT();
  return (
    <>
      <IconButton label={t('ค้นหา', 'Search')} icon={<SearchIcon />} />
      <IconButton label={t('การแจ้งเตือน', 'Notifications')} icon={<BellIcon />} />
      <IconButton label={t('บัญชีของฉัน', 'My account')} icon={<UserIcon />} variant="secondary" />
    </>
  );
}

function NavDemo({ collapse }: { collapse: 'never' | 'always' }) {
  return <Navigation brand={<span className="font-display">Atlas</span>} items={useItems().map(({ icon: _icon, ...i }) => i)} actions={<Actions />} collapse={collapse} />;
}

const meta = {
  title: 'Components/Navigation/Navigation',
  component: Navigation,
  // Stories render their own data; placeholders satisfy required props.
  args: { brand: 'Atlas', items: [] },
  parameters: {
    docs: {
      description: {
        component: `The app header: a **skip link** first, then the brand, the primary links and utility actions. Below \`collapse\` (default \`lg\`) the links move into a **menu Drawer**.

**Use** it for apps with a few top-level sections and no sidebar. Apps with many sections use **Sidebar**. On phones, pair it with **BottomNavigation** for the main destinations, or rely on the menu Drawer.

**Accessibility:** the first focusable element is the skip link ("ข้ามไปยังเนื้อหาหลัก"). The landmark is \`<nav aria-label>\`, and the current page has \`aria-current="page"\` plus an indicator bar.

**Tokens:** \`color.nav.*\`, \`layer.sticky\`.

**Products may** set the brand, links and actions, and pass their router link (\`linkAs={Link}\`, e.g. next/link). **Products may not** remove the skip link.

**References:** WAI-ARIA [navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) · WebAIM [Skip navigation links](https://webaim.org/techniques/skipnav/) · Contract: \`docs/architecture/05 §Navigation\``,
      },
    },
  },
} satisfies Meta<typeof Navigation>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  render: () => <NavDemo collapse="never" />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: t('ข้ามไปยังเนื้อหาหลัก', 'Skip to main content') })).toHaveFocus();
    await expect(canvas.getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
  },
};

export const Collapsed: Story = {
  name: 'Mobile (menu drawer)',
  render: () => <NavDemo collapse="always" />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('เปิดเมนู', 'Open menu') }));
    const drawer = await within(document.body).findByRole('dialog', { name: t('เมนูหลัก', 'Main navigation') });
    await expect(within(drawer).getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('[data-aria-hidden]')).toBeNull());
  },
};
