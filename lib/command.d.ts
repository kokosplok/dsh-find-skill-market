/**
 * Human-facing /skill command family: find / install / remove / list.
 *
 * The command registry is a closed client-side namespace; the /skill command
 * complements the model-facing tools without intercepting /<skill-name>
 * invocation gestures.
 *
 * @module dsh-find-skill/command
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Config, InstallScope } from './config.ts';
import type { ManagedSkillProvider } from './provider.ts';
import type { TempSkillManager } from './temp.ts';
/**
 * Register the /skill human command when the commands service is present.
 * @param ctx - host context; the commands service is looked up opportunistically.
 * @param config - validated plugin configuration.
 * @param provider - managed provider for catalog invalidation.
 * @param tempManager - temporary skill lifecycle manager.
 */
export declare function registerCommand(ctx: Context, config: Config, provider: ManagedSkillProvider, tempManager: TempSkillManager): void;
/** Parsed /skill command line. */
export interface ParsedSkillCommand {
    /** Action to perform. */
    readonly action: 'find' | 'install' | 'update' | 'sync' | 'remove' | 'list';
    /** Positional argument (query, source, or name). */
    readonly arg?: string;
    /** --skill option value. */
    readonly skill?: string;
    /** --scope option value. */
    readonly scope?: InstallScope;
}
/**
 * Parse one /skill command line into its parts.
 * @param rawInput - text following the command name, including whitespace.
 * @returns the parsed action, positional argument, and options.
 */
export declare function parseSkillCommand(rawInput: string): ParsedSkillCommand;
