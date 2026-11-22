import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ChevronRightIcon } from '@pongpakbn/icons';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table.js';
import { Pagination } from './pagination.js';
import { IconButton } from './icon-button.js';
import { SignedAmount } from './signed-amount.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Batch 7',
  parameters: { layout: 'padded' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const rows = [
  { id: '1', date: '15 ก.ย. 2569', dateEn: '15 Sep 2026', to: 'ร้านกาแฟ', toEn: 'Coffee shop', amount: 120, cancelled: false },
  { id: '2', date: '14 ก.ย. 2569', dateEn: '14 Sep 2026', to: 'ค่าไฟ', toEn: 'Electricity', amount: 1840.5, cancelled: false },
  { id: '3', date: '12 ก.ย. 2569', dateEn: '12 Sep 2026', to: 'ซื้อของออนไลน์', toEn: 'Online order', amount: 590, cancelled: true },
];

export const TablePrimitives: Story = {
  render: function Render() {
    const t = useT();
    const [last, setLast] = useState('');
    return (
      <div className="flex max-w-2xl flex-col gap-stack-sm">
        <div className="overflow-hidden rounded-container-sm border border-border-subtle">
          <Table caption={t('รายการรายจ่าย', 'Expenses')}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('วันที่', 'Date')}</TableHead>
                <TableHead>{t('ไปยัง', 'To')}</TableHead>
                <TableHead className="text-end">{t('จำนวนเงิน', 'Amount')}</TableHead>
                <TableHead className="w-12"><span className="sr-only">{t('รายละเอียด', 'Details')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id} onClick={() => setLast(r.id)} className="cursor-pointer">
                  <TableCell className="whitespace-nowrap text-text-secondary">{t(r.date, r.dateEn)}</TableCell>
                  <TableCell className="font-medium">{t(r.to, r.toEn)}</TableCell>
                  <TableCell className={r.cancelled ? 'text-end tabular-nums line-through' : 'text-end tabular-nums'}><SignedAmount amount={r.amount} sign="-" colored /></TableCell>
                  <TableCell className="text-end">
                    <IconButton
                      variant="ghost"
                      size="sm"
                      label={t(`ดูรายละเอียด ${r.to}`, `View ${r.toEn}`)}
                      icon={<ChevronRightIcon />}
                      onClick={(e) => { e.stopPropagation(); setLast(r.id); }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-caption text-text-secondary">{last && `row ${last}`}</p>
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole('columnheader')).toHaveLength(4);
    // The row is clickable for pointer users; the button inside is the keyboard path.
    await userEvent.click(canvas.getAllByRole('row')[2]!);
    await expect(canvas.getByText('row 2')).toBeInTheDocument();
  },
};

export const PaginationWithPageSize: Story = {
  render: function Render() {
    const t = useT();
    const [page, setPage] = useState(2);
    const [size, setSize] = useState(20);
    const total = 134;
    const pageCount = Math.ceil(total / size);
    const from = (page - 1) * size + 1;
    const to = Math.min(page * size, total);
    return (
      <div className="max-w-2xl rounded-container-sm border border-border-subtle p-inset-md">
        <Pagination
          page={page}
          pageCount={pageCount}
          onPageChange={setPage}
          summary={t(`${from}–${to} จาก ${total}`, `${from}–${to} of ${total}`)}
          pageSizeOptions={[10, 20, 50]}
          pageSize={size}
          onPageSizeChange={(n) => { setSize(n); setPage(1); }}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent, globals }) => {
    const en = globals.locale === 'en';
    await userEvent.click(canvas.getByRole('button', { name: en ? 'Next page' : 'หน้าถัดไป' }));
    await expect(canvas.getByText(en ? 'Page 3 of 7' : 'หน้า 3 จาก 7')).toBeInTheDocument();
  },
};

export const PaginationEdges: Story = {
  render: function Render() {
    const t = useT();
    return (
      <div className="flex max-w-2xl flex-col gap-stack-lg">
        <Pagination aria-label={t('หน้าแรก', 'First page example')} page={1} pageCount={5} onPageChange={() => {}} summary="1–20 / 94" />
        <Pagination aria-label={t('หน้าสุดท้าย', 'Last page example')} page={5} pageCount={5} onPageChange={() => {}} summary="81–94 / 94" />
      </div>
    );
  },
};
