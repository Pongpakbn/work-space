'use client';
// Form pattern from docs/architecture/06 §6.9: validate on blur, error summary + focus on submit,
// success announced via role="status". All controls come from @pongpakbn/ui.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, AmountInput, Button, Field, Input, Switch } from '@pongpakbn/ui';
import { plural, type Messages } from '@/lib/i18n';
import type { Lang } from '@/lib/theme';

const INITIAL = { name: 'Atlas', email: 'team@example.com', budget: '42000', notify: true };
const MAX_BUDGET = 50000;
// Store WHICH fields are invalid, not the message text, so errors re-translate when the language changes.
type FieldName = 'name' | 'email' | 'budget';
type Errors = Partial<Record<FieldName, boolean>>;

export function SettingsForm({ t, lang }: { t: Messages['settings']; lang: Lang }) {
  const [v, setV] = useState(INITIAL);
  const [errors, setErrors] = useState<Errors>({});
  const [summary, setSummary] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const summaryRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [failedSubmits, setFailedSubmits] = useState(0);

  // Move focus to the error summary after it renders (every failed submit).
  useEffect(() => {
    if (failedSubmits) summaryRef.current?.focus();
  }, [failedSubmits]);

  useEffect(() => () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  }, []);

  const validate = (field?: FieldName): Errors => {
    const all: Errors = {
      name: !v.name.trim(),
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email),
      budget: v.budget !== '' && Number(v.budget) > MAX_BUDGET,
    };
    return field ? { ...errors, [field]: all[field] } : all;
  };

  const onBlurField = (field: FieldName) => {
    const next = validate(field);
    setErrors(next);
    if (!Object.values(next).some(Boolean)) setSummary(false);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (state === 'saving') return;
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      setSummary(true);
      setState('idle');
      setFailedSubmits((n) => n + 1);
      return;
    }
    setSummary(false);
    setState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      setState('saved');
    }, 900);
  };

  const onReset = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setV(INITIAL);
    setErrors({});
    setSummary(false);
    setState('idle');
  };

  const message: Record<FieldName, string> = { name: t.nameError, email: t.emailError, budget: t.budgetError };
  const errorList = (Object.keys(errors) as FieldName[]).filter((k) => errors[k]).map((k) => [k, message[k]] as const);
  const errorFor = (k: FieldName) => (errors[k] ? message[k] : undefined);

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-stack-md">
      {summary && errorList.length > 0 && (
        <Alert ref={summaryRef} tabIndex={-1} role="alert" tone="danger" title={plural(t.errorsTitle, errorList.length, lang)}>
          <ul className="list-disc ps-inset-md">
            {errorList.map(([field, msg]) => (
              <li key={field}>
                <a href={`#settings-${field}`} className="underline underline-offset-2">{msg}</a>
              </li>
            ))}
          </ul>
        </Alert>
      )}
      {state === 'saved' && <Alert role="status" tone="success" title={t.savedTitle}>{t.savedBody}</Alert>}

      <Field id="settings-name" label={t.name} hint={t.nameHint} required error={errorFor('name')}>
        <Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} onBlur={() => onBlurField('name')} />
      </Field>

      <Field id="settings-email" label={t.email} required error={errorFor('email')}>
        <Input
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={v.email}
          onChange={(e) => setV({ ...v, email: e.target.value })}
          onBlur={() => onBlurField('email')}
        />
      </Field>

      <Field id="settings-budget" label={t.budget} hint={t.budgetHint} error={errorFor('budget')}>
        <AmountInput currency="THB" value={v.budget} onValueChange={({ value }) => setV({ ...v, budget: value })} onBlur={() => onBlurField('budget')} />
      </Field>

      <Switch checked={v.notify} onCheckedChange={(notify) => setV({ ...v, notify })} label={t.notify} description={t.notifyHint} />

      <div className="flex flex-wrap justify-end gap-inline-sm border-t border-border-subtle pt-inset-md">
        <Button variant="ghost" onClick={onReset}>
          {t.reset}
        </Button>
        <Button type="submit" loading={state === 'saving'} loadingLabel={t.saving}>
          {state === 'saving' ? t.saving : t.save}
        </Button>
      </div>
    </form>
  );
}
