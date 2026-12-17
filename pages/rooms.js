// Native resolution, two horizontal pixels per step of depth. Coordinates are feet.
function pixelRoom(canvas, room) {
  const ctx = canvas.getContext('2d');
  const ink = '#11192c', steel = '#50718a', light = '#92b1b5', cream = '#ffe3ae';
  const amber = '#ffab54', mint = '#75f2d2', rust = '#99493c', dark = '#24344b';
  const accent = { Engineering:'#ed8545', Galley:'#68c3ae', Quarters:'#cd8293', Workshop:'#eabe55' }[room];
  const rect = (x,y,w,h,c) => {
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function line(x,y,X,Y,c,size=1) {
    const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=n;i++) rect(x+(X-x)*i/n,y+(Y-y)*i/n,size,size,c);
  }
  function oval(x,y,w,h,c) {
    for(let i=-h;i<=h;i++) {
      const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      rect(x-r,y+i,r*2+1,1,c);
    }
  }
  // Anchor a rectangular solid at its nearest bottom corner.
  function block(x,y,a,b,h,top,left,right) {
    for(let i=-a;i<=b;i++) {
      const front=y-Math.floor(Math.abs(i)/2);
      const back=y-(a+b)/2+Math.floor(Math.abs(i+a-b)/2);
      rect(x+i,front-h,1,h,i<0?left:right);
      rect(x+i,back-h,1,front-back+1,top);
      rect(x+i,front-h,1,1,light);
      rect(x+i,front,1,1,ink);
    }
  }
  function pipe(x,y,X,Y) {
    for(const [dy,c] of [[0,ink],[1,rust],[2,amber],[3,'#d77547']]) line(x,y+dy,X,Y+dy,c,2);
  }
  function tank(x,y,r,h,color) {
    oval(x,y,r,4,ink);
    rect(x-r,y-h,2*r,h,ink);
    rect(x-r+1,y-h,r*2-3,h,color);
    rect(x-r+3,y-h,3,h,cream);
    rect(x+r-5,y-h,4,h,'#18283c77');
    for(const offset of [6,h-6]) rect(x-r,y-offset,2*r,3,dark);
    oval(x,y-h,r,4,ink);
    oval(x,y-h,r-1,3,light);
    oval(x,y-h,4,2,dark);
  }
  function grille(x,y,n) {
    for(let i=0;i<n;i++) {
      rect(x,y+i*4,12,2,ink);
      rect(x,y+i*4+2,12,1,steel);
    }
  }

  ctx.fillStyle='#101829';
  ctx.fillRect(0,0,480,310);
  for(let i=0;i<170;i++) rect(i*193%480,(i*i*37+17*i)%310,1+i%2,1,i%3?steel:cream);
  block(240,304,216,216,14,steel,dark,'#192637');
  for(let side of [-1,1]) {
    for(let i=0;i<216;i++) {
      const x=240+side*i, y=75+(i>>1);
      rect(x,y-68,1,70,side<0?'#46627a':'#354a64');
      rect(x,y-70,1,4,light);
      rect(x,y-66,1,4,dark);
      rect(x,y-19,1,7,accent);
      rect(x,y-10,1,10,dark);
      rect(x,y-3,1,2,ink);
      if(i%36<3) rect(x,y-62,1,59,i%36?dark:steel);
      if(i%24<14) rect(x,294-(i>>1),1,6,ink);
      if(i%24<9) rect(x,295-(i>>1),1,2,i%48<10?accent:steel);
    }
    for(const i of [16,112,182]) {
      const x=240+side*i,y=75+(i>>1);
      rect(x-4,y-67,9,68,ink);
      rect(x-3,y-66,6,64,steel);
      rect(x-3,y-66,2,60,light);
      rect(x-4,y-15,9,11,dark);
      rect(x-3,y-12,7,2,accent);
    }
    for(let i=0;i<30;i++) {
      const x=240+side*(128+i),y=81+(i>>1);
      rect(x,y,1,10,ink);
      rect(x,y+2,1,5,'#ffba65');
      rect(x,y+3,1,3,'#fffbd6');
      rect(x,y+10,1,22,'#ffc77916');
    }
  }
  for(let a=0;a<9;a++) for(let b=0;b<9;b++) {
    const x=240+24*(a-b), y=98+12*(a+b);
    block(x,y,24,24,1,[(a+b)%2?'#46596b':'#4b6070','#516574','#455968'][(a*5+b*7)%3],dark,dark);
    line(x-19,y-12,x-3,y-4,'#627780');
    rect(x,y-6,2,1,dark);
    if(a===7 || b===7) {
      const d=a===7?1:-1;
      line(x,y-3,x+20*d,y-13,'#c99453',2);
    }
    if((a===1&&b===5)||(a===5&&b===1)||(a===6&&b===6))
      for(let i=0;i<6;i++) line(x-14+3*i,y-12-i,x+3*i,y-5-i,dark,2);
  }
  // Recessed observation window with a crescent planet.
  for(let i=0;i<80;i++) {
    const x=138+i,y=66-(i>>1);
    const bevel=Math.max(0,6-Math.min(i,79-i));
    rect(x,y+bevel,1,42-2*bevel,ink);
    if(i<4||i>75) continue;
    rect(x,y+4+bevel,1,33-2*bevel,'#182342');
    if(i%7===0) rect(x,y+11+i*13%19,1,1,cream);
    const height=Math.round(Math.sqrt(Math.max(0,44**2-(i-30)**2)))-25;
    if(height>0) {
      rect(x,y+37-height,1,height,'#4a84ad');
      rect(x,y+37-height,1,2,'#a2f1e3');
      if(i%31<19 && height>8) rect(x,y+42-height,1,2,'#76b9ce');
    }
    if(i===39||i===40) rect(x,y,1,41,dark);
  }
  pipe(264,38,345,78);
  pipe(264,47,345,87);
  for(let i=0;i<3;i++) {
    rect(278+i*26,41+i*13,5,20,dark);
    rect(279+i*26,42+i*13,2,17,light);
  }
  for(const x of [50,407]) {
    rect(x,124,23,29,ink);
    rect(x+2,126,19,25,steel);
    grille(x+5,129,4);
    rect(x+5,146,5,2,mint);
  }
  if(room==='Engineering') {
    for(const x of [100,374]) {
      tank(x,161,13,49,rust);
      tank(x+17,170,10,38,steel);
      pipe(x,114,x+18,103);
      pipe(x+18,103,x+18,129);
    }
    pipe(105,167,178,203);
    pipe(374,167,302,203);
    for(let i=0;i<6;i++) line(197+i*13,218+i*4,205+i*13,214+i*4,amber,2);
  } else if(room==='Galley') {
    block(230,135,52,32,22,cream,'#986049',rust);
    for(let i=0;i<4;i++) tank(202+i*12,96+i*5,5,14,i%2?mint:amber);
  } else if(room==='Quarters') {
    block(240,247,62,62,1,'#96586c',rust,rust);
    block(240,241,50,50,1,'#bd7680',rust,rust);
    for(let i=0;i<3;i++) {
      const x=225+i*13;
      rect(x,97,10,10,rust);
      line(x+4,98,x+i*5,87,mint,3);
      line(x+4,99,x+10,91,'#4aab87',3);
    }
  }
  // Amber light pools below the two wall strips.
  for (const x of [95,385]) {
    const glow=ctx.createRadialGradient(x,96,3,x,96,68);
    glow.addColorStop(0,'#ffcb6c55');
    glow.addColorStop(1,'#ff973000');
    rect(x-68,28,136,136,glow);
  }
  const layer=document.createElement('canvas');
  layer.width=480;
  layer.height=310;
  layer.getContext('2d').drawImage(canvas,0,0);

  function appliance(id,x,y,t) {
    const online=D[id].slots && id!=='engine' && !M.donorOffline(s,id);
    const pulse=t%12<9;
    ctx.save();
    ctx.translate(x,y);
    oval(0,-9,id==='engine'?83:40,15,'#0b18267f');
    switch(id) {
      case 'engine':
        block(16,0,102,66,12,steel,dark,ink);
        block(14,-11,92,60,39,light,'#395069','#253950');
        for(let i=0;i<6;i++) {
          const dx=-66+i*13,dy=-55+i*6;
          block(dx,dy,10,46,27,steel,dark,ink);
          line(dx,dy-26,dx+44,dy-48,s.running?mint:'#7899a3',2);
          rect(dx-7,dy-19,4,13,s.running && (t+i)%6<3?mint:steel);
        }
        for(let i=0;i<5;i++) {
          const x=-18+i*9,y=-96+i*4;
          line(x,y,x+22,y-11,dark,3);
          line(x,y,x+22,y-11,steel);
        }
        tank(48,-39,15,55,'#c36c42');
        pipe(-69,-85,-69,-67);
        pipe(-69,-85,4,-49);
        pipe(4,-49,4,-29);
        pipe(4,-29,37,-46);
        for(let i=0;i<6;i++) rect(-68+i*13,-41+i*6,7,3,amber);
        block(17,-16,28,22,25,light,steel,dark);
        rect(-7,-42,17,12,ink);
        for(let i=0;i<3;i++) rect(-5+i*5,-38,3,5,s.running?mint:pulse?'#ff7954':rust);
        grille(21,-40,4);
        break;
      case 'fan':
        block(0,0,22,22,5,light,steel,dark);
        rect(-5,-45,10,37,ink);
        rect(-3,-45,5,37,light);
        oval(0,-52,30,30,ink);
        oval(0,-52,27,27,light);
        oval(0,-52,24,24,dark);
        if(M.children(s,id).some(k=>D[k].kind==='motor')) {
          for(let i=0;i<4;i++) {
            const a=i*Math.PI/2+(online?t*.29:0);
            for(let j=4;j<20;j++) oval(Math.round(Math.cos(a)*j),-52+Math.round(Math.sin(a)*j),2+(j>>3),2+(j>>3),mint);
          }
          oval(0,-52,6,6,amber);
        }
        break;
      case 'bed':
        block(17,0,76,42,16,cream,rust,dark);
        block(17,-16,76,42,8,cream,light,steel);
        block(-39,-45,14,34,6,'#fff7da',cream,light);
        block(17,-19,48,42,8,'#db7b65',rust,'#a55358');
        line(-17,-45,23,-65,cream,4);
        break;
      case 'fridge':
        block(7,0,42,32,81,'#fff1c9','#b9c9bf',steel);
        line(-34,-71,6,-51,dark,2);
        rect(-6,-74,4,13,ink);
        rect(-6,-45,4,23,ink);
        rect(-27,-51,9,8,'#cf6e48');
        rect(-23,-54,2,4,amber);
        break;
      case 'purifier':
        block(4,0,38,32,43,light,'#4d9b99',dark);
        tank(-4,-58,17,25,'#489ec1');
        rect(-22,-44,18,20,ink);
        rect(-16,-44,5,6,light);
        rect(-18,-33,9,8,cream);
        if(online) {
          rect(-16,-60-t%20,2,2,mint);
          rect(0,-61-(t+9)%20,2,2,cream);
        }
        grille(11,-40,5);
        break;
      case 'bench':
        for(const [a,b] of [[-48,-25],[12,0],[48,-18]]) rect(a,b-32,7,32,dark);
        block(16,-30,70,36,9,'#de9e62',rust,dark);
        block(-15,-59,30,8,17,rust,'#b6553f',dark);
        rect(-34,-72,8,4,cream);
        for(let i=0;i<3;i++) line(3+i*8,-52+i*4,16+i*8,-59+i*4,light,3);
        break;
      case 'tester':
        block(5,0,40,32,35,cream,steel,dark);
        rect(-30,-45,21,15,ink);
        for(let i=0;i<17;i++) rect(-28+i,-38+Math.round(Math.sin(i*.6+t*.4)*4),1,2,mint);
        for(let i=0;i<3;i++) oval(-21+i*8,-19,3,3,i?cream:rust);
        grille(13,-35,5);
    }
    if(D[id].slots && id!=='engine') {
      rect(-4,-14,9,5,ink);
      rect(-3,-13,7,3,online?mint:'#ff8056');
    }
    ctx.restore();
  }
  function engineer(x,y,t,walking,face) {
    const {skin,hair,shirt}=s.avatar;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(face,1);
    oval(0,0,14,4,'#10192c99');
    const stride=walking?[0,3,0,-3][t%4]:0;
    for(const side of [-1,1]) {
      const foot=side*(5+stride);
      const lift=side*stride>0?3:0;
      rect(foot-4,-12,8,13-lift,ink);
      rect(foot-3,-12,6,7-lift,steel);
      rect(foot-3,-3-lift,9,3,dark);
    }
    ctx.translate(0,walking?-(t%2)*2:t%22<11?0:1);
    rect(-10,-27,20,18,ink);
    rect(-8,-26,16,14,shirt);
    rect(-7,-24,3,12,amber);
    rect(4,-24,3,12,amber);
    rect(-8,-14,16,3,dark);
    rect(0,-14,4,3,cream);
    for(const side of [-1,1]) {
      const a=side*10-3,b=-24+side*stride;
      rect(a,b,7,15,ink);
      rect(a+1,b+1,5,8,shirt);
      rect(a+1,b+7,5,2,cream);
      rect(a+1,b+10,5,4,skin);
    }
    rect(-10,-41,22,17,ink);
    rect(-8,-39,18,14,skin);
    rect(-12,-44,22,11,ink);
    rect(-9,-47,16,4,ink);
    rect(-10,-42,18,7,hair);
    rect(-7,-45,13,4,hair);
    rect(-10,-36,6,8,hair);
    rect(-6,-41,15,5,'#456278');
    rect(-5,-40,6,2,mint);
    rect(4,-40,4,2,mint);
    rect(-12,-35,5,7,amber);
    for(const a of [0,7]) rect(a,-32,2,t%39===0?1:4,ink);
    rect(-4,-28,3,2,'#de8462');
    ctx.restore();
  }
  return (items,t,x,y,walking,face) => {
    ctx.drawImage(layer,0,0);
    const phase=t%24;
    for(const [x,y] of [[15,68],[364,18],[443,240],[71,271]]) {
      if(phase<6) {
        rect(x-1,y,3,1,cream);
        rect(x,y-1,1,3,cream);
      }
    }
    for(const [id,a,b] of items) appliance(id,a,b,t);
    engineer(x,y,t,walking,face);
  };
}

let animationFrame, actor, walk;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function scene() {
  cancelAnimationFrame(animationFrame);
  if(u.focus) return serviceScene();
  const ids=Object.keys(D).filter(k=>s.parts[k].loc===s.room);
  const slots=ids.length===1?[[240,209]]:ids.length===2?[[157,193],[320,193]]:
    [[172,150],[307,150],[240,238],[122,206],[360,206]];
  const items=ids.map((id,i)=>[id,...slots[i]]);
  const canvas=document.createElement('canvas');
  canvas.width=480;
  canvas.height=310;
  canvas.setAttribute('aria-hidden','true');
  const stage=document.createElement('div');
  stage.className='pixelRoom';
  stage.append(canvas);
  $('scene').replaceChildren(stage);
  for(const [id,x,y] of items) {
    const [w,h]=({engine:[172,126],bed:[120,72],fridge:[76,108],fan:[62,84],
      purifier:[74,90],bench:[110,92],tester:[74,56]})[id];
    const hit=document.createElement('button');
    hit.className='machine';
    hit.dataset.obj=id;
    hit.dataset.x=x;
    hit.dataset.y=y;
    hit.style.cssText='left:'+((x-w/2)/4.8)+'%;top:'+((y-h)/3.1)+'%;width:'+(w/4.8)+'%;height:'+(h/3.1)+'%';
    const tag=document.createElement('span');
    tag.textContent=name(id);
    hit.append(tag);
    stage.append(hit);
  }
  if(!actor || actor.room!==s.room || u!==actor.owner) {
    const arriving=actor && actor.room!==s.room && u===actor.owner;
    actor={room:s.room,owner:u,x:240,y:arriving?290:269,face:1};
    walk=arriving ? {x:240,y:290,toX:240,toY:269,at:performance.now(),duration:320} : null;
  }
  const draw=pixelRoom(canvas,s.room);
  let last=-1;
  function frame(now) {
    const tick=Math.floor(now/85);
    if(reducedMotion.matches ? last===-1 || walk : last!==tick) {
      last=tick;
      if(walk) {
        const p=reducedMotion.matches?1:Math.max(0,Math.min(1,(now-walk.at)/walk.duration));
        actor.x=walk.x+(walk.toX-walk.x)*p;
        actor.y=walk.y+(walk.toY-walk.y)*p;
        if(p===1) walk=null;
      }
      draw(items,reducedMotion.matches?4:tick,actor.x,actor.y,!!walk,actor.face);
    }
    animationFrame=requestAnimationFrame(frame);
  }
  frame(performance.now());
}

function select(id,x,y) {
  u.selected=id;
  u.mode='menu';
  u.wire=null;
  u.port=null;
  if(!u.focus && x) {
    const toX=+x+(+x>240?-32:32),toY=+y+28;
    if(actor.x===toX && actor.y===toY) walk=null;
    else {
      actor.face=toX>+x?-1:1;
      walk={x:actor.x,y:actor.y,toX,toY,at:performance.now(),
        duration:Math.min(480,Math.hypot(toX-actor.x,toY-actor.y)*4)};
    }
    context();
    book();
    save();
  } else render();
}

function context() {
  const id=u.selected;
  if(u.mode!=='menu' || !D[id] || (!D[id].slots && !D[id].room)) return actionPanel();
  // Keep physical actions within reach while the existing inspector handles tabs and pins.
  actionPanel();
  const panel=$('context');
  panel.querySelector('[data-action="inspect"]')?.remove();
  if(!M.accessible(s,id)) return;
  // Only housing observations and visible plates. Loose parts keep their explicit tests.
  M.discover(s,id,'All');
  document.querySelector('main').classList.add('inspecting');
  const sheet=document.createElement('div');
  sheet.className='autoSheet';
  const preferred=s.tab;
  if(!M.availableFacts(s,id).some(f=>f.cat===preferred) && preferred!=='All') s.tab='Condition';
  sheet.innerHTML=factTable(id);
  s.tab=preferred;
  sheet.querySelector('[data-action="menu"]')?.remove();
  panel.append(sheet);
}
