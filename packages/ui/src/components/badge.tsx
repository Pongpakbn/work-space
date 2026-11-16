// Badge — contract: docs/architecture/05 §Badge. Non-interactive status; tone is always paired with
// text (never color alone). Server-component safe.
import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn.js';

const badgeVariants = cva(
  'inline-flex items-center gap-inline-xs whitespace-nowrap rounded-(--wds-badge-radius) border px-(--wds-badge-padding-inline) text-label-sm tabular-nums',
  {
    variants: {
      tone: { neutral: '', brand: '', success: '', warning: '', danger: '', info: '' },
      emphasis: { subtle: '', solid: 'border-transparent' },
      size: { sm: 'h-(--wds-badge-height-sm)', md: 'h-(--wds-badge-height-md)' },
    },
    compoundVariants: [
      { emphasis: 'subtle', tone: 'neutral', className: 'border-border-default bg-background-subtle text-text-secondary' },
      { emphasis: 'subtle', tone: 'brand', className: 'border-transparent bg-action-primary-subtle text-action-primary-subtle-foreground' },
      { emphasis: 'subtle', tone: 'success', className: 'border-feedback-success-border bg-feedback-success-background text-feedback-success-foreground' },
      { emphasis: 'subtle', tone: 'warning', className: 'border-feedback-warning-border bg-feedback-warning-background text-feedback-warning-foreground' },
      { emphasis: 'subtle', tone: 'danger', className: 'border-feedback-danger-border bg-feedback-danger-background text-feedback-danger-foreground' },
      { emphasis: 'subtle', tone: 'info', className: 'border-feedback-info-border bg-feedback-info-background text-feedback-info-foreground' },
      { emphasis: 'solid', tone: 'neutral', className: 'bg-surface-inverse text-text-inverse' },
      { emphasis: 'solid', tone: 'brand', className: 'bg-action-primary-default text-action-primary-foreground' },
      { emphasis: 'solid', tone: 'success', className: 'bg-feedback-success-solid text-feedback-success-on-solid' },
      { emphasis: 'solid', tone: 'warning', className: 'bg-feedback-warning-solid text-feedback-warning-on-solid' },
      { emphasis: 'solid', tone: 'danger', className: 'bg-feedback-danger-solid text-feedback-danger-on-solid' },
      { emphasis: 'solid', tone: 'info', className: 'bg-feedback-info-solid text-feedback-info-on-solid' },
    ],
    defaultVariants: { tone: 'neutral', emphasis: 'subtle', size: 'md' },
  },
);

export interface BadgeProps extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  /** Counts above `max` render as "{max}+". */
  max?: number;
}

export function Badge({ tone, emphasis, size, max, className, children, ...props }: BadgeProps) {
  const content = typeof children === 'number' && max !== undefined && children > max ? `${max}+` : children;
  return (
    <span data-slot="badge" data-tone={tone ?? 'neutral'} className={cn(badgeVariants({ tone, emphasis, size }), className)} {...props}>
      {content}
    </span>
  );
}
