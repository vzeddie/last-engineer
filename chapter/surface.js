// Service artwork uses a 720 × 380 plate. Anchors share coordinates with the
// cable paths, so resizing never separates a plug from its socket.
const at=(x,y,w,h)=>`left:${x/7.2}%;top:${y/3.8}%;width:${w/7.2}%;height:${h/3.8}%`;
const plate=(body)=>`<svg preserveAspectRatio="none" class="art" viewBox="0 0 720 380" aria-hidden="true">${body}</svg>`;
function motorArt(id) {
  return `<span class="partArt motorSprite ${D[id].sprite||id}" data-rating="${D[id].v} V" aria-hidden="true"></span>`;
}

function partArt(id) {
  const d=D[id];
  if(d.detail) return brewerPart(id);
  if(d.kind==='motor') return motorArt(id);
  const body=d.kind==='wire'?
    `<path d="M12 64C15 6 118 8 115 48S42 94 38 44 133 10 152 49" fill="none" stroke="${d.color}" stroke-width="9"/><path d="M12 58v17m140-32v17" stroke="#f5cd80" stroke-width="12"/>`:
    `<path d="M4 21H78V10H153Q166 50 153 90H78V79H4Z" fill="#c17c35" stroke="#34261e" stroke-width="5"/>
    <path d="M7 31H76M84 21H151" stroke="#fff4c2" stroke-width="9"/>
    <path d="M7 68H76M84 78H151" stroke="#7a441f" stroke-width="10"/>
    <path d="M77 11V89M19 22V78M139 11V89" stroke="#754527" stroke-width="6"/>
    <ellipse cx="9" cy="50" rx="8" ry="24" fill="#ffcf81"/><ellipse cx="9" cy="50" rx="5" ry="12" fill="#162837"/>
    <ellipse cx="154" cy="50" rx="13" ry="38" fill="#ffcf81"/><ellipse cx="154" cy="50" rx="9" ry="20" fill="#162837"/>
    <g font-family="monospace" font-size="32" font-weight="bold" fill="#362214"><text x="39" y="61">4</text><text x="99" y="61">5</text></g>`;
  return `<svg class="partArt" viewBox="0 0 170 100" aria-hidden="true">${body}</svg>`;
}
function screw(group,i,x,y,tight) {
  const bit=M.hardware[u.focus][group][i];
  const title=(tight?'Loosen ':'Tighten ')+group+' screw '+(i+1)+' · '+bit;
  return `<button class="anchor screw ${tight?'tight':'free'}" style="${at(x,y,76,76)}"
    data-turn="${group}:${i}" title="${title}" aria-label="${title}"><i></i></button>`;
}
// Art landmarks in plate coordinates. The lid travels separately from the
// chassis so opening it leaves the hoses, feet and fault lamp in place.
const serviceCovers={
  coffee:{points:[[54,83],[666,83]],bounds:[408,203,353,209],label:'Lift front'},
  freezer:{points:[[170,115],[636,254]],bounds:[404,188,370,205],label:'Lift compressor shield'},
  fan:{points:[[166,187],[550,187]],bounds:[358,187,293,223],label:'Lift guard'},
  purifier:{points:[[356,90],[661,288]],bounds:[509,188,210,228],label:'Lift pump lid'},
  engine:{points:[[62,105],[661,275],[660,105],[62,275]],bounds:[360,190,490,163]},
  pump:{points:[[123,264],[438,85]],bounds:[310,176,270,178]},
  fridge:{points:[[44,105],[676,288],[676,105],[44,288]],bounds:[360,196,548,182]}
};
function hatch(host) {
  const {points,bounds,label='Lift cover'}=serviceCovers[host];
  const screws=s.covers[host].screws;
  const ready=screws.every(tight=>!tight);
  // A view through the guard must never expose live drag targets.
  const motor=host==='fan' && M.motorAt(s,host);
  const wires=host==='fan'?cables(host).map(link=>link[0]).join(''):'';
  const preview=motor?`<div class="anchor behindGuard" style="${at(...driveLayouts.fan.body)}" aria-hidden="true">${motorArt(motor)}</div>`:'';
  return `${preview}${wires}<div class="lid">
    <button class="anchor hatch" style="${at(...bounds)}" data-piece="cover" aria-label="${label}">
      ${ready?`<span>↑ ${label}</span>`:''}
    </button>
    ${screws.map((tight,i)=>screw('cover',i,...points[i],tight)).join('')}</div>`;
}

function engineInterior() {
  const modules={reg:[165,186,205,150],filter:[319,181,66,144],pump:[526,195,275,126]};
  const motor=M.motorAt(s,'pump');
  const preview=s.covers.pump.open?
    `<div class="pumpPreview" aria-hidden="true">${motor?motorArt(motor):''}</div>`:'';
  return preview+Object.entries(modules).map(([id,bounds])=>
    `<button class="anchor module ${u.selected===id?'examined':''}" style="${at(...bounds)}"
      data-module="${id}" aria-label="${name(id)}"><span>${name(id)}</span></button>`).join('');
}

const signs=['plus','minus'];
const symbol=port=>port==='plus'?'+':'−';
function socket(end,port) {
  const {supply,contacts}=driveLayouts[u.focus];
  const [x,positive,negative]=end==='from'?supply:contacts;
  return [x,port==='plus'?positive:negative];
}
function cablePath([x,y],[a,b]) {
  const bend=driveLayouts[u.focus].bend;
  return `M${x},${y} C${x+bend},${y+38} ${a-bend},${b+38} ${a},${b}`;
}
function cable(id,e,slot) {
  const pump=e.host==='pump';
  const color=pump && id==='en'?'#302d32':pump && id==='ep'?'#c8291d':D[id].color;
  const [left,right,top,bottom]=driveLayouts[e.host].parking;
  const loose=[slot%2?right:left,slot<2?top:bottom];
  const from=e.from?socket('from',e.from):loose;
  const to=e.terminal?socket('to',e.terminal):loose;
  const path=cablePath(from,to);
  const wire=plate(`<g data-cable="${id}" fill="none" stroke-linecap="round">
    <path d="${path}" stroke="#0d141e" stroke-width="22"/>
    <path d="${path}" stroke="${color}" stroke-width="14"/>
    <path d="${path}" stroke="#fff" opacity=".24" stroke-width="3" transform="translate(0 -3)"/></g>`);
  const hot=e.from==='plus' && M.powerState(s,e.host)==='live';
  const grip=(end,point,port)=>`<button class="anchor plug ${port?'seated':'loose'}${hot?' hot':''}"
    style="${at(...point,74,74)};--coat:${color}" data-key="plug-${id}-${end}" data-piece="${id}" data-end="${end}" data-point="${point}"
    aria-label="${name(id)} · ${end==='from'?'supply':'motor'} ${port?symbol(port):'loose'}${hot?' · live positive':''}"><i></i></button>`;
  return [wire,grip('from',from,e.from)+grip('to',to,e.terminal)];
}
// Each service bay has its own component footprint and fastener pattern.
// Supply and motor contacts use [x, positiveY, negativeY]. Parking gives
// dangling wires two columns and two rows away from the fixed controls.
const driveLayouts={
  freezer:{
    body:[442,191,230,162],empty:[440,191,164,145],feet:[[400,118],[460,266]],
    shaft:[551,191,65,70],adapter:[551,191,78,66],
    supply:[228,151,233],contacts:[338,151,233],bend:20,parking:[201,308,78,310]
  },
  pump:{
    body:[353,178,320,227],empty:[355,178,223,165],feet:[[356,83],[356,271]],
    shaft:[511,177,62,68],adapter:[511,177,74,67],
    supply:[135,201,144],contacts:[216,225,118],bend:42,parking:[155,260,48,326]
  },
  fridge:{
    body:[341,207,226,154],empty:[355,207,175,156],feet:[[299,269],[414,269]],
    shaft:[247,196,63,70],adapter:[247,196,78,66],
    supply:[502,156,215],contacts:[433,156,215],bend:-10,parking:[496,585,83,300]
  },
  fan:{
    body:[379,187,212,150],empty:[369,187,152,116],feet:[[341,121],[400,252]],
    shaft:[475,187,66,74],adapter:[475,187,84,68],
    supply:[208,151,225],contacts:[284,151,225],bend:22,parking:[136,219,58,320]
  },
  purifier:{
    body:[496,207,232,152],empty:[498,207,167,143],feet:[[453,137],[547,279]],
    shaft:[374,209,64,77],adapter:[374,209,85,68],
    supply:[674,157,222],contacts:[597,157,222],bend:-22,parking:[532,631,68,335]
  }
};
function cables(host) {
  return Object.entries(s.edges).filter(([,e])=>e.host===host).map(([wire,e],i)=>cable(wire,e,i));
}
function drive(host) {
  const layout=driveLayouts[host];
  const motor=M.motorAt(s,host), collar=s.coupling[host];
  const links=cables(host);
  const pump=host==='pump';
  let html='';
  html+=motor?`<button class="anchor installed" data-piece="${motor}" aria-label="${name(motor)}" style="${at(...layout.body)}" data-key="part-${motor}">${motorArt(motor)}</button>`:
    `<button class="anchor vacant" data-drop="mount" style="${at(...layout.empty)}">Empty mount</button>`;
  if(motor) {
    html+=s.mounts[host].map((tight,i)=>screw('mount',i,...layout.feet[i],tight)).join('');
    html+=collar?`<button class="anchor collar" data-piece="${collar}" aria-label="${name(collar)}" style="${at(...layout.adapter)}" data-key="part-${collar}">${partArt(collar)}
      <span class="stamp">ADAPTER<br>${D[collar].bores.join(' ↔ ')} mm</span></button>`:
      '<button class="anchor shaft" data-drop="shaft" aria-label="Fit shaft adapter" style="'+at(...layout.shaft)+'"></button>';
  }
  for(const end of motor?['from','to']:['from']) for(const port of signs) {
    const [x,y]=socket(end,port);
    const signX=host==='fridge' && port==='minus' && end==='to'?x+20:x;
    const signY=pump?y+(port==='plus'?43:-43):y+(port==='plus'?-1:1)*39;
    html+=`<button class="anchor socket" style="${at(x,y,76,76)}" data-drop="${end}:${port}" aria-label="${end==='from'?'Supply':'Motor'} ${symbol(port)}"></button>
      <b class="anchor polarity" style="${at(signX,signY,44,38)}">${symbol(port)}</b>`;
  }
  const probes=(s.probes||[]).map((point,i)=>{
    const [end,port]=point.split(':');
    if(end==='to' && !motor) return '';
    const [x,y]=socket(end,port);
    return `<b class="anchor probe ${i?'black':'red'}" style="${at(x+36,y-36,44,44)}" role="img"
      aria-label="${i?'Black':'Red'} probe on ${M.points[point]}">${i?'−':'+'}</b>`;
  }).join('');
  if(pump) html+='<span class="driveStamp" aria-hidden="true">R · MAG DRIVE</span>';
  return html+links.map(a=>a[0]).join('')+links.map(a=>a[1]).join('')+probes;
}
