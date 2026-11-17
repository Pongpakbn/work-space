import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CalendarIcon, HomeIcon, ImageIcon, MailIcon, SettingsIcon, UserIcon } from '@pongpakbn/icons';
import { Badge } from './badge.js';
import { Sidebar, SidebarGroup, SidebarItem } from './sidebar.js';
import { pick, useT } from '../test/story-i18n.js';

function SidebarDemo({ defaultCollapsed = false }: { defaultCollapsed?: boolean }) {
  const t = useT();
  return (
    <div className="h-[34rem] overflow-hidden rounded-container-md border border-border-subtle">
      <Sidebar header={<span className="font-display">Atlas</span>} defaultCollapsed={defaultCollapsed}>
        <SidebarGroup label={t('งาน', 'Work')}>
          <SidebarItem label={t('ภาพรวม', 'Overview')} href="#overview" icon={<HomeIcon />} current />
          <SidebarItem label={t('โปรเจกต์', 'Projects')} href="#projects" icon={<ImageIcon />} badge={<Badge tone="brand" size="sm">3</Badge>} />
          <SidebarItem label={t('ปฏิทิน', 'Calendar')} href="#calendar" icon={<CalendarIcon />} />
          <SidebarItem label={t('กล่องข้อความ', 'Inbox')} href="#inbox" icon={<MailIcon />} />
        </SidebarGroup>
        <SidebarGroup label={t('องค์กร', 'Organization')}>
          <SidebarItem label={t('สมาชิก', 'Members')} href="#members" icon={<UserIcon />} />
          <SidebarItem label={t('ตั้งค่า', 'Settings')} href="#settings" icon={<SettingsIcon />} />
        </SidebarGroup>
      </Sidebar>
    </div>
  );
}

const meta = {
  title: 'Components/Navigation/Sidebar',
  component: Sidebar,
  args: { children: null },
  parameters: {
    docs: {
      description: {
        component: `Persistent vertical navigation for app-style products on **tablet and desktop**. On mobile, use Navigation's menu or BottomNavigation (see the **App shell** pattern).

**Collapsible to an icon rail.** Labels stay in the accessible name (visually hidden) and show as tooltips on hover and focus. The toggle exposes \`aria-expanded\`. Group labels become visually hidden. The landmark is \`<nav aria-label>\`, and the current page has \`aria-current="page"\` with the active background.

**Rules:** at most 2 levels (groups → items). Every item needs an icon, because the collapsed rail shows icons only. Pass \`linkAs={Link}\` for client-side routing.`,
      },
    },
  },
} satisfies Meta<typeof Sidebar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = {
  render: () => <SidebarDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
    const toggle = canvas.getByRole('button', { name: t('ย่อแถบเมนู', 'Collapse sidebar') });
    await userEvent.click(toggle);
    await expect(canvas.getByRole('button', { name: t('ขยายแถบเมนู', 'Expand sidebar') })).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByRole('link', { name: t('ภาพรวม', 'Overview') })).toBeInTheDocument(); // still named when collapsed
  },
};

export const Collapsed: Story = { render: () => <SidebarDemo defaultCollapsed /> };
