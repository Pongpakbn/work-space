'use client';
// Sidebar — contract: docs/architecture/05 §Sidebar. Persistent vertical navigation for app-style
// products on tablet/desktop (pair with Navigation's menu or BottomNavigation on mobile).
// Collapses to an icon rail: labels stay for screen readers and show as tooltips.
import { createContext, use, useState, type ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@wds/icons';
import { cn } from '../lib/cn.js';
import { useWdsI18n } from '../i18n/provider.js';
import { IconButton } from './icon-button.js';
import { Tooltip } from './tooltip.js';
import { NavLink, type LinkComponent } from './nav-shared.js';

const SidebarContext = createContext<{ collapsed: boolean; linkAs?: LinkComponent }>({ collapsed: false });

export interface SidebarProps {
  /** Accessible name of the landmark (default "เมนูหลัก" / "Main navigation"). */
  label?: string;
  header?: ReactNode;
  footer?: ReactNode;
  collapsible?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  linkAs?: LinkComponent;
  className?: string;
  children: ReactNode;
}

export function Sidebar({ label, header, footer, collapsible = true, collapsed: controlled, defaultCollapsed = false, onCollapsedChange, linkAs, className, children }: SidebarProps) {
  const { t } = useWdsI18n();
  const [inner, setInner] = useState(defaultCollapsed);
  const collapsed = controlled ?? inner;
  const setCollapsed = (v: boolean) => { if (controlled === undefined) setInner(v); onCollapsedChange?.(v); };

  return (
    // A plain wrapper: the inner <nav aria-label> is the landmark (an <aside> would add a second,
    // unnamed "complementary" landmark, which is wrong for navigation).
    <div
      data-slot="sidebar"
      data-collapsed={collapsed}
      // Widths: expanded 16rem, collapsed = icon button + padding. TODO: nav.sidebar.width.* component tokens.
      className={cn(
        'flex h-full shrink-0 flex-col gap-stack-sm border-e border-nav-border bg-nav-background p-inset-sm transition-[width] duration-moderate ease-standard',
        collapsed ? 'w-[calc(var(--wds-size-control-lg)+2*var(--wds-space-inset-sm))]' : 'w-[16rem]',
        className,
      )}
    >
      {header && <div className={cn('flex min-h-control-lg items-center px-inline-xs text-heading-sm text-text-primary', collapsed && 'justify-center')}>{header}</div>}
      <nav aria-label={label ?? t.mainNavigation} className="flex min-h-0 flex-1 flex-col gap-stack-md overflow-y-auto">
        <SidebarContext value={{ collapsed, linkAs }}>{children}</SidebarContext>
      </nav>
      {footer}
      {collapsible && (
        <IconButton
          label={collapsed ? t.expandSidebar : t.collapseSidebar}
          icon={collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          aria-expanded={!collapsed}
          tooltip={false}
          onClick={() => setCollapsed(!collapsed)}
          className={collapsed ? 'self-center' : 'self-end'}
        />
      )}
    </div>
  );
}

export function SidebarGroup({ label, children }: { label?: string; children: ReactNode }) {
  const { collapsed } = use(SidebarContext);
  return (
    <div className="flex flex-col gap-stack-xs">
      {label && <p className={cn('px-inline-md text-label-sm text-text-secondary', collapsed && 'sr-only')}>{label}</p>}
      <ul className="m-0 flex list-none flex-col gap-stack-xs p-0">{children}</ul>
    </div>
  );
}

export interface SidebarItemProps {
  label: string;
  href: string;
  icon: ReactNode;
  current?: boolean;
  badge?: ReactNode;
}

export function SidebarItem({ label, href, icon, current, badge }: SidebarItemProps) {
  const { collapsed, linkAs } = use(SidebarContext);
  const link = (
    <NavLink
      as={linkAs}
      href={href}
      aria-current={current ? 'page' : undefined}
      className={cn(
        'wds-focus-ring flex h-control-lg items-center gap-inline-sm rounded-control-md px-inline-md text-label-lg text-nav-item-foreground transition-colors duration-fast',
        'hover:bg-nav-item-background-hover hover:text-text-primary',
        'aria-[current=page]:bg-nav-item-background-active aria-[current=page]:text-nav-item-foreground-active',
        collapsed && 'justify-center px-0',
      )}
    >
      <span className="inline-flex shrink-0 [&>svg]:size-icon-md!">{icon}</span>
      <span className={cn('min-w-0 flex-1 truncate', collapsed && 'sr-only')}>{label}</span>
      {!collapsed && badge}
    </NavLink>
  );
  return <li>{collapsed ? <Tooltip content={label} side="right">{link}</Tooltip> : link}</li>;
}
