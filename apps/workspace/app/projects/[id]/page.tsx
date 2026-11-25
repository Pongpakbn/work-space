import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectDetail } from '@/components/project-detail';
import { findProject, projectsData } from '@/lib/projects';

// Static export: every shown project gets its page at build time; any other id is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return projectsData.projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const project = findProject((await params).id);
  return { title: project ? `${project.name} · Workspace` : 'Workspace' };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const project = findProject((await params).id);
  if (!project) notFound();
  return (
    <div className="flex flex-col gap-stack-lg">
      <Link href="/" className="text-body-sm text-text-link underline">All projects</Link>
      <ProjectDetail project={project} />
    </div>
  );
}
