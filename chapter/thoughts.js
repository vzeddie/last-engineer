// Make a failed attempt a clue. Only respond to what the starter revealed.
function reconsider(message) {
  if(/backwards/.test(message)) return 'Backwards. Right. A DC motor changes direction when I swap the leads. Which terminal did I put the positive lead on?';
  if(/shafts/.test(message)) return 'I can hear the motor turning, but the pump’s still. I’ll check both shaft diameters. Maybe I left something on a tray.';
  if(/circuit is open/.test(message)) return 'No current. I’ll trace a path from the positive supply through the motor and back to negative. Where’s the gap?';
  if(/current limit/.test(message)) return 'The protection tripped. I’ll compare the current rating with the supply limit and check how thick those leads are.';
  if(/torque/.test(message) && s.chapter===2) return 'Bogs down again. Either this motor got weak overnight, or it isn’t getting the full twelve volts once current flows. The bench can test the motor. What tests the rest?';
  if(/torque/.test(message)) return 'It turns, then bogs down as soon as the pump pushes fuel. The adapter only joins the shafts. It can’t give me more torque.';
  if(/slowly/.test(message)) return 'I can hear every stroke. Too slow. What voltage was that speed rated at?';
  if(/shifts/.test(message)) return 'That rattle! I must have missed a mounting screw.';
  if(/empty/.test(message)) return 'Right. A bare shaft is going to have trouble turning itself.';
  return 'I get a click, then silence. I’ll isolate power and have a closer look at what’s supposed to turn.';
}

lessons.open[1]='The cover comes off either way. I’d rather isolate that bus before my screwdriver gets anywhere near the contacts.';
lessons.detach[1]='On Meridian I take the negative lead off first and put it back last. Much less exciting that way. The pouch can take the whole motor, somehow.';
lessons.bench[1]='I’ll set a part in the vise. The drawers hold the catalog, and those calipers should tell me if the shaft fits.';
lessons.wire[1]='Positive first going back on, negative last. I’ll follow the wires from the supply. Someone before me had a very personal idea of what red meant.';
lessons.fit[1]='I’ll bring the motor over from my pouch to the empty mount. Two screws hold it there, but it still has to engage the shaft.';
lessons.coldchain=['Cold chain','Halden wants frozen seed stock for their hydroponics bay. It rides in the galley fridge. The crate is insulated, but only for an hour and a half without cooling.'];
lessons.meter=['The voltmeter','Red probe, black probe. It reads the difference between two points. Across the motor, that’s what the motor gets. Along one wire, it’s what the wire itself uses up. With nothing flowing, a wire uses up nothing.'];
topicList.splice(topicList.indexOf('finish'),0,'coldchain','meter');
topicPicker.replaceChildren(new Option('Follow play','auto'),...topicList.map((key,i)=>new Option((i+1)+' · '+lessons[key][0],key)));
lessons.close[1]='I’ve taken this thing apart twice before. This time I’ll test the pump while it’s open. If the flow holds steady, I’ll bolt down the drive and close up.';

function liveLesson() {
  const host=u.focus;
  if(host==='coffee') return s.covers.coffee.open?'detach':'open';
  if(u.mode==='door') return 'doors';
  if(s.docked && !host) return s.chapter===2?'finish':'coldchain';
  if(s.running && !host) return 'finish';
  if(!host) return s.room==='Engineering'?'start':'travel';
  if(host==='bench') return 'bench';
  const c=s.covers[host];
  if(s.driver==='voltmeter' && c.open && host!=='engine') return 'meter';
  if(!c.open) return s.parts.old.loc!=='pump' && host==='engine' && s.drive.pump ? 'close':'open';
  if(host==='engine') {
    if(u.selected==='pump') return 'compare';
    if(s.drive.pump && s.drive.pump!=='old' && !s.covers.pump.open) return 'close';
    return 'clues';
  }
  const m=M.motorAt(s,host);
  if(!m) return host==='pump' && bag().some(k=>D[k].kind==='motor' && k!=='old')?'fit':'salvage';
  if(host!=='pump'||m==='old') return 'detach';
  return M.complete(s,host)?'close':'wire';
}

function explain(key) {
  const h=u.focus, c=s.covers[h], id=u.selected;
  if(h==='coffee' && s.stores.water<M.supplies(s).cup) return 'Not enough clean water for a shot. I’d better check the purifier.';
  if(h==='coffee') return coffeeThought();
  if(key==='doors') return !M.powered(s) && !s.doorOpen ?
    'There goes my shortcut. I’ll have to go through Engineering and the Galley to get to bed.' : lessons.doors[1];
  const cargo=M.manifest(s);
  if(!h && s.docked && s.room==='Workshop' && M.port.owned(s,'freezer')) return M.donorOffline(s,'freezer')?
    'The freezer by the shelves is quiet. The clinic won’t load medicines until I get it cold again.':
    'There’s frost on the rim of that new freezer. I can take the clinic run now.';
  if(!h && cargo && s.docked) {
    if(cargo.good<cargo.units) return 'They only paid me for the crates that made it. I should check the cooling gear before I take another job.';
    return cargo.job==='seed'?'Seed stock, still frozen. Somewhere on Halden a hydroponics bay gets its spring. What else is on the board?':
      'Every crate accounted for. I could put some of that money back into the ship.';
  }
  if(!h && cargo && cargo.job!=='seed' && s.running) {
    if(cargo.service && !cargo.cold && cargo.good) return 'The '+cargo.service+' is quiet. Another '+cargo.nextLoss+' minutes warm and I lose a crate. I should look at it before I fly on.';
    return 'Bound for '+cargo.port+'. I can check the manifest at the clock before I settle in for the rest of the run.';
  }
  if(s.docked && !h) {
    if(s.room==='Quarters' && M.donorOffline(s,'fan')) return 'It’s cool in port, but I remember what it was like out there with no fan. Maybe the outfitter has a motor I can use.';
    if(M.donorOffline(s,'fridge')) return 'Halden has a seed-stock run. It rides in the galley fridge, and right now that fridge isn’t cooling. The crate only holds for an hour and a half. I could get the fridge going before I sign.';
    if(!s.tools.includes('voltmeter')) return 'Paid in full. I’ve been eyeing that voltmeter for weeks. A flathead would be handy too. Then there’s Halden’s seed-stock run.';
    return 'New voltmeter in my kit. Next time I won’t have to guess quite so much. Halden’s seed-stock run is waiting when I am.';
  }
  if(cargo?.job==='seed' && !h && !s.running) {
    const left=cargo.nextLoss;
    if(M.donorOffline(s,'fridge') && left>0) return 'The fridge isn’t cooling. Another '+left+' minutes and I lose a crate.';
    if(s.room==='Engineering' && !s.covers.engine.open && /torque/.test(s.lastFailure||''))
      return 'Same motor that got us to Halden, and now it bogs down like the purifier motor did. Did it wear out overnight, or is something starving it? I’d like a way to tell those apart before I start borrowing parts.';
  }
  if(s.running && h==='engine') return 'If I back out a screw while she’s running, the panel interlock will kill propulsion. Best stop her first.';
  if(s.running && !h) return lessons.finish[1];
  if(!h) {
    if(s.room==='Quarters' && !M.supplies(s).fan) return 'It’s stuffy in here. If I leave that fan out, I’ll need a breather between every job.';
    if(id==='bed') return 'Half an hour with my eyes shut. I could spare that, couldn’t I?';
    if(s.room==='Workshop') return 'There’s the workbench. I can check a loose part against the catalog here, or give a motor a spin.';
    if(s.room==='Engineering' && s.time) return 'Back to the engine. My notes are in the notebook and anything I left on a tray should still be there.';
    if(s.room==='Galley') {
      const q=M.supplies(s);
      if(!q.filtering) return q.water?'No trickle from the filters. Just the water in the tank now. I can check it at the clock.':'The tap’s coughing up air. I need that purifier running again.';
      if(!q.cooling) return q.meals?'The fridge is quiet. Every minute it stays warm cuts into my food supply.':'Nothing left in there I’d eat. I’ll have to restock in port.';
    }
    if(s.room==='Galley' || s.room==='Quarters') return 'What’s turning in here? I’ll have a look before I decide what I can do without.';
    return lessons[key][1];
  }
  const power=M.powerState(s,h);
  if(cargo?.service===h && !s.docked && power==='tripped') return 'The compressor cut out. Six minutes for the breaker to cool, then I can reconnect it. Every warm minute counts.';
  if(cargo?.service===h && !s.docked && power==='isolated' && !c.open && c.screws.every(Boolean)) return 'Breaker’s clear. The cargo is still warming. I need to reconnect the power.';
  if(power==='tripped') return s.trips[M.sourceOf(h)]+' Well, that got my attention. I can keep working while it’s dead. Six minutes to cool and reset the breaker.';
  if(u.held?.end) return 'I can trace this one back to the bus. If I want the whole lead, I’ll grab it by this end and put it in my pouch.';
  if(h==='bench') {
    if(id && D[id].kind==='wire' && s.parts[id].loc==='bench tray' && s.parts[id].ohms>.1) return s.tools.includes('flat')?
      'Green crust on the contact face. My new flathead could scrape that back to bright metal.':
      'Green crust on the contact face. With a flat blade I could scrape it clean. Without one, this lead is finished.';
    if(u.bench?.measuring) return 'The calipers give me the shaft diameter. I’ll compare it with the bore before I try to fit it.';
    if(u.bench?.result && u.fixture && D[u.fixture].kind==='motor' && /RPM/.test(u.bench.result))
      return 'It spins on the bench. That’s with nothing on the shaft. The real test is whether it can keep fuel moving.';
    if(u.fixture && D[u.fixture].kind==='motor' && !u.held && !u.bench?.result) {
      if(!u.bench?.red || !u.bench?.black) return 'The clips are on the mat. I’ll snap both onto the motor, then check the voltage on the dial.';
      return 'Both leads are on. I’ll match the supply to the nameplate and try the red switch.';
    }
    if(s.parts[id]?.loc==='bench tray' && s.identified[id] && s.pin==='pump') {
      const target=M.availableFacts(s,s.pin).find(f=>f.key==='Required torque');
      const rating=M.availableFacts(s,id).find(f=>f.key==='Rated torque');
      if(rating && target && D[id].torque<D.pump.torque) return 'Only '+rating.value+'. The pump wants at least '+D.pump.torque+' N·m. All those revs won’t help once the line fills with fuel.';
      if(rating && target && D[id].v!==D.pump.voltage) return 'Those ratings are at '+D[id].v+' volts. What happens if I give it the pump’s '+D.pump.voltage+' instead? I can try that here.';
    }
    if(u.held && s.parts[id].loc==='pouch') return 'I’ll set this on the fixture. The bench has a gauge for dimensions I can’t judge by eye.';
    if(id && D[id].kind!=='motor' && s.parts[id].loc==='bench tray') return 'The gauge can tell me the dimensions. I’ll make a note of those before I put it away.';
    if(id && s.parts[id]?.loc==='bench tray') return s.identified[id]?
      'Now I can compare speed and torque. A bench test at the nameplate voltage gives me free-running speed. I’ll pack the part before I leave.' :
      'I can trace a circuit, but I can’t tell the rating just by looking. I’ll check the catalog first.';
    return lessons.bench[1];
  }
  if(h==='fan' && c.open && id==='fan' && M.motorAt(s,h)==='air' && !u.held &&
     M.availableFacts(s,'pump').some(f=>f.key==='Drive frame') && !M.availableFacts(s,'air').length)
    return 'That bracket looks familiar. I should check the stamp on the motor.';
  if(key==='meter') {
    const m=/Meter (.+?) → (.+?): (-?[\d.]+) V/.exec(u.cue);
    if(!m) return (s.probes||[]).length===1?'And the black probe on something else.':lessons.meter[1];
    const v=Math.abs(Number(m[3]));
    const along=m[1].slice(-1)===m[2].slice(-1) && m[1].split(' ')[0]!==m[2].split(' ')[0];
    if(/no load/.test(u.cue)) {
      if(v<.01 && along) return 'Nothing lost along that lead. But nothing’s flowing either. A bad joint only shows itself with current through it. I could leave the probes on and give it a test pulse.';
      if(v<.01) return 'Zero. Is there even any supply on this bus right now?';
      return 'Full supply with nothing flowing. That’s what I’d expect. The question is what happens under load.';
    }
    if(along) return v>.5?'That much lost along a single lead? It’s behaving like a resistor, not a wire. Something about that run is bad.':
      'Barely anything lost along that one. That lead’s doing its job.';
    if(/bus/.test(m[1]) && /bus/.test(m[2])) return 'The bus holds steady under load. The supply isn’t the problem.';
    if(v<11) return 'The motor sees less than the bus puts out. Something between the two is eating the difference.';
    return 'Close to full voltage at the motor under load. If it still bogs down, the problem isn’t what it’s being fed.';
  }
  if(D[u.held?.id]?.kind==='coupler' && power==='live' && M.complete(s,h)) return 'The shaft guard will trip if I move the adapter with that motor live. I’ll isolate it first.';
  if(D[u.held?.id]?.kind==='coupler' && M.motorAt(s,h) && c.open && !s.coupling[h]) return h==='purifier'?'The adapter goes over the shaft on the filter side.':h==='fridge'?'The shaft sticks out toward the coils. I’ll try the collar there.':'I’ll try the collar over the shaft sticking out on the right.';
  if(u.held && s.parts[u.held.id].loc===h && D[id].kind==='coupler') return 'Two different bores. Four millimetres on one end and five on the other. That little brass adapter might be worth more to me than the motor.';
  if(u.held && s.parts[u.held.id].loc===M.trays(h)) return 'I’ll tap the pouch to pack this, or leave it right here. I can come back for it later.';
  if(u.held && s.parts[u.held.id].loc==='pouch') return 'I can drop this on the tray or tap the spot it belongs in.';
  if(h==='pump' && id==='old' && c.open && s.parts.old.loc==='pump' && !s.lastFailure)
    return 'Dark varnish on the windings. Smells burnt, too. I’ll try the pump’s test supply before I pull this motor.';
  if(h==='fan' && id==='air' && c.open && s.parts.air.loc==='fan' &&
     M.availableFacts(s,'pump').some(f=>f.key==='Drive frame'))
    return 'R series. Same frame as the pump. The fuel stays behind that magnetic coupling, but can this thing turn it under load?';
  if(s.lastFailure && h==='engine' && !c.open && !s.isolated.engine) return reconsider(s.lastFailure);
  if(s.lastFailure && h==='pump' && c.open && !u.held && M.motorAt(s,h)) {
    if(s.drive.pump!=='old') return reconsider(s.lastFailure);
    if(s.lastFailure===u.cue) return 'A click. No movement, even with the test supply. And that smell from the windings…';
  }
  if(power==='live' && !c.open && c.screws.every(Boolean)) {
    if(h==='engine' && key==='close') return 'All right, Meridian. I’ll try the starter. Even a click tells me something.';
    if(h!=='engine' && !M.donorOffline(s,h) && c.seated) return 'Power’s back on. Good to have that working again.';
    if(!s.driver) return 'The bus light’s still on. I could take the cover off with my Phillips, but I’d rather isolate power before I get near those contacts.';
  }
  if(!c.open) {
    if(s.lastFailure && h==='engine' && c.screws.some(Boolean)) return 'I’ll back these screws out again and follow that clue.';
    const securing=c.seated && !(s.lastFailure && ['pump','engine'].includes(h));
    if(securing && c.screws.every(Boolean) && power==='live' && h!=='pump') return 'That’s tight. The bus is still live.';
    if(securing && c.screws.every(Boolean)) return h==='pump'?
      'Inner cover secure. I’ll go back to the main engine and seat the outer panel.' :
      'The panel’s tight. I can reconnect power now.';
    if(securing) return 'The raised screws with the gold rims are loose. I’ll hold the driver on each one to snug it down.';
    if(!s.driver) return 'Just one screwdriver in my kit. Good thing these are Phillips heads. I’ll pick it up and hold it on a screw until I hear the click.';
    if(c.screws.every(x=>!x) && h==='fan') return 'The guard’s loose. I can lift it by the wing badge.';
    if(c.screws.every(x=>!x) && h==='purifier') return 'That lid should come away now. I’ll leave the filter bowls alone.';
    if(c.screws.every(x=>!x)) return 'That’s all the screws loose. I can lift the cover by its handle now.';
    return 'The screws stay in the cover. I’ll hold the Phillips on each one until it backs out, then lift the panel.';
  }
  if(h==='engine' && id==='reg') return power!=='live'?'I can’t check the board with the bus off. At least there’s no scorching.':'Green light on the board. No scorch marks. That tells me it has power, at least.';
  if(h==='engine' && id==='filter') return 'I can see right through the filter bowl. No sludge, no flakes of rust. What else could stop the flow?';
  if(h==='engine' && !s.covers.pump.open && s.covers.pump.screws.includes(false)) return 'I’ve left the inner panel loose. Better get back in there and tighten it.';
  if(h==='engine' && id==='pump' && s.chapter===2 && M.motorAt(s,'pump') && !s.covers.pump.open) return 'Warm, but no scorch marks this time. I’ll check the drive under load.';
  if(h==='engine' && id==='pump' && s.drive.pump!=='old') return s.covers.pump.open?
    'I left the circulation assembly open. I’ll go back in and pick up where I left off.' :
    'The circulation cover’s in place. I can go back in if I’ve missed something.';
  if(h==='engine' && id==='pump') return 'Warm housing. Burnt smell. I’ll pin that service plate for comparison, then take a closer look inside the circulation assembly.';
  if(key==='clues' || key==='compare') return lessons[key][1];
  if(power==='live' && M.complete(s,h) && key==='detach') return 'Still live. The last time I pulled positive first on this ship, I welded a spanner to the casing. Negative off first. Or I could just isolate it.';
  if(h==='purifier' && s.coupling[h] && key==='detach' && id===h) return 'That little brass sleeve has two sizes stamped on it. A 4 mm motor turning a 5 mm shaft. I might want the adapter even if I leave the motor here.';
  if(key==='wire' && power==='live') {
    const connected=Object.values(s.edges).filter(e=>e.host===h && e.to);
    if(connected.some(e=>e.from==='minus')) return 'The return’s on already. Finishing with the positive could arc. I’ll isolate the bus or pull the return back out.';
    if(connected.some(e=>e.from==='plus')) return 'Positive seated. Return goes on last.';
  }
  if(key==='close' && h==='pump') {
    const loose=s.mounts.pump.some(tight=>!tight);
    if(u.pumpProved) {
      if(loose && s.mounts.pump.some(Boolean) && power!=='live') return 'One bolt left. Almost there.';
      if(loose) return power==='live'?'There’s the flow. I’ll isolate the bus before I bolt the motor down.':
        'There it is. Fuel moving through the line. Time to bolt the motor down and put the covers back.';
      return 'There it is. Fuel moving through the line. I’ll button up both covers before I try the starter.';
    }
    if(loose && power==='live') return 'The cradle can hold it for a test pulse. I’ll isolate the bus before I go near the bolts.';
    if(loose && s.mounts.pump.some(Boolean)) return 'One bolt left. The spring cradle only holds for a quick test.';
    return loose?'I’ll test the pump before I close it up. The spring cradle holds the motor for a pulse, even with the bolts loose.':
      'That feels snug. I’ll test the pump under load while I can still see it turn.';
  }
  if(h==='pump' && key==='wire' && !s.coupling[h]) {
    const measured=M.availableFacts(s,s.drive.pump).find(f=>f.key==='Shaft diameter');
    if(measured && measured.value!==D.pump.shaft+' mm') return 'The motor shaft is '+measured.value+', the pump takes '+D.pump.shaft+' mm. I’ll need something that can grip both. What was on that motor when I found it?';
  }
  if(h==='pump' && key==='wire' && !s.mounts.pump.some(Boolean)) return 'The cradle clicked in. I can wire it up and test it right here. Positive first, then the return.';
  if(key==='close') return 'The inner cover’s on. Time to seat this outer panel and tighten the screws.';
  if(key==='salvage') {
    if(h==='pump' && contents(M.trays(h)).some(k=>D[k].kind==='motor' && k!=='old')) return 'I can try one of these motors in the empty mount. I’ll check the shaft and terminals too.';
    if(h!=='pump') return 'I’d better put anything I want to take along in my pouch. The tray stays here. I can test salvaged parts in the Workshop.';
    return 'No spare in here. What else on board has to turn something? I’ll leave the old motor on this tray and look around.';
  }
  if(key==='detach') {
    const motor=M.motorAt(s,h);
    const held=M.service.restraints(s,h,motor);
    const attached=held.filter(part=>part.kind==='plug');
    if(attached.length===1) return 'One plug left on the motor. I’ll leave the far end where it is.';
    if(attached.length && h==='purifier') return 'Those leads run from the brass posts to the motor. I’ll pull the motor ends, negative first.';
    if(attached.length && h==='freezer') return 'These leads run in from the left. No compressor, no frozen cargo. Do I really need this motor?';
    if(attached.length && h==='fridge') return 'The motor plugs are just left of that cream terminal block. Negative first, then positive.';
    if(attached.length) return 'The motor plugs are on the right. Negative off first, then positive. I’ll tug them free or tap them out. The other ends can stay put.';
    if(held.some(part=>part.kind==='screw')) return 'Leads clear. I can see where the mounting screws hold the motor down.';
    if(s.coupling[h]) return 'It’s still coupled to the shaft. I’ll slide the brass adapter off first.';
    return 'That should lift right out. Into the pouch if it’s coming with me, onto the tray if it’s staying here.';
  }
  return lessons[key][1];
}
