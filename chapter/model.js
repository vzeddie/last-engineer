// The hands-on chapter shares Meridian's DC solver, room graph and catalog.
// Persistent locations are the only inventory. No drag or selection state here.
function createChapter(base) {
  // This page has a private copy of the catalog shared with its DC solver.
  // The pump still judges performance at the delivered voltage, never origin.
  const D=base.def;
  Object.assign(D.water,{torque:.08});
  Object.assign(D.cold,{shaft:4,rpm:4200,a:8.5,torque:.36});
  D.fridge.shaft=4;
  D.collar.name='4 ↔ 5 mm shaft adapter';
  const sourceOf=host=>host==='pump'?'engine':host;
  function powerState(s,host) {
    const source=sourceOf(host);
    return s.trips[source]?'tripped':s.isolated[source]?'isolated':'live';
  }
  // Meridian's fictional protected DC bus. Follow the connected supply ends
  // even when a player has swapped colors or reversed motor polarity.
  function complete(s,host) {
    const edges=Object.values(s.edges).filter(e=>e.host===host && e.to);
    return ['plus','minus'].every(port=>edges.some(e=>e.from===port));
  }
  function trip(s,host,reason) {
    s.trips[sourceOf(host)]=reason;
    return reason+' Breaker tripped. Reset takes 6 min.';
  }
  function storeLoose(p,host,dest) {
    p.loc=dest==='pouch'?'pouch':trays(host);
    return dest==='pouch'?'Packed in pouch.':'Set on the local tray.';
  }
  const drivers={
    ph2:{name:'Phillips #2', fits:['PH2']},
    flat:{name:'Flathead', fits:['SL5']},
    torx:{name:'Torx set', fits:['T15','T20']}
  };
  const trays=id=>id==='bench'?'bench tray':'tray:'+id;
  const requireThat=(ok,why)=>{ if(!ok) throw Error(why); };
  const motorAt=(s,host)=>base.children(s,host).find(id=>D[id].kind==='motor');
  // Mirrors the reference solver's copper and fixture tables so meter readings agree with it.
  const ohmsPerMetre={16:.01317,18:.02095,22:.05296}, leadAmps={16:10,18:7,22:3};
  const leadOhms=(s,id)=>ohmsPerMetre[D[id].gauge]*D[id].length+(s.parts[id].ohms||0);
  const prices={voltmeter:80,flat:30};
  const points={'from:plus':'bus +','from:minus':'bus −','to:plus':'motor +','to:minus':'motor −'};
  // Chapter Two: the fault strikes 40 min out, 200 min of flight remain after a restart,
  // and the crate tolerates 90 min without refrigeration. Playtest tuning.
  const leg={fault:40,rest:200,budget:90,pay:300,thawed:120};
  const circuit=(s,host)=>Object.entries(s.edges).filter(([,e])=>e.host===host && e.to && e.from && e.terminal);
  // The reference solver plus per-instance contact resistance on the pump leads.
  function evaluate(s) {
    const r=base.evaluate(s);
    const extra=circuit(s,'pump').reduce((sum,[id])=>sum+(s.parts[id].ohms||0),0);
    if(!r.ok || !extra) return r;
    const d=D[motorAt(s,'pump')], V=r.voltage-r.current*extra, q=V/d.v;
    if(d.torque*q<D.pump.torque) return {ok:false,message:'Drive torque is inadequate under load.'};
    if(d.rpm*q<D.pump.rpm) return {ok:false,message:'The pump turns too slowly to sustain circulation.'};
    return {...r,voltage:V,rpm:d.rpm*q,torque:d.torque*q};
  }
  // Current during a protected pulse, with the solver's approximation. Zero when the
  // path is open, the winding is dead or protection would trip.
  function load(s,host) {
    const m=motorAt(s,host), es=circuit(s,host).filter(([,e])=>e.to===m);
    if(!m || D[m].bad || es.length!==2 || new Set(es.map(([,e])=>e.from)).size!==2 ||
       new Set(es.map(([,e])=>e.terminal)).size!==2) return 0;
    const supply=D[host].voltage||12, I=D[m].a*supply/D[m].v;
    return I>(D[host].limit||5) || es.some(([id])=>I>leadAmps[D[id].gauge])?0:I;
  }
  // Red minus black. Under load each lead drops I·R between its bus socket and motor terminal.
  function reading(s,host,[red,black],loaded) {
    const I=loaded?load(s,host):0;
    const bus=port=>port==='plus' && (loaded || powerState(s,host)==='live')?(D[host].voltage||12):0;
    const node=point=>{
      const [side,port]=point.split(':');
      if(side==='from') return bus(port);
      const hit=circuit(s,host).find(([,e])=>e.to===motorAt(s,host) && e.terminal===port);
      if(!hit) return null;
      const drop=I*leadOhms(s,hit[0]);
      return hit[1].from==='plus'?bus('plus')-drop:drop;
    };
    const a=node(red), b=node(black);
    if(a===null || b===null) return 'No contact · floating';
    const v=Math.abs(a-b)<.005?0:a-b;
    return v.toFixed(2)+' V';
  }
  function logMeter(s,host,probes,value,loaded) {
    const key='Meter '+points[probes[0]]+' → '+points[probes[1]]+(loaded?' · pulse':' · idle');
    if(s.facts.findLast(f=>f.id===host && f.key===key)?.value===value) return;
    s.facts.push({id:host,key,cat:'Electrical',source:'Voltmeter',value,time:s.time,...base.origin(host)});
  }
  function facts(s,id) {
    const f=base.facts(s,id);
    if(s.chapter===2 && id==='pump' && motorAt(s,id) && !D[motorAt(s,id)].bad)
      f[0].value='Motor housing warm. No scorching, no burnt smell. Shaft turns by hand.';
    const p=s.parts[id];
    if(D[id].kind==='wire' && p.ohms!==undefined && !s.edges[id]?.terminal) {
      f.push({cat:'Condition',key:'Motor-end contact',source:'Visual',
        value:p.ohms>.1?'Green-white crust on the contact face.':'Scraped back to bright metal.'});
    }
    return f;
  }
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
    s.trips={};
    s.version=2;
    return s;
  }
  function resume(s) {
    if(s?.version===2) return s;
    if(s?.version!==1) return fresh();
    s.trips={};
    s.version=2;
    // Keep discoveries and notes but correct obsolete specs and readings.
    const changed={water:['Rated torque'],cold:['Rated speed','Rated torque','Rated current','Shaft diameter']};
    for(const f of s.facts) {
      if(changed[f.id]?.includes(f.key)) {
        const updated=base.facts(s,f.id).find(v=>v.key===f.key);
        if(updated) f.value=updated.value;
      }
    }
    s.facts=s.facts.filter(f=>f.id!=='cold' || !f.key.startsWith('Bench test '));
    if(!s.running && !s.docked) s.lastFailure=null;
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
    for(const f of facts(s,id)) {
      if(f.key==='Bore sizes') f.source='Stamped on adapter';
      if(f.source==='Fit gauge' && s.parts[id].loc!=='bench tray') continue;
      const prev=s.facts.findLast(e=>e.id===id && e.key===f.key && e.source===f.source);
      if(prev?.value!==f.value) s.facts.push({...f,id,time:s.time,...base.origin(id)});
    }
  }
  function donorOffline(s,host) {
    const motor=motorAt(s,host);
    const c=s.covers[host];
    if(!motor || c.open || c.screws.includes(false) || s.parts[host].loc!==D[host].room ||
       D[motor].bad || s.mounts[host].includes(false) || powerState(s,host)!=='live') return true;
    const shaft=D[host].shaft || 5;
    if(D[motor].shaft!==shaft && !s.coupling[host]) return true;
    return !['plus','minus'].every(port=>Object.values(s.edges).some(e=>
      e.host===host && e.from===port && e.to===motor && e.terminal===port));
  }
  function changeEnd(s,{id,host,end,port,dest}) {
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
    const openingPositive=complete(s,host) && e.from==='plus' && e.to;
    e[key]=port;
    if(end==='to') e.to=port?motor:null;
    if(!e.from && !e.to) {
      delete s.edges[id];
      storeLoose(wire,host,dest);
    } else {
      wire.loc=host;
      s.edges[id]=e;
    }
    s.time++;
    if(powerState(s,host)==='live') {
      if(openingPositive) return trip(s,host,'Arc at +. The return was still connected.');
      if(complete(s,host) && e.from==='plus' && e.to)
        return trip(s,host,'Arc at +. The return was already connected.');
    }
    if(wire.loc!==host) return wire.loc==='pouch'?'Lead packed.':'Both ends free. Lead on the tray.';
    return port?'Plug seated.':'Plug free.';
  }
  function apply(s,a) {
    const {type,id,host,index}=a;
    const c=s.covers[host], p=s.parts[id];
    const act=(type,id,extra)=>base.act(s,{type,id,...extra});
    if(type==='door') {
      const lead=s.parts.doorLead;
      if(a.operation==='salvagePack') return base.act(s,{type:'door',operation:'salvage'});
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
    if(type==='buy') {
      const item=a.item||'voltmeter';
      requireThat(s.docked && prices[item] && !s.tools.includes(item),'Purchase unavailable.');
      requireThat(s.credits>=prices[item],'Not enough credits.');
      s.credits-=prices[item];
      s.tools.push(item);
      return (item==='flat'?'Flathead screwdriver':'Portable voltmeter')+' purchased.';
    }
    if(type==='depart') {
      requireThat(s.docked && !s.chapter,'There’s no contract to take.');
      const lead=Object.keys(s.edges).find(k=>s.edges[k].host==='pump' && s.edges[k].from==='minus' && s.edges[k].to);
      requireThat(lead,'The drive isn’t wired for a voyage.');
      s.cargo={warm:donorOffline(s,'fridge')?leg.fault:0};
      s.chapter=2;
      s.docked=false;
      s.running=false;
      s.practiced=true;
      // The return lead's motor-end contact corroded. Its resistance travels with the lead.
      s.parts[lead].ohms=.8;
      s.time+=leg.fault;
      s.lastFailure='Drive torque is inadequate under load.';
      return 'Forty minutes out of Halden, the engine labours, coughs and stops.';
    }
    if(type==='voyage' && s.chapter===2) {
      requireThat(s.running && !s.docked,'Propulsion is unavailable.');
      const warm=s.cargo.warm+(donorOffline(s,'fridge')?leg.rest:0);
      const cold=warm<=leg.budget, pay=cold?leg.pay:leg.thawed;
      s.time+=leg.rest;
      s.docked=true;
      s.credits+=pay;
      return cold?'Meridian docks at Halden. Seed stock delivered frozen: +'+pay+' credits.':
        'Meridian docks at Halden. The seed stock thawed on the way. They pay for the crate: +'+pay+' credits.';
    }
    if(type==='travel' || type==='rest' || type==='voyage' || type==='move' ||
       type==='test' || type==='assess') return base.act(s,a);
    if(type==='start') {
      requireThat(s.room==='Engineering','I need the engine controls in Engineering.');
      if(s.running) {
        s.running=false;
        return 'Engine stopped.';
      }
      requireThat(!s.trips.engine,'The engine breaker needs a reset.');
      requireThat(!s.isolated.engine,'The engine isolator is still off.');
      const result=evaluate(s);
      s.time+=3;
      s.running=result.ok;
      s.lastFailure=result.ok?null:result.message;
      return result.message;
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
    if(type==='clean') {
      requireThat(host==='bench' && p?.loc==='bench tray' && D[id].kind==='wire','I need the lead on the bench.');
      requireThat(s.tools.includes('flat'),'I need a flat blade to scrape a contact.');
      requireThat(p.ohms>.1,'Those contacts are already bright.');
      p.ohms=.05;
      s.time+=12;
      return 'Scraped the motor-end contact back to bright metal · 12 min.';
    }
    requireThat(c,'No service housing here.');
    const source=sourceOf(host);
    const live=powerState(s,host)==='live';
    if(type==='resetBreaker') {
      requireThat(s.trips[source],'That breaker hasn’t tripped.');
      delete s.trips[source];
      s.isolated[source]=true;
      s.time+=6;
      return 'Breaker reset after cooling · 6 min. Supply isolated.';
    }
    const running=source==='engine' && s.running;
    requireThat(!running || type==='turn' || type==='turnAll','I need to stop the spinning engine first.');
    if(type==='turnAll') {
      // Assistance repeats the same individual turns, risks and minutes. It stops at a trip.
      requireThat(s.practiced,'I’ll do the first panel one screw at a time.');
      const group=a.group, states=group==='cover'?c.screws:s.mounts[host]||[];
      const loosen=states.some(Boolean);
      const todo=states.flatMap((tight,i)=>tight===loosen?[i]:[]);
      requireThat(todo.length,'Nothing to turn.');
      let result;
      for(const index of todo) {
        result=apply(s,{type:'turn',host,group,index,driver:a.driver});
        if(s.trips[source]) break;
      }
      return result;
    }
    if(type==='probe') {
      requireThat(s.tools.includes('voltmeter'),'I don’t own a meter yet.');
      const probes=a.probes||[];
      requireThat(probes.length===2 && probes[0]!==probes[1] && probes.every(p=>points[p]) &&
        (motorAt(s,host) || probes.every(p=>p.startsWith('from'))) && c.open && host!=='engine','I need two exposed contacts.');
      const value=reading(s,host,probes,false);
      s.time++;
      logMeter(s,host,probes,value,false);
      return 'Meter '+points[probes[0]]+' → '+points[probes[1]]+': '+value+' · no load.';
    }
    if(type==='isolate') {
      requireThat(!s.trips[source],'The breaker needs a reset.');
      s.isolated[source]=!s.isolated[source];
      if(source==='engine' && !s.isolated.engine) s.lastFailure=null;
      s.time++;
      return s.isolated[source]?'Power isolated.':'Supply live.';
    }
    if(type==='pulse') {
      requireThat(host==='pump' && c.open,'I need the pump test port exposed.');
      requireThat(!s.trips.engine,'The breaker needs a reset before a test.');
      // The protected test port supplies a momentary load independently of
      // propulsion. Bypass only the starter's cover checks on a test copy.
      const test=structuredClone(s);
      for(const cover of [test.covers.engine,test.covers.pump]) {
        cover.open=false;
        cover.screws.fill(true);
      }
      const result=evaluate(test);
      s.time++;
      s.lastFailure=result.ok?null:result.message;
      let outcome=result.ok?'Flow steady · '+Math.round(result.rpm)+' RPM under load.':result.message;
      const motor=motorAt(s,host);
      const value=(motor?D[motor].name:'Empty mount')+' · '+outcome;
      const key='Last pump test';
      if(s.facts.findLast(f=>f.id===host && f.key===key)?.value!==value) {
        s.facts.push({id:host,key,cat:'Mechanical',source:'Protected pulse',value,time:s.time,...base.origin(host)});
      }
      // A bad joint dissipates I²R. Only a current-carrying lead can warm up.
      const hot=load(s,host)?circuit(s,host).filter(([id])=>s.parts[id].ohms>.1).map(([id])=>id):[];
      for(const id of hot) {
        if(!s.facts.some(f=>f.id===id && f.key==='After a pulse'))
          s.facts.push({id,key:'After a pulse',cat:'Condition',source:'Touch',value:'Plug at the motor end is warm.',time:s.time,...base.origin(id)});
      }
      if(hot.length) outcome+=' A faint smell of warm plastic.';
      const probes=a.probes;
      if(probes?.length===2 && s.tools.includes('voltmeter') && probes.every(p=>points[p])) {
        const value=reading(s,host,probes,true);
        logMeter(s,host,probes,value,true);
        outcome+=' Meter '+points[probes[0]]+' → '+points[probes[1]]+': '+value+'.';
      }
      return outcome;
    }
    if(type==='turn') {
      const group=a.group;
      const turnable=group==='cover'?!c.open:group==='mount' && c.open && motorAt(s,host);
      requireThat(turnable && Number.isInteger(index) && hardware[host][group][index],'I can’t reach that screw.');
      const drive=hardware[host][group][index];
      requireThat(a.driver && s.tools.includes(a.driver) && drivers[a.driver]?.fits.includes(drive),
        'I need the right screwdriver in my hand. This one takes '+drive+'.');
      if(group==='cover') {
        // Tripping the cover interlock stops propulsion. The screw still turns.
        if(running) s.running=false;
        const result=act('screw',host,{index});
        if(running) return trip(s,host,'Panel interlock cut propulsion.');
        if(c.screws.every(tight=>!tight)) c.seated=false;
        if(c.screws.every(tight=>!tight)) s.practiced=true;
        return result;
      }
      if(host==='pump') s.lastFailure=null;
      const tight=!s.mounts[host][index];
      s.mounts[host][index]=tight;
      const result=act('bolt',motorAt(s,host),{tight});
      if(live && complete(s,host)) return trip(s,host,'Driver grazed the live terminal at the mount.');
      return result;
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
        requireThat(!s.coupling[host],'The shaft adapter’s still holding it. I’ll slide that off first.');
        act('remove',id);
      } else act('uncouple',id,{host});
      const result=storeLoose(p,host,a.dest);
      if(D[id].kind==='coupler' && live && complete(s,host))
        return trip(s,host,'Shaft guard cut power. '+result);
      return result;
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
      if(live && complete(s,host)) return trip(s,host,'Shaft guard cut power as the adapter seated.');
      return 'Shaft adapter seated.';
    }
    throw Error('I can’t do that here.');
  }
  function execute(state,action) {
    const next=structuredClone(state);
    const message=apply(next,action);
    // Seed stock warms for every minute of flight the refrigerator spends offline.
    if(next.cargo && !state.docked && donorOffline(state,'fridge')) next.cargo.warm+=next.time-state.time;
    return {state:next,message};
  }
  return {...base,fresh,resume,powerState,sourceOf,complete,accessible,observe,drivers,hardware,trays,donorOffline,motorAt,execute,
    evaluate,facts,reading,points,prices,leg};
}
