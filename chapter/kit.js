// The roll is a view of the owned tools and loose parts, never a second inventory.
const kitSlots=['ph2','flat','voltmeter'];
const kitName=id=>M.drivers[id]?.name||'Voltmeter';
function kitTool(id,hand=false) {
  if(!s.tools.includes(id)) return '<span class="loop"></span>';
  const equipped=s.driver===id;
  if(equipped && !hand) return '<span class="loop"></span>';
  const inactive=id==='voltmeter' && (!s.covers[u.focus]?.open || u.focus==='engine' || u.focus==='coffee');
  const label=kitName(id);
  return `<button data-action="driver:${id}" class="implement ${id} ${hand?'inHand':''}"
    title="${label}" aria-label="${hand?'Put away ':''}${label}" aria-pressed="${equipped}"
    ${inactive && !equipped?'disabled':''}><i aria-hidden="true"></i><span>${label}</span></button>`;

}
function storage() {
  const host=u.focus;
  if(!host) { $('storage').replaceChildren(); return; }
  const bin=(loc,target,label)=>{
    const items=contents(loc).filter(id=>id!==u.fixture);
    return `<div class="bin" data-drop="${target}">
      <button class="binLabel" data-drop="${target}">${label} · ${items.length}</button>
      ${items.map(partButton).join('')}</div>`;
  };
  const tools=host==='bench'?'':kitSlots.map(id=>kitTool(id)).join('');
  $('tools').innerHTML+=(s.driver && tools?kitTool(s.driver,true):'')+
    B(u.stowed?'Open roll':'Roll up','roll','aria-controls="storage" aria-expanded="'+!u.stowed+'"');
  $('storage').hidden=!!u.stowed;
  $('storage').innerHTML=bin(M.trays(host),'tray',host==='bench'?'Bench tray':'Local tray')+
    `<div class="canvasRoll"><div class="loops">${tools}</div>${bin('pouch','pouch','Pouch')}</div>`;
}
const sketchCache=new Map();
function sketch(id) {
  const d=D[id];
  if(d.detail||d.kind==='motor'||d.kind==='wire'||d.kind==='coupler')
    return '<div class="sketch">'+partArt(id)+'</div>';
  if(id==='freezer') return '<img class="sketch" src="'+freezerImage.src+'" alt="">';
  const obj=deckArt.objects[id];
  if(!obj || !deckArt.devices) return '';
  if(!sketchCache.has(id)) {
    const [x,y,w,h]=obj;
    const surface=document.createElement('canvas');
    surface.width=210;
    surface.height=Math.round(210*h/w);
    surface.getContext('2d').drawImage(id==='coffee'?deckArt.brewer:deckArt.devices,x,y,w,h,0,0,surface.width,surface.height);
    sketchCache.set(id,surface.toDataURL());
  }
  return `<img class="sketch icon" src="${sketchCache.get(id)}" alt="">`;
}
