import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { BellIcon, CalendarIcon, GridIcon, HomeIcon, ImageIcon, PlusIcon, SettingsIcon, UserIcon } from '@pongpakbn/icons';
import { Badge, BottomNavigation, Button, Card, IconButton, Navigation, Sidebar, SidebarBrand, SidebarFrame, SidebarGroup, SidebarInset, SidebarInsetHeader, SidebarItem } from '@pongpakbn/ui';
import { pick, useProjects, useT } from './_shared.js';

function useNav() {
  const t = useT();
  return [
    { label: t('ภาพรวม', 'Overview'), href: '#overview', icon: <HomeIcon />, current: true },
    { label: t('โปรเจกต์', 'Projects'), href: '#projects', icon: <ImageIcon /> },
    { label: t('ปฏิทิน', 'Calendar'), href: '#calendar', icon: <CalendarIcon /> },
    { label: t('ตั้งค่า', 'Settings'), href: '#settings', icon: <SettingsIcon /> },
  ];
}

function PageContent() {
  const t = useT();
  const projects = useProjects();
  return (
    <main id="main-content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-stack-lg p-layout-gutter outline-none">
      {/* Page header: title + one primary action, same place on every page */}
      <div className="flex flex-wrap items-end justify-between gap-stack-sm">
        <div>
          <h2 className="text-heading-lg text-text-primary">{t('ภาพรวม', 'Overview')}</h2>
          <p className="text-body-sm text-text-secondary">{t('โปรเจกต์ที่ใช้งานอยู่ของทีม', 'Your team’s active projects')}</p>
        </div>
        <Button iconStart={<PlusIcon size="sm" />}>{t('สร้างโปรเจกต์', 'New project')}</Button>
      </div>
      <div className="grid gap-stack-md sm:grid-cols-2">
        {projects.map((p) => (
          <Card key={p.id} padding="sm">
            <div className="flex items-center justify-between gap-inline-sm">
              <span className="text-label-lg">{p.name}</span>
              <Badge tone={p.status}>{p.statusLabel}</Badge>
            </div>
            <span className="text-caption text-text-secondary">{p.owner} · {p.updated}</span>
          </Card>
        ))}
      </div>
    </main>
  );
}

// Inset Content: the sidebar on the frame background and the page as a rounded panel; the panel's own header holds
// the menu button, the title and the utilities. No full-width top bar, so the sidebar runs unbroken top to bottom.
function DesktopShell() {
  const t = useT();
  const nav = useNav();
  return (
    <SidebarFrame
      variant="inset"
      autoCollapseBelow={false}
      sidebar={
        <Sidebar header={<SidebarBrand icon={<GridIcon />} name="Atlas" />}>
          <SidebarGroup>
            {nav.map((i) => <SidebarItem key={i.href} label={i.label} href={i.href} icon={i.icon} current={i.current} />)}
          </SidebarGroup>
        </Sidebar>
      }
    >
      <SidebarInset>
        <SidebarInsetHeader title={t('ภาพรวม', 'Overview')} titleAs="p">
          <IconButton label={t('การแจ้งเตือน', 'Notifications')} icon={<BellIcon />} variant="ghost" />
          <IconButton label={t('บัญชีของฉัน', 'My account')} icon={<UserIcon />} variant="secondary" />
        </SidebarInsetHeader>
        <PageContent />
      </SidebarInset>
    </SidebarFrame>
  );
}

function MobileShell() {
  const t = useT();
  const nav = useNav();
  return (
    <div className="mx-auto flex h-[44rem] max-w-[24rem] flex-col overflow-hidden rounded-container-md border border-border-subtle bg-background-canvas">
      <Navigation brand={<span className="font-display">Atlas</span>} items={nav.map(({ icon: _i, ...rest }) => rest)} collapse="always" actions={<IconButton label={t('การแจ้งเตือน', 'Notifications')} icon={<BellIcon />} />} />
      <div className="min-h-0 flex-1 overflow-y-auto"><PageContent /></div>
      <BottomNavigation label={t('เมนูหลัก', 'Main navigation')} items={nav} hideAbove="never" position="static" />
    </div>
  );
}

const meta = {
  title: 'Patterns/App shell',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** the frame every product page sits in, so all products feel like one family from the first screen.

| | Desktop / tablet (lg+) | Mobile |
|---|---|---|
| Frame | **SidebarFrame variant="inset"** (Inset Content): the Sidebar on the frame background, the page a rounded panel (**SidebarInset**) that scrolls itself | Flush, full width |
| Primary navigation | **Sidebar** passed as the frame's \`sidebar\` (collapsible to an icon rail by **SidebarTrigger**) | The same Sidebar in a drawer from **SidebarTrigger**, or **BottomNavigation** with 3–5 top destinations |
| Top of the content | **SidebarInsetHeader** inside the panel: SidebarTrigger, title, then search and utilities at the end. **No full-width top bar**, which would cut the sidebar off from the panel | Same header, full width |
| Page header | Title + description on the left, **one primary action** on the right | Same, wrapping under the title |
| Content | \`<main id="main-content">\`, the skip-link target, padded with \`space.layout.gutter\` | Same, scrolls between the bars |

**Rules:** no top bar across the whole page; put the trigger, breadcrumb, search and actions in SidebarInsetHeader. The same destinations in the same order on every breakpoint. Exactly one "current" item. Never show a Sidebar and BottomNavigation at the same breakpoint. The page title matches the current nav label.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Desktop: StoryObj = {
  render: () => <DesktopShell />,
  play: async ({ canvas, canvasElement, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('main')).toBeInTheDocument();
    await expect(canvas.getByRole('heading', { name: t('ภาพรวม', 'Overview') })).toBeInTheDocument();
    // The header is the top of the content panel, not a bar across the page.
    const header = canvasElement.querySelector('[data-slot="sidebar-inset-header"]');
    await expect(header?.closest('[data-slot="sidebar-inset"]')).not.toBeNull();
    await expect(within(header as HTMLElement).getByRole('button', { name: t('ย่อแถบเมนู', 'Collapse sidebar') })).toHaveAttribute('aria-expanded', 'true');
  },
};

export const Mobile: StoryObj = {
  render: () => <MobileShell />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    const bottom = canvas.getByRole('navigation', { name: t('เมนูหลัก', 'Main navigation') });
    await expect(within(bottom).getByRole('link', { name: t('ภาพรวม', 'Overview') })).toHaveAttribute('aria-current', 'page');
  },
};
