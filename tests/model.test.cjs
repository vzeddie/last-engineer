const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

// Exercise the original model without maintaining a second copy.
const html = readFileSync(require.resolve('../index.html'), 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(([, body]) => body.includes('module.exports=api'));
assert.ok(script, 'Expected the v0.6 Meridian model script');
const sandbox = { module: {} };
runInNewContext(script[1], sandbox, { filename: 'index.html' });
const M = sandbox.module.exports;

function game() {
  const state = M.fresh();
  const act = (type, id, args) => M.act(state, { type, id, ...args });
  const travel = room => act('travel', undefined, { room });
  function removeMotor(motor, leads) {
    for (const lead of leads) act('disconnect', lead, { end: 'to' });
    for (let i = 0; i < 2; i++) act('bolt', motor, { tight: false });
    act('remove', motor);
  }
  function service(mode) {
    const hosts = mode === 'open' ? ['engine', 'pump'] : ['pump', 'engine'];
    for (const host of hosts) act(mode === 'open' ? 'assistOpen' : 'assistClose', host);
  }
  function connect(lead, port, terminal = port) {
    act('connect', lead, { host: 'pump', port, terminal });
  }
  return { state, act, travel, removeMotor, service, connect };
}

const fan = ['Quarters', 'fan', 'air', ['ap', 'an']];
const purifier = ['Galley', 'purifier', 'water', ['wp', 'wn']];
const fridge = ['Galley', 'fridge', 'cold', ['cp', 'cn']];

function repair([room, appliance, motor, leads], fault) {
  const g = game();
  const { state, act, travel, service, removeMotor, connect } = g;
  service('open');
  removeMotor('old', ['ep', 'en']);
  if (fault === 'thin') {
    act('disconnect', 'ep', { end: 'from' });
    act('remove', 'ep');
  }
  travel(room);
  assert.equal(M.donorOffline(state, appliance), false);
  act('assistOpen', appliance);
  removeMotor(motor, leads);
  if (fault === 'thin') {
    act('disconnect', 'ap', { end: 'from' });
    act('remove', 'ap');
  }
  if (motor === 'water') act('remove', 'collar');
  act('assistClose', appliance);
  assert.equal(M.donorOffline(state, appliance), true);
  travel('Engineering');
  act('mount', motor, { host: 'pump' });
  for (let i = 0; i < 2; i++) act('bolt', motor, { tight: true });
  if (motor === 'water' && fault !== 'shaft') act('couple', 'collar', { host: 'pump' });
  connect(fault === 'thin' ? 'ap' : 'ep', 'plus', fault === 'reverse' ? 'minus' : 'plus');
  if (fault !== 'missing') connect('en', 'minus', fault === 'reverse' ? 'plus' : 'minus');
  service('close');
  return g;
}

for (const donor of [fan, purifier]) {
  test(donor[1] + ' repair permits one delivery and one purchase', () => {
    const { state, act } = repair(donor);
    assert.throws(() => act('buy'), /unavailable/);
    act('start');
    assert.equal(state.running, true);
    assert.throws(() => act('assistOpen', 'engine'), /Stop propulsion/);
    act('voyage');
    assert.equal(state.credits, 240);
    assert.throws(() => act('voyage'), /unavailable/);
    act('buy');
    assert.ok(state.tools.includes('voltmeter'));
    assert.throws(() => act('buy'), /unavailable/);
    assert.equal(state.credits, 160);
  });
}

for (const [name, donor, symptom] of [
  ['reverse', fan, /backwards/],
  ['missing', fan, /circuit is open/],
  ['thin', fan, /protection trips/],
  ['shaft', purifier, /shafts do not engage/],
  ['speed', fridge, /too slowly/]
]) {
  test('starter diagnoses ' + name + ' and leaves the drive serviceable', () => {
    const { state, act, service, connect } = repair(donor, name);
    assert.match(act('start'), symptom);
    assert.equal(state.running, false);
    assert.throws(() => act('voyage'), /unavailable/);
    service('open');
    assert.ok(M.accessible(state, donor[2]));
    if (name === 'missing') {
      connect('en', 'minus');
      service('close');
      act('start');
      assert.equal(state.running, true);
    }
  });
}

test('closed covers hide evidence and attached motors stay installed', () => {
  const { state, act } = game();
  assert.throws(() => M.discover(state, 'old', 'All'), /inaccessible/);
  assert.equal(state.facts.length, 0);
  assert.throws(() => act('open', 'engine'), /fasteners/);
  for (let index = 0; index < 4; index++) act('screw', 'engine', { index });
  act('open', 'engine');
  assert.equal(M.accessible(state, 'old'), false);
  act('assistOpen', 'pump');
  assert.throws(() => act('remove', 'old'), /bolts/);
  act('bolt', 'old', { tight: false });
  act('bolt', 'old', { tight: false });
  assert.throws(() => act('remove', 'old'), /terminals/);
  assert.equal(state.parts.old.loc, 'pump');
});

test('bench measurement does not reveal catalog torque and origin survives transport', () => {
  const { state, act, travel, removeMotor } = game();
  travel('Quarters');
  act('assistOpen', 'fan');
  removeMotor('air', ['ap', 'an']);
  travel('Workshop');
  assert.throws(() => act('assess', 'air'), /workbench/);
  act('bench', 'air');
  M.discover(state, 'air', 'All');
  const torque = () => M.availableFacts(state, 'air').find(f => f.key === 'Rated torque');
  assert.match(act('test', 'air', { voltage: 12 }), /2400 RPM/);
  assert.equal(torque(), undefined);
  act('assess', 'air');
  assert.equal(torque().source, 'Catalog');
  assert.equal(torque().room, 'Quarters');
  assert.equal(torque().appliance, 'fan');
});

// Keep the desired behavior executable without treating the defect as a contract.
test('journal reflects a return to a previously observed condition', {
  todo: 'v0.6 deduplicates against the entire journal'
}, () => {
  const { state, act, travel } = game();
  travel('Quarters');
  const inspect = () => M.discover(state, 'fan', 'Condition');
  inspect();
  act('assistOpen', 'fan');
  inspect();
  act('assistClose', 'fan');
  inspect();
  assert.equal(M.availableFacts(state, 'fan')[0].value, 'Closed service housing.');
});
