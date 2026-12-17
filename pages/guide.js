// Read the current view and discoveries only. The guide never executes a game action.
const lessons = {
  start: ['First watch', 'I used to fall asleep to that hum. Then the engine let out this awful whine and… nothing. Well, I don’t have a spare engine lying around. Time to take a look inside.'],
  travel: ['Getting around', 'Two minutes through each door. Funny how small this ship feels until I’ve left a screwdriver three rooms away.'],
  look: ['First impressions', 'I’ll give the outside a once-over before I start pulling things apart. A scorch mark or a loose panel could save me an afternoon.'],
  open: ['Service covers', 'Captive screws. Good. Last time I dropped one of these it rattled around in the vents for a week. Once I’ve loosened them all, I can lift the cover.'],
  clues: ['Under the cover', 'Which of these was making that noise? I’ll check them one at a time. Heat, a burnt smell, something standing still that ought to be turning…'],
  compare: ['Ratings and requirements', 'I’ll pin the requirements so I can compare them later. RPM tells me how fast it needs to turn. Torque tells me how hard it needs to twist. I need enough of both.'],
  detach: ['Disassembly', 'I’ll disconnect each lead at the motor end. That leaves the supply ends where I want them. Then it’s two mounting bolts and the motor should lift right out.'],
  salvage: ['Borrowing parts', 'Somewhere on this ship, something’s doing a very similar job. What can I live without for the rest of the trip?'],
  bench: ['At the bench', 'I’ll take a loose part out of my pouch and put it on the workbench. The catalog can tell me what it was rated for. A bench test will tell me if it still turns.'],
  fit: ['Mounts and shafts', 'I’ll try the motor in the empty mount. Even if both bolts line up, the shafts have to meet. If the diameters differ, I’ll need a collar that fits both.'],
  wire: ['The circuit', 'I need a path out and a path back. One lead from supply + to motor +, then a return lead from − to −. Cross them and the motor spins backwards.'],
  close: ['The first test', 'I nearly forgot the inner cover. I’ll seat it and tighten the screws, then do the same outside. Once I’m back at the engine controls I can try the starter.'],
  doors: ['The shortcut', 'These doors stay put if they lose power. If I borrow that control lead with the door shut, I’ll be walking the long way to bed.'],
  notes: ['My notebook', 'The discovery log has the things I’ve seen. My notes are for the things I think I know. I’ve learned to keep those separate.'],
  finish: ['Delivery', 'There’s that hum again. I think I’ll just listen to it for a second. Then we can continue the voyage and get this cargo delivered.']
};

const topicList=Object.keys(lessons);
const topicPicker=$('topics');
topicPicker.add(new Option('Follow play','auto'));
for(const [i,key] of topicList.entries()) topicPicker.add(new Option((i+1)+' · '+lessons[key][0],key));

function liveLesson() {
  const id=u.selected, focus=u.focus;
  if(u.book) return 'notes';
  if(!u.focus && !u.selected && (s.running || s.docked)) return 'finish';
  if(id==='engine' && !focus && (s.running || s.docked)) return 'finish';
  if(u.mode==='door') return 'doors';
  if(u.mode==='compare') return 'compare';
  if(['lead','wire'].includes(u.mode)) return 'wire';
  if(['fit','coupler'].includes(u.mode)) return 'fit';
  if(focus==='bench' || ['voltage','place'].includes(u.mode) || s.room==='Workshop' && !focus) return 'bench';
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
  const id=u.selected;
  const part=s.parts[id];
  const cover=s.covers[u.focus];
  switch(key) {
    case 'start':
      if(s.covers.engine.open) return 'I left the service panel open. Back to the engine, then. What have I missed in there?';
      if(s.facts.some(f=>f.id==='engine')) return 'Still quiet. I’ll give the engine another look. My notebook should have what I found the first time.';
      break;
    case 'travel':
      if(s.room==='Quarters' && !M.powered(s) && !s.doorOpen)
        return 'All the way through Engineering and the Galley just to get to bed. I’m starting to miss that door control lead.';
      if(s.room==='Galley') return 'I usually come in here for coffee. Today I’m more interested in what’s still humming.';
      if(s.room==='Quarters') return 'I came in here for a look around. If I sit on that bunk, I’m losing at least half an hour.';
      break;
    case 'look':
      if(id==='bed') return 'Half an hour with my eyes shut. I could spare that, couldn’t I?';
      if(s.covers[id]?.open) return 'I left the cover off. I can get straight back to the parts inside when I examine it again.';
      if(id==='engine' && u.cue.includes('No rotation')) return 'A click. So the starter’s getting a response. I’ll have to examine the engine up close to find out what’s stuck.';
      if(id==='engine') return 'Nothing obvious from out here. I’ll have to examine the engine up close. Where’s that service panel?';
      break;
    case 'open':
      if(cover?.screws.every(tight=>!tight)) return 'That’s the last screw loose. I can lift the service cover now.';
      if(cover?.screws.some(tight=>!tight)) return 'Nearly there. I can loosen the rest one at a time or release all the fasteners together.';
      break;
    case 'clues':
      if(id==='pump') return 'I’ve got the requirements pinned. Now I can examine the assembly itself. What’s going on under that second cover?';
      if(id && !D[id].slots) return 'I’ll inspect this one before I disturb anything. If it looks fine, I can move on to the next module.';
      break;
    case 'compare':
      if(u.mode==='compare') return 'Which of my discoveries do I want alongside this one? I can swap the reference if I’ve picked the wrong sheet.';
      if(id==='pump' && u.focus==='engine') return 'There’s a service plate here. I’ll pin it so I’ve got the speed and torque requirements handy when I’m comparing parts. Then I can examine the assembly.';
      if(s.pin && id!==s.pin) return 'Good thing I pinned that sheet. A blank entry just means I haven’t found the value yet. I’d better check before I assume anything.';
      break;
    case 'detach':
      if(s.assist) return 'I can let the disassembly assist handle the leads and bolts when I remove the motor. I still have to decide whether I can spare it.';
      if(D[id]?.kind==='wire') return s.edges[id]?.to
        ? 'I only need to disconnect the motor end of this lead. That’ll save me tracing it back to the supply later.'
        : 'That end’s free. I’ll check the other lead and the mounting bolts before I try to lift the motor.';
      if(D[id]?.kind==='motor' && !part.bolts) return Object.values(s.edges).some(e=>e.to===id)
        ? 'The bolts are out, but there’s still a lead holding on. I’ll disconnect it at the motor.'
        : 'Both bolts loose, leads clear. Now I can remove the motor and put it in my pouch.';
      break;
    case 'salvage':
      if(u.mode==='pouch') return 'What did I put in here? I can inspect a loose part now, or take it to the Workshop for a better look.';
      if(u.focus && u.focus!=='pump') return 'Empty mount. I hope I won’t miss this thing too much. I’ll head back out and take what I salvaged to the Workshop.';
      break;
    case 'bench':
      if(u.mode==='voltage') return 'I’ll check the nameplate before I set the voltage. This test gives me speed with nothing attached. It won’t tell me how much torque I’ll get under load.';
      if(part?.loc==='bench tray') return s.identified[id]
        ? 'That’s what the catalog says. I’ll collect the part when I’m done here. I’ve walked all the way back to Engineering empty-handed before.'
        : 'I’ll check the catalog for a match. If I can identify this part, I can compare its ratings with what I’ve written down.';
      if(id==='bench' && !u.focus) return 'Finally, a clear work surface. I’ll use the workbench and put a part from my pouch on the tray.';
      break;
    case 'fit':
      if(u.mode==='coupler') return 'One bore for each shaft. I’ll check both diameters before I fit the collar.';
      if(u.focus==='pump' && s.drive.pump) return 'I’ll snug down both mounting bolts so the motor can’t shift. Then I’ll check the two shaft diameters in my notebook.';
      break;
    case 'wire':
      if(u.mode==='wire') return u.port
        ? 'One end on the supply. Now for the motor terminal with the same sign. I’d rather not find out the hard way which way this spins.'
        : 'I’ll start at one of the supply terminals on the left. Then I can run this lead across to the motor.';
      break;
    case 'close':
      if(cover && !cover.open && cover.screws.some(tight=>!tight)) return 'The cover’s seated. I still need to tighten the loose screws before I step back.';
      if(u.focus==='engine') return 'That’s the inner cover taken care of. Just the outer panel to seat and fasten before I try the starter.';
      if(!u.focus && id==='engine' && u.cue.includes('backwards')) return 'Well, it turns. Just the wrong way. I’ll stop and swap the two connections at the motor.';
      if(!u.focus && id==='engine' && u.cue.includes('circuit is open')) return 'Somewhere that path breaks. I’ll trace both leads all the way from the supply to the motor.';
      if(!u.focus && id==='engine' && u.cue.includes('shafts do not engage')) return 'The motor turns but the shaft slips. I’ll check the diameters again. Maybe I can find a collar to take up the difference.';
      if(!u.focus && id==='engine') return 'All right, Meridian. Let’s hear what happens when I try the starter. Even a click would tell me something.';
      break;
    case 'doors':
      if(!M.powered(s)) return s.doorOpen
        ? 'Good thing I latched it open first. I can still get through, even with the lead missing.'
        : 'Well, that’s the long walk to bed sorted. I’ll need that lead back in my pouch before I can reconnect it.';
      if(s.doorOpen) return 'There. Latched open. If I borrow the control lead now, I can still get through.';
      break;
    case 'finish':
      if(s.docked) return s.tools.includes('voltmeter')
        ? 'Cargo delivered, new voltmeter in my kit. Next time something goes quiet I’ll have one less thing to guess about.'
        : 'Cargo delivered. Paid in full, too. I’ve had my eye on that portable voltmeter for a while…';
  }
  return lessons[key][1];
}

const guideKey='meridian.tutorial.visible';
function refreshGuide() {
  refreshZoom();
  if($('guide').hidden) return;
  const auto=topicPicker.value==='auto';
  const key=auto ? liveLesson() : topicPicker.value;
  $('lessonTitle').hidden=auto;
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
