import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { List, ListItem } from './list.js';
import { Navigation } from './navigation.js';
import { Sidebar, SidebarGroup, SidebarItem } from './sidebar.js';
import { BottomNavigation } from './bottom-navigation.js';
import { Switch } from './switch.js';
import { WdsProvider } from '../i18n/provider.js';
import { expectNoAxeViolations } from '../test/axe.js';

const items = [
  { label: 'ภาพรวม', href: '/', current: true },
  { label: 'โปรเจกต์', href: '/projects' },
  { label: 'รายงาน', href: '/reports' },
];

describe('List / ListItem', () => {
  it('link rows: one focusable link per row, current page marked, chevron decorative', () => {
    render(<List><ListItem title="บัญชี" href="/account" current /><ListItem title="ความปลอดภัย" href="/security" /></List>);
    const link = screen.getByRole('link', { name: 'บัญชี' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('with a trailing control, the control is the interactive element', async () => {
    render(<List><ListItem title="โหมดมืด" trailing={<Switch label="โหมดมืด" />} /></List>);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('switch', { name: 'โหมดมืด' })).toBeInTheDocument();
  });

  it('button rows call onClick; server-renderable', async () => {
    const onClick = vi.fn();
    render(<List><ListItem title="ออกจากระบบ" onClick={onClick} /></List>);
    await userEvent.click(screen.getByRole('button', { name: 'ออกจากระบบ' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(renderToString(<List><ListItem title="A" href="/a" /></List>)).toContain('role="list"');
  });

  it('has no axe violations', async () => {
    const { container } = render(<List><ListItem title="A" description="รายละเอียด" href="/a" meta="3" /><ListItem title="B" trailing={<Switch label="B" />} /></List>);
    await expectNoAxeViolations(container);
  });
});

describe('Navigation', () => {
  it('skip link first, labelled landmark, current page marked', async () => {
    render(<Navigation brand="Atlas" items={items} collapse="never" />);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'ข้ามไปยังเนื้อหาหลัก' })).toHaveFocus();
    const nav = screen.getAllByRole('navigation', { name: 'เมนูหลัก' })[0];
    expect(within(nav).getByRole('link', { name: 'ภาพรวม' })).toHaveAttribute('aria-current', 'page');
  });

  it('collapsed: the menu button opens a drawer with the same links (localized)', async () => {
    render(<WdsProvider lang="en"><Navigation brand="Atlas" items={items} collapse="always" /></WdsProvider>);
    const button = screen.getByRole('button', { name: 'Open menu' });
    await userEvent.click(button);
    const drawer = await screen.findByRole('dialog', { name: 'Main navigation' });
    expect(within(drawer).getByRole('link', { name: 'ภาพรวม' })).toHaveAttribute('aria-current', 'page');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('has no axe violations', async () => {
    const { container } = render(<Navigation brand="Atlas" items={items} collapse="never" />);
    await expectNoAxeViolations(container);
  });
});

describe('Sidebar', () => {
  const sidebar = (props = {}) => (
    <Sidebar header="Atlas" {...props}>
      <SidebarGroup label="งาน">
        <SidebarItem label="ภาพรวม" href="/" icon={<svg />} current />
        <SidebarItem label="โปรเจกต์" href="/projects" icon={<svg />} />
      </SidebarGroup>
    </Sidebar>
  );

  it('is a labelled nav; collapsing keeps labels for screen readers and toggles aria-expanded', async () => {
    render(sidebar());
    const toggle = screen.getByRole('button', { name: 'ย่อแถบเมนู' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'ขยายแถบเมนู' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'ภาพรวม' })).toHaveAttribute('aria-current', 'page'); // label still in the name
    expect(screen.getByText('งาน')).toHaveClass('sr-only');
  });

  it('has no axe violations (expanded and collapsed)', async () => {
    const { container } = render(<div>{sidebar()}{sidebar({ defaultCollapsed: true, label: 'เมนูรอง' })}</div>);
    await expectNoAxeViolations(container);
  });
});

describe('BottomNavigation', () => {
  it('labelled landmark, visible labels, current page marked', () => {
    render(<BottomNavigation label="เมนูหลัก" items={items.map((i) => ({ ...i, icon: <svg /> }))} />);
    const nav = screen.getByRole('navigation', { name: 'เมนูหลัก' });
    expect(within(nav).getByRole('link', { name: 'ภาพรวม' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByText('รายงาน')).toBeVisible();
  });

  it('warns in development when given more than 5 destinations', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<BottomNavigation label="x" items={Array.from({ length: 6 }, (_, i) => ({ label: `${i}`, href: `/${i}`, icon: <svg /> }))} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('3–5 items'));
  });

  it('has no axe violations', async () => {
    const { container } = render(<BottomNavigation label="เมนูหลัก" items={items.map((i) => ({ ...i, icon: <svg /> }))} />);
    await expectNoAxeViolations(container);
  });
});
