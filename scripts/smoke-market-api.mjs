/**
 * End-to-end smoke test for the marketplace JSON routes without a browser.
 * Mounts the routes on a fake webServer, exercises search -> install -> list
 * -> installed marker -> remove against an isolated global root, and cleans up.
 *
 * Run: node scripts/smoke-market-api.mjs
 */
import { Readable } from 'node:stream';
import { existsSync } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerMarketRoutes } from '../lib/market-api.js';

const here = dirname(fileURLToPath(import.meta.url));
const testRoot = join(here, '..', '.smoke-tmp');
// Use the bundled `skills` CLI through the configured command so the Windows
// `.cmd` shim path is exercised too. Set SKILLS_CLI_COMMAND to override.
const cliCommand = process.env.SKILLS_CLI_COMMAND ?? 'npx -y skills@latest';

const config = {
    searchApiBase: 'https://skills.sh',
    searchLimit: 5,
    prioritySources: ['vercel-labs', 'vercel', 'anthropics', 'microsoft', 'google', 'github'],
    cliCommand,
    globalSkillRoot: join(testRoot, 'global'),
    tempSkillRoot: join(testRoot, 'tmp'),
    projectSkillRoot: '.dsh/skills-bridge',
};
const provider = { config, notifyChanged() {}, list: async () => [] };
const tempManager = { list: () => [], remove: async () => false };
const routes = new Map();
const ctx = {
    skills: { register: () => () => {} },
    inject(_services, callback) {
        callback({
            effect(fn) { fn(); },
            webServer: {
                register(route) { routes.set(route.path, route); return () => {}; },
            },
        });
    },
};
registerMarketRoutes(ctx, config, provider, tempManager);

function request(method, path, body) {
    const payload = body === undefined ? [] : [Buffer.from(JSON.stringify(body))];
    const req = Readable.from(payload);
    req.method = method;
    req.url = path;
    req.headers = {};
    const route = [...routes.entries()].find(([prefix]) => path.startsWith(prefix));
    if (route === undefined) throw new Error(`no route for ${path}`);
    return new Promise((resolve, reject) => {
        const res = {
            status: 0,
            headers: {},
            headersSent: false,
            writeHead(status, headers = {}) { this.status = status; this.headers = headers; this.headersSent = true; },
            end(data) {
                this.headersSent = true;
                const text = data === undefined ? '' : String(data);
                let json;
                try { json = JSON.parse(text); } catch { json = undefined; }
                resolve({ status: this.status, json, text });
            },
        };
        route[1].handler(req, res);
        setTimeout(() => reject(new Error(`timeout waiting for ${method} ${path}`)), 120000).unref();
    });
}

function assert(condition, message) {
    if (!condition) throw new Error(`ASSERT FAILED: ${message}`);
}

let passed = 0;
function pass(message) { passed++; console.log(`PASS ${passed}: ${message}`); }

try {
    await mkdir(testRoot, { recursive: true });
    const search = await request('GET', '/dsh-find-skill-market/api/search?q=skills&limit=5');
    assert(search.status === 200, `search status ${search.status}: ${search.text}`);
    assert(Array.isArray(search.json.candidates) && search.json.candidates.length > 0, 'search returns candidates');
    assert(search.json.candidates[0].installed === false, 'fresh root has no installed candidate');
    pass(`GET /search returned ${search.json.candidates.length} candidates; top=${search.json.candidates[0].name}`);

    const discover = await request('GET', '/dsh-find-skill-market/api/discover?limit=6');
    assert(discover.status === 200, `discover status ${discover.status}: ${discover.text}`);
    for (const key of ['weekly', 'monthly', 'leaderboard']) {
        assert(Array.isArray(discover.json[key]) && discover.json[key].length === 6, `discover.${key} has 6 entries`);
    }
    const boardTop = discover.json.leaderboard[0];
    assert(boardTop.installs > 0 && Array.isArray(boardTop.weekly) && boardTop.weekly.length === 8, 'leaderboard entries carry installs and 8 weekly buckets');
    assert(discover.json.weekly[0].weeklyTotal >= discover.json.weekly[1].weeklyTotal, 'weekly list sorted by weekly installs');
    assert(discover.json.monthly[0].weeklyTotal >= discover.json.monthly[1].weeklyTotal, 'monthly list sorted by monthly installs');
    assert(discover.json.leaderboard[0].installs >= discover.json.leaderboard[1].installs, 'leaderboard sorted by total installs');
    pass(`GET /discover returned weekly=${discover.json.weekly[0].name}(${discover.json.weekly[0].weeklyTotal}), monthly=${discover.json.monthly[0].name}(${discover.json.monthly[0].weeklyTotal}), board=${discover.json.leaderboard[0].name}(${discover.json.leaderboard[0].installs})`);

    const bigDiscover = await request('GET', '/dsh-find-skill-market/api/discover?limit=60');
    assert(bigDiscover.status === 200, `big discover status ${bigDiscover.status}`);
    assert(bigDiscover.json.leaderboard.length === 60 && bigDiscover.json.weekly.length === 60 && bigDiscover.json.monthly.length === 60, 'discover returns 60 entries per list for pagination');
    pass(`GET /discover?limit=60 returned ${bigDiscover.json.leaderboard.length} entries per list for 12-per-page pagination`);

    const empty = await request('GET', '/dsh-find-skill-market/api/installed');
    assert(empty.status === 200 && Array.isArray(empty.json.skills) && empty.json.skills.length === 0, 'fresh root lists no installed skills');
    pass('GET /installed starts empty');

    const bad = await request('POST', '/dsh-find-skill-market/api/install', { source: '', scope: 'global' });
    assert(bad.status === 400 && typeof bad.json.error === 'string', 'empty source is rejected with 400');
    pass('POST /install rejects an empty source with 400');

    const installed = await request('POST', '/dsh-find-skill-market/api/install', { source: 'vercel-labs/skills', skill: 'find-skills', scope: 'global' });
    assert(installed.status === 200, `install status ${installed.status}: ${installed.text}`);
    assert(installed.json.installed === true && installed.json.name === 'find-skills' && installed.json.scope === 'global', 'install result payload');
    assert(existsSync(join(config.globalSkillRoot, 'find-skills', 'SKILL.md')), 'installed SKILL.md exists in isolated global root');
    pass(`POST /install installed ${installed.json.name} (${installed.json.scope}) via ${cliCommand} -> ${installed.json.path}`);

    const list = await request('GET', '/dsh-find-skill-market/api/installed');
    assert(list.status === 200 && list.json.skills.length === 1 && list.json.skills[0].name === 'find-skills', 'installed list contains find-skills');

    const discoverMarked = await request('GET', '/dsh-find-skill-market/api/discover?limit=6');
    const boardRow = discoverMarked.json.leaderboard.find(row => row.name === 'find-skills');
    assert(boardRow !== undefined && boardRow.installed === true, 'discover marks installed leaderboard skill');
    pass('GET /discover marks find-skills as installed');
    assert(list.json.skills[0].description.length > 0, 'installed list carries parsed description');
    pass(`GET /installed lists find-skills with metadata: ${JSON.stringify({ source: list.json.skills[0].source, scope: list.json.skills[0].scope })}`);

    const marked = await request('GET', '/dsh-find-skill-market/api/search?q=skills&limit=5');
    const row = marked.json.candidates.find(candidate => candidate.name === 'find-skills');
    assert(row !== undefined && row.installed === true, 'search marks installed candidate');
    pass('GET /search marks find-skills as installed');

    const traversal = await request('POST', '/dsh-find-skill-market/api/remove', { name: '../evil', scope: 'global' });
    assert(traversal.status === 400, 'path-like skill name is rejected');
    pass('POST /remove rejects path-like names with 400');

    const removed = await request('POST', '/dsh-find-skill-market/api/remove', { name: 'find-skills', scope: 'global' });
    assert(removed.status === 200 && removed.json.removed === true && removed.json.scope === 'global', 'remove result payload');
    assert(!existsSync(join(config.globalSkillRoot, 'find-skills')), 'installed directory removed');
    pass('POST /remove removed find-skills from the isolated global root');

    const after = await request('GET', '/dsh-find-skill-market/api/installed');
    assert(after.status === 200 && after.json.skills.length === 0, 'installed list empty after removal');
    pass('GET /installed is empty after removal');
    console.log(`ALL ${passed} CHECKS PASSED; routes mounted: ${routes.size}`);
}
finally {
    await rm(testRoot, { recursive: true, force: true }).catch(() => {});
}
