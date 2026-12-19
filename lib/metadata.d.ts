/**
 * Per-install provenance metadata stored inside managed skill directories so
 * update can re-fetch the same source.
 *
 * @module dsh-find-skill/metadata
 */
import type { InstallScope } from './config.ts';
/** Metadata file name inside each managed skill directory. */
export declare const METADATA_FILE = ".dsh-find-skill.json";
/** Provenance of one managed skill install. */
export interface InstallMetadata {
    /** Skill source passed to the CLI (owner/repo, URL, or owner/repo@skill). */
    readonly source: string;
    /** Exact skill name filter used at install time, when any. */
    readonly skill?: string;
    /** Unix epoch milliseconds when the skill was installed. */
    readonly installedAt: number;
    /** Scope the skill was installed into. */
    readonly scope: InstallScope;
}
/**
 * Write install metadata into a managed skill directory.
 * @param dir - the managed skill directory.
 * @param meta - provenance to persist.
 * @returns a promise settling when the metadata file is written.
 */
export declare function writeMetadata(dir: string, meta: InstallMetadata): Promise<void>;
/**
 * Read install metadata from a managed skill directory.
 * @param dir - the managed skill directory.
 * @returns the parsed provenance, or undefined when missing or malformed.
 */
export declare function readMetadata(dir: string): Promise<InstallMetadata | undefined>;
