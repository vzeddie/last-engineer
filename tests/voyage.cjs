const assert = require('node:assert/strict');

module.exports = async function playVoyage(page, hosted = false) {
  const object = id => page.locator('[data-obj="' + id + '"]').click();
  const room = name => page.locator('[data-room="' + name + '"]').click();
  async function actions(...names) {
    for (const name of names) await page.locator('[data-action="' + name + '"]').click();
  }

  if (hosted) await page.click('button[aria-haspopup="dialog"]');
  await page.click(hosted ? '#engineerPrefs' : '#prefs');
  await page.check('#assist');
  await page.click('#settingsClose');
  await object('engine');
  await actions('enter');
  assert.equal(await page.locator('[data-obj="pump"]').count(), 0);
  await actions('assistOpen');
  await object('pump');
  if (hosted) {
    assert.match(await page.innerText('#lessonBody'), /I’ll pin.*speed and torque/);
    assert.match(await page.innerText('#context table'), /1800 RPM/);
    await actions('pin', 'enter', 'assistOpen');
  } else {
    await actions('inspect', 'pin', 'menu', 'enter', 'assistOpen');
  }
  await object('old');
  if (hosted) assert.match(await page.innerText('#lessonBody'), /disassembly assist/);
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
  await actions('lead', 'choose:ep', 'port:plus');
  if (hosted) assert.match(await page.innerText('#lessonBody'), /motor terminal/);
  await actions('terminal:plus');
  await actions('lead', 'choose:en', 'port:minus', 'terminal:minus');
  await actions('assistClose', 'back', 'assistClose', 'back');
  await object('engine');
  await actions('start');
  if (hosted) assert.match(await page.innerText('#lessonBody'), /that hum again/);
  await actions('voyage', 'buy');
  await page.reload();
  if (hosted) {
    assert.match(await page.innerText('#lessonBody'), /new voltmeter/);
    assert.doesNotMatch(await page.innerText('#cue'), /shudders/);
  }
  assert.match(await page.innerText('#clock'), /Docked · 160 cr/);
  page.once('dialog', dialog => dialog.accept());
  if (hosted) await page.click('button[aria-haspopup="dialog"]');
  await page.click('#reset');
  assert.match(await page.innerText('#clock'), /Flight time 0h 0m/);
  await page.click('#notebook');
  await actions('notes');
  assert.equal(await page.inputValue('#ntext'), '');
};
