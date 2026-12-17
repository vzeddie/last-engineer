import { chapter } from '../chapter/build.mjs';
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
  .replace(/<div id="nav".*?<\/div>/, () => read('pages/guide.html'))
  .replace("cue:'The engine shudders. Its familiar hum fades into silence.'",
    "cue:s.docked?'Cargo delivered.':s.running?'The engine hums steadily.':s.time?'Propulsion offline.':'The engine shudders, then falls silent.'")
  .replace('const def={', "const def={doorLead:{name:'Door control lead',kind:'wire',room:'Workshop',initial:'doorControl',gauge:18,length:0.8,color:'#efb454'},")
  .replace('loc:d.parent||d.room', 'loc:d.initial||d.parent||d.room')
  .replace("if(d.kind==='wire'){let host=d.parent", "if(d.kind==='wire'&&d.parent){let host=d.parent")
  .replace(/^case 'travel':.*$/m, "case 'travel':return travel(s,a.room);case 'door':return serviceDoor(s,a.operation);")
  .replace("p.loc='Workshop';s.room='Workshop';step(s,10)", "travel(s,'Workshop');p.loc='Workshop';step(s,8)")
  .replace('const api={def,', () => read('pages/deck.js') +
    'const api={doors,route,powered,upgradeDeck,fresh:()=>upgradeDeck(fresh()),def,')
  .replace('colors,fresh,act,', 'colors,act,')
  .replace('let u={focus:', 'M.upgradeDeck(s);let u={focus:')
  .replace(/if\(r\)\{command\(\{type:'travel'.*$/m, 'if(r) navigate(r.dataset.room);}')
  .replace('function scene()', 'function serviceScene()')
  .replace('function context()', 'function actionPanel()')
  .replace(/^function record\(s,id,f\).*$/m, () => read('pages/record.js'))
  .replace(/^function select\(id,x,y\).*$/m, () => read('pages/rooms.js') + read('pages/ship.js') + read('pages/guide.js'));
if (!['function serviceScene()', 'function actionPanel()', 'function pixelRoom(', 's.facts.findLast'].every(hook => voyage.includes(hook))) {
  throw Error('The prototype hooks changed. Check the Pages interaction layer.');
}
if (!voyage.includes('</style></head>') || !voyage.includes('</body>')) throw Error('Unexpected voyage HTML');
mkdirSync(resolve(out, 'assembly'), { recursive: true });
const classic = voyage
  .replace('</style></head>', () => read('pages/menu.css') + read('pages/rooms.css') + read('pages/guide.css') + '</style></head>')
  .replace('</body>', () => menu.replace('<h3>On board</h3>', '<h3>On board</h3><p><a href="./">Hands-on voyage</a></p>').replace('./index.html','./classic.html') + '</body>');
writeFileSync(resolve(out, 'classic.html'), classic);
writeFileSync(resolve(out, 'index.html'), chapter(read,classic,menu));

// Publish only runtime files. Use .js for hosts with limited module MIME mappings.
for (const file of ['index.html', 'hardware.json', 'demo.mjs', 'fixture.mjs', 'model.mjs', 'observations.mjs']) {
  let content = read('experiments/assembly/' + file).replaceAll('.mjs', '.js');
  if (file === 'index.html') content = content.replace('<main>',
    '<main><a href="../" style="display:block;color:#9bdbce;margin-bottom:1rem">← Return to voyage</a>');
  writeFileSync(resolve(out, 'assembly', file.replace('.mjs', '.js')), content);
}
