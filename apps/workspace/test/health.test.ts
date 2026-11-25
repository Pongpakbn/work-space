import { describe, expect, it } from 'vitest';
import { healthOf, reachableCount } from '@/lib/health';

const check = (over: Partial<NonNullable<Parameters<typeof healthOf>[0]['health']>> = {}) => ({ at: '2026-11-24T10:05:00.000Z', reachable: true, status: 200, ms: 184, ...over });

describe('healthOf', () => {
  it('reads reachable with the HTTP status and the time it took', () => {
    expect(healthOf({ health: check(), lastError: null })).toEqual({ state: 'reachable', tone: 'success', label: 'Reachable', detail: 'HTTP 200 in 184 ms', checkedAt: '2026-11-24' });
  });

  it('reads a reachable site whose manifest was rejected as a warning, with the reason', () => {
    const h = healthOf({ health: check({ status: 404, ms: 90 }), lastError: 'HTTP 404' });
    expect(h).toMatchObject({ state: 'manifest-problem', tone: 'warning', label: 'Reachable, manifest problem', detail: 'HTTP 404 in 90 ms. HTTP 404' });
  });

  it('reads a timeout, a network error or a 5xx as unreachable and keeps what the sync said', () => {
    expect(healthOf({ health: check({ reachable: false, status: null, ms: null }), lastError: 'timed out after 10s' })).toMatchObject({ state: 'unreachable', tone: 'danger', detail: 'timed out after 10s' });
    expect(healthOf({ health: check({ reachable: false, status: 503, ms: 120 }), lastError: null })).toMatchObject({ state: 'unreachable', detail: 'HTTP 503' });
    expect(healthOf({ health: check({ reachable: false, status: null, ms: null }), lastError: null })).toMatchObject({ detail: 'No answer' });
  });

  it('says plainly when no check has been recorded', () => {
    expect(healthOf({ health: null, lastError: null })).toMatchObject({ state: 'unknown', tone: 'neutral', label: 'Not checked', checkedAt: null });
  });
});

describe('reachableCount', () => {
  it('counts reachable projects out of the ones that were checked, ignoring unchecked ones', () => {
    const projects = [
      { health: check(), lastError: null },
      { health: check({ reachable: false, status: null, ms: null }), lastError: 'timed out after 10s' },
      { health: check({ status: 404 }), lastError: 'HTTP 404' },
      { health: null, lastError: null },
    ];
    expect(reachableCount(projects)).toEqual({ reachable: 2, checked: 3 });
    expect(reachableCount([])).toEqual({ reachable: 0, checked: 0 });
  });
});
