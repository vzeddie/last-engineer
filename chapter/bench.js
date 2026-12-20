// The vise selects an existing bench-tray part. Leads are captive test
// equipment, never inventory. Changing specimens always disconnects them.
function benchAction(action) {
  const b=u.bench;
  if(!b || u.focus!=='bench') return;
  if(action==='notes') return $('notebook').click();
  if(action==='dial') {
    b.volts=({5:12,12:24,24:5})[b.volts];
    say('Supply set to '+b.volts+' V.');
  } else {
    if(!b.id || D[b.id].kind!=='motor') return feedback('I need a motor in the vise first.');
    if(action==='measure' || action==='return') {
      b.measuring=action==='measure';
      b.red=b.black=false;
      say(b.measuring?'Shaft diameter · '+D[b.id].shaft+' mm':'Back in the vise. Leads disconnected.');
    } else if(action==='red' || action==='black') {
      b[action]=!b[action];
      say(b.red && b.black?'Clips seated. Check the voltage before pressing the switch.':
        (b[action]?'Connected ':'Released ')+action+' clip.');
    } else if(action==='pulse') {
      if(!b.red || !b.black) return feedback('Both test clips need to be on the motor.',true);
      if(perform({type:'test',id:b.id,voltage:b.volts})) {
        b.result=u.cue;
        $('workbench').classList.add($('fixture').classList.contains('testing')?'spinning':'cutout');
      }
      return;
    }
  }
  b.result=null;
  u.held=null;
  sound('snap');
  render();
  document.querySelector('[data-action="lab:'+action+'"]')?.focus({preventScroll:true});
}

function stationControl(action,label,style='',extra='') {
  return B(label,action,'class="benchControl" style="'+style+'" title="'+label+'" '+extra);
}
function leadPath(start,x,y) {
  return `M${start} 391 C${start} 455 225 394 234 ${y} Q234 ${y+60} ${x-32} ${y}`;
}
function pullClip(g,dx,dy) {
  const box=$('workbench').getBoundingClientRect();
  const svg=g.el.previousElementSibling;
  g.paths??=[...svg.querySelectorAll('path')].map(p=>[p,p.getAttribute('d')]);
  g.el.style.translate=dx+'px '+dy+'px';
  const x=parseFloat(g.el.style.left)*10+dx*1000/box.width;
  const y=parseFloat(g.el.style.top)*10+dy*1000/box.height;
  const path=leadPath(svg.querySelector('ellipse').getAttribute('cx'),x,y);
  for(const [p] of g.paths) p.setAttribute('d',path);
  g.onMotor=x>=350 && x<=690 && y>=400 && y<=780;
  $('fixture').classList.toggle('aim',g.onMotor);
}
function benchLead(b,key) {
  const red=key==='red', attached=b[key];
  const x=attached?389:298,y=red?501:662;
  const start=red?589:560;
  const color=red?'#dc442b':'#292c32';
  const path=leadPath(start,x,y);
  return `<svg class="testCable" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
    <path d="${path}" stroke="#130f0a" stroke-width="14"/>
    <path d="${path}" stroke="${color}" stroke-width="10"/>
    <path d="${path}" stroke="#fff4" stroke-width="2" transform="translate(-1 -2)"/>
    <ellipse cx="${start}" cy="391" rx="9" ry="15" fill="${color}" stroke="#1b1511" stroke-width="3"/>
    </svg>
    <button class="testClip" style="left:${x/10}%;top:${y/10}%;--boot:${color}" data-action="lab:${key}"
      aria-pressed="${attached}" aria-label="${red?'Red positive':'Black negative'} test clip"><i>${red?'+':'−'}</i></button>`;
}

function workbench() {
  const parts=contents('bench tray');
  const id=parts.includes(u.selected) && !u.held?u.selected:
    parts.includes(u.bench?.id)?u.bench.id:parts[0];
  if(!u.bench || u.bench.id!==id) u.bench={id,volts:5,red:false,black:false};
  const b=u.bench;
  u.fixture=id;
  if(!u.held) u.selected=id||'bench';
  if(b.measuring) {
    $('scene').innerHTML=gaugeView(id);
    return;
  }
  const motor=id && D[id].kind==='motor';
  const part=id?`<button class="specimen" data-piece="${id}" aria-label="${name(id)}" data-key="part-${id}">${partArt(id)}</button>`:'';
  const angle=({5:-68,12:0,24:65})[b.volts];
  $('scene').innerHTML=`<div id="workbench" class="plate station">
    <div id="fixture" data-drop="fixture">
      <button class="viseTarget" data-drop="fixture">${id?'Swap part':'Place part'}</button>${part}
    </div>
    <button class="partsPan" data-drop="tray" aria-label="Bench tray"></button>
    <output aria-label="Supply voltage">${b.volts.toFixed(1)}</output>
    <button class="voltageKnob" data-action="lab:dial" aria-label="Change voltage, ${b.volts} volts" title="Turn dial · 5 / 12 / 24 V"><i style="rotate:${angle}deg"></i></button>
    <button class="rocker" data-action="lab:pulse" aria-label="Test motor at ${b.volts} volts" title="Run protected test"></button>
    ${stationControl('assess','Check catalog','right:1%;top:2%;width:23%;height:21%',id?'':'disabled')}
    ${stationControl('lab:measure','Calipers','left:65%;top:31%;width:33%;height:20%',motor?'':'disabled')}
    ${stationControl('lab:notes','Notebook','right:2%;top:58%;width:17%;height:27%')}
    ${motor?benchLead(b,'red')+benchLead(b,'black'):''}
    ${id && D[id].kind==='wire' && s.tools.includes('flat')?stationControl('clean','Scrape · 12 min','left:2%;top:60%;width:20%;height:26%'):''}
  </div>`;
  if(!u.cue) say(id?'Check the catalog drawers or use the calipers.':'Set a part from the pouch in the vise.');
}
