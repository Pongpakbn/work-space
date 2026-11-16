import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import type { ColumnDef } from '@tanstack/react-table';
import { Stack, Inline, Grid, Container } from './layout.js';
import { Combobox } from './combobox.js';
import { Chart } from './chart.js';
import { DataTable } from './data-table.js';
import { DatePicker, DateRangePicker, type DateRange } from './date-picker.js';
import { Stepper } from './stepper.js';
import { Card } from './card.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Batch 5',
  parameters: { layout: 'padded' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const LayoutPrimitives: Story = {
  render: () => (
    <Container>
      <Stack gap="lg">
        <Inline gap="sm" justify="between">
          <strong>Stack / Inline / Grid / Container</strong>
          <span>gap เป็น token เท่านั้น</span>
        </Inline>
        <Grid columns={3} gap="md">
          {['A', 'B', 'C'].map((x) => <Card key={x}>{x}</Card>)}
        </Grid>
      </Stack>
    </Container>
  ),
};

function ComboboxDemo() {
  const t = useT();
  const [many, setMany] = useState<string[]>(['bkk']);
  const provinces = [
    { value: 'bkk', label: t('กรุงเทพมหานคร', 'Bangkok') },
    { value: 'cnx', label: t('เชียงใหม่', 'Chiang Mai') },
    { value: 'kkn', label: t('ขอนแก่น', 'Khon Kaen') },
    { value: 'hdy', label: t('หาดใหญ่', 'Hat Yai'), description: t('สงขลา', 'Songkhla') },
    { value: 'pyx', label: t('พัทยา', 'Pattaya'), disabled: true },
  ];
  return (
    <Stack gap="md" className="max-w-prose">
      <Combobox aria-label={t('จังหวัด', 'Province')} options={provinces} />
      <Combobox multiple aria-label={t('หลายจังหวัด', 'Provinces')} options={provinces} value={many} onValueChange={setMany} />
    </Stack>
  );
}
export const ComboboxStory: Story = {
  name: 'Combobox',
  render: () => <ComboboxDemo />,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getAllByRole('combobox')[0]!;
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
  },
};

export const ChartStory: Story = {
  name: 'Chart',
  render: function Render() {
    const t = useT();
    const days = [t('จ.', 'Mon'), t('อ.', 'Tue'), t('พ.', 'Wed'), t('พฤ.', 'Thu'), t('ศ.', 'Fri')];
    const data = days.map((d, i) => ({ d, a: [12, 19, 14, 22, 18][i]!, b: [8, 11, 15, 12, 20][i]! }));
    return (
      <Card className="max-w-content">
        <Chart
          type="bar"
          title={t('ยอดผู้ใช้รายวัน', 'Daily active users')}
          description={t('เปรียบเทียบเว็บกับแอป', 'Web vs app')}
          xKey="d"
          xLabel={t('วัน', 'Day')}
          data={data}
          series={[{ key: 'a', label: t('เว็บ', 'Web') }, { key: 'b', label: t('แอป', 'App') }]}
          formatValue={(n) => `${n}k`}
        />
      </Card>
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: /ดูเป็นตาราง|View as table/ }));
    await expect(c.getByRole('table')).toBeInTheDocument();
  },
};

export const ChartLine: Story = {
  render: function Render() {
    const t = useT();
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.'];
    const data = months.map((m, i) => ({ m, a: [12, 19, 14, 22, 18, 26][i]!, b: [8, 11, 15, 12, 20, 17][i]!, c: [5, 7, 9, 14, 13, 19][i]! }));
    return (
      <Card className="max-w-content">
        <Chart type="line" title={t('ผู้ใช้ใหม่ต่อเดือน', 'New users per month')} xKey="m" data={data} series={[{ key: 'a', label: t('เว็บ', 'Web') }, { key: 'b', label: t('แอป', 'App') }, { key: 'c', label: t('พาร์ตเนอร์', 'Partner') }]} />
      </Card>
    );
  },
};

interface Row { id: string; name: string; owner: string; amount: number }
const rows: Row[] = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, name: `Project ${String.fromCharCode(65 + (i % 26))}${i}`, owner: ['Design', 'Sales', 'Eng'][i % 3]!, amount: ((i * 7919) % 1000) + 50 }));
const columns: ColumnDef<Row, any>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'owner', header: 'Owner' },
  { accessorKey: 'amount', header: 'Amount', meta: { numeric: true }, cell: (c) => c.getValue<number>().toLocaleString() },
];
export const DataTableStory: Story = {
  name: 'DataTable',
  render: () => <DataTable caption="Projects" captionVisible columns={columns} data={rows.slice(0, 12)} getRowId={(r) => r.id} getRowLabel={(r) => r.name} selectable pageSize={5} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: /Sort by Name|เรียงตาม Name/ }));
    await expect(c.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');
  },
};
export const DataTableVirtualized: Story = {
  render: () => <DataTable caption="Projects (virtualized)" columns={columns} data={rows} getRowId={(r) => r.id} virtualize height={320} />,
};

function DateDemo() {
  const t = useT();
  const [d, setD] = useState<string | null>('2026-11-16');
  const [r, setR] = useState<DateRange>({ start: null, end: null });
  return (
    <Stack gap="lg" className="max-w-prose">
      <Stack gap="xs">
        <label className="text-label-md" htmlFor="story-date">{t('วันที่เริ่มงาน', 'Start date')}</label>
        <DatePicker id="story-date" value={d} onValueChange={setD} />
        <code className="text-caption text-text-secondary">value = {String(d)}</code>
      </Stack>
      <DateRangePicker value={r} onValueChange={setR} />
      <code className="text-caption text-text-secondary">{JSON.stringify(r)}</code>
    </Stack>
  );
}
export const DatePickerStory: Story = {
  name: 'DatePicker',
  render: () => <DateDemo />,
  play: async ({ canvasElement }) => {
    await expect((canvasElement.querySelector('#story-date') as HTMLInputElement).value).toMatch(/^16\/11\/(2569|2026)$/);
  },
};

export const StepperStory: Story = {
  name: 'Stepper',
  render: function Render() {
    const t = useT();
    return (
      <Stepper
        label={t('ขั้นตอน', 'Steps')}
        current={1}
        statusText={{ complete: t('เสร็จแล้ว', 'Completed'), current: t('ขั้นตอนปัจจุบัน', 'Current step') }}
        steps={[{ id: 'a', label: t('ข้อมูลทั่วไป', 'Details') }, { id: 'b', label: t('ที่อยู่', 'Address') }, { id: 'c', label: t('ยืนยัน', 'Review') }]}
      />
    );
  },
};
