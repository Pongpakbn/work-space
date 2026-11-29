'use client';

import { useState, useSyncExternalStore } from 'react';
import { WakingCatIllustration } from '@pongpakbn/illustrations/waking-cat';
import { Button, Card, LoadingState, WdsProvider } from '@pongpakbn/ui';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const subscribeMotion = (onChange: () => void) => {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const getReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;

export function CatLoadingDemo() {
  const [motion, setMotion] = useState<'auto' | 'play' | 'pause'>('auto');
  const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, () => true);
  const playing = motion === 'play' || (motion === 'auto' && !reducedMotion);
  return (
    <section aria-labelledby="cat-loading" className="flex flex-col gap-stack-md">
      <div className="flex flex-col gap-stack-xs">
        <h2 id="cat-loading" className="m-0 text-heading-md text-text-primary">Loading · Cat waking up</h2>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">น้องแมวนอนขดค่อย ๆ ตื่น กะพริบตา ขยับหัวและปลายหางเบา ๆ ระหว่างรอ</p>
      </div>
      <Card id="cat-loading-preview" className="flex min-h-[20rem] items-center justify-center">
        <WdsProvider lang="th">
          <LoadingState size="lg" delayMs={0} indicator={<WakingCatIllustration motion={motion} />} />
        </WdsProvider>
      </Card>
      <div className="flex justify-center">
        <Button variant="ghost" size="sm" aria-pressed={playing} aria-controls="cat-loading-preview" onClick={() => setMotion(playing ? 'pause' : 'play')}>
          {playing ? 'หยุดตัวอย่าง' : 'เล่นตัวอย่างเคลื่อนไหว'}
        </Button>
      </div>
    </section>
  );
}
