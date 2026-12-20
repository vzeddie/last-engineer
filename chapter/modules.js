// A service bay with keyed seats, captive hardware and bridges between
// components. The saved location owns each item, even when a latch is open.
function brewerCatalog() {
  return {
    coffee:{name:'Coffee machine',kind:'brewer',room:'Galley',screws:2,slots:['solenoid','coil','cutoff','tube']},
    solenoid:{name:'Water pump',kind:'solenoid',parent:'coffee',mark:'12 V · intermittent duty',detail:'A plunger inside a winding. No rotating shaft.'},
    coil:{name:'Heating element',kind:'heater',parent:'coffee',mark:'12 V · 96 W',detail:'Copper loops sit in the water jacket.'},
    cutoff:{name:'Thermal fuse',kind:'fuse',parent:'coffee',mark:'184 °C · 10 A',detail:'The spring contacts grip both ends.'},
    tube:{name:'Water hose',kind:'hose',parent:'coffee',mark:'6 mm ID · silicone',detail:'Two push fittings join the pump outlet to the heater inlet.'}
  };
}
function brewerProfile() {
  return {
    cover:['PH2','PH2'],
    seats:{
      pump:{kind:'solenoid'}, heater:{kind:'heater'}, fuse:{kind:'fuse'},
      line:{kind:'hose',joins:['pump','heater']}
    },
    catches:{
      pumpPlug:{seat:'pump',kind:'plug'}, pumpClip:{seat:'pump',kind:'clip'},
      heatPlug:{seat:'heater',kind:'plug'}, heatClip:{seat:'heater',kind:'clip'}
    }
  };
}

function moduleRules(base,profiles) {
  const D=base.def;
  const bays=Object.entries(profiles).filter(([,p])=>p.seats);
  for(const [host,{seats,catches}] of bays) {
    const kinds=Object.values(seats).map(x=>x.kind);
    if(new Set(kinds).size!==kinds.length || kinds.some(k=>D[host].slots.filter(id=>D[id].kind===k).length!==1))
      throw Error('Each seat needs one distinct part type in '+host);
    for(const seat of Object.values(seats))
      if(seat.joins?.some(key=>!seats[key] || seats[key].joins)) throw Error('Invalid bridge in '+host);
    for(const c of Object.values(catches))
      if(!seats[c.seat] || !['plug','clip'].includes(c.kind)) throw Error('Invalid retainer in '+host);
  }
  function initialize(s) {
    s.latches??={};
    for(const [host,{catches,cover}] of bays) {
      s.covers[host]??={open:false,screws:cover.map(()=>true)};
      for(const id of [host,...D[host].slots]) s.parts[id]??={loc:D[id].parent||D[id].room,bolts:0};
      s.latches[host]??=Object.fromEntries(Object.keys(catches).map(key=>[key,true]));
    }
    return s;
  }
  const seatFor=(host,id)=>Object.keys(profiles[host]?.seats||{}).find(key=>profiles[host].seats[key].kind===D[id]?.kind);
  const occupant=(s,host,key)=>base.children(s,host).find(id=>seatFor(host,id)===key);
  function restraints(s,host,id) {
    const seat=seatFor(host,id);
    if(!seat) return null;
    const {seats,catches}=profiles[host], list=[];
    for(const [key,c] of Object.entries(catches))
      if(c.seat===seat && s.latches[host][key]) list.push({kind:c.kind,key});
    for(const [key,spec] of Object.entries(seats)) {
      if(!spec.joins?.includes(seat)) continue;
      const bridge=occupant(s,host,key);
      if(bridge) list.push({kind:'bridge',id:bridge});
    }
    return list;
  }
  function latch(s,host,key) {
    const c=profiles[host].catches[key];
    if(!c || !Object.hasOwn(profiles[host].catches,key)) throw Error('No retainer here.');
    if(!occupant(s,host,c.seat)) throw Error('That seat is empty.');
    const closed=!s.latches[host][key];
    s.latches[host][key]=closed;
    s.time++;
    return {kind:c.kind,closed};
  }
  function install(s,host,id,key) {
    if(!key || seatFor(host,id)!==key) throw Error('That won’t fit this seat.');
    if(occupant(s,host,key)) throw Error('That seat is occupied.');
    if(profiles[host].seats[key].joins?.some(end=>!occupant(s,host,end)))
      throw Error('I need both fittings in place before I push the hose on.');
    s.parts[id].loc=host;
    s.time++;
    return 'Seated '+D[id].name.toLowerCase()+'.';
  }
  function ready(s,host) {
    return Object.keys(profiles[host].seats).every(key=>occupant(s,host,key)) &&
      Object.keys(profiles[host].catches).every(key=>s.latches[host][key]);
  }
  return {initialize,seatFor,occupant,restraints,latch,install,ready};
}

// Describe what the engineer can hear or feel, without identifying hidden parts.
function brew(s,bay) {
  const l=s.latches.coffee;
  const present=key=>bay.occupant(s,'coffee',key);
  s.time++;
  if(!present('pump') || !l.pumpPlug) return 'The switch clicks. No thump from the pump.';
  if(!l.pumpClip || !l.heatClip) return 'Something rattles against the case. I stop the cycle.';
  if(!present('line')) return 'A hiss and a puddle in the drip tray. Nothing reaches the cup.';
  if(!present('fuse') || !l.heatPlug) return 'The pump ticks, but the water comes out cold.';
  s.time+=2;
  return 'Three minutes later, a double espresso. The galley smells like home.';
}
