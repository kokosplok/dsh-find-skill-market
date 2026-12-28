/**
 * Temporary skill lifecycle: runtime registrations plus their materialized
 * directories, disposed on demand or when the plugin unloads.
 *
 * @module dsh-find-skill/temp
 */
import { mkdir, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
/**
 * Tracks runtime skill registrations so callers can list, unregister, and
 * bulk-dispose temporary skills across sessions and compaction events.
 */
export class TempSkillManager {
    entries = new Map();
    /**
     * Create the manager over the registry's runtime registration function.
     * @param register - ctx.skills.register, used for every temporary skill.
     * @param baseDir - root under which materialized temp skill directories live.
     */
    register;
    baseDir;
    constructor(register, baseDir) {
        this.register = register;
        this.baseDir = baseDir;
    }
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
    async add(skill, dir, owner, register) {
        await mkdir(dir, { recursive: true });
        const previous = this.entries.get(skill.name);
        if (previous !== undefined) {
            // The caller has already materialized the replacement at `dir`; drop the
            // old registration without deleting files that now belong to the new skill.
            this.entries.delete(skill.name);
            try {
                previous.disposer();
            }
            finally {
                if (resolve(previous.dir) !== resolve(dir))
                    await rm(previous.dir, { recursive: true, force: true });
            }
        }
        const disposer = (register ?? this.register)({
            ...skill,
            source: 'custom',
            resourceBase: { kind: 'directory', path: dir },
        });
        this.entries.set(skill.name, { dir, disposer, ...owner !== undefined ? { owner } : {} });
        return { name: skill.name, dir, ...owner !== undefined ? { owner } : {} };
    }
    /**
     * Dispose every temporary skill owned by one session.
     * @param owner - the session id whose skills should be removed.
     * @returns whether any entry was disposed.
     */
    async disposeOwned(owner) {
        const names = [...this.entries.entries()]
            .filter(([, entry]) => entry.owner === owner)
            .map(([name]) => name);
        await Promise.all(names.map(name => this.disposeOne(name)));
        return names.length > 0;
    }
    /**
     * Remove one temporary skill: unregister from the registry and delete its directory.
     * @param name - skill name to remove.
     * @returns whether a matching entry existed.
     */
    async remove(name) {
        return this.disposeOne(name);
    }
    /**
     * List tracked temporary skills.
     * @returns name-sorted entries.
     */
    list() {
        return [...this.entries.entries()]
            .map(([name, entry]) => ({ name, dir: entry.dir, ...entry.owner !== undefined ? { owner: entry.owner } : {} }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }
    /**
     * Whether a temporary skill with this name is currently tracked.
     * @param name - skill name to look up.
     * @returns whether the entry exists.
     */
    has(name) {
        return this.entries.has(name);
    }
    /**
     * Dispose every temporary skill.
     * @returns a promise settling when all directories are removed.
     */
    async disposeAll() {
        const names = [...this.entries.keys()];
        await Promise.all(names.map(name => this.disposeOne(name)));
    }
    async disposeOne(name) {
        const entry = this.entries.get(name);
        if (entry === undefined)
            return false;
        this.entries.delete(name);
        try {
            entry.disposer();
        }
        finally {
            await rm(join(entry.dir), { recursive: true, force: true });
        }
        return true;
    }
}
/** Resolve the temp skill base directory, creating it on demand. */
export async function ensureTempBase(baseDir) {
    await mkdir(baseDir, { recursive: true });
    return baseDir;
}
