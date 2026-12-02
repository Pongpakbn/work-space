import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ChevronRightIcon } from '@pongpakbn/icons';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table.js';
import { IconButton } from './icon-button.js';
import { Badge } from './badge.js';
import { SignedAmount } from './signed-amount.js';
import { useOrders } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Data display/Table',
  component: Table,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Token-styled semantic \`<table>\` parts (**Table**, **TableHeader**, **TableBody**, **TableRow**, **TableHead**, **TableCell**) for lists that need their own row and cell markup: row click, per-row state, custom cells, a bespoke phone layout.

**Use** these when DataTable does not fit. For sorting, selection, pagination and the built-in phone layout use **DataTable** instead.

**Accessibility:** \`caption\` is required (visible with \`captionVisible\`, otherwise visually hidden but still read). \`TableHead\` defaults to \`scope="col"\`. A clickable row is a convenience for pointer users only: also give the row a real control (a link or button in a cell), which is the keyboard path.

**Tokens:** \`table.*\` (header, row, border, hover).

**Products may** compose any cells and layouts. **Products may not** drop the caption, or make a row clickable without a control inside it.

**References:** WAI-ARIA APG [Table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/) · WAI [Tables tutorial](https://www.w3.org/WAI/tutorials/tables/) · Contract: \`docs/architecture/05 §Table\``,
      },
    },
  },
} satisfies Meta<typeof Table>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ClickableRows: Story = {
  args: { caption: '' },
  render: function Render() {
    const t = useT();
    const [last, setLast] = useState('');
    return (
      <div className="flex max-w-2xl flex-col gap-stack-sm">
        <div className="overflow-hidden rounded-container-sm border border-border-subtle">
          <Table caption={t('คำสั่งซื้อล่าสุด', 'Recent orders')}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('วันที่', 'Date')}</TableHead>
                <TableHead>{t('ลูกค้า', 'Customer')}</TableHead>
                <TableHead>{t('สถานะ', 'Status')}</TableHead>
                <TableHead className="text-end">{t('ยอด', 'Amount')}</TableHead>
                <TableHead className="w-12"><span className="sr-only">{t('รายละเอียด', 'Details')}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {useOrders().map((o) => (
                <TableRow key={o.id} onClick={() => setLast(o.id)} className="cursor-pointer">
                  <TableCell className="whitespace-nowrap text-text-secondary">{o.date}</TableCell>
                  <TableCell className="font-medium">{o.customer}</TableCell>
                  <TableCell><Badge tone={o.status === 'refunded' ? 'warning' : 'success'}>{o.statusLabel}</Badge></TableCell>
                  <TableCell className="text-end tabular-nums"><SignedAmount amount={o.amount} currency="THB" sign={o.status === 'refunded' ? '-' : 'none'} /></TableCell>
                  <TableCell className="text-end">
                    <IconButton
                      variant="ghost"
                      size="sm"
                      label={t(`ดูคำสั่งซื้อ ${o.id}`, `View order ${o.id}`)}
                      icon={<ChevronRightIcon />}
                      onClick={(e) => { e.stopPropagation(); setLast(o.id); }}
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
    await expect(canvas.getAllByRole('columnheader')).toHaveLength(5);
    // The row is clickable for pointer users; the button inside is the keyboard path.
    await userEvent.click(canvas.getAllByRole('row')[2]!);
    await expect(canvas.getByText('row A-1041')).toBeInTheDocument();
  },
};
