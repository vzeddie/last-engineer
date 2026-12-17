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
  await require('./voyage.cjs')(page);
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
  await page.tap('#journal > summary');
  await mixed();
  assert.doesNotMatch(await page.innerText('#entries'), /motor|Hex key/);
  assert.doesNotMatch(await page.innerText('#hardware'), /Hex/);
  for (const action of ['Isolate power', 'Release top', 'Release bottom', 'Open cover', 'Release left']) {
    await tap(action);
  }
  assert.match(await page.innerText('#observation'), /terminals/);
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
