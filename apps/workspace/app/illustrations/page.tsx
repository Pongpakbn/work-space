import type { Metadata } from 'next';
import { IllustrationsGallery } from '@/components/illustrations-gallery';

export const metadata: Metadata = { title: 'Illustrations · Workspace' };

export default function IllustrationsPage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Illustrations</h1>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          Hand-drawn illustrations every project can use (@pongpakbn/illustrations), in the Notionaly style: one brush-pen ink in the text colour, so
          they follow the brand and light or dark mode. Use them on page-level empty, error and done states; see docs 12.
        </p>
      </div>
      <IllustrationsGallery />
    </div>
  );
}
