/**
 * Managed skill provider: exposes plugin-owned project/global roots through
 * ctx.skills, isolated from hand-written .dsh/skills and shared .agents/skills.
 *
 * @module dsh-find-skill/provider
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseSkillContent } from "./frontmatter.js";
/**
 * Provider exposing plugin-managed skill directories to ctx.skills.
 * Roots are resolved per lookup so project skills follow the calling agent's cwd.
 */
export class ManagedSkillProvider {
    name = 'dsh-find-skill-market';
    /**
     * Create the managed provider.
     * @param config - validated plugin configuration.
     * @param invalidate - registration-scoped catalog invalidation callback.
     */
    config;
    invalidate;
    constructor(config, invalidate) {
        this.config = config;
        this.invalidate = invalidate;
    }
    /**
     * Scan managed roots for skill candidates.
     * @param options - lookup options; cwd selects the project root.
     * @returns all managed candidates for the resolved workspace.
     */
    async list(options) {
        const roots = await import("./roots.js").then(m => m.resolveRoots(this.config, options.cwd));
        const candidates = [];
        for (const root of [roots.projectSkillDir, roots.globalSkillDir]) {
            const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
            for (const entry of entries) {
                if (!entry.isDirectory())
                    continue;
                const skillDir = join(root, entry.name);
                const skillPath = join(skillDir, 'SKILL.md');
                const raw = await readFile(skillPath, 'utf8').catch(() => undefined);
                if (raw === undefined)
                    continue;
                const parsed = parseSkillContent(raw, skillPath);
                candidates.push({
                    name: parsed.name,
                    description: parsed.description,
                    ...parsed.whenToUse !== undefined ? { whenToUse: parsed.whenToUse } : {},
                    invocation: {
                        modelInvocable: parsed.modelInvocable,
                        userInvocable: parsed.userInvocable,
                    },
                    source: 'custom',
                    provider: this.name,
                    rank: this.config.providerRank ?? 350,
                    locator: { path: skillDir },
                    path: skillPath,
                    ...parsed.metadata !== undefined ? { metadata: parsed.metadata } : {},
                    resourceBase: { kind: 'directory', path: skillDir },
                });
            }
        }
        return candidates;
    }
    /**
     * Load the full body of one managed skill.
     * @param candidate - the winning candidate from this provider.
     * @returns the complete skill definition, or undefined if the file disappeared.
     */
    async get(candidate) {
        const locator = candidate.locator;
        const skillPath = join(locator.path, 'SKILL.md');
        const raw = await readFile(skillPath, 'utf8').catch(() => undefined);
        if (raw === undefined)
            return undefined;
        const parsed = parseSkillContent(raw, skillPath);
        return {
            name: parsed.name,
            description: parsed.description,
            ...parsed.whenToUse !== undefined ? { whenToUse: parsed.whenToUse } : {},
            invocation: {
                modelInvocable: parsed.modelInvocable,
                userInvocable: parsed.userInvocable,
            },
            source: 'custom',
            provider: this.name,
            ...parsed.metadata !== undefined ? { metadata: parsed.metadata } : {},
            resourceBase: { kind: 'directory', path: locator.path },
            path: skillPath,
            content: parsed.content,
        };
    }
    /**
     * Notify the registry that managed roots changed on disk.
     */
    notifyChanged() {
        this.invalidate();
    }
}
/**
 * Register the managed provider on ctx.skills.
 * @param registerProvider - the registry's registerProvider function.
 * @param config - validated plugin configuration.
 * @returns the provider instance plus its registration disposer.
 */
export function registerManagedProvider(registerProvider, config) {
    let provider;
    const dispose = registerProvider((control) => {
        provider = new ManagedSkillProvider(config, () => control.invalidate());
        return provider;
    });
    return { provider, dispose };
}
/** Resolve managed roots for display and mutation call sites. */
export async function rootsFor(config, cwd) {
    const { resolveRoots } = await import("./roots.js");
    return resolveRoots(config, cwd);
}
