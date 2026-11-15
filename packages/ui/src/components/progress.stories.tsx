import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Progress } from './progress.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Feedback/Progress',
  component: Progress,
  args: { label: 'อัปโหลดไฟล์', value: 45, showValue: true, labelHidden: false, tone: 'brand', variant: 'linear', size: 'md' },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
    tone: { control: 'inline-radio', options: ['brand', 'success', 'warning', 'danger', 'info'] },
    variant: { control: 'inline-radio', options: ['linear', 'circular'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  decorators: [(Story) => <div className="max-w-prose"><Story /></div>],
  parameters: {
    docs: {
      description: {
        component: `Shows how far along a process is. **Determinate** when you know the value, **indeterminate** (omit \`value\`) when you don't.

**Accessibility:** \`role="progressbar"\` with \`aria-valuenow/min/max\` and a localized \`aria-valuetext\` ("45%"). \`label\` is required. Use \`labelHidden\` to keep it for screen readers only. With reduced motion, the indeterminate bar stops sliding and shows a static faded bar instead.

**Tokens:** track \`color.background.subtle\`. Fills \`color.action.primary.default\` or \`color.feedback.*.icon\` (contrast-gated ≥3:1). Don't use Progress as a decorative meter.`,
      },
    },
  },
} satisfies Meta<typeof Progress>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('progressbar', { name: 'อัปโหลดไฟล์' });
    await expect(bar).toHaveAttribute('aria-valuenow', '45');
    await expect(bar).toHaveAttribute('aria-valuetext', '45%');
  },
};

function VariantsDemo() {
  const t = useT();
  return (
    <div className="flex flex-col gap-stack-lg">
      <Progress label={t('ซิงก์ข้อมูล', 'Syncing data')} value={72} showValue tone="brand" />
      <Progress label={t('พื้นที่ที่ใช้ไป', 'Storage used')} value={92} showValue tone="danger" />
      <Progress label={t('ตรวจสอบเอกสาร', 'Checking documents')} value={60} showValue tone="warning" size="sm" />
      <Progress label={t('เสร็จสมบูรณ์', 'Complete')} value={100} showValue tone="success" size="lg" />
      <Progress label={t('กำลังเตรียมรายงาน (ไม่ทราบเวลา)', 'Preparing report (unknown duration)')} />
      <div className="flex flex-wrap items-center gap-inline-lg">
        <Progress variant="circular" size="sm" label={t('เล็ก', 'Small')} value={40} />
        <Progress variant="circular" size="md" label={t('กลาง', 'Medium')} value={65} showValue />
        <Progress variant="circular" size="lg" label={t('ใหญ่', 'Large')} value={88} showValue tone="success" />
        <Progress variant="circular" size="md" label={t('กำลังโหลด', 'Loading')} />
      </div>
    </div>
  );
}
export const Variants: Story = { render: () => <VariantsDemo /> };
