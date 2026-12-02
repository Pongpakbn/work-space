import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from './stepper.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Navigation/Stepper',
  component: Stepper,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Shows where someone is in a multi-step flow (a wizard). Display only: the page owns navigation with its own Back and Next buttons. See the **Multi-step form** pattern for the whole flow.

**Use** it for 3–5 steps that must happen in order. For two steps, or steps people can do in any order, use headings or Tabs instead.

**Accessibility:** an ordered list; the current step has \`aria-current="step"\`; complete and current are announced in text ("เสร็จแล้ว" / "Completed" from WdsProvider; override with \`statusText\`), never by colour alone.

**Tokens:** \`color.interactive.selected\` and \`color.interactive.selected-foreground\` (current and complete), \`color.border.default\` (upcoming), \`color.text.*\`.

**Products may** label steps and add a description per step. **Products may not** make steps clickable links (it is not navigation) or show more than one current step.

**References:** [GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages/) (one thing per step) · Contract: \`docs/architecture/05 §Stepper\``,
      },
    },
  },
} satisfies Meta<typeof Stepper>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SecondStep: Story = {
  args: { steps: [], current: 1, label: '' },
  render: function Render() {
    const t = useT();
    return (
      <Stepper
        label={t('ขั้นตอนสร้างโปรเจกต์', 'New project steps')}
        current={1}
        steps={[{ id: 'details', label: t('ข้อมูลโปรเจกต์', 'Project details') }, { id: 'team', label: t('เพิ่มสมาชิก', 'Add members') }, { id: 'review', label: t('ตรวจสอบ', 'Review') }]}
      />
    );
  },
};
