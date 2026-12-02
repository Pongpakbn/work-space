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
        component: `Multi-line text entry, inside a **Field**.

**Use** it for text longer than one line (descriptions, comments). Set \`maxLength\` with \`showCount\` when there is a limit.

**Accessibility:** with \`maxLength\` + \`showCount\`, the visible counter is linked via \`aria-describedby\`, and a polite live region speaks only at 80%, 90% and 100% of the limit, never on every keystroke. Thai text gets the 1.75 line-height automatically.

**Tokens:** \`color.control.*\` (the same box as Input), \`typography.body.md\`.

**Products may** set rows, a limit and the counter. **Products may not** silently cut text at the limit without the counter.

**References:** WAI [Forms tutorial](https://www.w3.org/WAI/tutorials/forms/) · Contract: \`docs/architecture/05 §Textarea\``,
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
