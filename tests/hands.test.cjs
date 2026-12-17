const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const vm=require('node:vm');
const {resolve}=require('node:path');
const cwd=resolve(__dirname,'..');
execFileSync(process.execPath,['pages/build.mjs'],{cwd});
const html=readFileSync(resolve(cwd,'site/index.html'),'utf8');
const sandbox={module:{},structuredClone};
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],sandbox);
const M=vm.runInNewContext(readFileSync(resolve(cwd,'chapter/model.js'),'utf8')+'\ncreateChapter(module.exports)',sandbox);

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
