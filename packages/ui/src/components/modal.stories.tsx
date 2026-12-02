import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Button } from './button.js';
import { Field } from './field.js';
import { Input } from './input.js';
import { Modal, ModalBody, ModalClose, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle, ModalTrigger, type ModalContentProps } from './dialog.js';
import { pick, useT } from '../test/story-i18n.js';

function EditDemo({ size, dismissible }: Pick<ModalContentProps, 'size' | 'dismissible'>) {
  const t = useT();
  return (
    <Modal>
      <ModalTrigger asChild><Button>{t('แก้ไขโปรเจกต์', 'Edit project')}</Button></ModalTrigger>
      <ModalContent size={size} dismissible={dismissible}>
        <ModalHeader>
          <ModalTitle>{t('แก้ไขโปรเจกต์', 'Edit project')}</ModalTitle>
          <ModalDescription>{t('การเปลี่ยนแปลงจะมีผลกับสมาชิกทุกคน', 'Changes apply to every member.')}</ModalDescription>
        </ModalHeader>
        <ModalBody className="flex flex-col gap-stack-md">
          <Field label={t('ชื่อโปรเจกต์', 'Project name')} required><Input defaultValue="Atlas" /></Field>
          <Field label={t('อีเมลทีม', 'Team email')}><Input type="email" defaultValue="team@example.com" /></Field>
        </ModalBody>
        <ModalFooter>
          <ModalClose asChild><Button variant="ghost">{t('ยกเลิก', 'Cancel')}</Button></ModalClose>
          <ModalClose asChild><Button>{t('บันทึก', 'Save')}</Button></ModalClose>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

const meta = {
  title: 'Components/Overlays/Modal',
  component: ModalContent,
  args: { size: 'md', dismissible: true },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'fullscreen'] } },
  render: (args) => <EditDemo size={args.size} dismissible={args.dismissible} />,
  parameters: {
    docs: {
      description: {
        component: `An interrupting task or decision that needs full attention. Parts: \`ModalContent\`, \`ModalHeader\`, \`ModalTitle\`, \`ModalDescription\`, \`ModalBody\`, \`ModalFooter\`.

**Use** it for a short task or a confirmation that must be answered before going on. At most 2 footer buttons plus a tertiary link. Never stack more than 2 modals, and never open one on page load. \`dismissible={false}\` makes it an \`alertdialog\` that Esc and outside clicks don't close, with no × button: use it for destructive confirmations, so people must choose.

**Accessibility:** focus is trapped and returns to the trigger on close. Esc closes it, the background is inert, and scroll is locked. \`ModalTitle\` names the dialog and \`ModalDescription\` describes it. The close button is labelled "ปิด" / "Close" from the design-system strings. On small screens the scrim scrolls, so tall forms stay reachable.

**Tokens:** \`dialog.*\` (radius, padding, gap, max-width sm 400 · md 560 · lg 768, scrim, surface, elevation), shared with **Drawer**.

**Products may** choose the size and put a form inside. **Products may not** use a modal for content people need to compare with the page behind it (use Drawer).

**References:** WAI-ARIA APG [Dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [Alert dialog](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/) · Built on [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) · Contract: \`docs/architecture/05 §Modal (Dialog)\``,
      },
    },
  },
} satisfies Meta<typeof ModalContent>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const trigger = canvas.getByRole('button', { name: t('แก้ไขโปรเจกต์', 'Edit project') });
    await userEvent.click(trigger);
    const dialog = await within(document.body).findByRole('dialog', { name: t('แก้ไขโปรเจกต์', 'Edit project') });
    await expect(dialog.contains(document.activeElement)).toBe(true);
    // Layout guard: the scrim covers the viewport and the dialog is horizontally centered.
    const scrim = dialog.parentElement!.getBoundingClientRect();
    await expect(scrim.width).toBeGreaterThanOrEqual(window.innerWidth - 1);
    await expect(scrim.height).toBeGreaterThanOrEqual(window.innerHeight - 1);
    const box = dialog.getBoundingClientRect();
    await expect(Math.abs(box.left + box.width / 2 - window.innerWidth / 2)).toBeLessThan(2);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

function ConfirmDemo() {
  const t = useT();
  return (
    <Modal>
      <ModalTrigger asChild><Button variant="danger">{t('ลบโปรเจกต์', 'Delete project')}</Button></ModalTrigger>
      <ModalContent size="sm" dismissible={false}>
        <ModalHeader>
          <ModalTitle>{t('ลบโปรเจกต์ "Atlas"?', 'Delete project "Atlas"?')}</ModalTitle>
          <ModalDescription>{t('งานและไฟล์ทั้งหมดจะถูกลบถาวร และไม่สามารถกู้คืนได้', 'All tasks and files will be permanently deleted. This can’t be undone.')}</ModalDescription>
        </ModalHeader>
        <ModalFooter>
          <ModalClose asChild><Button variant="ghost">{t('ยกเลิก', 'Cancel')}</Button></ModalClose>
          <ModalClose asChild><Button variant="danger">{t('ลบถาวร', 'Delete permanently')}</Button></ModalClose>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
export const DestructiveConfirm: Story = {
  render: () => <ConfirmDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('ลบโปรเจกต์', 'Delete project') }));
    const dialog = await within(document.body).findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    await expect(dialog).toBeInTheDocument(); // Esc does not dismiss a confirmation
    await userEvent.click(within(dialog).getByRole('button', { name: t('ยกเลิก', 'Cancel') }));
    await waitFor(() => expect(within(document.body).queryByRole('alertdialog')).toBeNull());
  },
};
