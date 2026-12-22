// The service rules have no knowledge of the screen, tutorial or voyage.
// Array order is persistent: host/group/index identifies a captive fastener.
function shipAssemblies() {
  const screws=n=>Array(n).fill('PH2');
  const drive=(overrides={})=>({
    cover:screws(2),mount:screws(2),shaft:5,
    ports:{
      from:{type:'dc-supply',pins:['plus','minus']},
      to:{type:'dc-motor',pins:['plus','minus']}
    },
    ...overrides
  });
  return {
    coffee:brewerProfile(),
    engine:{cover:screws(4)},
    pump:drive({source:'engine'}),
    fan:drive(),
    freezer:drive(),
    purifier:drive(),
    fridge:drive({cover:screws(4),shaft:4})
  };
}

function createService(base,drivers,profiles=shipAssemblies()) {
  const D=base.def;
  const supports=(driver,bit)=>drivers[driver]?.fits?.includes(bit);
  const check=(ok,message)=>{if(!ok) throw Error(message);};
  const hardware={};
  for(const id of Object.keys(profiles)) check(D[id]?.slots,'Unknown housing '+id);
  for(const [id,d] of Object.entries(D)) {
    if(!d.slots) continue;
    const spec=profiles[id];
    check(Array.isArray(spec?.cover) && spec.cover.length===d.screws,'Check cover fasteners for '+id);
    const motors=d.slots.filter(part=>D[part].kind==='motor');
    check(motors.length<=1,'Only one motor per service bay: '+id);
    const motor=motors.length===1;
    check(motor===Array.isArray(spec.mount) && motor===!!spec.ports,'Check mount for '+id);
    if(motor) {
      check(spec.mount.length && spec.shaft>0,'Missing drive dimensions for '+id);
      for(const [end,type] of [['from','dc-supply'],['to','dc-motor']]) {
        const port=spec.ports?.[end];
        check(port?.type===type && port.pins.length===2 &&
          ['plus','minus'].every(pin=>port.pins.includes(pin)),'Invalid DC port for '+id);
      }
    }
    check(!spec.source || profiles[spec.source] && !profiles[spec.source].source,'Invalid source for '+id);
    hardware[id]={cover:spec.cover,mount:spec.mount||[]};
    for(const bit of [...spec.cover,...hardware[id].mount])
      check(Object.keys(drivers).some(driver=>supports(driver,bit)),'Unknown drive '+bit);
  }
  function freeze(obj) {
    for(const value of Object.values(obj))
      if(value && typeof value==='object' && !Object.isFrozen(value)) freeze(value);
    return Object.freeze(obj);
  }
  const modules=moduleRules(base,profiles);
  freeze(profiles);
  freeze(hardware);
  const sourceOf=host=>profiles[host]?.source||host;
  const motorAt=(s,host)=>base.children(s,host).find(id=>D[id].kind==='motor');
  const exposed=(s,host)=>!!s.covers[host]?.open && base.accessible(s,host);
  const secured=(s,host)=>!s.covers[host].open && s.covers[host].screws.every(Boolean);
  function checkClosure(s,host) {
    for(const id of base.children(s,host)) {
      if(s.covers[id] && !secured(s,id))
        throw Error('I need to seat and secure the '+D[id].name.toLowerCase()+' cover first.');
    }
  }
  function canTurn(s,{driver,host,group,index}) {
    return s.tools.includes(driver) && supports(driver,hardware[host]?.[group]?.[index]);
  }
  function screw(s,{host,group,index,driver}) {
    const cover=s.covers[host];
    const visible=cover && base.accessible(s,host) &&
      (group==='cover'?!cover.open:group==='mount' && cover.open && motorAt(s,host));
    const bit=visible && Number.isInteger(index) && hardware[host][group][index];
    check(bit,'I can’t reach that screw.');
    check(canTurn(s,{driver,host,group,index}),
      'I need the right screwdriver in my hand. This one takes '+bit+'.');
    return group==='cover'?cover.screws:s.mounts[host];
  }

  // Only report attachments visible on the exposed part. Do not infer a
  // terminal from wire color, nor a motor from the factory parts list.
  function restraints(s,host,id) {
    if(!exposed(s,host) || s.parts[id]?.loc!==host) return null;
    if(profiles[host].seats) return modules.restraints(s,host,id);
    if(D[id].kind==='coupler' && s.coupling[host]===id) return [];
    if(D[id].kind!=='motor') return null;
    const list=[];
    for(const [wire,e] of Object.entries(s.edges))
      if(e.host===host && e.to===id) list.push({kind:'plug',id:wire,end:'to'});
    s.mounts[host].forEach((tight,index)=>{
      if(tight) list.push({kind:'screw',host,group:'mount',index});
    });
    if(s.coupling[host]) list.push({kind:'adapter',id:s.coupling[host]});
    return list;
  }
  function detach(s,host,id) {
    const held=restraints(s,host,id);
    check(held,'That part isn’t here.');
    if(profiles[host].seats) {
      if(held.length) throw Error({plug:'The power plug is still in.',clip:'The spring clip is still holding it.',
        bridge:'The hose is still attached.'}[held[0].kind]);
      s.time++;
      return;
    }
    if(held.length) throw Error({
      plug:'Something’s tugging back. The plugs are still on the motor.',
      screw:'Still bolted down. I need to free the mounting screws.',
      adapter:'The shaft adapter’s still holding it. I’ll slide that off first.'
    }[held[0].kind]);
    if(D[id].kind==='motor') {
      delete s.drive[host];
      s.time+=3;
    } else {
      delete s.coupling[host];
      s.time++;
    }
  }
  function fits(s,host,id) {
    const shaft=D[motorAt(s,host)]?.shaft, driven=profiles[host].shaft;
    if(!id) return shaft===driven;
    const [a,b]=D[id].bores;
    return a===shaft && b===driven || b===shaft && a===driven;
  }
  function install(s,host,id,seat) {
    if(profiles[host].seats) return modules.install(s,host,id,seat);
    const p=s.parts[id];
    if(D[id].kind==='motor') {
      check(!motorAt(s,host),'The mount is occupied.');
      s.drive[host]=id;
      s.mounts[host].fill(false);
      p.bolts=0;
      p.loc=host;
      s.time+=3;
      return host==='pump'?'Test cradle engaged. Connect the leads for a test pulse.':'Motor seated in mount. Secure the bolts.';
    }
    check(D[id].kind==='coupler' && !s.coupling[host] && motorAt(s,host),'I need an exposed motor shaft.');
    check(fits(s,host,id),'Those bores don’t match the shafts.');
    s.coupling[host]=id;
    p.loc=host;
    s.time+=2;
    return 'Shaft adapter seated.';
  }
  // Shared by the pointer hints and command validation. Occupancy is local
  // to a side of a host. Wrong polarity is a legal experiment.
  function sockets(s,host,end) {
    if(!exposed(s,host) || end==='to' && !motorAt(s,host)) return [];
    const port=profiles[host].ports?.[end];
    if(!port) return [];
    const key=end==='from'?'from':'terminal';
    return port.pins.filter(pin=>!Object.values(s.edges).some(e=>e.host===host && e[key]===pin));
  }
  function complete(s,host,polarized=false) {
    const motor=motorAt(s,host);
    return !!motor && profiles[host].ports.from.pins.every(pin=>Object.values(s.edges).some(e=>
      e.host===host && e.from===pin && e.to===motor && e.terminal && (!polarized || e.terminal===pin)));
  }
  function assembled(s,host) {
    return secured(s,host) && s.mounts[host].every(Boolean) && complete(s,host,true)
      && fits(s,host,s.coupling[host]);
  }
  return {modules,secured,profiles,hardware,sourceOf,motorAt,canTurn,checkClosure,screw,restraints,detach,install,sockets,complete,assembled};
}
