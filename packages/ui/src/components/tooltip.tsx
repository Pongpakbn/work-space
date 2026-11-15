'use client';
// Tooltip — contract: docs/architecture/05 §Tooltip. Plain text only; shows on hover AND focus,
// Esc closes, hoverable (WCAG 1.4.13). Never the only place essential information lives.
import type { ReactElement } from 'react';
import { Tooltip as T } from 'radix-ui';
import { cn } from '../lib/cn.js';

export interface TooltipProps {
  content: string;
  children: ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  delayDuration?: number;
  /** Controlled open state (tests, guided tours). */
  open?: boolean;
  className?: string;
}

export function Tooltip({ content, children, side = 'top', delayDuration = 600, open, className }: TooltipProps) {
  return (
    <T.Provider delayDuration={delayDuration} skipDelayDuration={300}>
      <T.Root open={open}>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal>
          <T.Content
            data-slot="tooltip"
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className={cn(
              'z-tooltip max-w-prose rounded-control-sm bg-surface-inverse px-inline-sm py-inset-xs text-caption text-text-inverse shadow-overlay',
              'motion-safe:transition-opacity motion-safe:duration-moderate',
              className,
            )}
          >
            {content}
          </T.Content>
        </T.Portal>
      </T.Root>
    </T.Provider>
  );
}
