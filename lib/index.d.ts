/**
 * dsh-find-skill: bridge the vercel-labs/skills ecosystem into dsh.
 *
 * The plugin exposes model-facing search/install/remove tools, a human-facing
 * /skill command, and a managed skill provider. Skills install into
 * plugin-owned roots (temp / project / global), isolated from hand-written
 * .dsh/skills and shared .agents/skills directories.
 *
 * @module dsh-find-skill
 */
import type { Context } from '@deepseek-ai/cordis';
import { Config } from './config.ts';
export { Config };
export type { CompactDisposePolicy, InstallScope } from './config.ts';
export declare const name = "dsh-find-skill-market";
/** Services required by the plugin. */
export declare const inject: readonly ["tools", "skills"];
/**
 * Register the dsh-find-skill plugin: managed provider, model tools, the
 * /skill command, and temporary-skill lifecycle wiring.
 * @param ctx - the Cordis context hosting this plugin.
 * @param config - validated deployment configuration.
 */
export declare function apply(ctx: Context, config?: Config): void;
