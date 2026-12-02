import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './badge.js';
import { useT } from '../test/story-i18n.js';

const tones = ['neutral', 'brand', 'success', 'warning', 'danger', 'info'] as const;

const meta = {
  title: 'Components/Data display/Badge',
  component: Badge,
  args: { children: 'เสร็จแล้ว', tone: 'success', emphasis: 'subtle', size: 'md' },
  argTypes: {
    tone: { control: 'inline-radio', options: tones },
    emphasis: { control: 'inline-radio', options: ['subtle', 'solid'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    children: { control: 'text' },
  },
  parameters: {
    docs: {
      description: {
        component: `A non-interactive status or count. Tone always comes **with text**, never colour alone.

**Use** it to label a status ("In review") or a count. For interactive chips use **Tag**. Map domain statuses to tones in product code (\`statusToTone()\`). \`max\` caps counts ("99+").

**Accessibility:** plain text, not a control. A count on an icon needs context in the parent's label ("Notifications, 3 unread").

**Tokens:** \`color.feedback.{tone}.background/foreground/border\` (subtle), \`.solid/.on-solid\` (solid). Feedback hues stay the same across brands, except Mono, where success and info are neutral.

**Products may** choose the tone, emphasis and size. **Products may not** invent new tones or colours.

**References:** Contract: \`docs/architecture/05 §Badge\``,
      },
    },
  },
} satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function AllDemo() {
  const t = useT();
  const labels: Record<(typeof tones)[number], string> = {
    neutral: t('ฉบับร่าง', 'Draft'), brand: t('ใหม่', 'New'), success: t('เสร็จแล้ว', 'Done'),
    warning: t('รอตรวจสอบ', 'In review'), danger: t('ติดปัญหา', 'Blocked'), info: t('กำลังทำ', 'In progress'),
  };
  return (
    <div className="flex flex-col gap-stack-sm">
      {(['subtle', 'solid'] as const).map((emphasis) => (
        <div key={emphasis} className="flex flex-wrap items-center gap-inline-xs">
          {tones.map((tone) => <Badge key={tone} tone={tone} emphasis={emphasis}>{labels[tone]}</Badge>)}
          <Badge tone="danger" emphasis="solid" max={99}>{120}</Badge>
        </div>
      ))}
    </div>
  );
}
export const AllTones: Story = { render: () => <AllDemo /> };
