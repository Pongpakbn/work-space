import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Field } from './field.js';
import { Textarea } from './textarea.js';

interface Args { label: string; hint: string; error: string; maxLength: number; showCount: boolean; rows: number; disabled: boolean }

const meta = {
  title: 'Components/Forms/Textarea',
  component: Textarea,
  args: { label: 'คำอธิบาย', hint: 'สรุปสั้น ๆ สำหรับหน้าแรก', error: '', maxLength: 120, showCount: true, rows: 3, disabled: false },
  render: ({ label, hint, error, disabled, ...rest }) => (
    <div className="max-w-prose">
      <Field label={label} hint={hint || undefined} error={error || undefined} disabled={disabled}>
        <Textarea {...rest} defaultValue="แอปสำหรับจัดการโปรเจกต์ของทีม" />
      </Field>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component: `Multi-line text entry inside a **Field**.

With \`maxLength\` + \`showCount\`, the visible counter is linked via \`aria-describedby\`, and a polite live region speaks only at 80%, 90% and 100% of the limit, never on every keystroke. Thai text gets the 1.75 line-height automatically.`,
      },
    },
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByLabelText('คำอธิบาย');
    await userEvent.type(box, ' ทุกขนาด');
    await expect(box).toHaveAccessibleDescription(/สรุปสั้น ๆ สำหรับหน้าแรก .*\/120/);
  },
};
export const WithError: Story = { args: { error: 'คำอธิบายต้องไม่เว้นว่าง' } };
