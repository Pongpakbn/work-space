'use client';
// Navigation — contract: docs/architecture/05 §Navigation. The app header: skip link, brand, primary
// links, utility actions. Below `collapse` the links move into a menu Drawer. <nav aria-label>, the
// current page gets aria-current="page", and the skip link is the first focusable element on the page.
import { useEffect, useState, type ReactNode } from 'react';
import { MenuIcon } from '@pongpakbn/icons';
import { cn } from '../lib/cn.js';
import { useWdsI18n } from '../i18n/provider.js';
import { IconButton } from './icon-button.js';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from './dialog.js';
import { List, ListItem } from './list.js';
import { NavLink, type LinkComponent, type NavItem } from './nav-shared.js';

export interface NavigationProps {
  /** Logo / product name (from the brand package). */
  brand: ReactNode;
  items: NavItem[];
  /** Utility actions at the end (search, notifications, account). */
  actions?: ReactNode;
  /** Below this breakpoint links collapse into a menu. 'always' / 'never' for fixed layouts. */
  collapse?: 'md' | 'lg' | 'always' | 'never';
  /** id of the main content element the skip link targets (default "main-content"). */
  skipToId?: string;
  /** Accessible name of the landmark (default from DS strings: "เมนูหลัก" / "Main navigation"). */
  label?: string;
  linkAs?: LinkComponent;
  className?: string;
}

// Static class maps so Tailwind can see every class (no dynamic class names).
const show = { md: 'hidden md:flex', lg: 'hidden lg:flex', always: 'hidden', never: 'flex' } as const;
const menu = { md: 'md:hidden', lg: 'lg:hidden', always: '', never: 'hidden' } as const;
const desktopQuery: Partial<Record<NonNullable<NavigationProps['collapse']>, string>> = { md: '(min-width: 48rem)', lg: '(min-width: 64rem)' };

export function Navigation({ brand, items, actions, collapse = 'lg', skipToId = 'main-content', label, linkAs, className }: NavigationProps) {
  const { t } = useWdsI18n();
  const [open, setOpen] = useState(false);
  const name = label ?? t.mainNavigation;

  // Close the mobile drawer when the viewport widens past the collapse breakpoint (avoids duplicate nav landmarks).
  useEffect(() => {
    const query = desktopQuery[collapse];
    if (!query || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    const onChange = () => { if (mq.matches) setOpen(false); };
    if (mq.matches) setOpen(false);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [collapse]);

  return (
    <header data-slot="navigation" className={cn('sticky top-0 z-sticky border-b border-nav-border bg-nav-background', className)}>
      <a
        href={`#${skipToId}`}
        className="wds-focus-ring sr-only start-inset-sm top-inset-sm z-tooltip rounded-control-md bg-surface-overlay px-inline-md py-inset-xs text-label-md text-text-primary shadow-overlay focus:not-sr-only focus:absolute focus:inline-flex focus:min-h-control-sm focus:items-center"
      >
        {t.skipToContent}
      </a>
      <div className="mx-auto flex h-(--wds-size-control-lg) max-w-content items-center gap-inline-md px-layout-gutter box-content py-inset-xs">
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            <IconButton label={t.openMenu} icon={<MenuIcon />} tooltip={false} aria-expanded={open} className={cn('-ms-inset-xs', menu[collapse])} />
          </DrawerTrigger>
          <DrawerContent side="left" aria-describedby={undefined}>
            <DrawerHeader><DrawerTitle>{name}</DrawerTitle></DrawerHeader>
            <nav aria-label={name}>
              <List divided={false}>
                {items.map((item) => (
                  <ListItem key={item.href} title={item.label} href={item.href} linkAs={linkAs} leading={item.icon} meta={item.badge} current={item.current} chevron={false} onClick={() => setOpen(false)} />
                ))}
              </List>
            </nav>
          </DrawerContent>
        </Drawer>

        <div className="flex shrink-0 items-center text-heading-sm text-text-primary">{brand}</div>

        <nav aria-label={name} className={cn('min-w-0 flex-1', show[collapse])}>
          <ul className="m-0 flex list-none items-center gap-inline-xs p-0">
            {items.map((item) => (
              <li key={item.href}>
                <NavLink
                  as={linkAs}
                  href={item.href}
                  aria-current={item.current ? 'page' : undefined}
                  className={cn(
                    'wds-focus-ring relative inline-flex h-control-md items-center gap-inline-xs rounded-control-md px-inline-md text-label-lg text-nav-item-foreground transition-colors duration-fast',
                    'hover:bg-nav-item-background-hover hover:text-text-primary',
                    'aria-[current=page]:text-nav-item-foreground-active aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-inline-md aria-[current=page]:after:-bottom-(--wds-space-inset-sm) aria-[current=page]:after:h-(--wds-border-width-strong) aria-[current=page]:after:rounded-pill aria-[current=page]:after:bg-nav-indicator aria-[current=page]:after:content-[""]',
                  )}
                >
                  {item.icon && <span className="inline-flex [&>svg]:size-icon-sm!">{item.icon}</span>}
                  {item.label}
                  {item.badge}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {actions && <div className="ms-auto flex shrink-0 items-center gap-inline-xs">{actions}</div>}
      </div>
    </header>
  );
}
