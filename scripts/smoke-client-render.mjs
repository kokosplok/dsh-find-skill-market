/**
 * Render smoke test for the browser half without a live Desktop page.
 * Evaluates client/client.js against a fake module loader and Cordis context,
 * then server-renders every registered slot component with React 18.
 *
 * Run: node scripts/smoke-client-render.mjs
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const source = await readFile(join(here, '..', 'client', 'client.js'), 'utf8');

const loaded = [];
const fakeWindow = { __ModuleLoader__: { load(definition) { loaded.push(definition); } } };
new Function('window', source)(fakeWindow);
if (loaded.length !== 1) throw new Error(`expected one module definition, got ${loaded.length}`);
const definition = loaded[0];
if (definition.id !== 'dsh-find-skill-market') throw new Error(`unexpected module id ${definition.id}`);
const mod = definition.factory((name) => {
    if (name === 'react') return React;
    return require(name);
});
if (typeof mod.apply !== 'function') throw new Error('client module exports no apply');
if (!Array.isArray(mod.inject) || !mod.inject.includes('slots') || !mod.inject.includes('locale')) throw new Error('client inject list is wrong');

let dictionaries;
const registrations = [];
const disposers = [];
const ctx = {
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose); },
    locale: {
        register(ns, dicts) { if (ns !== 'dsh-find-skill-market') throw new Error(`unexpected locale ns ${ns}`); dictionaries = dicts; return () => {}; },
        bind(ns) { return (key) => (dictionaries.zh && dictionaries.zh[key]) ?? key; },
    },
    slots: {
        inject(slotName, callback) { const off = callback(); if (typeof off === 'function') disposers.push(off); return off; },
        register(options, component) { registrations.push({ options, component }); return () => {}; },
    },
};
mod.apply(ctx);
if (!dictionaries || !dictionaries.zh || !dictionaries.en) throw new Error('locale dictionaries were not registered');
if (Object.keys(dictionaries.zh).length !== Object.keys(dictionaries.en).length) throw new Error('zh/en dictionary key counts differ');
for (const key of Object.keys(dictionaries.zh)) if (!(key in dictionaries.en)) throw new Error(`en dictionary missing key ${key}`);

let passed = 0;
const pass = (message) => console.log(`PASS ${++passed}: ${message}`);
for (const { options, component } of registrations) {
    let props = {};
    if (options.name === 'sidebar.panellist') props = { size: 16, active: false };
    if (options.name === 'plugins.tab') props = {};
    const html = renderToStaticMarkup(React.createElement(component, props));
    if (!html || html.length < 10) throw new Error(`${options.name} rendered empty markup`);
    if (options.name === 'sidebar.panellist') {
        if (!html.startsWith('<svg')) throw new Error(`sidebar icon markup unexpected: ${html.slice(0, 120)}`);
        pass(`sidebar.panellist dark icon renders (${html.length} chars)`);
    }
    else if (options.name === 'main') {
        for (const needle of ['技能市场', '发现并一键安装', 'dsfs-root main', 'dsfs-tabs', 'dsfs-searchRow']) if (!html.includes(needle)) throw new Error(`main panel markup missing ${needle}`);
        if (!html.includes('>搜索<')) throw new Error('search button should not be stuck in searching state on first render');
        if (html.includes('搜索中')) throw new Error('search button stuck showing searching label on first render');
        pass(`main panel renders with zh locale (${html.length} chars, search button idle)`);
    }
    else if (options.name === 'plugins.tab') {
        for (const needle of ['技能市场', 'dsfs-root tab', 'dsfs-searchRow']) if (!html.includes(needle)) throw new Error(`plugins tab markup missing ${needle}`);
        pass(`plugins.tab renders (${html.length} chars, includes title/search)`);
    }
}
if (registrations.length !== 3) throw new Error(`expected 3 registrations, got ${registrations.length}`);
for (const dispose of disposers) dispose();
pass('all registrations disposed cleanly');
console.log(`ALL ${passed} CLIENT RENDER CHECKS PASSED; module name=${mod.name}; inject=${mod.inject.join(',')}`);
