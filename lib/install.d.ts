/**
 * Install / remove service: fetch skills through the official CLI and place
 * them into temp / project / global managed scopes.
 *
 * @module dsh-find-skill/install
 */
import type { SkillRegistration } from '@deepseek-ai/dsh-skill';
import type { Config, InstallScope } from './config.ts';
import type { ManagedSkillProvider } from './provider.ts';
import type { TempSkillManager } from './temp.ts';
/** Result of a successful install. */
export interface InstallResult {
    /** Whether the skill is now available. */
    readonly installed: true;
    /** Kebab-case skill name (catalog name). */
    readonly name: string;
    /** Scope the skill was installed into. */
    readonly scope: InstallScope;
    /** Absolute directory holding the installed skill. */
    readonly path: string;
    /** Routing description from the skill frontmatter. */
    readonly description: string;
}
/** Result of a successful removal. */
export interface RemoveResult {
    /** Whether the skill was removed. */
    readonly removed: true;
    /** Kebab-case skill name that was removed. */
    readonly name: string;
    /** Scope the skill was removed from. */
    readonly scope: InstallScope;
}
/** Registration function used for temporary skills. */
export type RegisterSkill = (skill: SkillRegistration) => () => void;
/**
 * Install a skill into a managed scope.
 * @param registerSkill - registration function for temp scope; pass the owning
 *   agent's scoped register so the skill is agent-local and auto-unwinds.
 * @param config - validated plugin configuration.
 * @param provider - managed provider used to invalidate catalogs.
 * @param tempManager - temporary skill lifecycle manager.
 * @param scope - target scope; falls back to the configured default.
 * @param source - skill source (owner/repo, URL, or owner/repo@skill).
 * @param skillName - exact skill name; optional when the source selects one skill.
 * @param cwd - workspace selector for project scope.
 * @param signal - cancellation signal for CLI work.
 * @param owner - owning session id for temp installs; owned skills are disposed at session end.
 * @returns the install result; throws fail-loud on fetch or validation errors.
 */
export declare function installSkill(registerSkill: RegisterSkill, config: Config, provider: ManagedSkillProvider, tempManager: TempSkillManager, scope: InstallScope | undefined, source: string, skillName: string | undefined, cwd?: string, signal?: AbortSignal, owner?: string): Promise<InstallResult>;
/**
 * Remove a skill from a managed scope.
 * @param provider - managed provider used to invalidate catalogs.
 * @param tempManager - temporary skill lifecycle manager.
 * @param scope - target scope; when omitted, temp then project then global are tried.
 * @param name - kebab-case skill name to remove.
 * @param cwd - workspace selector for project scope.
 * @returns the removal result; throws when the skill is not found in any scope.
 */
export declare function removeSkill(provider: ManagedSkillProvider, tempManager: TempSkillManager, scope: InstallScope | undefined, name: string, cwd?: string): Promise<RemoveResult>;
/** Result of a successful update. */
export interface UpdateResult {
    /** Whether the skill was updated. */
    readonly updated: true;
    /** Kebab-case skill name that was updated. */
    readonly name: string;
    /** Scope the skill was updated in. */
    readonly scope: InstallScope;
}
/**
 * Update a managed skill by re-fetching its recorded source and replacing the
 * installed bundle.
 * @param registerSkill - registration function for temp scope; pass the owning
 *   agent's scoped register so the skill is agent-local and auto-unwinds.
 * @param config - validated plugin configuration.
 * @param provider - managed provider used to invalidate catalogs.
 * @param tempManager - temporary skill lifecycle manager.
 * @param scope - target scope; when omitted, temp then project then global are tried.
 * @param name - kebab-case skill name to update.
 * @param cwd - workspace selector for project scope.
 * @param signal - cancellation signal for CLI work.
 * @returns the update result; throws when the skill has no recorded source.
 */
export declare function updateSkill(registerSkill: RegisterSkill, config: Config, provider: ManagedSkillProvider, tempManager: TempSkillManager, scope: InstallScope | undefined, name: string, cwd?: string, signal?: AbortSignal): Promise<UpdateResult>;
/** Result of a successful node_modules sync. */
export interface SyncResult {
    /** Skills adopted into the managed project root. */
    readonly synced: readonly {
        name: string;
        path: string;
    }[];
}
/**
 * Adopt newly created skill directories from a CLI install root into a
 * managed root by moving them (validating SKILL.md first).
 * @param installedRoot - the CLI-written .agents/skills directory.
 * @param destRoot - the managed destination root.
 * @param before - directory names present before the CLI ran.
 * @returns names of adopted skills.
 */
export declare function adoptNewSkills(installedRoot: string, destRoot: string, before: string[]): Promise<string[]>;
/**
 * Sync skills declared in the project's node_modules into the managed project
 * root, via the official CLI's experimental_sync, adopting only the newly
 * created universal installs.
 * @param config - validated plugin configuration.
 * @param provider - managed provider used to invalidate catalogs.
 * @param cwd - workspace selector for the project root.
 * @param signal - cancellation signal for CLI work.
 * @returns the adopted skills.
 */
export declare function syncSkills(config: Config, provider: ManagedSkillProvider, cwd?: string, signal?: AbortSignal): Promise<SyncResult>;
