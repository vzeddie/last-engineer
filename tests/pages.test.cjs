const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync, existsSync, readdirSync } = require('node:fs');
const { createServer } = require('node:http');
const { resolve, extname } = require('node:path');
const { chromium } = require('playwright');

test('Pages build serves voyage, disclosure and trial under the project prefix', async t => {
  const cwd = resolve(__dirname, '..');
  execFileSync(process.execPath, ['pages/build.mjs'], { cwd });
  const site = resolve(cwd, 'site');
  const files = readdirSync(site, { recursive: true });
  assert.deepEqual(files.sort(), ['assembly', 'assembly/demo.js', 'assembly/fixture.js',
    'assembly/hardware.json', 'assembly/index.html', 'assembly/model.js',
    'assembly/observations.js', 'index.html']);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
  const server = createServer((req, res) => {
    const path = req.url.replace(/^\/last-engineer\//, '').replace(/\/$/, '/index.html') || 'index.html';
    if (!files.includes(path) || !types[extname(path)]) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[extname(path)] });
    res.end(readFileSync(resolve(site, path)));
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined
  });
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(3000);
  const home = 'http://127.0.0.1:' + server.address().port + '/last-engineer/';
  await page.goto(home);
  const click = name => page.getByRole('button', { name }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-obj=engine]').press('Enter');
  assert.match(await page.innerText('.autoSheet'), /propulsion stopped/);
  assert.equal(await page.locator('[data-action=inspect]').count(), 0);
  const discoveries = () => page.evaluate(() => JSON.parse(localStorage.meridian06).facts);
  const first = await discoveries();
  assert.ok(first.length > 0 && first.every(f => f.id === 'engine'));
  await page.click('[data-obj=engine]');
  assert.deepEqual(await discoveries(), first);
  await click('Galley');
  await page.click('[data-obj=purifier]');
  assert.match(await page.innerText('.autoSheet'), /Closed service housing/);
  await page.click('[data-action=enter]');
  await page.click('[data-action=assistOpen]');
  assert.match(await page.innerText('.autoSheet'), /Cover open/);
  await page.click('[data-action=assistClose]');
  assert.match(await page.innerText('.autoSheet'), /Closed service housing/);
  await page.click('[data-action=back]');
  await click('Menu');
  await click('Engineer settings');
  await page.check('#assist');
  await click('Done');
  await click('Menu');
  const download = page.waitForEvent('download');
  await click('Download save');
  const data = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
  assert.equal(data.room, 'Galley');
  assert.ok(data.assist);
  await click(/About/);
  assert.match(await page.innerText('#shipAbout'), /AI disclosure/i);
  assert.equal(await page.innerText('#revision'), execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim());
  assert.equal(await page.locator('#shipAbout details p').first().isVisible(), false);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: /Assembly trial/ }).click();
  await page.waitForURL(home + 'assembly/');
  await page.click('#journal > summary');
  assert.match(await page.innerText('#entries'), /Cabin fan/);
  await page.getByRole('link', { name: /Return to voyage/ }).click();
  await page.waitForURL(home);
  assert.equal(await page.innerText('[data-room].active'), 'Galley');
  const voyage = await browser.newPage();
  voyage.on('pageerror', e => errors.push(e.message));
  voyage.setDefaultTimeout(3000);
  await voyage.goto(home);
  await require('./voyage.cjs')(voyage, true);
  assert.deepEqual(errors, []);
});
