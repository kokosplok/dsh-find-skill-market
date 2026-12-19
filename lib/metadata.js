/**
 * Per-install provenance metadata stored inside managed skill directories so
 * update can re-fetch the same source.
 *
 * @module dsh-find-skill/metadata
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
/** Metadata file name inside each managed skill directory. */
export const METADATA_FILE = '.dsh-find-skill.json';
/**
 * Write install metadata into a managed skill directory.
 * @param dir - the managed skill directory.
 * @param meta - provenance to persist.
 * @returns a promise settling when the metadata file is written.
 */
export async function writeMetadata(dir, meta) {
    await writeFile(join(dir, METADATA_FILE), JSON.stringify(meta, null, 2), 'utf8');
}
/**
 * Read install metadata from a managed skill directory.
 * @param dir - the managed skill directory.
 * @returns the parsed provenance, or undefined when missing or malformed.
 */
export async function readMetadata(dir) {
    try {
        const raw = await readFile(join(dir, METADATA_FILE), 'utf8');
        const parsed = JSON.parse(raw);
        if (typeof parsed.source !== 'string' || parsed.source.length === 0)
            return undefined;
        if (typeof parsed.installedAt !== 'number')
            return undefined;
        if (parsed.scope !== 'temp' && parsed.scope !== 'project' && parsed.scope !== 'global')
            return undefined;
        return {
            source: parsed.source,
            ...parsed.skill !== undefined && typeof parsed.skill === 'string' ? { skill: parsed.skill } : {},
            installedAt: parsed.installedAt,
            scope: parsed.scope,
        };
    }
    catch {
        return undefined;
    }
}
