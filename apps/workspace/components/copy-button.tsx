'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckIcon, CopyIcon } from '@pongpakbn/icons';

/** Copies text to the clipboard and reports `copied` for a moment. Stays false when the clipboard is not available. */
export function useCopied(ms = 1600) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), ms);
  }, [ms]);
  return [copied, copy] as const;
}

const base = 'wds-focus-ring inline-flex shrink-0 items-center gap-inline-xs rounded-control-sm text-caption text-text-secondary transition-colors hover:text-text-primary';

/** A small copy button: the icon at rest, "Copied" for a moment after. `children` replaces the default idle text (none). */
export function CopyButton({ text, label, children, className = '' }: { text: string; label: string; children?: ReactNode; className?: string }) {
  const [copied, copy] = useCopied();
  return (
    <button type="button" aria-label={label} onClick={() => void copy(text)} className={`${base} px-inset-xs py-[2px] hover:bg-background-subtle ${className}`}>
      {copied ? <CheckIcon size="sm" aria-hidden="true" /> : <CopyIcon size="sm" aria-hidden="true" />}
      {copied ? <span role="status">Copied</span> : children}
    </button>
  );
}
