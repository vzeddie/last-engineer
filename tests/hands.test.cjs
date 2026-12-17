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
  assert.throws(()=>v.turn('engine','cover',0),/isolate/);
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

test('purifier repair needs the collar, local storage, workshop measurements and correct polarity',()=>{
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
  assert.throws(()=>v.lift('purifier','water'),/collar/);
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
