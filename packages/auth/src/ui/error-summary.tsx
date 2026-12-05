'use client';
import type { Ref } from 'react';
import { Alert } from '@pongpakbn/ui';
import { useAuthI18n } from '../i18n/provider.js';

export interface ErrorSummaryItem {
  /** Field id, used by the fragment link and to move focus. */
  id: string;
  label: string;
}

export interface ErrorSummaryProps {
  items: readonly ErrorSummaryItem[];
  ref?: Ref<HTMLDivElement>;
}

/** Shown only when two or more fields are invalid; focus moves here on submit. */
export function ErrorSummary({ items, ref }: ErrorSummaryProps) {
  const { t } = useAuthI18n();
  if (items.length < 2) return null;
  return (
    <Alert ref={ref} tabIndex={-1} tone="danger" title={t('auth.common.errorSummary.title', { count: items.length })}>
      <ul className="m-0 flex list-disc flex-col gap-stack-xs ps-inset-md">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="underline underline-offset-2"
              onClick={(event) => {
                event.preventDefault();
                const field = document.getElementById(item.id);
                field?.focus();
                field?.scrollIntoView({ block: 'center' });
              }}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </Alert>
  );
}
