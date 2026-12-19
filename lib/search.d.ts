/**
 * Remote skill search over the skills.sh API (the same source the official
 * skills find CLI command queries).
 *
 * @module dsh-find-skill/search
 */
/** One remote search candidate from the skills.sh API. */
export interface SearchCandidate {
    /** Skill identifier used in install commands and URLs. */
    readonly id: string;
    /** Display name from the skill frontmatter. */
    readonly name: string;
    /** Total reported install count. */
    readonly installs: number;
    /** Source repository, e.g. vercel-labs/agent-skills. */
    readonly source: string;
    /** Browse URL on skills.sh. */
    readonly url: string;
}
/** Default source owners boosted in result ranking. */
export declare const DEFAULT_PRIORITY_SOURCES: string[];
/**
 * Rank candidates: priority sources first, then by install count descending.
 * @param candidates - raw candidates from the search API.
 * @param prioritySources - source owners boosted to the front (compared by owner segment).
 * @returns the re-ranked candidate list (stable within equal keys).
 */
export declare function rankCandidates(candidates: SearchCandidate[], prioritySources: string[]): SearchCandidate[];
/**
 * Query the skills.sh search API.
 * @param base - API base URL (defaults to the official skills.sh host).
 * @param query - search keywords.
 * @param limit - maximum candidates to request.
 * @param owner - optional GitHub owner filter.
 * @param signal - cancellation signal forwarded to the fetch.
 * @param prioritySources - source owners boosted to the front of results.
 * @returns normalized, ranked remote candidates, or an empty list on non-OK responses.
 */
export declare function searchSkills(base: string, query: string, limit: number, owner?: string, signal?: AbortSignal, prioritySources?: string[]): Promise<SearchCandidate[]>;
