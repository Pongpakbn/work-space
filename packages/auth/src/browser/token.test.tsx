import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createTokenCache } from './token.js';
import { WorkspaceAuthProvider, useWorkspaceSession } from './provider.js';

function tokenResponse(accessToken: string, displayName: string) {
  return new Response(
    JSON.stringify({ accessToken, expiresAt: Date.now() + 600_000, user: { id: 'u1', displayName } }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

describe('createTokenCache', () => {
  it('prevents an in-flight fetch from overwriting the cache after clear()', async () => {
    let resolveFirst!: (res: Response) => void;
    const first = new Promise<Response>((resolve) => { resolveFirst = resolve; });
    const fetchMock = vi.fn()
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce(tokenResponse('fresh-token', 'Mia'));

    const cache = createTokenCache({ fetch: fetchMock as unknown as typeof fetch });
    const pending = cache.getAccessToken();
    cache.clear();

    const freshPromise = cache.getAccessToken();
    resolveFirst(tokenResponse('stale-token', 'Old'));
    await pending;

    expect(await freshPromise).toBe('fresh-token');
    expect(await cache.getAccessToken()).toBe('fresh-token');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('WorkspaceAuthProvider', () => {
  function Consumer() {
    const { ready, user, refresh } = useWorkspaceSession();
    return (
      <div>
        <span data-testid="state">{ready ? user?.displayName ?? 'none' : 'loading'}</span>
        <button type="button" onClick={() => void refresh()}>Refresh</button>
      </div>
    );
  }

  it('exposes refresh() to reload the session on demand and cleans up on unmount', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse('t1', 'Max'))
      .mockResolvedValueOnce(tokenResponse('t2', 'Maxine'));

    const { unmount } = render(
      <WorkspaceAuthProvider fetch={fetchMock as unknown as typeof fetch}>
        <Consumer />
      </WorkspaceAuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('Max'));
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('Maxine'));

    unmount();
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
