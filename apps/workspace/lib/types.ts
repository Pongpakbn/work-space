/** none: the project has no @pongpakbn/* package yet (joined before adopting the design system). */
export type Drift = 'current' | 'behind' | 'outdated' | 'unknown' | 'none';

/** What a project publishes about itself for maintainers (manifest `project` block). Names and prose only. */
export interface ProjectInfo {
  /** Language of the prose below (BCP 47). Marks the text so screen readers and browsers handle it; default en. */
  lang?: string;
  summary?: string;
  stack?: { name: string; version: string }[];
  commands?: { name: string; command: string }[];
  gettingStarted?: string[];
  environments?: { name: string; url?: string; host?: string; notes?: string }[];
  envVars?: { name: string; note?: string }[];
  notes?: { title: string; text: string; level?: 'warning' | 'info' }[];
  docs?: { title: string; path: string; url: string | null }[];
}

export interface ProjectAuthInfo {
  provider?: 'workspace' | 'custom' | 'none' | string;
  packageVersion?: string | null;
}

export interface ProjectComplianceInfo {
  eslintPlugin?: boolean;
  stylelintConfig?: boolean;
  strictTheme?: boolean;
  wdsAllowCount?: number;
  emojiViolations?: number;
}

export interface ProjectEntry {
  id: string;
  status: 'active' | 'deprecated';
  name: string;
  description: string;
  icon: string;
  /** Accent colour slot 1 to 6 chosen by the project, or null to derive one from the id. */
  accent: number | null;
  brand: string;
  links: { app: string; storybook?: string; docs?: string; repo?: string };
  pages: { id: string; title: string; path: string }[];
  project: ProjectInfo | null;
  designSystem: { overall: Drift; packages: Record<string, { installed: string; current: string | null; state: Drift }> };
  /** Optional Workspace sign-in adoption info emitted by newer manifests. */
  auth?: ProjectAuthInfo | null;
  /** Optional build-time compliance signals emitted by newer manifests. */
  compliance?: ProjectComplianceInfo | null;
  builtAt: string;
  commit: string | null;
  lastSuccessAt: string;
  lastError: string | null;
  /** What the last check of the site showed (made by registry:sync), or null when none was recorded. */
  health: { at: string; reachable: boolean; status: number | null; ms: number | null } | null;
}

export interface ProjectsData {
  current: Record<string, string>;
  projects: ProjectEntry[];
}
