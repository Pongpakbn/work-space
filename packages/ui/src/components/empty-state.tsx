// EmptyState — contract: docs/architecture/05 §EmptyState. Explains why there's no content and what to
// do next. Server-component safe. Never show it while loading (use Skeleton / LoadingState).
import type { ReactNode } from 'react';
import { CheckCircleIcon, PlusIcon, SearchIcon } from '@pongpakbn/icons';
import { StatusPanel, type StatusSize } from './status-panel.js';

export interface EmptyStateProps {
  /** first-use: nothing created yet · no-results: a search/filter matched nothing · cleared: all done. */
  variant?: 'first-use' | 'no-results' | 'cleared';
  title: ReactNode;
  description?: ReactNode;
  /** Replaces the default icon (brand illustrations go here; they're decorative). */
  icon?: ReactNode;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
  size?: StatusSize;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const defaults = {
  'first-use': <PlusIcon />,
  'no-results': <SearchIcon />,
  cleared: <CheckCircleIcon />,
};

export function EmptyState({ variant = 'first-use', title, description, icon, primaryAction, secondaryAction, size, headingLevel, className }: EmptyStateProps) {
  return (
    <StatusPanel
      slot="empty-state"
      media={icon ?? defaults[variant]}
      title={title}
      description={description}
      actions={primaryAction || secondaryAction ? <>{secondaryAction}{primaryAction}</> : undefined}
      size={size}
      headingLevel={headingLevel}
      className={className}
    />
  );
}
