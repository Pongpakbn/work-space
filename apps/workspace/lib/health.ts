// What the last check of a project showed, in words. The check is made by registry:sync when it fetches the manifest, so it
// says "reachable at the last check", never "up now": the page always shows when the check was made.
import type { ProjectEntry } from './types';

export type HealthState = 'reachable' | 'manifest-problem' | 'unreachable' | 'unknown';

export interface Health {
  state: HealthState;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  label: string;
  /** One line with the facts: the HTTP status and how long the answer took, or what went wrong. */
  detail: string;
  /** Date of the check, or null when no check was recorded. */
  checkedAt: string | null;
}

export function healthOf(project: Pick<ProjectEntry, 'health' | 'lastError'>): Health {
  const check = project.health;
  if (!check) return { state: 'unknown', tone: 'neutral', label: 'Not checked', detail: 'No check has been recorded yet. Run npm run registry:sync.', checkedAt: null };
  const checkedAt = check.at.slice(0, 10);
  if (!check.reachable) {
    return { state: 'unreachable', tone: 'danger', label: 'Unreachable', detail: project.lastError ?? (check.status ? `HTTP ${check.status}` : 'No answer'), checkedAt };
  }
  const answer = `HTTP ${check.status} in ${check.ms} ms`;
  if (project.lastError) return { state: 'manifest-problem', tone: 'warning', label: 'Reachable, manifest problem', detail: `${answer}. ${project.lastError}`, checkedAt };
  return { state: 'reachable', tone: 'success', label: 'Reachable', detail: answer, checkedAt };
}

/** How many projects were reachable at their last check, out of the ones that have been checked. */
export function reachableCount(projects: Pick<ProjectEntry, 'health' | 'lastError'>[]): { reachable: number; checked: number } {
  const states = projects.map((p) => healthOf(p).state).filter((s) => s !== 'unknown');
  return { reachable: states.filter((s) => s !== 'unreachable').length, checked: states.length };
}
