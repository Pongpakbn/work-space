'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Card, Stack } from '@pongpakbn/ui';

export type AuthStatusTone = 'neutral' | 'danger' | 'success' | 'warning';

const iconTone: Record<AuthStatusTone, string> = {
  neutral: 'text-text-secondary',
  danger: 'text-feedback-danger-icon',
  success: 'text-feedback-success-icon',
  warning: 'text-feedback-warning-icon',
};

export interface AuthCardProps {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  iconTone?: AuthStatusTone;
  children?: ReactNode;
  footer?: ReactNode;
  /** Move focus to the h1 when the card replaces another screen (state change). */
  focusTitle?: boolean;
  /** Extra content between description and children (project context, alerts). */
  before?: ReactNode;
  titleId?: string;
}

export function AuthCard({ title, description, icon, iconTone: tone = 'neutral', children, footer, focusTitle = false, before, titleId }: AuthCardProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusTitle) heading.current?.focus();
  }, [focusTitle]);

  return (
    <Card variant="outlined" padding="none">
      <div className="p-inset-md sm:p-inset-lg">
        <Stack gap="lg">
          {icon && (
            <span aria-hidden="true" className={`inline-flex size-control-lg items-center justify-center self-start rounded-pill bg-background-subtle ${iconTone[tone]}`}>
              {icon}
            </span>
          )}
          <Stack gap="xs">
            <h1 ref={heading} id={titleId} tabIndex={-1} className="m-0 text-heading-md text-text-primary outline-none">
              {title}
            </h1>
            {description && <p className="m-0 text-body-md text-text-secondary">{description}</p>}
          </Stack>
          {before}
          {children}
          {footer}
        </Stack>
      </div>
    </Card>
  );
}
