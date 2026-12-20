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
  paint(ctx,x,y,t,walking,face) {
    const frame=walking?[0,1,0,2][t%4]:0;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(face,1);
    ctx.fillStyle='#06080bb0';
    ctx.beginPath();ctx.ellipse(0,-1,18,5,0,0,Math.PI*2);ctx.fill();
    const offset=walking?(frame?0:2):t%30<15?1:0;
    ctx.drawImage(this.suit(),[53,434,835][frame],0,368,528,-22,-62-offset,44,63);
    ctx.restore();
  },
  door(ctx,opening,light,shortcut) {
    // Project a front elevation onto the isometric threshold. Only the
    // leaves travel, sliding into recesses behind the jamb.
    ctx.save();
    ctx.transform(1,-.5,0,1,-38,-69);
    ctx.fillStyle='#0d1119';ctx.fillRect(7,10,62,60);
    const slide=opening*29;
    ctx.save();
    ctx.beginPath();ctx.rect(9,10,58,60);ctx.clip();
    ctx.drawImage(this.crew,103,647,245,543,9-slide,10,29,60);
    ctx.drawImage(this.crew,348,647,245,543,38+slide,10,29,60);
    ctx.restore();
    ctx.drawImage(this.crew,20,555,655,100,0,0,76,11);
    ctx.drawImage(this.crew,20,655,94,550,0,11,10,60);
    ctx.drawImage(this.crew,583,655,92,550,66,11,10,60);
    ctx.shadowColor=light;ctx.shadowBlur=6;ctx.fillStyle=light;
    ctx.fillRect(28,4,20,3);
    if(shortcut) ctx.drawImage(this.crew,725,553,501,651,-11,31,21,28);
    ctx.restore();
  },
  rooms:{Engineering:0,Workshop:1,Galley:2,Quarters:3},
  positions:{Galley:{purifier:[120,205],fridge:[240,139],coffee:[346,215]}},
  // source rectangle, destination footprint anchored at the appliance feet
  objects:{
    coffee:[9,923,271,290,101,106],
    engine:[8,12,480,459,176,139],bench:[528,7,486,477,133,107],
    bed:[1041,15,494,463,129,94],fridge:[98,492,323,516,79,124],
    purifier:[529,518,461,480,93,94],fan:[1099,502,344,493,77,99],
    tester:[775,111,184,112,73,44]
  },
  draw(surface,room,items,tick) {
    if(!this.bays) return false;
    const ctx=surface.getContext('2d'),n=this.rooms[room];
    ctx.clearRect(0,0,480,310);
    ctx.drawImage(this.bays,n%2*768,Math.floor(n/2)*512,768,512,0,0,480,310);
    for(const [id,x,y] of items) {
      const [a,b,c,d,w,h]=this.objects[id];
      const offline=['fan','fridge','purifier','coffee'].includes(id) && M.donorOffline(s,id);
      ctx.save();
      ctx.translate(x,y);
      ctx.fillStyle='#0e0b0ba8';
      ctx.beginPath();ctx.ellipse(0,-9,w*.47,11,0,0,Math.PI*2);ctx.fill();
      if(offline) ctx.globalAlpha=.69;
      ctx.drawImage(id==='coffee'?this.brewer:this.devices,a,b,c,d,-w/2,-h,w,h);
      if(id==='engine'||offline||id==='tester') {
        const color=offline?'#ff613d':id==='engine'&&!s.running?'#ff9d32':'#59ffe3';
        ctx.globalAlpha=offline||s.running||tick%15<10?1:.4;
        ctx.shadowColor=color;ctx.shadowBlur=12;ctx.fillStyle=color;
        ctx.beginPath();ctx.arc(id==='engine'?51:0,-h+16,5,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    return true;
  }
};
deckArt.ready=Promise.all([atlas('cabins'),atlas('machines'),atlas('crew'),atlas('coffee')]).then(([bays,devices,crew,brewer])=>{
  brewerSprites(brewer);
  Object.assign(deckArt,{bays,devices,crew,brewer});
}).catch(()=>console.warn('Using the pixel deck fallback.'));
