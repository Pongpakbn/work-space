import { Skeleton } from '@pongpakbn/ui';

// Shown the moment a project link is clicked, until the page's payload arrives, so a click never looks ignored.
// The shape follows the project page: back link, header (mark, name, badges), summary, links, tabs, three status cards.
export default function ProjectLoading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading the project" className="flex flex-col gap-stack-lg">
      <Skeleton textClass="text-body-sm" className="w-[6rem]" />
      <div className="flex flex-col gap-stack-sm">
        <div className="flex items-center gap-inline-md">
          <Skeleton shape="circle" />
          <Skeleton textClass="text-heading-md" className="w-[12rem]" />
        </div>
        <Skeleton lines={2} className="max-w-prose" />
      </div>
      <Skeleton shape="rect" className="w-[14rem]" />
      <div className="grid gap-stack-sm md:grid-cols-3">
        <Skeleton shape="rect" className="h-[8rem]" />
        <Skeleton shape="rect" className="h-[8rem]" />
        <Skeleton shape="rect" className="h-[8rem]" />
      </div>
    </div>
  );
}
