import { icons, type IconName } from '@pongpakbn/icons';
import { accentClass } from '@/lib/accent';

const SIZES = { sm: 'size-7 rounded-control-sm', md: 'size-9 rounded-control-md', lg: 'size-12 rounded-container-sm' } as const;

/** The project's icon on a tinted tile in its accent colour. Decorative: the name is always next to it. */
export function ProjectMark({ id, icon, accent, size = 'md' }: { id: string; icon: string; accent?: number | null; size?: keyof typeof SIZES }) {
  const Icon = icons[icon as IconName] ?? icons.grid;
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${SIZES[size]} ${accentClass(id, accent)}`}>
      <Icon size={size === 'lg' ? 'lg' : 'md'} />
    </span>
  );
}
