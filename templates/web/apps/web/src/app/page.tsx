import { EmptyState, PageHeader, ThemeToggle } from '@app/ui';

export default function HomePage() {
  return (
    <main className="mx-auto grid max-w-container-xl gap-stack-lg p-inset-lg">
      <PageHeader title="หน้าแรก" action={<ThemeToggle />} />
      <EmptyState title="ยังไม่มีข้อมูล" description="เริ่มทำหน้าแรกที่ apps/web/src/app/page.tsx" />
    </main>
  );
}
