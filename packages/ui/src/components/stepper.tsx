'use client';
// Stepper — contract: docs/architecture/05 §Stepper. Progress through a multi-step flow (wizard).
// An ordered list; the current step has aria-current="step"; completed/upcoming are announced in
// text, never by color alone. Display only: the page owns navigation (Back / Next buttons).
// The screen-reader status words come from WdsProvider (stepComplete / stepCurrent) like every other component's
// built-in text; pass statusText only to override them.
import type { ReactNode } from 'react';
import { CheckIcon } from '@pongpakbn/icons';
import { cn } from '../lib/cn.js';
import { useWdsI18n } from '../i18n/provider.js';

export interface StepperStep {
  id: string;
  label: ReactNode;
  description?: ReactNode;
}

export interface StepperProps {
  steps: StepperStep[];
  /** Zero-based index of the current step. */
  current: number;
  /** Accessible name for the list ("Steps"). */
  label: string;
  /** Overrides the screen-reader suffixes; by default they come from WdsProvider ("เสร็จแล้ว" / "Completed"). */
  statusText?: { complete: string; current: string };
  className?: string;
}

export function Stepper({ steps, current, label, statusText: statusOverride, className }: StepperProps) {
  const { t } = useWdsI18n();
  const statusText = statusOverride ?? { complete: t.stepComplete, current: t.stepCurrent };
  return (
    <ol data-slot="stepper" aria-label={label} className={cn('m-0 flex list-none flex-col gap-stack-sm p-0 sm:flex-row sm:gap-inline-md', className)}>
      {steps.map((s, i) => {
        const done = i < current;
        const isCurrent = i === current;
        return (
          <li key={s.id} aria-current={isCurrent ? 'step' : undefined} className="flex flex-1 items-start gap-inline-sm">
            <span
              aria-hidden="true"
              className={cn(
                'flex size-control-sm shrink-0 items-center justify-center rounded-pill border text-label-md tabular-nums',
                done && 'border-transparent bg-interactive-selected-foreground text-text-inverse',
                isCurrent && 'border-interactive-selected-foreground bg-interactive-selected text-interactive-selected-foreground',
                !done && !isCurrent && 'border-border-default text-text-secondary',
              )}
            >
              {done ? <CheckIcon size="sm" /> : i + 1}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={cn('text-label-md', isCurrent ? 'text-text-primary' : 'text-text-secondary')}>
                {s.label}
                {(done || isCurrent) && <span className="sr-only"> ({done ? statusText.complete : statusText.current})</span>}
              </span>
              {s.description && <span className="text-body-sm text-text-secondary">{s.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
