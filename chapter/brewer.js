// The front, empty casing and loose parts share one atlas. Extract the loose
// silhouettes once so that the pouch, vise and notebook show the same sprite.
function brewerSprites(sheet) {
  const crops={solenoid:[294,962,367,209],coil:[680,925,257,260],cutoff:[965,1013,277,83]};
  for(const [id,[x,y,w,h]] of Object.entries(crops)) {
    const canvas=document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    canvas.getContext('2d').drawImage(sheet,x,y,w,h,0,0,w,h);
    document.documentElement.style.setProperty('--'+id,'url('+canvas.toDataURL()+')');
  }
}

function brewerPart(id) {
  if(id==='tube') return `<svg class="partArt" viewBox="0 0 180 80" aria-hidden="true">
    <path d="M10 42H170" stroke="#26170f" stroke-width="36"/>
    <path d="M10 42H170" stroke="#a97940" stroke-width="29"/>
    <path d="M10 32H170" stroke="#f6d9a6" stroke-width="5"/>
    <path d="M20 42H160" stroke="#50351b" stroke-dasharray="2 9" stroke-width="26"/>
    <path d="M2 42H28 M152 42H178" stroke="#916139" stroke-width="46"/>
    <path d="M2 29H28 M152 29H178" stroke="#ffda88" stroke-width="10"/>
    <path d="M12 42H22 M158 42H168" stroke="#36241d" stroke-width="50"/></svg>`;
  return '<span class="partArt brewerPart" style="background-image:var(--'+id+')" aria-hidden="true"></span>';
}

const brewerSeats={
  pump:[181,143,183,123,'Pump'],heater:[539,143,164,124,'Heater'],
  line:[360,143,175,93,'Hose'],fuse:[360,260,145,90,'Fuse']
};
// Fixed lines stop at the sockets. The short links move with the captive
// plugs and clips. A removed hose leaves two separate brass ferrules.
function brewerPlumbing() {
  const l=s.latches.coffee;
  const run=(d,color,shine,width)=>`<g fill="none" stroke-linejoin="round">
    <path d="${d}" stroke="#140c07" stroke-width="${width+4}"/>
    <path d="${d}" stroke="${color}" stroke-width="${width}"/>
    <path d="${d}" stroke="${shine}" stroke-width="${width/5}" transform="translate(-1 -2)"/></g>`;
  const copper=d=>run(d,'#99522a','#ffc580',14);
  const harness=d=>run(d,'#7a1d10','#e06428',9);
  let lines=copper('M64 143H102 M605 133H654')+
    harness('M65 321H89Q113 321 113 296V260 M607 260V296Q607 321 631 321H655')+
    run('M300 260H276V342 M421 260H441V326H582Q607 326 607 295V276','#947340','#f4ddaa',7);
  if(s.parts.coil.loc==='coffee') lines+=copper('M433 143H500 M575 133H619');
  if(s.parts.solenoid.loc==='coffee') lines+=copper('M248 143H278');
  if(l.pumpPlug) lines+=harness('M113 255V210L145 172');
  if(l.heatPlug) lines+=harness('M607 255V216H569V185');
  if(l.pumpClip) lines+=run('M220 245V173','#858179','#ebe7dd',15);
  if(l.heatClip) lines+=run('M495 245V175','#858179','#ebe7dd',15);
  return plate(lines);
}

function brewerView() {
  if(!s.covers.coffee.open) {
    return hatch('coffee')+`<button class="anchor brewButton" data-action="brew"
      aria-label="Brew espresso, 3 minutes" style="${at(635,268,95,122)}"><span>Brew</span></button>`;
  }
  let html=brewerPlumbing();
  for(const [key,[x,y,w,h,label]] of Object.entries(brewerSeats)) {
    const id=M.service.occupant(s,'coffee',key);
    const attr=id?'data-key="part-'+id+'" data-piece="'+id+'" aria-label="'+name(id)+'"':
      'data-drop="seat:'+key+'" aria-label="Empty '+label.toLowerCase()+' seat"';
    html+=`<button class="anchor moduleSeat ${id?'':'vacant'}" style="${at(x,y,w,h)}" ${attr}>${id?partArt(id):label}</button>`;
  }
  for(const [key,x,label,seat] of [
    ['pumpPlug',113,'Pump plug','pump'],['pumpClip',220,'Pump clip','pump'],
    ['heatClip',495,'Heater clip','heater'],['heatPlug',607,'Heater plug','heater']
  ]) {
    const closed=s.latches.coffee[key];
    const plug=key.endsWith('Plug');
    const text=(closed?'Release ':'Seat ')+label;
    html+=`<button class="anchor catch ${plug?'terminal':'spring'}" style="${at(x,260,104,94)}"
      data-action="latch:${key}" aria-pressed="${closed}" aria-label="${text}"
      ${M.service.occupant(s,'coffee',seat)?'':'disabled'}><i></i><span>${closed?'':'+ '}${plug?'Plug':'Clip'}</span></button>`;
  }
  return html;
}

function coffeeThought() {
  const c=s.covers.coffee;
  if(M.powerState(s,'coffee')==='tripped') return 'That flash woke me up. I’ll give the breaker a minute. Or six.';
  if(!c.open && M.powerState(s,'coffee')==='isolated') return 'No morning coffee. I can feel myself dragging already. Better reconnect it once the front is secure.';
  if(!c.open && s.climate.coffee && !M.donorOffline(s,'coffee')) return 'That first hot sip. I can put up with a lot for an hour after that.';
  if(!c.open) return c.seated && c.screws.includes(false)?'I’ll snug the front down before I try the switch.':
    'Someone put a coffee ring on the coffee machine. Probably me. I could make a cup, or see what’s behind those two big screws.';
  if(M.powerState(s,'coffee')==='live') return 'That lamp’s still on. I’d rather isolate the brewer than pull a live plug.';
  if(u.selected==='solenoid') return 'A coil around a plunger. That explains the knocking sound. No spinning shaft in this one.';
  if(u.selected==='cutoff') return 'One tiny fuse between me and a hot cup of coffee. It sits right against the heater.';
  if(s.parts.tube.loc==='coffee') return 'The hose runs straight from the pump to the heater. I’ll have to pull it off before either one can come out.';
  if(s.parts.solenoid.loc!=='coffee'||s.parts.coil.loc!=='coffee') return 'That hose needs a fitting at each end. I’ll seat both units before I push it back on.';
  return 'The silver clips hold the parts still. The red plugs carry the current. Easy to forget one under the cover.';
}
