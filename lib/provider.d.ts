/**
 * Managed skill provider: exposes plugin-owned project/global roots through
 * ctx.skills, isolated from hand-written .dsh/skills and shared .agents/skills.
 *
 * @module dsh-find-skill/provider
 */
import type { SkillCandidate, SkillDefinition, SkillLookupOptions, SkillProvider, SkillProviderControl } from '@deepseek-ai/dsh-skill';
import type { Config } from './config.ts';
import type { ManagedRoots } from './roots.ts';
/** Opaque locator handed back to get() by the managed provider. */
export interface ManagedLocator {
    /** Absolute path of the skill directory. */
    readonly path: string;
}
/** Provider-side invalidation handle captured at registration. */
export type Invalidate = () => void;
/**
 * Provider exposing plugin-managed skill directories to ctx.skills.
 * Roots are resolved per lookup so project skills follow the calling agent's cwd.
 */
export declare class ManagedSkillProvider implements SkillProvider {
    readonly name = "dsh-find-skill-market";
    /**
     * Create the managed provider.
     * @param config - validated plugin configuration.
     * @param invalidate - registration-scoped catalog invalidation callback.
     */
    private readonly config;
    private readonly invalidate;
    constructor(config: Config, invalidate: Invalidate);
    /**
     * Scan managed roots for skill candidates.
     * @param options - lookup options; cwd selects the project root.
     * @returns all managed candidates for the resolved workspace.
     */
    list(options: SkillLookupOptions): Promise<SkillCandidate[]>;
    /**
     * Load the full body of one managed skill.
     * @param candidate - the winning candidate from this provider.
     * @returns the complete skill definition, or undefined if the file disappeared.
     */
    get(candidate: SkillCandidate): Promise<SkillDefinition | undefined>;
    /**
     * Notify the registry that managed roots changed on disk.
     */
    notifyChanged(): void;
}
/**
 * Register the managed provider on ctx.skills.
 * @param registerProvider - the registry's registerProvider function.
 * @param config - validated plugin configuration.
 * @returns the provider instance plus its registration disposer.
 */
export declare function registerManagedProvider(registerProvider: (create: (control: SkillProviderControl) => SkillProvider) => () => void, config: Config): {
    provider: ManagedSkillProvider;
    dispose: () => void;
};
/** Resolve managed roots for display and mutation call sites. */
export declare function rootsFor(config: Config, cwd?: string): Promise<ManagedRoots>;
