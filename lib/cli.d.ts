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
/** Outcome of one spawned CLI command. */
export interface CliResult {
    /** Captured stdout. */
    readonly stdout: string;
    /** Captured stderr. */
    readonly stderr: string;
}
/**
 * Run one command line with arguments and capture its output.
 * @param commandLine - executable plus fixed leading tokens (e.g. npx -y skills@latest).
 * @param args - additional arguments appended after the fixed tokens.
 * @param options - cwd, environment, and abort signal for the child process.
 * @returns captured stdout and stderr; rejects on a non-zero exit.
 */
export declare function runCli(commandLine: string, args: string[], options?: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    signal?: AbortSignal;
}): Promise<CliResult>;
/** A skill fetched into a throwaway directory, ready for adoption. */
export interface FetchedSkill {
    /** Directory containing the SKILL.md bundle. */
    readonly skillDir: string;
    /** Directory holding all throwaway fetch artifacts. */
    readonly scratchRoot: string;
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
export declare function fetchSkillViaCli(cliCommand: string, source: string, skillName: string | undefined, workBase: string, signal?: AbortSignal): Promise<FetchedSkill>;
/**
 * Locate the installed skill directory inside a CLI install root.
 * @param installedRoot - the .agents/skills directory written by the CLI.
 * @param skillName - expected frontmatter name; optional for single-skill installs.
 * @returns the absolute skill directory path.
 */
export declare function locateInstalledSkill(installedRoot: string, skillName?: string): Promise<string>;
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
export declare function syncSkillsViaCli(cliCommand: string, projectRoot: string, workBase: string, signal?: AbortSignal): Promise<void>;
/**
 * Remove a throwaway fetch scratch root.
 * @param fetched - the fetched skill whose scratch space should be discarded.
 * @returns a promise settling when cleanup finishes.
 */
export declare function cleanupFetch(fetched: FetchedSkill): Promise<void>;
/** Resolve the default scratch base directory. */
export declare function defaultWorkBase(): string;
