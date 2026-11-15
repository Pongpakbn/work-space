'use client';
// Textarea — contract: docs/architecture/05 §Textarea. With maxLength + showCount, the visible counter
// is linked via aria-describedby, and a polite live region speaks only at 80%, 90% and 100%.
import { useId, useState, type ComponentProps } from 'react';
import { cn } from '../lib/cn.js';
import { format, useWdsI18n } from '../i18n/provider.js';
import { controlBox, useField } from './field.js';

export interface TextareaProps extends ComponentProps<'textarea'> {
  showCount?: boolean;
  invalid?: boolean;
}

const THRESHOLDS = [0.8, 0.9, 1];

export function Textarea({ showCount = false, maxLength, invalid, rows = 3, className, id, value, defaultValue, onChange, disabled, required, ...props }: TextareaProps) {
  const field = useField();
  const { t } = useWdsI18n();
  const countId = useId();
  const [inner, setInner] = useState(String(defaultValue ?? ''));
  const text = value !== undefined ? String(value) : inner;
  const isInvalid = invalid ?? field?.invalid ?? false;
  const counting = showCount && maxLength !== undefined;
  const crossed = counting ? THRESHOLDS.filter((th) => text.length >= Math.ceil(maxLength * th)).length : 0;

  return (
    <div className="flex flex-col gap-stack-xs">
      <textarea
        id={id ?? field?.id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        disabled={disabled ?? field?.disabled}
        required={required ?? field?.required}
        aria-invalid={isInvalid || undefined}
        aria-describedby={[field?.describedBy, counting ? countId : undefined].filter(Boolean).join(' ') || undefined}
        onChange={(e) => {
          if (value === undefined) setInner(e.target.value);
          onChange?.(e);
        }}
        data-slot="control"
        data-invalid={isInvalid}
        className={cn(controlBox, 'min-h-control-lg resize-y px-inline-md py-inset-xs text-body-md outline-none placeholder:text-control-placeholder', className)}
        {...props}
      />
      {counting && (
        <>
          <p id={countId} className="self-end text-caption text-text-secondary tabular-nums">
            {format(t.characterCount, { count: text.length, max: maxLength })}
          </p>
          <span aria-live="polite" className="sr-only">
            {crossed > 0 ? format(t.characterLimit, { remaining: maxLength - text.length }) : ''}
          </span>
        </>
      )}
    </div>
  );
}
