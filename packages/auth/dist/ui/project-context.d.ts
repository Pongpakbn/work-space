import type { ReactNode } from 'react';
import type { AuthProjectContext } from '../core/types.js';
export interface ProjectContextProps {
    project: AuthProjectContext;
    /** The hub passes its ProjectMark; the package never depends on app code. */
    mark?: ReactNode;
}
/** "Continue to <project>" plus the registered host. Never renders anything from the URL. */
export declare function ProjectContext({ project, mark }: ProjectContextProps): import("react").JSX.Element;
//# sourceMappingURL=project-context.d.ts.map