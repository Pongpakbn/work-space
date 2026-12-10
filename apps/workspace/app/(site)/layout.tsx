import { AppShell } from '@/components/app-shell';
import { projectsData } from '@/lib/projects';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const projects = projectsData.projects.map(({ id, name, icon, accent }) => ({ id, name, icon, accent }));
  return <AppShell projects={projects}>{children}</AppShell>;
}
