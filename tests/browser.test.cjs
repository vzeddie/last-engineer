const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { createServer } = require('node:http');
const { chromium } = require('playwright');

test('inspect, compare, repair, resume, deliver and restart in Chromium', async t => {
  const html = readFileSync(require.resolve('../index.html'));
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
  });
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(2500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port);
  const object = id => page.locator('[data-obj="' + id + '"]').click();
  const room = name => page.locator('[data-room="' + name + '"]').click();
  async function actions(...names) {
    for (const name of names) await page.locator('[data-action="' + name + '"]').click();
  }

  await page.click('#prefs');
  await page.check('#assist');
  await page.click('#settingsClose');
  await object('engine');
  await actions('enter');
  assert.equal(await page.locator('[data-obj="pump"]').count(), 0);
  await actions('assistOpen');
  await object('pump');
  await actions('inspect', 'pin', 'menu', 'enter', 'assistOpen');
  await object('old');
  await actions('remove', 'back', 'back');
  await room('Quarters');
  await object('fan');
  await actions('enter', 'assistOpen');
  await object('air');
  await actions('remove', 'back');
  await room('Workshop');
  await page.click('#pouch');
  await actions('choose:air', 'placePart', 'voltage', 'test:12');
  assert.match(await page.innerText('#cue'), /2400 RPM/);
  await actions('menu', 'assess');
  const comparison = await page.innerText('#context table');
  assert.match(comparison, /1800 RPM/);
  assert.match(comparison, /2400 RPM/);
  await actions('menu', 'collect', 'back');

  await page.click('#notebook');
  await actions('notes');
  await page.fill('#ntext', 'Check rotation');
  await page.reload();
  await page.click('#notebook');
  await actions('notes');
  assert.equal(await page.inputValue('#ntext'), 'Check rotation');
  await actions('closebook');
  await room('Engineering');
  await object('engine');
  await actions('enter');
  await object('pump');
  await actions('enter');
  await page.getByRole('button', { name: 'Fit motor' }).click();
  await actions('choose:air', 'bolt:air:0', 'bolt:air:1');
  await actions('lead', 'choose:ep', 'port:plus', 'terminal:plus');
  await actions('lead', 'choose:en', 'port:minus', 'terminal:minus');
  await actions('assistClose', 'back', 'assistClose', 'back');
  await object('engine');
  await actions('start', 'voyage', 'buy');
  await page.reload();
  assert.match(await page.innerText('#clock'), /Docked · 160 cr/);
  page.once('dialog', dialog => dialog.accept());
  await page.click('#reset');
  assert.match(await page.innerText('#clock'), /Flight time 0h 0m/);
  await page.click('#notebook');
  await actions('notes');
  assert.equal(await page.inputValue('#ntext'), '');
  assert.deepEqual(errors, []);
});

test('service trial blocks a hidden hex bolt until the tool is acquired and saved', async t => {
  const files = new Map();
  for (const name of ['index.html', 'demo.mjs', 'observations.mjs', 'fixture.mjs', 'model.mjs', 'hardware.json']) {
    files.set('/' + name, readFileSync(require.resolve('../experiments/assembly/' + name)));
  }
  const server = createServer((req, res) => {
    if (!files.has(req.url)) return res.writeHead(404).end();
    const mime = req.url.endsWith('.json') ? 'application/json' :
      req.url.endsWith('.mjs') ? 'text/javascript' : 'text/html';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(files.get(req.url));
  });
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const tap = name => page.getByRole('button', { name }).tap();
  const mixed = () => page.selectOption('#profile', 'mixed');
  await page.goto('http://127.0.0.1:' + server.address().port + '/index.html');
  await page.getByText('Test controls', { exact: false }).tap();
  await tap('Inspect and record');
  await mixed();
  await tap('Inspect and record');
  assert.doesNotMatch(await page.innerText('#entries'), /motor|Hex key/);
  assert.doesNotMatch(await page.innerText('#hardware'), /Hex/);
  for (const action of ['Isolate power', 'Release top', 'Release bottom', 'Open cover', 'Release left']) {
    await tap(action);
  }
  await tap('Inspect and record');
  assert.match(await page.innerText('#entries'), /Hex key · 4 mm/);
  const before = await page.innerText('#status');
  await tap('Assist removal');
  assert.match(await page.innerText('#message'), /Requires Hex key/);
  assert.equal(await page.innerText('#status'), before);
  await tap('Receive Hex key');
  await page.reload();
  await page.getByText('Test controls', { exact: false }).tap();
  assert.match(await page.innerText('#kit'), /Hex key/);
  await page.tap('#journal > summary');
  assert.match(await page.innerText('#entries'), /Cabin fan.*Galley vent.*4 mm/s);
  await mixed();
  for (const action of ['Assist removal', 'Seat and reconnect spare', 'Secure left', 'Secure right',
    'Seat cover', 'Secure top', 'Secure bottom', 'Restore power']) await tap(action);
  assert.match(await page.innerText('#status'), /Running/);
  assert.deepEqual(errors, []);
});
