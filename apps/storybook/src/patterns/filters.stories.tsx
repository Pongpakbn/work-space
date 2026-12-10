import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { FilterIcon } from '@pongpakbn/icons';
import {
  Badge, Button, Card, Checkbox, Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger,
  EmptyState, Popover, PopoverContent, PopoverTrigger, Tag,
} from '@pongpakbn/ui';
import { PatternPage, pick, useProjects, useT, type Status } from './_shared.js';

type OwnerId = 'design' | 'marketing' | 'engineering' | 'sales';
interface Filters { status: Status[]; owners: OwnerId[] }
const EMPTY: Filters = { status: [], owners: [] };
const PROJECT_OWNER_ID: Record<string, OwnerId> = {
  atlas: 'design',
  beacon: 'marketing',
  comet: 'engineering',
  delta: 'sales',
};
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function useOptions() {
  const t = useT();
  const statuses: { value: Status; label: string }[] = [
    { value: 'success', label: t('เสร็จแล้ว', 'Done') },
    { value: 'warning', label: t('รอตรวจสอบ', 'In review') },
    { value: 'danger', label: t('ติดปัญหา', 'Blocked') },
    { value: 'info', label: t('กำลังทำ', 'In progress') },
  ];
  const owners: { id: OwnerId; label: string }[] = [
    { id: 'design', label: t('ทีมออกแบบ', 'Design team') },
    { id: 'marketing', label: t('ทีมการตลาด', 'Marketing') },
    { id: 'engineering', label: t('ทีมวิศวกรรม', 'Engineering') },
    { id: 'sales', label: t('ทีมขาย', 'Sales') },
  ];
  return { statuses, owners };
}

function OwnerChecks({ value, onChange }: { value: OwnerId[]; onChange: (v: OwnerId[]) => void }) {
  const { owners } = useOptions();
  return (
    <div className="flex flex-col gap-stack-sm">
      {owners.map((o) => <Checkbox key={o.id} label={o.label} checked={value.includes(o.id)} onCheckedChange={() => onChange(toggle(value, o.id))} />)}
    </div>
  );
}

function FilterPage({ layout }: { layout: 'desktop' | 'mobile' }) {
  const t = useT();
  const projects = useProjects();
  const { statuses, owners } = useOptions();
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const count = applied.status.length + applied.owners.length;
  const shown = projects.filter((p) => {
    const ownerId = PROJECT_OWNER_ID[p.id];
    return (!applied.status.length || applied.status.includes(p.status)) && (!applied.owners.length || (ownerId !== undefined && applied.owners.includes(ownerId)));
  });
  const label = (s: Status) => statuses.find((x) => x.value === s)!.label;
  const ownerLabel = (id: OwnerId) => owners.find((x) => x.id === id)!.label;

  return (
    <PatternPage title={t('โปรเจกต์', 'Projects')}>
      {layout === 'desktop' ? (
        // Desktop: the most-used filter inline as chips; the rest in a popover.
        <div className="flex flex-wrap items-center gap-inline-xs" role="group" aria-label={t('ตัวกรอง', 'Filters')}>
          {statuses.map((s) => (
            <Tag key={s.value} selected={applied.status.includes(s.value)} onSelectedChange={() => setApplied({ ...applied, status: toggle(applied.status, s.value) })}>{s.label}</Tag>
          ))}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" iconStart={<FilterIcon size="sm" />}>{t('ทีม', 'Team')}{applied.owners.length ? ` (${applied.owners.length})` : ''}</Button>
            </PopoverTrigger>
            <PopoverContent aria-label={t('กรองตามทีม', 'Filter by team')} align="start">
              <OwnerChecks value={applied.owners} onChange={(owners) => setApplied({ ...applied, owners })} />
            </PopoverContent>
          </Popover>
        </div>
      ) : (
        // Mobile: one button with a count; filters in a bottom sheet; changes apply on "Show results".
        <Drawer onOpenChange={(open) => open && setDraft(applied)}>
          <DrawerTrigger asChild>
            <Button variant="secondary" iconStart={<FilterIcon size="sm" />} className="self-start">
              {t('ตัวกรอง', 'Filters')}{count ? ` (${count})` : ''}
            </Button>
          </DrawerTrigger>
          <DrawerContent side="bottom" aria-describedby={undefined}>
            <DrawerHeader><DrawerTitle>{t('ตัวกรอง', 'Filters')}</DrawerTitle></DrawerHeader>
            <DrawerBody className="flex flex-col gap-stack-lg">
              <fieldset className="m-0 flex flex-col gap-stack-sm border-0 p-0">
                <legend className="mb-stack-xs p-0 text-label-md">{t('สถานะ', 'Status')}</legend>
                {statuses.map((s) => <Checkbox key={s.value} label={s.label} checked={draft.status.includes(s.value)} onCheckedChange={() => setDraft({ ...draft, status: toggle(draft.status, s.value) })} />)}
              </fieldset>
              <fieldset className="m-0 flex flex-col gap-stack-sm border-0 p-0">
                <legend className="mb-stack-xs p-0 text-label-md">{t('ทีม', 'Team')}</legend>
                <OwnerChecks value={draft.owners} onChange={(owners) => setDraft({ ...draft, owners })} />
              </fieldset>
            </DrawerBody>
            <DrawerFooter>
              <Button variant="ghost" onClick={() => setDraft(EMPTY)}>{t('ล้างทั้งหมด', 'Clear all')}</Button>
              <DrawerClose asChild><Button onClick={() => setApplied(draft)}>{t('แสดงผลลัพธ์', 'Show results')}</Button></DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      )}

      {count > 0 && (
        // Active filters are always visible and removable, on both layouts.
        <div className="flex flex-wrap items-center gap-inline-xs">
          <span className="text-caption text-text-secondary">{t('ตัวกรองที่ใช้:', 'Active filters:')}</span>
          <ul className="flex list-none flex-wrap gap-inline-xs p-0">
            {applied.status.map((s) => <li key={s}><Tag size="sm" onRemove={() => setApplied({ ...applied, status: toggle(applied.status, s) })}>{label(s)}</Tag></li>)}
            {applied.owners.map((o) => <li key={o}><Tag size="sm" onRemove={() => setApplied({ ...applied, owners: toggle(applied.owners, o) })}>{ownerLabel(o)}</Tag></li>)}
          </ul>
          <Button variant="link" size="sm" onClick={() => setApplied(EMPTY)}>{t('ล้างทั้งหมด', 'Clear all')}</Button>
        </div>
      )}

      <p role="status" className="text-caption text-text-secondary">{t(`${shown.length} รายการ`, `${shown.length} ${shown.length === 1 ? 'project' : 'projects'}`)}</p>
      {shown.length === 0 ? (
        <Card variant="outlined">
          <EmptyState
            variant="no-results"
            size="sm"
            title={t('ไม่พบผลลัพธ์', 'No results')}
            description={t('ลองเปลี่ยนหรือล้างตัวกรอง', 'Try changing or clearing your filters.')}
            primaryAction={<Button variant="secondary" onClick={() => setApplied(EMPTY)}>{t('ล้างทั้งหมด', 'Clear all')}</Button>}
          />
        </Card>
      ) : (
        <ul className="flex list-none flex-col gap-stack-sm p-0">
          {shown.map((p) => (
            <li key={p.id}>
              <Card padding="sm" className="flex-row items-center justify-between gap-inline-md">
                <div className="flex min-w-0 flex-col"><span className="text-label-lg">{p.name}</span><span className="text-caption text-text-secondary">{p.owner}</span></div>
                <Badge tone={p.status}>{p.statusLabel}</Badge>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Filters',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** narrowing a list by a few attributes. Same rules on every product, with layouts that adapt to screen size:

| | Desktop (md+) | Mobile |
|---|---|---|
| Where | The most-used filter inline as **filter chips** (\`Tag\`, \`aria-pressed\`). Others in a **Popover**. | One **"Filters (n)"** button that opens a **bottom sheet** (\`Drawer side="bottom"\`) |
| When it applies | Immediately | On **Show results** (a draft until then). **Clear all** resets the draft. |
| Active filters | Removable **Tags** + **Clear all**, always visible under the controls | Same |
| Result count | \`role="status"\`, so changes are announced | Same |

**Don't** hide active filters inside the sheet or popover. Users must see why the list is shorter. When the result is empty, use the **List page states** "No results" pattern.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Desktop: StoryObj = {
  render: () => <FilterPage layout="desktop" />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('ติดปัญหา', 'Blocked') }));
    await expect(canvas.getByRole('status')).toHaveTextContent(t('1 รายการ', '1 project'));
    await userEvent.click(canvas.getByRole('button', { name: t('ลบ ติดปัญหา', 'Remove Blocked') }));
    await expect(canvas.getByRole('status')).toHaveTextContent(t('4 รายการ', '4 projects'));
  },
};

export const Mobile: StoryObj = {
  render: () => <FilterPage layout="mobile" />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('ตัวกรอง', 'Filters') }));
    const sheet = await within(document.body).findByRole('dialog', { name: t('ตัวกรอง', 'Filters') });
    await userEvent.click(within(sheet).getByRole('checkbox', { name: t('รอตรวจสอบ', 'In review') }));
    // Not applied yet. The page behind the modal sheet is correctly aria-hidden, so query it as hidden.
    await expect(canvas.getByRole('status', { hidden: true })).toHaveTextContent(t('4 รายการ', '4 projects'));
    await userEvent.click(within(sheet).getByRole('button', { name: t('แสดงผลลัพธ์', 'Show results') }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent(t('1 รายการ', '1 project')));
    await expect(canvas.getByRole('button', { name: `${t('ตัวกรอง', 'Filters')} (1)` })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('[data-aria-hidden]')).toBeNull());
  },
};
