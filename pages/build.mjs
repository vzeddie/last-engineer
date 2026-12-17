import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root, path), 'utf8');
const out = resolve(root, 'site');
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const menu = read('pages/menu.html')
  .replace('@@COMMIT@@', commit)
  .replace('@@BUILD@@', process.env.GITHUB_ACTIONS ? 'GitHub Pages' : 'Local preview')
  .replace('@@DATE@@', new Date().toISOString().slice(0, 10) + ' UTC');

// Keep the reference file playable. Replace just the room and selection hooks in the build.
const voyage = read('index.html')
  .replace('function scene()', 'function serviceScene()')
  .replace('function context()', 'function actionPanel()')
  .replace(/^function record\(s,id,f\).*$/m, () => read('pages/record.js'))
  .replace(/^function select\(id,x,y\).*$/m, () => read('pages/rooms.js'));
if (!['function serviceScene()', 'function actionPanel()', 'function pixelRoom(', 's.facts.findLast'].every(hook => voyage.includes(hook))) {
  throw Error('The prototype hooks changed. Check the Pages interaction layer.');
}
if (!voyage.includes('</style></head>') || !voyage.includes('</body>')) throw Error('Unexpected voyage HTML');
mkdirSync(resolve(out, 'assembly'), { recursive: true });
writeFileSync(resolve(out, 'index.html'), voyage
  .replace('</style></head>', () => read('pages/menu.css') + read('pages/rooms.css') + '</style></head>')
  .replace('</body>', () => menu + '</body>'));

// Publish only runtime files. Use .js for hosts with limited module MIME mappings.
for (const file of ['index.html', 'hardware.json', 'demo.mjs', 'fixture.mjs', 'model.mjs', 'observations.mjs']) {
  let content = read('experiments/assembly/' + file).replaceAll('.mjs', '.js');
  if (file === 'index.html') content = content.replace('<main>',
    '<main><a href="../" style="display:block;color:#9bdbce;margin-bottom:1rem">← Return to voyage</a>');
  writeFileSync(resolve(out, 'assembly', file.replace('.mjs', '.js')), content);
}
