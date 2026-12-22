// A memory of the first watch. Draw the same room as the deck without
// running the solver, replacing the ship, or advancing the voyage clock.
const firstWatch=(()=>{
  const dialog=$('watch'),track=$('watchTrack'),room=$('watchRoom');
  const ctx=room.getContext('2d');
  const begin=$('beginWatch'),toggle=$('watchSound'),skip=$('skipWatch');
  const items=[['engine',...deckArt.fixtures.Engineering.engine]];
  const [x,y]=deckArt.wallDoors.Workshop.Engineering.approach.Engineering;
  const dx=startingPlate[0]-x,dy=startingPlate[1]-y;
  const ease=x=>{const f=Math.max(0,Math.min(1,x));return f*f*(3-2*f);};
  let frame,started,lastTick;

  function soundControl() {
    track.muted=!s.sound;
    toggle.textContent=s.sound?'Sound on':'Sound off';
    toggle.setAttribute('aria-pressed',String(s.sound));
  }
  toggle.onclick=()=>{
    s.sound=!s.sound;
    soundControl();
    save();
  };

  function paint(t,tick) {
    const still=reducedMotion.matches;
    const strain=ease((t-2.1)/3.5);
    const drive=still?Number(t<6.6):1-ease((t-5.45)/1.25);
    const flow=still?drive:drive*(1-.15*strain+strain*(.19*Math.sin(14*t)+.06*Math.sin(31*t)));
    const push=still?0:ease((t-1)/5)*(1-ease((t-7.1)/4.8));
    room.style.setProperty('--push',1+.22*push);
    ctx.save();
    ctx.scale(room.width/480,room.height/310);
    deckArt.draw(room,'Engineering',items,tick,{live:true,drive,flow});
    // Enter from the Workshop side. Stop on the same deck plate as the
    // engineer at the start of play. The stride follows distance travelled.
    const walk=still?1:1-(1-Math.min(t/2.6,1))**1.35;
    deckArt.paint(ctx,x+dx*walk,y+dy*walk,tick,walk<1,1,Math.hypot(dx,dy)*walk);
    ctx.restore();
  }
  function update(now) {
    const t=started===null?0:Math.max(0,now-started)/1000;
    if(t>=12) return finish();
    const phase=started===null?'ready':t<2.5?'steady':t<6.6?'strain':t<8.3?'stop':'quiet';
    const changed=dialog.dataset.phase!==phase;
    if(changed) {
      dialog.dataset.phase=phase;
      $('watchThought').textContent={
        ready:'',steady:'I could fall asleep to that hum.',
        strain:'That whine…',stop:'The engine’s gone quiet.',
        quiet:'I can hear my watch ticking.'
      }[phase];
    }
    const tick=reducedMotion.matches?4:Math.floor(now/85);
    if(deckArt.bays && (tick!==lastTick || changed)) {
      paint(t,tick);
      lastTick=tick;
    }
    frame=requestAnimationFrame(update);
  }
  function play() {
    if(started!==null) return;
    started=performance.now();
    skip.focus({preventScroll:true});
    begin.hidden=true;
    // A denied or unavailable audio device must never block the opening.
    track.play().catch(()=>{});
  }
  function finish() {
    cancelAnimationFrame(frame);
    track.pause();
    if(track.readyState) track.currentTime=0;
    dialog.close();
  }
  function show() {
    started=null;
    lastTick=null;
    begin.hidden=false;
    soundControl();
    dialog.showModal();
    update(performance.now());
  }
  // If the atlas cannot decode, keep the title, sound and subtitles.
  deckArt.ready.then(()=>dialog.classList.toggle('audioOnly',!deckArt.bays));
  begin.onclick=play;
  skip.onclick=finish;
  dialog.oncancel=finish;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && dialog.open && started!==null) finish();
  });
  document.addEventListener('DOMContentLoaded',()=>{
    $('replayWatch').onclick=()=>{
      $('shipMenu').close();
      show();
    };
  });
  return {show};
})();
