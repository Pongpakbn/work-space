import type { Metadata } from 'next';
import { TokensExplorer } from '@/components/tokens-explorer';
import { tokensData } from '@/lib/tokens-data';

export const metadata: Metadata = { title: 'Tokens · Workspace' };

export default function TokensPage() {
  return (
    <div className="flex flex-col gap-stack-lg">
      <div className="flex flex-col gap-stack-xs">
        <h1 className="m-0 text-heading-lg text-text-primary">Tokens</h1>
        <p className="m-0 max-w-prose text-body-md text-text-secondary">
          Every design token for each brand and mode, read straight from the token package: {tokensData.tokens.length} tokens in {tokensData.themes.length} themes.
          Read-only. To change a token, change its source in <code>packages/tokens</code>; the contrast checks run on every change.
        </p>
      </div>
      <TokensExplorer data={tokensData} />
    </div>
  );
}
