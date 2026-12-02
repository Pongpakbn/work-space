import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Button } from './button.js';
import { Toaster, dismissToast, toast, type ToastTone } from './toast.js';
import { pick, useT } from '../test/story-i18n.js';

function ToastDemo() {
  const t = useT();
  const fire = (tone: ToastTone) => {
    const content: Record<ToastTone, [string, string]> = {
      neutral: [t('คัดลอกลิงก์แล้ว', 'Link copied'), ''],
      success: [t('บันทึกแล้ว', 'Saved'), t('การตั้งค่าของคุณถูกบันทึกเรียบร้อย', 'Your settings were saved.')],
      info: [t('มีเวอร์ชันใหม่', 'New version available'), t('รีเฟรชหน้าเพื่อใช้ฟีเจอร์ล่าสุด', 'Refresh to get the latest features.')],
      warning: [t('การเชื่อมต่อไม่เสถียร', 'Unstable connection'), t('บางรายการอาจยังไม่ซิงก์', 'Some changes may not be synced yet.')],
      danger: [t('ส่งไม่สำเร็จ', 'Couldn’t send'), t('ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง', 'Check your connection and try again.')],
    };
    const [title, description] = content[tone];
    toast({ tone, title, description: description || undefined, action: tone === 'neutral' ? { label: t('เลิกทำ', 'Undo'), onClick: () => {} } : undefined });
  };
  return (
    <div className="flex min-h-[18rem] flex-wrap items-start gap-inline-sm">
      <Button variant="secondary" onClick={() => fire('neutral')}>{t('ทั่วไป + เลิกทำ', 'Neutral + undo')}</Button>
      <Button variant="secondary" onClick={() => fire('success')}>{t('สำเร็จ', 'Success')}</Button>
      <Button variant="secondary" onClick={() => fire('info')}>{t('ข้อมูล', 'Info')}</Button>
      <Button variant="secondary" onClick={() => fire('warning')}>{t('คำเตือน', 'Warning')}</Button>
      <Button variant="secondary" onClick={() => fire('danger')}>{t('ผิดพลาด', 'Error')}</Button>
      <Toaster />
    </div>
  );
}

const meta = {
  title: 'Components/Feedback/Toast',
  component: Toaster,
  render: () => <ToastDemo />,
  parameters: {
    docs: {
      description: {
        component: `Brief, non-blocking feedback about a background action. Call \`toast({ tone, title, description?, action? })\` from anywhere, and mount \`<Toaster />\` once inside \`WdsProvider\`.

**Use** it to confirm or report an action that already happened (saved, deleted, failed to sync). At most 3 at once (the rest queue). Default 5 s, 10 s with an action, persistent for \`danger\` with an action. Never the only place a critical error appears, and never for form validation (use Field errors and an error summary). An action (e.g. Undo) must also exist elsewhere.

**Accessibility:** a labelled region ("การแจ้งเตือน (F8)"), and F8 jumps to it. Toasts pause while hovered or focused. \`danger\` is announced assertively and everything else politely. Each one has a labelled dismiss button.

**Tokens:** \`color.surface.overlay\` (not an inverse surface, so tone icons keep token-lint-guaranteed contrast in every theme), \`color.feedback.*.icon\`, \`layer.toast\`.

**Products may** choose the tone, title, description and one action, and the Toaster position. **Products may not** put links or forms in a toast.

**References:** WAI-ARIA [status role](https://www.w3.org/TR/wai-aria-1.2/#status) and [alert role](https://www.w3.org/TR/wai-aria-1.2/#alert) · Built on [Radix Toast](https://www.radix-ui.com/primitives/docs/components/toast) · Contract: \`docs/architecture/05 §Toast\``,
      },
    },
  },
} satisfies Meta<typeof Toaster>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    dismissToast();
    await userEvent.click(canvas.getByRole('button', { name: t('สำเร็จ', 'Success') }));
    const body = within(document.body);
    await expect(await body.findByRole('region', { name: new RegExp(t('การแจ้งเตือน', 'Notifications')) })).toBeInTheDocument();
    const title = (await body.findAllByText(t('บันทึกแล้ว', 'Saved')))[0];
    await waitFor(() => expect(title).toBeVisible()); // after the enter animation
    await userEvent.click(body.getByRole('button', { name: t('ปิดการแจ้งเตือน', 'Dismiss notification') }));
    await waitFor(() => expect(body.queryAllByRole('button', { name: t('ปิดการแจ้งเตือน', 'Dismiss notification') })).toHaveLength(0));
  },
};
