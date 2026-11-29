import Image from 'next/image';
import { CLOVORK_LOGO_SRC, WORKSPACE_LOGO_SRC } from '@/lib/project-logos';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@pongpakbn/ui';

const logos = [
  { id: 'workspace', name: 'Workspace', description: 'หน้ารวมและติดตามโปรเจกต์', src: WORKSPACE_LOGO_SRC, pixels: 512, href: '/' },
  { id: 'vaultessed', name: 'Vaultessed', description: 'การเงินส่วนบุคคล', src: '/logos/vaultessed.png', pixels: 176, href: 'https://vaultessed.vercel.app/' },
  { id: 'riphsa', name: 'RiPhSa', description: 'เรียนภาษาและทบทวนคำศัพท์', src: '/logos/riphsa.png', pixels: 512, href: 'https://riphsa.vercel.app/' },
  { id: 'clovork', name: 'Clovork', description: 'จับเวลาโฟกัสแบบ Pomodoro', src: CLOVORK_LOGO_SRC, pixels: 512, href: 'https://clovork.vercel.app/' },
] as const;

export function ProjectLogosGallery() {
  return (
    <section aria-labelledby="logo" className="flex flex-col gap-stack-md">
      <div className="flex flex-col gap-stack-xs">
        <h2 id="logo" className="m-0 text-heading-md text-text-primary">Logo <span className="text-body-md font-normal text-text-secondary">({logos.length})</span></h2>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">โลโก้ประจำโปรเจกต์ใน Workspace</p>
      </div>
      <div className="grid gap-stack-md sm:grid-cols-2 xl:grid-cols-4">
        {logos.map(logo => (
          <Card key={logo.id} data-project-logo={logo.id}>
            <CardContent className="items-center justify-center rounded-container-md bg-background-subtle py-stack-lg">
              <div className="size-[9rem] rounded-container-md bg-surface-card p-inset-md dark:bg-surface-inverse">
                <Image src={logo.src} alt={`โลโก้ ${logo.name}`} width={logo.pixels} height={logo.pixels} className="size-full object-contain" />
              </div>
            </CardContent>
            <CardHeader>
              <CardTitle as="h3">{logo.name}</CardTitle>
              <CardDescription>{logo.description}</CardDescription>
            </CardHeader>
            <a href={logo.href} target="_blank" rel="noopener noreferrer" className="wds-focus-ring w-fit rounded-container-sm text-body-sm text-text-link underline underline-offset-2">เปิด {logo.name}</a>
          </Card>
        ))}
      </div>
    </section>
  );
}
