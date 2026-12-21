// Tuning for the hands-on voyage. Time is in flight minutes, volume in ml.
// Store integer totals so a long flight and the same time in small steps agree.
function createStores(donorOffline) {
  const capacity=600,draw=4,refill=8,cup=60;
  const meals=3,shelfLife=90;
  const manual=new Set(['turn','open','close','end','latch','lift','install','clean']);
  const fresh=()=>({water:capacity,warm:0});

  // 10 minutes without ventilation adds one degree, up to 34 °C.
  // Shore air at each port brings the cabin back to its baseline.
  const cabin=()=>({heat:0,coffee:0});
  const hot=28;
  const heat=(s,min)=>Math.max(0,Math.min(120,s.climate.heat+min*(donorOffline(s,'fan')?1:-2)));
  const temperature=(s,min=0)=>22+Math.floor(heat(s,min)/10);

  function supplies(s) {
    const {water,warm}=s.stores;
    const remaining=meals-Math.floor(warm/shelfLife);
    const temp=temperature(s),brewer=!donorOffline(s,'coffee'),fan=!donorOffline(s,'fan');
    const reasons=[];
    if(!water) reasons.push('Empty tank');
    if(!remaining) reasons.push('No meals');
    if(!brewer) reasons.push('Brewer offline');
    if(temp>=hot) reasons.push('Hot cabin');
    const coffee=s.climate.coffee;
    const penalty=Math.max(0,reasons.length-(coffee?1:0));
    return {water,capacity,cup,meals:remaining,total:meals,
      temp,hot,fan,brewer,reasons,coffee,morale:100-25*penalty,
      cooling:!donorOffline(s,'fridge'),filtering:!donorOffline(s,'purifier'),
      dryIn:Math.ceil(water/draw),fullIn:Math.ceil((capacity-water)/refill),
      spoilIn:remaining?shelfLife-warm%shelfLife:0,
      delay:s.docked?0:penalty};
  }

  function project(s,minutes,used=0) {
    const {filtering,cooling}=supplies(s);
    const {water,warm}=s.stores;
    return {
      water:Math.min(capacity,Math.max(0,water-used+minutes*(filtering?refill:-draw))),
      warm:Math.min(meals*shelfLife,warm+(cooling?0:minutes))
    };
  }

  // Time belongs to the service state at the start of the action. The final
  // screw only restores service once the engineer has finished tightening it.
  function advance(before,next,action) {
    const used=action.type==='brew' && !donorOffline(before,'coffee')?cup:0;
    if(before.docked && action.type!=='depart') {
      next.stores.water-=used;
      if(used) next.climate.coffee=60;
      return 0;
    }
    const delay=manual.has(action.type)?supplies(before).delay:0;
    next.time+=delay;
    const minutes=next.time-before.time;
    next.stores=project(before,minutes,used);
    next.climate=next.docked?cabin():{
      heat:heat(before,minutes),
      coffee:used?60:Math.max(0,before.climate.coffee-minutes)
    };
    return delay;
  }
  return {fresh,supplies,advance,cup,cabin,hot,temperature};
}
