import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { BellIcon, SearchIcon, UserIcon } from '@pongpakbn/icons';
import { Navigation } from './navigation.js';
import { BottomNavigation } from './bottom-navigation.js';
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

function BottomDemo() {
  const t = useT();
  return (
    <div className="mx-auto max-w-[24rem] overflow-hidden rounded-container-md border border-border-subtle">
      <div className="flex h-[12rem] items-center justify-center bg-background-canvas text-body-sm text-text-secondary">{t('เนื้อหาของหน้า', 'Page content')}</div>
      <BottomNavigation label={t('เมนูหลัก', 'Main navigation')} items={useItems()} hideAbove="never" position="static" />
    </div>
  );
}

const meta = {
  title: 'Components/Navigation/Navigation',
  component: Navigation,
  // Stories render their own data; placeholders satisfy required props.
  args: { brand: 'Atlas', items: [] },
  parameters: {
    docs: {
      description: {
        component: `**Navigation** is the app header. The first focusable element is a **skip link** ("ข้ามไปยังเนื้อหาหลัก"), then the brand, the primary links, and utility actions. Below \`collapse\` (default \`lg\`) the links move into a **menu Drawer**. The landmark is \`<nav aria-label>\` and the current page has \`aria-current="page"\` plus an indicator bar.

**BottomNavigation** is primary navigation on **mobile** for **3–5** destinations, with visible labels (never icon-only). It hides from \`md\` up by default and respects the iOS home-indicator safe area. Give it a \`label\`, because products often have several nav landmarks.

Pass \`linkAs={Link}\` (next/link) for client-side routing. Tokens: \`color.nav.*\`, \`layer.sticky\`.`,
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

export const Bottom: Story = {
  name: 'BottomNavigation (mobile)',
  render: () => <BottomDemo />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    const nav = canvas.getByRole('navigation', { name: t('เมนูหลัก', 'Main navigation') });
    await expect(within(nav).getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
  },
};
