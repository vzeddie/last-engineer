// Make a failed attempt a clue. Only respond to what the starter revealed.
function reconsider(message) {
  if(/backwards/.test(message)) return 'Backwards. Right. A DC motor changes direction when I swap the leads. Which terminal did I put the positive lead on?';
  if(/shafts/.test(message)) return 'I can hear the motor turning, but the pump’s still. I’ll check both shaft diameters. Maybe I left something on a tray.';
  if(/circuit is open/.test(message)) return 'No current. I’ll trace a path from the positive supply through the motor and back to negative. Where’s the gap?';
  if(/current limit/.test(message)) return 'The protection tripped. I’ll compare the current rating with the supply limit and check how thick those leads are.';
  if(/slowly|torque/.test(message)) return 'Spins fine on the bench, struggles under load. What voltage was that speed rated at? I’ll check the plate against the supply.';
  if(/shifts/.test(message)) return 'That rattle! I must have missed a mounting screw.';
  if(/empty/.test(message)) return 'Right. A bare shaft is going to have trouble turning itself.';
  return 'I get a click, then silence. I’ll isolate power and have a closer look at what’s supposed to turn.';
}

lessons.open[1]='I’ll isolate the power first. My one trusty Phillips ought to fit. I’ll keep pressure on each screw until it clicks, then lift the panel.';
lessons.detach[1]='I’ll pull the two plugs right out of the motor. Then I can loosen the mounting screws and lift the motor onto the tray.';
lessons.bench[1]='A part from my pouch goes on the fixture. The catalog gives me ratings. The supply tells me what it actually does with nothing on the shaft.';
lessons.wire[1]='One lead from supply + to motor +, then a return lead from − to −. I can pull a plug over to a socket, or tap the loose plug and then the socket.';
lessons.fit[1]='I’ll bring the motor over from my pouch to the empty mount. Two screws hold it there, but it still has to engage the shaft.';
lessons.close[1]='I’ll seat the inner cover and tighten its screws, then do the same on the outside. After that I can reconnect power and try the starter.';

function liveLesson() {
  const host=u.focus;
  if(u.mode==='door') return 'doors';
  if(s.docked || s.running) return 'finish';
  if(!host) return s.room==='Engineering'?'start':'travel';
  if(host==='bench') return 'bench';
  const c=s.covers[host];
  if(!c.open) return s.parts.old.loc!=='pump' && host==='engine' && s.drive.pump ? 'close':'open';
  if(host==='engine') {
    if(u.selected==='pump') return 'compare';
    if(s.drive.pump && s.drive.pump!=='old' && !s.covers.pump.open) return 'close';
    return 'clues';
  }
  const m=M.motorAt(s,host);
  if(!m) return host==='pump' && bag().some(k=>D[k].kind==='motor' && k!=='old')?'fit':'salvage';
  if(host!=='pump'||m==='old') return 'detach';
  if(s.parts[m].bolts<2) return 'fit';
  return Object.values(s.edges).filter(e=>e.from && e.to===m).length===2?'close':'wire';
}

function explain(key) {
  const h=u.focus, c=s.covers[h], id=u.selected;
  if(key==='doors') return !M.powered(s) && !s.doorOpen ?
    'There goes my shortcut. I’ll have to go through Engineering and the Galley to get to bed.' : lessons.doors[1];
  if(s.docked) return s.tools.includes('voltmeter')?'Cargo delivered, new voltmeter in my kit. Next time I won’t have to guess quite so much.':
    'Paid in full. I’ve been eyeing that voltmeter for weeks. Finally, I can afford it.';
  if(s.running) return lessons.finish[1];
  if(!h) {
    if(id==='bed') return 'Half an hour with my eyes shut. I could spare that, couldn’t I?';
    if(s.room==='Workshop') return 'There’s the workbench. I can check a loose part against the catalog here, or give a motor a spin.';
    if(s.room==='Engineering' && s.time) return 'Back to the engine. My notes are in the notebook and anything I left on a tray should still be there.';
    if(s.room==='Galley' || s.room==='Quarters') return 'What’s turning in here? I’ll have a look before I decide what I can do without.';
    return lessons[key][1];
  }
  if(u.held?.end) return 'That plug’s free. I’ll tap its socket or drag it over. If I pull both ends off, the whole wire goes on the tray.';
  if(h==='bench') {
    if(u.held && s.parts[id].loc==='pouch') return 'I’ll set this on the fixture. The bench has a gauge for dimensions I can’t judge by eye.';
    if(id && D[id].kind!=='motor' && s.parts[id].loc==='bench tray') return 'The gauge can tell me the dimensions. I’ll make a note of those before I put it away.';
    if(id && s.parts[id]?.loc==='bench tray') return s.identified[id]?
      'Now I can compare speed and torque. A bench test at the nameplate voltage gives me free-running speed. I’ll pack the part before I leave.' :
      'I can trace a circuit, but I can’t tell the rating just by looking. I’ll check the catalog first.';
    return lessons.bench[1];
  }
  if(u.held?.id==='collar' && M.motorAt(s,h) && c.open && !s.coupling[h]) return 'I’ll try the collar over the shaft sticking out on the right.';
  if(u.held && s.parts[u.held.id].loc===M.trays(h)) return 'I’ll tap the pouch to pack this, or leave it right here. I can come back for it later.';
  if(u.held && s.parts[u.held.id].loc==='pouch') return 'I can drop this on the tray or tap the spot it belongs in.';
  if(s.lastFailure && h==='engine' && !c.open && !s.isolated.engine) return reconsider(s.lastFailure);
  if(s.lastFailure && h==='pump' && c.open && !u.held && M.motorAt(s,h) && s.drive.pump!=='old') return reconsider(s.lastFailure);
  if(!s.isolated[h==='pump'?'engine':h]) {
    if(h!=='engine' && !M.donorOffline(s,h) && c.seated) return 'Power’s back on. Good to have that working again.';
    if(h==='engine' && key==='close') return 'All right, Meridian. I’ll try the starter. Even a click tells me something.';
    return 'First things first. I’ll isolate the power before I put a screwdriver anywhere near this thing.';
  }
  if(!c.open) {
    if(s.lastFailure && h==='engine' && c.screws.some(Boolean)) return 'I’ll back these screws out again and follow that clue.';
    const securing=c.seated && !(s.lastFailure && ['pump','engine'].includes(h));
    if(securing && c.screws.every(Boolean)) return h==='pump'?
      'Inner cover secure. I’ll go back to the main engine and seat the outer panel.' :
      'The panel’s tight. I can reconnect power now.';
    if(securing) return 'The raised screws with the little arrows are loose. I’ll hold the driver on each one to snug it down.';
    if(!s.driver) return 'Just one screwdriver in my kit. Good thing these are Phillips heads. I’ll pick it up and hold it on a screw until I hear the click.';
    if(c.screws.every(x=>!x)) return 'That’s all the screws loose. I can lift the cover by its handle now.';
    return 'The screws stay in the cover. I’ll hold the Phillips on each one until it backs out, then lift the panel.';
  }
  if(h==='engine' && !s.covers.pump.open && s.covers.pump.screws.includes(false)) return 'I’ve left the inner panel loose. Better get back in there and tighten it.';
  if(h==='engine' && id==='pump' && s.drive.pump!=='old') return s.covers.pump.open?
    'I left the circulation assembly open. I’ll go back in and pick up where I left off.' :
    'The circulation cover’s in place. I can go back in if I’ve missed something.';
  if(h==='engine' && id==='pump') return 'Warm housing. Burnt smell. I’ll pin that service plate for comparison, then take a closer look inside the circulation assembly.';
  if(key==='clues' || key==='compare') return lessons[key][1];
  if(h==='pump' && (key==='close' || key==='wire') && !s.coupling[h]) {
    const measured=M.availableFacts(s,s.drive.pump).find(f=>f.key==='Shaft diameter');
    if(measured && measured.value!==D.pump.shaft+' mm') return 'The motor shaft is '+measured.value+', the pump takes '+D.pump.shaft+' mm. I’ll need something that can grip both. What was on that motor when I found it?';
  }
  if(key==='close') return h==='engine'?'The inner cover’s on. Time to seat this outer panel and tighten the screws.':lessons.close[1];
  if(key==='salvage') {
    if(h==='pump' && contents(M.trays(h)).some(k=>D[k].kind==='motor' && k!=='old')) return 'I can try one of these motors in the empty mount. I’ll check the shaft and terminals too.';
    if(h!=='pump') return 'I’d better put anything I want to take along in my pouch. The tray stays here. I can test salvaged parts in the Workshop.';
    return 'No spare in here. What else on board has to turn something? I’ll leave the old motor on this tray and look around.';
  }
  if(key==='detach') {
    const motor=M.motorAt(s,h);
    if(Object.values(s.edges).some(e=>e.to===motor)) return 'The motor plugs are on the right ends of the leads. I’ll tug each plug away, or tap to pop it free. The supply ends can stay put.';
    if(s.parts[motor].bolts) return 'Leads clear. I’ll hold the driver on the mounting screws above and below the motor.';
    if(s.coupling[h]) return 'It’s still coupled to the shaft. I’ll slide the brass collar onto the tray first.';
    return 'That should lift right out. I’ll drag it to the tray, or tap the motor and then the tray.';
  }
  return lessons[key][1];
}
