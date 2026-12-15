'use client';
// DataTableToolbar — contract: docs/architecture/05 §DataTableToolbar. The row above a table: a search field with a
// clear button, filter dropdowns, and actions at the end, the same everywhere. It owns no state: the product holds the
// values and filters its rows (or hands them to a server), so it works with DataTable and with Table primitives.
import type { ReactNode } from 'react';
import { SearchIcon, XIcon } from '@pongpakbn/icons';
import { cn } from '../lib/cn.js';
import { useWdsI18n } from '../i18n/provider.js';
import { IconButton } from './icon-button.js';
import { Input } from './input.js';
import { Select, type SelectOption } from './select.js';

export interface DataTableToolbarSearch {
  value: string;
  onChange: (value: string) => void;
  /** Names the field for assistive tech (also the placeholder unless `placeholder` is set). */
  label: string;
  placeholder?: string;
}

export interface DataTableToolbarFilter {
  /** Stable key. */
  id: string;
  /** Names the dropdown. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
}

export interface DataTableToolbarProps {
  search?: DataTableToolbarSearch;
  filters?: readonly DataTableToolbarFilter[];
  /** End side: add button, export, view options. */
  actions?: ReactNode;
  /** Names the toolbar region (default "Table tools"). */
  label?: string;
  className?: string;
}

export function DataTableToolbar({ search, filters, actions, label, className }: DataTableToolbarProps) {
  const { t } = useWdsI18n();
  return (
    <div data-slot="data-table-toolbar" role="search" aria-label={label ?? t.tableTools} className={cn('flex flex-wrap items-center gap-inline-sm', className)}>
      {search && (
        <div className="w-full min-w-0 flex-1 sm:max-w-(--wds-size-sidebar)">
          <Input
            aria-label={search.label}
            placeholder={search.placeholder ?? search.label}
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            prefix={<SearchIcon size="sm" />}
            suffix={search.value ? <IconButton label={t.clearSearch} icon={<XIcon />} size="sm" variant="ghost" tooltip={false} onClick={() => search.onChange('')} /> : undefined}
          />
        </div>
      )}
      {filters?.map((f) => (
        <Select key={f.id} aria-label={f.label} value={f.value} onValueChange={f.onChange} options={f.options} placeholder={f.placeholder ?? f.label} />
      ))}
      {actions && <div className="ms-auto flex items-center gap-inline-sm">{actions}</div>}
    </div>
  );
}
