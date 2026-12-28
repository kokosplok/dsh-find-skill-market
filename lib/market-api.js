/**
 * Browser-facing routes for the visual skills marketplace.
 *
 * The Host keeps ownership of the CLI and managed roots. The Client only talks
 * to these same-origin JSON endpoints:
 *   GET  /dsh-find-skill-market/api/search?q=...&owner=...&limit=...
 *   GET  /dsh-find-skill-market/api/discover?limit=...
 *   GET  /dsh-find-skill-market/api/installed
 *   POST /dsh-find-skill-market/api/install   { source, skill? }
 *   POST /dsh-find-skill-market/api/remove    { name }
 *
 * UI installs target the persistent `global` managed root so they survive
 * session disposal; temp/project scopes remain available through the tools.
 *
 * @module dsh-find-skill-market/market-api
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { searchSkills } from './search.js';
import { fetchLeaderboardSkills, topAllTime, topWeekly } from './leaderboard.js';
import { installSkill, removeSkill } from './install.js';
import { parseSkillContent } from './frontmatter.js';
import { readMetadata } from './metadata.js';
import { resolveRoots } from './roots.js';

const API_PREFIX = '/dsh-find-skill-market/api';
const MAX_BODY_BYTES = 64 * 1024;
const SKILL_NAME_RE = /^[a-z0-9][a-z0-9._-]*$/i;

function sendJson(response, status, payload) {
    const body = JSON.stringify(payload);
    response.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'content-length': Buffer.byteLength(body),
    });
    response.end(body);
}

function readJsonBody(request) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        let settled = false;
        const fail = (error) => {
            if (settled)
                return;
            settled = true;
            reject(error);
        };
        request.on('data', (chunk) => {
            total += chunk.length;
            if (total > MAX_BODY_BYTES) {
                fail(new Error('request body too large'));
                request.destroy();
                return;
            }
            chunks.push(chunk);
        });
        request.on('end', () => {
            if (settled)
                return;
            settled = true;
            try {
                const raw = Buffer.concat(chunks).toString('utf8').trim();
                resolve(raw.length === 0 ? {} : JSON.parse(raw));
            }
            catch {
                reject(new Error('invalid JSON body'));
            }
        });
        request.on('error', fail);
    });
}

async function listGlobalSkills(config) {
    const roots = resolveRoots(config);
    const entries = await readdir(roots.globalSkillDir, { withFileTypes: true }).catch(() => []);
    const skills = [];
    for (const entry of entries) {
        if (!entry.isDirectory())
            continue;
        const dir = join(roots.globalSkillDir, entry.name);
        const skillPath = join(dir, 'SKILL.md');
        const raw = await readFile(skillPath, 'utf8').catch(() => undefined);
        if (raw === undefined)
            continue;
        try {
            const parsed = parseSkillContent(raw, skillPath);
            const meta = await readMetadata(dir);
            skills.push({
                name: parsed.name,
                description: parsed.description ?? '',
                source: meta?.source ?? null,
                installedAt: meta?.installedAt ?? null,
                scope: 'global',
            });
        }
        catch {
            // A malformed directory is not a managed skill; leave it untouched.
        }
    }
    skills.sort((a, b) => a.name.localeCompare(b.name));
    return skills;
}

/**
 * Register the marketplace HTTP routes whenever the Host exposes webServer.
 * @param ctx - plugin Host context.
 * @param config - validated plugin configuration.
 * @param provider - managed provider for catalog invalidation and removal.
 * @param tempManager - temporary skill manager, used for installed markers.
 */
export function registerMarketRoutes(ctx, config, provider, tempManager) {
    ctx.inject(['webServer'], (hostCtx) => {
        hostCtx.effect(() => {
            const mounted = [];
            const addRoute = (path, methods, handler) => {
                const dispose = hostCtx.webServer.register({
                    kind: 'exact',
                    path: `${API_PREFIX}${path}`,
                    handler: (request, response) => {
                        void (async () => {
                            try {
                                if (request.method === 'OPTIONS') {
                                    response.writeHead(204, { allow: `${methods.join(', ')}, OPTIONS` });
                                    response.end();
                                    return;
                                }
                                if (!methods.includes(request.method ?? '')) {
                                    response.writeHead(405, { allow: `${methods.join(', ')}, OPTIONS` });
                                    response.end();
                                    return;
                                }
                                await handler(request, response);
                            }
                            catch (error) {
                                if (!response.headersSent) {
                                    sendJson(response, 500, { error: error instanceof Error ? error.message : String(error) });
                                }
                                else {
                                    response.end();
                                }
                            }
                        })();
                    },
                });
                mounted.push(dispose);
            };

            try {
                addRoute('/search', ['GET'], async (request, response) => {
                    const url = new URL(request.url ?? '/', 'http://localhost');
                    const query = (url.searchParams.get('q') ?? '').trim();
                    if (query.length === 0) {
                        sendJson(response, 400, { error: 'query parameter q is required' });
                        return;
                    }
                    const requested = Number.parseInt(url.searchParams.get('limit') ?? '', 10);
                    const fallback = config.searchLimit ?? 20;
                    const limit = Number.isFinite(requested) ? Math.min(50, Math.max(1, requested)) : Math.min(50, fallback);
                    const owner = (url.searchParams.get('owner') ?? '').trim() || undefined;
                    let candidates;
                    try {
                        candidates = await searchSkills(
                            config.searchApiBase ?? 'https://skills.sh',
                            query,
                            limit,
                            owner,
                            undefined,
                            config.prioritySources,
                        );
                    }
                    catch (error) {
                        sendJson(response, 502, { error: `search failed: ${error instanceof Error ? error.message : String(error)}` });
                        return;
                    }
                    const installedNames = new Set(tempManager.list().map(entry => entry.name));
                    for (const skill of await listGlobalSkills(config))
                        installedNames.add(skill.name);
                    sendJson(response, 200, {
                        query,
                        count: candidates.length,
                        candidates: candidates.map(candidate => ({
                            ...candidate,
                            installed: installedNames.has(candidate.name) || installedNames.has(candidate.id),
                        })),
                    });
                });

                addRoute('/discover', ['GET'], async (request, response) => {
                    const url = new URL(request.url ?? '/', 'http://localhost');
                    const requested = Number.parseInt(url.searchParams.get('limit') ?? '', 10);
                    const limit = Number.isFinite(requested) ? Math.min(200, Math.max(1, requested)) : 60;
                    const skills = await fetchLeaderboardSkills(config.searchApiBase ?? 'https://skills.sh');
                    const installedNames = new Set(tempManager.list().map(entry => entry.name));
                    for (const skill of await listGlobalSkills(config))
                        installedNames.add(skill.name);
                    const decorate = (items) => items.map(item => ({
                        ...item,
                        installed: installedNames.has(item.name) || installedNames.has(item.id),
                    }));
                    sendJson(response, 200, {
                        generatedAt: Date.now(),
                        limit,
                        weekly: decorate(topWeekly(skills, 1, limit)),
                        monthly: decorate(topWeekly(skills, 4, limit)),
                        leaderboard: decorate(topAllTime(skills, limit)),
                    });
                });

                addRoute('/installed', ['GET'], async (_request, response) => {
                    sendJson(response, 200, { skills: await listGlobalSkills(config) });
                });

                addRoute('/install', ['POST'], async (request, response) => {
                    const body = await readJsonBody(request);
                    const source = typeof body.source === 'string' ? body.source.trim() : '';
                    if (source.length === 0 || source.length > 500) {
                        sendJson(response, 400, { error: 'source must be a non-empty skill source (owner/repo or URL)' });
                        return;
                    }
                    const skillName = typeof body.skill === 'string' && body.skill.trim().length > 0 ? body.skill.trim() : undefined;
                    if (skillName !== undefined && skillName.length > 200) {
                        sendJson(response, 400, { error: 'skill name is too long' });
                        return;
                    }
                    if (body.scope !== undefined && body.scope !== 'global') {
                        sendJson(response, 400, { error: 'the marketplace installs into the global scope; use skill_install for temp or project scopes' });
                        return;
                    }
                    const result = await installSkill(
                        (skill) => ctx.skills.register(skill),
                        config,
                        provider,
                        tempManager,
                        'global',
                        source,
                        skillName,
                        undefined,
                        undefined,
                        undefined,
                    );
                    sendJson(response, 200, result);
                });

                addRoute('/remove', ['POST'], async (request, response) => {
                    const body = await readJsonBody(request);
                    const name = typeof body.name === 'string' ? body.name.trim() : '';
                    if (!SKILL_NAME_RE.test(name) || name.length > 128) {
                        sendJson(response, 400, { error: 'invalid skill name' });
                        return;
                    }
                    const result = await removeSkill(provider, tempManager, 'global', name, undefined);
                    sendJson(response, 200, result);
                });
            }
            catch (error) {
                for (const dispose of mounted.splice(0).reverse()) {
                    try {
                        dispose();
                    }
                    catch {
                        // Best-effort rollback while the plugin is mounting.
                    }
                }
                throw error;
            }

            return () => {
                for (const dispose of mounted.splice(0).reverse()) {
                    try {
                        dispose();
                    }
                    catch {
                        // The Host may already have torn the route down.
                    }
                }
            };
        }, 'dsh-find-skill-market: marketplace routes');
    });
}
