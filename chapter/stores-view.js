// Keep the flight clock compact. Its two annunciators lead to the full log.
const duration=minutes=>minutes<60?minutes+' min':Math.floor(minutes/60)+' h'+(minutes%60?' '+minutes%60+' min':'');
const mealCount=n=>n+(n===1?' meal':' meals');
function storeClock() {
  const q=M.supplies(s),button=$('storesToggle');
  const time=String(Math.floor(s.time/60)).padStart(2,'0')+':'+String(s.time%60).padStart(2,'0');
  const detail=s.docked?s.credits+' cr':s.cargo?
    'Crate '+(s.cargo.warm?'warming '+Math.min(s.cargo.warm,M.leg.budget)+'/'+M.leg.budget+' min':'cold'):'';
  const face=s.docked?'Docked':time;
  $('flightTime').textContent=face;
  $('flightDetail').textContent=detail;
  const water=!q.water?'empty':!q.filtering?'risk':'ok';
  const food=!q.meals?'empty':!q.cooling || q.meals<q.total?'risk':'ok';
  button.dataset.water=water;
  button.dataset.food=food;
  const status='Galley stores · '+q.water+' ml clean water · '+mealCount(q.meals);
  button.title=status;
  button.setAttribute('aria-label',[status,face,detail].filter(Boolean).join(' · '));
}

function serviceHint(id) {
  if(s.parts[id].loc==='Workshop') return 'In the Workshop. I need it back in the Galley to run.';
  const power=M.powerState(s,id);
  if(power==='tripped') return 'Breaker tripped. Reset it and reconnect power.';
  if(s.covers[id].open || !s.covers[id].screws.every(Boolean)) return 'Housing open or loose. Check the drive and secure the cover.';
  if(power==='isolated') return 'Power isolated. Reconnect when it’s safe.';
  return 'Drive offline. I need to check the motor, its leads and shaft.';
}
function openStores() {
  const q=M.supplies(s),dock=s.docked;
  const water=dock && q.water<q.capacity?'Tank on standby':q.filtering?(q.fullIn?'Refilling · '+duration(q.fullIn)+' of flight to full':'Tank full'):
    q.water?'On reserve · '+duration(q.dryIn)+' left':'Tank empty';
  const food=!q.meals?'All meals spoiled':q.cooling?'Chilled':dock?'On shore power':
    'Warming · next meal spoils in '+duration(q.spoilIn);
  const foodHint=!q.cooling?serviceHint('fridge'):q.meals?
    'If cooling fails, I have '+duration(q.spoilIn)+' before the next meal spoils.':
    'The fridge is cold again. I need fresh meals from the dock.';
  const meter=(id,title,value,percent,detail,hint)=>`
    <section class="locker ${id}">
      <div class="lockerArt">${sketch(id)}</div>
      <div><h3>${title}</h3><strong>${value}</strong>
        <div class="gauge" aria-hidden="true"><i style="width:${percent}%"></i></div>
        <p>${detail}</p></div>
      <small>${hint}</small>
    </section>`;
  $('storeContents').innerHTML=
    meter('purifier','Clean water',q.water+' / '+q.capacity+' ml',100*q.water/q.capacity,water,
      q.filtering?'Purifier running. A double espresso draws '+q.cup+' ml.':serviceHint('purifier'))+
    meter('fridge','Fresh meals',q.meals+' of '+q.total,100*q.meals/q.total,food,foodHint)+
    '<p class="storesFoot">'+(dock?'Shore power and dock rations. Ship reserves hold until departure.':
      q.delay?'I’m running on fumes. Hand repairs take '+q.delay+' extra min per step.':
      'One extra minute per repair step for an empty tank, another if I lose the last meal.')+'</p>'+
    (dock && (q.water<q.capacity || s.stores.warm)?B('Restock at dock · free','resupply','class="primary"'):'');
  $('stores').showModal();
}
$('storesToggle').onclick=openStores;

// Predict the same long step the model will commit. Never tick on a repaint.
function forecast(type) {
  // execute works on a copy. A blocked departure has no projected losses.
  let next;
  try {next=M.execute(s,{type}).state;} catch {return '';}
  const minutes=next.time-s.time;
  const q=M.supplies(s),after=M.supplies(next);
  const changes=[];
  if(after.water<q.water) changes.push(after.water?after.water+' ml left':'tank empty');
  const lost=q.meals-after.meals;
  if(lost) changes.push(lost===1?'one meal spoils':lost+' meals spoil');
  return changes.length?'<small class="outlook">After '+duration(minutes)+' · '+changes.join(' · ')+'</small>':'';
}

function storeNotice(before,after,delay) {
  const a=M.supplies(before),b=M.supplies(after),lines=[];
  if(a.meals>b.meals) lines.push(b.meals?'Food spoiled. '+mealCount(b.meals)+' left.':'My last meal spoiled.');
  else if(a.cooling!==b.cooling) lines.push(b.cooling?'The fridge is cold again.':
    b.meals?'Fridge off. '+duration(b.spoilIn)+' of flight until food spoils.':'The fridge stopped.');
  else if(!b.cooling && a.spoilIn>30 && b.spoilIn<=30) lines.push('Food spoils in '+duration(b.spoilIn)+'.');
  if(a.water && !b.water) lines.push('The clean water tank ran dry.');
  else if(a.filtering!==b.filtering) lines.push(b.filtering?'I hear the purifier running again.':b.water?'On tank water. '+duration(b.dryIn)+' of flight left.':'The purifier stopped.');
  else if(!b.filtering && a.dryIn>30 && b.dryIn<=30) lines.push('Only '+duration(b.dryIn)+' of water left.');
  if(delay) lines.push('Low supplies · +'+delay+' min.');
  else if(b.delay>a.delay) lines.push('Hand repairs now take '+b.delay+' extra min.');
  return lines.join(' ');
}
