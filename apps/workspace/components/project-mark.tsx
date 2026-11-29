import Image from 'next/image';
import { icons, type IconName } from '@pongpakbn/icons';
import { accentClass } from '@/lib/accent';
import { PROJECT_LOGOS } from '@/lib/project-logos';

const SIZES = { sm: 'size-[1.75rem] rounded-control-sm', md: 'size-[2.25rem] rounded-control-md', lg: 'size-[3rem] rounded-container-sm' } as const;

/** The project's mark beside its name, using the selected logo where available. */
export function ProjectMark({ id, icon, accent, size = 'md' }: { id: string; icon: string; accent?: number | null; size?: keyof typeof SIZES }) {
  const src = PROJECT_LOGOS[id];
  if (src) {
    const pixels = size === 'lg' ? 48 : size === 'md' ? 36 : 28;
    return (
      <span aria-hidden="true" data-project-logo={id} className={`inline-flex shrink-0 items-center justify-center bg-surface-card p-[2px] dark:bg-surface-inverse ${SIZES[size]}`}>
        <Image src={src} alt="" width={pixels} height={pixels} className="size-full object-contain" />
      </span>
    );
  }
  const Icon = icons[icon as IconName] ?? icons.grid;
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${SIZES[size]} ${accentClass(id, accent)}`}>
      <Icon size={size === 'lg' ? 'lg' : 'md'} />
    </span>
  );
}
