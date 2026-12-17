import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fresh, catalog } from './fixture.mjs';
import { acquire, visibleFasteners } from './model.mjs';

const expected = {};
for (const profile of Object.keys(catalog.profiles)) {
  expected[profile] = {};
  for (const layer of ['screws', 'bolts']) {
    const steps = expected[profile][layer] = [];
    let s = fresh(profile);
    // Sample exposed layers independently of how a player reached them.
    if (layer === 'bolts') {
      s.isolated = s.open = true;
      s.screws = { top: false, bottom: false };
    }
    for (const reward of [null, ...Object.keys(catalog.tools).filter(id => !catalog.starter.includes(id))]) {
      if (reward) s = acquire(s, reward);
      steps.push(Object.fromEntries(visibleFasteners(s).map(f => [f.id, [f.required, f.available]])));
    }
  }
}

const file = name => fileURLToPath(new URL(name, import.meta.url));
const cwd = mkdtempSync(tmpdir() + '/meridian-');
try {
  const output = execFileSync('godot', ['--headless', '--script', file('check_tools.gd'),
    '--', file('hardware.json')], {
    cwd, encoding: 'utf8', timeout: 15000,
    env: { ...process.env, XDG_CACHE_HOME: cwd, XDG_DATA_HOME: cwd, XDG_CONFIG_HOME: cwd }
  });
  assert.deepEqual(JSON.parse(output.trim().split('\n').at(-1)), expected);
  console.log('Tool labels and access agree for all profiles, layers and reward steps.');
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
