/**
 * Model-facing tools: skill_find / skill_install / skill_remove.
 *
 * The tools are deliberately low-priority: their descriptions instruct the
 * model to use them only when no existing tool or loaded skill fits.
 *
 * @module dsh-find-skill/tools
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Config } from './config.ts';
import type { ManagedSkillProvider } from './provider.ts';
import type { TempSkillManager } from './temp.ts';
/** One candidate row in a skill_find result. */
export interface FindCandidateValue {
    readonly id: string;
    readonly name: string;
    readonly installs: number;
    readonly source: string;
    readonly url: string;
    readonly installed: boolean;
}
/**
 * Render skill_find results as model-facing prose.
 * @param query - the search query the results answer.
 * @param candidates - normalized candidate rows.
 * @returns the rendered text block.
 */
export declare function renderFindResults(query: string, candidates: FindCandidateValue[]): string;
/**
 * Render a successful install as model-facing prose.
 * @param name - installed skill name.
 * @param scope - installed scope.
 * @param path - absolute installed directory.
 * @param description - routing description.
 * @returns the rendered text block.
 */
export declare function renderInstallResult(name: string, scope: string, path: string, description: string): string;
/**
 * Render a successful removal as model-facing prose.
 * @param name - removed skill name.
 * @param scope - scope the skill was removed from.
 * @returns the rendered text block.
 */
export declare function renderRemoveResult(name: string, scope: string): string;
/**
 * Register the three model-facing tools.
 * @param ctx - host context whose tools registry receives the tools.
 * @param config - validated plugin configuration.
 * @param provider - managed provider for catalog invalidation.
 * @param tempManager - temporary skill lifecycle manager.
 */
export declare function registerTools(ctx: Context, config: Config, provider: ManagedSkillProvider, tempManager: TempSkillManager): void;
