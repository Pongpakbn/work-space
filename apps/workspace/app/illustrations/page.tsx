import type { Metadata } from 'next';
import { IllustrationsGallery } from '@/components/illustrations-gallery';

export const metadata: Metadata = { title: 'Illustrations · Workspace' };

export default function IllustrationsPage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Illustrations</h1>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          Prototype. Hand-drawn illustrations every project can use: one ink line in the text colour, so they follow the brand and
          light or dark mode. Drawn clean in <code>packages/illustrations/src</code>, then given the hand-drawn line by a build step.
        </p>
      </div>
      <IllustrationsGallery />
    </div>
  );
}
