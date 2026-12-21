// One physical instance per stock line. Unsold machinery stays at the dock,
// including its captive hardware and attached parts.
function dockCatalog(D) {
  const spare=(id,name)=>({...D[id],name,parent:null,room:'Dock',sprite:id});
  return {
    spareAir:spare('air','Round motor · spare'),
    spareCold:spare('cold','Finned motor · spare'),
    spareAdapter:spare('collar','4 ↔ 5 mm adapter · spare'),
    spareLead:spare('en','18 AWG patch lead'),
    freezer:{name:'Cargo freezer',kind:'freezer',room:'Workshop',initial:'Dock',screws:2,
      slots:['ice','icep','icen']},
    ice:{...D.air,name:'Compressor motor',parent:'freezer',sprite:'air'},
    icep:{...D.ep,name:'Red freezer lead',parent:'freezer'},
    icen:{...D.en,name:'Black freezer lead',parent:'freezer'}
  };
}

function createPort(D,donorOffline,stores,evaluate,powerState) {
  const stock={
    voltmeter:{price:80,tool:'Portable voltmeter'},
    flat:{price:30,tool:'Flathead screwdriver'},
    spareLead:{price:15},spareAdapter:{price:20},spareAir:{price:60},spareCold:{price:85},
    freezer:{price:180}
  };
  const jobs={
    seed:{name:'Frozen seed stock',port:'Halden',units:10,rate:30,service:'fridge',first:91,interval:30,out:40,rest:200},
    food:{name:'Fresh produce',port:'Orchard Ring',units:8,rate:25,service:'fridge',first:25,interval:25,out:60,rest:200},
    medicine:{name:'Frozen medicines',port:'Iona Clinic',units:6,rate:60,service:'freezer',first:12,interval:12,out:60,rest:150},
    freight:{name:'Machine parts',port:'Kepler Yard',units:6,rate:15,out:60,rest:120}
  };
  const check=(ok,message)=>{if(!ok) throw Error(message);};
  const owned=(s,id)=>stock[id].tool?s.tools.includes(id):s.parts[id].loc!=='Dock';
  function buy(s,id) {
    check(s.docked && Object.hasOwn(stock,id) && !owned(s,id),'Purchase unavailable.');
    const {price,tool}=stock[id];
    check(s.credits>=price,'Not enough credits.');
    s.credits-=price;
    if(tool) s.tools.push(id);
    else s.parts[id].loc=id==='freezer'?D[id].room:'pouch';
    return (tool||D[id].name)+(tool?' purchased.':id==='freezer'?' installed in the Workshop.':' packed in my pouch.');
  }
  function manifest(s) {
    if(!s.cargo) return null;
    const {job,warm}=s.cargo;
    const spec=jobs[job];
    const {units,rate,service,first,interval}=spec;
    const lost=!service || warm<first?0:Math.min(units,1+Math.floor((warm-first)/interval));
    const good=units-lost;
    return {...spec,job,warm,good,pay:rate*good,cold:!!service && !donorOffline(s,service),
      nextLoss:service && good?first+lost*interval-warm:null};
  }
  function blocked(s,job) {
    if(!s.docked || !Object.hasOwn(jobs,job) || job==='seed' && s.chapter) return 'There’s no contract to take.';
    const {service}=jobs[job];
    if(service && job!=='seed' && donorOffline(s,service))
      return service==='fridge'?'Requires a working Galley fridge.':'Requires a working Workshop freezer.';
    if(powerState(s,'engine')!=='live' || !evaluate(s).ok) return 'I need working propulsion before departure.';
    return '';
  }
  function overheats(s,job) {
    const spec=jobs[job];
    return !!spec.service && job!=='seed' && stores.temperature(s,spec.out)>=stores.hot;
  }
  function depart(s,job) {
    const reason=blocked(s,job);
    check(!reason,reason);
    const {service,out,port}=jobs[job];
    s.cargo={job,warm:service && donorOffline(s,service)?out:0};
    s.docked=false;
    s.time+=out;
    s.receipt=null;
    s.lastFailure=null;
    s.running=job!=='seed';
    if(job==='seed') {
      s.chapter=2;
      const lead=Object.keys(s.edges).find(k=>s.edges[k].host==='pump' && s.edges[k].from==='minus' && s.edges[k].to);
      s.parts[lead].ohms=.8;
      s.lastFailure='Drive torque is inadequate under load.';
      return 'Forty minutes out of Halden, the engine labours, coughs and stops.';
    }
    // The outbound leg finishes before the cutout opens. No retroactive losses.
    if(overheats(s,job)) {
      s.trips[service]='The compressor overheated on the outbound leg.';
      return 'Heat tripped the '+service+' breaker. The shipment is warming.';
    }
    return 'One hour out. Clear course to '+port+'.';
  }
  function arrive(s) {
    check(s.running && !s.docked,'Propulsion is unavailable.');
    s.time+=jobs[s.cargo.job].rest;
    s.docked=true;
  }
  function settle(s) {
    const {job,port,good,units,rate,pay}=manifest(s);
    s.receipt={job,good,units,rate,pay};
    s.credits+=pay;
    const condition=job==='seed'?(good===units?'Seed stock delivered frozen. ':'Some seed stock thawed. '):'';
    return 'Docked at '+port+'. '+condition+good+'/'+units+' accepted · +'+pay+' credits.';
  }
  return {stock,jobs,owned,buy,blocked,overheats,depart,arrive,settle,manifest};
}
