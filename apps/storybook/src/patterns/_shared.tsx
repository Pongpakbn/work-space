// Shared helpers for pattern stories: bilingual sample data, so patterns render in th and en.
import { useT } from '../../../../packages/ui/src/test/story-i18n.js';
export { pick, useT } from '../../../../packages/ui/src/test/story-i18n.js';

export type Status = 'success' | 'warning' | 'danger' | 'info';

export interface Project {
  id: string;
  name: string;
  owner: string;
  status: Status;
  statusLabel: string;
  updated: string;
}

export function useProjects(): Project[] {
  const t = useT();
  return [
    { id: 'atlas', name: 'Atlas', owner: t('ทีมออกแบบ', 'Design team'), status: 'success', statusLabel: t('เสร็จแล้ว', 'Done'), updated: t('14 พ.ย. 2569', '14 Nov 2026') },
    { id: 'beacon', name: 'Beacon', owner: t('ทีมการตลาด', 'Marketing'), status: 'warning', statusLabel: t('รอตรวจสอบ', 'In review'), updated: t('12 พ.ย. 2569', '12 Nov 2026') },
    { id: 'comet', name: 'Comet', owner: t('ทีมวิศวกรรม', 'Engineering'), status: 'danger', statusLabel: t('ติดปัญหา', 'Blocked'), updated: t('9 พ.ย. 2569', '9 Nov 2026') },
    { id: 'delta', name: 'Delta', owner: t('ทีมขาย', 'Sales'), status: 'info', statusLabel: t('กำลังทำ', 'In progress'), updated: t('2 พ.ย. 2569', '2 Nov 2026') },
  ];
}

/** Page frame used by every pattern: title, optional description and actions. */
export function PatternPage({ title, description, actions, children }: { title: string; description?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-content flex-col gap-stack-lg">
      <header className="flex flex-wrap items-end justify-between gap-stack-sm">
        <div className="flex flex-col gap-stack-xs">
          <h2 className="text-heading-lg text-text-primary">{title}</h2>
          {description && <p className="text-body-md text-text-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-inline-sm">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
