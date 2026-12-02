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
        component: `An inline, persistent message about a section or page: the title states the problem, the body what to do.

**Use** it for something people need to see while they work on the page. For a brief, non-blocking confirmation use **Toast**; for a whole region that failed use **ErrorState**. As a form's error summary, an Alert receives focus after a failed submit.

**Accessibility:** a static alert is plain content. Only an alert **injected after load** gets \`role="alert"\` (danger, warning) or \`role="status"\`. The icon is decorative; the title carries the meaning.

**Tokens:** \`color.feedback.{tone}.*\`, \`radius.container.sm\`.

**Products may** choose the tone, title, body and an action. **Products may not** use an Alert for marketing or decoration, or invent tones.

**References:** WAI-ARIA APG [Alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) · Contract: \`docs/architecture/05 §Alert\``,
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
