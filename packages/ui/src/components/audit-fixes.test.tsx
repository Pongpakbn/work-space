import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColumnDef } from '@tanstack/react-table';
import { WdsProvider } from '../i18n/provider.js';
import { expectNoAxeViolations } from '../test/axe.js';
import { AmountInput } from './amount-input.js';
import { Calendar, DatePicker, DateRangePicker } from './date-picker.js';
import { parseInput } from './date-utils.js';
import { Field } from './field.js';
import { Textarea } from './textarea.js';
import { Select } from './select.js';
import { Pagination } from './pagination.js';
import { Toaster, dismissToast, toast } from './toast.js';
import { Combobox } from './combobox.js';
import { CommandPalette, type CommandPaletteItem } from './command-palette.js';
import { DataTable } from './data-table.js';
import { Slider } from './slider.js';
import { Checkbox } from './checkbox.js';
import { Radio, RadioGroup } from './radio-group.js';
import { Switch } from './switch.js';
import { List, ListItem } from './list.js';
import { Navigation } from './navigation.js';
import { Sidebar, SidebarFrame, SidebarGroup, SidebarInset, SidebarInsetHeader, SidebarItem } from './sidebar.js';
import { ActionMenu } from './action-menu.js';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './dropdown-menu.js';
import { FileDropzone, formatFileSize } from './file-dropzone.js';
import { Chart } from './chart.js';
import { Progress } from './progress.js';
import { UsageMeter } from './usage-meter.js';
import { Tooltip } from './tooltip.js';
import { Button } from './button.js';
import { Tag } from './tag.js';
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from './dialog.js';
import { Popover, PopoverContent, PopoverTrigger } from './popover.js';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table.js';
import { SignedAmount } from './signed-amount.js';

describe('AmountInput fixes', () => {
  function Demo({ allowNegative = false, currency, unit, describedBy }: { allowNegative?: boolean; currency?: string; unit?: string; describedBy?: string }) {
    const [val, setVal] = useState('');
    return (
      <>
        <span id="extra-hint">Extra hint</span>
        <Field label="Amount">
          <AmountInput value={val} onValueChange={(c) => setVal(c.value)} allowNegative={allowNegative} currency={currency} unit={unit} describedBy={describedBy} />
        </Field>
      </>
    );
  }

  it('does not throw RangeError when typing "." or "-." and accepts Thai digits', async () => {
    render(<WdsProvider lang="en"><Demo allowNegative /></WdsProvider>);
    const input = screen.getByLabelText('Amount');
    await userEvent.type(input, '.5');
    expect(input).toHaveValue('.5');
    await userEvent.clear(input);
    await userEvent.type(input, '-.25');
    expect(input).toHaveValue('-.25');
    await userEvent.clear(input);
    await userEvent.type(input, '๑๒๓๔.๕๖');
    expect(input).toHaveValue('1234.56');
  });

  it('merges caller describedBy and falls back to WdsProvider currency only when unit is absent', () => {
    const { rerender } = render(
      <WdsProvider lang="en" currency="THB">
        <Demo describedBy="extra-hint" />
      </WdsProvider>,
    );
    const input = screen.getByLabelText('Amount');
    expect(input).toHaveAccessibleDescription(/Extra hint/);
    expect(input).toHaveAccessibleDescription(/Thai Baht/i);

    rerender(
      <WdsProvider lang="en" currency="THB">
        <Demo unit="kg" describedBy="extra-hint" />
      </WdsProvider>,
    );
    expect(screen.queryByText('฿')).not.toBeInTheDocument();
    expect(screen.getByText('kg')).toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).toHaveAccessibleDescription('Extra hint');
  });
});

describe('Calendar, DatePicker & DateRangePicker fixes', () => {
  it('safely handles invalid value, YYYY-MM defaultMonth, and unclamped min/max without crashing', () => {
    render(<WdsProvider lang="en"><Calendar value="" defaultMonth="2026-11" min="2026-11-15" max="2026-11-25" onSelect={() => {}} /></WdsProvider>);
    expect(screen.getByRole('heading', { name: /November 2026/ })).toBeInTheDocument();
    const tabbable = screen.getByRole('grid').querySelector<HTMLButtonElement>('button[tabindex="0"]');
    expect(tabbable).not.toBeNull();
    expect(tabbable).not.toBeDisabled();
    expect(tabbable).toHaveAttribute('data-iso', '2026-11-15');
  });

  it('does not steal focus from prev/next month buttons and omits rtl:rotate-180 double-flip', async () => {
    render(<WdsProvider lang="en"><DatePicker aria-label="Date" defaultValue="2026-11-16" /></WdsProvider>);
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    const nextBtn = screen.getByRole('button', { name: 'Next month' });
    expect(nextBtn.querySelector('svg')).not.toHaveClass('rtl:rotate-180');
    await userEvent.click(nextBtn);
    expect(screen.getByRole('heading', { name: /December 2026/ })).toBeInTheDocument();
    expect(nextBtn).toHaveFocus();
  });

  it('syncs external value changes and resets invalid text when picking the same date from the calendar', async () => {
    const { rerender } = render(<WdsProvider lang="en"><Calendar value="2026-11-16" onSelect={() => {}} /></WdsProvider>);
    expect(screen.getByRole('heading', { name: /November 2026/ })).toBeInTheDocument();
    rerender(<WdsProvider lang="en"><Calendar value="2026-08-10" onSelect={() => {}} /></WdsProvider>);
    expect(screen.getByRole('heading', { name: /August 2026/ })).toBeInTheDocument();

    const { unmount } = render(<WdsProvider lang="en"><DatePicker aria-label="Picked" defaultValue="2026-11-16" /></WdsProvider>);
    const input = screen.getByRole('textbox', { name: 'Picked' });
    await userEvent.clear(input);
    await userEvent.type(input, '99/99/2026');
    await userEvent.tab();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open calendar' }));
    await userEvent.click(screen.getByRole('button', { name: /16 November 2026/ }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(input).toHaveValue('16/11/2026');
    unmount();
  });

  it('rejects junk characters in parseInput', () => {
    expect(parseInput('abc16/11/2569xyz')).toBeNull();
    expect(parseInput('16/11/2569abc')).toBeNull();
    expect(parseInput('16.11.2026')).toBe('2026-11-16');
  });

  it('DateRangePicker wires Field context, name hidden inputs, error describedBy, and passes axe', async () => {
    const { container } = render(
      <WdsProvider lang="en">
        <Field label="Period" required error="Invalid period">
          <DateRangePicker name="period" defaultValue={{ start: '2026-11-01', end: '2026-11-10' }} />
        </Field>
      </WdsProvider>,
    );
    const startInput = screen.getByRole('textbox', { name: 'Start date' });
    expect(startInput).toBeRequired();
    expect(startInput).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('input[type="hidden"][name="period-start"]')).toHaveValue('2026-11-01');
    expect(container.querySelector('input[type="hidden"][name="period-end"]')).toHaveValue('2026-11-10');
    await expectNoAxeViolations(container);
  });
});

describe('Textarea & Select focus/disabled/a11y fixes', () => {
  it('Textarea uses wds-focus-ring, disabled classes, merges aria-describedby, and announces only on 80/90/100% thresholds', async () => {
    render(
      <WdsProvider lang="en">
        <span id="extra-desc">Extra</span>
        <Field label="Notes">
          <Textarea maxLength={10} showCount aria-describedby="extra-desc" />
        </Field>
      </WdsProvider>,
    );
    const ta = screen.getByLabelText('Notes');
    expect(ta.className).toContain('wds-focus-ring');
    expect(ta.className).not.toContain('outline-none');
    expect(ta.className).toContain('disabled:bg-disabled-background');
    expect(ta).toHaveAccessibleDescription(/Extra/);
    expect(ta).toHaveAccessibleDescription(/0\/10 characters/);

    const live = ta.parentElement!.querySelector('[aria-live="polite"]')!;
    await userEvent.type(ta, '1234567');
    expect(live).toHaveTextContent('');
    await userEvent.type(ta, '8'); // 80% threshold
    expect(live).toHaveTextContent('2 characters left');
    await userEvent.type(ta, '9'); // 90% threshold
    expect(live).toHaveTextContent('1 characters left');
    await userEvent.type(ta, '0'); // 100% threshold
    expect(live).toHaveTextContent('0 characters left');
  });

  it('Radix Select trigger includes disabled styling tokens', () => {
    render(<Field label="City" disabled><Select options={[{ value: 'bkk', label: 'Bangkok' }]} /></Field>);
    const trigger = screen.getByRole('combobox', { name: 'City' });
    expect(trigger).toBeDisabled();
    expect(trigger.className).toContain('disabled:bg-disabled-background');
    expect(trigger.className).toContain('data-[disabled]:bg-disabled-background');
  });
});

describe('Pagination & Toast token and timer fixes', () => {
  afterEach(() => {
    vi.useFakeTimers();
    act(() => {
      dismissToast();
      vi.advanceTimersByTime(250);
    });
    vi.useRealTimers();
  });

  it('Pagination avoids dead w-20 class and omits empty summary <p>', () => {
    const { container } = render(
      <WdsProvider lang="en">
        <Pagination page={1} pageCount={3} onPageChange={() => {}} pageSizeOptions={[10, 20]} pageSize={10} onPageSizeChange={() => {}} />
      </WdsProvider>,
    );
    expect(container.querySelector('p')).toBeNull();
    const select = screen.getByRole('combobox', { name: 'Rows per page' });
    expect(select.className).not.toContain('w-20');
    expect(select.className).toContain('min-w-control-lg');
  });

  it('Toast uses token icon classes, vertical swipe classes for center positions, and isolates per-id dismissal timers', async () => {
    vi.useFakeTimers();
    render(<Toaster position="top-center" />);
    let t1!: ReturnType<typeof toast>;
    let t2!: ReturnType<typeof toast>;
    act(() => {
      t1 = toast({ tone: 'success', title: 'First toast' });
      t2 = toast({ tone: 'info', title: 'Second toast' });
    });
    const firstEl = screen.getByText('First toast').closest('li')!;
    expect(firstEl.className).not.toContain('size-5');
    expect(firstEl.className).not.toContain('mt-0.5');
    expect(firstEl.className).toContain('translate-y-(--radix-toast-swipe-move-y)');

    // Dismiss t1 at t=0, dismiss t2 at t=150ms; at t=210ms t1 should be gone while t2 is still finishing exit.
    act(() => t1.dismiss());
    act(() => vi.advanceTimersByTime(150));
    act(() => t2.dismiss());
    act(() => vi.advanceTimersByTime(60));
    expect(screen.queryByText('First toast')).toBeNull();
    // Flush t2 timer
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText('Second toast')).toBeNull();
    vi.useRealTimers();
  });

  it('Toaster has no axe violations', async () => {
    const { container } = render(<Toaster />);
    act(() => { toast({ tone: 'success', title: 'Saved' }); });
    await expectNoAxeViolations(container);
  });
});

describe('Combobox fixes', () => {
  const spacedOptions = [
    { value: 'New York', label: 'New York' },
    { value: 'San Francisco', label: 'San Francisco' },
  ];

  it('uses valid index-based option IDs, preserves selected label on click, reverts on Escape, and has no whitespace in IDs', async () => {
    render(<WdsProvider lang="en"><Combobox aria-label="City" size="sm" options={spacedOptions} defaultValue="New York" /></WdsProvider>);
    const input = screen.getByRole('combobox', { name: 'City' });
    expect(input).toHaveValue('New York');
    expect(input.parentElement?.className).toContain('min-h-control-sm');

    await userEvent.click(input);
    expect(input).toHaveValue('New York'); // not blanked out on click
    const activeId = input.getAttribute('aria-activedescendant')!;
    expect(activeId).not.toMatch(/\s/);
    expect(document.getElementById(activeId)).toHaveTextContent('New York');

    await userEvent.clear(input);
    await userEvent.type(input, 'San');
    await userEvent.keyboard('{Escape}');
    expect(input).toHaveValue('New York'); // reverted cleanly
  });
});

describe('CommandPalette fixes', () => {
  const items: CommandPaletteItem[] = [
    { id: '1', label: 'Alpha' },
    { id: '2', label: 'Beta' },
  ];

  it('resets query on Ctrl+K toggle close, guards aria-controls when empty, ignores Alt+K, and announces result count', async () => {
    function Demo() {
      const [open, setOpen] = useState(true);
      return <WdsProvider lang="en"><CommandPalette open={open} onOpenChange={setOpen} items={items} onSelect={() => {}} /></WdsProvider>;
    }
    render(<Demo />);
    const input = screen.getByRole('combobox', { name: 'Search' });
    expect(input).not.toHaveAttribute('aria-controls');

    await userEvent.type(input, 'a');
    expect(input).toHaveAttribute('aria-controls');
    expect(screen.getByRole('status')).toHaveTextContent('2 results');

    // Alt+Ctrl+K should NOT toggle
    await userEvent.keyboard('{Control>}{Alt>}k{/Alt}{/Control}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Ctrl+K closes and resets query
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.getByRole('combobox', { name: 'Search' })).toHaveValue('');
  });
});

describe('DataTable fixes', () => {
  interface Row { id: string; name: string }
  const cols: ColumnDef<Row, unknown>[] = [{ accessorKey: 'name', header: 'Name' }];
  const rows: Row[] = [{ id: '1', name: 'A' }, { id: '2', name: 'B' }, { id: '3', name: 'C' }];

  it('syncs dynamic pageSize, filters deleted rows from selectedCount, and passes axe when selectable', async () => {
    const { container, rerender } = render(
      <WdsProvider lang="en">
        <DataTable caption="Items" data={rows} columns={cols} getRowId={(r) => r.id} pageSize={1} selectable />
      </WdsProvider>,
    );
    expect(screen.getAllByRole('row')).toHaveLength(2); // header + 1 row
    rerender(
      <WdsProvider lang="en">
        <DataTable caption="Items" data={rows} columns={cols} getRowId={(r) => r.id} pageSize={2} selectable />
      </WdsProvider>,
    );
    expect(screen.getAllByRole('row')).toHaveLength(3); // header + 2 rows

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
    expect(screen.getByRole('status')).toHaveTextContent('1 rows selected');

    // Remove selected row from data -> selectedCount should drop to 0
    rerender(
      <WdsProvider lang="en">
        <DataTable caption="Items" data={rows.slice(1)} columns={cols} getRowId={(r) => r.id} pageSize={2} selectable />
      </WdsProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('');
    await expectNoAxeViolations(container);
  });
});

describe('Slider, Checkbox, RadioGroup & Switch fixes', () => {
  it('uncontrolled Slider updates showValue and labels thumbs via aria-labelledby for JSX labels', async () => {
    const { container } = render(<Slider label={<strong>Volume</strong>} defaultValue={[25]} showValue formatValue={(n) => `${n}%`} />);
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    expect(screen.getByText('25%')).toBeInTheDocument();
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByText('26%')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('Checkbox renders MinusIcon for uncontrolled indeterminate and applies disabled label styling across Checkbox/Radio/Switch', () => {
    render(
      <div>
        <Checkbox label="Indet" defaultChecked="indeterminate" />
        <Checkbox label="Disabled box" disabled />
        <RadioGroup legend="Plan" disabled>
          <Radio value="a" label="Disabled radio" />
        </RadioGroup>
        <Switch label="Disabled switch" disabled />
      </div>,
    );
    expect(screen.getByRole('checkbox', { name: 'Indet' }).querySelector('[data-icon="minus"]')).not.toBeNull();
    expect(screen.getByText('Disabled box')).toHaveClass('text-disabled-foreground', 'cursor-not-allowed');
    expect(screen.getByText('Disabled radio')).toHaveClass('text-disabled-foreground', 'cursor-not-allowed');
    expect(screen.getByText('Disabled switch')).toHaveClass('text-disabled-foreground', 'cursor-not-allowed');
  });
});

describe('Navigation, ListItem & SidebarFrame fixes', () => {
  it('ListItem fires onClick with href and disables keyboard activation/styles on disabled links', async () => {
    const onNav = vi.fn();
    const onDisabled = vi.fn();
    render(
      <List>
        <ListItem title="Active" href="#active" onClick={onNav} />
        <ListItem title="Blocked" href="#blocked" disabled onClick={onDisabled} />
      </List>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Active' }));
    expect(onNav).toHaveBeenCalledOnce();
    const blocked = screen.getByRole('link', { name: 'Blocked' });
    expect(blocked).toHaveAttribute('tabindex', '-1');
    expect(screen.getByText('Blocked')).toHaveClass('text-disabled-foreground');
  });

  it('Navigation mobile drawer closes when an item is clicked', async () => {
    render(<WdsProvider lang="en"><Navigation brand="App" collapse="always" items={[{ label: 'Home', href: '#home', current: true }]} /></WdsProvider>);
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const drawer = await screen.findByRole('dialog', { name: 'Main navigation' });
    await userEvent.click(within(drawer).getByRole('link', { name: 'Home' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('SidebarFrame resets drawer state when resizing from mobile to desktop and back', async () => {
    const realMatchMedia = window.matchMedia;
    let desktop = false;
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      matches: desktop && query.includes('min-width'),
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;

    try {
      render(
        <SidebarFrame sidebar={<Sidebar><SidebarGroup><SidebarItem label="Home" href="#h" icon={<svg />} /></SidebarGroup></Sidebar>}>
          <SidebarInset><SidebarInsetHeader title="Home" /></SidebarInset>
        </SidebarFrame>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'เปิดเมนู' }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();

      // Widen to desktop
      act(() => { desktop = true; listeners.forEach((l) => l()); });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      // Narrow back to mobile: drawer must stay closed
      act(() => { desktop = false; listeners.forEach((l) => l()); });
      expect(screen.queryByRole('dialog')).toBeNull();
    } finally {
      window.matchMedia = realMatchMedia;
    }
  });
});

describe('ActionMenu, DropdownMenu, Popover & Drawer fixes', () => {
  it('ActionMenu item clicks do not bubble to parent row and passes axe', async () => {
    const onRow = vi.fn();
    const onEdit = vi.fn();
    const { baseElement } = render(
      <div onClick={onRow}>
        <ActionMenu label="Row actions" items={[{ label: 'Edit', onSelect: onEdit }]} />
      </div>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Row actions' }));
    await expectNoAxeViolations(baseElement);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onRow).not.toHaveBeenCalled();
  });

  it('DropdownMenu marks shortcut aria-hidden and passes axe', async () => {
    const { baseElement } = render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button>Menu</Button></DropdownMenuTrigger>
        <DropdownMenuContent><DropdownMenuItem shortcut="Ctrl+D">Duplicate</DropdownMenuItem></DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(await screen.findByRole('menuitem', { name: 'Duplicate' })).toBeInTheDocument();
    expect(screen.getByText('Ctrl+D')).toHaveAttribute('aria-hidden', 'true');
    await expectNoAxeViolations(baseElement);
  });

  it('Popover and Drawer (with hideCloseButton and RTL slide classes) pass axe', async () => {
    const { baseElement, unmount } = render(
      <Popover defaultOpen>
        <PopoverTrigger asChild><Button>Info</Button></PopoverTrigger>
        <PopoverContent aria-label="Details">Popover body</PopoverContent>
      </Popover>,
    );
    expect(await screen.findByRole('dialog', { name: 'Details' })).toBeInTheDocument();
    await expectNoAxeViolations(baseElement);
    unmount();

    const { baseElement: drawerBase } = render(
      <Drawer defaultOpen>
        <DrawerTrigger asChild><Button>Open</Button></DrawerTrigger>
        <DrawerContent side="left" hideCloseButton aria-describedby={undefined}><DrawerTitle>Panel</DrawerTitle></DrawerContent>
      </Drawer>,
    );
    expect(await screen.findByRole('dialog', { name: 'Panel' })).toBeInTheDocument();
    const drawer = document.querySelector('[data-slot="drawer"]')!;
    expect(drawer.className).toContain('rtl:wds-anim-slide-right');
    expect(within(drawer as HTMLElement).queryByRole('button', { name: 'ปิด' })).toBeNull();
    await expectNoAxeViolations(drawerBase);
  });
});

describe('FileDropzone fixes', () => {
  it('formats 0 bytes as 0 KB, avoids duplicate labels inside Field, ignores child dragleave, and allows re-selecting same file', async () => {
    expect(formatFileSize(0, 'en-GB')).toBe('0 KB');
    const onFileChange = vi.fn();
    const { container } = render(
      <Field label="Receipt">
        <FileDropzone file={null} onFileChange={onFileChange} />
      </Field>,
    );
    expect(container.querySelectorAll('label')).toHaveLength(1);
    const zone = container.querySelector('[data-slot="file-dropzone"]')!;
    const innerSpan = zone.querySelector('span')!;
    fireEvent.dragOver(zone, { dataTransfer: { files: [] } });
    expect(zone).toHaveAttribute('data-dragging', 'true');
    // Leaving into a child element must not clear dragging
    fireEvent(zone, new MouseEvent('dragleave', { bubbles: true, relatedTarget: innerSpan }));
    expect(zone).toHaveAttribute('data-dragging', 'true');
    // Leaving outside clears dragging
    fireEvent(zone, new MouseEvent('dragleave', { bubbles: true, relatedTarget: document.body }));
    expect(zone).not.toHaveAttribute('data-dragging');

    const input = screen.getByLabelText('Receipt') as HTMLInputElement;
    const f = new File(['a'], 'a.pdf', { type: 'application/pdf' });
    await userEvent.upload(input, f);
    expect(input.value).toBe('');
    await userEvent.upload(input, f);
    expect(onFileChange).toHaveBeenCalledTimes(2);
  });
});

describe('Chart, Progress, UsageMeter, Tooltip, Button, Tag, Table & SignedAmount fixes', () => {
  it('Chart wires figure aria-labelledby, handles missing values & empty data, and passes axe', async () => {
    const { container, rerender } = render(
      <WdsProvider lang="en">
        <Chart title="Revenue" data={[{ m: 'Jan', rev: 10 }, { m: 'Feb' }]} xKey="m" series={[{ key: 'rev', label: 'Rev' }]} />
      </WdsProvider>,
    );
    expect(container.querySelector('figure')).toHaveAttribute('aria-labelledby');
    await userEvent.click(screen.getByRole('button', { name: 'View as table' }));
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('NaN')).toBeNull();
    await expectNoAxeViolations(container);

    rerender(<WdsProvider lang="en"><Chart title="Empty" data={[]} xKey="m" series={[{ key: 'rev', label: 'Rev' }]} /></WdsProvider>);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('Progress & UsageMeter safely clamp max <= 0 and values out of bounds', () => {
    render(
      <WdsProvider lang="en">
        <Progress label="ZeroMax" value={10} max={0} />
        <UsageMeter label="ZeroBudget" value={10} max={0} />
      </WdsProvider>,
    );
    expect(screen.getByRole('progressbar', { name: 'ZeroMax' })).toHaveAttribute('aria-valuetext', '10%');
    expect(screen.getByRole('progressbar', { name: 'ZeroBudget' })).toHaveAttribute('aria-valuetext', '0%');
  });

  it('Button forwards disabled in asChild and keeps loading status inside a single button element', () => {
    const { container } = render(
      <WdsProvider lang="en">
        <Button asChild disabled><a href="/x">Link</a></Button>
        <div data-testid="wrap"><Button loading>Save</Button></div>
      </WdsProvider>,
    );
    expect(screen.getByRole('link', { name: 'Link' })).toHaveAttribute('aria-disabled', 'true');
    const wrap = screen.getByTestId('wrap');
    expect(wrap.children).toHaveLength(1);
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(within(btn).getByRole('status')).toHaveTextContent('Loading…');
    expect(container).toBeTruthy();
  });

  it('Tag falls back to localized close label for non-string children; Table wrapper is keyboard-focusable; Tooltip & SignedAmount pass axe', async () => {
    const { container } = render(
      <WdsProvider lang="en" currency="THB">
        <Tag onRemove={() => {}}><span>Chip</span></Tag>
        <Tooltip content="Hint" open><Button>Trigger</Button></Tooltip>
        <Table caption="Amounts">
          <TableHeader><TableRow><TableHead>Amount</TableHead></TableRow></TableHeader>
          <TableBody><TableRow><TableCell><SignedAmount amount={-42} /></TableCell></TableRow></TableBody>
        </Table>
      </WdsProvider>,
    );
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Hint');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="table-container"]')).toHaveAttribute('tabindex', '0');
    await expectNoAxeViolations(container);
  });
});
