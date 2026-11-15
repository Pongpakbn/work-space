// Card — contract: docs/architecture/05 §Card. Server-component safe (no hooks, no directive).
import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn.js';

const cardVariants = cva('flex flex-col rounded-container-md text-text-primary', {
  variants: {
    variant: {
      outlined: 'border border-border-subtle bg-surface-card',
      elevated: 'border border-border-subtle bg-surface-card shadow-raised',
      filled: 'bg-background-subtle',
    },
    padding: { none: '', sm: 'gap-stack-sm p-inset-sm', md: 'gap-stack-md p-inset-md', lg: 'gap-stack-lg p-inset-lg' },
  },
  defaultVariants: { variant: 'elevated', padding: 'md' },
});

export interface CardProps extends ComponentProps<'div'>, VariantProps<typeof cardVariants> {}

export function Card({ variant, padding, className, ...props }: CardProps) {
  return <div data-slot="card" className={cn(cardVariants({ variant, padding }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-header" className={cn('flex flex-col gap-stack-xs', className)} {...props} />;
}

export function CardTitle({ as: Tag = 'h2', className, ...props }: ComponentProps<'h2'> & { as?: 'h2' | 'h3' | 'h4' }) {
  return <Tag data-slot="card-title" className={cn('text-heading-sm text-text-primary', className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p data-slot="card-description" className={cn('text-body-sm text-text-secondary', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('flex flex-col gap-stack-sm', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-footer" className={cn('flex flex-wrap items-center justify-end gap-inline-sm border-t border-border-subtle pt-inset-md', className)} {...props} />;
}
