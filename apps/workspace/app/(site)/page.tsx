import { ProjectsHome } from '@/components/projects-home';
import { projectsData } from '@/lib/projects';

export default function HomePage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Projects</h1>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          Every project built on <code>@pongpakbn/*</code>, with the versions it has installed against the repository.
        </p>
      </div>
      <ProjectsHome data={projectsData} />
    </div>
  );
}
