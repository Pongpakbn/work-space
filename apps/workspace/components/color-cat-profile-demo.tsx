'use client';

import { useState } from 'react';
import { CatAvatar, catAvatars, catAvatarSizes, catAvatarBackgrounds, type CatAvatarId, type CatAvatarBackground, type CatAvatarSize } from '@pongpakbn/cat-avatars';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription } from '@pongpakbn/ui';

const backgrounds: { id: CatAvatarBackground; title: string }[] = [
  { id: 'cream', title: 'ครีมอุ่น' }, { id: 'sage', title: 'เขียวอ่อน' }, { id: 'sky', title: 'ฟ้าอ่อน' },
  { id: 'rose', title: 'ชมพูอ่อน' }, { id: 'white', title: 'ขาว' }, { id: 'transparent', title: 'โปร่งใส' },
];

export function ColorCatProfileDemo() {
  const [cat, setCat] = useState<CatAvatarId>('ginger');
  const [size, setSize] = useState<CatAvatarSize>('2xl');
  const [background, setBackground] = useState<CatAvatarBackground>('cream');
  const selected = catAvatars.find((item) => item.id === cat)!;
  return <section aria-labelledby="profile-colors" className="flex flex-col gap-stack-md">
    <div className="flex flex-col gap-stack-xs">
      <h2 id="profile-colors" className="m-0 text-heading-md text-text-primary">Cat avatars · 8 characters</h2>
      <p className="m-0 max-w-prose text-body-md text-text-secondary">อวาตาร์แมวกลางสำหรับทุกเว็บ เลือกแมว ขนาด และสีพื้นเพื่อดูตัวอย่าง</p>
    </div>
    <Card>
      <div className="grid gap-stack-lg p-inset-lg md:grid-cols-2">
        <div className="flex flex-col items-center justify-center gap-stack-sm rounded-container-md bg-surface-sunken p-inset-lg">
          <div data-testid="cat-avatar-preview" className="flex min-h-[10rem] items-center justify-center">
            <CatAvatar cat={cat} size={size} background={background} alt={`${selected.name} — ${selected.descriptionTh}`} />
          </div>
          <h3 className="m-0 text-heading-md text-text-primary">{selected.name}</h3>
          <p className="m-0 text-body-md text-text-secondary">{selected.descriptionTh}</p>
          <div className="mt-stack-md flex items-center gap-inline-sm rounded-container-md border border-border-subtle bg-surface-card p-inset-md">
            <CatAvatar cat={cat} size="md" background={background} />
            <div className="flex flex-col gap-stack-xs">
              <span className="text-label-md text-text-primary">พื้นที่ของคุณ</span>
              <span className="text-body-sm text-text-secondary">อวาตาร์เดียวกัน ใช้ได้ทุกเว็บ</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-stack-md">
          <div role="group" aria-label="เลือกแมว" className="grid grid-cols-2 gap-stack-xs sm:grid-cols-4">
            {catAvatars.map((item) => <button key={item.id} type="button" aria-label={`${item.name} ${item.descriptionTh}`} aria-pressed={cat === item.id} onClick={() => setCat(item.id)} className={`wds-focus-ring flex cursor-pointer flex-col items-center gap-stack-xs rounded-control-md border p-inset-sm text-text-primary ${cat === item.id ? 'border-border-default bg-interactive-selected' : 'border-border-subtle bg-surface-card hover:bg-interactive-hover'}`}>
              <CatAvatar cat={item.id} size={56} background="transparent" />
              <span className="text-body-sm">{item.name}</span>
            </button>)}
          </div>
          <div className="flex flex-col gap-stack-xs">
            <h3 className="m-0 text-heading-sm text-text-primary">ขนาด</h3>
            <div role="group" aria-label="ขนาดอวาตาร์" className="flex flex-wrap gap-inline-xs">
              {Object.entries(catAvatarSizes).map(([key, pixels]) => <Button key={key} size="sm" variant={size === key ? 'secondary' : 'ghost'} aria-pressed={size === key} onClick={() => setSize(key as CatAvatarSize)}>{pixels} px</Button>)}
            </div>
          </div>
          <div className="flex flex-col gap-stack-xs">
            <h3 className="m-0 text-heading-sm text-text-primary">สีพื้นวงกลม</h3>
            <div role="group" aria-label="สีพื้นวงกลม" className="flex flex-wrap gap-inline-xs">
              {backgrounds.map((item) => <Button key={item.id} size="sm" variant={background === item.id ? 'secondary' : 'ghost'} aria-label={item.title} aria-pressed={background === item.id} onClick={() => setBackground(item.id)}>
                <span aria-hidden="true" className="block size-icon-md rounded-pill border border-border-default" style={{ backgroundColor: catAvatarBackgrounds[item.id] }} />{item.title}
              </Button>)}
            </div>
          </div>
          <p className="m-0 text-body-sm text-text-secondary">ภาพโปร่งใส สีขนคงเดิมทั้งโหมดสว่างและมืด ใช้ชื่อผู้ใช้เป็นข้อความทดแทนเมื่อภาพระบุเจ้าของด้วยตัวเอง</p>
        </div>
      </div>
      <CardContent className="border-t border-border-subtle pt-stack-md">
        <pre className="m-0 overflow-x-auto rounded-container-md bg-surface-sunken p-inset-md text-body-sm text-text-primary"><code>{`import { CatAvatar } from '@pongpakbn/cat-avatars';\n\n<CatAvatar cat="${cat}" size="${size}" background="${background}" alt="โปรไฟล์ของคุณ" />`}</code></pre>
      </CardContent>
    </Card>
    <div className="grid gap-stack-md sm:grid-cols-2 lg:grid-cols-4">
      {catAvatars.map((item) => <Card key={item.id}>
        <div className="flex justify-center px-inset-md pt-stack-md"><CatAvatar cat={item.id} size="2xl" background={background} /></div>
        <CardHeader className="items-center text-center"><CardTitle as="h3">{item.name}</CardTitle><CardDescription>{item.descriptionTh} · <code>{item.id}</code></CardDescription></CardHeader>
      </Card>)}
    </div>
  </section>;
}
