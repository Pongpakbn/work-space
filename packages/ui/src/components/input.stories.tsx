import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Field } from './field.js';
import { Input } from './input.js';
import { SearchIcon } from '@pongpakbn/icons';
import { pick, useT } from '../test/story-i18n.js';

interface Args {
  label: string;
  hint: string;
  error: string;
  required: boolean;
  markOptional: boolean;
  disabled: boolean;
  labelHidden: boolean;
  size: 'sm' | 'md' | 'lg';
  placeholder: string;
  prefix: string;
  suffix: string;
}

const meta = {
  title: 'Components/Forms/Input',
  component: Input,
  args: { label: 'อีเมล', hint: 'ใช้สำหรับส่งใบเสร็จ', error: '', required: true, markOptional: false, disabled: false, labelHidden: false, size: 'md', placeholder: 'name@example.com', prefix: '', suffix: '' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  render: ({ label, hint, error, required, markOptional, disabled, labelHidden, ...input }) => (
    <div className="max-w-prose">
      <Field label={label} hint={hint || undefined} error={error || undefined} required={required} markOptional={markOptional} disabled={disabled} labelHidden={labelHidden}>
        <Input size={input.size} placeholder={input.placeholder} prefix={input.prefix || undefined} suffix={input.suffix || undefined} />
      </Field>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component: `Single-line text entry. Always inside a **Field**, which renders the label, links the hint and error and sets \`aria-invalid\`.

**Use** it for short free text. For long text use **Textarea**; for money or quantities use **AmountInput**; for dates use **DatePicker**. \`prefix\`/\`suffix\` adornments sit inside the box and the focus ring follows the whole box.

**Accessibility:** the label is always rendered (\`labelHidden\` keeps it for screen readers). Never use the placeholder as the label. Errors are text + icon + border, never colour alone. Validate on blur and on submit, not on every keystroke. The font is ≥16px, so iOS doesn't zoom.

**Tokens:** \`color.control.*\` (border has 3:1 boundary contrast), \`size.control.*\`, \`radius.control.md\`, \`typography.body.md\`.

**Products may** choose the type, size and adornments, and one convention per product for "(required)" or "(optional)". **Products may not** place an Input outside a Field without an \`aria-label\`.

**References:** WAI [Forms tutorial](https://www.w3.org/WAI/tutorials/forms/) · Contract: \`docs/architecture/05 §Input\``,
      },
    },
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const WithError: Story = { args: { error: 'กรอกอีเมลให้ถูกต้อง เช่น name@example.com' } };

function StatesDemo() {
  const t = useT();
  return (
    <div className="flex max-w-prose flex-col gap-stack-lg">
      <Field label={t('ชื่อโปรเจกต์', 'Project name')} hint={t('แสดงให้สมาชิกทุกคนเห็น', 'Visible to all members')} required>
        <Input defaultValue="Atlas" />
      </Field>
      <Field label={t('อีเมล', 'Email')} error={t('กรอกอีเมลให้ถูกต้อง เช่น name@example.com', 'Enter an email like name@example.com')} required>
        <Input type="email" defaultValue="team@" />
      </Field>
      <Field label={t('เว็บไซต์', 'Website')} markOptional hint={t('ที่อยู่สาธารณะของคุณ', 'Your public address')}>
        <Input prefix="https://" suffix=".example.com" placeholder="atlas" />
      </Field>
      <Field label={t('ค้นหา', 'Search')} labelHidden>
        <Input type="search" placeholder={t('ค้นหาโปรเจกต์', 'Search projects')} prefix={<SearchIcon />} />
      </Field>
      <Field label={t('รหัสทีม', 'Team code')} disabled hint={t('ติดต่อผู้ดูแลเพื่อเปลี่ยน', 'Ask an admin to change it')}>
        <Input defaultValue="WDS-0042" />
      </Field>
    </div>
  );
}

export const States: Story = {
  render: () => <StatesDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const email = canvas.getByLabelText(new RegExp(t('อีเมล', 'Email')));
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(t('กรอกอีเมลให้ถูกต้อง เช่น name@example.com', 'Enter an email like name@example.com'));
    await expect(canvas.getByRole('searchbox', { name: t('ค้นหา', 'Search') })).toBeInTheDocument();
    const name = canvas.getByLabelText(new RegExp(t('ชื่อโปรเจกต์', 'Project name')));
    await userEvent.clear(name);
    await userEvent.type(name, 'ปั่นป่วน');
    await expect(name).toHaveValue('ปั่นป่วน');
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex max-w-prose flex-col gap-stack-md">
      <Field label="sm · 32px"><Input size="sm" /></Field>
      <Field label="md · 40px"><Input size="md" /></Field>
      <Field label="lg · 48px"><Input size="lg" /></Field>
    </div>
  ),
};
