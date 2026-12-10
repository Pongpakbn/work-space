import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { EditIcon, MoreHorizontalIcon, TrashIcon } from '@pongpakbn/icons';
import {
  Badge, Button, Card, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  IconButton, Modal, ModalClose, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle, Toaster, dismissToast, toast,
} from '@pongpakbn/ui';
import { PatternPage, pick, useProjects, useT, type Project } from './_shared.js';

function DeleteFlow() {
  const t = useT();
  const allProjects = useProjects();
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const lastPendingName = useRef('');

  const projects = allProjects.filter((p) => !deletedIds.includes(p.id));
  const pending = pendingId ? projects.find((p) => p.id === pendingId) ?? null : null;
  if (pending) lastPendingName.current = pending.name;
  const dialogName = pending?.name ?? lastPendingName.current;

  const remove = (p: Project) => {
    setDeletedIds((cur) => (cur.includes(p.id) ? cur : [...cur, p.id]));
    toast({
      title: t(`ลบ "${p.name}" แล้ว`, `Deleted "${p.name}"`),
      action: {
        label: t('เลิกทำ', 'Undo'),
        onClick: () => setDeletedIds((cur) => cur.filter((id) => id !== p.id)),
      },
    });
  };

  return (
    <PatternPage title={t('โปรเจกต์', 'Projects')} description={t('ลบโปรเจกต์ผ่านเมนู "…" ของแต่ละรายการ', 'Delete a project from its "…" menu.')}>
      <ul className="flex list-none flex-col gap-stack-sm p-0">
        {projects.map((p) => (
          <li key={p.id}>
            <Card padding="sm" className="flex-row items-center justify-between gap-inline-md">
              <div className="flex min-w-0 flex-col">
                <span className="text-label-lg text-text-primary">{p.name}</span>
                <span className="text-caption text-text-secondary">{p.owner} · {p.updated}</span>
              </div>
              <div className="flex items-center gap-inline-sm">
                <Badge tone={p.status}>{p.statusLabel}</Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <IconButton label={t(`ตัวเลือกของ ${p.name}`, `Options for ${p.name}`)} icon={<MoreHorizontalIcon />} tooltip={false} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem icon={<EditIcon />}>{t('เปลี่ยนชื่อ', 'Rename')}</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem destructive icon={<TrashIcon />} onSelect={() => setPendingId(p.id)}>{t('ลบโปรเจกต์', 'Delete project')}</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <Modal open={pending !== null} onOpenChange={(open) => !open && setPendingId(null)}>
        <ModalContent size="sm" dismissible={false}>
          <ModalHeader>
            <ModalTitle>{t(`ลบ "${dialogName}"?`, `Delete "${dialogName}"?`)}</ModalTitle>
            <ModalDescription>{t('งานและไฟล์ทั้งหมดในโปรเจกต์นี้จะถูกลบ คุณเลิกทำได้ภายใน 10 วินาที', 'All tasks and files in this project will be deleted. You can undo for 10 seconds.')}</ModalDescription>
          </ModalHeader>
          <ModalFooter>
            <ModalClose asChild><Button variant="ghost">{t('ยกเลิก', 'Cancel')}</Button></ModalClose>
            <Button variant="danger" onClick={() => { if (pending) remove(pending); setPendingId(null); }}>{t('ลบโปรเจกต์', 'Delete project')}</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      <Toaster />
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Delete with confirm & undo',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** deleting anything a user created (projects, files, members). The same sequence in every product:

1. **Find it in the item's "…" menu.** "Delete" is the last item, in danger color, after a separator. It's never a bare trash icon one tap away.
2. **Confirm in a non-dismissible dialog** (\`dismissible={false}\` → \`alertdialog\`). Esc and outside clicks don't close it, so the user must choose. The title names the item ("Delete "Atlas"?"), and the description says what's lost and that undo exists. Buttons: **Cancel** (ghost) on the left, **Delete project** (danger, a specific verb, never "OK") on the right.
3. **Undo via Toast** for 10 seconds (Toast with an action). The item goes back to its original position.

**Don't** ask users to type the name for routine deletes (reserve that for irreversible, high-impact actions like deleting an organization). **Don't** delete silently.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Flow: StoryObj = {
  render: () => <DeleteFlow />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const body = within(document.body);
    dismissToast();
    // 1. "…" menu → Delete
    canvas.getByRole('button', { name: t('ตัวเลือกของ Beacon', 'Options for Beacon') }).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(await body.findByRole('menuitem', { name: new RegExp(t('ลบโปรเจกต์', 'Delete project')) }));
    // 2. Non-dismissible confirmation that names the item
    const dialog = await body.findByRole('alertdialog', { name: t('ลบ "Beacon"?', 'Delete "Beacon"?') });
    await userEvent.keyboard('{Escape}');
    await expect(dialog).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: t('ลบโปรเจกต์', 'Delete project') }));
    await waitFor(() => expect(canvas.queryByText('Beacon')).toBeNull());
    // 3. Undo restores it
    await userEvent.click(await body.findByRole('button', { name: t('เลิกทำ', 'Undo') }));
    await expect(await canvas.findByText('Beacon')).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('[data-aria-hidden]')).toBeNull());
  },
};
