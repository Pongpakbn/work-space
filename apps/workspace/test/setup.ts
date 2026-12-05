// Register the matchers on this run's own `expect`. The '@testing-library/jest-dom/vitest' entry extends whatever
// copy of vitest it resolves on its own, which in this monorepo can be a second module instance, so the matchers
// end up on a chai the tests never see ("Invalid Chai property: toBeInTheDocument").
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

expect.extend(matchers);
afterEach(() => cleanup());
