import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Field } from './field.js';
import { Label } from './label.js';
import { Input } from './input.js';
import { Textarea } from './textarea.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/Field',
  component: Field,
  args: { label: '', children: null },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `The label, hint and error around a text control (Input, Textarea, AmountInput, DatePicker). Every text control goes in a Field; the control reads its id and state from it. **Label** is the bare \`<label>\` for controls outside a Field.

**Use** Field for every text control. Mark the minority: \`required\` when most fields are optional, \`markOptional\` when most are required. Use **Label** only for a control you wire yourself (\`htmlFor\` plus its own \`aria-describedby\`): a composite control or a legacy form. Checkbox, Radio and Switch carry their own label.

**Accessibility:** the label is always rendered (visually hidden with \`labelHidden\`, still read). Hint and error are linked with \`aria-describedby\`; an error sets \`aria-invalid\` and is shown as text, icon and border, never colour alone. \`id\` makes error-summary links (\`#id\`) work.

**Tokens:** \`text.*\` (label, hint), \`feedback.danger.*\` (error), \`control.*\` (the box shared by Input and Textarea).

**Products may** write the label, hint and error, and hide the label when the context names the field. **Products may not** use the placeholder as the label.

**References:** WAI [Labeling controls](https://www.w3.org/WAI/tutorials/forms/labels/) and [User notifications](https://www.w3.org/WAI/tutorials/forms/notifications/) · Contract: \`docs/architecture/05 §Input\` and \`§Label\``,
      },
    },
  },
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const HintErrorOptional: Story = {
  render: function Render() {
    const t = useT();
    return (
      <div className="flex max-w-prose flex-col gap-stack-lg">
        <Field label={t('ชื่อโปรเจกต์', 'Project name')} hint={t('แสดงให้ทุกคนในทีมเห็น', 'Everyone on the team sees this')} required>
          <Input defaultValue="Atlas" />
        </Field>
        <Field label={t('อีเมลผู้ดูแล', 'Owner email')} error={t('กรอกอีเมลให้ถูกรูปแบบ เช่น name@example.com', 'Enter an email like name@example.com')}>
          <Input type="email" defaultValue="kanda@" />
        </Field>
        <Field label={t('คำอธิบาย', 'Description')} markOptional>
          <Textarea rows={3} />
        </Field>
      </div>
    );
  },
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    const email = canvas.getByLabelText(t('อีเมลผู้ดูแล', 'Owner email'));
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription(new RegExp(t('กรอกอีเมลให้ถูกรูปแบบ', 'Enter an email like')));
  },
};

export const LabelOutsideAField: Story = {
  render: function Render() {
    const t = useT();
    return (
      <div className="flex max-w-prose flex-col gap-stack-xs">
        <Label htmlFor="story-search">{t('ค้นหาโปรเจกต์', 'Search projects')}</Label>
        <Input id="story-search" type="search" aria-label={t('ค้นหาโปรเจกต์', 'Search projects')} />
      </div>
    );
  },
};
