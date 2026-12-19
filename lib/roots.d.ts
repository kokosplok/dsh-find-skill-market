/**
 * Managed skill roots: project / global / temp directories owned by this plugin.
 *
 * @module dsh-find-skill/roots
 */
import type { Config } from './config.ts';
/** Resolved managed roots for one workspace lookup. */
export interface ManagedRoots {
    /** Nearest ancestor containing .git, or the cwd when none exists. */
    readonly projectRoot: string;
    /** Project-scoped managed skill directory. */
    readonly projectSkillDir: string;
    /** User-global managed skill directory. */
    readonly globalSkillDir: string;
    /** Temporary materialization directory. */
    readonly tempSkillDir: string;
}
/**
 * Resolve the managed skill roots for a workspace.
 * @param config - validated plugin configuration.
 * @param cwd - workspace selector; project roots resolve from it.
 * @returns absolute managed root paths.
 */
export declare function resolveRoots(config: Config, cwd?: string): ManagedRoots;
/**
 * Walk upward from a directory to the nearest ancestor containing .git.
 * @param cwd - starting directory.
 * @returns the nearest git root, or the original directory when none exists.
 */
export declare function findProjectRoot(cwd: string): string;
