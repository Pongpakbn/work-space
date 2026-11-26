// PROTOTYPE gallery for hand-drawn illustrations. Every illustration is drawn in currentColor, so it takes the
// text colour around it and follows the brand and light or dark mode with no extra work.
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@pongpakbn/ui';
import { illustrations, type Illustration } from '@/lib/illustrations.generated';

const byName = Object.fromEntries(illustrations.map((i) => [i.name, i])) as Record<string, Illustration>;

/** Decorative by default (aria-hidden): the heading and text next to it carry the meaning. */
function Art({ name, className = '' }: { name: string; className?: string }) {
  return <span aria-hidden="true" className={`wds-illustration block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: byName[name]!.svg }} />;
}

function EmptyDemo({ name, title, text, action }: { name: string; title: string; text: string; action: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-stack-sm py-stack-lg text-center">
        <Art name={name} className="w-full max-w-[16rem]" />
        <h3 className="m-0 text-heading-sm text-text-primary">{title}</h3>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">{text}</p>
        <Button>{action}</Button>
      </CardContent>
    </Card>
  );
}

export function IllustrationsGallery() {
  return (
    <div className="flex flex-col gap-stack-xl">
      <section aria-labelledby="in-use" className="flex flex-col gap-stack-md">
        <h2 id="in-use" className="m-0 text-heading-md text-text-primary">In use</h2>
        <div className="grid gap-stack-md md:grid-cols-3">
          <EmptyDemo name="empty-box" title="ยังไม่มีรายการ" text="เพิ่มรายการแรกแล้วจะเห็นสรุปที่นี่" action="เพิ่มรายการ" />
          <EmptyDemo name="no-results" title="ไม่พบคำที่ค้นหา" text="ลองสะกดใหม่ หรือค้นด้วยคำที่สั้นลง" action="ล้างการค้นหา" />
          <EmptyDemo name="not-found" title="ไม่พบหน้านี้" text="ลิงก์อาจเก่า หรือหน้าถูกย้ายไปแล้ว" action="กลับหน้าแรก" />
          <EmptyDemo name="error" title="เกิดข้อผิดพลาด" text="มีบางอย่างผิดพลาดในหน้านี้ ลองอีกครั้งได้เลย" action="ลองอีกครั้ง" />
          <EmptyDemo name="offline" title="ไม่มีอินเทอร์เน็ต" text="ลองเปิดใหม่อีกครั้งเมื่อกลับมาออนไลน์" action="ลองอีกครั้ง" />
          <EmptyDemo name="done" title="ทบทวนครบแล้ว!" text="ทบทวนไป 12 รายการ บันทึกความคืบหน้าแล้ว" action="กลับหน้าแรก" />
        </div>
        <Card className="relative overflow-hidden">
          <Art name="doodles" className="pointer-events-none absolute -right-stack-sm -top-stack-sm hidden w-[10rem] opacity-30 md:block" />
          <CardContent className="relative flex flex-col items-start gap-stack-sm py-stack-lg sm:flex-row sm:items-center md:pr-[11rem]">
            <Art name="cat" className="w-[12rem] shrink-0" />
            <div className="flex flex-col gap-stack-xs">
              <h3 className="m-0 text-heading-sm text-text-primary">ยินดีต้อนรับกลับมา</h3>
              <p className="m-0 max-w-prose text-body-md text-text-secondary">วันนี้มีคำศัพท์รอทบทวน 12 คำ (welcome card: a mascot, with doodles faded into the corner and kept away from the text)</p>
            </div>
          </CardContent>
        </Card>
        <div className="flex flex-wrap items-center gap-stack-md">
          {['w-[3rem]', 'w-[4.5rem]', 'w-[6rem]'].map((w) => (
            <span key={w} className={`aspect-square overflow-hidden rounded-pill border border-border-subtle bg-surface-sunken ${w}`}><Art name="avatar" className="translate-y-[6%] scale-[1.45]" /></span>
          ))}
          <span className="text-body-sm text-text-secondary">Default avatar at three sizes</span>
        </div>
      </section>

      <section aria-labelledby="all" className="flex flex-col gap-stack-md">
        <h2 id="all" className="m-0 text-heading-md text-text-primary">All illustrations</h2>
        <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-3">
          {illustrations.map((i) => (
            <Card key={i.name}>
              <CardContent className="pt-stack-md"><Art name={i.name} className="mx-auto w-full max-w-[15rem]" /></CardContent>
              <CardHeader>
                <CardTitle>{i.title}</CardTitle>
                <CardDescription><code>{i.name}</code> · {i.use}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
