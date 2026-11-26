import { ProjectsHome } from '@/components/projects-home';
import { projectsData } from '@/lib/projects';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Projects</h1>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          Every project registered here, with the design-system (<code>@pongpakbn/*</code>) versions it has installed compared
          with the repository. Read-only: a project's page is built from the manifest the project publishes on every deploy.
          <strong className="font-medium text-text-primary"> Current</strong> is the same version, <strong className="font-medium text-text-primary">Behind</strong> a
          lower minor or patch, <strong className="font-medium text-text-primary">Outdated</strong> a lower major, <strong className="font-medium text-text-primary">Unknown</strong> ahead
          of the repository or not published from it, <strong className="font-medium text-text-primary">Not adopted</strong> no <code>@pongpakbn/*</code>{' '}
          package installed yet.
        </p>
      </div>
      <ProjectsHome data={projectsData} />
    </div>
  );
}
