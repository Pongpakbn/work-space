export type Drift = 'current' | 'behind' | 'outdated' | 'unknown';

/** What a project publishes about itself for maintainers (manifest `project` block). Names and prose only. */
export interface ProjectInfo {
  summary?: string;
  stack?: { name: string; version: string }[];
  commands?: { name: string; command: string }[];
  gettingStarted?: string[];
  environments?: { name: string; url?: string; host?: string; notes?: string }[];
  envVars?: { name: string; note?: string }[];
  notes?: { title: string; text: string }[];
  docs?: { title: string; path: string; url: string | null }[];
}

export interface ProjectEntry {
  id: string;
  status: 'active' | 'deprecated';
  name: string;
  description: string;
  icon: string;
  brand: string;
  links: { app: string; storybook?: string; docs?: string; repo?: string };
  pages: { id: string; title: string; path: string }[];
  project: ProjectInfo | null;
  designSystem: { overall: Drift; packages: Record<string, { installed: string; current: string | null; state: Drift }> };
  builtAt: string;
  commit: string | null;
  lastSuccessAt: string;
  lastError: string | null;
}

export interface ProjectsData {
  current: Record<string, string>;
  projects: ProjectEntry[];
}
