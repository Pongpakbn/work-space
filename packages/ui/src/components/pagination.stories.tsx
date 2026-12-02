import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Pagination } from './pagination.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Navigation/Pagination',
  component: Pagination,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Previous and next paging with a "page x of y" readout, for lists the product pages itself (server-side or its own state). Optional summary text ("1–20 of 134") and a rows-per-page select sit on the start side. Renders nothing when there is only one page and no page-size choice to offer.

**Use** it under a list or table the product pages. For client-side paging of a **DataTable** use its \`pageSize\` prop instead.

**Accessibility:** a \`<nav>\` landmark (name it with \`aria-label\` when a page has more than one). Previous and Next are real buttons, disabled at the ends, and the current page is announced in text.

**Tokens:** \`action.secondary.*\` (buttons), \`control.*\` (rows-per-page select).

**Products may** add a summary and page sizes. **Products may not** wrap it in their own border; put it inside the list's surface.

**References:** WAI-ARIA [navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) · Contract: \`docs/architecture/05 §Pagination\``,
      },
    },
  },
} satisfies Meta<typeof Pagination>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithPageSize: Story = {
  args: { page: 1, pageCount: 1, onPageChange: () => {} },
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

export const FirstAndLastPage: Story = {
  args: { page: 1, pageCount: 1, onPageChange: () => {} },
  render: function Render() {
    const t = useT();
    return (
      <div className="flex max-w-2xl flex-col gap-stack-lg">
        <Pagination aria-label={t('ตัวอย่างหน้าแรก', 'First page example')} page={1} pageCount={5} onPageChange={() => {}} summary={t('1–20 จาก 94', '1–20 of 94')} />
        <Pagination aria-label={t('ตัวอย่างหน้าสุดท้าย', 'Last page example')} page={5} pageCount={5} onPageChange={() => {}} summary={t('81–94 จาก 94', '81–94 of 94')} />
      </div>
    );
  },
};
