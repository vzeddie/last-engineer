const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {existsSync,readFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {resolve}=require('node:path');
const cwd=resolve(__dirname,'..');
execFileSync(process.execPath,['pages/build.mjs'],{cwd});
const html=readFileSync(resolve(cwd,'site/index.html'),'utf8');

async function open(t,mobile=false,opening=false) {
  const browser=await chromium.launch({executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined});
  const p=await browser.newPage({viewport:mobile?{width:360,height:760}:{width:1280,height:900},hasTouch:mobile,isMobile:mobile,
    reducedMotion:mobile?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  t.after(async()=>{await browser.close();assert.deepEqual(errors,[]);});
  p.setDefaultTimeout(8000);
  await p.route('http://ship.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await p.goto('http://ship.test/');
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('meridian.hands.v1')));
  const click=sel=>p.locator(sel).first()[mobile?'tap':'click']();
  if(!opening) await click('#skipWatch');
  const act=a=>click('[data-action="'+a+'"]');
  const point=async sel=>{
    const target=p.locator(sel).first();
    await target.scrollIntoViewIfNeeded();
    const {x,y,width,height}=await target.boundingBox();
    return {x:x+width/2,y:y+height/2};
  };
  const cdp=await p.context().newCDPSession(p);
  async function hold(sel,early=false) {
    const pt=await point(sel);
    if(mobile) await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
    else {await p.mouse.move(pt.x,pt.y);await p.mouse.down();}
    await p.waitForSelector(sel+'.turning');
    if(!early) await p.waitForSelector(sel+'.turning',{state:'detached'});
    if(mobile) await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await p.mouse.up();
  }
  const screws=async(group,n)=>{
    for(let i=0;i<n;i++) await hold('[data-turn="'+group+':'+i+'"]');
  };
  const drag=async(a,b)=>p.locator(a).first().dragTo(p.locator(b).first());
  return {p,click,act,state,hold,screws,drag,cdp};
}
const turn='[data-turn="cover:0"]', tray='.bin[data-drop=tray]', pouch='.bin[data-drop=pouch]';
const plug=id=>'[data-piece='+id+'][data-end=to]';

// Project the two painted Phillips recesses in interior.webp through the
// actual lid crop. A successful click alone would miss doubled screw heads.
async function checkPumpLid(p) {
  const offsets=await p.locator('.pump .lid').evaluate(lid=>{
    const style=getComputedStyle(lid,'::before');
    const [sx,sy]=style.backgroundSize.split(' ').map(v=>parseFloat(v)/100);
    const [x,y]=style.backgroundPosition.split(' ').map(v=>parseFloat(v)/100);
    const plate=lid.getBoundingClientRect();
    return [[997,580],[1302,395]].map(([a,b],i)=>{
      const head=lid.querySelector('[data-turn="cover:'+i+'"] i').getBoundingClientRect();
      const dx=(head.x+head.width/2-plate.x)/plate.width-(a/1672*sx+x*(1-sx));
      const dy=(head.y+head.height/2-plate.y)/plate.height-(b/941*sy+y*(1-sy));
      return Math.hypot(dx*720,dy*380);
    });
  });
  assert.ok(offsets.every(n=>n<2),'Pump lid screw offsets in plate units: '+offsets);
}

test('a complete hands-on voyage by mouse, with real holds, plug pulls, tray, workshop and reassembly',async t=>{
  const {p,click,act,state,screws,drag}=await open(t);
  await click('[data-obj=engine]');
  // Decode the actual embedded artwork, including the independent lid layer.
  const texture=async (selector,pseudo=null)=>p.locator(selector).evaluate(async (node,pseudo)=>{
    const url=getComputedStyle(node,pseudo).backgroundImage;
    if(!url.startsWith('url("data:image/webp;base64,')) return false;
    const image=new Image();
    image.src=url.slice(5,-2);
    await image.decode();
    return image.naturalWidth>0;
  },pseudo);
  assert.ok(await texture('.engine .lid','::before'));
  await click(turn);
  assert.match(await p.innerText('#cue'),/screwdriver/);
  await act('driver:ph2');
  await screws('cover',4);
  await click('.hatch');
  assert.ok(await texture('.plate.engine'));
  await click('[data-module=pump]');
  await click('[data-module=reg]');
  assert.match(await p.innerText('#lessonBody'),/Green light/);
  await click('[data-module=filter]');
  assert.match(await p.innerText('#lessonBody'),/filter bowl/);
  await click('[data-module=pump]');
  await act('pin:pump');
  await act('pump');
  await checkPumpLid(p);
  await screws('cover',2);
  await click('.hatch');
  assert.ok(await texture('.plate.pump'));
  assert.ok(await texture('.installed .motorSprite.old'));
  await drag('.installed',tray);
  assert.match(await p.innerText('#cue'),/tugging/);
  await drag(plug('ep'),tray);
  assert.match(await p.innerText('#cue'),/Arc/);
  await p.reload();
  assert.ok(await p.isVisible('[data-power=tripped]'));
  await act('resetBreaker');
  assert.ok(await p.isVisible('[data-power=isolated]'));
  await click(plug('en'));
  assert.equal((await state()).edges.ep.to,null);
  await screws('mount',2);
  await drag('.installed',tray);
  assert.equal((await state()).parts.old.loc,'tray:pump');
  await p.reload();
  assert.equal(await p.locator('#plate .motorSprite').count(),0);
  await act('back');
  assert.ok(await p.isVisible('.pumpPreview'));
  await act('back');
  await click('[data-room=Quarters]');
  await click('[data-obj=fan]');
  assert.ok(await texture('.fan .lid','::before'));
  assert.ok(await texture('.behindGuard .motorSprite.air'));
  assert.equal(await p.locator('#plate [data-piece=air], #plate .plug').count(),0);
  assert.equal(await p.locator('[data-piece=old]').count(),0);
  await act('isolate');
  await screws('cover',2);
  const guard=await p.locator('.hatch').boundingBox();
  await p.mouse.move(guard.x+guard.width/2,guard.y+guard.height/2);
  await p.mouse.down();
  await p.mouse.move(guard.x,guard.y);
  assert.ok(await p.locator('.lid').evaluate(el=>!!el.style.translate));
  await p.mouse.up();
  assert.ok(await texture('.fan .installed .motorSprite.air'));
  await click(plug('ap'));
  await click(plug('an'));
  await screws('mount',2);
  await drag('.installed',pouch);
  assert.equal((await state()).parts.air.loc,'pouch');
  await act('back');
  await click('[data-room=Workshop]');
  await click('[data-obj=bench]');
  await drag('[data-piece=air]','#fixture');
  assert.equal(await p.locator('[data-piece=air]').count(),1);
  assert.doesNotMatch(await p.innerText('#context'),/2400/);
  await act('assess');
  assert.match(await p.innerText('#context'),/2400/);
  await act('lab:measure');
  assert.equal(await p.innerText('.gauging output'),'5.00 mm');
  await act('lab:return');
  await drag('[data-action="lab:red"]','#fixture');
  await act('lab:black');
  await act('lab:dial');
  await act('lab:pulse');
  assert.match(await p.innerText('#cue'),/2400/);
  await drag('[data-piece=air]',pouch);
  await act('back');
  await click('[data-room=Engineering]');
  await click('[data-obj=engine]');
  await click('[data-module=pump]');
  await click('[data-module=pump]');
  await drag('[data-piece=air]','[data-drop=mount]');
  assert.ok(await texture('.installed .motorSprite.air'));
  await drag(plug('ep'),'[data-drop="to:plus"]');
  await click(plug('en'));
  await click('[data-drop="to:minus"]');
  assert.equal((await state()).edges.ep.to,'air');
  assert.match(await p.innerText('#lessonBody'),/test/i);
  await act('pulse');
  assert.match(await p.innerText('#cue'),/Flow steady/);
  assert.match(await p.innerText('#lessonBody'),/bolt/i);
  assert.equal((await state()).parts.air.bolts,0);
  await screws('mount',2);
  assert.match(await p.innerText('#lessonBody'),/both covers/);
  await act('close');
  await screws('cover',2);
  await act('back');
  await act('close');
  await screws('cover',4);
  await act('isolate');
  await act('start');
  assert.equal((await state()).running,true);
  await act('voyage');
  await act('port:shop');
  await act('buy:voltmeter');
  assert.equal((await state()).credits,160);
  assert.equal(await p.evaluate(()=>localStorage.getItem('meridian06')),null);
});

test('touch voyage with a collar, early release, sound settings and keyboard tightening',async t=>{
  const {p,click,act,state,hold,screws}=await open(t,true);
  await click('[data-obj=engine]');
  assert.equal((await state()).facts[0].id,'engine');
  await act('isolate');
  await act('driver:ph2');
  await p.evaluate(()=>{
    window.strikes=0;
    const play=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args) {
      window.strikes++;
      return play.apply(this,args);
    };
  });
  const before=await state();
  await hold(turn,true);
  await p.waitForTimeout(650);
  assert.deepEqual(await state(),before);
  assert.ok(await p.evaluate(()=>window.strikes>0));
  await p.getByRole('button',{name:'Menu',exact:true}).tap();
  await click('#engineerPrefs');
  await click('#audioOn');
  await click('#settingsClose');
  const mutedAt=await p.evaluate(()=>window.strikes);
  await screws('cover',4);
  await click('.hatch');
  await click('[data-module=pump]');
  await click('[data-module=pump]');
  await checkPumpLid(p);
  await screws('cover',2);
  await click('.hatch');
  await click(plug('ep'));
  await click(plug('en'));
  await screws('mount',2);
  await click('.installed');
  await click(tray+' button');
  assert.equal((await state()).parts.old.loc,'tray:pump');
  await click('[data-piece=old]');
  await click(pouch+' button');
  assert.equal((await state()).parts.old.loc,'pouch');
  await act('close');
  await p.locator(turn).press('Space',{delay:680});
  assert.deepEqual((await state()).covers.pump.screws,[true,false]);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await hold(turn);
  await click('.hatch');
  await act('back');
  await act('back');
  await click('[data-room=Galley]');
  await click('[data-obj=purifier]');
  await act('isolate');
  await screws('cover',2);
  await click('.hatch');
  assert.match(await p.innerText('.stamp'),/4 ↔ 5 mm/);
  await click('[data-piece=collar]');
  await click(pouch+' button');
  assert.equal((await state()).parts.collar.loc,'pouch');
  assert.equal((await state()).parts.water.loc,'purifier');
  await act('back');
  await click('[data-obj=fridge]');
  assert.ok(await p.locator('.fridge .lid').evaluate(el=>
    getComputedStyle(el,'::before').backgroundImage.startsWith('url("data:image/webp')));
  await screws('cover',4);
  await click('.hatch');
  assert.ok(await p.isVisible('.fridge .installed .motorSprite.cold'));
  const feet=await p.locator('.fridge [data-turn^="mount:"]').evaluateAll(nodes=>
    nodes.map(n=>n.getBoundingClientRect().left));
  assert.ok(feet[0]<feet[1]);
  await click(plug('cn'));
  await click(plug('cp'));
  await screws('mount',2);
  await click('.installed');
  await click(pouch+' button');
  assert.equal((await state()).parts.cold.loc,'pouch');
  assert.ok(await p.isVisible('.fridge .vacant'));
  assert.ok(await p.isVisible(pouch+' .motorSprite.cold'));
  assert.ok(await p.isVisible('[data-power=live]'));
  await act('back');
  await click('[data-room=Engineering]');
  await click('[data-obj=engine]');
  await click('[data-module=pump]');
  await click('[data-module=pump]');
  await click('[data-piece=cold]');
  await click('[data-drop=mount]');
  await click('[data-piece=collar]');
  await click('[data-drop=shaft]');
  await screws('mount',2);
  await click(plug('ep'));
  await click('[data-drop="to:plus"]');
  await click(plug('en'));
  await click('[data-drop="to:minus"]');
  await act('pulse');
  assert.match(await p.innerText('#cue'),/Flow steady/);
  await act('close');
  await screws('cover',2);
  await act('back');
  await act('close');
  await screws('cover',4);
  await act('isolate');
  await act('start');
  assert.equal((await state()).running,true);
  assert.match(await p.innerText('#milestone'),/tank empty.*meal/);
  await act('voyage');
  assert.equal((await state()).credits,240);
  assert.equal((await state()).stores.water,0);
  assert.match(await p.innerText('#cue'),/last meal spoiled/);
  assert.equal(await p.evaluate(()=>window.strikes),mutedAt);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});

test('starter clues and personal notes survive reload without changing the classic save',async t=>{
  const {p,click,act,state}=await open(t);
  await p.evaluate(()=>localStorage.setItem('meridian06','untouched'));
  await click('[data-obj=engine]');
  assert.ok(await p.locator('.loops .ph2 i').isVisible());
  await act('roll');
  assert.ok(await p.locator('#storage').isHidden());
  await act('roll');
  await act('driver:ph2');
  assert.ok(await p.locator('#tools .inHand').isVisible());
  assert.equal(await p.locator('.loops .ph2').count(),0);
  await act('driver:ph2');
  await act('sheet');
  assert.ok(await p.locator('#context').isHidden());
  await act('sheet');
  assert.ok(await p.locator('#context .sketch').isVisible());
  await act('start');
  assert.match(await p.innerText('#lessonBody'),/click, then silence/);
  const time=(await state()).time;
  await p.selectOption('#category','Structural');
  assert.doesNotMatch(await p.innerText('#context table'),/Starter/);
  await click('#notebook');
  await p.fill('#notes','Check filter');
  await click('#addNote');
  await p.fill('#noteTitle','Tools');
  await p.fill('#notes','One Phillips');
  await p.reload();
  await click('#notebook');
  assert.equal(await p.inputValue('#notes'),'One Phillips');
  await p.selectOption('#noteList','0');
  assert.equal(await p.inputValue('#notes'),'Check filter');
  assert.equal((await state()).time,time);
  assert.equal(await p.evaluate(()=>localStorage.getItem('meridian06')),'untouched');
});

// Chapter One by the cabin fan, played on the model, leaves a docked save to start from.
function dockedSave() {
  const {model:M}=require('./chapter-fixture.cjs')(html);
  let s=M.fresh();
  const d=(type,host,o={})=>{s=M.execute(s,{type,host,...o}).state;};
  const all=(h,g)=>M.hardware[h][g].forEach((_,index)=>d('turn',h,{group:g,index,driver:'ph2'}));
  const open=h=>{if(h!=='pump') d('isolate',h); all(h,'cover'); d('open',h);};
  const unplug=(h,id)=>d('end',h,{id,end:'to',port:null});
  open('engine'); open('pump'); unplug('pump','ep'); unplug('pump','en'); all('pump','mount'); d('lift','pump',{id:'old'});
  d('travel',null,{room:'Quarters'}); open('fan'); unplug('fan','ap'); unplug('fan','an'); all('fan','mount');
  d('lift','fan',{id:'air',dest:'pouch'}); d('travel',null,{room:'Workshop'}); d('travel',null,{room:'Engineering'});
  d('install','pump',{id:'air'}); all('pump','mount');
  d('end','pump',{id:'ep',end:'to',port:'plus'}); d('end','pump',{id:'en',end:'to',port:'minus'});
  d('close','pump'); all('pump','cover'); d('close','engine'); all('engine','cover'); d('isolate','engine');
  d('start'); d('voyage');
  return JSON.stringify(s);
}

test('chapter two: buy the meter, take the contract, find the lossy lead under a pulse, reload with probes on',async t=>{
  const {p,click,act,state,screws}=await open(t);
  await p.evaluate(save=>localStorage.setItem('meridian.hands.v1',save),dockedSave());
  await p.reload();
  assert.match(await p.innerText('#milestone'),/Fridge running/);
  await act('port:shop');
  await act('buy:voltmeter');
  await click('#portTabs [data-action="port:jobs"]');
  await act('depart:seed');
  assert.match(await p.innerText('#chapterTag'),/COLD CHAIN/);
  assert.match(await p.innerText('#clock'),/Crate cold/);
  assert.match(await p.innerText('#lessonBody'),/wear out overnight/);
  await click('[data-obj=engine]');
  await act('isolate');
  await act('driver:ph2');
  await screws('cover',4);
  await click('.hatch');
  await click('[data-module=pump]');
  assert.match(await p.innerText('#cue'),/No scorching/);
  await act('pump');
  await screws('cover',2);
  await click('.hatch');
  await act('driver:voltmeter');
  await click('.plug.seated[data-piece=en][data-end=from]');
  assert.equal(await p.locator('.probe.red').count(),1);
  await click('.plug.seated[data-piece=en][data-end=to]');
  assert.match(await p.innerText('#cue'),/0\.00 V · no load/);
  await act('pulse');
  assert.match(await p.innerText('#cue'),/warm plastic.*3\.\d\d V/);
  assert.match(await p.innerText('#lessonBody'),/resistor, not a wire/);
  await p.reload();
  assert.equal(await p.locator('.probe').count(),2);
  assert.match(await p.innerText('#context'),/Meter bus − → motor − · pulse/);
  assert.equal((await state()).cargo.warm,0);
});


test('screw backs out in strokes and seats in reverse',async t=>{
  const {p,click,act}=await open(t);
  await click('[data-obj=engine]');
  await act('driver:ph2');
  const motion=()=>p.locator(turn).evaluate(el=>{
    const animation=el.getAnimations().find(a=>a.animationName==='ratchet');
    return animation.effect.getTiming().direction;
  });
  await p.locator(turn).focus();
  await p.keyboard.down('Space');
  assert.equal(await motion(),'normal');
  await p.waitForSelector(turn+'.free');
  await p.keyboard.up('Space');
  await p.keyboard.down('Space');
  assert.equal(await motion(),'reverse');
  await p.waitForSelector(turn+'.tight');
  await p.keyboard.up('Space');
});


test('phone salvage leaves the purifier empty and the blue motor in the pouch',async t=>{
  const {p,click,act,state,screws}=await open(t,true);
  await click('[data-room=Galley]');
  await click('[data-obj=purifier]');
  await act('driver:ph2');
  await act('isolate');
  await screws('cover',2);
  await click('.hatch');
  assert.ok(await p.isVisible('.purifier .installed .motorSprite.water'));
  await click('.installed');
  assert.match(await p.innerText('#cue'),/2 plugs.*2 mounting screws.*shaft adapter/);
  assert.equal(await p.locator('#plate .retaining').count(),5);
  assert.equal(await p.locator('#storage .possible').count(),0);
  await click(plug('wn'));
  await click(plug('wp'));
  await click('[data-piece=collar]');
  await click(tray+' button');
  await screws('mount',2);
  await click('.installed');
  await click(pouch+' button');
  assert.equal((await state()).parts.water.loc,'pouch');
  await p.reload();
  assert.ok(await p.isVisible('.purifier .vacant'));
  assert.ok(await p.isVisible(pouch+' .motorSprite.water'));
  assert.ok(await p.isVisible(tray+' [data-piece=collar]'));
});


test('touch bench measures across each shaft and protects the motor during a test',async t=>{
  const {p,act,state}=await open(t,true);
  await p.click('[data-obj=engine]');
  const key='meridian.hands.v1';
  for(const [id,mm] of [['air',5],['water',4],['cold',4],['old',5]]) {
    await p.evaluate(({key,id})=>{
      const s=JSON.parse(localStorage[key]);
      s.focus='bench';
      s.room='Workshop';
      s.parts[id].loc='bench tray';
      localStorage[key]=JSON.stringify(s);
    },{key,id});
    // Select only this specimen in each isolated visual fixture.
    await p.reload();
    await act('lab:measure');
    assert.equal(await p.innerText('.gauging output'),mm.toFixed(2)+' mm');
    const [top,bottom,shaft,beam,upper,lower]=await Promise.all(
      ['fixedJaw','movingJaw','gaugeShaft','beam','insideFixed','insideMoving'].map(c=>p.locator('.'+c).evaluate(el=>{
        // Ignore the decorative stroke when measuring the two contact faces.
        const {x,y,width,height}=el.getBoundingClientRect();
        return {x,y,width,height};
      })));
    assert.ok(Math.abs(top.y+top.height-shaft.y)<0.1);
    assert.ok(Math.abs(bottom.y-shaft.y-shaft.height)<0.1);
    assert.ok(shaft.x+shaft.width>top.x && shaft.x+shaft.width>bottom.x);
    assert.ok(shaft.x+shaft.width<beam.x);
    assert.ok(Math.abs(upper.y-shaft.y)<0.1);
    assert.ok(Math.abs(lower.y+lower.height-shaft.y-shaft.height)<0.1);
    assert.ok(upper.y+upper.height<lower.y);
    assert.ok(Math.abs(shaft.height/(await p.locator('.caliper').boundingBox()).height*941-12*mm)<0.1);
    await act('lab:return');
    const before=(await state()).time;
    await act('lab:pulse');
    assert.equal((await state()).time,before);
    await act('lab:red');
    await act('lab:black');
    await act('lab:dial');
    await act('lab:dial');
    await act('lab:pulse');
    assert.match(await p.innerText('#cue'),id==='old'?/No rotation/:id==='cold'?/4200/:/overvoltage/);
    assert.equal(await p.locator('#fixture.testing').count(),id==='cold'?1:0);
    await act('pack:'+id);
  }
});

test('pinching over a machine and panning never open it or spend time',async t=>{
  const {p,click,act,state,cdp}=await open(t,true);
  const deck=p.locator('.pixelRoom');
  const box=await deck.boundingBox();
  const engine=await p.locator('[data-obj=engine]').boundingBox();
  const x=engine.x+engine.width/2,y=engine.y+engine.height/2;
  const touch=(type,...xs)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:xs.map((x,id)=>({x,y,id}))
  });
  const before=await state();
  await touch('touchStart',x-16,x+16);
  await touch('touchMove',x-32,x+32);
  await touch('touchEnd');
  const enlarged=await deck.boundingBox();
  assert.ok(Math.abs(enlarged.width-2*box.width)<2);
  await touch('touchStart',x);
  await touch('touchMove',x+36);
  await touch('touchEnd');
  const moved=await deck.boundingBox();
  assert.ok(Math.abs(moved.x-enlarged.x-36)<2);
  assert.deepEqual(await state(),before);
  await click('[data-obj=engine]');
  await act('back');
  assert.deepEqual(await deck.boundingBox(),moved);
  await click('#roomZoom');
  assert.ok((await deck.boundingBox()).width<=360);
  await click('#roomZoom');
  assert.deepEqual(await deck.boundingBox(),box);
  await click('[data-obj=engine]');
  assert.ok(await p.isVisible('#plate.engine'));
});

for(const mobile of [true,false]) test('galley espresso by '+(mobile?'touch':'mouse and keyboard')+' from teardown to hot coffee',async t=>{
  const {p,click,act,state,screws,drag}=await open(t,mobile);
  await click('[data-room=Galley]');
  await click('[data-obj=coffee]');
  assert.equal(await p.locator('#plate .moduleSeat').count(),0);
  await act('brew');
  assert.match(await p.innerText('#cue'),/espresso/);
  await act('isolate');
  await act('driver:ph2');
  if(mobile) await screws('cover',2);
  else for(const i of [0,1]) {
    await p.focus('[data-turn="cover:'+i+'"]');
    await p.keyboard.down('Space');
    await p.waitForSelector('.turning');
    await p.waitForSelector('.turning',{state:'detached'});
    await p.keyboard.up('Space');
  }
  await click('.hatch');
  assert.equal(await p.locator('.moduleSeat').count(),4);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(mobile) assert.ok(await p.locator('#plate .catch,#plate .moduleSeat').evaluateAll(els=>
    els.every(el=>el.offsetHeight>=44 && el.offsetWidth>=44)));
  const part=id=>'[data-piece="'+id+'"]';
  const seat=id=>'[data-drop="seat:'+id+'"]';
  const choose=sel=>mobile?click(sel):p.press(sel,'Enter');
  await choose(part('solenoid'));
  assert.equal(await p.locator('.retaining').count(),3);
  if(mobile) {
    await click(part('tube'));
    await click(pouch+' .binLabel');
  } else await drag(part('tube'),pouch);
  assert.equal((await state()).parts.tube.loc,'pouch');
  for(const key of ['pumpPlug','pumpClip','heatPlug','heatClip']) await choose('[data-action="latch:'+key+'"]');
  for(const id of ['coil','solenoid','cutoff']) {
    await choose(part(id));
    await choose(tray+' .binLabel');
    assert.equal((await state()).parts[id].loc,'tray:coffee');
  }
  await p.reload();
  assert.equal(await p.locator('#plate .moduleSeat.vacant').count(),4);
  for(const [id,key] of [['solenoid','pump'],['coil','heater'],['tube','line'],['cutoff','fuse']]) {
    await choose(part(id));
    await choose(seat(key));
    assert.equal((await state()).parts[id].loc,'coffee');
  }
  for(const key of ['pumpPlug','pumpClip','heatPlug','heatClip']) await choose('[data-action="latch:'+key+'"]');
  await act('close');
  await screws('cover',2);
  await act('isolate');
  await act('brew');
  assert.match(await p.innerText('#cue'),/espresso/);
});

test('deck fills the viewport, fits the whole route on demand and keeps the notebook tucked away',async t=>{
  const {p,click,state}=await open(t);
  const before=await state();
  for(const [width,height] of [[1920,1080],[820,1180],[360,760],[740,360]]) {
    await p.setViewportSize({width,height});
    await p.waitForFunction(()=>document.querySelector('#scene').clientHeight===innerHeight);
    assert.deepEqual(await p.locator('#scene').boundingBox(),{x:0,y:0,width,height});
    // Measure the art as well as its container. A full-size star field
    // around a thumbnail of the deck would pass the scene check alone.
    const artwork=await p.locator('.pixelRoom').boundingBox();
    assert.ok(artwork.width>=width*.95 || artwork.height>=height*.95);
    assert.ok(await p.locator('#log').isHidden());
    assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight===innerHeight));
    await click('#roomZoom');
    const deck=await p.locator('.pixelRoom').boundingBox();
    assert.ok(deck.x>=-1 && deck.y>=-1 && deck.x+deck.width<=width+1 && deck.y+deck.height<=height+1);
    await click('#roomZoom');
  }
  await click('#notebook');
  assert.ok(await p.locator('#log').isVisible());
  assert.ok(await p.locator('#log').evaluate(el=>el.getAnimations().length>0));
  await p.keyboard.press('Escape');
  assert.deepEqual(await state(),before);
});

test('interaction help lists only exposed equipment and preserves the label preference',async t=>{
  const {p,click,act,screws,state}=await open(t,true);
  const menu=()=>p.getByRole('button',{name:'Menu',exact:true}).tap();
  const engine=p.getByRole('button',{name:'Main engine',exact:true});
  assert.equal(await engine.locator('span').evaluate(el=>getComputedStyle(el).opacity),'0');
  await menu();
  await click('#interactions summary');
  assert.deepEqual((await p.innerText('#itemList')).split('\n'),['Main engine','Walk to Workshop','Walk to Galley']);
  await click('#shipMenu [data-close]');
  await click('[data-room=Galley]');
  await click('[data-obj=coffee]');
  await menu();
  assert.match(await p.innerText('#itemList'),/Lift front/);
  assert.doesNotMatch(await p.innerText('#itemList'),/clip|plug|fuse/i);
  await click('#shipMenu [data-close]');
  await act('isolate');
  await act('driver:ph2');
  await screws('cover',2);
  await click('.hatch');
  assert.equal(await p.locator('.catch span:visible').count(),0);
  const before=await state();
  await menu();
  assert.match(await p.innerText('#itemList'),/Pump clip/);
  await click('#showHints');
  await click('#shipMenu [data-close]');
  assert.equal(await p.locator('.catch span:visible').count(),4);
  assert.deepEqual(await state(),before);
  await p.reload();
  assert.equal(await p.locator('.catch span:visible').count(),4);
  await menu();
  await click('#showHints');
  await click('#shipMenu [data-close]');
  await act('latch:pumpPlug');
  assert.equal((await state()).latches.coffee.pumpPlug,false);
});

test('wheel zoom and a mouse drag over a dark room leave the voyage alone',async t=>{
  const {p,state,click}=await open(t);
  const before=await state();
  const deck=p.locator('.pixelRoom');
  const box=await deck.boundingBox();
  const x=box.x+box.width*.77,y=box.y+box.height*.5;
  await p.mouse.move(x,y);
  await p.mouse.wheel(0,-180);
  await p.waitForFunction(width=>document.querySelector('.pixelRoom').getBoundingClientRect().width>width,box.width);
  const zoomed=await deck.boundingBox();
  await p.mouse.down();
  await p.mouse.move(x-30,y,{steps:4});
  await p.mouse.up();
  assert.ok(Math.abs((await deck.boundingBox()).x-zoomed.x+30)<2);
  assert.deepEqual(await state(),before);
  await p.mouse.click(x-30,y);
  await p.waitForSelector('[data-obj=coffee]');
  assert.equal((await state()).room,'Galley');
  await p.emulateMedia({reducedMotion:'reduce'});
  await click('#notebook');
  assert.equal(await p.locator('#log').evaluate(el=>el.getAnimations().length),0);
});

test('highlight is temporary and follows the actual equipment after a move',async t=>{
  const {p,click,act,state}=await open(t,true);
  const highlight=p.locator('#highlight');
  const outlines=p.locator('.outlines');
  const before=await state();
  assert.ok(await outlines.isHidden());
  assert.equal(await highlight.getAttribute('aria-pressed'),'false');
  await click('#highlight');
  assert.equal(await highlight.getAttribute('aria-pressed'),'true');
  assert.deepEqual(await outlines.boundingBox(),await p.locator('.pixelRoom canvas').boundingBox());
  assert.equal(await p.locator('.machine[data-obj] span').evaluate(el=>getComputedStyle(el).opacity),'1');
  assert.deepEqual(await state(),before);
  await click('[data-room=Galley]');
  assert.equal(await highlight.getAttribute('aria-pressed'),'false');
  await click('#highlight');
  assert.equal(await outlines.locator('path').count(),5); // three appliances and two doors
  await click('[data-obj=purifier]');
  assert.ok(await highlight.isHidden());
  await act('move');
  assert.equal((await state()).room,'Workshop');
  await click('#highlight');
  assert.equal(await p.locator('.machine[data-obj]').count(),3);
  assert.equal(await outlines.locator('path').count(),6); // three machines, two exits and the shortcut panel
  await click('.doorControl');
  assert.match(await p.innerText('#context'),/Pneumatic door/);
  await act('dismiss');
  await click('[data-obj=purifier]');
  await act('back');
  await click('[data-room=Galley]');
  assert.equal(await p.locator('[data-obj=purifier]').count(),0);
  await p.keyboard.press('h');
  assert.equal(await outlines.locator('path').count(),4); // both doors remain after moving the purifier
  assert.equal(await highlight.getAttribute('aria-pressed'),'true');
  await click('#highlight');
  assert.equal(await highlight.getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>localStorage.getItem('meridian.hands.hints')),null);
});

test('screw friction stops on release and the finishing sound follows the turn',async t=>{
  const {p,act,click,hold}=await open(t);
  await click('[data-obj=engine]');
  await act('driver:ph2');
  await p.evaluate(()=>{
    window.driverSounds=[];
    const proto=AudioBufferSourceNode.prototype,play=proto.start,stop=proto.stop;
    proto.start=function(...args) {
      const samples=this.buffer.getChannelData(0);
      let peak=0;
      for(const x of samples) peak=Math.max(peak,Math.abs(x));
      window.driverSounds.push(this.record={duration:this.buffer.duration,peak});
      return play.apply(this,args);
    };
    proto.stop=function(...args) {
      this.record.stopped=true;
      return stop.apply(this,args);
    };
  });
  await hold(turn,true);
  await p.waitForTimeout(600);
  const sounds=()=>p.evaluate(()=>window.driverSounds);
  const cancelled=await sounds();
  assert.equal(cancelled.length,1);
  assert.ok(cancelled[0].stopped);
  await hold(turn);
  await hold(turn);
  const [,loosen,free,tighten,seated]=await sounds();
  assert.ok(loosen.duration>.5 && tighten.duration>.5);
  assert.ok(free.duration<.2 && seated.duration<.2 && free.duration!==seated.duration);
  assert.ok((await sounds()).every(({peak})=>peak>.005 && peak<.17));
});

test('Quarters has a working Workshop exit on the left and Galley exit on the right',async t=>{
  const {p,click,act,state}=await open(t,true);
  await click('[data-room=Quarters]');
  const left=p.locator('[data-exit=Workshop]'),right=p.locator('[data-exit=Galley]');
  assert.equal(await p.locator('[data-exit]').count(),2);
  const bed=await p.locator('[data-obj=bed]').boundingBox();
  const kitchen=await right.boundingBox();
  assert.ok((await left.boundingBox()).x<kitchen.x && kitchen.y+kitchen.height<=bed.y);
  await click('#highlight');
  await click('.doorControl');
  await p.getByText('Latch open',{exact:true}).tap();
  await p.getByText('Salvage into pouch',{exact:true}).tap();
  await act('dismiss');
  const latched=await state();
  assert.ok(latched.doorOpen);
  await left.tap();
  assert.equal((await state()).room,'Workshop');
  assert.equal((await state()).time-latched.time,2);
  await click('[data-room=Quarters]');
  await right.tap();
  assert.equal((await state()).room,'Galley');
  await click('[data-room=Quarters]');
  await click('[data-obj=fan]');
  await act('move');
  await click('[data-room=Quarters]');
  assert.equal(await p.locator('[data-obj=fan]').count(),0);
  assert.equal(await p.locator('[data-exit]').count(),2);
  await click('[data-obj=bed]');
  assert.match(await p.innerText('#context'),/Rest/);
});

test('keyboard travel from Quarters takes the long route when the shortcut is stuck closed',async t=>{
  const {p,click,act,state}=await open(t);
  await click('[data-room=Quarters]');
  await click('.doorControl');
  await p.getByText('Salvage into pouch',{exact:true}).click();
  await act('dismiss');
  const before=await state();
  await p.getByRole('button',{name:'Walk to Workshop'}).press('Enter');
  assert.match(await p.innerText('#cue'),/Quarters → Galley → Engineering → Workshop/);
  await p.waitForSelector('.pixelRoom[data-occupied="Workshop"]:not(.traveling)');
  assert.equal((await state()).time-before.time,6);
});

test('the Galley wall door fits beside the purifier and returns to Engineering by touch',async t=>{
  const {p,state}=await open(t,true);
  const start=await state();
  // Aim at the painted doorway on the far side of the walkway.
  const deck=await p.locator('.pixelRoom canvas').boundingBox();
  await p.touchscreen.tap(deck.x+deck.width*719/1000,deck.y+deck.height*247/588);
  assert.equal((await state()).room,'Galley');
  const exit=p.getByRole('button',{name:'Walk to Engineering'});
  assert.equal(await exit.count(),1);
  const door=await exit.boundingBox();
  const filter=await p.locator('[data-obj=purifier]').boundingBox();
  const fridge=await p.locator('[data-obj=fridge]').boundingBox();
  assert.ok(filter.x+filter.width<=door.x && door.x+door.width<=fridge.x);
  assert.ok(door.width>=44 && door.height>=44);
  await exit.tap();
  const back=await state();
  assert.equal(back.room,'Engineering');
  assert.equal(back.time-start.time,4);
});

test('all eight door directions are reachable by touch, including from the foreground',async t=>{
  const {p,click,state}=await open(t,true);
  const start=await state();
  await p.setViewportSize({width:320,height:720});
  const route=['Workshop','Quarters','Galley','Engineering','Galley','Quarters','Workshop','Engineering'];
  for(const [i,room] of route.entries()) {
    await click('#highlight');
    const exits=p.locator('[data-exit]');
    assert.equal(await exits.count(),2);
    const exit=p.getByRole('button',{name:'Walk to '+room});
    const box=await exit.boundingBox();
    assert.ok(box.width>=44 && box.x>=0 && box.x+box.width<=320,room);
    const outline=p.locator('.outlines [data-destination="'+room+'"]');
    const bounds=await outline.boundingBox();
    assert.ok(Math.abs(box.x+box.width/2-bounds.x-bounds.width/2)<2,room);
    await p.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
    const result=await state();
    assert.equal(result.room,room);
    assert.equal(result.time-start.time,(i+1)*2);
  }
});

test('Workshop door animates in both directions with keyboard controls',async t=>{
  const {p,state}=await open(t);
  await p.setViewportSize({width:390,height:810});
  for(const destination of ['Workshop','Engineering']) {
    if(destination==='Engineering') await p.locator('#roomZoom').click();
    await p.getByRole('button',{name:'Walk to '+destination}).press('Enter');
    await p.waitForSelector('.pixelRoom.traveling');
    const width=(await p.locator('.pixelRoom').boundingBox()).width;
    if(destination==='Workshop') assert.ok(width>500,'keep the engineer visible at room zoom');
    else assert.ok(width<=390,'respect Whole ship');
    await p.waitForSelector('.pixelRoom[data-occupied="'+destination+'"]:not(.traveling)');
    assert.equal((await state()).room,destination);
    if(destination==='Workshop') {
      for(const id of ['bench','tester']) await p.locator('[data-obj='+id+']').click({trial:true});
      await p.locator('.doorControl').click({trial:true});
    }
  }
});

test('the cabin rotor turns only with power and motion enabled',async t=>{
  const {p,click,act,state}=await open(t);
  await click('[data-room=Quarters]');
  await p.waitForSelector('.pixelRoom[data-occupied=Quarters]:not(.traveling)');
  const samples=()=>p.evaluate(async()=>{
    const ctx=document.querySelector('.pixelRoom canvas').getContext('2d');
    const frames=new Set();
    for(let i=0;i<6;i++) {
      // Sample the blades clear of the nearby reading lamp.
      frames.add(ctx.getImageData(339,401,15,13).data.join(','));
      await new Promise(resolve=>setTimeout(resolve,110));
    }
    return frames.size;
  });
  const before=await state();
  assert.ok(await samples()>1);
  await p.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await samples(),1);
  assert.deepEqual(await state(),before);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await click('[data-obj=fan]');
  await act('isolate');
  await act('back');
  assert.equal(await samples(),1);
});

test('galley stores warn before rest, survive reload and recover after returning the purifier',async t=>{
  const {p,click,act,state}=await open(t,true);
  await click('[data-room=Galley]');
  await click('[data-obj=fridge]');
  await act('isolate');
  await act('back');
  await click('[data-obj=purifier]');
  await act('move');
  await click('[data-room=Quarters]');
  await click('[data-obj=bed]');
  for(let n=0;n<2;n++) await act('rest');
  assert.match(await p.innerText('#context'),/meal/i);
  await act('rest');
  assert.match(await p.innerText('#cue'),/spoil/i);
  await act('dismiss');
  const saved=await state();
  await p.reload();
  await click('#storesToggle');
  assert.match(await p.innerText('#stores'),/2 of 3/);
  assert.match(await p.innerText('#stores'),/Workshop/);
  assert.equal((await state()).time,saved.time);
  assert.ok(await p.locator('#stores').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await p.keyboard.press('Escape');
  await click('[data-room=Workshop]');
  await click('[data-obj=purifier]');
  await act('return');
  assert.equal((await state()).room,'Galley');
  await click('#storesToggle');
  assert.match(await p.innerText('#stores'),/Refilling/);
});

test('the dock can replenish a depleted voyage without rebooting its appliances',async t=>{
  const {p,click,state}=await open(t);
  const save=JSON.parse(dockedSave());
  save.stores={water:0,warm:270};
  save.isolated.fridge=true;
  await p.evaluate(data=>localStorage.setItem('meridian.hands.v1',JSON.stringify(data)),save);
  await p.reload();
  await click('#storesToggle');
  await click('#stores [data-action=resupply]');
  assert.equal((await state()).stores.warm,0);
  assert.ok((await state()).stores.water>0);
  assert.equal((await state()).isolated.fridge,true);
});

test('touch dock handles cargo restrictions, freezer service, projected losses and settlement',async t=>{
  const {p,act,state,click,screws}=await open(t,true);
  await p.evaluate(save=>localStorage.setItem('meridian.hands.v1',save),dockedSave());
  await p.reload();
  await act('port:jobs');
  const medicine=p.locator('[data-action="depart:medicine"]');
  assert.ok(await medicine.isDisabled());
  await click('#portTabs [data-action="port:shop"]');
  await act('buy:freezer');
  assert.equal((await state()).credits,60);
  await click('#port button[value=close]');
  await click('[data-room=Workshop]');
  await click('[data-obj=freezer]');
  await act('isolate');
  await act('driver:ph2');
  await screws('cover',2);
  await click('.hatch');
  assert.ok(await p.locator('[data-piece=ice]').isVisible());
  await act('close');
  await screws('cover',2);
  await act('isolate');
  await act('back');
  await act('port:jobs');
  assert.match(await p.innerText('#port'),/heat/i);
  await medicine.tap();
  assert.match(await p.innerText('#milestone'),/0\/6.*0 cr/);
  await click('#storesToggle');
  assert.match(await p.innerText('#stores'),/Morale/i);
  assert.match(await p.innerText('#stores'),/12 min/);
  await p.keyboard.press('Escape');
  await click('[data-obj=freezer]');
  await act('resetBreaker');
  await act('isolate');
  await act('back');
  assert.match(await p.innerText('#milestone'),/6\/6.*360 cr/);
  await act('voyage');
  await p.reload();
  assert.equal((await state()).credits,420);
  assert.match(await p.innerText('#milestone'),/6\/6.*360 cr/);
  await act('port:shop');
  await act('buy:spareCold');
  assert.equal((await state()).parts.spareCold.loc,'pouch');
  assert.ok(await p.locator('#port').evaluate(el=>el.scrollWidth<=el.clientWidth));
});

test('first watch plays inside Engineering and ends at the same untouched save',async t=>{
  const {p,click,state}=await open(t,false,true);
  const before=await state();
  assert.ok(await p.locator('#watch').isVisible());
  assert.ok(await p.locator('#watchTrack').evaluate(el=>el.paused));
  await click('#beginWatch');
  await p.waitForFunction(()=>document.querySelector('#watchTrack').currentTime>.1);
  const signature=()=>p.locator('#watchRoom').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.reduce((sum,x)=>sum+x,0));
  const first=await signature();
  await p.waitForTimeout(615);
  assert.notEqual(await signature(),first);
  await p.waitForSelector('#watch[data-phase="quiet"]',{timeout:12000});
  assert.match(await p.innerText('#watchThought'),/watch ticking/);
  await p.waitForSelector('#watch',{state:'hidden'});
  assert.deepEqual(await state(),before);
  assert.ok(await p.locator('#watchTrack').evaluate(el=>el.paused));
  await click('[data-obj=engine]');
  assert.equal((await state()).facts[0].id,'engine');
  await p.reload();
  assert.ok(!await p.locator('#watch').isVisible());
  assert.ok(await p.locator('.plate.engine').isVisible());
});

test('first watch supports reduced motion, mute, skip and replay from a saved room',async t=>{
  const {p,click,state}=await open(t,true,true);
  await p.setViewportSize({width:320,height:630});
  assert.ok(await p.locator('#watch').evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight));
  await click('#watchSound');
  await click('#beginWatch');
  assert.equal(await p.locator('#watchTrack').evaluate(el=>el.muted),true);
  const still=()=>p.locator('#watchRoom').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.reduce((sum,x)=>sum+x,0));
  const frame=await still();
  await p.waitForTimeout(360);
  assert.equal(await still(),frame);
  await click('#skipWatch');
  assert.equal((await state()).sound,false);
  await click('[data-room=Galley]');
  await click('[data-obj=fridge]');
  await p.reload();
  const before=await state();
  await p.getByRole('button',{name:'Menu',exact:true}).tap();
  await click('#replayWatch');
  assert.equal(await p.locator('#watchSound').getAttribute('aria-pressed'),'false');
  await click('#beginWatch');
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('#watchTrack').evaluate(el=>el.paused));
  assert.deepEqual(await state(),before);
  assert.ok(await p.locator('.plate.fridge').isVisible());
});

test('thought bubble dismisses one observation, respects tutorial preference and keeps controls reachable',async t=>{
  const {p,click,state}=await open(t);
  const initial=await state();
  const visible=()=>p.isVisible('#guide');
  assert.ok(await visible());
  assert.ok(await p.locator('#lessonBody').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=18));
  await click('#dismissThought');
  assert.ok(!await visible());
  assert.deepEqual(await state(),initial);
  await click('[data-obj=engine]');
  assert.ok(await visible());
  await click('#dismissThought');
  await click('[data-action=sheet]');
  assert.ok(!await visible());
  await click('#guideToggle');
  assert.ok(await visible());
  await click('#guideToggle');
  await p.reload();
  assert.ok(!await visible());
  await p.emulateMedia({reducedMotion:'reduce'});
  await click('#guideToggle');
  await click('#thoughtTopics');
  await p.selectOption('#topics','close');
  assert.match(await p.innerText('#lessonBody'),/test/i);
  await p.selectOption('#topics','auto');
  await click('#thoughtTopics');
  for(const [width,height] of [[320,568],[740,350],[1440,900]]) {
    await p.setViewportSize({width,height});
    assert.ok(await p.locator('#guide').evaluate(el=>el.scrollWidth<=el.clientWidth && el.getAnimations({subtree:true}).length===0));
    assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  }
});
