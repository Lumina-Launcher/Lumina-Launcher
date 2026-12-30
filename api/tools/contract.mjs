// MIT. Run with Node from any directory. --check never writes files.
import * as values from '../sdk/contract.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

const api = fileURLToPath(new URL('../', import.meta.url));
const path = name => resolve(api, name);
const read = name => readFileSync(name, 'utf8').replaceAll('\r\n', '\n');
const { CONTRACT: contract, ROUTES, ROLES, FEATURES, MOTION } = values;
const vocabulary = ['PERMISSIONS', 'ROUTES', 'DIALOGS', 'PARTS', 'PART_STATES', 'PALETTE_KEYS', 'ROLES', 'COMMANDS', 'FEATURES', 'OBSERVABLE'];
export function verify() {
  assert.equal(contract.api, 1);
  for (const key of vocabulary) {
    const list = values[key];
    assert.ok(Array.isArray(list) && list.length > 0 && list.every(v => /^[A-Za-z][A-Za-z0-9.]*$/.test(v)), key);
    assert.equal(list.length, new Set(list).size, key);
  }
  for (const page of ROUTES) assert.equal(contract.pages[page].filter(Boolean).length, 3, page);
  for (const role of ROLES) assert.ok(contract.roles[role].every(g => ['activate', 'context', 'middle'].includes(g)), role);
  assert.ok(!values.COMMANDS.some(c => ROUTES.includes(c)));
  assert.ok(FEATURES.includes('motionGraph') && MOTION.inputs.every(input => input.startsWith('$')));
  assert.ok(MOTION.limits.nodes + MOTION.inputs.length < 255);
  assert.ok(Object.values(MOTION.ops).every(n => [1, 2, 3].includes(n)));
}

export function generate(output) {
  verify();
  const used = new Set();
  for (const name of ['runtime.js', 'scene.js', 'simulator.js']) {
    const target = path('sdk/' + name);
    const body = read(target).replace(/^( *)\/\/ @contract (\w+)\n\1const \2 = [^\n]+;$/gm,
      (_, indent, key) => {
        assert.ok(vocabulary.includes(key) || key === 'WINDOW', key);
        used.add(key);
        return indent + '// @contract ' + key + '\n' + indent + 'const ' + key + ' = ' + JSON.stringify(values[key]) + ';';
      });
    output(target, body);
  }
  for (const key of ['ROUTES', 'DIALOGS', 'ROLES', 'FEATURES']) assert.ok(used.has(key), 'Missing @contract ' + key);
  output(path('reference/contract.json'), JSON.stringify(contract, null, 2) + '\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  generate((target, content) => {
    let original = '';
    try { original = read(target); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (original === content) return;
    if (check) throw new Error('Regenerate with node api/tools/contract.mjs • ' + target);
    writeFileSync(target, content);
  });
}
