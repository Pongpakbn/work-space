import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './data-table.js';
import { Badge } from './badge.js';
import { useManyProjects, useProjects, type Project } from '../test/fixtures.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Data display/DataTable',
  component: DataTable,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `A complete table: sorting, row selection, client-side pagination or virtualised scrolling, and a phone layout. State comes from TanStack Table; markup and styling are the design system's.

**Use** it for lists people scan, sort and act on. For custom row markup (row click, per-row state, a bespoke phone layout) compose **Table** primitives instead. Paginate *or* virtualise, not both.

**Accessibility:** a semantic \`<table>\` with a required \`caption\`, \`<th scope>\` and \`aria-sort\` on the sorted column. Sortable headers are buttons, selection uses real checkboxes named by \`getRowLabel\`. Below the \`sm\` breakpoint each row becomes a card of label/value pairs, because tables don't fit phones.

**Tokens:** \`table.*\` (header, row, border, hover), \`control.*\` (checkboxes).

**Products may** define columns and cells, mark numeric columns (\`meta.numeric\`), choose paging or virtualising. **Products may not** drop the caption or restyle rows through \`className\`.

**References:** WAI-ARIA APG [Sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/) · Built on [TanStack Table](https://tanstack.com/table) and [TanStack Virtual](https://tanstack.com/virtual) · Contract: \`docs/architecture/05 §Table\``,
      },
    },
  },
} satisfies Meta<typeof DataTable>;
export default meta;
type Story = StoryObj<typeof meta>;

function useColumns(): ColumnDef<Project, any>[] {
  const t = useT();
  return [
    { accessorKey: 'name', header: t('ชื่อ', 'Name') },
    { accessorKey: 'owner', header: t('ทีม', 'Team') },
    { accessorKey: 'statusLabel', header: t('สถานะ', 'Status'), cell: (c) => <Badge tone={c.row.original.status}>{c.getValue<string>()}</Badge> },
    { accessorKey: 'tasks', header: t('งาน', 'Tasks'), meta: { numeric: true } },
  ];
}

export const SortSelectPage: Story = {
  args: { caption: '', columns: [], data: [], getRowId: () => '' },
  render: function Render() {
    const t = useT();
    return <DataTable caption={t('โปรเจกต์', 'Projects')} captionVisible columns={useColumns()} data={useProjects()} getRowId={(r) => r.id} getRowLabel={(r) => r.name} selectable pageSize={5} />;
  },
  play: async ({ canvasElement, globals }) => {
    const t = pick(globals);
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: t('เรียงตาม ชื่อ', 'Sort by Name') }));
    await expect(c.getByRole('columnheader', { name: new RegExp(t('ชื่อ', 'Name')) })).toHaveAttribute('aria-sort', 'ascending');
  },
};

export const Virtualized: Story = {
  args: { caption: '', columns: [], data: [], getRowId: () => '' },
  render: function Render() {
    const t = useT();
    return <DataTable caption={t('โปรเจกต์ทั้งหมด (เลื่อนแบบ virtual)', 'All projects (virtualized)')} columns={useColumns()} data={useManyProjects()} getRowId={(r) => r.id} virtualize height={320} />;
  },
};
