// In this view the beam runs down the right side of the shaft. One mm
// occupies 12 drawing units on both the etched scale and the outside jaws.
function gaugeView(id) {
  const d=D[id], gap=d.shaft*12, fixed=370, moving=fixed+gap;
  // The bore contacts face away from each other. Mirror the same taper
  // about the slider's contact plane so both pairs read the same span.
  const insideJaw='M1028 0H1172V7L1080 20H1028Z';
  const ticks=Array.from({length:48},(_,i)=>{
    const y=fixed+12*i;
    return `<path d="M910 ${y}h${i%5?21:40}" stroke="#32251c" stroke-width="2"/>
      ${i%10?'':`<text x="957" y="${y+8}" font-size="22" fill="#302419">${i}</text>`}`;
  }).join('');
  return `<div id="workbench" class="plate gauging">
    <div class="specimen" style="top:${(fixed+gap/2-(id==='cold'?185:210))/9.41}%">${motorArt(id)}</div>
    <svg class="caliper" viewBox="0 0 1672 941" aria-hidden="true">
      <defs>
        <filter id="brushed" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".042 .68" numOctaves="2" result="grain"/>
          <feColorMatrix in="grain" type="saturate" values="0" result="grey"/>
          <feComposite in="grey" in2="SourceGraphic" operator="in" result="texture"/>
          <feBlend in="SourceGraphic" in2="texture" mode="soft-light"/>
        </filter>
        <linearGradient id="alloy">
          <stop stop-color="#fff4d0"/><stop offset=".08" stop-color="#a28369"/>
          <stop offset=".28" stop-color="#dfcbb5"/><stop offset=".55" stop-color="#f7e3ca"/>
          <stop offset=".94" stop-color="#96867c"/><stop offset="1" stop-color="#52443e"/>
        </linearGradient>
        <linearGradient id="spindle" x2="0" y2="1">
          <stop stop-color="#443732"/><stop offset=".2" stop-color="#d1b29b"/>
          <stop offset=".34" stop-color="#fff7e5"/><stop offset=".5" stop-color="#9e8b7e"/>
          <stop offset=".82" stop-color="#46362f"/><stop offset="1" stop-color="#d99455"/>
        </linearGradient>
        <pattern id="knurl" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#826b55"/><path d="M0 1h5" stroke="#ffe7b8" stroke-width="2"/>
        </pattern>
      </defs>
      <rect class="gaugeShaft" x="607" y="${fixed}" width="205" height="${gap}" rx="5" fill="url(#spindle)"/>
      <path d="M806 374v${gap-8}" stroke="#2e231e" stroke-width="4"/>
      <g filter="url(#brushed)" stroke="#3b271c" stroke-width="4" fill="url(#alloy)">
        <path class="beam" d="M894 249H1028V950H894Z"/>
        <path class="fixedJaw" d="M710 370V338L792 271H894V370Z"/>
        <path class="insideFixed" transform="translate(0 ${fixed})" d="${insideJaw}"/>
      </g>
      <path d="M710 368H841M711 338L795 273H891M902 260V941" stroke="#fff0d4" stroke-width="4" fill="none"/>
      <path d="M1008 250V941" stroke="#796454" stroke-width="8"/>
      ${ticks}
      <g transform="translate(0 ${moving})">
        <g class="slider">
          <g filter="url(#brushed)" stroke="#35251a" stroke-width="4" fill="url(#alloy)">
            <path class="movingJaw" d="M710 0V32L792 100H880V0Z"/>
            <path class="insideMoving" transform="scale(1 -1)" d="${insideJaw}"/>
            <rect x="842" y="-17" width="240" height="195" rx="9"/>
            <rect x="891" y="165" width="133" height="69" rx="11"/>
            <rect x="862" y="184" width="39" height="42" rx="6" fill="url(#knurl)"/>
          </g>
          <path d="M711 2H841M711 30L794 96H841" stroke="#fff0d4" stroke-width="4" fill="none"/>
          <rect x="828" y="5" width="278" height="163" rx="16" fill="#332e2a" stroke="#171410" stroke-width="7"/>
          <rect x="849" y="23" width="237" height="85" rx="7" fill="#bdba84" stroke="#141509" stroke-width="7"/>
          <text class="lcdDigits" x="967" y="84" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="50" fill="#242419">${d.shaft.toFixed(2)} mm</text>
          <rect x="864" y="125" width="42" height="21" rx="6" fill="#c9603c"/>
          <rect x="938" y="125" width="42" height="21" rx="6" fill="#c5ae89"/>
          <rect x="1016" y="125" width="42" height="21" rx="6" fill="#658e87"/>
        </g>
      </g>
    </svg>
    <output class="gaugeReading">${d.shaft.toFixed(2)} mm</output>
    <div class="fieldNote">${name(id)}<br>${d.v} V<br><br>Ø ${d.shaft} mm</div>
    ${stationControl('lab:notes','Notebook','left:74%;width:25%;height:90%;top:5%')}
    ${B('Back to vise','lab:return','class="returnVise"')}
  </div>`;
}
