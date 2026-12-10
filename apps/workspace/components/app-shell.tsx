'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpenIcon, ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon, HomeIcon, ImageIcon, MoonIcon, SlidersHorizontalIcon, SunIcon } from '@pongpakbn/icons';
import { IconButton, Select, Sidebar, SidebarBrand, SidebarFrame, SidebarGroup, SidebarInset, SidebarInsetHeader, SidebarItem, useSidebarFrame, useWdsI18n, type LinkComponent } from '@pongpakbn/ui';
import { useTheme } from '@pongpakbn/themes';
import { brands } from '@pongpakbn/tokens';
import { BRAND_LABELS } from '@/lib/theme';
import { PROJECT_LOGOS, WORKSPACE_LOGO_SRC } from '@/lib/project-logos';
import { ProjectMark } from './project-mark';
import { SearchDialog } from './search-dialog';
import { HeaderAuth } from './header-auth';

// Storybook is built into the same static site at /storybook/, outside the Next.js app, so a client-side Link
// cannot route there: links under that path load the page with a plain anchor.
const NavLink = (({ href, ...props }: { href: string } & Record<string, unknown>) =>
  href.startsWith('/storybook/') ? <a href={href} {...props} /> : <Link href={href} {...props} />) as unknown as LinkComponent;

export interface ShellProject { id: string; name: string; icon: string; accent: number | null }

function SidebarProjectMark({ project }: { project: ShellProject }) {
  const src = PROJECT_LOGOS[project.id];
  return src ? (
    <span aria-hidden="true" data-sidebar-project-logo={project.id} className="inline-flex size-[1.75rem] shrink-0 items-center justify-center rounded-control-sm bg-surface-card p-[2px] dark:bg-surface-inverse">
      <Image src={src} alt="" width={28} height={28} loading="eager" className="size-full object-contain" />
    </span>
  ) : <ProjectMark id={project.id} icon={project.icon} accent={project.accent} size="sm" />;
}

// Collapse or expand the sidebar from inside it (md and up). Hidden in the phone drawer, where the panel header's menu
// button opens and closes the menu instead.
function CollapseButton() {
  const { collapsed, inDrawer, toggle } = useSidebarFrame();
  const { t } = useWdsI18n();
  if (inDrawer) return null;
  return (
    <IconButton
      label={collapsed ? t.expandSidebar : t.collapseSidebar}
      icon={collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
      variant="ghost"
      aria-expanded={!collapsed}
      onClick={toggle}
    />
  );
}

// The brand, then the collapse button at the end; stacked under the brand in the icon rail.
function BrandHeader() {
  const { collapsed } = useSidebarFrame();
  return (
    <div className={collapsed ? 'flex w-full flex-col items-center gap-inline-xs' : 'flex w-full items-center justify-between gap-inline-xs'}>
      <SidebarBrand
        logo={<Image src={WORKSPACE_LOGO_SRC} alt="" width={32} height={32} loading="eager" className="size-full rounded-control-sm bg-surface-card object-contain dark:bg-surface-inverse" />}
        name="Workspace"
      />
      <CollapseButton />
    </div>
  );
}

// Placed by SidebarFrame (desktop column and phone drawer): the frame owns collapse, the drawer and the drawer layout.
function Nav({ projects, pathname, storybookUrl }: { projects: ShellProject[]; pathname: string; storybookUrl?: string }) {
  return (
    <Sidebar label="Workspace" header={<BrandHeader />} linkAs={NavLink}>
      <SidebarGroup>
        <SidebarItem label="Home" href="/" icon={<HomeIcon />} current={pathname === '/'} />
      </SidebarGroup>
      <SidebarGroup label="Design system">
        <SidebarItem label="Tokens" href="/tokens/" icon={<SlidersHorizontalIcon />} current={pathname.startsWith('/tokens')} />
        <SidebarItem label="Illustrations" href="/illustrations/" icon={<ImageIcon />} current={pathname.startsWith('/illustrations')} />
        {storybookUrl && <SidebarItem label="Storybook" href={storybookUrl} icon={<BookOpenIcon />} />}
      </SidebarGroup>
      {projects.length > 0 && (
        <SidebarGroup label="Projects">
          {projects.map((p) => (
            <SidebarItem key={p.id} label={p.name} href={`/projects/${p.id}/`} icon={<SidebarProjectMark project={p} />} current={pathname.startsWith(`/projects/${p.id}`)} />
          ))}
        </SidebarGroup>
      )}
    </Sidebar>
  );
}

function ThemeToggle() {
  const { resolvedMode, setMode } = useTheme();
  const dark = resolvedMode === 'dark';
  return (
    <IconButton
      label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      icon={dark ? <SunIcon /> : <MoonIcon />}
      variant="ghost"
      onClick={() => setMode(dark ? 'light' : 'dark')}
    />
  );
}

function BrandSwitcher() {
  const { brand, setBrand } = useTheme();
  return (
    <Select
      size="sm"
      aria-label="Brand"
      className="w-[8rem]"
      value={brand}
      onValueChange={setBrand}
      options={brands.map((b) => ({ value: b, label: BRAND_LABELS[b] ?? b }))}
    />
  );
}

/**
 * The Workspace frame, the same Inset Content layout as every workspace product (SidebarFrame): the navigation rail on
 * the subtle background (a drawer on phones) and the page as a rounded panel beside it from md up. The panel's header
 * holds the menu button (phones only: from md the collapse button sits in the sidebar beside the brand), search, the
 * Storybook link, the brand switcher and the theme; there is no full-width top bar.
 * The rail lists Home and every project with its published logo, or an accent tile when no logo is available.
 */
export function AppShell({ projects, storybookUrl, children }: { projects: ShellProject[]; storybookUrl?: string; children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  return (
    <SidebarFrame
      variant="inset"
      breakpoint="md"
      storageKey="workspace:sidebar-collapsed"
      drawerTitle="Workspace menu"
      drawerDescription="Home and the list of projects"
      sidebar={<Nav projects={projects} pathname={pathname} storybookUrl={storybookUrl} />}
    >
      <a
        href="#content"
        className="wds-focus-ring sr-only focus:not-sr-only focus:fixed focus:top-inset-sm focus:left-inset-sm focus:z-50 focus:rounded-control-md focus:bg-surface-card focus:px-inline-md focus:py-inset-xs focus:text-label-md focus:text-text-primary focus:shadow-(--wds-elevation-raised)"
      >
        Skip to content
      </a>
      <SidebarInset>
        <SidebarInsetHeader className="gap-inline-md md:[&>[data-slot=sidebar-trigger]]:hidden">
          <div className="flex min-w-0 flex-1 justify-center md:justify-start"><SearchDialog /></div>
          <div className="flex items-center gap-inline-xs">
            {storybookUrl && (
              <a href={storybookUrl} target="_blank" rel="noreferrer" className="wds-focus-ring inline-flex h-control-md items-center gap-inline-xs rounded-control-md px-inline-md text-label-md text-text-primary hover:bg-interactive-hover">
                Storybook
                <ExternalLinkIcon size="sm" aria-hidden="true" />
              </a>
            )}
            <BrandSwitcher />
            <ThemeToggle />
            <HeaderAuth />
          </div>
        </SidebarInsetHeader>
        <main id="content" className="mx-auto w-full max-w-[72rem] px-inset-lg py-inset-xl">{children}</main>
      </SidebarInset>
    </SidebarFrame>
  );
}
