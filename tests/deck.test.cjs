const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');

// Exercise the published model, including its integration with the existing pouch.
const cwd = resolve(__dirname, '..');
execFileSync(process.execPath, ['pages/build.mjs'], { cwd });
const html = readFileSync(resolve(cwd, 'site/index.html'), 'utf8');
const sandbox = { module: {} };
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0], sandbox);
const M = sandbox.module.exports;
const travel = (s,room) => M.act(s,{type:'travel',room});
const door = (s,operation) => M.act(s,{type:'door',operation});

test('closed unpowered shortcut costs two extra crossings and can be restored from either end', () => {
  const s = M.fresh();
  assert.throws(() => door(s,'salvage'), /Approach/);
  travel(s,'Workshop');
  door(s,'salvage');
  assert.equal(s.parts.doorLead.loc,'pouch');
  assert.throws(() => door(s,'cycle'), /power/);
  const before = s.time;
  assert.match(travel(s,'Quarters'), /Workshop → Engineering → Galley → Quarters/);
  assert.equal(s.time-before,6);
  door(s,'restore');
  assert.equal(travel(s,'Workshop'),'Quarters → Workshop · 2 min');
  const arrived = s.time;
  travel(s,'Workshop');
  assert.equal(s.time,arrived);
});

test('latched shortcut survives power loss and old saves receive one lead', () => {
  const s = M.fresh();
  delete s.parts.doorLead;
  delete s.doorOpen;
  M.upgradeDeck(s);
  travel(s,'Workshop');
  door(s,'cycle');
  door(s,'salvage');
  const resumed = M.upgradeDeck(JSON.parse(JSON.stringify(s)));
  assert.equal(resumed.parts.doorLead.loc,'pouch');
  assert.equal(travel(resumed,'Quarters'),'Workshop → Quarters · 2 min');
  assert.throws(() => door(resumed,'salvage'), /missing/);
});

test('control lead can actually replace an engine wire and cannot power two hosts', () => {
  const s = M.fresh();
  travel(s,'Workshop');
  door(s,'salvage');
  travel(s,'Engineering');
  const act = (type,id,opts) => M.act(s,{type,id,...opts});
  act('assistOpen','engine');
  act('assistOpen','pump');
  for(const end of ['from','to']) act('disconnect','ep',{end});
  act('connect','doorLead',{host:'pump',port:'plus',terminal:'plus'});
  assert.equal(s.edges.doorLead.host,'pump');
  travel(s,'Workshop');
  assert.throws(() => door(s,'restore'), /Bring/);
  assert.equal(M.powered(s),false);
});
