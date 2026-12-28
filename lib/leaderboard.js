/**
 * skills.sh leaderboard: the site embeds its full ranking payload (total installs
 * plus eight weekly install buckets per skill) in the Next.js flight data of the
 * homepage. This module extracts that payload once and derives the
 * "most installed this week/month" and "all-time leaderboard" lists.
 *
 * @module dsh-find-skill-market/leaderboard
 */

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = { at: 0, skills: null, inflight: null };

function normalizeBase(base) {
    return base.endsWith('/') ? base.slice(0, -1) : base;
}

/**
 * Extract the `initialSkills` leaderboard array from the skills.sh homepage HTML.
 * @param html - raw homepage HTML.
 * @returns normalized leaderboard entries with total and weekly install counts.
 */
export function extractLeaderboard(html) {
    const chunks = [];
    const pattern = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
    let match;
    while ((match = pattern.exec(html)) !== null) {
        try {
            chunks.push(JSON.parse('"' + match[1] + '"'));
        }
        catch {
            // A malformed flight chunk simply does not contribute.
        }
    }
    const payload = chunks.join('');
    const marker = '"initialSkills":[';
    const start = payload.indexOf(marker);
    if (start === -1)
        throw new Error('skills.sh leaderboard payload not found (initialSkills missing)');
    const open = start + marker.length - 1;
    let depth = 0;
    let end = -1;
    for (let i = open; i < payload.length; i += 1) {
        const ch = payload[i];
        if (ch === '[')
            depth += 1;
        else if (ch === ']') {
            depth -= 1;
            if (depth === 0) {
                end = i;
                break;
            }
        }
    }
    if (end === -1)
        throw new Error('skills.sh leaderboard payload truncated');
    const raw = JSON.parse(payload.slice(open, end + 1));
    return raw.map(skill => ({
        id: `${skill.source}/${skill.skillId}`,
        name: skill.name,
        source: skill.source,
        installs: Number(skill.installs) || 0,
        weekly: Array.isArray(skill.weeklyInstalls) ? skill.weeklyInstalls.map(value => Number(value) || 0) : [],
        isOfficial: skill.isOfficial === true,
    }));
}

/** Sum the last `weeks` weekly install buckets. */
export function weeklyTotal(skill, weeks) {
    const slice = skill.weekly.slice(Math.max(0, skill.weekly.length - weeks));
    return slice.reduce((total, value) => total + value, 0);
}

/**
 * Top skills by installs within the last `weeks` weeks (1 = this week, 4 ≈ this month).
 * @param skills - normalized leaderboard entries.
 * @param weeks - number of trailing weekly buckets to sum.
 * @param limit - maximum entries to return.
 * @returns entries annotated with `weeklyTotal`, sorted descending.
 */
export function topWeekly(skills, weeks, limit) {
    return [...skills]
        .map(skill => ({ ...skill, weeklyTotal: weeklyTotal(skill, weeks) }))
        .sort((a, b) => b.weeklyTotal - a.weeklyTotal || b.installs - a.installs)
        .slice(0, limit);
}

/**
 * All-time leaderboard by total installs.
 * @param skills - normalized leaderboard entries.
 * @param limit - maximum entries to return.
 * @returns entries sorted by total installs descending.
 */
export function topAllTime(skills, limit) {
    return [...skills]
        .sort((a, b) => b.installs - a.installs)
        .slice(0, limit);
}

/**
 * Fetch and cache the skills.sh leaderboard.
 * @param base - skills.sh base URL.
 * @param signal - optional cancellation signal forwarded to the fetch.
 * @returns normalized leaderboard entries, cached for ten minutes; a stale cache
 *   is returned when the remote fetch fails and a cache already exists.
 */
export async function fetchLeaderboardSkills(base, signal) {
    if (cache.skills !== null && Date.now() - cache.at < CACHE_TTL_MS)
        return cache.skills;
    if (cache.inflight !== null)
        return cache.inflight;
    cache.inflight = (async () => {
        try {
            const response = await fetch(`${normalizeBase(base)}/`, {
                signal,
                headers: { 'user-agent': 'dsh-find-skill-market (DSH plugin)', accept: 'text/html' },
            });
            if (!response.ok)
                throw new Error(`skills.sh returned HTTP ${response.status}`);
            const skills = extractLeaderboard(await response.text());
            cache.skills = skills;
            cache.at = Date.now();
            return skills;
        }
        catch (error) {
            if (cache.skills !== null)
                return cache.skills;
            throw error;
        }
        finally {
            cache.inflight = null;
        }
    })();
    return cache.inflight;
}
