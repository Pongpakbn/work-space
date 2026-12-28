import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import type { ColumnDef } from '@tanstack/react-table';
import { Stack, Inline, Grid, Container } from './layout.js';
import { Combobox } from './combobox.js';
import { Chart } from './chart.js';
import { DataTable } from './data-table.js';
import { DatePicker, DateRangePicker } from './date-picker.js';
import { Stepper } from './stepper.js';
import { formatInput, parseInput, addMonths, monthTitle } from './date-utils.js';
import { WdsProvider } from '../i18n/provider.js';
import { expectNoAxeViolations } from '../test/axe.js';

describe('layout primitives', () => {
  it('map gap tokens to utilities, render server-side, and support `as`', () => {
    const html = renderToString(<Stack gap="lg" as="section"><Inline gap="xs" justify="between">x</Inline><Grid columns={2} gap="sm">y</Grid><Container width="prose">z</Container></Stack>);
    expect(html).toContain('<section');
    expect(html).toContain('gap-stack-lg');
    expect(html).toContain('gap-inline-xs');
    expect(html).toContain('sm:grid-cols-2');
    expect(html).toContain('max-w-prose');
  });
});

const fruits = [
  { value: 'apple', label: 'แอปเปิล' },
  { value: 'banana', label: 'กล้วย', description: 'ผลไม้เหลือง' },
  { value: 'cherry', label: 'เชอร์รี', disabled: true },
  { value: 'mango', label: 'มะม่วง' },
];

describe('Combobox', () => {
  it('filters Thai text, selects with keyboard, skips disabled options', async () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="ผลไม้" options={fruits} onValueChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'ผลไม้' });
    await userEvent.click(input);
    expect(screen.getAllByRole('option')).toHaveLength(4);
    await userEvent.type(input, 'ม่ว');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('mango');
    expect(input).toHaveValue('มะม่วง');
  });

  it('searches descriptions; arrows skip disabled; shows empty text', async () => {
    render(<Combobox aria-label="f" options={fruits} />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const activeId = input.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    expect(document.getElementById(activeId!)).toHaveTextContent('มะม่วง');
    await userEvent.type(input, 'เหลือง');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['กล้วยผลไม้เหลือง']);
    await userEvent.clear(input);
    await userEvent.type(input, 'zzz');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getAllByText('ไม่พบผลลัพธ์').length).toBeGreaterThan(0);
  });

  it('multiple: chips, backspace removes the last, remove button works', async () => {
    function Demo() {
      const [v, setV] = useState<string[]>(['apple']);
      return <Combobox multiple aria-label="f" options={fruits} value={v} onValueChange={setV} />;
    }
    render(<Demo />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name: /กล้วย/ }));
    expect(screen.getByRole('button', { name: 'ลบ กล้วย' })).toBeInTheDocument();
    await userEvent.type(input, '{Backspace}');
    expect(screen.queryByRole('button', { name: 'ลบ กล้วย' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'ลบ แอปเปิล' }));
    expect(screen.queryByRole('button', { name: 'ลบ แอปเปิล' })).toBeNull();
  });

  it('server mode: calls onSearch and does not filter locally', async () => {
    const onSearch = vi.fn();
    render(<Combobox aria-label="f" options={fruits} onSearch={onSearch} />);
    await userEvent.type(screen.getByRole('combobox'), 'zz');
    expect(onSearch).toHaveBeenLastCalledWith('zz');
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  it('has no axe violations when open', async () => {
    const { baseElement } = render(<Combobox aria-label="ผลไม้" options={fruits} />);
    await userEvent.click(screen.getByRole('combobox'));
    await expectNoAxeViolations(baseElement);
  });
});

describe('Chart', () => {
  const data = [{ d: 'จ.', a: 1, b: 2 }, { d: 'อ.', a: 3, b: 4 }];
  it('is aria-hidden as a drawing, and the table view exposes the same data', async () => {
    const { container } = render(<Chart title="ยอดขาย" data={data} xKey="d" series={[{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]} formatValue={(n) => `${n} บาท`} />);
    expect(screen.getByTestId('chart-plot')).toHaveAttribute('aria-hidden', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'ดูเป็นตาราง' }));
    const table = screen.getByRole('table', { name: 'ยอดขาย' });
    expect(within(table).getByRole('rowheader', { name: 'อ.' })).toBeInTheDocument();
    expect(within(table).getByText('4 บาท')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ดูเป็นกราฟ' })).not.toHaveAttribute('aria-pressed');
    await expectNoAxeViolations(container);
  });

  it('draws at most 6 series and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const series = Array.from({ length: 8 }, (_, i) => ({ key: `s${i}`, label: `S${i}` }));
    render(<Chart title="t" data={[{ d: 'x', ...Object.fromEntries(series.map((s) => [s.key, 1])) }]} xKey="d" series={series} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

interface Row { id: string; name: string; amount: number }
const rows: Row[] = [
  { id: 'a', name: 'Charlie', amount: 30 },
  { id: 'b', name: 'Alice', amount: 10 },
  { id: 'c', name: 'Bob', amount: 20 },
];
const cols: ColumnDef<Row, any>[] = [
  { accessorKey: 'name', header: 'ชื่อ' },
  { accessorKey: 'amount', header: 'จำนวน', meta: { numeric: true } },
];

describe('DataTable', () => {
  it('renders a captioned table, sorts with aria-sort', async () => {
    const { container } = render(<DataTable caption="รายการ" data={rows} columns={cols} getRowId={(r) => r.id} />);
    expect(screen.getByRole('table', { name: 'รายการ' })).toBeInTheDocument();
    const nameHeader = screen.getByRole('columnheader', { name: /ชื่อ/ });
    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    await userEvent.click(screen.getByRole('button', { name: 'เรียงตาม ชื่อ' }));
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    const names = screen.getAllByRole('row').slice(1).map((r) => r.querySelector("th,td")!.textContent);
    expect(names).toEqual(['Alice', 'Bob', 'Charlie']);
    await userEvent.click(screen.getByRole('button', { name: 'เรียงตาม ชื่อ' }));
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    await expectNoAxeViolations(container);
  });

  it('selection: select all + single, announces count, reports ids', async () => {
    const onIds = vi.fn();
    render(<DataTable caption="c" data={rows} columns={cols} getRowId={(r) => r.id} getRowLabel={(r) => r.name} selectable onSelectedIdsChange={onIds} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'เลือกแถว Alice' }));
    expect(onIds).toHaveBeenLastCalledWith(['b']);
    expect(screen.getByRole('status')).toHaveTextContent('เลือกแล้ว 1 แถว');
    expect(screen.getByRole('checkbox', { name: 'เลือกทุกแถว' })).toHaveAttribute('aria-checked', 'mixed');
    await userEvent.click(screen.getByRole('checkbox', { name: 'เลือกทุกแถว' }));
    expect(onIds.mock.lastCall![0]).toHaveLength(3);
  });

  it('paginates', async () => {
    render(<DataTable caption="c" data={rows} columns={cols} getRowId={(r) => r.id} pageSize={2} sortable={false} />);
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getByText('หน้า 1 จาก 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'หน้าถัดไป' }));
    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'หน้าถัดไป' })).toBeDisabled();
  });

  it('phones: a list with the title and row actions on one line, and labelled details', async () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    try {
      const withActions: ColumnDef<Row, any>[] = [...cols, { id: 'actions', header: 'จัดการ', enableSorting: false, meta: { rowActions: true }, cell: ({ row }) => <button type="button">{`แก้ไข ${row.original.name}`}</button> }];
      const { container } = render(<DataTable caption="รายการ" data={rows} columns={withActions} getRowId={(r) => r.id} />);
      const first = screen.getAllByRole('listitem')[0]!;
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.getByText('Charlie').parentElement).toContainElement(screen.getByRole('button', { name: 'แก้ไข Charlie' }));
      expect(first).toHaveTextContent('จำนวน30');
      expect(first).not.toHaveTextContent('จัดการ');
      await expectNoAxeViolations(container);
    } finally {
      window.matchMedia = original;
    }
  });

  it('shows an empty state with no rows', () => {
    render(<DataTable caption="c" data={[]} columns={cols} getRowId={(r) => r.id} />);
    expect(screen.getByText('ไม่มีข้อมูล')).toBeInTheDocument();
  });
});

describe('date utils', () => {
  it('formats พ.ศ. for Thai and ค.ศ. for English; parses both, Thai digits, rejects bad dates', () => {
    expect(formatInput('2026-11-16', 'th')).toBe('16/11/2569');
    expect(formatInput('2026-11-16', 'en')).toBe('16/11/2026');
    expect(parseInput('16/11/2569')).toBe('2026-11-16');
    expect(parseInput('16-11-2026')).toBe('2026-11-16');
    expect(parseInput('๑๖/๑๑/๒๕๖๙')).toBe('2026-11-16');
    expect(parseInput('31/02/2569')).toBeNull();
    expect(parseInput('16/11/69')).toBeNull();
    expect(parseInput('abc')).toBeNull();
  });
  it('month arithmetic clamps the day; Thai month title uses the Buddhist year', () => {
    expect(addMonths({ y: 2026, m: 1, d: 31 }, 1)).toEqual({ y: 2026, m: 2, d: 28 });
    expect(addMonths({ y: 2026, m: 1, d: 15 }, -2)).toEqual({ y: 2025, m: 11, d: 15 });
    expect(monthTitle({ y: 2026, m: 11, d: 1 }, 'th')).toContain('2569');
    expect(monthTitle({ y: 2026, m: 11, d: 1 }, 'en')).toContain('2026');
  });
});

describe('DatePicker', () => {
  it('typing a พ.ศ. date commits an ISO value on blur; invalid input shows an error', async () => {
    const onChange = vi.fn();
    render(<DatePicker aria-label="วันที่" onValueChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'วันที่' });
    await userEvent.type(input, '16/11/2569');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith('2026-11-16');
    await userEvent.clear(input);
    await userEvent.type(input, '99/99/2569');
    await userEvent.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('วันที่ไม่ถูกต้อง');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('calendar: opens, shows พ.ศ. month, keyboard navigates and selects, respects min', async () => {
    const onChange = vi.fn();
    render(<DatePicker aria-label="วันที่" defaultValue="2026-11-16" min="2026-11-10" onValueChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'เปิดปฏิทิน' }));
    expect(screen.getByRole('heading', { name: /2569/ })).toBeInTheDocument();
    const grid = screen.getByRole('grid');
    const focused = within(grid).getByRole('button', { name: /วันจันทร์ที่ 16 พฤศจิกายน 2569/ });
    expect(focused).toHaveFocus();
    expect(within(grid).getByRole('button', { name: /ที่ 9 พฤศจิกายน 2569/ })).toBeDisabled();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('2026-11-24');
    expect(screen.queryByRole('grid')).toBeNull();
    expect(screen.getByRole('textbox')).toHaveValue('24/11/2569');
  });

  it('English locale shows ค.ศ. and DD/MM/YYYY', () => {
    render(<WdsProvider lang="en"><DatePicker aria-label="Date" defaultValue="2026-11-16" /></WdsProvider>);
    expect(screen.getByRole('textbox')).toHaveValue('16/11/2026');
  });

  it('has no axe violations (closed and open)', async () => {
    const { baseElement } = render(<DatePicker aria-label="วันที่" defaultValue="2026-11-16" />);
    await expectNoAxeViolations(baseElement);
    await userEvent.click(screen.getByRole('button', { name: 'เปิดปฏิทิน' }));
    await expectNoAxeViolations(baseElement);
  });
});

describe('DateRangePicker', () => {
  it('two clicks pick start then end; reversed typing swaps', async () => {
    const onChange = vi.fn();
    render(<DateRangePicker defaultValue={{ start: '2026-11-10', end: null }} onValueChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'เปิดปฏิทิน' }));
    await userEvent.click(screen.getByRole('button', { name: /ที่ 5 พฤศจิกายน 2569/ }));
    await userEvent.click(screen.getByRole('button', { name: /ที่ 20 พฤศจิกายน 2569/ }));
    expect(onChange).toHaveBeenLastCalledWith({ start: '2026-11-05', end: '2026-11-20' });
    const end = screen.getByRole('textbox', { name: 'วันสิ้นสุด' });
    await userEvent.clear(end);
    await userEvent.type(end, '01/11/2569');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith({ start: '2026-11-01', end: '2026-11-05' });
  });
});

describe('Stepper', () => {
  it('marks the current step and announces status in text', async () => {
    const { container } = render(<Stepper label="ขั้นตอน" current={1} statusText={{ complete: 'เสร็จแล้ว', current: 'ขั้นตอนปัจจุบัน' }} steps={[{ id: 'a', label: 'ข้อมูล' }, { id: 'b', label: 'ที่อยู่' }, { id: 'c', label: 'ยืนยัน' }]} />);
    const items = screen.getAllByRole('listitem');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).toHaveTextContent('เสร็จแล้ว');
    expect(items[1]).toHaveTextContent('ขั้นตอนปัจจุบัน');
    expect(items[2]).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('list', { name: 'ขั้นตอน' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('takes the status words from WdsProvider when statusText is not given', () => {
    render(<WdsProvider lang="en"><Stepper label="Steps" current={1} steps={[{ id: 'a', label: 'Details' }, { id: 'b', label: 'Review' }]} /></WdsProvider>);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('(Completed)');
    expect(items[1]).toHaveTextContent('(Current step)');
  });
});
