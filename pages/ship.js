// The room canvases share one deck coordinate space, including the walkways.
const deck = {Engineering:[500,184], Workshop:[230,319], Galley:[770,319], Quarters:[500,454]};
const world = (room,x,y) => [deck[room][0]+x-240, deck[room][1]+y-182];
const midpoint = (a,b) => a.map((n,i)=>(n+b[i])/2);
const shortcut = M.doors.find(d=>d.shortcut);
// A door set into a furnished wall has one shared threshold for both directions.
const wallDoor = (d,art) => art?.wallDoors?.[d.to]?.[d.from];
function doorway(d,art) {
  const wall=wallDoor(d,art);
  return wall?world(d.to,...wall.at):midpoint(deck[d.from],deck[d.to]);
}
const nearDoor = () => [shortcut.from,shortcut.to].includes(s.room);

function navigate(room) {
  if(!command({type:'travel',room})) return;
  u.focus=u.selected=null;
  u.mode='menu';
  const services={purifier:'Water purification is offline.',fridge:'The fridge has stopped cooling.',fan:'It feels rather stuffy in here.'};
  for(const [id,warning] of Object.entries(services)) {
    if(s.room===D[id].room && M.donorOffline(s,id)) say(u.cue+' · '+warning);
  }
  render();
}

function doorPanel() {
  document.querySelector('main').classList.remove('inspecting');
  const panel=$('context');
  panel.classList.remove('hidden');
  const working=M.powered(s);
  const onTray=s.parts.doorLead.loc==='tray:door';
  const status=s.doorOpen?'Open':'Closed';
  const trip=M.route(s,s.room===shortcut.from?shortcut.to:shortcut.from);
  panel.innerHTML='<div class="row spread"><h2>Workshop ↔ Quarters · Pneumatic door</h2>'+
    B('×','dismiss','class="small" aria-label="Close door controls"')+'</div>'+
    '<p>'+status+' · '+(working?'Control lead connected. Removing it leaves the door in its current position.':
      'Controls offline. '+(onTray?'Lead on the door tray.':s.parts.doorLead.loc==='pouch'?'Lead in pouch.':'Retrieve the door control lead to restore power.'))+
    '</p><p>'+trip.join(' → ')+' · '+2*(trip.length-1)+' min</p>';
  const row=document.createElement('div');
  row.className='row';
  function option(label,operation) {
    const b=document.createElement('button');
    b.textContent=label;
    b.onclick=()=>{
      if(command({type:'door',operation})) render();
    };
    row.append(b);
  }
  if(working) {
    option(s.doorOpen?'Close door':'Latch open','cycle');
    option('Salvage control lead','salvage');
    if(M.powerState) option('Salvage into pouch','salvagePack');
  } else if(onTray || s.parts.doorLead.loc==='pouch') {
    if(onTray) option('Pack lead in pouch','pack');
    option('Reconnect lead','restore');
  }
  panel.append(row);
}

function roomItems(room,art) {
  const ids=Object.keys(D).filter(k=>s.parts[k].loc===room);
  const slots=ids.length===1?[[240,209]]:ids.length===2?[[152,213],[328,213]]:
    [[172,150],[307,150],[240,238],[122,206],[360,206]];
  return ids.map((id,i)=>[id,...(art?.fixtures[room][id]||slots[i])]);
}

function drawDoor(ctx,door,opening,art,view) {
  const [x,y]=doorway(door,art);
  const offline=door.shortcut && !M.powered(s);
  const light=offline?'#ff754e':door.shortcut?'#ffd477':'#8fffea';
  ctx.save();
  const wall=wallDoor(door,art);
  if(wall && art.crew) {
    const approach=wall.approach?.[door.from];
    if(approach && actor.room===door.from) {
      art.threshold(ctx,world(door.from,...approach),[x,y]);
    }
    ctx.translate(...world(door.to,0,0));
    ctx.clip(new Path2D(wall.clip));
    ctx.translate(...wall.at);
  } else ctx.translate(x,y);
  ctx.scale(deck[door.from][0]<deck[door.to][0]?1:-1,1);
  if(art?.crew) {
    art.door(ctx,opening,light,wall,view);
    ctx.restore();
    return;
  }
  // Threshold deck plates run between the floor edges.
  for(let i=-26;i<=26;i++) {
    for(let j=-36;j<=36;j++) {
      ctx.fillStyle=Math.abs(i)>23?'#8292a1':j%9===0?'#273a50':'#485d72';
      ctx.fillRect(i+j,Math.round((j-i)/2),1,1);
    }
  }
  // Two sliding leaves in a sloped frame with recessed lights.
  for(let i=-34;i<=34;i++) {
    const base=Math.round(-i/2);
    ctx.fillStyle='#101b2c';
    ctx.fillRect(i,base-64,1,68);
    ctx.fillStyle=Math.abs(i)>28?'#90b1b5':'#4a6177';
    ctx.fillRect(i,base-61,1,Math.abs(i)>27?60:7);
    if(Math.abs(i)<27 && Math.abs(i)>opening*27) {
      ctx.fillStyle=Math.abs(i)<4+opening*27?'#1c2a3c':'#657e8a';
      ctx.fillRect(i,base-52,1,51);
      ctx.fillStyle=light;
      ctx.fillRect(i,base-28,1,3);
    }
    if(Math.abs(i)<12) {
      ctx.fillStyle=light;
      ctx.fillRect(i,base-60,1,4);
    }
  }
  if(door.shortcut) {
    ctx.fillStyle='#172437';ctx.fillRect(-43,-25,19,26);
    ctx.fillStyle=light;ctx.fillRect(-40,-22,13,6);
    ctx.fillStyle='#a3bbc4';ctx.fillRect(-40,-11,13,2);ctx.fillRect(-40,-6,8,2);
  }
  ctx.restore();
}

function deckBackground(ctx) {
  ctx.fillStyle='#0c1525';
  ctx.fillRect(0,0,1000,588);
  for(let i=1;i<420;i++) {
    ctx.fillStyle=i%6?'#48607c':'#ffe4c4';
    ctx.fillRect(i*197%1000,i*i*13%587,i%2+1,1);
  }

}

function place(stage,button,x,y,w,h) {
  button.style.cssText='left:'+((x-w/2)/10)+'%;top:'+((y-h)/5.88)+'%;width:'+w/10+'%;height:'+h/5.88+'%';
  stage.append(button);
}

// Enter through the aisle behind the appliances before approaching the bunk or bench.
function crossing(room, gate, endpoint, progress, approach) {
  const rear=gate[1]<deck[room][1];
  const points=[endpoint];
  if(approach) points.push(world(room,...approach));
  else if(rear) points.push(world(room,240,240),world(room,240,150));
  points.push(gate);
  const distances=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let remaining=progress*distances.reduce((a,b)=>a+b,0);
  for(let i=0;i<distances.length;i++) {
    if(remaining<distances[i]) {
      return points[i].map((v,k)=>v+(points[i+1][k]-v)*remaining/distances[i]);
    }
    remaining-=distances[i];
  }
  return gate;
}

function scene(art) {
  cancelAnimationFrame(animationFrame);
  $('nav').inert=false;
  if(u.focus) return serviceScene();
  const stage=document.createElement('div');
  stage.className='pixelRoom';
  const canvas=document.createElement('canvas');
  canvas.width=1000;
  canvas.height=588;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  stage.append(canvas);
  $('scene').replaceChildren(stage);
  const layers=[];
  for(const [room,[x,y]] of Object.entries(deck)) {
    const surface=document.createElement('canvas');
    surface.width=480;
    surface.height=310;
    const renderer=art?.bays?null:pixelRoom(surface,room);
    const items=roomItems(room,art);
    const draw=t=>{ if(!art?.draw(surface,room,items,t)) renderer.draw(items,t); };
    draw(4);
    layers.push({room,x,y,surface,renderer,draw});
    if(room!==s.room) continue;
    for(const [id,a,b] of items) {
      const [w,h]=art?.fixtures[room][id]?.slice(2) || ({engine:[172,126],bed:[120,72],fridge:[76,108],fan:[62,84],
        purifier:[74,90],bench:[110,92],tester:[74,56]})[id];
      const hit=document.createElement('button');
      hit.className='machine';
      hit.dataset.obj=id;
      hit.dataset.x=a;
      hit.dataset.y=b;
      const tag=document.createElement('span');
      tag.textContent=name(id);
      hit.append(tag);
      place(stage,hit,...world(room,a,b),w,h);
    }
  }
  for(const d of M.doors) {
    const wall=wallDoor(d,art);
    if(!wall || d.to!==s.room) continue;
    const exit=document.createElement('button');
    exit.className='machine exit';
    exit.dataset.exit=d.from;
    exit.setAttribute('aria-label','Walk to '+d.from);
    const label=document.createElement('span');
    label.textContent=d.from;
    exit.append(label);
    exit.onclick=()=>navigate(d.from);
    place(stage,exit,...doorway(d,art),54,110);
  }
  if(nearDoor()) {
    const control=document.createElement('button');
    control.className='doorControl';
    const label=document.createElement('span');
    label.textContent='Door controls';
    control.title='Workshop ↔ Quarters · '+(M.powered(s)?'Powered':'Offline');
    control.append(label);
    control.onclick=()=>{
      u.mode='door';
      u.selected=null;
      render();
    };
    const [x,y]=doorway(shortcut,art);
    const panel=art?.panels[s.room];
    if(panel) place(stage,control,...world(s.room,panel[0],panel[1]),...panel.slice(2));
    else place(stage,control,x,y+12,86,77);
  }
  art?.addOutlines(stage,s.room);
  canvas.onclick=e=>{
    const bounds=canvas.getBoundingClientRect();
    const x=(e.clientX-bounds.left)*1000/bounds.width;
    const y=(e.clientY-bounds.top)*588/bounds.height;
    const target=layers.find(r=>Math.abs(r.x-x)+2*Math.abs(r.y-20-y)<240);
    if(target && target.room!==s.room) navigate(target.room);
  };

  if(!actor || actor.owner!==u) {
    const [x,y]=world(s.room,240,258);
    actor={room:s.room,owner:u,x,y,face:1};
    walk=null;
  }
  const path=M.route({...s,room:actor.room},s.room);
  const start=performance.now();
  const legMs=580;
  let traveling=path.length>1 && !reducedMotion.matches;
  if(path.length>1) {
    walk=null;
    if(!traveling) {
      [actor.x,actor.y]=world(s.room,240,258);
      actor.room=s.room;
    }
  }
  const from=[actor.x,actor.y];
  const background=document.createElement('canvas');
  background.width=1000;
  background.height=588;
  if(!art) deckBackground(background.getContext('2d'));

  const paint=layers[0].renderer?.engineer;
  let last=-1, lastGate=-1;
  function frame(now) {
    const tick=Math.floor(now/85);
    if(last===-1 || (!reducedMotion.matches && last!==tick) || traveling || walk) {
      last=tick;
      let door,opening=0;
      if(traveling) {
        const progress=Math.max(0,now-start)/legMs;
        const leg=Math.min(path.length-2,Math.floor(progress));
        const p=Math.min(1,progress-leg);
        const a=path[leg], b=path[leg+1];
        door=M.doors.find(d=>[a,b].includes(d.from)&&[a,b].includes(d.to));
        if(p>=.28 && lastGate!==leg) {
          lastGate=leg;
          if(!door?.shortcut || !s.doorOpen) art?.hiss();
        }
        actor.room=p<.5?a:b;
        actor.face=deck[b][0]>deck[a][0]?1:-1;
        opening=Math.max(0,Math.min(1,(.42-Math.abs(.5-p))*5));
        const origin=leg?world(a,240,240):from;
        const end=world(b,240,240);
        const gate=doorway(door,art);
        const approach=wallDoor(door,art)?.approach;
        [actor.x,actor.y]=p<.5 ? crossing(a,gate,origin,p*2,approach?.[a])
          : crossing(b,gate,end,(1-p)*2,approach?.[b]);
        if(progress>=path.length-1) traveling=false;
      }
      if(walk) {
        const p=reducedMotion.matches?1:Math.max(0,Math.min(1,(now-walk.at)/walk.duration));
        actor.x=walk.x+(walk.toX-walk.x)*p;
        actor.y=walk.y+(walk.toY-walk.y)*p;
        if(p===1) walk=null;
      }
      stage.dataset.occupied=actor.room;
      stage.classList.toggle('traveling',traveling);
      stage.inert=traveling;
      $('nav').inert=traveling;
      if(art) ctx.clearRect(0,0,1000,588);
      else ctx.drawImage(background,0,0);
      // Only freestanding doors disappear behind the occupied room's wall.
      const inside=art?.bays && !traveling;
      const behind=d=>inside && d.to===actor.room && !wallDoor(d,art);
      const paintDoor=d=>{
        ctx.globalAlpha=inside && d.from!==actor.room && d.to!==actor.room ? .4 : 1;
        const gap=d.shortcut&&s.doorOpen?1:d===door?opening:0;
        const view=gap && wallDoor(d,art) && layers.find(r=>r.room===d.from).surface;
        drawDoor(ctx,d,gap,art,view);
        ctx.globalAlpha=1;
      };
      for(const r of layers) {
        if(inside && r.room===actor.room) {
          for(const d of M.doors) if(behind(d)) paintDoor(d);
        }
        if(r.room===actor.room) r.draw(reducedMotion.matches?4:tick);
        ctx.globalAlpha=r.room===actor.room?1:.37;
        ctx.drawImage(r.surface,r.x-240,r.y-182);
      }
      ctx.globalAlpha=1;
      for(const d of M.doors) if(!behind(d)) paintDoor(d);
      const step=reducedMotion.matches?4:tick;
      if(art?.crew) art.paint(ctx,actor.x,actor.y,step,!!walk||traveling,actor.face);
      else paint(ctx,actor.x,actor.y,step,!!walk||traveling,actor.face);
    }
    animationFrame=requestAnimationFrame(frame);
  }
  if(art && !art.bays) art.ready.then(()=>{
    if(!stage.isConnected) return;
    for(const r of layers) r.draw(4);
    last=-1;
  });
  frame(start);
}
