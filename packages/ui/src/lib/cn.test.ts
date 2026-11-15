import { describe, expect, it } from 'vitest';
import { extendTailwindMerge } from 'tailwind-merge';
import { cn } from './cn.js';

describe('cn (token-aware tailwind-merge)', () => {
  it('keeps a type role and a text color together', () => {
    expect(cn('text-body-md', 'text-text-primary')).toBe('text-body-md text-text-primary');
  });

  it('documents why the config exists: stock tailwind-merge drops one of them', () => {
    const stock = extendTailwindMerge({});
    expect(stock('text-body-md text-text-primary')).toBe('text-text-primary');
  });

  it('dedupes within a group, last one wins', () => {
    expect(cn('text-text-primary', 'text-text-secondary')).toBe('text-text-secondary');
    expect(cn('p-inset-md', 'p-inset-lg')).toBe('p-inset-lg');
    expect(cn('rounded-control-md', 'rounded-pill')).toBe('rounded-pill');
    expect(cn('shadow-raised', 'shadow-overlay')).toBe('shadow-overlay');
    expect(cn('text-body-md', 'text-heading-lg')).toBe('text-heading-lg');
    expect(cn('z-dropdown', 'z-modal')).toBe('z-modal');
    expect(cn('h-control-md', 'h-control-lg')).toBe('h-control-lg');
  });

  it('lets layout classes from products through untouched', () => {
    expect(cn('flex gap-stack-md', 'w-full', false, undefined, 'mt-stack-lg')).toBe('flex gap-stack-md w-full mt-stack-lg');
  });
});
