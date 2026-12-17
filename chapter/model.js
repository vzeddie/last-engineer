// The hands-on chapter shares Meridian's DC solver, room graph and catalog.
// Persistent locations are the only inventory. No drag or selection state here.
function createChapter(base) {
  const D=base.def;
  const drivers={
    ph2:{name:'Phillips #2', fits:['PH2']},
    flat:{name:'Flathead', fits:['SL5']},
    torx:{name:'Torx set', fits:['T15','T20']}
  };
  const trays=id=>id==='bench'?'bench tray':'tray:'+id;
  const requireThat=(ok,why)=>{ if(!ok) throw Error(why); };
  const motorAt=(s,host)=>base.children(s,host).find(id=>D[id].kind==='motor');
  const hardware={};
  for(const [id,d] of Object.entries(D)) {
    if(!d.slots) continue;
    hardware[id]={cover:Array(d.screws).fill('PH2'),mount:id==='engine'?[]:['PH2','PH2']};
  }
  function fresh() {
    const s=base.fresh();
    s.tools=['ph2'];
    s.mounts={};
    for(const id of Object.keys(hardware)) {
      const motor=motorAt(s,id);
      if(!motor) continue;
      s.mounts[id]=hardware[id].mount.map(()=>true);
      s.drive[id]=motor;
    }
    s.coupling.purifier='collar';
    s.isolated={};
    s.sound=true;
    s.version=1;
    return s;
  }
  function accessible(s,id) {
    const loc=s.parts[id]?.loc;
    if(loc==='tray:door') return ['Workshop','Quarters'].includes(s.room);
    if(loc?.startsWith('tray:')) return base.accessible(s,loc.slice(5));
    return base.accessible(s,id);
  }
  function observe(s,id) {
    if(!D[id] || !accessible(s,id)) return;
    // A tray part can be inspected alongside its host. Only catalog work
    // reveals ratings. Workshop gauges provide measurements at the bench.
    for(const f of base.facts(s,id)) {
      if(f.source==='Fit gauge' && s.parts[id].loc!=='bench tray') continue;
      const prev=s.facts.findLast(e=>e.id===id && e.key===f.key && e.source===f.source);
      if(prev?.value!==f.value) s.facts.push({...f,id,time:s.time,...base.origin(id)});
    }
  }
  function donorOffline(s,host) {
    const motor=motorAt(s,host);
    const c=s.covers[host];
    if(!motor || c.open || c.screws.includes(false) || s.parts[host].loc!==D[host].room ||
       D[motor].bad || s.mounts[host].includes(false) || s.isolated[host]) return true;
    const shaft={purifier:5,fridge:5,fan:5}[host];
    if(D[motor].shaft!==shaft && !s.coupling[host]) return true;
    return !['plus','minus'].every(port=>Object.values(s.edges).some(e=>
      e.host===host && e.from===port && e.to===motor && e.terminal===port));
  }
  function changeEnd(s,{id,host,end,port}) {
    const wire=s.parts[id], motor=motorAt(s,host);
    requireThat(D[id]?.kind==='wire' && ['from','to'].includes(end),'Which plug am I holding?');
    const e=s.edges[id] || {host,from:null,to:null,terminal:null};
    requireThat(e.host===host && [host,trays(host),'pouch'].includes(wire.loc),'I need that lead here.');
    const key=end==='from'?'from':'terminal';
    if(port===null) {
      requireThat(e[key],'That plug is already free.');
    } else {
      requireThat(['plus','minus'].includes(port),'That isn’t a terminal.');
      requireThat(end!=='to' || motor,'I need to fit a motor first.');
      requireThat(!Object.entries(s.edges).some(([other,v])=>other!==id && v.host===host && v[key]===port),
        'That socket is occupied. I’ll have to pull its plug first.');
      requireThat(e[key]!==port,'Already connected here.');
    }
    e[key]=port;
    if(end==='to') e.to=port?motor:null;
    if(!e.from && !e.to) {
      delete s.edges[id];
      wire.loc=trays(host);
    } else {
      wire.loc=host;
      s.edges[id]=e;
    }
    s.time++;
    return wire.loc===host ? port?'Plug seated.':'Plug free.':'Both ends free. Lead on the tray.';
  }
  function apply(s,a) {
    const {type,id,host,index}=a;
    const c=s.covers[host], p=s.parts[id];
    const act=(type,id,extra)=>base.act(s,{type,id,...extra});
    if(type==='door') {
      const lead=s.parts.doorLead;
      if(a.operation==='pack') {
        requireThat(lead.loc===trays('door') && accessible(s,'doorLead'),'I need to reach that tray.');
        lead.loc='pouch';
        s.time++;
        return 'Door lead packed.';
      }
      if(a.operation==='restore' && lead.loc===trays('door')) lead.loc='pouch';
      const result=base.act(s,a);
      if(a.operation!=='salvage') return result;
      lead.loc=trays('door');
      return 'Lead on the door tray. The door stays '+(s.doorOpen?'open.':'closed.');
    }
    if(type==='travel' || type==='rest' || type==='voyage' || type==='buy' || type==='move' ||
       type==='test' || type==='assess') return base.act(s,a);
    if(type==='start') {
      requireThat(!s.isolated.engine,'The engine isolator is still off.');
      const stopped=s.running;
      const message=act('start');
      s.lastFailure=stopped || s.running ? null : message;
      return message;
    }
    requireThat(host==='bench'?s.room==='Workshop':c && base.accessible(s,host),'I can’t reach that from here.');
    if(type==='transfer') {
      const dest=a.dest;
      requireThat(p && [trays(host),'pouch'].includes(p.loc) && [trays(host),'pouch'].includes(dest) &&
        p.loc!==dest,'I need a loose part and a different destination.');
      p.loc=dest;
      s.time++;
      return dest==='pouch'?'Packed in pouch.':'Placed on tray.';
    }
    requireThat(c,'No service housing here.');
    const source=host==='pump'?'engine':host;
    if(type==='isolate') {
      requireThat(host===source && (source!=='engine' || !s.running),'I need to stop propulsion first.');
      requireThat(!c.open && c.screws.every(Boolean),'The cover needs to be closed and secured first.');
      s.isolated[source]=!s.isolated[source];
      if(source==='engine' && !s.isolated.engine) s.lastFailure=null;
      s.time++;
      return s.isolated[source]?'Power isolated.':'Supply connected.';
    }
    requireThat(s.isolated[source] && !(s.running && source==='engine'),'I need to isolate power first.');
    if(type==='turn') {
      const group=a.group;
      const turnable=group==='cover'?!c.open:group==='mount' && c.open && motorAt(s,host);
      requireThat(turnable && Number.isInteger(index) && hardware[host][group][index],'I can’t reach that screw.');
      const drive=hardware[host][group][index];
      requireThat(a.driver && s.tools.includes(a.driver) && drivers[a.driver]?.fits.includes(drive),
        'I need the right screwdriver in my hand. This one takes '+drive+'.');
      if(group==='cover') {
        const result=act('screw',host,{index});
        if(c.screws.every(tight=>!tight)) c.seated=false;
        return result;
      }
      if(host==='pump') s.lastFailure=null;
      const tight=!s.mounts[host][index];
      s.mounts[host][index]=tight;
      return act('bolt',motorAt(s,host),{tight});
    }
    if(type==='open' || type==='close') {
      requireThat(type==='close' || !c.open,'Already open.');
      if(type==='close' && host==='engine') {
        requireThat(!s.covers.pump.open && s.covers.pump.screws.every(Boolean),
          'I need to seat and secure the circulation cover first.');
      }
      const result=act(type,host);
      c.seated=type==='close';
      return result;
    }
    requireThat(c.open && host!=='engine','The drive is behind a cover.');
    if(host==='pump') s.lastFailure=null;
    if(type==='end') return changeEnd(s,a);
    if(type==='lift') {
      requireThat(p?.loc===host && ['motor','coupler'].includes(D[id].kind),'That part isn’t here.');
      if(D[id].kind==='motor') {
        requireThat(!Object.values(s.edges).some(e=>e.to===id),'Something’s tugging back. Oh. The plugs are still on the motor.');
        requireThat(!p.bolts,'Still bolted down. I need to loosen both mounting screws.');
        requireThat(!s.coupling[host],'The shaft collar’s still holding it. I’ll slide that off first.');
        act('remove',id);
      } else act('uncouple',id,{host});
      p.loc=trays(host);
      return 'Set on the local tray.';
    }
    if(type==='install') {
      requireThat(p && [trays(host),'pouch'].includes(p.loc),'I need that part here.');
      if(D[id].kind==='motor') {
        p.loc='pouch';
        return act('mount',id,{host});
      }
      requireThat(D[id].kind==='coupler' && !s.coupling[host] && motorAt(s,host),'I need an exposed motor shaft.');
      const sizes=D[id].bores;
      const driven=D[host].shaft || 5;
      const motor=D[motorAt(s,host)].shaft;
      requireThat((sizes[0]===motor && sizes[1]===driven) || (sizes[1]===motor && sizes[0]===driven),
        'Those bores don’t match the shafts.');
      s.coupling[host]=id;
      p.loc=host;
      s.time+=2;
      return 'Collar seated.';
    }
    throw Error('I can’t do that here.');
  }
  function execute(state,action) {
    const next=structuredClone(state);
    const message=apply(next,action);
    return {state:next,message};
  }
  return {...base,fresh,accessible,observe,drivers,hardware,trays,donorOffline,motorAt,execute};
}
