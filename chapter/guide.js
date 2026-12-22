// Dismissing a single thought is temporary. Tutorial is the saved preference.
const guideKey='meridian.hands.guide';
const bubble=$('guide'),topicsButton=$('thoughtTopics');
let guideEnabled=true, lastThought, dismissed=false;
try {guideEnabled=localStorage.getItem(guideKey)!=='false';} catch {}

function portrait() {
  if(!deckArt.crew) return;
  const canvas=$('speaker'),ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(deckArt.suit(),95,0,280,280,0,0,144,144);
}
deckArt.ready.then(portrait);

function refreshGuide() {
  updateThought();
  // Measure after the bubble wraps. A provisional frame would clamp a
  // saved pan twice when returning from the service view on a phone.
  refreshZoom();
}
function updateThought() {
  const auto=topicPicker.value==='auto';
  const key=auto?liveLesson():topicPicker.value;
  const text=auto?explain(key):lessons[key][1];
  const changed=text!==lastThought;
  if(changed) dismissed=false;
  lastThought=text;
  bubble.hidden=!guideEnabled || dismissed;
  $('guideToggle').setAttribute('aria-expanded',String(!bubble.hidden));
  if(bubble.hidden) return;
  portrait();
  $('lessonTitle').hidden=auto;
  $('lessonTitle').textContent=lessons[key][0];
  bubble.dataset.topic=auto?key:'reading';
  if(changed || $('lessonBody').textContent!==text) {
    $('lessonBody').textContent=text;
    $('lessonText').scrollTop=0;
    if(!reducedMotion.matches) $('lessonText').animate([
      {opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}
    ],{duration:210});
  }
  $('nextLesson').textContent=key==='finish'?'Done':'Next';
}
function setTopics(open) {
  $('topicControls').hidden=!open;
  topicsButton.setAttribute('aria-expanded',String(open));
}
function showGuide(visible) {
  guideEnabled=visible;
  dismissed=false;
  setTopics(false);
  topicPicker.value='auto';
  try {localStorage.setItem(guideKey,String(visible));} catch {}
  refreshGuide();
}
$('guideToggle').onclick=()=>showGuide(bubble.hidden);
$('dismissThought').onclick=()=>{
  setTopics(false);
  topicPicker.value='auto';
  updateThought();
  dismissed=true;
  bubble.hidden=true;
  refreshZoom();
  $('guideToggle').setAttribute('aria-expanded','false');
  $('guideToggle').focus({preventScroll:true});
};
topicsButton.onclick=()=>setTopics($('topicControls').hidden);
topicPicker.onchange=refreshGuide;
$('nextLesson').onclick=()=>{
  const key=topicPicker.value==='auto'?liveLesson():topicPicker.value;
  topicPicker.value=key==='finish'?'auto':topicList[topicList.indexOf(key)+1];
  if(key==='finish') setTopics(false);
  refreshGuide();
};
