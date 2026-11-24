import { ProjectsOverview } from '@/components/projects-overview';
import { projectsData } from '@/lib/projects';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Projects</h1>
        <p className="m-0 max-w-3xl text-body-md text-text-secondary">
          Every project built on <code>@pongpakbn/*</code> that is registered here, with the design-system versions it has installed
          compared with the versions in the design system repository. This site is read-only: a project's page is built from the
          manifest the project publishes on every deploy.
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-x-inline-lg gap-y-stack-xs p-0 text-body-sm text-text-secondary">
          <li><strong className="font-medium text-text-primary">Current</strong>: the same version as the repository</li>
          <li><strong className="font-medium text-text-primary">Behind</strong>: same major, lower minor or patch</li>
          <li><strong className="font-medium text-text-primary">Outdated</strong>: a lower major</li>
          <li><strong className="font-medium text-text-primary">Unknown</strong>: ahead, or not published from the repository</li>
        </ul>
      </div>
      <ProjectsOverview data={projectsData} />
    </div>
  );
}
