'use client';

import { useState } from 'react';
import { SearchIcon } from '@pongpakbn/icons';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, ErrorState, Input, SegmentedControl, Tabs, TabsList, TabsTrigger } from '@pongpakbn/ui';
import { CopyButton } from './copy-button';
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

type Category = 'all' | 'logos' | 'cats' | 'loading' | 'in-use' | 'illustrations';
type Surface = 'canvas' | 'subtle' | 'inverse';

const CATEGORY_TABS: { id: Category; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'logos', label: 'Project logos' },
  { id: 'cats', label: 'Cat avatars' },
  { id: 'loading', label: 'Loading' },
  { id: 'in-use', label: 'In use' },
  { id: 'illustrations', label: 'Illustrations' },
];

/** Words a search matches for the hand-built sections, so "cat", "logo" or "empty" finds them too. */
const KEYWORDS: Record<Exclude<Category, 'all' | 'illustrations'>, string> = {
  logos: 'project logos workspace vaultessed riphsa clovork',
  cats: 'cat avatars profile characters',
  loading: 'loading cat waking up',
  'in-use': 'in use empty state error state welcome card avatar doodles',
};

const SURFACE_CLASS: Record<Surface, string> = {
  canvas: 'bg-background-canvas text-text-primary',
  subtle: 'bg-surface-sunken text-text-primary',
  inverse: 'bg-surface-inverse text-text-inverse',
};

/** "empty-box" is exported from @pongpakbn/illustrations as EmptyBoxIllustration. */
export const importName = (name: string) => `${name.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('')}Illustration`;
export const importLine = (name: string) => `import { ${importName(name)} } from '@pongpakbn/illustrations'`;

function matchesQuery(text: string, query: string) {
  const hay = text.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

export function IllustrationsGallery() {
  const [category, setCategory] = useState<Category>('all');
  const [query, setQuery] = useState('');
  const [surface, setSurface] = useState<Surface>('canvas');
  const q = query.trim();

  const show = (id: Exclude<Category, 'all' | 'illustrations'>) => (category === 'all' || category === id) && (q === '' || matchesQuery(KEYWORDS[id], q));
  const catalog = illustrationCatalog.filter((i) => matchesQuery(`${i.name} ${i.title} ${i.use} ${importName(i.name)}`, q));
  const showIllustrations = (category === 'all' || category === 'illustrations') && catalog.length > 0;
  const nothing = !show('logos') && !show('cats') && !show('loading') && !show('in-use') && !showIllustrations;

  return (
    <div className="flex flex-col gap-stack-xl">
      <div className="sticky top-0 z-10 -mx-inset-sm flex flex-col gap-stack-sm border-b border-border-subtle bg-background-canvas/80 px-inset-sm py-inset-sm backdrop-blur" data-testid="gallery-toolbar">
        <Tabs value={category} onValueChange={(v) => setCategory(v as Category)} variant="pill">
          <TabsList aria-label="Category">
            {CATEGORY_TABS.map((t) => <TabsTrigger key={t.id} value={t.id}>{t.label}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-end gap-inline-md">
          <div className="min-w-[14rem] flex-1 sm:max-w-[24rem]">
            <Input aria-label="Search illustrations" placeholder="Search, e.g. empty, cat, upload" prefix={<SearchIcon size="sm" aria-hidden="true" />} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="flex flex-col gap-stack-xs">
            <span className="text-label-sm text-text-secondary">Preview surface</span>
            <SegmentedControl aria-label="Preview surface" size="sm" value={surface} onValueChange={setSurface} options={[{ value: 'canvas', label: 'Canvas' }, { value: 'subtle', label: 'Subtle' }, { value: 'inverse', label: 'Inverse' }]} />
          </div>
        </div>
      </div>

      {nothing && <EmptyState variant="no-results" title="No assets match" description={`Nothing matches "${q}" in this category. Try a shorter word, or pick All.`} />}

      {show('logos') && <ProjectLogosGallery />}
      {show('cats') && <ColorCatProfileDemo />}
      {show('loading') && <CatLoadingDemo />}
      {show('in-use') && <section aria-labelledby="in-use" className="flex flex-col gap-stack-md">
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
      </section>}

      {showIllustrations && (
        <section aria-labelledby="all" className="flex flex-col gap-stack-md">
          <h2 id="all" className="m-0 text-heading-md text-text-primary">All illustrations</h2>
          {illustrationCategories.map((cat) => {
            const items = catalog.filter((i) => i.category === cat.id);
            if (items.length === 0) return null;
            return (
              <section key={cat.id} aria-labelledby={`category-${cat.id}`} className="flex flex-col gap-stack-sm">
                <h3 id={`category-${cat.id}`} className="m-0 text-heading-sm text-text-primary">
                  {cat.title} <span className="text-body-md font-normal text-text-secondary">({items.length})</span>
                </h3>
                <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((i) => <AssetCard key={i.name} name={i.name} title={i.title} use={i.use} surface={surface} />)}
                </div>
              </section>
            );
          })}
        </section>
      )}
    </div>
  );
}

function AssetCard({ name, title, use, surface }: { name: (typeof illustrationCatalog)[number]['name']; title: string; use: string; surface: Surface }) {
  const Art = illustrations[name];
  return (
    <Card data-testid={`illustration-${name}`}>
      <CardContent className="pt-stack-md">
        <div data-surface={surface} className={`flex h-[13rem] items-center justify-center overflow-hidden rounded-container-sm border border-border-subtle p-inset-md ${SURFACE_CLASS[surface]}`}>
          <div className="w-full max-w-[12rem]"><Art /></div>
        </div>
      </CardContent>
      <CardHeader>
        <CardTitle as="h4">{title}</CardTitle>
        <CardDescription><code>{name}</code> · {use}</CardDescription>
      </CardHeader>
      <div className="px-inset-md pb-inset-md"><CopyButton text={importLine(name)} label={`Copy import for ${title}`}>Copy import</CopyButton></div>
    </Card>
  );
}
