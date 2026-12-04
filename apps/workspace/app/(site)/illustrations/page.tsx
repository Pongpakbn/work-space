import type { Metadata } from 'next';
import { IllustrationsGallery } from '@/components/illustrations-gallery';

export const metadata: Metadata = { title: 'Illustrations & logos · Workspace' };

export default function IllustrationsPage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Illustrations &amp; logos</h1>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          Project logos, colorful cat profiles, ink avatars, quiet backgrounds and shared hand-drawn illustrations.
          Explore the profile collection, then use the shared illustrations for loading, empty, error and done states.
        </p>
      </div>
      <IllustrationsGallery />
    </div>
  );
}
