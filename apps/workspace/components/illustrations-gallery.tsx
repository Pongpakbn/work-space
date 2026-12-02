// Gallery for @pongpakbn/illustrations: the set in use (EmptyState and ErrorState with their illustration slot,
// a welcome card, avatars) and on its own. Every illustration is one ink in currentColor, so it follows the brand
// and light or dark mode with no extra work.
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorState } from '@pongpakbn/ui';
import { ProjectLogosGallery } from './project-logos-gallery';
import { CatLoadingDemo } from './cat-loading-demo';
import { ColorCatProfileDemo } from './color-cat-profile-demo';
import {
  AvatarIllustration,
  CatIllustration,
  DoneIllustration,
  DoodlesIllustration,
  EmptyBoxIllustration,
  ErrorIllustration,
  NoResultsIllustration,
  NotFoundIllustration,
  OfflineIllustration,
  illustrationCatalog,
  illustrationCategories,
  illustrations,
} from '@pongpakbn/illustrations';

export function IllustrationsGallery() {
  return (
    <div className="flex flex-col gap-stack-xl">
      <ProjectLogosGallery />
      <ColorCatProfileDemo />
      <CatLoadingDemo />
      <section aria-labelledby="in-use" className="flex flex-col gap-stack-md">
        <h2 id="in-use" className="m-0 text-heading-md text-text-primary">In use</h2>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          <code>EmptyState</code> and <code>ErrorState</code> take an <code>illustration</code>, shown instead of the icon on page-level
          states. Small states inside a card keep the icon.
        </p>
        <div className="grid gap-stack-md md:grid-cols-3">
          <Card><EmptyState illustration={<EmptyBoxIllustration />} title="ยังไม่มีรายการ" description="เพิ่มรายการแรกแล้วจะเห็นสรุปที่นี่" headingLevel={3} primaryAction={<Button>เพิ่มรายการ</Button>} /></Card>
          <Card><EmptyState variant="no-results" illustration={<NoResultsIllustration />} title="ไม่พบคำที่ค้นหา" description="ลองสะกดใหม่ หรือค้นด้วยคำที่สั้นลง" headingLevel={3} primaryAction={<Button variant="secondary">ล้างการค้นหา</Button>} /></Card>
          <Card><ErrorState kind="not-found" illustration={<NotFoundIllustration />} title="ไม่พบหน้านี้" description="ลิงก์อาจเก่า หรือหน้าถูกย้ายไปแล้ว" headingLevel={3} secondaryAction={<Button>กลับหน้าแรก</Button>} /></Card>
          <Card><ErrorState illustration={<ErrorIllustration />} title="เกิดข้อผิดพลาด" description="มีบางอย่างผิดพลาดในหน้านี้ ลองอีกครั้งได้เลย" headingLevel={3} secondaryAction={<Button>ลองอีกครั้ง</Button>} /></Card>
          <Card><ErrorState kind="offline" illustration={<OfflineIllustration />} title="ไม่มีอินเทอร์เน็ต" description="ลองเปิดใหม่อีกครั้งเมื่อกลับมาออนไลน์" headingLevel={3} secondaryAction={<Button>ลองอีกครั้ง</Button>} /></Card>
          <Card><EmptyState variant="cleared" illustration={<DoneIllustration />} title="ทบทวนครบแล้ว!" description="ทบทวนไป 12 รายการ บันทึกความคืบหน้าแล้ว" headingLevel={3} primaryAction={<Button>กลับหน้าแรก</Button>} /></Card>
        </div>
        <Card className="relative overflow-hidden">
          <DoodlesIllustration className="pointer-events-none absolute -right-stack-sm -top-stack-sm hidden w-[10rem]! opacity-30 md:block" />
          <CardContent className="relative flex flex-col items-start gap-stack-sm py-stack-lg sm:flex-row sm:items-center md:pr-[11rem]">
            <div className="w-[12rem] shrink-0"><CatIllustration /></div>
            <div className="flex flex-col gap-stack-xs">
              <h3 className="m-0 text-heading-sm text-text-primary">ยินดีต้อนรับกลับมา</h3>
              <p className="m-0 max-w-prose text-body-md text-text-secondary">วันนี้มีคำศัพท์รอทบทวน 12 คำ (welcome card: a mascot, with doodles faded into the corner and kept away from the text)</p>
            </div>
          </CardContent>
        </Card>
        <div className="flex flex-wrap items-center gap-stack-md">
          {['w-[3rem]', 'w-[4.5rem]', 'w-[6rem]'].map((w) => (
            <span key={w} className={`aspect-square overflow-hidden rounded-pill border border-border-subtle bg-surface-sunken ${w}`}><AvatarIllustration className="translate-y-[6%] scale-[1.45]" /></span>
          ))}
          <span className="text-body-sm text-text-secondary">Default avatar at three sizes</span>
        </div>
      </section>

      <section aria-labelledby="all" className="flex flex-col gap-stack-md">
        <h2 id="all" className="m-0 text-heading-md text-text-primary">All illustrations</h2>
        {illustrationCategories.map((category) => {
          const items = illustrationCatalog.filter((i) => i.category === category.id);
          return (
            <section key={category.id} aria-labelledby={`category-${category.id}`} className="flex flex-col gap-stack-sm">
              <h3 id={`category-${category.id}`} className="m-0 text-heading-sm text-text-primary">
                {category.title} <span className="text-body-md font-normal text-text-secondary">({items.length})</span>
              </h3>
              <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-3">
                {items.map((i) => {
                  const Art = illustrations[i.name];
                  return (
                    <Card key={i.name}>
                      <CardContent className="pt-stack-md"><div className="mx-auto w-full max-w-[15rem]"><Art /></div></CardContent>
                      <CardHeader>
                        <CardTitle as="h4">{i.title}</CardTitle>
                        <CardDescription><code>{i.name}</code> · {i.use}</CardDescription>
                      </CardHeader>
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })}
      </section>
    </div>
  );
}
