// Pointer capture keeps the cable under the finger even outside a socket.
// No model transition until a valid drop or a completed turn.
let audio, gesture;
const holdMs=560;
function sound(kind) {
  if(!s.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if(audio.state==='suspended') audio.resume();
    const start=audio.currentTime;
    if(kind==='brew') {
      // A short train of solenoid strokes followed by steam escaping.
      const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*1.6),audio.sampleRate);
      const samples=buffer.getChannelData(0);
      let hiss=0;
      for(let i=0;i<samples.length;i++) {
        const t=i/audio.sampleRate, stroke=t%.14;
        hiss=hiss*.76+(Math.random()-.5)*.24;
        const knock=t<.98?Math.sin(2*Math.PI*(210*stroke-520*stroke*stroke))*Math.exp(-47*stroke):0;
        samples[i]=knock*.12+hiss*.45*Math.sin(Math.PI*Math.max(0,t-.6));
      }
      const source=audio.createBufferSource();
      source.buffer=buffer;
      source.connect(audio.destination);
      source.start();
      return;
    }
    if(kind==='roll' || kind==='door') {
      const duration=kind==='door'?.39:.23;
      const noise=audio.createBuffer(1,Math.floor(audio.sampleRate*duration),audio.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=(Math.random()-.5)*Math.sin(Math.PI*i/data.length)*.19;
      const source=audio.createBufferSource(), filter=audio.createBiquadFilter();
      filter.type='bandpass';
      filter.frequency.setValueAtTime(kind==='door'?3800:950,start);
      filter.frequency.exponentialRampToValueAtTime(390,start+duration);
      source.buffer=noise;
      source.connect(filter).connect(audio.destination);
      source.start();
      return;
    }
    if(['loosen','tighten','free','seated'].includes(kind)) return driverSound(audio,kind);
    if(kind==='snap') {
      // A short metal tooth strike with a decaying scrape. Audio is generated
      // on the first gesture and never requires a download.
      const ticks=audio.createBuffer(1,Math.floor(audio.sampleRate*.046),audio.sampleRate);
      const samples=ticks.getChannelData(0);
      const pitch=940;
      for(let i=0;i<samples.length;i++) {
        const t=i/audio.sampleRate;
        samples[i]=.22*((Math.random()-.5)*Math.exp(-t*130)+Math.sin(t*pitch*2*Math.PI)*Math.exp(-t*220));
      }
      const source=audio.createBufferSource();
      source.buffer=ticks;
      source.connect(audio.destination);
      source.start();
      return;
    }
    const tones={arc:[1850,63],blocked:[104,78],drop:[220,126],spin:[145,520],spinup:[38,150]};
    const [a,b]=tones[kind];
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type=kind==='arc' || kind==='spinup'?'sawtooth':'sine';
    const length={spin:.48,spinup:1.8,arc:.22}[kind]||.085;
    osc.frequency.setValueAtTime(a,start);
    osc.frequency.exponentialRampToValueAtTime(b,start+length);
    gain.gain.setValueAtTime(.075,start);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(start+length);
  } catch { /* A muted browser must still allow assembly. */ }
}

function feedback(message,blocked=false) {
  const strip=$('cue');
  strip.textContent=message;
  strip.classList.toggle('blocked',blocked);
  if(blocked) {
    sound('blocked');
    if(!reducedMotion.matches) {
      document.querySelectorAll('.installed,[data-cable],.hatch').forEach(el=>
        el.animate([{translate:'0'},{translate:'5px -3px'},{translate:'-3px 1px'},{translate:'0'}],230));
    }
  }
}

// Mark reachable destinations without giving away polarity or mechanical fit.
function markTargets(id,end) {
  const here=s.parts[id]?.loc===u.focus;
  const held=M.service.restraints(s,u.focus,id);
  if(held?.length) {
    for(const part of held) {
      const target=part.key?'[data-action="latch:'+part.key+'"]':
        part.kind==='bridge'?'[data-piece="'+part.id+'"]':
        part.kind==='screw'?'[data-turn="'+part.group+':'+part.index+'"]':
        part.kind==='plug'?'[data-piece="'+part.id+'"][data-end="to"]':'.collar';
      $('plate').querySelector(target)?.classList.add('retaining');
    }
    return;
  }
  const options=[];
  if(!end) {
    if(s.parts[id].loc==='pouch' || here) options.push('tray');
    if(s.parts[id].loc!=='pouch') options.push('pouch');
    if(u.focus==='bench' && u.fixture!==id) options.push('fixture');
    const seat=M.service.seatFor(u.focus,id);
    if(!here && seat) options.push('seat:'+seat);
    if(!here && D[id].kind==='motor' && !M.motorAt(s,u.focus)) options.push('mount');
    if(!here && D[id].kind==='coupler') options.push('shaft');
  }
  if(D[id].kind==='wire') {
    if(end && (!s.edges[id].from || !s.edges[id].to)) options.push('tray','pouch');
    for(const side of end?[end]:['from','to'])
      for(const pin of M.service.sockets(s,u.focus,side)) options.push(side+':'+pin);
  }
  for(const el of document.querySelectorAll('[data-drop]')) {
    if(options.includes(el.dataset.drop) && !el.parentElement.closest('[data-drop]')) el.classList.add('possible');
  }
}

function targetFor(el) {
  const socket=el?.closest('[data-drop],.plug.seated');
  if(socket?.matches('.plug')) {
    const end=socket.dataset.end, e=s.edges[socket.dataset.piece];
    return end+':'+(end==='to'?e.terminal:e.from);
  }
  return socket?.dataset.drop;
}

function drop(piece,end,dest,dragged) {
  const host=u.focus;
  const loc=s.parts[piece]?.loc;
  if(piece==='cover') return perform({type:'open',host});
  if(end || (D[piece].kind==='wire' && /^(from|to):/.test(dest))) {
    const [side,port]=(dest||'').split(':');
    if(port) {
      if(end && side!==end) return feedback('That plug belongs on the other side of the circuit.',true);
      return perform({type:'end',host,id:piece,end:side,port});
    }
    if(end && (dest==='pouch'||dest==='tray') && (!s.edges[piece].from || !s.edges[piece].to)) {
      const last=s.edges[piece].from?'from':'to';
      return perform({type:'end',host,id:piece,end:last,port:null,dest});
    }
    if(s.edges[piece]?.[end]) return perform({type:'end',host,id:piece,end,port:null});
    return pick(piece,end);
  }
  if(dest?.startsWith('seat:')) return perform({type:'install',host,id:piece,seat:dest.slice(5)});
  if(dest==='mount' || dest==='shaft') {
    if(D[piece].kind!==(dest==='mount'?'motor':'coupler')) return feedback('That won’t fit here.',true);
    return perform({type:'install',host,id:piece});
  }
  if(loc===host) {
    if(dragged || dest==='tray' || dest==='pouch') return perform({type:'lift',host,id:piece,dest});
  }
  if(dest==='pouch'||dest==='tray') {
    const to=dest==='tray'?M.trays(host):dest;
    if(loc!==to) return perform({type:'transfer',id:piece,host,dest:to});
  }
  if(dest==='fixture' && host==='bench') {
    if(loc==='pouch' && !perform({type:'transfer',id:piece,host,dest:M.trays(host)})) return;
    u.held=null;
    u.selected=piece;
    render();
    return;
  }
  pick(piece,end);
}
function pick(id,end) {
  u.held=u.held?.id===id && u.held.end===end?null:{id,end};
  u.selected=id;
  M.observe(s,id);
  render();
  if(!u.held) return;
  const held=M.service.restraints(s,u.focus,id);
  if(held?.length) {
    const count=kind=>held.filter(part=>part.kind===kind).length;
    const names=[['plug','plug'],['screw','mounting screw'],['adapter','shaft adapter'],['clip','spring clip'],['bridge','hose']];
    const list=names.filter(([kind])=>count(kind)).map(([kind,label])=>
      count(kind)+' '+label+(count(kind)>1?'s':''));
    return feedback('Still attached · '+list.join(' · '));
  }
  const hint=end?'Tap a socket, or the pouch to pull the remaining plug and pack the lead.':
    s.parts[id].loc===u.focus?'Tap the pouch to pack it or the tray to leave it here.':
    'Tap a destination or drag this part there.';
  feedback(hint);
}

function release() {
  if(!gesture) return;
  clearTimeout(gesture.timer);
  gesture.stopDriver?.();
  gesture.el.classList.remove('turning','pulling');
  gesture.ghost?.remove();
  if(gesture.clip) gesture.el.style.translate='';
  if(gesture.lid) gesture.lid.style.translate='';
  for(const el of gesture.tethered||[]) el.style.translate='';
  document.querySelectorAll('.aim').forEach(el=>el.classList.remove('aim'));
  if(gesture.paths) gesture.paths.forEach(([path,d])=>path.setAttribute('d',d));
  document.querySelectorAll('.possible').forEach(el=>el.classList.remove('possible'));
  gesture=null;
  if(u.held) markTargets(u.held.id,u.held.end);
}
function turn(el) {
  const [group,i]=el.dataset.turn.split(':');
  const action={type:'turn',host:u.focus,index:Number(i),driver:s.driver,group};
  if(!M.service.canTurn(s,action)) {
    release();
    perform(action);
    return;
  }
  el.classList.add('turning');
  gesture.stopDriver=sound(el.classList.contains('free')?'tighten':'loosen');
  gesture.timer=setTimeout(()=>{
    release();
    perform(action);
    document.querySelector('[data-turn="'+el.dataset.turn+'"]')?.focus({preventScroll:true});
  },holdMs);
}
// A touch can generate a second click on whatever moved under the finger
// after pointerup rebuilt the tray. Consume that click, never the next press.
let handledPress=false;
document.addEventListener('click',e=>{
  if(handledPress && e.detail>0) {
    e.stopImmediatePropagation();
    e.preventDefault();
    handledPress=false;
  }
},true);
function begin(e) {
  if(e.isPrimary) handledPress=false;
  const el=e.target.closest('[data-turn],[data-piece],.testClip');
  if(!el || gesture || e.button!==0 || !e.isPrimary) return;
  e.preventDefault();
  handledPress=true;
  if(s.driver==='voltmeter' && el.matches('.plug.seated')) return probeAt(targetFor(el));
  el.setPointerCapture(e.pointerId);
  gesture={el,x:e.clientX,y:e.clientY,pointer:e.pointerId};
  if(el.matches('.testClip')) gesture.clip=el.dataset.action.split(':')[1];
  if(el.dataset.turn) turn(el);
}
function movePointer(e) {
  const g=gesture;
  if(!g || g.pointer!==e.pointerId || g.el.dataset.turn) return;
  const dx=e.clientX-g.x, dy=e.clientY-g.y;
  if(!g.ghost && !g.paths && Math.hypot(dx,dy)<7) return;
  if(g.clip) return pullClip(g,dx,dy);
  const {piece,end}=g.el.dataset;
  if(piece==='cover' && lidMotion[u.focus]) {
    if(reducedMotion.matches || s.covers[u.focus].screws.some(Boolean)) return;
    g.lid=g.el.closest('.lid');
    g.lid.style.translate=dx+'px '+dy+'px';
    return;
  }
  // Keep the motor and attached plugs together until the last restraint is clear.
  if(g.el.classList.contains('installed')) {
    if(!g.tethered) {
      const plugs=[...document.querySelectorAll('.plug.seated[data-end="to"]')];
      if(M.service.restraints(s,u.focus,piece)?.length) {
        g.tethered=[g.el,...plugs];
        g.paths=plugs.flatMap(plug=>{
          const wire=plug.dataset.piece;
          const from=document.querySelector('.plug[data-piece="'+wire+'"][data-end="from"]');
          const point=el=>el.dataset.point.split(',').map(Number);
          return [...document.querySelectorAll('[data-cable="'+wire+'"] path')]
            .map(p=>[p,p.getAttribute('d'),point(from),point(plug)]);
        });
      }
    }
    if(g.tethered) {
      if(reducedMotion.matches) return;
      const k=9/(Math.hypot(dx,dy)+15);
      for(const el of g.tethered) el.style.translate=dx*k+'px '+dy*k+'px';
      const scale=720/$('plate').getBoundingClientRect().width;
      for(const [p,,from,[x,y]] of g.paths) p.setAttribute('d',cablePath(from,[x+dx*k*scale,y+dy*k*scale]));
      return;
    }
  }
  if(!g.ghost) {
    if(piece!=='cover') markTargets(piece,end);
    const bounds=g.el.getBoundingClientRect();
    g.ghost=g.el.cloneNode(true);
    g.ghost.removeAttribute('data-piece');
    g.ghost.classList.add('ghost');
    g.ghost.setAttribute('aria-hidden','true');
    g.ghost.style.width=bounds.width+'px';
    g.ghost.style.height=bounds.height+'px';
    g.el.classList.add('pulling');
    document.body.append(g.ghost);
    if(end) {
      g.paths=[...document.querySelectorAll('[data-cable="'+piece+'"] path')].map(p=>[p,p.getAttribute('d')]);
      g.fixed=document.querySelector('.plug[data-piece="'+piece+'"]:not([data-end="'+end+'"])').dataset.point.split(',').map(Number);
    }
  }
  g.ghost.style.left=e.clientX+'px';
  g.ghost.style.top=e.clientY+'px';
  if(end) {
    const box=$('plate').getBoundingClientRect();
    const cursor=[720*(e.clientX-box.left)/box.width,380*(e.clientY-box.top)/box.height];
    const d=end==='to'?cablePath(g.fixed,cursor):cablePath(cursor,g.fixed);
    g.paths.forEach(([p])=>p.setAttribute('d',d));
  }
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');
  if(g.target!==target) {
    g.target?.classList.remove('aim');
    target?.classList.add('aim');
    g.target=target;
  }
}
function finish(e) {
  const g=gesture;
  if(!g || g.pointer!==e.pointerId) return;
  if(g.clip) {
    release();
    if(!g.paths || g.onMotor!==u.bench[g.clip]) benchAction(g.clip);
    return;
  }
  const {piece,end,turn}=g.el.dataset;
  const target=g.ghost?targetFor(document.elementFromPoint(e.clientX,e.clientY)):null;
  // Let the departing lid keep its dragged position. Cancellation always
  // restores it via release(), including on a lost pointer or window blur.
  const lid=g.lid;
  g.lid=null;
  release();
  if(lid) {
    if(!perform({type:'open',host:u.focus})) lid.style.translate='';
    return;
  }
  if(turn) return feedback('Keep holding until the screw clicks into place.');
  drop(piece,end,target,!!(g.ghost||g.tethered));
}

document.addEventListener('contextmenu',e=>{
  if(e.target.closest('[data-turn],[data-piece]')) e.preventDefault();
});
// A slight parallax with the mouse separates the frame from the parts above it.
document.addEventListener('pointermove',e=>{
  const plate=$('plate');
  if(!plate || gesture || e.pointerType!=='mouse' || reducedMotion.matches) return;
  const box=plate.getBoundingClientRect();
  plate.style.setProperty('--tx',Math.max(-.5,Math.min(.5,(e.clientX-box.left)/box.width-.5)).toFixed(3));
  plate.style.setProperty('--ty',Math.max(-.5,Math.min(.5,(e.clientY-box.top)/box.height-.5)).toFixed(3));
});
document.addEventListener('pointerdown',begin);
document.addEventListener('pointermove',movePointer);
document.addEventListener('pointerup',finish);
document.addEventListener('pointercancel',release);
document.addEventListener('lostpointercapture',e=>{if(gesture?.pointer===e.pointerId) release();});
window.addEventListener('blur',release);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') {
    release();
    if(u.held) { u.held=null; render(); }
  }
  if(e.target.dataset.turn && ['Enter',' '].includes(e.key)) {
    e.preventDefault();
    if(e.repeat || gesture) return;
    gesture={el:e.target,key:e.key};
    turn(e.target);
  }
});
document.addEventListener('keyup',e=>{if(gesture?.key===e.key) release();});
