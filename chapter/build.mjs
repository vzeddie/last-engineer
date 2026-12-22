// Compose a standalone page from the existing simulation and pixel deck, with
// a separate controller. No classic service UI or save is loaded in this page.
import {readFileSync} from 'node:fs';

export function chapter(read,classic,menu) {
  // Embed each texture once so the downloadable voyage also works offline.
  const textures=['closed','interior','cradle','burnt','spare','galley','quarters','filtration','station','gauge','kit','orbit','cabins','relocated','machines','crew','coffee'].map(key=>{
    const file=new URL('./art/'+key+'.webp',import.meta.url);
    return '--'+key+':url(data:image/webp;base64,'+readFileSync(file,'base64')+')';
  }).join(';');
  const portion=(text,start,end)=>{
    const i=text.indexOf(start),j=text.indexOf(end,i+start.length);
    if(i<0 || j<0) throw Error('Missing chapter boundary '+start);
    return text.slice(i,j);
  };
  const model=portion(classic,'<script>','</script>');
  const head=portion(classic,'<!DOCTYPE html>','</style>');
  const guide=read('pages/guide.js');
  const js=[
    '(()=>{',
    read('chapter/modules.js'),
    read('chapter/service.js'),
    read('chapter/stores.js'),
    read('chapter/port.js'),
    read('chapter/model.js'),
    read('chapter/controller.js'),
    read('chapter/stores-view.js'),
    read('chapter/port-view.js'),
    portion(read('pages/rooms.js'),'function pixelRoom','function select('),
    read('pages/ship.js'),
    'const freezerImage=new Image();freezerImage.src="data:image/svg+xml;base64,'+
      readFileSync(new URL('./art/freezer.svg',import.meta.url),'base64')+'";',
    read('chapter/deck-art.js'),
    read('chapter/surface.js'),
    read('chapter/brewer.js'),
    read('chapter/bench.js'),
    read('chapter/caliper.js'),
    read('chapter/kit.js'),
    read('chapter/driver.js'),
    read('chapter/input.js'),
    portion(guide,'const lessons','function liveLesson'),
    read('chapter/thoughts.js'),
    portion(guide,'const guideKey=','const largeScreen=').replace('meridian.tutorial.visible','meridian.hands.guide'),
    read('chapter/camera.js'),
    read('chapter/watch.js'),
    guide.slice(guide.indexOf('try { if(localStorage.getItem(guideKey)')),
    "document.documentElement.style.setProperty('--turn-time',holdMs+'ms');render();if(firstVisit) firstWatch.show();})();"
  ].join('\n');
  const chapterMenu=menu.replaceAll('meridian06','meridian.hands.v1')
    .replaceAll('v0.6','Hands-on')
    .replace('Hands-on · Chapter 01','Hands-on · Meridian')
    .replace('<summary>Release notes · may contain spoilers</summary>',`<summary>Release notes · may contain spoilers</summary>
      <p>Take freight jobs after delivery. Each intact crate earns credits. Buy spares or a serviceable freezer in the Outfitter. Salvaging the cabin fan or brewer affects morale.</p>`)
    .replace('<h3>On board</h3>',`
      <h3>Discovery</h3>
      <details id="interactions"><summary>Interactive items</summary><ul id="itemList"></ul></details>
      <label class="hintSwitch"><input type="checkbox" id="showHints"> Show interaction labels</label>
      <h3>On board</h3><button id="replayWatch">Replay opening</button><p><a href="./classic.html">Classic voyage · previous save</a></p>`)
    .replace('The trial has its own toolkit, journal and progress.', 'Each voyage and the trial keep separate saves.')
    .replace(/<summary>How to play<\/summary>[\s\S]*?<\/details>/,`<summary>How to play</summary>
    <p>Pinch or scroll over the ship to zoom and drag to look around. Whole ship shows the entire deck. Tap a door to walk through it. Tap Highlight or press H to see destinations and nearby equipment. Menu → Interactive items lists the controls you can reach here. Tap a machine to inspect it.</p>
    <p>Tap the flight clock to check cargo, morale, cabin heat and Galley stores. Amber means a service is offline or food has spoiled. Red means empty. Time passes only when you act. Secure the covers, reconnect power and return equipment to its room to restore service. Restock at the dock through the clock.</p>
    <p>Isolating power prevents arcs. Pick up the Phillips from the tool roll below the machine and hold each screw until it clicks. Select the tool above the machine to put it away. Lift the cover. Hold again to tighten after seating the cover.</p>
    <p>Tap a motor to see what still holds it. Pull a plug away or tap it. Drag loose plugs to sockets. Move parts straight to the pouch or leave them on the local tray. You can also select a part and then its destination with taps or Enter. Hold Space on focused screws.</p>
    <p>In the Galley, the orange switch brews espresso. Open the brewer to trace the water path. Select a part to see what holds it. Tap a plug or spring clip to release or refit it. The hose needs a fitting at each end. Live plugs trip the brewer breaker.</p>
    <p>Meridian’s live drives can trip their breaker if you disturb a mount with the circuit connected, remove positive first or reconnect positive last. Follow the actual supply leads. A reset costs six flight minutes and leaves the drive isolated. These rules model the fictional ship only.</p>
    <p>Test pulse checks the exposed pump under load before you close the covers. It uses a separate protected supply.</p>
    <p>A broken brewer, a cabin at 28 °C or above, an empty tank and spoiled meals each cost 25 morale. Every 25 points lost adds one minute per manual repair step in flight. Coffee offsets one penalty for an hour.</p>
    <p>At the dock, open Contracts for the next run or Outfitter for tools, spare parts and a freezer. Each crate that survives earns credits. Check the payment forecast before flying on. If the compressor trips, I can let the breaker cool, reset it and reconnect power.</p>
    <p>After delivery, the voltmeter reads between any two contacts you tap. Leave the probes on and run a test pulse to read under load.</p>
    <p>Put a part in the vise. Check the catalog drawers or measure a shaft with the calipers. Tap the red and black clips, turn the dial and press the red switch for a protected test. Pin a sheet to compare parts. Save notes in Notebook. Toggle sounds in Engineer settings.</p></details>`)
    .replace("menu.querySelector('a').remove();", "menu.querySelectorAll('a').forEach(link=>link.remove());");
  return head.replace('v0.6','Hands-on')+':root{'+textures+'}'+read('chapter/chapter.css')+read('chapter/engine.css')+read('chapter/fridge.css')+read('chapter/donors.css')+read('chapter/bench.css')+read('chapter/interface.css')+read('chapter/brewer.css')+read('chapter/deck.css')+read('chapter/stores.css')+read('chapter/port.css')+read('chapter/watch.css')+'</style></head><body>'+
    read('chapter/main.html')
      .replace('@@WATCH_TRACK@@','data:audio/mpeg;base64,'+readFileSync(new URL('./audio/watch.mp3',import.meta.url),'base64'))
      .replace('@@GUIDE@@',read('pages/guide.html').replace('<button id="roomZoom"',`
      <button id="highlight" aria-pressed="false" aria-keyshortcuts="H" title="Highlight interactive items (H)">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="4"/>
        </svg>Highlight</button>
      <button id="roomZoom"`))+model+'</script><script>'+js+'</script>'+
    chapterMenu+'<script>'+read('chapter/interactions.js')+'</script></body></html>';
}
