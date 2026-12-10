import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { Alert, Button, Card, Field, Input, Radio, RadioGroup, Select, Switch, Toaster, dismissToast, toast } from '@pongpakbn/ui';
import { PatternPage, pick, useT } from './_shared.js';

type FieldName = 'name' | 'email' | 'province';

const INITIAL = { name: 'Atlas', email: 'team@example.com', province: '', plan: 'team', notify: true };

function SettingsForm() {
  const t = useT();
  const [v, setV] = useState(INITIAL);
  const [invalid, setInvalid] = useState<Partial<Record<FieldName, boolean>>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const messages: Record<FieldName, string> = {
    name: t('กรอกชื่อโปรเจกต์', 'Enter a project name'),
    email: t('กรอกอีเมลให้ถูกต้อง เช่น name@example.com', 'Enter an email like name@example.com'),
    province: t('เลือกจังหวัด', 'Choose a province'),
  };
  const check = (): Partial<Record<FieldName, boolean>> => ({
    name: !v.name.trim(),
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email),
    province: !v.province,
  });
  const blur = (f: FieldName) => setInvalid((cur) => ({ ...cur, [f]: check()[f] }));
  const errors = (Object.keys(messages) as FieldName[]).filter((f) => invalid[f]);

  // Focus the summary after it renders, on every failed submit.
  useEffect(() => { if (attempts) summaryRef.current?.focus(); }, [attempts]);
  useEffect(() => () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const next = check();
    setInvalid(next);
    if (Object.values(next).some(Boolean)) { setShowSummary(true); setAttempts((n) => n + 1); return; }
    setShowSummary(false);
    setSaving(true);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      setSaving(false);
      toast({ tone: 'success', title: t('บันทึกแล้ว', 'Saved'), description: t('การตั้งค่าโปรเจกต์ถูกบันทึกเรียบร้อย', 'Project settings were saved.') });
    }, 600);
  };

  const reset = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setV(INITIAL);
    setInvalid({});
    setShowSummary(false);
    setSaving(false);
  };

  return (
    <PatternPage title={t('ตั้งค่าโปรเจกต์', 'Project settings')} description={t('การเปลี่ยนแปลงจะมีผลกับสมาชิกทุกคน', 'Changes apply to every member.')}>
      <Card className="max-w-prose">
        <form noValidate onSubmit={submit} className="flex flex-col gap-stack-lg">
          {showSummary && errors.length > 0 && (
            <Alert ref={summaryRef} tabIndex={-1} role="alert" tone="danger" title={t(`กรุณาแก้ไข ${errors.length} รายการ`, errors.length === 1 ? 'Fix 1 field' : `Fix ${errors.length} fields`)}>
              <ul className="list-disc ps-inset-md">
                {errors.map((f) => <li key={f}><a href={`#pattern-${f}`} className="underline underline-offset-2">{messages[f]}</a></li>)}
              </ul>
            </Alert>
          )}

          <Field id="pattern-name" label={t('ชื่อโปรเจกต์', 'Project name')} hint={t('แสดงให้สมาชิกทุกคนเห็น', 'Visible to all members')} required error={invalid.name ? messages.name : undefined}>
            <Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} onBlur={() => blur('name')} />
          </Field>
          <Field id="pattern-email" label={t('อีเมลสำหรับแจ้งเตือน', 'Notification email')} required error={invalid.email ? messages.email : undefined}>
            <Input type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} onBlur={() => blur('email')} />
          </Field>
          <Field id="pattern-province" label={t('จังหวัดที่ตั้ง', 'Province')} required error={invalid.province ? messages.province : undefined}>
            <Select
              native
              value={v.province}
              onValueChange={(province) => { setV({ ...v, province }); setInvalid((cur) => ({ ...cur, province: false })); }}
              options={[{ value: 'bkk', label: t('กรุงเทพมหานคร', 'Bangkok') }, { value: 'cnx', label: t('เชียงใหม่', 'Chiang Mai') }, { value: 'kkn', label: t('ขอนแก่น', 'Khon Kaen') }]}
            />
          </Field>
          <RadioGroup legend={t('แพ็กเกจ', 'Plan')} variant="card" value={v.plan} onValueChange={(plan) => setV({ ...v, plan })}>
            <Radio value="team" label={t('ทีม', 'Team')} description={t('สมาชิกสูงสุด 10 คน', 'Up to 10 members')} />
            <Radio value="business" label={t('ธุรกิจ', 'Business')} description={t('ไม่จำกัดสมาชิก พร้อมสิทธิ์ผู้ดูแล', 'Unlimited members, admin roles')} />
          </RadioGroup>
          <Switch label={t('แจ้งเตือนทางอีเมล', 'Email notifications')} description={t('สรุปกิจกรรมทุกเช้าวันจันทร์', 'Activity summary every Monday')} checked={v.notify} onCheckedChange={(notify) => setV({ ...v, notify })} />

          <div className="flex flex-wrap justify-end gap-inline-sm border-t border-border-subtle pt-inset-md">
            <Button variant="ghost" type="button" onClick={reset}>{t('ยกเลิก', 'Cancel')}</Button>
            <Button type="submit" loading={saving} loadingLabel={t('กำลังบันทึก…', 'Saving…')}>{saving ? t('กำลังบันทึก…', 'Saving…') : t('บันทึก', 'Save')}</Button>
          </div>
        </form>
      </Card>
      <Toaster />
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Form with error summary',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** any form that saves data (settings, sign-up, create/edit).

**Layout:** a single column, max width \`size.container.prose\`. The label sits above each control, with "(required)" from DS strings. A hint sits under the control and the error under the hint. Related choices go in a \`RadioGroup\` (cards when options need descriptions). Actions sit at the bottom right after a divider: **Cancel** (ghost), then the **primary** button last.

**Flow:**
1. **Validate on blur** per field. Never on every keystroke.
2. **On submit with errors**, show an **error summary** (\`Alert role="alert"\`) at the top. It lists every error as a link to its field, and **focus moves to it**. The count is pluralized per language.
3. **On submit without errors**, the button shows its loading state ("Saving…", \`aria-busy\`), then a **success Toast** confirms. The form stays on screen.

**Don't** disable the Save button until the form is valid (users can't discover what's wrong). **Don't** use a toast for validation errors. Errors belong next to the fields.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Flow: StoryObj = {
  render: () => <SettingsForm />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    dismissToast();
    // Blur validation
    const name = canvas.getByLabelText(new RegExp(t('ชื่อโปรเจกต์', 'Project name')));
    await userEvent.clear(name);
    await userEvent.tab();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    // Submit with errors → summary gets focus, links jump to fields
    await userEvent.click(canvas.getByRole('button', { name: t('บันทึก', 'Save') }));
    const summary = await canvas.findByRole('alert');
    await waitFor(() => expect(summary).toHaveFocus());
    await expect(summary).toHaveTextContent(t('กรุณาแก้ไข 2 รายการ', 'Fix 2 fields'));
    // Fix and resubmit → success toast
    await userEvent.type(name, 'Atlas');
    await userEvent.selectOptions(canvas.getByLabelText(new RegExp(t('จังหวัดที่ตั้ง', 'Province'))), 'cnx');
    await userEvent.click(canvas.getByRole('button', { name: t('บันทึก', 'Save') }));
    await expect((await within(document.body).findAllByText(t('บันทึกแล้ว', 'Saved'), {}, { timeout: 3000 }))[0]).toBeInTheDocument();
    await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
  },
};
