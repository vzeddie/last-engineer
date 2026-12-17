import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../experiments/assembly/fixture.mjs';
import { acquire, visibleFasteners, assistRemoval, execute, load, operating } from '../experiments/assembly/model.mjs';

const screw = (id, tight) => ({ type: 'screw', id, tight });
const bolt = (id, tight) => ({ type: 'bolt', id, tight });
const unplug = (id, end = 'load') => ({ type: 'disconnect', id, end });
const plug = (id, target, end = 'load') => ({ type: 'connect', id, end, target });
const access = [{ type: 'isolate' }, screw('top', false), screw('bottom', false), { type: 'open' }];
const finish = [{ type: 'close' }, screw('top', true), screw('bottom', true), { type: 'restore' }];
const opened = () => execute(fresh(), ...access);
const empty = () => assistRemoval(opened(), 'original');

function fit(s, id) {
  return execute(s, { type: 'mount', id }, bolt('left', true), bolt('right', true),
    plug('red', id + '.positive'), plug('black', id + '.negative'), ...finish);
}

test('donor loses function, accepts a substitute and can take its original motor back', () => {
  assert.ok(operating(fresh()));
  const stripped = execute(empty(), ...finish);
  assert.equal(operating(stripped), false);
  const replaced = fit(execute(stripped, ...access), 'spare');
  assert.ok(operating(replaced));
  assert.equal(replaced.motors.original.location, 'pouch');
  const restored = fit(assistRemoval(execute(replaced, ...access), 'spare'), 'original');
  assert.deepEqual(restored, { ...fresh(), minutes: restored.minutes });
});

test('shaft fit and individual damage affect output independently of mount fit', () => {
  assert.equal(operating(fit(empty(), 'mismatch')), false);
  const state = empty();
  state.motors.original.damaged = true;
  assert.equal(operating(fit(state, 'original')), false);
  assert.ok(operating(fit(state, 'spare')));
});

test('manual and assisted removal agree after a partial save and reload', () => {
  const partial = execute(opened(), bolt('right', false), unplug('black'));
  assert.deepEqual(partial.bolts, { left: true, right: false });
  const resumed = load(JSON.stringify(partial));
  const manual = execute(resumed, unplug('red'), bolt('left', false), { type: 'remove', id: 'original' });
  assert.equal(manual.minutes - resumed.minutes, 5);
  assert.deepEqual(assistRemoval(resumed, 'original'), manual);
  assert.deepEqual(manual, empty());
});

test('power, cover and mount constraints apply to manual and assisted work', () => {
  assert.throws(() => execute(fresh(), screw('top', false)), /Isolate/);
  assert.throws(() => execute(fresh(), access[0], { type: 'open' }), /screws/);
  assert.throws(() => execute(fresh(), access[0], unplug('red')), /Open the cover/);
  assert.throws(() => assistRemoval(fresh(), 'original'), /accessible/);
  assert.throws(() => execute(opened(), { type: 'restore' }), /Secure/);
  assert.throws(() => execute(opened(), { type: 'mount', id: 'spare' }), /occupied/);
  assert.throws(() => execute(opened(), bolt('left', false), bolt('right', false),
    { type: 'remove', id: 'original' }), /Disconnect/);
});

test('late rejection rolls back both physical changes and time', () => {
  const before = opened();
  const snapshot = structuredClone(before);
  assert.throws(() => execute(before, unplug('red'), bolt('left', false),
    plug('red', 'original.negative')), /Port occupied/);
  assert.deepEqual(before, snapshot);
});

test('typed endpoints reject a spindle or loose part and allow a reversible polarity mistake', () => {
  const loose = execute(opened(), unplug('red'), unplug('black'));
  assert.throws(() => execute(loose, plug('red', 'original.spindle')), /Incompatible/);
  assert.throws(() => execute(loose, plug('red', 'spare.positive')), /outside/);
  const reversed = execute(loose, plug('red', 'original.negative'), plug('black', 'original.positive'), ...finish);
  assert.equal(operating(reversed), false);
  const fixed = execute(reversed, ...access, unplug('red', 'supply'), unplug('black', 'supply'),
    plug('black', 'cabin.positive', 'supply'), plug('red', 'cabin.negative', 'supply'), ...finish);
  assert.ok(operating(fixed));
});

test('loading rejects incompatible versions, missing fasteners and invalid ownership', () => {
  const s = fresh();
  assert.throws(() => load(JSON.stringify({ ...s, version: 99 })), /version/);
  assert.throws(() => load(JSON.stringify({ ...s, bolts: {} })), /fields/);
  s.motors.spare.location = 'cabin';
  assert.throws(() => load(JSON.stringify(s)), /occupied/);
  s.motors.spare.location = 'spare';
  assert.throws(() => load(JSON.stringify(s)), /location/);
});

test('an exterior Torx cover reveals no internal tool requirements until opened', () => {
  const start = fresh('specialist');
  assert.deepEqual(start.tools, ['phillips', 'flathead']);
  assert.deepEqual(visibleFasteners(start).map(f => f.required), ['Torx driver · T15', 'Torx driver · T20']);
  assert.throws(() => execute(start, ...access), /Torx/);
  assert.ok(operating(start));
  const open = execute(acquire(start, 'torx'), ...access);
  assert.throws(() => assistRemoval(open, 'original'), /Hex key/);
  const partial = execute(acquire(open, 'hex'), bolt('left', false));
  const saved = JSON.stringify(partial);
  assert.throws(() => assistRemoval(partial, 'original'), /Socket/);
  assert.equal(JSON.stringify(partial), saved);
  const ready = load(JSON.stringify(acquire(partial, 'socket')));
  assert.ok(operating(fit(assistRemoval(ready, 'original'), 'original')));
});

test('mixed hardware allows inspection, partial work and safe retreat with basic tools', () => {
  const open = execute(fresh('mixed'), ...access);
  assert.deepEqual(visibleFasteners(open).map(f => f.available), [true, false]);
  const partial = execute(open, bolt('left', false));
  assert.throws(() => execute(partial, bolt('right', false)), /Hex key/);
  assert.throws(() => assistRemoval(acquire(partial, 'socket'), 'original'), /Hex key/);
  assert.ok(operating(execute(partial, bolt('left', true), ...finish)));
  const unlocked = acquire(partial, 'hex');
  const removed = assistRemoval(unlocked, 'original');
  assert.deepEqual(visibleFasteners(removed), []);
  assert.ok(operating(fit(removed, 'spare')));
});

test('old snapshots migrate to starter tools and invalid toolkits are rejected', () => {
  const { profile, tools, ...legacy } = opened();
  assert.deepEqual(load(JSON.stringify({ ...legacy, version: 1 })), opened());
  assert.throws(() => acquire(fresh(), 'phillips'), /toolkit/);
  assert.throws(() => acquire(fresh(), 'magic'), /toolkit/);
  assert.throws(() => load(JSON.stringify({ ...fresh(), profile: 'unknown' })), /profile/);
  const released = execute(acquire(execute(fresh('mixed'), ...access), 'hex'), bolt('right', false));
  assert.throws(() => execute({ ...released, tools }, bolt('right', true)), /Hex key/);
});

test('one socket set covers two sizes but a standard hex set cannot turn the industrial bolt', () => {
  const starter = fresh('industrial');
  const sockets = acquire(starter, 'socket');
  assert.deepEqual(visibleFasteners(sockets).map(f => f.required), ['Socket · 8 mm', 'Socket · 10 mm']);
  const s = execute(acquire(sockets, 'hex'), ...access);
  assert.deepEqual(visibleFasteners(s).map(f => f.available), [true, false]);
  const partial = execute(s, bolt('left', false));
  assert.throws(() => execute(partial, bolt('right', false)), /12 mm/);
  assert.throws(() => assistRemoval(partial, 'original'), /12 mm/);
  const ready = acquire(partial, 'heavyHex');
  assert.ok(operating(fit(assistRemoval(ready, 'original'), 'spare')));
});

test('inspection separates exterior clues from accessible evidence and keeps history', async () => {
  const { record } = await import('../experiments/assembly/observations.mjs');
  const first = record([], fresh('industrial'));
  assert.doesNotMatch(JSON.stringify(first), /motor|12 mm|terminals/i);
  const s = opened();
  const log = record(first, s);
  assert.deepEqual(record(log, s), log);
  assert.match(JSON.stringify(log), /voltage rating is unknown/);
  const removed = assistRemoval(s, 'original');
  const reinstalled = execute(removed, { type: 'mount', id: 'spare' });
  const history = record(record(log, removed), reinstalled);
  const structure = history.filter(f => f.source === 'Structure');
  assert.equal(structure.length, 3);
  assert.match(structure[1].detail, /empty/);
  assert.equal(structure[0].detail, structure[2].detail);
  assert.equal(s.minutes, 4);
});
