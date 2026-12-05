import { AppShell } from '@/components/app-shell';
import { projectsData } from '@/lib/projects';

// Optional: where the design system Storybook is deployed. Without it the header shows no Storybook link.
const STORYBOOK_URL = process.env.NEXT_PUBLIC_STORYBOOK_URL;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const projects = projectsData.projects.map(({ id, name, icon, accent }) => ({ id, name, icon, accent }));
  return <AppShell projects={projects} storybookUrl={STORYBOOK_URL}>{children}</AppShell>;
}
