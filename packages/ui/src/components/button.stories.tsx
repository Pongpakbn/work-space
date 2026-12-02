import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Button, type ButtonProps } from './button.js';
import { ArrowRightIcon, PlusIcon, TrashIcon } from '@pongpakbn/icons';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Actions/Button',
  component: Button,
  args: { children: 'บันทึก', variant: 'primary', size: 'md', loading: false, disabled: false, fullWidth: false, onClick: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger', 'link'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    iconStart: { control: false },
    iconEnd: { control: false },
    asChild: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `Triggers an action in place (save, submit, open). Use a link for navigation, or \`asChild\` with a router link when it must look like a button.

**Use** \`primary\` once per view region · \`secondary\` for alternatives · \`ghost\` in toolbars and dense UI · \`danger\` only for destructive actions · \`link\` for low-emphasis inline actions.

**Accessibility:** native \`<button>\`, default \`type="button"\`. While \`loading\` the label stays, \`aria-busy="true"\` is set and a polite status announces \`loadingLabel\`. Focus ring is 2px + 2px offset (\`color.focus.ring\`). Icon-only buttons must use **IconButton**.

**Tokens:** \`button.*\` component tokens (background/foreground per variant and state, radius, height, padding, label type). Brands restyle buttons there (Brand B: pill, Mono: black), never in code.

**Products may** pick variant/size, add icons, set width. **Products may not** override colors, radius or font via \`className\`.

**References:** WAI-ARIA APG [Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) · Built on [Radix Slot](https://www.radix-ui.com/primitives/docs/components/slot) (\`asChild\`) · Contract: \`docs/architecture/05 §Button\``,
      },
    },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, args, userEvent }) => {
    const btn = canvas.getByRole('button', { name: 'บันทึก' });
    await expect(btn).toHaveAttribute('type', 'button');
    await userEvent.click(btn);
    btn.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
};

function VariantsDemo(args: ButtonProps) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-inline-sm">
      <Button {...args} variant="primary">{t('บันทึก', 'Save')}</Button>
      <Button {...args} variant="secondary">{t('ยกเลิก', 'Cancel')}</Button>
      <Button {...args} variant="ghost">{t('เพิ่มเติม', 'More')}</Button>
      <Button {...args} variant="danger">{t('ลบ', 'Delete')}</Button>
      <Button {...args} variant="link">{t('ดูรายละเอียด', 'View details')}</Button>
      <Button {...args} disabled>{t('ปิดใช้งาน', 'Disabled')}</Button>
    </div>
  );
}
export const Variants: Story = { render: (args) => <VariantsDemo {...args} /> };

function SizesDemo(args: ButtonProps) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-inline-sm">
      <Button {...args} size="sm">{t('เล็ก', 'Small')} · 32px</Button>
      <Button {...args} size="md">{t('กลาง', 'Medium')} · 40px</Button>
      <Button {...args} size="lg">{t('ใหญ่', 'Large')} · 48px</Button>
    </div>
  );
}
export const Sizes: Story = { render: (args) => <SizesDemo {...args} /> };

function IconsDemo() {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-inline-sm">
      <Button iconStart={<PlusIcon size="sm" />}>{t('สร้างโปรเจกต์', 'New project')}</Button>
      <Button variant="secondary" iconEnd={<ArrowRightIcon size="sm" />}>{t('ถัดไป', 'Next')}</Button>
      <Button variant="danger" iconStart={<TrashIcon size="sm" />}>{t('ลบรายการ', 'Delete item')}</Button>
    </div>
  );
}
export const WithIcons: Story = { render: () => <IconsDemo /> };

export const Loading: Story = {
  args: { loading: true, children: 'กำลังบันทึก…' },
  play: async ({ canvas }) => {
    const btn = canvas.getByRole('button', { name: 'กำลังบันทึก…' });
    await expect(btn).toHaveAttribute('aria-busy', 'true');
    await expect(btn).toBeDisabled();
    await expect(canvas.getByRole('status')).toBeInTheDocument();
  },
};

export const FullWidth: Story = { args: { fullWidth: true, size: 'lg', children: 'ดำเนินการต่อ' } };

function AsLinkDemo() {
  const t = useT();
  return (
    <Button asChild variant="secondary">
      <a href="#settings">{t('ไปที่การตั้งค่า', 'Go to settings')}</a>
    </Button>
  );
}
export const AsLink: Story = {
  render: () => <AsLinkDemo />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('link', { name: t('ไปที่การตั้งค่า', 'Go to settings') })).toHaveAttribute('data-slot', 'button');
  },
};
