import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { EyeIcon, EyeOffIcon } from '@pongpakbn/icons';
import { Alert, Button, Card, Field, IconButton, Input, Tabs, TabsContent, TabsList, TabsTrigger } from '@pongpakbn/ui';
import { PatternPage, pick, useT } from './_shared.js';

function PasswordInput({ autoComplete, label }: { autoComplete: 'current-password' | 'new-password'; label: string }) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <Input
      name="password"
      type={shown ? 'text' : 'password'}
      autoComplete={autoComplete}
      suffix={
        // Toggle button: the label stays the same ("Show password") and aria-pressed carries the state.
        <IconButton variant="ghost" size="sm" label={`${t('แสดง', 'Show')} ${label}`} aria-pressed={shown} onClick={() => setShown((s) => !s)} icon={shown ? <EyeOffIcon size="sm" /> : <EyeIcon size="sm" />} />
      }
    />
  );
}

function AuthPage() {
  const t = useT();
  const [step, setStep] = useState<'credentials' | 'otp' | 'verified'>('credentials');
  const [error, setError] = useState(false);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const otpAlertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (otpAttempts) otpAlertRef.current?.focus();
  }, [otpAttempts]);

  const submitCredentials = (e: FormEvent) => {
    e.preventDefault();
    setError(false);
    setStep('otp');
  };
  const submitOtp = (e: FormEvent) => {
    e.preventDefault();
    const code = new FormData(e.currentTarget as HTMLFormElement).get('otp');
    const valid = /^\d{6}$/.test(String(code));
    if (!valid) {
      setError(true);
      setOtpAttempts((n) => n + 1);
      return;
    }
    setError(false);
    setStep('verified');
  };

  return (
    <PatternPage title={t('เข้าสู่ระบบ', 'Sign in')}>
      <Card className="max-w-prose">
        {step === 'credentials' ? (
          <Tabs defaultValue="signin">
            <TabsList aria-label={t('เข้าสู่ระบบหรือสมัครสมาชิก', 'Sign in or sign up')}>
              <TabsTrigger value="signin">{t('เข้าสู่ระบบ', 'Sign in')}</TabsTrigger>
              <TabsTrigger value="signup">{t('สมัครสมาชิก', 'Sign up')}</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <form onSubmit={submitCredentials} className="flex flex-col gap-stack-lg pt-inset-md">
                <Field label={t('อีเมล', 'Email')} required><Input name="email" type="email" autoComplete="username" /></Field>
                <Field label={t('รหัสผ่าน', 'Password')} required><PasswordInput autoComplete="current-password" label={t('รหัสผ่าน', 'password')} /></Field>
                <Button type="submit" fullWidth>{t('เข้าสู่ระบบ', 'Sign in')}</Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={submitCredentials} className="flex flex-col gap-stack-lg pt-inset-md">
                <Field label={t('ชื่อ', 'Name')} required><Input name="name" autoComplete="name" /></Field>
                <Field label={t('อีเมล', 'Email')} required><Input name="email" type="email" autoComplete="username" /></Field>
                <Field label={t('รหัสผ่าน', 'Password')} hint={t('อย่างน้อย 12 ตัวอักษร วางจาก password manager ได้', 'At least 12 characters. Pasting from a password manager works.')} required>
                  <PasswordInput autoComplete="new-password" label={t('รหัสผ่าน', 'password')} />
                </Field>
                <Button type="submit" fullWidth>{t('สมัครสมาชิก', 'Create account')}</Button>
              </form>
            </TabsContent>
          </Tabs>
        ) : step === 'otp' ? (
          <form onSubmit={submitOtp} noValidate className="flex flex-col gap-stack-lg">
            {error && (
              <Alert ref={otpAlertRef} tabIndex={-1} role="alert" tone="danger" title={t('รหัสไม่ถูกต้อง', 'That code is not valid')}>
                {t('กรอกตัวเลข 6 หลักจากข้อความที่ได้รับ', 'Enter the 6-digit code from your message.')}
              </Alert>
            )}
            {/* One field, not six boxes: pasting and autofill work, and nothing has to be memorised or retyped (WCAG 3.3.8). */}
            <Field label={t('รหัสยืนยัน 6 หลัก', '6-digit verification code')} hint={t('ส่งไปที่อีเมลของคุณแล้ว วางรหัสได้', 'Sent to your email. You can paste it.')} required error={error ? t('กรอกตัวเลข 6 หลัก', 'Enter 6 digits') : undefined}>
              <Input name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]*" />
            </Field>
            <Button type="submit" fullWidth>{t('ยืนยัน', 'Verify')}</Button>
            <Button variant="ghost" type="button" onClick={() => { setError(false); setStep('credentials'); }}>{t('กลับ', 'Back')}</Button>
          </form>
        ) : (
          <div className="flex flex-col gap-stack-lg">
            <Alert role="status" tone="success" title={t('ยืนยันตัวตนสำเร็จ', 'Signed in')}>
              {t('กำลังพาคุณไปยังพื้นที่ทำงานของคุณ', 'Your verification code was accepted.')}
            </Alert>
            <Button variant="secondary" type="button" onClick={() => { setError(false); setStep('credentials'); }}>
              {t('กลับไปหน้าเข้าสู่ระบบ', 'Back to sign in')}
            </Button>
          </div>
        )}
      </Card>
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Sign in & sign up',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** authentication screens.

- Correct \`autocomplete\` tokens (\`username\`, \`current-password\`, \`new-password\`, \`one-time-code\`) so password managers fill and offer to save.
- **Never block paste** in any field. The one-time code is **one** input (not six boxes) so paste and SMS autofill work, which satisfies WCAG 3.3.8 Accessible Authentication.
- A show/hide toggle for the password is an \`aria-pressed\` icon button with a text label.
- Errors state what to do ("Enter 6 digits"), appear as a focused \`role="alert"\`, and never reveal whether an email exists.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Flow: StoryObj = {
  render: () => <AuthPage />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const password = canvas.getByLabelText(new RegExp(`^${t('รหัสผ่าน', 'Password')}`), { selector: 'input' });
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await expect(password).toHaveAttribute('type', 'password');
    await userEvent.click(canvas.getByRole('button', { name: new RegExp(t('แสดง', 'Show')) }));
    await expect(password).toHaveAttribute('type', 'text');
    await userEvent.type(canvas.getByLabelText(new RegExp(t('อีเมล', 'Email'))), 'a@b.co');
    await userEvent.type(password, 'secret-password');
    await userEvent.click(canvas.getByRole('button', { name: new RegExp(`^${t('เข้าสู่ระบบ', 'Sign in')}$`) }));
    const otp = await canvas.findByLabelText(new RegExp(t('รหัสยืนยัน', 'verification code')));
    await expect(otp).toHaveAttribute('autocomplete', 'one-time-code');
  },
};
