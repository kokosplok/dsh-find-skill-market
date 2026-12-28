/**
 * Install / remove service: fetch skills through the official CLI and place
 * them into temp / project / global managed scopes.
 *
 * @module dsh-find-skill/install
 */
import { cp, mkdir, readFile, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { cleanupFetch, fetchSkillViaCli, syncSkillsViaCli } from "./cli.js";
import { parseSkillContent } from "./frontmatter.js";
import { writeMetadata } from "./metadata.js";
import { resolveRoots } from "./roots.js";
import { isSkillName } from '@deepseek-ai/dsh-skill';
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
export async function installSkill(registerSkill, config, provider, tempManager, scope, source, skillName, cwd, signal, owner) {
    const targetScope = scope ?? config.installDefaultScope ?? 'temp';
    const roots = resolveRoots(config, cwd);
    const fetched = await fetchSkillViaCli(config.cliCommand ?? 'npx -y skills@latest', source, skillName, roots.tempSkillDir, signal);
    try {
        const skillPath = join(fetched.skillDir, 'SKILL.md');
        const raw = await readFile(skillPath, 'utf8');
        const parsed = parseSkillContent(raw, skillPath);
        const targetRoot = targetScope === 'temp'
            ? roots.tempSkillDir
            : targetScope === 'global'
                ? roots.globalSkillDir
                : roots.projectSkillDir;
        const targetDir = join(targetRoot, parsed.name);
        await mkdir(targetRoot, { recursive: true });
        // Replace semantics: a re-install fully replaces the previous bundle.
        await rm(targetDir, { recursive: true, force: true });
        await cp(fetched.skillDir, targetDir, { recursive: true });
        await writeMetadata(targetDir, {
            source,
            ...skillName !== undefined && skillName.length > 0 ? { skill: skillName } : {},
            installedAt: Date.now(),
            scope: targetScope,
        });
        if (targetScope === 'temp') {
            await tempManager.add({
                source: 'custom',
                name: parsed.name,
                description: parsed.description,
                ...parsed.whenToUse !== undefined ? { whenToUse: parsed.whenToUse } : {},
                ...parsed.metadata !== undefined ? { metadata: parsed.metadata } : {},
                content: parsed.content,
            }, targetDir, owner, registerSkill);
        }
        else {
            provider.notifyChanged();
        }
        return { installed: true, name: parsed.name, scope: targetScope, path: targetDir, description: parsed.description };
    }
    finally {
        await cleanupFetch(fetched);
    }
}
/**
 * Remove a skill from a managed scope.
 * @param provider - managed provider used to invalidate catalogs.
 * @param tempManager - temporary skill lifecycle manager.
 * @param scope - target scope; when omitted, temp then project then global are tried.
 * @param name - kebab-case skill name to remove.
 * @param cwd - workspace selector for project scope.
 * @returns the removal result; throws when the skill is not found in any scope.
 */
export async function removeSkill(provider, tempManager, scope, name, cwd) {
    if (!isSkillName(name))
        throw new Error(`${name} is not a valid kebab-case skill name`);
    const config = providerConfigOf(provider);
    const roots = resolveRoots(config, cwd);
    const scopes = scope !== undefined ? [scope] : ['temp', 'project', 'global'];
    for (const candidate of scopes) {
        if (candidate === 'temp') {
            if (await tempManager.remove(name)) {
                return { removed: true, name, scope: candidate };
            }
            continue;
        }
        const root = candidate === 'global' ? roots.globalSkillDir : roots.projectSkillDir;
        const dir = join(root, name);
        if (!(await dirExists(dir)))
            continue;
        await rm(dir, { recursive: true, force: true });
        if (await dirExists(dir))
            throw new Error(`failed to remove ${name} from ${candidate}`);
        provider.notifyChanged();
        return { removed: true, name, scope: candidate };
    }
    throw new Error(`${name} is not installed in any managed scope`);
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
export async function updateSkill(registerSkill, config, provider, tempManager, scope, name, cwd, signal) {
    if (!isSkillName(name))
        throw new Error(`${name} is not a valid kebab-case skill name`);
    const roots = resolveRoots(config, cwd);
    const scopes = scope !== undefined ? [scope] : ['temp', 'project', 'global'];
    const { readMetadata, writeMetadata: persistMetadata } = await import("./metadata.js");
    for (const candidate of scopes) {
        let dir;
        let owner;
        if (candidate === 'temp') {
            const entry = tempManager.list().find(item => item.name === name);
            dir = entry?.dir;
            owner = entry?.owner;
        }
        else {
            const root = candidate === 'global' ? roots.globalSkillDir : roots.projectSkillDir;
            dir = join(root, name);
        }
        if (dir === undefined || !(await dirExists(dir)))
            continue;
        const meta = await readMetadata(dir);
        if (meta === undefined) {
            throw new Error(`${name} (${candidate}) has no recorded source; remove and re-install instead`);
        }
        const fetched = await fetchSkillViaCli(config.cliCommand ?? 'npx -y skills@latest', meta.source, meta.skill, roots.tempSkillDir, signal);
        try {
            const skillPath = join(fetched.skillDir, 'SKILL.md');
            const raw = await readFile(skillPath, 'utf8');
            const parsed = parseSkillContent(raw, skillPath);
            if (candidate === 'temp') {
                // Drop the old registration before replacing its materialized directory;
                // disposing after the copy would delete the freshly updated files.
                await tempManager.remove(name);
            }
            await rm(dir, { recursive: true, force: true });
            await cp(fetched.skillDir, dir, { recursive: true });
            await persistMetadata(dir, { ...meta, installedAt: Date.now() });
            if (candidate === 'temp') {
                await tempManager.add({
                    source: 'custom',
                    name: parsed.name,
                    description: parsed.description,
                    ...parsed.whenToUse !== undefined ? { whenToUse: parsed.whenToUse } : {},
                    ...parsed.metadata !== undefined ? { metadata: parsed.metadata } : {},
                    content: parsed.content,
                }, dir, owner, registerSkill);
            }
            else {
                provider.notifyChanged();
            }
            return { updated: true, name: parsed.name, scope: candidate };
        }
        finally {
            await cleanupFetch(fetched);
        }
    }
    throw new Error(`${name} is not installed in any managed scope`);
}
async function dirNames(root) {
    const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
    return entries.filter(entry => entry.isDirectory()).map(entry => entry.name);
}
/**
 * Adopt newly created skill directories from a CLI install root into a
 * managed root by moving them (validating SKILL.md first).
 * @param installedRoot - the CLI-written .agents/skills directory.
 * @param destRoot - the managed destination root.
 * @param before - directory names present before the CLI ran.
 * @returns names of adopted skills.
 */
export async function adoptNewSkills(installedRoot, destRoot, before) {
    const after = await dirNames(installedRoot);
    const added = after.filter(name => !before.includes(name));
    const adopted = [];
    await mkdir(destRoot, { recursive: true });
    for (const name of added) {
        const src = join(installedRoot, name);
        try {
            const raw = await readFile(join(src, 'SKILL.md'), 'utf8');
            parseSkillContent(raw, src);
        }
        catch {
            continue; // unreadable or invalid entries stay untouched in .agents/skills
        }
        const dest = join(destRoot, name);
        await rm(dest, { recursive: true, force: true });
        await rename(src, dest);
        await writeMetadata(dest, { source: 'node_modules-sync', installedAt: Date.now(), scope: 'project' });
        adopted.push(name);
    }
    return adopted;
}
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
export async function syncSkills(config, provider, cwd, signal) {
    const roots = resolveRoots(config, cwd);
    const installedRoot = join(roots.projectRoot, '.agents', 'skills');
    const before = await dirNames(installedRoot);
    await syncSkillsViaCli(config.cliCommand ?? 'npx -y skills@latest', roots.projectRoot, roots.tempSkillDir, signal);
    const adopted = await adoptNewSkills(installedRoot, roots.projectSkillDir, before);
    if (adopted.length > 0)
        provider.notifyChanged();
    return { synced: adopted.map(name => ({ name, path: join(roots.projectSkillDir, name) })) };
}
async function dirExists(dir) {
    const { access } = await import('node:fs/promises');
    try {
        await access(dir);
        return true;
    }
    catch {
        return false;
    }
}
// The provider is constructed from the validated config; expose it for root resolution.
function providerConfigOf(provider) {
    return provider.config;
}
