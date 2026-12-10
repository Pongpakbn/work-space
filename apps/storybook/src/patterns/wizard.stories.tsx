import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { Alert, Button, Card, Field, Input, Stepper } from '@pongpakbn/ui';
import { PatternPage, pick, useT } from './_shared.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Wizard() {
  const t = useT();
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ name: '', email: '', city: '' });
  const [showError, setShowError] = useState(false);
  const [errorAttempts, setErrorAttempts] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  const steps = [
    { id: 'who', label: t('ข้อมูลทั่วไป', 'Details') },
    { id: 'where', label: t('ที่อยู่', 'Address') },
    { id: 'confirm', label: t('ยืนยัน', 'Review') },
  ];
  const nameInvalid = !v.name.trim();
  const emailInvalid = !EMAIL_RE.test(v.email.trim());
  const cityInvalid = !v.city.trim();
  const valid = [!nameInvalid && !emailInvalid, !cityInvalid, true];

  // Move focus to the step heading on every step change so screen-reader and keyboard users land
  // on the new content (not on the Next button that no longer means the same thing).
  useEffect(() => { if (first.current) { first.current = false; return; } heading.current?.focus(); }, [step]);
  useEffect(() => { if (errorAttempts) alertRef.current?.focus(); }, [errorAttempts]);

  const next = () => {
    if (!valid[step]) {
      setShowError(true);
      setErrorAttempts((n) => n + 1);
      return;
    }
    setShowError(false);
    setStep((s) => s + 1);
  };

  return (
    <PatternPage title={t('สร้างบัญชีลูกค้า', 'New customer')}>
      <Stepper label={t('ขั้นตอน', 'Steps')} current={step} steps={steps} statusText={{ complete: t('เสร็จแล้ว', 'Completed'), current: t('ขั้นตอนปัจจุบัน', 'Current step') }} />
      <Card className="max-w-prose">
        {submitted ? (
          <div className="flex flex-col gap-stack-lg">
            <Alert role="status" tone="success" title={t('สร้างบัญชีลูกค้าแล้ว', 'Customer created')}>
              {t(`เพิ่ม ${v.name} เรียบร้อยแล้ว`, `${v.name} has been added.`)}
            </Alert>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => { setSubmitted(false); setStep(0); setV({ name: '', email: '', city: '' }); setShowError(false); }}>
                {t('สร้างรายการใหม่', 'Create another')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-stack-lg">
            <h3 ref={heading} tabIndex={-1} className="text-heading-md text-text-primary outline-none">{t(`ขั้นตอนที่ ${step + 1} จาก ${steps.length}`, `Step ${step + 1} of ${steps.length}`)}: {steps[step]!.label}</h3>
            {showError && <Alert ref={alertRef} tabIndex={-1} role="alert" tone="danger" title={t('กรอกข้อมูลที่จำเป็นก่อนไปต่อ', 'Complete the required fields to continue')} />}
            {step === 0 && (
              <>
                <Field label={t('ชื่อ', 'Name')} required error={showError && nameInvalid ? t('กรอกชื่อ', 'Enter a name') : undefined}>
                  <Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" />
                </Field>
                <Field label={t('อีเมล', 'Email')} required error={showError && emailInvalid ? t('กรอกอีเมลให้ถูกต้อง เช่น name@example.com', 'Enter an email like name@example.com') : undefined}>
                  <Input type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} autoComplete="email" />
                </Field>
              </>
            )}
            {step === 1 && (
              <Field label={t('เมือง', 'City')} required error={showError && cityInvalid ? t('กรอกเมือง', 'Enter a city') : undefined}>
                <Input value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} autoComplete="address-level2" />
              </Field>
            )}
            {step === 2 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-inline-md gap-y-stack-xs text-body-md">
                <dt className="text-text-secondary">{t('ชื่อ', 'Name')}</dt><dd>{v.name}</dd>
                <dt className="text-text-secondary">{t('อีเมล', 'Email')}</dt><dd>{v.email}</dd>
                <dt className="text-text-secondary">{t('เมือง', 'City')}</dt><dd>{v.city}</dd>
              </dl>
            )}
            <div className="flex flex-wrap justify-between gap-inline-sm border-t border-border-subtle pt-inset-md">
              <Button variant="ghost" disabled={step === 0} onClick={() => { setShowError(false); setStep((s) => s - 1); }}>{t('ย้อนกลับ', 'Back')}</Button>
              {step < steps.length - 1 ? <Button onClick={next}>{t('ถัดไป', 'Next')}</Button> : <Button onClick={() => setSubmitted(true)}>{t('สร้างบัญชี', 'Create customer')}</Button>}
            </div>
          </div>
        )}
      </Card>
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Multi-step form',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** long forms that split naturally into 2–5 steps. Fewer than 2 steps is just a form; more than 5 should be reconsidered.

- \`Stepper\` shows where you are (text and \`aria-current="step"\`, never color only). It does **not** navigate: the page owns Back/Next.
- Each step has a heading, "Step n of N: name". **Focus moves to it** when the step changes.
- Validate when **Next** is pressed, and show what is missing in a \`role="alert"\`. Back never validates and never loses what was typed.
- The last step is a **review** of everything entered, then the single submit action.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Flow: StoryObj = {
  render: () => <Wizard />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await userEvent.click(canvas.getByRole('button', { name: t('ถัดไป', 'Next') }));
    await expect(await canvas.findByRole('alert')).toBeInTheDocument();
    await userEvent.type(canvas.getByLabelText(new RegExp(t('ชื่อ', 'Name'))), 'Somchai');
    await userEvent.type(canvas.getByLabelText(new RegExp(t('อีเมล', 'Email'))), 'a@b.co');
    await userEvent.click(canvas.getByRole('button', { name: t('ถัดไป', 'Next') }));
    const heading = await canvas.findByRole('heading', { name: new RegExp(t('ที่อยู่', 'Address')) });
    await waitFor(() => expect(heading).toHaveFocus());
    await expect(canvas.getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'step');
  },
};
