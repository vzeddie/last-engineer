// Store offsets in fractions of the unscaled deck so they survive resize and
// service visits. Only the deck captures gestures. Repair input stays separate.
function refreshZoom() {
  const toggle=$('roomZoom');
  toggle.hidden=!!u.focus;
  const stage=$('scene').querySelector('.pixelRoom');
  if(!stage) return;
  const view=u.camera??={scale:1,x:0,y:0};
  const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
  function apply(scale,x,y) {
    view.scale=scale;
    view.x=clamp(x,1-scale,0);
    view.y=clamp(y,1-scale,0);
    stage.style.transform='translate('+view.x*100+'%,'+view.y*100+'%) scale('+scale+')';
    toggle.textContent=scale>1?'Whole ship':'Zoom in';
    toggle.setAttribute('aria-pressed',String(scale>1));
  }
  function center(scale) {
    const [x,y]=deck[s.room];
    view.room=s.room;
    apply(scale,.5-scale*x/1000,.5-scale*(y-34)/588);
  }
  if(view.room!==s.room) center(view.scale);
  else apply(view.scale,view.x,view.y);
  toggle.onclick=()=>center(view.scale>1?1:1.84);
  if(stage.dataset.camera) return;
  stage.dataset.camera='true';
  const contacts=new Map();
  let moved=false,anchor;
  function sample() {
    const [a,b=a]=contacts.values();
    return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
      span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  function rebase() {
    anchor=contacts.size?{...sample(),view:{...view},box:$('scene').getBoundingClientRect()}:null;
  }
  stage.onpointerdown=e=>{
    if(e.button!==0 || contacts.size>=2) return;
    if(!contacts.size) moved=false;
    contacts.set(e.pointerId,e);
    e.target.setPointerCapture(e.pointerId);
    if(contacts.size===2) moved=true;
    rebase();
  };
  stage.onpointermove=e=>{
    if(!contacts.has(e.pointerId)) return;
    contacts.set(e.pointerId,e);
    const {x,y,span}=sample();
    const {view:start,box}=anchor;
    if(!moved && Math.hypot(x-anchor.x,y-anchor.y)<7) return;
    moved=true;
    const scale=clamp(start.scale*span/anchor.span,1,3.5);
    // The same point on the deck should remain under the midpoint of the fingers.
    const ratio=scale/start.scale;
    apply(scale,(x-box.left)/box.width-ratio*((anchor.x-box.left)/box.width-start.x),
      (y-box.top)/box.height-ratio*((anchor.y-box.top)/box.height-start.y));
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(!contacts.delete(e.pointerId)) return;
    if(e.type!=='pointerup') moved=true;
    rebase();
    // Touch browsers can suppress a tap's compatibility click after a pinch.
    // Dispatch the tap once and consume a late click just like service input.
    if(e.pointerType==='touch' && !moved) {
      handledPress=true;
      const button=e.target.closest('button');
      if(button) button.click();
      else if(e.target.matches('canvas')) e.target.onclick(e);
    }
  };
  stage.addEventListener('click',e=>{
    if(!moved || !e.detail) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);
}
