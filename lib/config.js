/**
 * Configuration for the dsh-find-skill plugin.
 *
 * @module dsh-find-skill/config
 */
import Schema from '@deepseek-ai/schemastery';
/** Validated schema for {@link Config}; defaults fill every documented field. */
export const Config = Schema.object({
    searchApiBase: Schema.string().default('https://skills.sh'),
    searchLimit: Schema.number().min(1).max(100).default(20),
    prioritySources: Schema.array(Schema.string()).default(['vercel-labs', 'vercel', 'anthropics', 'microsoft', 'google', 'github']),
    cliCommand: Schema.string().default('npx -y skills@latest'),
    installDefaultScope: Schema.union(['temp', 'project', 'global']).default('temp'),
    projectSkillRoot: Schema.string().default('.dsh/skills-bridge'),
    globalSkillRoot: Schema.string(),
    tempSkillRoot: Schema.string(),
    providerRank: Schema.number().min(1).max(1000).default(350),
    compactDisposePolicy: Schema.union(['keep', 'dispose', 'ask']).default('keep'),
    registerFindTool: Schema.boolean().default(true),
    registerInstallTool: Schema.boolean().default(true),
    registerRemoveTool: Schema.boolean().default(true),
    registerCommand: Schema.boolean().default(true),
});
