const $=id=>document.getElementById(id);
const M=createChapter(Meridian), D=M.def;
const saveKey='meridian.hands.v1';
const esc=t=>String(t).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const B=(label,action,extra='')=>`<button data-action="${action}" ${extra}>${esc(label)}</button>`;
const name=id=>D[id].name;
const contents=loc=>Object.keys(s.parts).filter(k=>s.parts[k].loc===loc);
const bag=()=>contents('pouch');
let s;
try { s=JSON.parse(localStorage.getItem(saveKey)); } catch {}
s=M.resume(s);
function view() {
  return {focus:s.focus||null,selected:s.focus||null,mode:'menu',held:null,cue:''};
}
let u=view();
function save() {
  s.focus=u.focus;
  try { localStorage.setItem(saveKey,JSON.stringify(s)); }
  catch { feedback('Browser storage unavailable. This session is in memory only.',true); }
}
function say(message) {u.cue=message;}
function command(action) {
  try {
    const result=M.execute(s,action);
    s=result.state;
    say(result.message);
    return true;
  } catch(error) {
    feedback(error.message,true);
    return false;
  }
}
function perform(a) {
  const wasLive=M.powerState(s,a.host)==='live';
  if(!command(a)) return false;
  const tripped=wasLive && M.powerState(s,a.host)==='tripped';
  u.held=null;
  if(a.id && M.accessible(s,a.id)) u.selected=a.id;
  if(['open','close','isolate','pulse'].includes(a.type)) u.selected=u.focus;
  const testing=a.type==='start' || a.type==='pulse';
  const arc=tripped && a.type!=='lift' && a.type!=='install' && a.group!=='cover';
  if(tripped) sound(arc?'arc':'blocked');
  else if(testing && s.lastFailure) sound('blocked');
  else if(a.type==='test' || testing) sound('spin');
  else sound(a.type==='lift'?'drop':'snap');
  const started=a.type==='start' && s.running;
  if(started) sound('spinup');
  if(a.type==='move' || started) u.focus=u.selected=null;
  const update=()=>{
    render();
    if(tripped) {
      $('cue').classList.add('blocked');
      if(arc) $('plate')?.classList.add('arcing');
    }
    if(a.type==='pulse') $('plate').classList.add(s.lastFailure?'stalled':'flowing');
    if(a.type==='test' && !D[a.id].bad && !u.cue.includes('refuses')) $('fixture')?.classList.add('testing');
    if(started) $('scene').classList.add('spinup');
  };
  // Parts and the cover keep their identity across renders, so the browser can
  // move them between states. Screw turns stay synchronous to keep keyboard focus.
  if(['open','close','lift','install','transfer','end'].includes(a.type)) transition(update);
  else update();
  return true;
}
// FLIP: parts carry a data-key across renders. Measure, render, then play each part
// from where it was. The live page stays interactive throughout.
const lift=[{},{offset:.25,transform:'translateY(-2.5%) scale(1.015)',filter:'drop-shadow(0 24px 14px #000c)'},
  {transform:'translate(6%,-26%) rotate(-5deg) scale(1.05)',opacity:0}];
function transition(update) {
  if(reducedMotion.matches) return update();
  const centre=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width||1};};
  const before=new Map([...document.querySelectorAll('[data-key]')].map(el=>[el.dataset.key,centre(el)]));
  const oldLid=document.querySelector('.lid');
  update();
  for(const el of document.querySelectorAll('[data-key]')) {
    const was=before.get(el.dataset.key);
    if(!was) continue;
    const now=centre(el), dx=was.x-now.x, dy=was.y-now.y, k=was.w/now.w;
    if(Math.hypot(dx,dy)<1 && Math.abs(k-1)<.02) continue;
    el.animate([{translate:dx+'px '+dy+'px',scale:k},{translate:'0 0',scale:1}],{duration:360,easing:'cubic-bezier(.3,.75,.25,1)'});
  }
  const newLid=document.querySelector('.lid');
  if(oldLid && !newLid && $('plate')) {
    // The lid carries its captive screws away. The copy is inert artwork only.
    oldLid.querySelectorAll('[data-turn],[data-piece]').forEach(el=>el.removeAttribute(el.dataset.turn?'data-turn':'data-piece'));
    oldLid.classList.add('ghostLid');
    oldLid.inert=true;
    $('plate').append(oldLid);
    oldLid.animate(lift,{duration:520,easing:'cubic-bezier(.45,0,.7,.4)',fill:'forwards'}).onfinish=()=>oldLid.remove();
  }
  if(newLid && !oldLid) newLid.animate(lift,{duration:420,easing:'cubic-bezier(.2,.7,.3,1.15)',direction:'reverse'});
}
function enter(id) {
  if(id!==u.focus) s.probes=[];
  u.focus=id;
  u.selected=id;
  u.mode='menu';
  u.held=null;
  say('');
  render();
}
function serviceScene() {
  const host=u.focus;
  const c=s.covers[host];
  u.fixture=null;
  if(host==='bench') return workbench();
  const power=M.powerState(s,host);
  const tools=$('tools');
  const tripped=power==='tripped';
  const switchText=tripped?'Tripped · Reset 6 min':power==='live'?'Live · Isolate':'Isolated · Reconnect';
  tools.innerHTML=B(switchText,tripped?'resetBreaker':'isolate',
    'class="breaker '+power+'" data-power="'+power+'"'+(host==='engine' && s.running?' disabled':''));
  if(host==='pump' && c.open) tools.innerHTML+=B('Test pulse','pulse',
    'class="pulse" title="Protected test under pump load"'+(tripped?' disabled':''));
  const drivers=s.tools.filter(id=>M.drivers[id]);
  for(const id of drivers) {
    tools.innerHTML+=B(M.drivers[id].name,'driver:'+id,
      'class="driver" aria-pressed="'+(s.driver===id)+'"');
  }
  if(s.tools.includes('voltmeter') && c.open && host!=='engine') tools.innerHTML+=B('Voltmeter','driver:voltmeter',
    'class="driver meter" aria-pressed="'+(s.driver==='voltmeter')+'"');
  // After one panel by hand, offer the same turns in one go. Same minutes, same risks.
  const group=!c.open?'cover':host!=='engine' && M.motorAt(s,host)?'mount':null;
  if(s.practiced && group && M.drivers[s.driver]) {
    const set=group==='cover'?c.screws:s.mounts[host];
    const loosen=set.some(Boolean), n=set.filter(t=>t===loosen).length;
    tools.innerHTML+=B((loosen?'Loosen':'Tighten')+' all '+(group==='cover'?'panel':'mount')+' screws · '+n+' min','turnAll:'+group,'class="small"');
  }
  if(c.open) tools.innerHTML+=B('Seat cover','close');
  if(host==='engine' && !c.open && power==='live') tools.innerHTML+=B(s.running?'Stop engine':'Try starter','start','class="primary"');
  if(['fridge','purifier','fan'].includes(host) && s.room!=='Workshop') tools.innerHTML+=B('Move to workshop','move');
  const body=!c.open?hatch(host):host==='engine'?engineInterior():drive(host);
  $('scene').innerHTML='<div id="plate" class="plate '+host+'">'+body+'</div>';
  if(!u.cue) {
    if(tripped) say(s.trips[M.sourceOf(host)]+' Breaker tripped.');
    else if(power==='live') say('Live bus · Exposed contacts can arc.');
    else if(!c.open) say('Select the screwdriver and hold a screw to turn it.');
    else if(host==='engine') say('Inspect a module to see its condition.');
    else say('Pull a plug or tap it to disconnect. Drag a loose part to the tray or pouch.');
  }
}
function partButton(id) {
  return `<button class="token" data-piece="${id}" data-key="part-${id}">${partArt(id)}<span>${name(id)}</span></button>`;
}
function storage() {
  const host=u.focus;
  if(!host) { $('storage').replaceChildren(); return; }
  function bin(loc,target,label) {
    const items=contents(loc).filter(id=>id!==u.fixture);
    return `<div class="bin" data-drop="${target}">
      <button class="binLabel" data-drop="${target}">${label} <b>${items.length}</b></button>
      ${items.map(partButton).join('')||'<span class="empty">Drop here</span>'}</div>`;
  }
  $('storage').innerHTML=bin(M.trays(host),'tray',host==='bench'?'Bench tray':'Local tray')+bin('pouch','pouch','Pouch');
}
function workbench() {
  const parts=contents('bench tray');
  const id=parts.includes(u.selected)?u.selected:parts[0];
  u.fixture=id;
  if(!u.held) u.selected=id||'bench';
  const motor=id && D[id].kind==='motor';
  $('scene').innerHTML=`<div id="workbench">
    <div class="instrument">
      <small>FIELD LAB &nbsp; / &nbsp; DC TEST SUPPLY</small>
      <div class="readout">${motor?'NO LOAD · DC':'STANDBY'}</div>
      <div class="row">${[5,12,24].map(v=>B(v+' V','test:'+v,motor?'':'disabled')).join('')}</div>
    </div>
    <div id="fixture" data-drop="fixture">
      <button class="fixtureLabel" data-drop="fixture">${id?'Swap part':'Place a part here'}</button>
      ${id?partButton(id):''}
    </div>
    <div class="instrument">
      <small>IDENTIFICATION</small>
      ${B('Check catalog','assess',id?'':'disabled')}
      ${id && D[id].kind==='wire' && s.tools.includes('flat')?B('Scrape contact · 12 min','clean'):''}
    </div></div>`;
  if(!u.cue) say('Drop a part on the fixture. Pin its sheet and select another to compare.');
}

function sheet(id,filterable=false) {
  const current=M.availableFacts(s,id);
  const ref=s.pin && s.pin!==id?s.pin:null;
  const other=ref?M.availableFacts(s,ref):[];
  const key=f=>({'Rated speed':'Speed','Required speed':'Speed','Rated torque':'Torque','Required torque':'Torque',
    'Rated voltage':'Voltage','Supply voltage':'Voltage','Rated current':'Current','Circuit limit':'Current'})[f.key]||f.key;
  const facts=[...current,...other];
  const categories=['All',...new Set(facts.map(f=>f.cat))];
  const category=filterable && categories.includes(s.tab)?s.tab:'All';
  const fields=[...new Set(facts.filter(f=>category==='All'||f.cat===category).map(key))];
  const filter=filterable && categories.length>2?
    '<select id="category" aria-label="Show observations">'+categories.map(cat=>
      '<option value="'+cat+'" '+(cat===category?'selected':'')+'>'+(cat==='All'?'All observations':cat)+'</option>').join('')+'</select>':'';
  const cell=(facts,k)=>{
    const f=facts.find(v=>key(v)===k);
    return f?'<td>'+esc(f.value)+'<small>'+esc(f.source)+'</small></td>':'<td>—</td>';
  };
  return `<div class="row spread"><h2>${name(id)}</h2>${B(s.pin===id?'Unpin':'Pin sheet','pin:'+id,'class="small"')}</div>
    ${ref?'<p>Compared with '+name(ref)+' '+B('Clear pin','unpin','class="small"')+'</p>':''}
    ${filter}<table class="facts">${ref?'<thead><tr><th></th><th>'+name(id)+'</th><th>'+name(ref)+'</th></tr></thead>':''}
    <tbody>${fields.map(k=>'<tr><th>'+esc(k)+'</th>'+cell(current,k)+(ref?cell(other,k):'')+'</tr>').join('')}</tbody></table>`;
}
function context() {
  const el=$('context');
  el.classList.remove('hidden');
  if(u.mode==='door') return doorPanel();
  const id=u.selected;
  if(!id) {el.classList.add('hidden');return;}
  const part=s.parts[id];
  let actions='';
  if(id==='bed') actions=B('Rest · 30 min','rest')+B('Back','dismiss');
  if(u.focus==='engine' && id==='pump') actions=B('Open service view','pump','class="primary"');
  if(part.loc==='bench tray') actions=B('Pack in pouch','pack:'+id);
  el.innerHTML=actions+sheet(id,true);
  if($('category')) $('category').onchange=e=>{
    s.tab=e.target.value;
    context();
    $('category')?.focus({preventScroll:true});
    save();
  };
}
const toolNames={voltmeter:'Portable voltmeter',flat:'Flathead screwdriver'};
function dock() {
  const shop=Object.entries(M.prices).map(([item,cost])=>s.tools.includes(item)?'<span>'+toolNames[item]+' ✓</span>':
    B('Buy '+toolNames[item].toLowerCase()+' · '+cost+' cr','buy:'+item,s.credits<cost?'disabled':'')).join(' ');
  const contract=s.chapter?'':'<span>Halden contract: frozen seed stock, carried in the galley fridge. '+
    (M.donorOffline(s,'fridge')?'<b>The fridge is offline.</b>':'Fridge running.')+'</span>'+B('Take contract · depart','depart','class="primary"');
  return '<strong>'+(s.chapter===2?'Seed stock delivered':'Cargo delivered')+' · '+s.credits+' cr</strong> '+shop+contract;
}
// The meter's two probes clip onto bus sockets or seated plugs. The second probe takes a reading.
function probeAt(point) {
  const probes=(s.probes||[]).length===1?[...s.probes]:[];
  if(!point || probes[0]===point) return;
  probes.push(point);
  s.probes=probes;
  if(probes.length===2) return perform({type:'probe',host:u.focus,probes});
  say('Red probe on '+M.points[point]+'. Now the black one.');
  render();
}
function render() {
  const host=u.focus;
  document.querySelector('main').classList.toggle('servicing',!!host);
  $('nav').innerHTML=host?B('‹ '+(host==='pump'?'Main engine':s.room),'back')+'<strong>'+name(host)+'</strong>':
    M.rooms.map(r=>`<button data-room="${r}" class="${s.room===r?'active':''}">${r}</button>`).join('');
  $('chapterTag').innerHTML='S/V MERIDIAN &nbsp; / &nbsp; '+(s.chapter===2?'02 &nbsp; COLD CHAIN':'01 &nbsp; SPECIAL DELIVERY');
  const crate=s.cargo && !s.docked?' · Crate '+(s.cargo.warm?'warming '+Math.min(s.cargo.warm,M.leg.budget)+'/'+M.leg.budget+' min':'cold'):'';
  $('clock').textContent=s.docked?'Docked · '+s.credits+' cr':'Flight time '+Math.floor(s.time/60)+'h '+s.time%60+'m'+crate;
  $('tools').replaceChildren();
  if(!host && (s.running || s.docked)) $('milestone').innerHTML=s.docked?dock():B('Continue voyage','voyage','class="primary"');
  else $('milestone').replaceChildren();
  scene();
  storage();
  if(s.covers[host]?.open && s.coupling[host]) M.observe(s,s.coupling[host]);
  if(u.selected && M.accessible(s,u.selected)) M.observe(s,u.selected);
  context();
  refreshGuide();
  feedback(u.cue);
  if(s.lastFailure===u.cue) $('cue').classList.add('blocked');
  if(u.held) {
    const {id,end}=u.held;
    markTargets(id,end);
    document.querySelectorAll('[data-piece="'+id+'"]').forEach(el=>{
      if(el.dataset.end===end) el.classList.add('picked');
    });
  }
  save();
}

function run(action) {
  const [type,value]=action.split(':');
  const host=u.focus,id=u.selected;
  switch(type) {
    case 'back': return enter(host==='pump'?'engine':null);
    case 'pump': return enter('pump');
    case 'dismiss': return enter(null);
    case 'driver':
      s.driver=s.driver===value?null:value;
      u.held=null;
      if(value==='voltmeter') s.probes=[];
      say(s.driver==='voltmeter'?'Touch the red probe to one contact, then the black probe to another.':
        s.driver?'Hold each screw until it clicks.':'Tool put away.');
      sound('snap');
      break;
    case 'pin': s.pin=s.pin===value?null:value; say(s.pin?'Reference pinned.':'Reference removed.'); break;
    case 'unpin': s.pin=null; break;
    case 'pack': return perform({type:'transfer',id:value,host,dest:'pouch'});
    case 'test': return perform({type,id:u.fixture,voltage:Number(value)});
    case 'assess': return perform({type,id:u.fixture});
    case 'move': return perform({type,id:host});
    case 'buy': return perform({type,item:value});
    case 'depart': return perform({type});
    case 'clean': return perform({type,host:'bench',id:u.fixture});
    case 'turnAll': return perform({type,host,group:value,driver:s.driver});
    case 'pulse': return perform({type,host,probes:s.probes?.length===2?s.probes:undefined});
    case 'resetBreaker': case 'isolate': case 'close': case 'start': case 'rest': case 'voyage':
      return perform({type,host});
  }
  render();
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button,[data-drop]');
  if(!el || gesture) return;
  const {action,room,obj,module,piece,end}=el.dataset;
  if(room) return navigate(room);
  if(obj) {
    if(obj==='bed') {u.selected=obj;u.mode='menu';render();return;}
    return enter(obj==='tester'?'bench':obj);
  }
  if(action) return run(action);
  if(s.driver==='voltmeter' && u.focus && (el.matches('.plug.seated') || /^(from|to):/.test(el.dataset.drop||'')))
    return probeAt(targetFor(el));
  if(module) {
    if(module==='pump' && u.selected===module) return enter(module);
    u.selected=module;
    say(M.facts(s,module)[0].value+(module==='pump'?' · Tap again to open.':''));
    render();
    return;
  }
  if(piece && e.detail===0) return drop(piece,end,null,false);
  if(el.dataset.drop) {
    if(u.held) return drop(u.held.id,u.held.end,el.dataset.drop,false);
    feedback('Pick up a part first, then tap its destination.');
  }
});

function editNote(index) {
  s.noteIndex=index;
  $('noteList').replaceChildren(...s.notes.map((note,i)=>new Option(note.name,String(i))));
  $('noteList').selectedIndex=index;
  $('noteTitle').value=s.notes[index].name;
  $('notes').value=s.notes[index].text;
}
function journal() {
  editNote(s.noteIndex||0);
  $('entries').innerHTML=[...new Set(s.facts.map(f=>f.id))].map(id=>{
    const origin=M.origin(id);
    const loc=s.parts[id].loc;
    return '<details><summary>'+name(id)+' · '+origin.room+'</summary><p>Now · '+
      esc(D[loc]?.name||loc.replace('tray:','Tray · '))+'</p>'+sheet(id)+'</details>';
  }).join('')||'I haven’t seen enough to write anything down yet.';
}
$('notebook').onclick=()=>{journal();$('log').showModal();};
$('entries').onclick=e=>{
  if(e.target.closest('button')) $('log').close();
};
$('noteList').onchange=e=>{editNote(e.target.selectedIndex);save();};
$('addNote').onclick=()=>{
  s.notes.push({name:'Note '+(s.notes.length+1),text:''});
  editNote(s.notes.length-1);
  $('noteTitle').select();
  save();
};
$('noteTitle').oninput=e=>{
  const title=e.target.value.trim()||'Untitled';
  s.notes[s.noteIndex].name=title;
  $('noteList').options[s.noteIndex].text=title;
  save();
};
$('notes').oninput=()=>{s.notes[s.noteIndex].text=$('notes').value; save();};
$('prefs').onclick=()=>{
  $('audioOn').checked=s.sound;
  for(const k of ['hair','shirt','skin']) $(k).value=s.avatar[k];
  $('settings').showModal();
};
$('settingsClose').onclick=()=>{
  s.sound=$('audioOn').checked;
  for(const k of ['hair','shirt','skin']) s.avatar[k]=$(k).value;
  $('settings').close();
  render();
};
$('reset').onclick=()=>{
  if(!confirm('Restart the hands-on voyage and clear its notebook?')) return;
  s=M.fresh();
  u=view();
  render();
};
