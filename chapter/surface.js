// Service artwork uses a 720 × 380 plate. Anchors share coordinates with the
// cable paths, so resizing never separates a plug from its socket.
const palette={engine:'#ca7141',pump:'#538b9f',fan:'#b08b56',fridge:'#9eb4b1',purifier:'#429983'};
const at=(x,y,w,h)=>`left:${x/7.2}%;top:${y/3.8}%;width:${w/7.2}%;height:${h/3.8}%`;
const plate=(body)=>`<svg preserveAspectRatio="none" class="art" viewBox="0 0 720 380" aria-hidden="true">${body}</svg>`;
const repeated=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
// The frame and open cavity. A closed cover is a separate lid layer above it.
function machinery() {
  return plate(`
    <defs>
      <pattern id="mesh" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#192735"/><rect width="6" height="6" fill="#101a26"/></pattern>
      <pattern id="stripe" width="28" height="20" patternTransform="skewX(-30)" patternUnits="userSpaceOnUse"><rect width="14" height="20" fill="#efb757"/></pattern>
    </defs>
    <rect x="5" y="6" width="710" height="370" rx="22" fill="#0a111c"/>
    <rect x="8" y="5" width="704" height="360" rx="20" fill="#5e7882" stroke="#94a9a9" stroke-width="3"/>
    <rect x="16" y="14" width="688" height="344" rx="16" fill="#263a47"/>
    <rect x="28" y="26" width="664" height="320" rx="9" fill="url(#mesh)" stroke="#0b1520" stroke-width="7"/>
    ${repeated(9,i=>`<path d="M${85+i*68} 7v9m0 336v10" stroke="#243743" stroke-width="7"/>`)}
    <path d="M45 54H162L190 82H520L548 54H670M45 320H160L188 292H528L556 320H670" fill="none" stroke="#465862" stroke-width="9"/>
    <rect x="40" y="34" width="84" height="9" fill="url(#stripe)"/>
    <path d="M36 342V34H688" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="14"/>
  `);
}
function lid(host) {
  const paint=palette[host] || '#446471';
  return plate(`
    <defs><pattern id="lidStripe" width="28" height="20" patternTransform="skewX(-30)" patternUnits="userSpaceOnUse"><rect width="14" height="20" fill="#efb757"/></pattern></defs>
    <rect x="31" y="31" width="662" height="321" rx="13" fill="#000" opacity=".45"/>
    <rect x="29" y="25" width="662" height="321" rx="13" fill="${paint}" stroke="#15222c" stroke-width="6"/>
    <path d="M42 34H678" stroke="#fff" opacity=".32" stroke-width="6"/>
    <path d="M39 265H680V334H39Z" fill="#071220" opacity=".23"/>
    <path d="M117 59H603L626 84V241L602 263H118L96 241V84Z" stroke="#0f2537" stroke-width="6" fill="#1b2c39"/>
    <rect x="109" y="74" width="502" height="170" fill="#344c58"/>
    ${repeated(7,i=>`<path d="M133 ${99+i*20}h122m210 0h122" stroke="#12212c" stroke-width="10"/><path d="M133 ${105+i*20}h122m210 0h122" stroke="#76909a" stroke-width="2"/>`)}
    <rect x="281" y="91" width="158" height="131" fill="#192a35" stroke="#647985" stroke-width="4"/>
    <path d="M314 157l46-38 46 38-46-15Z M323 173l37-15 37 15-37 9Z" fill="#edbb77"/>
    <text x="360" y="206" text-anchor="middle" fill="#bdd2cb" font-size="15" letter-spacing="3">MERIDIAN</text>
    <rect x="112" y="289" width="135" height="14" fill="url(#lidStripe)"/><rect x="473" y="289" width="135" height="14" fill="url(#lidStripe)"/>
    <path d="M36 338H684V40" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="6"/>
  `);
}

function motorArt(id) {
  return `<span class="partArt motorSprite ${id}" data-rating="${D[id].v} V" aria-hidden="true"></span>`;
}

function partArt(id) {
  if(id==='old' || id==='cold') return motorArt(id);
  const d=D[id];
  const body=d.kind==='wire'?
    `<path d="M12 64C15 6 118 8 115 48S42 94 38 44 133 10 152 49" fill="none" stroke="${d.color}" stroke-width="9"/><path d="M12 58v17m140-32v17" stroke="#f5cd80" stroke-width="12"/>`:
    d.kind==='coupler'?
    `<path d="M4 21H78V10H153Q166 50 153 90H78V79H4Z" fill="#c17c35" stroke="#34261e" stroke-width="5"/>
    <path d="M7 31H76M84 21H151" stroke="#fff4c2" stroke-width="9"/>
    <path d="M7 68H76M84 78H151" stroke="#7a441f" stroke-width="10"/>
    <path d="M77 11V89M19 22V78M139 11V89" stroke="#754527" stroke-width="6"/>
    <ellipse cx="9" cy="50" rx="8" ry="24" fill="#ffcf81"/><ellipse cx="9" cy="50" rx="5" ry="12" fill="#162837"/>
    <ellipse cx="154" cy="50" rx="13" ry="38" fill="#ffcf81"/><ellipse cx="154" cy="50" rx="9" ry="20" fill="#162837"/>
    <g font-family="monospace" font-size="32" font-weight="bold" fill="#362214"><text x="39" y="61">4</text><text x="99" y="61">5</text></g>`:
    `<rect x="119" y="42" width="49" height="16" fill="#7b9097"/><rect x="119" y="44" width="49" height="5" fill="#e0e6d7"/>
    <rect x="8" y="9" width="128" height="82" rx="16" fill="#101c29"/>
    <rect x="12" y="12" width="120" height="73" rx="12" fill="${d.color}"/>
    <rect x="14" y="22" width="116" height="10" fill="#fff" opacity=".26"/>
    <rect x="16" y="14" width="112" height="5" rx="3" fill="#fff" opacity=".2"/>
    <rect x="12" y="52" width="120" height="33" rx="12" fill="#000" opacity=".2"/>
    <ellipse cx="126" cy="48" rx="7" ry="35" fill="#000" opacity=".2"/>
    <path d="M15 68h114v11H15Z" opacity=".28"/>
    ${repeated(id==='cold'?11:2,i=>`<rect x="${23+i*(id==='cold'?9:88)}" y="7" width="8" height="85" fill="#334351"/><rect x="${24+i*(id==='cold'?9:88)}" y="11" width="4" height="32" fill="#859898"/>`)}
    <rect x="40" y="34" width="61" height="29" fill="#ead6af" stroke="#353737" stroke-width="2"/>
    <text x="70" y="54" text-anchor="middle" font-size="15" font-weight="bold" fill="#243442">${d.v} V</text>
    ${d.bad?'<path d="M19 32L54 20 70 29 62 49 39 53 50 70 20 63Z" fill="#322827" opacity=".84"/>':''}`;
  return `<svg class="partArt" viewBox="0 0 170 100" aria-hidden="true">${body}</svg>`;
}
function screw(group,i,x,y,tight) {
  const bit=M.hardware[u.focus][group][i];
  const title=(tight?'Loosen ':'Tighten ')+group+' screw '+(i+1)+' · '+bit;
  return `<button class="anchor screw ${tight?'tight':'free'}" style="${at(x,y,76,76)}"
    data-turn="${group}:${i}" title="${title}" aria-label="${title}"><i></i></button>`;
}
function hatch(host) {
  if(serviceCovers[host]) return illustratedCover(host);
  const points=[[65,63],[655,311],[655,63],[65,311]];
  const screws=s.covers[host].screws;
  return machinery()+`<div class="lid">`+lid(host)+
    `<button class="anchor hatch" style="${at(360,179,501,266)}" data-piece="cover" aria-label="Lift service cover">
    <span>${screws.some(Boolean)?'SERVICE PANEL':'↑ LIFT COVER'}</span></button>`+
    screws.map((tight,i)=>screw('cover',i,...points[i],tight)).join('')+'</div>';
}

// Art landmarks in plate coordinates. The lid travels separately from the
// chassis so opening it leaves the hoses, feet and fault lamp in place.
const serviceCovers={
  engine:{points:[[62,105],[661,275],[660,105],[62,275]],bounds:[360,190,490,163]},
  pump:{points:[[123,243],[438,63]],bounds:[310,176,270,178]},
  fridge:{points:[[44,105],[676,288],[676,105],[44,288]],bounds:[360,196,548,182]}
};
function illustratedCover(host) {
  const {points,bounds}=serviceCovers[host];
  const screws=s.covers[host].screws;
  const ready=screws.every(tight=>!tight);
  return `<div class="lid">
    <button class="anchor hatch" style="${at(...bounds)}" data-piece="cover" aria-label="Lift service cover">
      ${ready?'<span>↑ Lift cover</span>':''}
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
  if(u.focus==='fridge') return [end==='from'?502:433,port==='plus'?156:215];
  if(u.focus==='pump') {
    return end==='from'?[135,port==='plus'?201:144]:[216,port==='plus'?225:118];
  }
  return [end==='from'?94:351,port==='plus'?123:253];
}
const cablePath=([x,y],[a,b])=>u.focus==='fridge'?
  `M${x},${y} C${x-10},${y+36} ${a+10},${b+36} ${a},${b}`:
  `M${x},${y} C${x+42},${y+50} ${a-45},${b+50} ${a},${b}`;
function cable(id,e,slot) {
  const pump=e.host==='pump';
  const color=pump && id==='en'?'#302d32':pump && id==='ep'?'#c8291d':D[id].color;
  const from=e.from?socket('from',e.from):[259,67+slot*79];
  const to=e.terminal?socket('to',e.terminal):[188,67+slot*79];
  if(pump && (!e.from || !e.terminal)) {
    // Four possible dangling ends, parked clear of both terminal pairs.
    const free=e.from?to:from;
    free[0]=slot%2?260:155;
    free[1]=slot<2?48:326;
  }
  if(e.host==='fridge' && (!e.from || !e.terminal)) {
    const free=e.from?to:from;
    free[0]=slot%2?585:496;
    free[1]=slot<2?83:300;
  }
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
const driveLayouts={
  pump:{body:[353,178,320,227],empty:[355,178,223,165],feet:[[356,83],[356,271]],shaft:[511,177,62,68],adapter:[511,177,74,67]},
  fridge:{body:[341,207,226,154],empty:[355,207,175,156],feet:[[299,269],[414,269]],shaft:[247,196,63,70],adapter:[247,196,78,66]},
  standard:{body:[487,190,257,172],empty:[465,190,211,174],feet:[[466,69],[466,311]],shaft:[611,190,92,96],adapter:[607,190,120,94]}
};
function drive(host) {
  const layout=driveLayouts[host]||driveLayouts.standard;
  const motor=M.motorAt(s,host), collar=s.coupling[host];
  const power=M.powerState(s,host);
  const busColor={live:'#ffbb62',isolated:'#91d7c9',tripped:'#ff8362'}[power];
  const wires=Object.entries(s.edges).filter(([,e])=>e.host===host);
  const links=wires.map(([wire,e],i)=>cable(wire,e,i));
  const pump=host==='pump';
  let html=driveLayouts[host]?'':machinery()+plate(`
    <rect x="48" y="67" width="92" height="240" rx="10" fill="#3e5764" stroke="#0b1721" stroke-width="6"/>
    <rect x="341" y="87" width="231" height="206" rx="20" fill="#203542" stroke="#5c7a85" stroke-width="6"/>
    <rect x="423" y="39" width="86" height="302" rx="12" fill="#647e89" stroke="#101d28" stroke-width="6"/>
    <rect x="583" y="174" width="114" height="32" fill="#637f89"/><rect x="583" y="178" width="114" height="8" fill="#b7cad0"/>
    <path d="M649 136V244" stroke="#986241" stroke-width="31"/><path d="M641 136V244" stroke="#d69451" stroke-width="7"/>
    <g fill="#e9dbc3" font-size="17" text-anchor="middle" font-weight="bold"><text x="94" y="194">DC</text><text x="94" y="213">BUS</text>
    </g><g fill="${busColor}">
    <circle cx="48" cy="341" r="7"/><text x="63" y="348" font-size="23" font-family="monospace" font-weight="bold">${power.toUpperCase()}</text></g>
    <path class="rotor" d="M634 157H662M634 186H662M634 215H662" stroke="#ffd59f" stroke-width="5"/>`);
  html+=motor?`<button class="anchor installed" data-piece="${motor}" aria-label="${name(motor)}" style="${at(...layout.body)}" data-key="part-${motor}">${pump?motorArt(motor):partArt(motor)}</button>`:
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
    const signY=pump?y+(port==='plus'?43:-43):y+(port==='plus'?-1:1)*(host==='fridge'?39:51);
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
  return html+links.map(a=>a[0]).join('')+links.map(a=>a[1]).join('')+probes;
}
