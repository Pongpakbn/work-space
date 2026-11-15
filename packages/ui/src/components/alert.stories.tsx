import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './alert.js';
import { Button } from './button.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Feedback/Alert',
  component: Alert,
  args: { tone: 'info', title: 'มีเวอร์ชันใหม่', children: 'รีเฟรชหน้าเพื่อใช้ฟีเจอร์ล่าสุด' },
  argTypes: { tone: { control: 'inline-radio', options: ['info', 'success', 'warning', 'danger'] }, action: { control: false }, children: { control: 'text' } },
  decorators: [(Story) => <div className="max-w-prose"><Story /></div>],
  parameters: {
    docs: {
      description: {
        component: `An inline, persistent message about a section or page.

**Live regions:** a static alert is plain content. Only when an alert is **injected after load** should you pass \`role="alert"\` (danger, warning) or \`role="status"\`. The icon is decorative, and the title states the problem. For brief, non-blocking confirmations use Toast (coming). For form errors, use an Alert as the error summary that receives focus.

**Tokens:** \`color.feedback.{tone}.*\`, \`radius.container.sm\`.`,
      },
    },
  },
} satisfies Meta<typeof Alert>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function AllDemo() {
  const t = useT();
  return (
    <div className="flex flex-col gap-stack-sm">
      <Alert tone="info" title={t('มีเวอร์ชันใหม่', 'New version available')}>{t('รีเฟรชหน้าเพื่อใช้ฟีเจอร์ล่าสุด', 'Refresh to get the latest features.')}</Alert>
      <Alert tone="success" title={t('บันทึกแล้ว', 'Saved')}>{t('การตั้งค่าของคุณถูกบันทึกเรียบร้อย', 'Your settings were saved.')}</Alert>
      <Alert tone="warning" title={t('รอตรวจสอบ', 'In review')} action={<Button size="sm" variant="secondary">{t('ดูเอกสาร', 'View documents')}</Button>}>
        {t('เอกสารบางรายการยังไม่ครบ', 'Some documents are missing.')}
      </Alert>
      <Alert tone="danger" title={t('บันทึกไม่สำเร็จ', "Couldn't save")}>{t('ตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง', 'Check your connection and try again.')}</Alert>
    </div>
  );
}
export const AllTones: Story = { render: () => <AllDemo /> };
