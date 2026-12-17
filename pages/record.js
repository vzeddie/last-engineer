// A return to an earlier condition is new evidence, even if the value was seen before.
function record(s,id,f) {
  const last = s.facts.findLast(x => x.id===id && x.key===f.key && x.source===f.source);
  if(last?.value!==f.value) s.facts.push({id,...f,...origin(id),time:s.time});
}
