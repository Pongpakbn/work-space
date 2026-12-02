import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CalendarIcon, GridIcon, HomeIcon, ImageIcon, MailIcon, PlusIcon, SettingsIcon, StickyNoteIcon, UserIcon } from '@pongpakbn/icons';
import { Button } from './button.js';
import { Badge } from './badge.js';
import { Sidebar, SidebarBrand, SidebarFrame, SidebarGroup, SidebarInset, SidebarInsetHeader, SidebarItem } from './sidebar.js';
import { pick, useT } from '../test/story-i18n.js';

function SidebarDemo({ defaultCollapsed = false }: { defaultCollapsed?: boolean }) {
  const t = useT();
  return (
    <div className="h-[34rem] overflow-hidden rounded-container-md border border-border-subtle">
      <Sidebar header={<SidebarBrand icon={<GridIcon />} name="Atlas" />} defaultCollapsed={defaultCollapsed}>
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
        component: `Persistent vertical navigation for app-style products on **tablet and desktop**, collapsible to an icon rail. **SidebarFrame** lays out the sidebar and the page (and the phone drawer); see the **App shell** pattern.

**Use** it for products with many sections. At most 2 levels (groups → items). Every item needs an icon, because the collapsed rail shows icons only. On phones use Navigation's menu or **BottomNavigation**.

**Accessibility:** the landmark is \`<nav aria-label>\`, and the current page has \`aria-current="page"\` with the active background. When collapsed, labels stay in the accessible name (visually hidden) and show as tooltips on hover and focus; the toggle exposes \`aria-expanded\`; group labels become visually hidden.

**Tokens:** \`color.nav.*\` (item, hover, active), \`layer.sticky\`.

**Products may** group items, add badges, a brand and a footer, and pass their router link (\`linkAs={Link}\`). **Products may not** nest more than two levels or leave items without icons.

**References:** WAI-ARIA [navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) · APG [Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) (collapse) · Contract: \`docs/architecture/05 §Sidebar\``,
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

/** App shell use: primary action, button items (open a panel), a disabled item, settings pinned to the bottom,
 *  and `collapseBelow="xl"` so it is an icon rail on smaller desktops. Resize the canvas to see the rail. */
function AppShellDemo() {
  const t = useT();
  return (
      <div className="h-[34rem] overflow-hidden rounded-container-md border border-border-subtle">
        <Sidebar
          collapsible={false}
          collapseBelow="xl"
          header={<SidebarBrand icon={<GridIcon />} name="Atlas" />}
          action={<Button iconStart={<PlusIcon />} fullWidth>{t('เพิ่มรายการ', 'New entry')}</Button>}
        >
          <SidebarGroup>
            <SidebarItem label={t('ภาพรวม', 'Overview')} href="#overview" icon={<HomeIcon />} current />
            <SidebarItem label={t('ทบทวน', 'Review')} icon={<CalendarIcon />} onClick={() => {}} badge={<Badge tone="brand" size="sm">12</Badge>} />
            <SidebarItem label={t('กล่องข้อความ', 'Inbox')} href="#inbox" icon={<MailIcon />} disabled title={t('ต้องต่ออินเทอร์เน็ต', 'Needs a connection')} />
          </SidebarGroup>
          <SidebarGroup className="mt-auto">
            <SidebarItem label={t('จดด่วน', 'Quick note')} icon={<StickyNoteIcon />} onClick={() => {}} />
            <SidebarItem label={t('ตั้งค่า', 'Settings')} icon={<SettingsIcon />} onClick={() => {}} />
          </SidebarGroup>
        </Sidebar>
      </div>
  );
}

export const AppShell: Story = { render: () => <AppShellDemo /> };

function InsetDemo() {
  const t = useT();
  return (
    <div className="h-[34rem] overflow-hidden rounded-container-md border border-border-subtle">
      <SidebarFrame variant="inset" breakpoint="md" scroll="document" className="h-full min-h-0">
        <Sidebar collapsible={false} header={<SidebarBrand icon={<GridIcon />} name="Atlas" />}>
          <SidebarGroup>
            <SidebarItem label={t('ภาพรวม', 'Overview')} href="#overview" icon={<HomeIcon />} current />
            <SidebarItem label={t('ปฏิทิน', 'Calendar')} href="#calendar" icon={<CalendarIcon />} />
            <SidebarItem label={t('กล่องข้อความ', 'Inbox')} href="#inbox" icon={<MailIcon />} />
          </SidebarGroup>
        </Sidebar>
        <SidebarInset>
          <SidebarInsetHeader title={t('ภาพรวม', 'Overview')} titleAs="p" />
          <main className="p-inset-lg text-body-md text-text-secondary">{t('เนื้อหาเป็นแผงมุมโค้งลอยบนพื้นหลังของแถบเมนู', 'The content is a rounded panel floating on the sidebar background.')}</main>
        </SidebarInset>
      </SidebarFrame>
    </div>
  );
}

/** `SidebarFrame variant="inset"` + `SidebarInset`: the sidebar sits on the frame background without a border and the
 *  content is a rounded panel with a gap around it, from `breakpoint` (default `lg`) up. Below it the content is flush.
 *  SidebarInsetHeader is the top of the panel (title, then actions at the end), never a full-width top bar.
 *  The full frame with `sidebar`, SidebarTrigger and the phone drawer is in Patterns/App shell. */
export const InsetContent: Story = {
  render: () => <InsetDemo />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-slot="sidebar-inset"]')).toHaveClass('md:rounded-container-lg');
  },
};
