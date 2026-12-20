/**
 * Official skills CLI integration: source resolution, fetching, and adoption
 * of installed skills into plugin-managed roots.
 *
 * The CLI always installs into its own agent directories, so every fetch runs
 * inside a throwaway work/home pair and only the requested skill directory is
 * adopted; all other artifacts are discarded with the throwaway directory.
 *
 * @module dsh-find-skill/cli
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, extname, join } from 'node:path';
import { parseSkillContent } from "./frontmatter.js";

/**
 * On Windows npm/npx/corepack/pnpm are `.cmd` batch shims. Node's spawn()
 * without a shell cannot start them (CreateProcess fails with ENOENT naming
 * the bare command), so resolve the shim and route it through cmd.exe.
 */
const IS_WINDOWS = process.platform === 'win32';
const COMSPEC = process.env.ComSpec ?? 'cmd.exe';
/** Characters cmd.exe treats as syntax even inside a single token. */
const CMD_METACHARS = /[\s"&|<>^()%!,;=]/;
/** Quote one argv token for a `cmd.exe /d /s /c` command line. */
function quoteCmdArg(arg) {
    return CMD_METACHARS.test(arg) ? `"${arg.replace(/"/g, '""')}"` : arg;
}
/**
 * Resolve a command the way cmd.exe would: PATH directories crossed with
 * PATHEXT. Returns undefined when nothing matches.
 */
function resolveWindowsCommand(command) {
    const extensions = (process.env.PATHEXT ?? '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean);
    const names = extname(command) === '' ? extensions.map(extension => command + extension) : [command];
    if (/[\\/]/.test(command)) {
        for (const name of names) {
            if (existsSync(name))
                return name;
        }
        return undefined;
    }
    for (const entry of (process.env.PATH ?? '').split(delimiter)) {
        const dir = entry.trim().replace(/^"(.*)"$/, '$1');
        if (dir === '')
            continue;
        for (const name of names) {
            const candidate = join(dir, name);
            if (existsSync(candidate))
                return candidate;
        }
    }
    return undefined;
}
/**
 * Run one command line with arguments and capture its output.
 * @param commandLine - executable plus fixed leading tokens (e.g. npx -y skills@latest).
 * @param args - additional arguments appended after the fixed tokens.
 * @param options - cwd, environment, and abort signal for the child process.
 * @returns captured stdout and stderr; rejects on a non-zero exit.
 */
export function runCli(commandLine, args, options = {}) {
    const tokens = commandLine.trim().split(/\s+/);
    if (tokens.length === 0)
        throw new Error('cliCommand is empty');
    const [command, ...fixed] = tokens;
    const argv = [...fixed, ...args];
    let file = command;
    let viaShell = false;
    if (IS_WINDOWS) {
        const resolved = resolveWindowsCommand(command);
        if (resolved !== undefined) {
            file = resolved;
            viaShell = /\.(?:cmd|bat)$/i.test(resolved);
        }
        else {
            // Let cmd.exe perform its own PATH/PATHEXT lookup and report its
            // error if the command truly does not exist.
            viaShell = true;
        }
    }
    return new Promise((resolvePromise, reject) => {
        const child = viaShell
            ? spawn(COMSPEC, ['/d', '/s', '/c', `"${[file, ...argv].map(quoteCmdArg).join(' ')}"`], {
                cwd: options.cwd,
                env: options.env,
                stdio: ['ignore', 'pipe', 'pipe'],
                shell: false,
                windowsVerbatimArguments: true,
                windowsHide: true,
            })
            : spawn(file, argv, {
                cwd: options.cwd,
                env: options.env,
                stdio: ['ignore', 'pipe', 'pipe'],
                shell: false,
                windowsHide: IS_WINDOWS,
            });
        let stdout = '';
        let stderr = '';
        child.stdout?.on('data', (chunk) => { stdout += String(chunk); });
        child.stderr?.on('data', (chunk) => { stderr += String(chunk); });
        const abort = () => { child.kill('SIGTERM'); };
        options.signal?.addEventListener('abort', abort, { once: true });
        child.on('error', (error) => {
            options.signal?.removeEventListener('abort', abort);
            reject(error);
        });
        child.on('close', (code) => {
            options.signal?.removeEventListener('abort', abort);
            if (code === 0) {
                resolvePromise({ stdout, stderr });
            }
            else {
                reject(new Error(`${commandLine} exited with code ${code}: ${stderr.trim().slice(-800)}`));
            }
        });
    });
}
function throwawayEnv(home) {
    return {
        ...process.env,
        HOME: home,
        XDG_CONFIG_HOME: join(home, '.config'),
        XDG_DATA_HOME: join(home, '.local', 'share'),
        XDG_CACHE_HOME: join(home, '.cache'),
        // Keep the npm cache in the real home so npx does not re-download per fetch.
        npm_config_cache: process.env.npm_config_cache ?? join(homedir(), '.npm'),
    };
}
/**
 * Fetch one skill through the official CLI into a throwaway work directory.
 * @param cliCommand - configured CLI command line.
 * @param source - skill source (owner/repo, URL, or owner/repo@skill).
 * @param skillName - exact skill name filter; optional when the source selects one skill.
 * @param workBase - base directory for throwaway scratch space.
 * @param signal - cancellation signal.
 * @returns the adopted skill directory plus its scratch root.
 */
export async function fetchSkillViaCli(cliCommand, source, skillName, workBase, signal) {
    await mkdir(workBase, { recursive: true });
    const scratchRoot = await mkdtemp(join(workBase, 'fetch-'));
    const work = join(scratchRoot, 'work');
    const home = join(scratchRoot, 'home');
    await mkdir(work, { recursive: true });
    await mkdir(home, { recursive: true });
    const args = ['add', source, '-y'];
    if (skillName !== undefined && skillName.length > 0) {
        args.push('--skill', skillName);
    }
    try {
        await runCli(cliCommand, args, { cwd: work, env: throwawayEnv(home), signal });
        const installedRoot = join(work, '.agents', 'skills');
        const skillDir = await locateInstalledSkill(installedRoot, skillName);
        return { skillDir, scratchRoot };
    }
    catch (error) {
        // A failed fetch must not leave a throwaway home/work pair behind.
        await rm(scratchRoot, { recursive: true, force: true });
        throw error;
    }
}
/**
 * Locate the installed skill directory inside a CLI install root.
 * @param installedRoot - the .agents/skills directory written by the CLI.
 * @param skillName - expected frontmatter name; optional for single-skill installs.
 * @returns the absolute skill directory path.
 */
export async function locateInstalledSkill(installedRoot, skillName) {
    const entries = await readdir(installedRoot, { withFileTypes: true }).catch(() => []);
    const dirs = entries.filter(entry => entry.isDirectory()).map(entry => join(installedRoot, entry.name));
    if (dirs.length === 0)
        throw new Error(`${installedRoot} contains no installed skill directories`);
    if (skillName !== undefined) {
        for (const dir of dirs) {
            try {
                const parsed = parseSkillContent(await readFile(join(dir, 'SKILL.md'), 'utf8'), dir);
                if (parsed.name === skillName)
                    return dir;
            }
            catch {
                // Invalid or unreadable skill directories are skipped while matching.
            }
        }
    }
    if (dirs.length === 1)
        return dirs[0];
    throw new Error(`${installedRoot} contains multiple skill directories; pass an explicit skill name`);
}
/**
 * Run the CLI's experimental_sync in a real project, with an isolated HOME so
 * no real agent directories are touched. Skills land in the project's
 * universal <project>/.agents/skills directory for adoption.
 * @param cliCommand - configured CLI command line.
 * @param projectRoot - project whose node_modules is scanned.
 * @param workBase - base directory for throwaway scratch space.
 * @param signal - cancellation signal.
 * @returns a promise settling when sync finishes.
 */
export async function syncSkillsViaCli(cliCommand, projectRoot, workBase, signal) {
    await mkdir(workBase, { recursive: true });
    const scratchRoot = await mkdtemp(join(workBase, 'sync-'));
    const home = join(scratchRoot, 'home');
    await mkdir(home, { recursive: true });
    try {
        await runCli(cliCommand, ['experimental_sync', '-y'], {
            cwd: projectRoot,
            env: throwawayEnv(home),
            signal,
        });
    }
    finally {
        await rm(scratchRoot, { recursive: true, force: true });
    }
}
/**
 * Remove a throwaway fetch scratch root.
 * @param fetched - the fetched skill whose scratch space should be discarded.
 * @returns a promise settling when cleanup finishes.
 */
export async function cleanupFetch(fetched) {
    await rm(fetched.scratchRoot, { recursive: true, force: true });
}
/** Resolve the default scratch base directory. */
export function defaultWorkBase() {
    return tmpdir();
}
