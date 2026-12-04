import type { AuthProjectContext } from '../core/types.js';
export interface ContinueToProjectProps {
    project: AuthProjectContext;
    /** Server-built, allow-listed callback URL. Never built from the query string in the browser. */
    callbackUrl: string;
    mark?: React.ReactNode;
}
export declare function ContinueToProject({ project, callbackUrl, mark }: ContinueToProjectProps): import("react").JSX.Element;
//# sourceMappingURL=continue-to-project.d.ts.map