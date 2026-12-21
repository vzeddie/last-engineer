// Tuning for the hands-on voyage. Time is in flight minutes, volume in ml.
// Store integer totals so a long flight and the same time in small steps agree.
function createStores(donorOffline) {
  const capacity=600,draw=4,refill=8,cup=60;
  const meals=3,shelfLife=90;
  const manual=new Set(['turn','open','close','end','latch','lift','install','clean']);
  const fresh=()=>({water:capacity,warm:0});

  function supplies(s) {
    const {water,warm}=s.stores;
    const remaining=meals-Math.floor(warm/shelfLife);
    return {water,capacity,cup,meals:remaining,total:meals,
      cooling:!donorOffline(s,'fridge'),filtering:!donorOffline(s,'purifier'),
      dryIn:Math.ceil(water/draw),fullIn:Math.ceil((capacity-water)/refill),
      spoilIn:remaining?shelfLife-warm%shelfLife:0,
      delay:s.docked?0:Number(water===0)+Number(remaining===0)};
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
      return 0;
    }
    const delay=manual.has(action.type)?supplies(before).delay:0;
    next.time+=delay;
    next.stores=project(before,next.time-before.time,used);
    return delay;
  }
  return {fresh,supplies,advance,cup};
}
