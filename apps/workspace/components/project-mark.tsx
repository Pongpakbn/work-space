import { icons, type IconName } from '@pongpakbn/icons';
import { accentClass } from '@/lib/accent';

const SIZES = { sm: 'size-[1.75rem] rounded-control-sm', md: 'size-[2.25rem] rounded-control-md', lg: 'size-[3rem] rounded-container-sm' } as const;

/** The project's icon on a tinted tile in its accent colour. Decorative: the name is always next to it. */
export function ProjectMark({ id, icon, accent, size = 'md' }: { id: string; icon: string; accent?: number | null; size?: keyof typeof SIZES }) {
  const Icon = icons[icon as IconName] ?? icons.grid;
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${SIZES[size]} ${accentClass(id, accent)}`}>
      <Icon size={size === 'lg' ? 'lg' : 'md'} />
    </span>
  );
}
