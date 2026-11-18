// Kbd — a keyboard key or shortcut hint ("/", "Space", "Ctrl"). Presentational: it names a key, it is not a control.
// Use it beside the action it triggers ("Search /"), never as the only way to find that action.
// Text stays at the caption size (12px): smaller keycaps are hard to read, especially Thai next to them.
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn.js';

export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'inline-flex min-w-[1.5em] items-center justify-center rounded-control-sm border border-b-2 border-border-default bg-surface-card px-inline-xs py-px font-mono text-caption leading-none text-text-secondary',
        className,
      )}
      {...props}
    />
  );
}
