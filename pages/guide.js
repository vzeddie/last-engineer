// Read the current view and discoveries only. The guide never executes a game action.
const lessons = {
  start: ['First watch', 'Find out why the ship went quiet. Select the main engine in the lit room. Your engineer walks over and records what’s visible. Reading costs no flight time.'],
  travel: ['Getting around', 'Select a dim room or its name to walk there. Each doorway costs two flight minutes. Use the arrow above a close-up to step back until the room buttons return.'],
  look: ['Inspect equipment', 'Read Condition for clues. All shows the details you’ve discovered. Choose Examine appliance to get closer. Opening a cover reveals only the parts directly behind it.'],
  open: ['Open a cover', 'Select each screw to release it, then Lift service cover. For a shortcut, Release all fasteners opens the cover in one action. You can still choose every part yourself.'],
  clues: ['Find the fault', 'Select the exposed modules one at a time. Look for signs of heat, unusual smells or parts that should be moving. Examine assembly takes you one layer deeper.'],
  compare: ['Compare parts', 'Pin reference on a requirement sheet, then inspect a candidate. RPM is turning speed and torque is twisting force. A different rating can still work. Unknown means you need more evidence.'],
  detach: ['Free a part', 'For a motor, select each lead and disconnect its motor end. Release both mounting bolts, then Remove part. Menu → Engineer settings offers assisted disassembly.'],
  salvage: ['Choose a sacrifice', 'What else on board does similar work? Look for motion or airflow. Inspect before dismantling. Removing a working part can cost you the service its appliance provides.'],
  bench: ['Use the workbench', 'In Workshop, open Pouch, select a loose part and place it on the bench. Assess / catalog reveals ratings. A bench test estimates free-running speed, not torque under load. Collect the part to take it back.'],
  fit: ['Fit the drive', 'Select the empty mount and choose a motor from your pouch. Secure both bolts. A mount holds the motor still. Its shaft must also engage the load, directly or through a matching collar.'],
  wire: ['Complete the circuit', 'Choose Connect lead, then a wire. Select a supply terminal and a motor terminal. Use a separate return lead. Match + to + and − to − for forward rotation.'],
  close: ['Close and test', 'Seat and fasten the inner cover first, then the outer one. Secure cover (assisted) does both steps on one cover. Return to the room, select the engine and try the starter. Its response is a clue.'],
  doors: ['The shortcut', 'A pneumatic door keeps its last position if you take the control lead. A closed shortcut adds two crossings. Bring the lead back in your pouch to restore power from either side.'],
  notes: ['Keep evidence', 'Discovery log records observations automatically. Pin one to compare it with a later inspection. My notes is yours for theories, measurements and reminders.'],
  finish: ['Complete delivery', 'With propulsion restored, use Continue voyage to dock and earn credits. The voltmeter purchase previews tool progression. Your notebook stays with this save.']
};

const topicList=Object.keys(lessons);
const topicPicker=$('topics');
topicPicker.add(new Option('Follow play','auto'));
for(const [i,key] of topicList.entries()) topicPicker.add(new Option((i+1)+' · '+lessons[key][0],key));

function liveLesson() {
  const id=u.selected, focus=u.focus;
  if(u.book) return 'notes';
  if(u.mode==='door') return 'doors';
  if(u.mode==='compare') return 'compare';
  if(['lead','wire'].includes(u.mode)) return 'wire';
  if(['fit','coupler'].includes(u.mode)) return 'fit';
  if(focus==='bench' || ['voltage','place'].includes(u.mode) || s.room==='Workshop' && !focus) return 'bench';
  if(s.running || s.docked) return 'finish';
  if(u.mode==='pouch') return 'salvage';
  if(u.mode==='inspect') return 'compare';
  if(!focus) {
    if(id==='engine' && s.parts.old.loc!=='pump' && !s.covers.engine.open) return 'close';
    if(id) return 'look';
    if(s.room!=='Engineering') return 'travel';
    if(s.parts.old.loc!=='pump') return 'fit';
    return 'start';
  }
  const cover=s.covers[focus];
  if(!cover?.open) return cover?.screws.some(tight=>!tight) && s.parts.old.loc!=='pump' ? 'close' : 'open';
  if(focus==='engine') {
    if(s.parts.old.loc!=='pump' && !s.covers.pump.open && s.drive.pump) return 'close';
    return id==='pump' && s.pin!==id ? 'compare' : 'clues';
  }
  const motor=M.children(s,focus).find(k=>D[k].kind==='motor');
  if(!motor) return focus==='pump' && bag().some(k=>D[k].kind==='motor' && k!=='old') ? 'fit' : 'salvage';
  if(focus!=='pump' || motor==='old') return 'detach';
  if(s.parts[motor].bolts<2) return 'fit';
  const connected=Object.values(s.edges).filter(e=>e.to===motor && e.from && e.terminal);
  return connected.length===2 ? 'close' : 'wire';
}

function explain(key) {
  if(key==='notes') return lessons.notes[1];
  if(key==='bench' && u.mode==='voltage') return 'Pick a test voltage using the nameplate. The estimate below the bench is the speed without a load. Back returns to the part so you can assess or collect it.';
  if(key==='bench' && u.selected==='bench' && !u.focus) return 'Choose Use workbench, then Place part from pouch. Select a part on the tray to assess or test it.';
  if(key==='salvage' && u.mode==='pouch') return 'Select a loose part to inspect it. In Workshop you can place it on the bench. To install a part instead, open the receiving assembly and select the empty mount.';
  if(u.mode==='wire') return u.port ? 'Now select the motor terminal. The two ends of this wire will connect. Repeat with a second lead to complete the return path.' :
    'Select a supply terminal on the left of the diagram. The next selection will be the motor end of this wire.';
  if(key==='compare' && u.selected==='pump' && u.focus==='engine')
    return 'Pin reference to keep these requirements while you explore. Speed tells you how fast the shaft must turn. Torque tells you how hard it must twist. Choose Examine assembly to look inside.';
  if(key==='look' && u.selected==='bed') return 'Rest advances the clock by 30 minutes. Use the room names to return to work when you’re ready.';
  if(key==='look' && s.covers[u.selected]?.open) return 'You left this cover open. Choose Examine appliance to return to the exposed parts. The notebook keeps your previous observations.';
  if(key==='clues' && u.selected==='pump') return 'You’ve pinned the requirements. Choose Examine assembly to reach its own cover. Compare what you find with the observations outside.';
  if(key==='clues' && u.selected && !D[u.selected].slots) return 'Choose Inspect to record what you see. Compare the condition of each exposed module before deciding which to open.';
  if(key==='detach' && s.assist) return 'Select a motor, then Remove part. Assisted disassembly releases connected leads and bolts for you. The part goes into your pouch and the appliance loses its function.';
  if(key==='detach' && D[u.selected]?.kind==='wire') return 'Disconnect motor end frees this lead from the motor. Leave its supply end attached if you plan to reuse the lead here.';
  if(key==='detach' && D[u.selected]?.kind==='motor' && !s.parts[u.selected].bolts) return 'Each lead must be free of the motor. Once both are disconnected, select the motor and choose Remove part to put it in your pouch.';
  if(key==='fit' && u.focus==='pump' && s.drive.pump) return 'Select both mounting bolts in the diagram to secure the motor. Check the shaft sizes in your notebook. A collar can bridge different diameters.';
  if(key==='salvage' && u.focus && u.focus!=='pump') return 'Your part is in the pouch. Return to the room using the arrow above, then take the part to Workshop. You can also go straight back to try the fit.';
  if(key==='close' && u.focus && !s.covers[u.focus]?.open && s.covers[u.focus]?.screws.some(tight=>!tight))
    return 'The cover is seated. Tap each loose screw to secure it before stepping back. Repeat on any outer cover.';
  if(key==='open' && s.covers[u.focus]?.screws.every(tight=>!tight))
    return 'The screws are loose. Choose Lift service cover to see what’s underneath.';
  if(key==='bench' && u.selected && s.parts[u.selected]?.loc==='bench tray')
    return 'Assess / catalog identifies rated values. For a motor, try Bench test at the nameplate voltage. Compare the result with your pin, then Collect the part.';
  if(key==='close' && !u.focus && u.selected==='engine')
    return 'Choose Try starter. If the engine stays quiet, read its response under the scene. Reopen the covers to check the connection or fit it describes.';
  if(key==='finish' && s.docked) return 'Cargo delivered! You can spend credits on a voltmeter. Revisit any tutorial topic from the list, or hide the guide to explore.';
  return lessons[key][1];
}

const guideKey='meridian.tutorial.visible';
function refreshGuide() {
  refreshZoom();
  if($('guide').hidden) return;
  const auto=topicPicker.value==='auto';
  const key=auto ? liveLesson() : topicPicker.value;
  $('lessonTitle').textContent=lessons[key][0];
  $('guide').dataset.topic=auto ? key : 'reading';
  $('lessonBody').textContent=auto ? explain(key) : lessons[key][1];
  $('nextLesson').textContent=key==='finish' ? 'Done' : 'Next';
}
function showGuide(visible) {
  $('guide').hidden=!visible;
  $('guideToggle').setAttribute('aria-expanded',String(visible));
  try { localStorage.setItem(guideKey,String(visible)); } catch {}
  topicPicker.value='auto';
  refreshGuide();
}
$('guideToggle').onclick=()=>showGuide($('guide').hidden);
$('hideGuide').onclick=()=>showGuide(false);
topicPicker.onchange=refreshGuide;
$('nextLesson').onclick=()=>{
  const key=topicPicker.value==='auto' ? liveLesson() : topicPicker.value;
  if(key==='finish') return showGuide(false);
  topicPicker.value=topicList[topicList.indexOf(key)+1];
  refreshGuide();
};

// Keep the whole deck for navigation. Follow the occupied room when inspecting.
const largeScreen=matchMedia('(min-width:650px)');
let manualZoom=null;
function refreshZoom() {
  const selected=!!u.selected && u.mode==='menu' && !u.focus;
  const on=manualZoom ?? (largeScreen.matches && selected);
  $('scene').classList.toggle('roomZoom',on);
  $('roomZoom').hidden=!!u.focus;
  $('roomZoom').textContent=on?'Whole ship':'Zoom in';
  $('roomZoom').setAttribute('aria-pressed',String(on));
}
largeScreen.onchange=refreshZoom;
$('roomZoom').onclick=()=>{
  manualZoom=!$('scene').classList.contains('roomZoom');
  refreshZoom();
};

try { if(localStorage.getItem(guideKey)==='false') showGuide(false); } catch {}
