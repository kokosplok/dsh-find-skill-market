/**
 * Temporary skill lifecycle: runtime registrations plus their materialized
 * directories, disposed on demand or when the plugin unloads.
 *
 * @module dsh-find-skill/temp
 */
import type { SkillRegistration } from '@deepseek-ai/dsh-skill';
/** One tracked temporary skill. */
export interface TempSkillEntry {
    /** Skill name registered with ctx.skills. */
    readonly name: string;
    /** Absolute directory holding the materialized skill files. */
    readonly dir: string;
    /** Owning session id when the skill was installed from a live session. */
    readonly owner?: string;
}
/**
 * Tracks runtime skill registrations so callers can list, unregister, and
 * bulk-dispose temporary skills across sessions and compaction events.
 */
export declare class TempSkillManager {
    private readonly entries;
    /**
     * Create the manager over the registry's runtime registration function.
     * @param register - ctx.skills.register, used for every temporary skill.
     * @param baseDir - root under which materialized temp skill directories live.
     */
    private readonly register;
    private readonly baseDir;
    constructor(register: (skill: SkillRegistration) => () => void, baseDir: string);
    /**
     * Register a materialized temporary skill and track it.
     * @param skill - the skill definition to register; provider defaults to runtime.
     * @param dir - absolute materialized directory (resource base for the skill).
     * @param owner - owning session id; skills owned by a session are disposed when it ends.
     * @param register - per-add registration function; defaults to the manager's.
     *   Callers pass the owning agent's scoped context register so the skill is
     *   visible only to that agent's sessions and unwinds with the agent.
     * @returns the new tracked entry.
     */
    add(skill: SkillRegistration, dir: string, owner?: string, register?: (skill: SkillRegistration) => () => void): Promise<TempSkillEntry>;
    /**
     * Dispose every temporary skill owned by one session.
     * @param owner - the session id whose skills should be removed.
     * @returns whether any entry was disposed.
     */
    disposeOwned(owner: string): Promise<boolean>;
    /**
     * Remove one temporary skill: unregister from the registry and delete its directory.
     * @param name - skill name to remove.
     * @returns whether a matching entry existed.
     */
    remove(name: string): Promise<boolean>;
    /**
     * List tracked temporary skills.
     * @returns name-sorted entries.
     */
    list(): TempSkillEntry[];
    /**
     * Whether a temporary skill with this name is currently tracked.
     * @param name - skill name to look up.
     * @returns whether the entry exists.
     */
    has(name: string): boolean;
    /**
     * Dispose every temporary skill.
     * @returns a promise settling when all directories are removed.
     */
    disposeAll(): Promise<void>;
    private disposeOne;
}
/** Resolve the temp skill base directory, creating it on demand. */
export declare function ensureTempBase(baseDir: string): Promise<string>;
