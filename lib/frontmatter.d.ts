/**
 * SKILL.md frontmatter parsing shared by the managed provider and installs.
 *
 * @module dsh-find-skill/frontmatter
 */
/** Parsed skill file: validated routing fields plus the instruction body. */
export interface ParsedSkillFile {
    /** Kebab-case skill name from frontmatter. */
    readonly name: string;
    /** Routing description from frontmatter. */
    readonly description: string;
    /** Optional extra routing guidance. */
    readonly whenToUse?: string;
    /** Whether the model may load this skill. */
    readonly modelInvocable: boolean;
    /** Whether a user may invoke this skill directly. */
    readonly userInvocable: boolean;
    /** Optional provider-specific metadata object. */
    readonly metadata?: Readonly<Record<string, unknown>>;
    /** Markdown instruction body after frontmatter removal. */
    readonly content: string;
}
/**
 * Split YAML frontmatter from the markdown body.
 * @param raw - full SKILL.md text.
 * @returns parsed YAML data plus the remaining body.
 */
export declare function parseFrontmatter(raw: string): {
    data: Record<string, unknown>;
    content: string;
};
/**
 * Parse and validate one SKILL.md document.
 * @param raw - full SKILL.md text.
 * @param source - human-readable source label used in error messages.
 * @returns validated routing fields and body; throws on invalid names or a missing description.
 */
export declare function parseSkillContent(raw: string, source: string): ParsedSkillFile;
