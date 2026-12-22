// Share one decoded atlas across all rooms. Black is the sprites' matte.
// Keep pixelRoom as a fallback while decoding and for the classic voyage.
async function atlas(key) {
  const img=new Image();
  const url=getComputedStyle(document.documentElement).getPropertyValue('--'+key).trim();
  img.src=url.slice(url.indexOf('data:'),-1).replace(/["']$/,'');
  await img.decode();
  const canvas=document.createElement('canvas');
  canvas.width=img.width;
  canvas.height=img.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,img.width,img.height),p=pixels.data;
  for(let i=0;i<p.length;i+=4) {
    if(Math.max(p[i],p[i+1],p[i+2])<9) p[i+3]=0;
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
}
const deckArt={
  hiss:()=>sound('door'),
  // Re-tint only the warm regions of the suit, face and hair. Keep the
  // original shading, belt, goggles and boots on all three walk frames.
  suit() {
    const key=JSON.stringify(s.avatar);
    if(this.colors===key) return this.uniform;
    const sheet=document.createElement('canvas');
    sheet.width=1254;sheet.height=530;
    const c=sheet.getContext('2d');
    c.drawImage(this.crew,0,0);
    const img=c.getImageData(0,0,1254,530),p=img.data;
    const palette={hair:'#423b38',shirt:'#d7a25e',skin:'#d2a785'};
    for(const [region,base] of Object.entries(palette)) {
      const value=s.avatar[region];
      if(value===base || !/^#[0-9a-f]{6}$/i.test(value)) continue;
      const rgb=value.slice(1).match(/../g).map(x=>parseInt(x,16));
      const [start,end,mid]={hair:[0,151,77],skin:[72,181,221],shirt:[159,454,207]}[region];
      for(let i=start*5016;i<end*5016;i+=4) {
        const r=p[i],g=p[i+1],b=p[i+2];
        if(!p[i+3] || r<g*1.24 || g<=b || (region==='hair'?r>147:r<94||g<b*1.55)) continue;
        for(let k=0;k<3;k++) p[i+k]=rgb[k]*r/mid;
      }
    }
    c.putImageData(img,0,0);
    this.colors=key;
    return this.uniform=sheet;
  },
  paint(ctx,x,y,t,walking,face,stride) {
    const phase=stride/84;
    const frame=walking?[0,1,0,2][Math.floor(phase*4)%4]:0;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(face,1);
    ctx.fillStyle='#06080bb0';
    ctx.beginPath();ctx.ellipse(0,-1,18,5,0,0,Math.PI*2);ctx.fill();
    const offset=walking?1+Math.cos(phase*4*Math.PI):.7*Math.sin(t*.19);
    ctx.drawImage(this.suit(),[53,434,835][frame],0,368,528,-22,-62-offset,44,63);
    ctx.restore();
  },
  threshold(ctx,from,to) {
    // Riveted treads share the deck lights and recede with the next room.
    ctx.save();
    if(from) {
      // Project the 72-unit tread strip from the floor edge to the jamb.
      const dx=(to[0]-from[0])/72,dy=(to[1]-from[1])/72;
      ctx.transform(dx,-dy,dx,dy,...midpoint(from,to));
    } else ctx.transform(1,-.5,1,.5,0,0);
    ctx.fillStyle='#281918';ctx.fillRect(-28,-36,56,72);
    for(let y=-35;y<36;y+=9) {
      ctx.fillStyle='#523b30';ctx.fillRect(-26,y,52,8);
      ctx.fillStyle='#765342';ctx.fillRect(-26,y,52,1);
      ctx.fillStyle='#322420';
      for(let x=-20;x<22;x+=6) ctx.fillRect(x,y+3,3,2);
    }
    for(const x of [-26,23]) {
      ctx.fillStyle='#976443';ctx.fillRect(x,-36,3,72);
      ctx.fillStyle='#d99d64';
      for(let y=-32;y<36;y+=12) ctx.fillRect(x,y,2,2);
    }
    ctx.restore();
  },
  door(ctx,opening,light,wall,view) {
    if(!wall) this.threshold(ctx);
    // Project a front elevation onto the isometric threshold. Only the
    // leaves travel, sliding into recesses behind the jamb.
    ctx.save();
    if(wall) ctx.transform(1,-.38,0,1.78,-38,-110);
    else ctx.transform(1,-.5,0,1,-38,-69);
    ctx.fillStyle='#0d1119';ctx.fillRect(7,10,62,60);
    const slide=opening*29;
    ctx.save();
    ctx.beginPath();ctx.rect(9,10,58,60);ctx.clip();
    if(view) {
      // Look through the moving gap into the actual adjacent room, including
      // any equipment the player has already taken to the bench.
      ctx.save();
      ctx.globalAlpha*=.6;
      ctx.drawImage(view,wall.sightline,38,106,196,9,10,58,60);
      ctx.restore();
    }
    ctx.drawImage(this.crew,103,647,245,543,9-slide,10,29,60);
    ctx.drawImage(this.crew,348,647,245,543,38+slide,10,29,60);
    ctx.restore();
    ctx.drawImage(this.crew,20,555,655,100,0,0,76,11);
    ctx.drawImage(this.crew,20,655,94,550,0,11,10,60);
    ctx.drawImage(this.crew,583,655,92,550,66,11,10,60);
    ctx.shadowColor=light;ctx.shadowBlur=6;ctx.fillStyle=light;
    ctx.fillRect(28,4,20,3);
    ctx.restore();
  },
  rooms:{Engineering:0,Workshop:1,Galley:2,Quarters:3},
  // Bottom centers, sightlines into the adjoining rooms and jamb cutouts.
  // The bedside fan and headboard sit in front of the door frames.
  wallDoors:{
    Workshop:{
      Engineering:{at:[284,160],sightline:115,
        approach:{Engineering:[114,247],Workshop:[279,208]},
        clip:'M244 33 L324 62 V181 L244 151 Z'}
    },
    Galley:{
      Engineering:{at:[189,165],sightline:208,
        // Start the walk at the Engineering floor edge and clear the fridge.
        approach:{Engineering:[359,250],Galley:[191,205]},
        clip:'M149 52 L229 22 V155 L149 184 Z'}
    },
    Quarters:{
      Workshop:{at:[130,170],sightline:250,
        approach:{Workshop:[324,267],Quarters:[173,202]},
        clip:'M90 49 L170 20 V166 L106 193 V159 L94 155 V150 Q113 132 90 117 Z'},
      Galley:{at:[369,166],sightline:140,
        approach:{Galley:[179,261],Quarters:[318,190]},
        clip:'M329 20 L409 52 V159 L394 162 V181 L329 158 Z'}
    }
  },
  // Centers at the bottom of each hit area in 480 × 310 cabin coordinates.
  // The last three Workshop slots are reserved for relocated donors.
  fixtures:{
    Engineering:{engine:[256,151,109,97]},
    Workshop:{freezer:[157,248,80,64],bench:[353,181,64,101],tester:[414,161,63,61],
      fridge:[79,208,61,107],purifier:[146,166,60,75],fan:[205,129,60,60]},
    Galley:{purifier:[98,157,63,81],fridge:[267,171,64,112],coffee:[394,158,58,56]},
    Quarters:{fan:[85,165,56,53],bed:[361,270,153,89]}
  },
  panels:{Quarters:[194,134,57,55],Workshop:[334,249,55,56]},
  framing:{Engineering:{width:534,offset:-3},Quarters:{width:408,offset:9},Workshop:{width:428,offset:5},Galley:{width:398,offset:4}},
  // Trace the visible casing on demand. Keep the larger rectangular hit
  // areas above independent of the artwork so a fingertip can miss the edge.
  outlines:{
    Engineering:{
      engine:'M204 133 V89 L212 76 V63 L226 50 L270 54 L282 65 Q292 46 298 65 V78 L310 87 V132 L255 151 Z'
    },
    Galley:{
      Engineering:'M151 55 L227 26 V151 L151 181 Z',
      purifier:'M69 89 L78 78 L114 72 L125 81 V146 L86 160 L69 151 Z',
      fridge:'M237 77 Q237 65 258 61 L288 66 Q298 68 298 80 V157 L287 172 L239 165 Z',
      coffee:'M367 150 V138 L372 131 V110 L392 101 L416 111 V124 L423 130 V148 L400 158 Z'
    },
    Quarters:{
      fan:'M80 152 A18 18 0 1 1 91 152 L99 158 Q101 168 73 163 L73 157 Z',
      bed:'M278 264 V222 L390 178 V160 L449 177 V228 L328 281 Z',
      Workshop:'M92 59 L168 30 V156 L106 180 V158 L94 153 Q112 133 92 118 Z',
      Galley:'M331 26 L407 55 V158 L394 162 V176 L331 152 Z',
      door:'M181 89 H207 V122 H181 Z'
    },
    Workshop:{
      Engineering:'M246 36 L322 65 V176 L246 147 Z',
      bench:'M321 118 L344 102 L353 82 Q376 81 380 107 L366 119 L354 113 L348 130 L385 143 V180 L351 172 L341 180 L329 173 L331 151 L321 145 Z',
      tester:'M389 111 L411 105 L441 116 V151 L422 158 L389 147 Z',
      freezer:'M119 200 L164 184 L195 196 V230 L150 247 L119 233 Z',
      door:'M321 205 H347 V238 H321 Z',
      fridge:'M48 120 Q49 107 78 101 L107 107 V194 L61 210 L48 205 Z',
      purifier:'M119 119 L133 97 L159 91 L171 100 V152 L140 168 L119 154 Z',
      fan:'M200 111 A19 19 0 1 1 211 111 L219 117 Q221 129 193 125 L193 117 Z'
    }
  },
  addOutlines(stage,room) {
    const [x,y]=world(room,0,0);
    const paths=[...stage.querySelectorAll('.machine,.doorControl')].map(button=>{
      // A shared door is painted in one room's coordinates from both sides.
      const dest=button.dataset.exit;
      if(dest) {
        const [owner,other]=this.wallDoors[room]?.[dest]?[room,dest]:[dest,room];
        const [a,b]=world(owner,0,0);
        return '<path data-destination="'+dest+'" transform="translate('+(a-x)+' '+(b-y)+')" d="'+this.outlines[owner][other]+'"/>';
      }
      const d=this.outlines[room][button.dataset.obj||'door'];
      return d?'<path d="'+d+'"/>':'';
    });
    stage.insertAdjacentHTML('afterbegin',
      '<svg class="outlines" viewBox="0 0 1000 588" aria-hidden="true"><g transform="translate('+x+' '+y+')">'+paths.join('')+'</g></svg>');
  },
  // Notebook illustration crops, independent of the room art.
  objects:{
    coffee:[9,923,271,290],engine:[8,12,480,459],bench:[528,7,486,477],
    bed:[1041,15,494,463],fridge:[98,492,323,516],purifier:[529,518,461,480],
    fan:[1099,502,344,493],tester:[775,111,184,112]
  },
  // Both sides of a move come from one alternate painting. Follow the
  // shelf edges so any subset of the three machines can travel together.
  moved:{
    Galley:{
      fridge:'M231 64 L262 51 L301 66 V161 L287 178 L231 172Z'
    },
    Quarters:{fan:'M66 117 L104 108 V159 L68 168Z'},
    Workshop:{
      fridge:'M45 97 L112 75 V193 L53 217 L45 212Z',
      purifier:'M112 91 L176 73 V171 L112 193Z',
      fan:'M176 68 L236 49 V155 L199 169 L176 161Z'
    }
  },
  // The large round dial over the red toolbox is a relative flow indicator.
  // The small dial beside the hatch is on a different circuit.
  propulsion(ctx,cabin,tick,{live,drive,flow}) {
    if(drive) {
      ctx.save();
      ctx.clip(new Path2D('M216 87 V70 L251 52 L285 62 V76 L308 87 V123 L261 140 L218 126 Z'));
      ctx.translate([0,1,0,-1][tick%4]*drive,(tick%2)*drive);
      cabin(this.bays);
      ctx.restore();
    }
    this.lamp(ctx,290,66,!live?'#ff622d':drive?'#84dfae':'#ffb94a',
      !live || drive?1:.5+.4*Math.sin(tick*.32));
    ctx.save();
    ctx.translate(337,79);
    ctx.transform(.87,.34,0,1,0,0);
    const enamel=ctx.createLinearGradient(-8,-6,7,8);
    enamel.addColorStop(0,'#8a4826');
    enamel.addColorStop(.45,'#efbd7e');
    enamel.addColorStop(1,'#ad7041');
    ctx.fillStyle=enamel;
    ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#5c3019';
    for(let i=0;i<=12;i++) {
      ctx.save();
      ctx.rotate((.8+i*.115)*Math.PI);
      ctx.beginPath();ctx.moveTo(i%3?8.6:7.5,0);ctx.lineTo(9.7,0);ctx.stroke();
      ctx.restore();
    }
    ctx.rotate((.8+flow*.96)*Math.PI);
    ctx.strokeStyle='#421e10';
    ctx.lineWidth=1.65;
    ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(8.5,0);ctx.stroke();
    ctx.fillStyle='#351609';ctx.beginPath();ctx.arc(0,0,1.6,0,Math.PI*2);ctx.fill();
    ctx.restore();
  },
  draw(surface,room,items,tick,openingDrive) {
    if(!this.bays) return false;
    const ctx=surface.getContext('2d'),n=this.rooms[room];
    const cabin=sheet=>ctx.drawImage(sheet,n%2*768,Math.floor(n/2)*512,768,512,0,0,480,310);
    ctx.clearRect(0,0,480,310);
    cabin(this.bays);
    for(const [id,path] of Object.entries(this.moved[room]||{})) {
      if(s.parts[id].loc!=='Workshop') continue;
      ctx.save();
      ctx.clip(new Path2D(path));
      cabin(this.relocated);
      ctx.restore();
    }
    if(room==='Workshop') {
      // Slide the task lamp and vise along the bench, leaving the supply in place.
      ctx.save();
      ctx.clip(new Path2D('M313 53 L388 82 V156 L372 162 L365 181 L340 172 L340 157 L310 144 Z'));
      ctx.translate(39,15);
      cabin(this.bays);
      ctx.restore();
      // Continue the steel deck beneath the threshold where the toolbox was.
      ctx.save();
      ctx.clip(new Path2D('M239 137 L322 169 V191 L238 159 Z'));
      ctx.translate(34,-13);
      cabin(this.bays);
      ctx.restore();
    }
    if(room==='Galley') {
      // Move the purifier and its counter together, including the empty shelf.
      ctx.save();
      ctx.clip(new Path2D('M41 104 L158 60 V186 L48 226 V166 H41 Z'));
      ctx.translate(-37,14);
      cabin(s.parts.purifier.loc==='Workshop'?this.relocated:this.bays);
      ctx.restore();
    }
    for(const [id,x,y,w,h] of items) {
      const offline=['fan','fridge','purifier','coffee'].includes(id) && M.donorOffline(s,id);
      if(offline) this.lamp(ctx,x+w*.26,y-h*.72,'#ff622d');
      if(id==='engine') {
        const live=M.powerState(s,id)==='live';
        const drive=Number(live && s.running);
        this.propulsion(ctx,cabin,tick,openingDrive||{live,drive,flow:drive});
      }
      if(id==='freezer' && freezerImage.complete) {
        ctx.save();
        ctx.shadowColor='#110804';
        ctx.shadowBlur=5;
        ctx.shadowOffsetY=3;
        ctx.drawImage(freezerImage,x-w/2,y-h);
        ctx.restore();
        // Warm spill from the shelf lamp fades towards the deck.
        ctx.save();
        ctx.clip(new Path2D(this.outlines.Workshop.freezer));
        const spill=ctx.createLinearGradient(x-29,y-h,x+18,y);
        spill.addColorStop(0,'#ec8c303a');
        spill.addColorStop(.38,'#391a0d50');
        spill.addColorStop(1,'#14060491');
        ctx.fillStyle=spill;
        ctx.fillRect(x-w/2,y-h,w,h);
        ctx.restore();
        this.lamp(ctx,x-24,y-35,M.donorOffline(s,id)?'#ff662d':'#93f5ed',.85,2);
      }
      if(id==='fan' && !offline) this.rotor(ctx,tick);
      if(id==='purifier' && !offline) {
        // Air rising in the two clear filter bowls.
        for(const [cx,phase] of [[100,0],[111,17],[101,27]]) {
          const age=(tick+phase)%41;
          if(age<23) this.lamp(ctx,cx+Math.sin(age*.4),139-age-(cx===111?4:0),'#b9efff',.55,1);
        }
      }
    }
    this.lighting(ctx,room,tick);
    return true;
  },
  panel(ctx,room) {
    const [x,y,,height]=this.panels[room];
    const [cx,top]=world(room,x,y-height/2-15);
    ctx.drawImage(this.crew,725,553,501,651,cx-12,top,24,31);
    this.lamp(ctx,cx,top+9,M.powered(s)?'#ffd477':'#ff622d');
  },
  rotor(ctx,tick) {
    // Only the impeller inside the stationary brass guard moves.
    ctx.save();
    ctx.translate(86.25,134.4);
    ctx.scale(.94,1);
    ctx.beginPath();ctx.arc(0,0,13.5,0,Math.PI*2);ctx.clip();
    ctx.save();
    ctx.rotate(tick*.37);
    ctx.drawImage(this.bays,883,711,46,46,-14.5,-14.5,29,29);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle='#40200d99';
    ctx.lineWidth=.8;
    for(let i=0;i<4;i++) {
      ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(14,0);ctx.stroke();
      ctx.rotate(Math.PI/4);
    }
    ctx.restore();
    ctx.drawImage(this.bays,900,728,12,12,-3.5,-3.5,7,7);
    ctx.restore();
  },
  lighting(ctx,room,tick) {
    // Dim tungsten spill with an occasional brief dip at the workbench.
    const lights=this.lights[room];
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const [x,y,r] of lights) {
      const phase=tick+x;
      const glow=ctx.createRadialGradient(x,y,0,x,y,r);
      glow.addColorStop(0,'#ffb948');
      glow.addColorStop(.4,'#e8621e77');
      glow.addColorStop(1,'#e8621e00');
      ctx.globalAlpha=.17+.045*Math.sin(phase*.17)+.025*Math.sin(phase*.53);
      if(room==='Workshop' && x===374 && [0,2,3].includes(tick%103)) ctx.globalAlpha=.025;
      ctx.fillStyle=glow;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    ctx.restore();
  },
  lights:{
    Engineering:[[156,108,43],[185,49,24],[302,49,25]],
    Workshop:[[87,85,23],[196,50,20],[374,105,34]],
    Galley:[[279,55,18],[436,108,23]],
    Quarters:[[68,106,23],[202,78,24],[281,91,19]]
  },
  lamp(ctx,x,y,color,alpha=1,radius=2.2) {
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.shadowColor=color;ctx.shadowBlur=6;ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
};
deckArt.ready=Promise.all(['cabins','relocated','machines','crew','coffee'].map(atlas)).then(([bays,relocated,devices,crew,brewer])=>{
  brewerSprites(brewer);
  Object.assign(deckArt,{bays,relocated,devices,crew,brewer});
}).catch(()=>console.warn('Using the pixel deck fallback.'));
