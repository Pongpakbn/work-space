import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Button } from './button.js';
import { Checkbox } from './checkbox.js';
import { Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger, type DrawerContentProps } from './dialog.js';
import { pick, useT } from '../test/story-i18n.js';

function FiltersDemo({ side }: Pick<DrawerContentProps, 'side'>) {
  const t = useT();
  return (
    <Drawer>
      <DrawerTrigger asChild><Button variant="secondary">{t('ตัวกรอง', 'Filters')}</Button></DrawerTrigger>
      <DrawerContent side={side}>
        <DrawerHeader>
          <DrawerTitle>{t('ตัวกรอง', 'Filters')}</DrawerTitle>
          <DrawerDescription>{t('เลือกสถานะที่ต้องการแสดง', 'Choose which statuses to show.')}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="flex flex-col gap-stack-sm">
          <Checkbox label={t('เสร็จแล้ว', 'Done')} defaultChecked />
          <Checkbox label={t('รอตรวจสอบ', 'In review')} defaultChecked />
          <Checkbox label={t('ติดปัญหา', 'Blocked')} />
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose asChild><Button variant="ghost">{t('ล้าง', 'Clear')}</Button></DrawerClose>
          <DrawerClose asChild><Button>{t('ใช้ตัวกรอง', 'Apply')}</Button></DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

const meta = {
  title: 'Components/Overlays/Drawer',
  component: DrawerContent,
  args: { side: 'right' },
  argTypes: { side: { control: 'inline-radio', options: ['right', 'left', 'bottom', 'top'] } },
  render: (args) => <FiltersDemo side={args.side} />,
  parameters: {
    docs: {
      description: {
        component: `A side or bottom panel for secondary tasks: filters, details, mobile menus.

**Use** it when the task belongs beside the page and people may want to see the page behind it. For a decision that blocks everything use **Modal**. \`side="bottom"\` is a phone bottom sheet.

**Accessibility:** the same as **Modal**: focus trap, Esc closes, focus returns to the trigger. On a bottom sheet the drag handle is visual only and the close button is always there, because a gesture is never the only way to close. It respects \`env(safe-area-inset-bottom)\`.

**Tokens:** shares \`dialog.*\` with Modal. Side drawers use \`dialog.drawer-width\` (400px).

**Products may** choose the side and put any content inside. **Products may not** remove the close button or open a drawer on page load.

**References:** WAI-ARIA APG [Dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · Built on [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) · Contract: \`docs/architecture/05 §Drawer\``,
      },
    },
  },
} satisfies Meta<typeof DrawerContent>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('ตัวกรอง', 'Filters') }));
    const drawer = await within(document.body).findByRole('dialog', { name: t('ตัวกรอง', 'Filters') });
    await userEvent.click(within(drawer).getByRole('button', { name: t('ปิด', 'Close') }));
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
  },
};
export const BottomSheet: Story = { args: { side: 'bottom' } };
export const Left: Story = { args: { side: 'left' } };
