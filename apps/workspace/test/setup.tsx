// Register the matchers on this run's own `expect`. The '@testing-library/jest-dom/vitest' entry extends whatever
// copy of vitest it resolves on its own, which in this monorepo can be a second module instance, so the matchers
// end up on a chai the tests never see ("Invalid Chai property: toBeInTheDocument").
import type {} from '@testing-library/jest-dom/vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect, vi } from 'vitest';
import type { AnchorHTMLAttributes } from 'react';

expect.extend(matchers);
afterEach(() => cleanup());

// Avoid jsdom "HTMLCanvasElement.getContext not implemented" noise from axe-core.
HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;

// Avoid next/link IntersectionObserver prefetch state updates firing outside act(...) in unit tests.
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
