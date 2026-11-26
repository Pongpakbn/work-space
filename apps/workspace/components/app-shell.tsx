'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpenIcon, ExternalLinkIcon, GridIcon, HomeIcon, ImageIcon, MenuIcon, MoonIcon, SlidersHorizontalIcon, SunIcon } from '@pongpakbn/icons';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger, IconButton, Select, Sidebar, SidebarGroup, SidebarItem, type LinkComponent } from '@pongpakbn/ui';
import { useTheme } from '@pongpakbn/themes';
import { brands } from '@pongpakbn/tokens';
import type { SearchEntry } from '@/lib/search';
import { BRAND_LABELS } from '@/lib/theme';
import { ProjectMark } from './project-mark';
import { SearchDialog } from './search-dialog';

export interface ShellProject { id: string; name: string; icon: string; accent: number | null }

function Brand() {
  return (
    <span className="inline-flex items-center gap-inline-sm">
      <span aria-hidden="true" className="inline-flex size-[1.75rem] items-center justify-center rounded-control-sm bg-action-primary-default text-action-primary-foreground"><GridIcon size="sm" /></span>
      <span>Workspace</span>
    </span>
  );
}

function Nav({ projects, pathname, collapsible, storybookUrl }: { projects: ShellProject[]; pathname: string; collapsible: boolean; storybookUrl?: string }) {
  return (
    <Sidebar label="Workspace" header={<Brand />} collapsible={collapsible} linkAs={Link as unknown as LinkComponent} className={collapsible ? undefined : 'w-full border-0'}>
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
            <SidebarItem key={p.id} label={p.name} href={`/projects/${p.id}/`} icon={<ProjectMark id={p.id} icon={p.icon} accent={p.accent} size="sm" />} current={pathname.startsWith(`/projects/${p.id}`)} />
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
 * The Workspace frame: a navigation rail on the left (a drawer on phones), a header with search, the theme and the
 * Storybook link, and the page. The rail lists Home and every project as a tile in its accent colour.
 */
export function AppShell({ projects, searchIndex, storybookUrl, children }: { projects: ShellProject[]; searchIndex: SearchEntry[]; storybookUrl?: string; children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  return (
    <div className="flex min-h-screen">
      <a href="#content" className="sr-only focus:not-sr-only">Skip to content</a>
      <div className="sticky top-0 hidden h-screen md:block">
        <Nav projects={projects} pathname={pathname} collapsible storybookUrl={storybookUrl} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-sticky flex items-center gap-inline-md border-b border-border-subtle bg-surface-card px-inset-lg py-inset-sm">
          <div className="md:hidden">
            <Drawer>
              <DrawerTrigger asChild>
                <IconButton label="Open the menu" icon={<MenuIcon />} variant="ghost" />
              </DrawerTrigger>
              <DrawerContent side="left" className="p-0">
                <DrawerTitle className="sr-only">Workspace menu</DrawerTitle>
                <DrawerDescription className="sr-only">Home and the list of projects</DrawerDescription>
                <Nav projects={projects} pathname={pathname} collapsible={false} storybookUrl={storybookUrl} />
              </DrawerContent>
            </Drawer>
          </div>
          <div className="flex min-w-0 flex-1 justify-center md:justify-start"><SearchDialog index={searchIndex} /></div>
          <div className="flex items-center gap-inline-xs">
            {storybookUrl && (
              <a href={storybookUrl} target="_blank" rel="noreferrer" className="wds-focus-ring inline-flex h-control-md items-center gap-inline-xs rounded-control-md px-inline-md text-label-md text-text-primary hover:bg-interactive-hover">
                Storybook
                <ExternalLinkIcon size="sm" aria-hidden="true" />
              </a>
            )}
            <BrandSwitcher />
            <ThemeToggle />
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-[72rem] px-inset-lg py-inset-xl">{children}</main>
      </div>
    </div>
  );
}
