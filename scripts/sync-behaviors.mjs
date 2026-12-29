#!/usr/bin/env node
/**
 * Copy std-kflow and every behavior it uses, with their translations, from the Almadar monorepo's
 * behaviors package into lolo/kflow and lolo/knowledge. They are authored there, so a change made to
 * a copy here is overwritten by the next run. Needs a monorepo checkout; running KFlow does not need it.
 *
 * Usage: node scripts/sync-behaviors.mjs [--behaviors <path to packages/almadar-behaviors/behaviors/lolo>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { values } = parseArgs({
  options: { behaviors: { type: 'string', default: path.join(root, '../../packages/almadar-behaviors/behaviors/lolo') } },
});
const from = path.resolve(values.behaviors);
if (!fs.existsSync(from)) {
  console.error(`sync-behaviors: ${from} does not exist; pass --behaviors <packages/almadar-behaviors/behaviors/lolo>`);
  process.exit(2);
}

const topics = ['kflow', 'knowledge'];
const kinds = ['atoms', 'organisms'];
const own = new Set(['kflow/organisms/kflow.lolo', 'kflow/organisms/kflow-auth.lolo']);

const sources = new Map();
for (const topic of topics) {
  for (const kind of kinds) {
    const dir = path.join(from, topic, kind);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith('.lolo')) sources.set(file.slice(0, -'.lolo'.length), path.join(topic, kind, file));
    }
  }
}

const needed = new Map();
const queue = ['std-kflow'];
while (queue.length > 0) {
  const name = queue.pop();
  if (needed.has(name)) continue;
  const source = sources.get(name);
  if (!source) throw new Error(`${name} is used by KFlow but is not under ${topics.join(' or ')} in ${from}`);
  if (own.has(source)) throw new Error(`${source} is this repo's own file and would be overwritten`);
  const text = fs.readFileSync(path.join(from, source), 'utf8');
  needed.set(name, { source, text });
  for (const [, used] of text.matchAll(/"almadar-behaviors\/([^"]+)"/g)) queue.push(used);
}

const written = new Set(own);
const write = (target, text) => {
  const out = path.join(root, 'lolo', target);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
  written.add(target);
};
for (const [name, { source, text }] of needed) {
  write(source, text.replaceAll('"almadar-behaviors/', '"kflow/'));
  const locales = path.join(path.dirname(source), 'locales');
  if (!fs.existsSync(path.join(from, locales))) continue;
  for (const lang of fs.readdirSync(path.join(from, locales))) {
    const catalog = path.join(locales, lang, `${name}.json`);
    if (fs.existsSync(path.join(from, catalog))) write(catalog, fs.readFileSync(path.join(from, catalog), 'utf8'));
  }
}

let removed = 0;
for (const topic of topics) {
  const dir = path.join(root, 'lolo', topic);
  for (const file of fs.readdirSync(dir, { recursive: true })) {
    const target = path.join(topic, file);
    if (written.has(target) || !/\.(lolo|json)$/.test(target)) continue;
    fs.rmSync(path.join(root, 'lolo', target));
    removed += 1;
  }
}
console.log(`${needed.size} behaviors and ${written.size - own.size - needed.size} translation files copied, ${removed} old copies removed`);
