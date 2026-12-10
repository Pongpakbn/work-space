import { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { SearchIcon, TrashIcon } from '@pongpakbn/icons';
import { Button, DataTable, Input, Tag, type ColumnDef } from '@pongpakbn/ui';
import { PatternPage, pick, useProjects, useT, type Project } from './_shared.js';

function TablePage() {
  const t = useT();
  const all = useProjects();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Project['status'] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);

  const remaining = useMemo(() => all.filter((p) => !removed.includes(p.id)), [all, removed]);
  const rows = useMemo(
    () => remaining.filter((p) => (!status || p.status === status) && p.name.toLowerCase().includes(q.trim().toLowerCase())),
    [remaining, q, status],
  );
  const visibleSelected = useMemo(() => {
    const visibleIds = new Set(rows.map((r) => r.id));
    return selected.filter((id) => visibleIds.has(id));
  }, [rows, selected]);

  const columns: ColumnDef<Project, unknown>[] = [
    { accessorKey: 'name', header: t('โปรเจกต์', 'Project') },
    { accessorKey: 'owner', header: t('ทีม', 'Team') },
    { accessorKey: 'statusLabel', header: t('สถานะ', 'Status') },
    { accessorKey: 'updated', header: t('อัปเดต', 'Updated'), meta: { hideOnMobile: true } },
  ];
  const statuses = [...new Map(all.map((p) => [p.status, p.statusLabel])).entries()];

  return (
    <PatternPage title={t('โปรเจกต์', 'Projects')}>
      <DataTable
        caption={t('รายการโปรเจกต์', 'Project list')}
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        getRowLabel={(r) => r.name}
        selectable
        selectedIds={visibleSelected}
        onSelectedIdsChange={setSelected}
        toolbar={
          <>
            <Input aria-label={t('ค้นหาโปรเจกต์', 'Search projects')} type="search" placeholder={t('ค้นหา…', 'Search…')} prefix={<SearchIcon size="sm" />} value={q} onChange={(e) => setQ(e.target.value)} size="sm" className="w-auto" />
            <div role="group" aria-label={t('สถานะ', 'Status')} className="flex flex-wrap gap-inline-xs">
              {statuses.map(([s, label]) => <Tag key={s} selected={status === s} onSelectedChange={(on) => setStatus(on ? s : null)}>{label}</Tag>)}
            </div>
            {visibleSelected.length > 0 && (
              <Button variant="danger" size="sm" iconStart={<TrashIcon size="sm" />} onClick={() => { setRemoved((r) => [...r, ...visibleSelected]); setSelected([]); }}>
                {t(`ลบ ${visibleSelected.length} รายการ`, `Delete ${visibleSelected.length}`)}
              </Button>
            )}
          </>
        }
        empty={<p className="text-center text-body-md text-text-secondary">{t('ไม่พบโปรเจกต์ที่ตรงกับตัวกรอง', 'No projects match these filters')}</p>}
      />
      <p role="status" className="text-body-sm text-text-secondary">{t(`แสดง ${rows.length} จาก ${remaining.length} โปรเจกต์`, `Showing ${rows.length} of ${remaining.length} projects`)}</p>
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Table toolbar',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** any table people search, filter or act on in bulk.

The toolbar sits **above** the table, inside the same card: **search**, then **quick filters** (filter-chip \`Tag\`s with \`aria-pressed\`), then **bulk actions** which appear only once rows are selected. The selected count is announced politely, and a status line reports "Showing n of N" after filtering. Destructive bulk actions should follow the *Delete with undo* pattern.

On phones the table becomes a list of cards, and columns marked \`hideOnMobile\` are dropped.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Toolbar: StoryObj = {
  render: () => <TablePage />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.type(canvas.getByRole('searchbox'), 'atl');
    await expect(canvas.getAllByRole('row')).toHaveLength(2);
    await userEvent.clear(canvas.getByRole('searchbox'));
    await userEvent.click(canvas.getByRole('checkbox', { name: /Atlas/ }));
    await userEvent.click(await canvas.findByRole('button', { name: new RegExp(t('ลบ 1', 'Delete 1')) }));
    await expect(canvas.queryByText('Atlas')).toBeNull();
  },
};
