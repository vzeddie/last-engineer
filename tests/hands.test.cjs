const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {resolve}=require('node:path');
const cwd=resolve(__dirname,'..');
execFileSync(process.execPath,['pages/build.mjs'],{cwd});
const html=readFileSync(resolve(cwd,'site/index.html'),'utf8');
const {model:M,createService,shipAssemblies}=require('./chapter-fixture.cjs')(html);

function voyage(){
  let s=M.fresh();
  function doIt(type,host,options={}) {
    const result=M.execute(s,{type,host,...options});
    s=result.state;
    return result.message;
  }
  const travel=room=>doIt('travel',null,{room});
  const turn=(host,group,index,driver='ph2')=>doIt('turn',host,{group,index,driver});
  const turnAll=(host,group)=>M.hardware[host][group].forEach((_,i)=>turn(host,group,i));
  const open=host=>{
    if(host!=='pump') doIt('isolate',host);
    turnAll(host,'cover');
    doIt('open',host);
  };
  const end=(host,id,port=null,side='to')=>doIt('end',host,{id,end:side,port});
  const lift=(host,id)=>doIt('lift',host,{id});
  const pack=(host,id)=>doIt('transfer',host,{id,dest:'pouch'});
  return {get s(){return s;},doIt,travel,turn,turnAll,open,end,lift,pack};
}

test('one starter driver, isolation, individual reversible screws and mismatched profiles',()=>{
  const v=voyage();
  assert.deepEqual([...v.s.tools],['ph2']);
  v.turn('engine','cover',0);
  v.turn('engine','cover',0);
  v.doIt('isolate','engine');
  v.s.tools.push('flat');
  const before=JSON.stringify(v.s);
  for(const driver of ['flat','torx',null]) assert.throws(()=>v.turn('engine','cover',0,driver),/PH2/);
  assert.equal(JSON.stringify(v.s),before);
  v.turn('engine','cover',3);
  assert.deepEqual(v.s.covers.engine.screws,[true,true,true,false]);
  assert.throws(()=>v.doIt('open','engine'),/fasteners/);
  v.turn('engine','cover',3);
  assert.ok(v.s.covers.engine.screws.every(Boolean));
});

test('a lead can come completely free, stay behind, and be reattached from either end',()=>{
  const v=voyage();
  v.open('engine');
  v.open('pump');
  assert.throws(()=>v.lift('pump','old'),/plugs/);
  v.end('pump','ep');
  v.end('pump','ep',null,'from');
  assert.equal(v.s.parts.ep.loc,'tray:pump');
  assert.equal(v.s.edges.ep,undefined);
  v.travel('Workshop');
  assert.throws(()=>v.pack('pump','ep'),/reach/);
  v.travel('Engineering');
  assert.throws(()=>v.end('pump','ep','minus'),/occupied/);
  v.end('pump','ep','plus');
  v.end('pump','ep','plus','from');
  assert.deepEqual(v.s.edges.ep,{host:'pump',from:'plus',terminal:'plus',to:'old'});
});

test('a fast, low-torque motor can fit yet stall. A different 4 mm drive can deliver the cargo',()=>{
  const v=voyage();
  v.open('engine');
  v.open('pump');
  v.end('pump','ep');
  v.end('pump','en');
  assert.throws(()=>v.lift('pump','old'),/bolted/);
  v.turnAll('pump','mount');
  v.lift('pump','old');
  v.travel('Galley');
  v.open('purifier');
  v.end('purifier','wp');
  v.end('purifier','wn');
  v.turnAll('purifier','mount');
  assert.throws(()=>v.lift('purifier','water'),/adapter/);
  v.lift('purifier','collar');
  v.lift('purifier','water');
  assert.ok(M.donorOffline(v.s,'purifier'));
  for(const id of ['water','collar']) v.pack('purifier',id);
  v.travel('Workshop');
  M.observe(v.s,'water');
  const keys=()=>M.availableFacts(v.s,'water').map(f=>f.key);
  assert.ok(!keys().includes('Rated torque')&&!keys().includes('Shaft diameter'));
  v.doIt('transfer','bench',{id:'water',dest:'bench tray'});
  M.observe(v.s,'water');
  assert.ok(keys().includes('Shaft diameter')&&!keys().includes('Rated torque'));
  v.doIt('assess','bench',{id:'water'});
  assert.ok(keys().includes('Rated torque'));
  v.pack('bench','water');
  v.travel('Engineering');
  assert.equal(v.s.parts.old.loc,'tray:pump');
  v.doIt('install','pump',{id:'water'});
  v.turnAll('pump','mount');
  const trial=()=>{
    const copy=structuredClone(v.s);
    for(const c of [copy.covers.engine,copy.covers.pump]) {c.open=false;c.screws.fill(true);}
    return M.evaluate(copy).message;
  };
  v.end('pump','ep','minus');
  v.end('pump','en','plus');
  assert.match(trial(),/backwards/);
  v.end('pump','ep');
  v.end('pump','en','minus');
  v.end('pump','ep','plus');
  assert.match(trial(),/shafts/);
  v.doIt('install','pump',{id:'collar'});
  assert.match(trial(),/torque/);
  assert.match(v.doIt('pulse','pump'),/torque/);
  const reading=M.availableFacts(v.s,'pump').find(f=>f.key==='Last pump test');
  assert.match(reading.value,/torque/);
  assert.equal(v.s.running,false);
  assert.equal(v.s.covers.pump.open,true);
  v.end('pump','en');
  v.end('pump','ep');
  v.turnAll('pump','mount');
  v.lift('pump','collar');
  v.lift('pump','water');
  v.travel('Galley');
  v.open('fridge');
  v.end('fridge','cn');
  v.end('fridge','cp');
  v.turnAll('fridge','mount');
  v.doIt('lift','fridge',{id:'cold',dest:'pouch'});
  assert.equal(v.s.parts.cold.loc,'pouch');
  v.travel('Engineering');
  v.doIt('install','pump',{id:'cold'});
  v.turnAll('pump','mount');
  v.end('pump','ep','plus');
  v.end('pump','en','minus');
  assert.match(v.doIt('pulse','pump'),/shafts/);
  v.doIt('install','pump',{id:'collar'});
  assert.match(v.doIt('pulse','pump'),/flow/i);
  assert.equal(v.s.running,false);
  v.doIt('close','pump');
  assert.throws(()=>v.doIt('close','engine'),/circulation/);
  v.turnAll('pump','cover');
  v.doIt('close','engine');
  v.turnAll('engine','cover');
  assert.throws(()=>v.doIt('start'),/isolator/);
  v.doIt('isolate','engine');
  v.doIt('start');
  assert.ok(v.s.running);
  v.doIt('voyage');
  assert.equal(v.s.credits,240);
  assert.equal(v.s.stores.water,0);
  assert.equal(M.supplies(v.s).meals,0);
  // The fridge donated its drive, so the crate starts warming the moment it is loaded.
  v.doIt('depart');
  assert.equal(v.s.cargo.warm,40);
  assert.match(v.doIt('start'),/torque/);
  const warm=v.s.cargo.warm;
  v.turn('engine','cover',0);
  assert.equal(v.s.cargo.warm-warm,3); // One minute of work and both shortages.
});

test('door lead waits on a shared tray until packed or restored',()=>{
  const v=voyage();
  const door=operation=>v.doIt('door',null,{operation});
  v.travel('Workshop');
  door('salvage');
  assert.equal(v.s.parts.doorLead.loc,'tray:door');
  v.travel('Engineering');
  assert.throws(()=>door('pack'),/reach/);
  v.travel('Quarters');
  door('restore');
  door('salvage');
  door('pack');
  assert.equal(v.s.parts.doorLead.loc,'pouch');
  assert.equal(M.route(v.s,'Workshop').length,4);
});

function livePump() {
  const v=voyage();
  for(const h of ['engine','pump']) {
    v.turnAll(h,'cover');
    v.doIt('open',h);
  }
  return v;
}

test('negative first, positive last off a live drive. Reconnect in reverse order',()=>{
  for(const side of ['from','to']) {
    const v=livePump();
    v.end('pump','en',null,side);
    v.end('pump','ep',null,side);
    v.end('pump','ep','plus',side);
    v.end('pump','en','minus',side);
    assert.equal(M.powerState(v.s,'pump'),'live');
    v.end('pump','ep',null,side);
    assert.equal(M.powerState(v.s,'engine'),'tripped');
    assert.equal(M.powerState(v.s,'fan'),'live');
    assert.equal(v.s.edges.ep[side],null);
    assert.throws(()=>v.doIt('start'),/breaker/i);
    assert.throws(()=>v.doIt('pulse','pump'),/breaker/i);
    const before=v.s.time;
    v.doIt('resetBreaker','pump');
    assert.ok(v.s.time>before);
    assert.equal(M.powerState(v.s,'engine'),'isolated');
    v.end('pump','ep','plus',side);
    assert.equal(M.powerState(v.s,'pump'),'isolated');
  }
});

test('live hazards follow the actual supply connection and only committed changes trip',()=>{
  const v=livePump();
  v.doIt('isolate','pump');
  v.end('pump','en');
  v.end('pump','ep');
  v.end('pump','en','plus');
  v.doIt('isolate','engine');
  assert.throws(()=>v.end('pump','ep','plus'),/occupied/);
  assert.equal(M.powerState(v.s,'pump'),'live');
  v.end('pump','ep','minus');
  assert.equal(M.powerState(v.s,'pump'),'tripped');
  const m=livePump();
  m.turn('pump','mount',1);
  assert.equal(M.powerState(m.s,'pump'),'tripped');
  assert.equal(m.s.parts.old.bolts,1);
});

test('direct packing respects restraints and stores a single copy, including the last wire end',()=>{
  const v=livePump();
  assert.throws(()=>v.doIt('lift','pump',{id:'old',dest:'pouch'}),/plugs/);
  v.end('pump','en');
  v.doIt('end','pump',{id:'en',end:'from',port:null,dest:'pouch'});
  assert.equal(v.s.parts.en.loc,'pouch');
  assert.equal(v.s.edges.en,undefined);
  v.end('pump','ep');
  v.turnAll('pump','mount');
  v.doIt('lift','pump',{id:'old',dest:'pouch'});
  assert.equal(v.s.parts.old.loc,'pouch');
  assert.equal(M.motorAt(v.s,'pump'),undefined);
  assert.throws(()=>v.lift('pump','old'),/here/);
  v.travel('Galley');
  M.observe(v.s,'collar');
  assert.equal(M.availableFacts(v.s,'collar').length,0);
  v.open('purifier');
  M.observe(v.s,'collar');
  assert.ok(M.availableFacts(v.s,'collar').some(f=>/4.*5 mm/.test(f.value)));
  v.doIt('lift','purifier',{id:'collar',dest:'pouch'});
  assert.equal(v.s.parts.collar.loc,'pouch');
});

test('updating an old save preserves progress and corrects only previously discovered specifications',()=>{
  const old=M.fresh();
  old.version=1;
  delete old.trips;
  old.notes[0].text='Old measurements';
  old.parts.collar.loc='pouch';
  delete old.coupling.purifier;
  old.identified.water=true;
  old.facts=[{id:'cold',key:'Shaft diameter',value:'5 mm',source:'Fit gauge'},
    {id:'cold',key:'Bench test 12 V',value:'1400 RPM'},
    {id:'water',key:'Rated torque',value:'0.24 N·m',source:'Catalog'}];
  const s=M.resume(JSON.parse(JSON.stringify(old)));
  assert.equal(s.notes[0].text,'Old measurements');
  assert.equal(s.parts.collar.loc,'pouch');
  assert.equal(s.facts.length,2);
  assert.equal(s.facts[0].value,'4 mm');
  assert.equal(s.facts[1].value,'0.08 N·m');
  assert.equal(M.powerState(s,'pump'),'live');
  assert.equal(M.resume(s),s);
});

test('panel interlock cuts running propulsion only after a valid turn',()=>{
  const v=voyage();
  v.s.running=true;
  assert.throws(()=>v.turn('engine','cover',0,null),/screwdriver/);
  assert.equal(v.s.running,true);
  v.turn('engine','cover',0);
  assert.equal(v.s.covers.engine.screws[0],false);
  assert.equal(v.s.running,false);
  assert.equal(M.powerState(v.s,'pump'),'tripped');
  assert.throws(()=>v.doIt('voyage'),/unavailable/);
});

test('a live shaft guard trips without losing the packed adapter, door lead can go straight into pouch',()=>{
  const v=voyage();
  v.travel('Galley');
  v.turnAll('purifier','cover');
  v.doIt('open','purifier');
  v.doIt('lift','purifier',{id:'collar',dest:'pouch'});
  assert.equal(v.s.parts.collar.loc,'pouch');
  assert.equal(M.powerState(v.s,'purifier'),'tripped');
  assert.equal(M.powerState(v.s,'engine'),'live');
  v.travel('Workshop');
  v.doIt('door',null,{operation:'salvagePack'});
  assert.equal(v.s.parts.doorLead.loc,'pouch');
  assert.equal(M.powered(v.s),false);
});

// Chapter One by the cabin fan route, leaving Meridian docked at Halden.
function deliverByFan() {
  const v=voyage();
  v.open('engine');
  v.open('pump');
  v.end('pump','ep');
  v.end('pump','en');
  v.turnAll('pump','mount');
  v.lift('pump','old');
  v.travel('Quarters');
  v.open('fan');
  v.end('fan','ap');
  v.end('fan','an');
  v.turnAll('fan','mount');
  v.doIt('lift','fan',{id:'air',dest:'pouch'});
  v.travel('Workshop');
  v.travel('Engineering');
  v.doIt('install','pump',{id:'air'});
  v.turnAll('pump','mount');
  v.end('pump','ep','plus');
  v.end('pump','en','minus');
  v.doIt('close','pump');
  v.turnAll('pump','cover');
  v.doIt('close','engine');
  v.turnAll('engine','cover');
  v.doIt('isolate','engine');
  v.doIt('start');
  v.doIt('voyage');
  return v;
}
const closeAndStart=v=>{
  v.doIt('close','pump');
  v.turnAll('pump','cover');
  v.doIt('close','engine');
  v.turnAll('engine','cover');
  if(v.s.isolated.engine) v.doIt('isolate','engine');
  return v.doIt('start');
};

test('chapter two: the drive that got us here bogs down. Only current through the return lead reveals why',()=>{
  const v=deliverByFan();
  assert.equal(v.s.credits,240);
  assert.equal(v.s.stores.water,M.supplies(v.s).capacity);
  assert.equal(M.supplies(v.s).meals,3);
  v.doIt('buy',null,{item:'voltmeter'});
  assert.throws(()=>v.doIt('buy',null,{item:'voltmeter'}),/unavailable/);
  assert.match(v.doIt('depart'),/Forty minutes/);
  assert.equal(v.s.chapter,2);
  assert.equal(v.s.parts.en.ohms,.8);
  v.travel('Engineering');
  assert.match(v.doIt('start'),/torque/);
  // Backing out a panel costs one minute per screw.
  const before=v.s.time;
  v.doIt('isolate','engine');
  v.turnAll('engine','cover');
  assert.equal(v.s.time-before,5);
  v.doIt('open','engine');
  v.turnAll('pump','cover');
  v.doIt('open','pump');
  assert.match(M.facts(v.s,'pump')[0].value,/No scorching/);
  // Isolated bus reads nothing, idle live bus reads 12 V everywhere: no current, no drop.
  assert.match(v.doIt('probe','pump',{probes:['from:minus','to:minus']}),/0\.00 V/);
  v.doIt('isolate','engine');
  assert.match(v.doIt('probe','pump',{probes:['to:plus','to:minus']}),/12\.00 V/);
  assert.match(v.doIt('probe','pump',{probes:['from:minus','to:minus']}),/0\.00 V/);
  v.doIt('isolate','engine');
  const pulse=v.doIt('pulse','pump',{probes:['to:minus','from:minus']});
  assert.match(pulse,/torque.*warm plastic.*3\.\d\d V/);
  assert.match(v.doIt('pulse','pump',{probes:['from:plus','to:plus']}),/0\.04 V/);
  assert.ok(M.availableFacts(v.s,'en').some(f=>/warm/.test(f.value)));
  assert.ok(!M.availableFacts(v.s,'ep').some(f=>/warm/.test(f.value)));
  assert.equal(v.s.cargo.warm,0);
  // The crust shows only once the motor end is unplugged.
  v.end('pump','en');
  M.observe(v.s,'en');
  assert.ok(M.availableFacts(v.s,'en').some(f=>/crust/.test(f.value)));
  // A thin fan lead can't carry the drive current.
  v.end('pump','en',null,'from');
  v.travel('Quarters');
  assert.ok(v.s.covers.fan.open);
  v.doIt('end','fan',{id:'an',end:'from',port:null,dest:'pouch'});
  v.travel('Workshop');
  v.travel('Engineering');
  v.end('pump','an','minus','from');
  v.end('pump','an','minus');
  assert.match(v.doIt('pulse','pump'),/current limit/);
  // The purifier's return lead works, at the cost of clean water.
  v.end('pump','an');
  v.end('pump','an',null,'from');
  v.travel('Galley');
  v.open('purifier');
  v.end('purifier','wn');
  v.doIt('end','purifier',{id:'wn',end:'from',port:null,dest:'pouch'});
  assert.ok(M.donorOffline(v.s,'purifier'));
  v.travel('Engineering');
  v.end('pump','wn','minus','from');
  v.end('pump','wn','minus');
  assert.match(v.doIt('pulse','pump'),/Flow steady/);
  assert.match(closeAndStart(v),/restored/);
  assert.match(v.doIt('voyage'),/frozen.*300/);
  assert.equal(v.s.credits,460);
});

test('chapter two: a flathead scrapes the crust off without a donor, while an open fridge thaws the crate',()=>{
  const v=deliverByFan();
  v.doIt('buy',null,{item:'flat'});
  assert.equal(v.s.credits,210);
  v.doIt('depart');
  v.travel('Galley');
  v.open('fridge');
  v.travel('Engineering');
  v.doIt('isolate','engine');
  v.turnAll('engine','cover');
  v.doIt('open','engine');
  v.turnAll('pump','cover');
  v.doIt('open','pump');
  assert.throws(()=>v.doIt('probe','pump',{probes:['from:plus','from:minus']}),/meter/);
  v.end('pump','en');
  v.doIt('end','pump',{id:'en',end:'from',port:null,dest:'pouch'});
  v.travel('Workshop');
  assert.throws(()=>v.doIt('transfer','bench',{id:'ep',dest:'bench tray'}),/loose part/);
  v.doIt('transfer','bench',{id:'en',dest:'bench tray'});
  const before=JSON.stringify(v.s);
  assert.throws(()=>v.doIt('clean','bench',{id:'nope'}),/bench/);
  assert.equal(JSON.stringify(v.s),before);
  assert.match(v.doIt('clean','bench',{id:'en'}),/bright/);
  assert.throws(()=>v.doIt('clean','bench',{id:'en'}),/already bright/);
  v.pack('bench','en');
  v.travel('Engineering');
  v.end('pump','en','minus','from');
  v.end('pump','en','minus');
  assert.match(closeAndStart(v),/restored/);
  assert.ok(v.s.cargo.warm>40 && v.s.cargo.warm<=90);
  assert.match(v.doIt('voyage'),/thawed.*120/);
  assert.equal(v.s.credits,330);
});

test('nested covers gate the inner tray and mount, including after reassembly',()=>{
  const v=voyage();
  const reject=fn=>{
    const before=JSON.stringify(v.s);
    assert.throws(fn);
    assert.equal(JSON.stringify(v.s),before);
  };
  reject(()=>v.turn('pump','cover',0));
  v.open('engine');
  reject(()=>v.turn('pump','mount',0));
  v.open('pump');
  v.end('pump','ep');
  v.end('pump','ep',null,'from');
  v.doIt('close','pump');
  reject(()=>v.doIt('close','engine'));
  v.turnAll('pump','cover');
  v.doIt('close','engine');
  reject(()=>v.pack('pump','ep'));
  v.doIt('open','engine');
  v.pack('pump','ep');
  assert.equal(v.s.parts.ep.loc,'pouch');
});

test('donor service follows the installed attachments in either direction',()=>{
  for(const [room,host,motor,lead] of [
    ['Quarters','fan','air','an'],['Galley','fridge','cold','cn'],['Galley','purifier','water','wn']
  ]) {
    const v=voyage();
    v.travel(room);
    assert.equal(M.donorOffline(v.s,host),false);
    v.open(host);
    v.end(host,lead);
    v.turn(host,'mount',1);
    assert.throws(()=>v.lift(host,motor),/plug/);
    v.turn(host,'mount',1);
    v.end(host,lead,'minus');
    v.doIt('close',host);
    v.turnAll(host,'cover');
    assert.ok(M.donorOffline(v.s,host));
    v.doIt('isolate',host);
    assert.equal(M.donorOffline(v.s,host),false);
  }
});

test('restraints track the visible fasteners, plugs and adapter independently',()=>{
  const v=voyage();
  const held=()=>M.service.restraints(v.s,'purifier','water');
  v.travel('Galley');
  assert.equal(held(),null);
  v.open('purifier');
  assert.equal(held().map(p=>p.kind).join(','),'plug,plug,screw,screw,adapter');
  v.end('purifier','wn',null,'from');
  assert.equal(held().length,5); // dangling from the motor
  v.turn('purifier','mount',0);
  v.lift('purifier','collar');
  assert.equal(held().find(p=>p.kind==='screw').index,1);
  v.end('purifier','wn');
  v.end('purifier','wp');
  v.turn('purifier','mount',1);
  assert.equal(held().length,0);
  v.lift('purifier','water');
  assert.equal(held(),null);
  assert.equal(M.service.sockets(v.s,'purifier','to').length,0);
  assert.equal(M.service.sockets(v.s,'purifier','from').join(','),'minus');
});

test('a new drive can mix fasteners without exposing hidden tool requirements',()=>{
  const profiles=shipAssemblies();
  profiles.winch={...profiles.fan,mount:['PH2','T15']};
  const {base,createChapter}=require('./chapter-fixture.cjs')(html);
  Object.assign(base.def,{
    winch:{room:'Engineering',slots:['drum'],screws:2},
    drum:{...base.def.air,parent:'winch'}
  });
  const winch=createChapter(base,profiles);
  let s=winch.fresh();
  const act=a=>{s=winch.execute(s,{host:'winch',...a}).state;};
  const turn={type:'turn',group:'mount',index:1,driver:'ph2'};
  assert.throws(()=>act(turn),/reach/);
  for(const index of [0,1]) act({...turn,group:'cover',index});
  act({type:'open'});
  act({...turn,index:0});
  const before=JSON.stringify(s);
  assert.throws(()=>act(turn),/T15/);
  assert.throws(()=>act({...turn,driver:'torx'}),/T15/);
  assert.throws(()=>act({type:'lift',id:'drum'}),/bolted/);
  assert.equal(JSON.stringify(s),before);
  s.tools.push('torx');
  act({...turn,driver:'torx'});
  act({type:'lift',id:'drum',dest:'pouch'});
  assert.equal(s.parts.drum.loc,'pouch');
  act({type:'install',id:'drum'});
  act({...turn,driver:'torx'});
  act({...turn,index:0});
  assert.equal(s.parts.drum.bolts,2);
  assert.ok(Object.isFrozen(winch.hardware.winch.mount));
  const invalid=shipAssemblies();
  invalid.fan={...invalid.fan,ports:{...invalid.fan.ports,to:invalid.fan.ports.from}};
  assert.throws(()=>createService(M,M.drivers,invalid),/DC port/);
});

test('brewer retrofit preserves old voyages and hides parts behind the fascia',()=>{
  const v=voyage();
  v.travel('Galley');
  const old=structuredClone(v.s);
  old.version=2;
  delete old.latches;
  delete old.covers.coffee;
  for(const id of ['coffee','coil','cutoff','tube','solenoid']) delete old.parts[id];
  const s=M.resume(old);
  assert.equal(s.parts.solenoid.loc,'coffee');
  assert.equal(s.time,v.s.time);
  assert.equal(M.donorOffline(s,'coffee'),false);
  M.observe(s,'cutoff');
  assert.equal(s.facts.length,0);
  assert.throws(()=>M.execute(s,{type:'latch',host:'coffee',key:'pumpPlug'}),/cover/);
  assert.throws(()=>M.execute(s,{type:'lift',host:'coffee',id:'tube'}),/cover/);
  assert.match(v.doIt('brew','coffee'),/espresso/);
  assert.equal(v.s.time,s.time+3);
});

test('hose bridges two fittings, clips and plugs release independently, loose parts survive reload',()=>{
  const v=voyage(), h='coffee';
  v.travel('Galley');
  v.open(h);
  const latch=key=>v.doIt('latch',h,{key});
  const fit=(id,seat)=>v.doIt('install',h,{id,seat});
  const pack=id=>v.doIt('lift',h,{id,dest:'pouch'});
  const close=()=>{v.doIt('close',h);v.turnAll(h,'cover');v.doIt('isolate',h);};
  assert.throws(()=>v.doIt('brew',h),/cover/);
  assert.equal(M.service.restraints(v.s,h,'solenoid').length,3);
  latch('pumpPlug');
  latch('pumpClip');
  assert.throws(()=>pack('solenoid'),/hose/);
  pack('tube');
  pack('solenoid');
  assert.throws(()=>fit('tube','line'),/fitting/);
  assert.throws(()=>fit('solenoid','heater'),/fit/);
  assert.throws(()=>latch('pumpPlug'),/empty/);
  latch('heatPlug');
  latch('heatClip');
  pack('coil');
  v.lift(h,'cutoff');
  const resumed=M.resume(JSON.parse(JSON.stringify(v.s)));
  assert.equal(resumed.parts.cutoff.loc,'tray:coffee');
  assert.equal(resumed.parts.tube.loc,'pouch');
  assert.equal(resumed.latches.coffee.pumpPlug,false);
  fit('solenoid','pump');
  fit('coil','heater');
  fit('tube','line');
  for(const key of ['pumpPlug','pumpClip','heatPlug','heatClip']) latch(key);
  close();
  assert.ok(M.donorOffline(v.s,h));
  assert.match(v.doIt('brew',h),/cold/);
  v.open(h);
  fit('cutoff','fuse');
  close();
  assert.equal(M.donorOffline(v.s,h),false);
  assert.match(v.doIt('brew',h),/espresso/);
});

test('pulling a live brewer plug commits the disconnect and trips only the galley machine',()=>{
  const v=voyage();
  v.travel('Galley');
  v.turnAll('coffee','cover');
  v.doIt('open','coffee');
  v.doIt('latch','coffee',{key:'heatPlug'});
  assert.equal(M.powerState(v.s,'coffee'),'tripped');
  assert.equal(M.powerState(v.s,'fridge'),'live');
  assert.equal(v.s.latches.coffee.heatPlug,false);
  v.doIt('resetBreaker','coffee');
  assert.equal(M.powerState(v.s,'coffee'),'isolated');
});

test('different assembly faults produce different symptoms and keep hidden parts out of the journal',()=>{
  for(const [fault,signal] of [
    ['pumpPlug',/No thump/],['heatClip',/rattles/],['heatPlug',/cold/],['tube',/puddle/]
  ]) {
    const v=voyage();
    v.travel('Galley');
    v.open('coffee');
    if(fault==='tube') v.lift('coffee','tube');
    else v.doIt('latch','coffee',{key:fault});
    v.doIt('close','coffee');
    v.turnAll('coffee','cover');
    const time=v.s.time;
    assert.throws(()=>v.doIt('brew','coffee'),/power/);
    assert.equal(v.s.time,time);
    v.doIt('isolate','coffee');
    assert.ok(M.donorOffline(v.s,'coffee'));
    assert.match(v.doIt('brew','coffee'),signal);
    assert.equal(v.s.time,time+2);
    assert.equal(v.s.facts.length,0);
  }
});

test('warming survives a restart and a repair stops further spoilage without recovering lost food',()=>{
  const v=voyage();
  const supplies=()=>M.supplies(v.s);
  v.travel('Galley');
  v.turn('fridge','cover',0);
  assert.equal(supplies().meals,3);
  assert.equal(supplies().cooling,false);
  v.travel('Quarters');
  for(let i=0;i<3;i++) v.doIt('rest');
  assert.equal(supplies().meals,2);
  const saved=JSON.stringify(v.s);
  const restored=M.resume(JSON.parse(saved));
  assert.equal(JSON.stringify(restored),saved);
  assert.equal(M.supplies(restored).meals,2);
  v.travel('Galley');
  v.turn('fridge','cover',0);
  assert.equal(supplies().cooling,true);
  const warm=v.s.stores.warm;
  v.travel('Quarters');
  v.doIt('rest');
  assert.equal(v.s.stores.warm,warm);
  assert.equal(supplies().meals,2);
  assert.equal(supplies().water,supplies().capacity);
});

test('a purifier at the bench cannot refill the tank until it is installed back in the galley',()=>{
  const v=voyage();
  v.travel('Galley');
  v.doIt('move','purifier',{id:'purifier'});
  assert.equal(M.supplies(v.s).filtering,false);
  v.travel('Quarters');
  for(let i=0;i<5;i++) v.doIt('rest');
  assert.equal(v.s.stores.water,0);
  v.travel('Galley');
  const empty=JSON.stringify(v.s);
  assert.throws(()=>v.doIt('brew','coffee'),/water/i);
  assert.throws(()=>v.doIt('return','purifier'));
  assert.equal(JSON.stringify(v.s),empty);
  v.travel('Workshop');
  v.doIt('return','purifier');
  assert.equal(v.s.room,'Galley');
  assert.equal(M.supplies(v.s).filtering,true);
  assert.equal(v.s.stores.water,0);
  v.travel('Quarters');
  v.doIt('rest');
  v.travel('Galley');
  const water=v.s.stores.water;
  assert.ok(water>0 && water<M.supplies(v.s).capacity);
  assert.match(v.doIt('brew','coffee'),/espresso/);
  assert.ok(v.s.stores.water<water);
});

test('new stores migrate once, without charging old flight time or aging on invalid actions',()=>{
  const old=structuredClone(M.fresh());
  old.version=3;
  delete old.stores;
  old.time=850;
  old.isolated.fridge=true;
  old.isolated.purifier=true;
  old.notes[0].text='Keep me';
  const resumed=M.resume(old);
  assert.equal(resumed.notes[0].text,'Keep me');
  assert.equal(resumed.time,850);
  assert.equal(M.supplies(resumed).meals,3);
  assert.equal(M.supplies(resumed).water,M.supplies(resumed).capacity);
  const before=JSON.stringify(resumed);
  assert.throws(()=>M.execute(resumed,{type:'open',host:'pump'}));
  assert.equal(JSON.stringify(resumed),before);
  const after=M.execute(resumed,{type:'travel',room:'Workshop'}).state;
  assert.equal(after.stores.warm,2);
  assert.ok(after.stores.water<resumed.stores.water);
});

test('a dry tank and spoiled meals slow manual repairs, never travel or the ability to restore service',()=>{
  const v=voyage();
  v.travel('Galley');
  for(const h of ['fridge','purifier']) v.open(h);
  v.travel('Quarters');
  for(let i=0;i<9;i++) v.doIt('rest');
  const status=M.supplies(v.s);
  assert.equal(status.delay,2);
  assert.equal(status.meals,0);
  assert.equal(status.water,0);
  const time=v.s.time;
  v.travel('Galley');
  assert.equal(v.s.time-time,2);
  const before=v.s.time;
  v.doIt('close','purifier');
  assert.equal(v.s.time-before,3);
  v.turnAll('purifier','cover');
  v.doIt('isolate','purifier');
  assert.equal(M.supplies(v.s).filtering,true);
  v.travel('Quarters');
  assert.equal(M.supplies(v.s).delay,1);
  assert.throws(()=>v.doIt('resupply'),/port/);
});

test('dock time pauses depletion, restocking is deliberate and the departure uses flight stores',()=>{
  const v=deliverByFan();
  v.travel('Galley');
  v.doIt('isolate','fridge');
  v.doIt('isolate','purifier');
  v.doIt('brew','coffee');
  const afterCoffee=v.s.stores.water;
  assert.ok(afterCoffee<M.supplies(v.s).capacity);
  v.travel('Quarters');
  v.doIt('rest');
  assert.equal(v.s.stores.water,afterCoffee);
  assert.equal(v.s.stores.warm,0);
  v.doIt('resupply');
  assert.equal(v.s.stores.water,M.supplies(v.s).capacity);
  v.doIt('depart');
  assert.equal(v.s.stores.warm,40);
  assert.equal(v.s.cargo.warm,40);
  assert.equal(M.supplies(v.s).dryIn,110);
});

test('a brew can use the last clean water without going negative',()=>{
  const v=voyage();
  v.travel('Galley');
  v.doIt('isolate','purifier');
  v.s.stores.water=M.supplies(v.s).cup;
  v.doIt('brew','coffee');
  assert.equal(v.s.stores.water,0);
});

test('hot quarters and a stripped brewer lower morale and slow only hands-on work',()=>{
  const v=voyage();
  const q=()=>M.supplies(v.s);
  assert.equal(q().morale,100);
  v.travel('Quarters');
  v.doIt('isolate','fan');
  v.doIt('rest');
  assert.equal(q().morale,100);
  v.doIt('rest');
  assert.equal(q().temp,28);
  assert.equal(q().delay,1);
  v.travel('Galley');
  v.doIt('isolate','coffee');
  assert.equal(q().morale,50);
  const before=v.s.time;
  v.turn('coffee','cover',0);
  assert.equal(v.s.time-before,3);
  v.turn('coffee','cover',0);
  v.doIt('isolate','coffee');
  v.doIt('brew','coffee');
  assert.equal(q().delay,0);
  v.travel('Quarters');
  v.doIt('isolate','fan');
  v.doIt('rest');
  v.doIt('rest');
  assert.equal(q().temp,22);
  assert.equal(q().morale,100);
});

test('cold jobs check the actual appliance, track cumulative losses and pay once',()=>{
  const v=deliverByFan();
  const depart=job=>v.doIt('depart',null,{job});
  assert.throws(()=>depart('medicine'),/freezer/i);
  v.travel('Galley');
  v.doIt('isolate','fridge');
  assert.throws(()=>depart('food'),/fridge/i);
  v.doIt('isolate','fridge');
  depart('food');
  assert.equal(M.powerState(v.s,'fridge'),'tripped'); // Heat on the outbound leg.
  v.travel('Quarters');
  v.doIt('rest');
  v.travel('Galley');
  v.doIt('resetBreaker','fridge');
  v.doIt('isolate','fridge');
  const cargo=M.manifest(v.s);
  assert.equal(cargo.good,7);
  assert.equal(cargo.cold,true);
  const before=JSON.stringify(v.s);
  const quote=M.execute(v.s,{type:'voyage'}).state.receipt;
  assert.equal(JSON.stringify(v.s),before);
  v.doIt('voyage');
  assert.equal(v.s.credits,240+175);
  assert.equal(v.s.receipt.pay,quote.pay);
  assert.throws(()=>v.doIt('voyage'));
  depart('food');
  v.doIt('voyage');
  assert.equal(v.s.receipt.pay,0);
  depart('freight');
  v.doIt('voyage');
  assert.equal(v.s.receipt.pay,90);
  depart('seed');
  assert.equal(v.s.chapter,2);
});

test('dock purchases put real parts in the pouch and a serviceable freezer in the Workshop',()=>{
  const v=deliverByFan();
  const buy=item=>v.doIt('buy',null,{item});
  assert.equal(M.donorOffline(v.s,'freezer'),true);
  buy('freezer');
  assert.equal(v.s.credits,60);
  assert.throws(()=>buy('freezer'));
  assert.throws(()=>buy('spareCold'),/credits/);
  buy('spareAir');
  v.travel('Quarters');
  v.doIt('install','fan',{id:'spareAir'});
  v.turnAll('fan','mount');
  v.end('fan','ap','plus');
  v.end('fan','an','minus');
  v.doIt('close','fan');
  v.turnAll('fan','cover');
  v.doIt('isolate','fan');
  assert.equal(M.donorOffline(v.s,'fan'),false);
  assert.throws(()=>buy('spareAir'));
  v.travel('Workshop');
  v.open('freezer');
  v.end('freezer','icen');
  assert.throws(()=>v.doIt('depart',null,{job:'medicine'}),/freezer/i);
  v.end('freezer','icen','minus');
  v.doIt('close','freezer');
  v.turnAll('freezer','cover');
  v.doIt('isolate','freezer');
  v.doIt('depart',null,{job:'medicine'});
  assert.equal(M.manifest(v.s).cold,true);
  assert.throws(()=>buy('flat'));
  v.doIt('voyage');
  assert.equal(v.s.receipt.pay,360);
  const saved=JSON.stringify(v.s);
  assert.equal(JSON.stringify(M.resume(JSON.parse(saved))),saved);
});

test('old underway seed saves gain the dock catalog without gaining equipment or resetting cargo',()=>{
  const v=deliverByFan();
  v.doIt('depart');
  const prior=structuredClone(v.s);
  prior.version=4;
  prior.cargo={warm:91};
  delete prior.climate;
  for(const id of ['freezer','ice','icep','icen','spareAir','spareCold','spareAdapter','spareLead']) delete prior.parts[id];
  delete prior.covers.freezer;
  const s=M.resume(prior);
  assert.equal(M.manifest(s).good,9);
  assert.equal(M.supplies(s).temp,22);
  assert.equal(M.donorOffline(s,'freezer'),true);
  assert.equal(s.parts.air.loc,'pump');
});

test('medicine counts only warm flight minutes across a reload, including low-morale work',()=>{
  const v=deliverByFan();
  v.doIt('buy',null,{item:'freezer'});
  v.travel('Workshop');
  v.doIt('depart',null,{job:'medicine'});
  v.doIt('resetBreaker','freezer');
  v.doIt('isolate','freezer');
  assert.equal(v.s.cargo.warm,7);
  v.travel('Galley');
  v.doIt('isolate','coffee');
  v.travel('Workshop');
  assert.equal(v.s.cargo.warm,7);
  assert.equal(M.supplies(v.s).delay,2);
  v.doIt('isolate','freezer');
  v.turn('freezer','cover',0);
  const saved=M.resume(JSON.parse(JSON.stringify(v.s)));
  assert.equal(M.manifest(saved).nextLoss,2);
  const after=M.execute(saved,{type:'turn',group:'cover',host:'freezer',index:0,driver:'ph2'}).state;
  assert.equal(M.manifest(after).good,5);
  const restored=M.execute(after,{type:'isolate',host:'freezer'}).state;
  const delivered=M.execute(restored,{type:'voyage'}).state;
  assert.equal(delivered.receipt.pay,300);
  assert.equal(delivered.credits,360);
});

test('dry freight can fund a freezer even with a broken fridge and no money left',()=>{
  const v=deliverByFan();
  v.travel('Galley');
  v.doIt('isolate','fridge');
  for(const item of ['voltmeter','spareAir','spareCold','spareLead']) v.doIt('buy',null,{item});
  assert.equal(v.s.credits,0);
  assert.equal(v.s.parts.spareLead.loc,'pouch');
  assert.ok(!v.s.edges.spareLead);
  for(let i=0;i<2;i++) {
    v.doIt('depart',null,{job:'freight'});
    v.doIt('voyage');
  }
  v.doIt('buy',null,{item:'freezer'});
  assert.equal(v.s.credits,0);
  assert.equal(M.donorOffline(v.s,'freezer'),false);
  assert.equal(M.donorOffline(v.s,'fridge'),true);
});

test('rebuilding both Galley services with paid spares reopens produce contracts',()=>{
  const v=deliverByFan();
  v.travel('Galley');
  v.open('fridge');
  v.end('fridge','cn');
  v.end('fridge','cp');
  v.turnAll('fridge','mount');
  v.lift('fridge','cold');
  v.open('purifier');
  v.lift('purifier','collar');
  assert.throws(()=>v.doIt('depart',null,{job:'food'}),/fridge/);
  for(const item of ['spareCold','spareAdapter']) v.doIt('buy',null,{item});
  assert.equal(v.s.credits,135);
  v.doIt('install','fridge',{id:'spareCold'});
  v.turnAll('fridge','mount');
  v.end('fridge','cp','plus');
  v.end('fridge','cn','minus');
  v.doIt('install','purifier',{id:'spareAdapter'});
  for(const host of ['fridge','purifier']) {
    v.doIt('close',host);
    v.turnAll(host,'cover');
    v.doIt('isolate',host);
    assert.equal(M.donorOffline(v.s,host),false);
  }
  assert.equal(v.s.parts.cold.loc,'tray:fridge');
  assert.equal(v.s.parts.collar.loc,'tray:purifier');
  v.doIt('depart',null,{job:'food'});
  assert.equal(M.manifest(v.s).good,8);
});

test('pump test cradle holds a loose motor only for the pulse and checks the real circuit',()=>{
  const v=voyage();
  v.open('engine');
  v.open('pump');
  M.observe(v.s,'pump');
  assert.match(M.availableFacts(v.s,'pump').find(f=>f.key==='Pump head').value,/sealed/i);
  v.end('pump','en');
  v.end('pump','ep');
  v.turnAll('pump','mount');
  v.lift('pump','old');
  assert.match(v.doIt('pulse','pump'),/empty/);
  v.travel('Quarters');
  M.observe(v.s,'air');
  assert.equal(M.availableFacts(v.s,'air').length,0);
  v.open('fan');
  M.observe(v.s,'air');
  const facts=M.availableFacts(v.s,'air');
  assert.equal(facts.find(f=>f.key==='Drive frame').value,
    M.availableFacts(v.s,'pump').find(f=>f.key==='Drive frame').value);
  assert.ok(!facts.some(f=>f.key==='Rated torque'));
  v.end('fan','an');
  v.end('fan','ap');
  v.turnAll('fan','mount');
  v.doIt('lift','fan',{id:'air',dest:'pouch'});
  v.travel('Engineering');
  v.doIt('install','pump',{id:'air'});
  v.end('pump','ep','minus');
  assert.match(v.doIt('pulse','pump'),/circuit is open/);
  v.end('pump','en','plus');
  assert.match(v.doIt('pulse','pump'),/backwards/);
  v.end('pump','en');
  v.end('pump','ep');
  v.end('pump','ep','plus');
  v.end('pump','en','minus');
  for(const count of [0,1]){
    if(count) v.turn('pump','mount',0);
    const before=structuredClone(v.s);
    const output=v.doIt('pulse','pump');
    assert.match(output,/Flow steady/);
    const speed=Number(output.match(/(\d+) RPM/)[1]);
    assert.ok(speed>=M.def.pump.rpm && speed<M.def.air.rpm);
    assert.equal(v.s.running,false);
    assert.equal(v.s.parts.air.bolts,count);
    for(const key of ['covers','mounts','isolated','edges']) assert.deepEqual(v.s[key],before[key]);
    assert.match(v.doIt('pulse','pump'),/Flow steady/);
  }
  v.doIt('isolate','pump');
  assert.match(v.doIt('pulse','pump'),/Flow steady/);
  assert.match(v.doIt('start'),/covers/i);
  v.doIt('close','pump');
  v.turnAll('pump','cover');
  v.doIt('close','engine');
  v.turnAll('engine','cover');
  assert.match(v.doIt('start'),/shifts/);
  assert.equal(v.s.running,false);
});
