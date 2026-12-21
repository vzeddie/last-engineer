// The canvas and its HTML hit areas move together, in 1000 x 588 deck units.
// The visible frame excludes the controls, even when the tutorial wraps.
// A local scan lasts until dismissed, entering a machine, or changing rooms.
const highlight=$('highlight');
function showFixtures(on) {
  $('scene').classList.toggle('scanning',on);
  highlight.setAttribute('aria-pressed',String(on));
}
highlight.onclick=()=>showFixtures(highlight.getAttribute('aria-pressed')!=='true');
document.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()!=='h' || e.repeat || e.ctrlKey || e.altKey || e.metaKey ||
    u.focus || document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,[contenteditable]')) return;
  highlight.click();
});

const deckResize=new ResizeObserver(()=>refreshZoom());
deckResize.observe($('workspace'));
function refreshZoom() {
  const toggle=$('roomZoom');
  toggle.hidden=highlight.hidden=!!u.focus;
  if(u.focus || u.camera?.room!==s.room) showFixtures(false);
  const stage=$('scene').querySelector('.pixelRoom');
  if(!stage) return;
  const frame=$('workspace').getBoundingClientRect();
  const {width:w,height:h}=frame;
  if(!w || !h) return;
  const fit=Math.min(w/1000,h/588);
  // Keep the active room reachable on narrow phones and short landscape displays.
  function framing(room,whole) {
    const {width=370,offset=0}=deckArt.framing[room]||{};
    const [x,y]=deck[room];
    const k=whole?fit:Math.max(fit,Math.min(Math.max(innerWidth/1000,innerHeight/588),w/width,h/248));
    return [k,w/2-k*(x+offset),h/2-k*(y-34)];
  }
  const [fill]=framing(s.room,false);
  const view=u.camera??={mode:'room'};
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const bound=(n,span,visible)=>span<visible?(visible-span)/2:clamp(n,visible-span,0);
  const transform=(x,y,k)=>'translate('+(frame.left+x)+'px,'+(frame.top+y)+'px) scale('+k+')';
  // Pan across the shared doorway at room zoom. Keep the overview steady.
  stage.frameTravel=(a,b,progress)=>{
    const whole=view.mode==='whole';
    const start=framing(a,whole),end=framing(b,whole);
    const t=progress*progress*(3-2*progress);
    const [k,x,y]=start.map((v,i)=>v+(end[i]-v)*t);
    stage.style.setProperty('--route',transform(bound(x,1000*k,w),bound(y,588*k,h),k));
  };
  if(stage.inert) stage.frameTravel(stage.dataset.occupied,stage.dataset.occupied,0);

  function apply(k,x,y) {
    const left=bound(x,1000*k,w),top=bound(y,588*k,h);
    view.cx=(w/2-left)/k;
    view.cy=(h/2-top)/k;
    view.scale=k;
    stage.style.transform=transform(left,top,k);
    toggle.textContent=view.mode==='whole'?'Zoom in':'Whole ship';
    toggle.setAttribute('aria-pressed',String(view.mode!=='whole'));
  }
  function center(mode) {
    view.mode=mode;
    view.room=s.room;
    apply(...framing(s.room,mode==='whole'));
  }
  if(view.room!==s.room || view.mode!=='free') center(view.mode==='whole'?'whole':'room');
  else {
    const k=clamp(view.scale,fit,fill*3);
    apply(k,w/2-view.cx*k,h/2-view.cy*k);
  }
  toggle.onclick=()=>center(view.mode==='whole'?'room':'whole');

  // Rebinding on a viewport resize also cancels stale pinch coordinates.
  const contacts=new Map();
  let moved=false,anchor;
  function point(x,y) {
    return {x:x-frame.left-w/2,y:y-frame.top-h/2};
  }
  function sample() {
    const [a,b=a]=contacts.values();
    return {...point((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2),
      span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  function rebase() {
    anchor=contacts.size?{...sample(),...view}:null;
  }
  function zoom(start,x,y,factor) {
    const k=clamp(start.scale*factor,fit,fill*3);
    view.mode=k<=fit?'whole':'free';
    apply(k,w/2+x-k*(start.cx+start.x/start.scale),h/2+y-k*(start.cy+start.y/start.scale));
  }
  stage.onwheel=e=>{
    if(e.ctrlKey || stage.inert) return;
    e.preventDefault();
    const p=point(e.clientX,e.clientY);
    zoom({...view,...p},p.x,p.y,Math.exp(-e.deltaY*.002));
  };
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
    if(!moved && Math.hypot(x-anchor.x,y-anchor.y)<7) return;
    moved=true;
    zoom(anchor,x,y,span/anchor.span);
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(!contacts.delete(e.pointerId)) return;
    if(e.type!=='pointerup') moved=true;
    rebase();
    // Dispatch touch taps once, even when a browser suppresses a click after a pinch.
    if(moved) handledPress=true;
    else if(e.pointerType==='touch') {
      handledPress=true;
      const button=e.target.closest('button');
      if(button) button.click();
      else if(e.target.matches('canvas')) e.target.onclick(e);
    }
  };
  stage.onfocusin=e=>{
    if(!e.target.matches(':focus-visible')) return;
    const r=e.target.getBoundingClientRect();
    if(r.left<frame.left || r.right>frame.right || r.top<frame.top || r.bottom>frame.bottom) center('room');
  };
}
