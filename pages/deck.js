// Directed from the aft wall of one room toward the forward wall of its neighbor.
const doors = [
  { from:'Engineering', to:'Workshop' },
  { from:'Engineering', to:'Galley' },
  { from:'Galley', to:'Quarters' },
  { from:'Workshop', to:'Quarters', shortcut:true }
];

function upgradeDeck(state) {
  state.parts.doorLead ??= { loc:'doorControl', bolts:0 };
  state.doorOpen ??= false;
  return state;
}

function powered(state) {
  return state.parts.doorLead.loc === 'doorControl';
}

function route(state, destination) {
  const queue = [[state.room]];
  const visited = new Set([state.room]);
  for (const path of queue) {
    const here = path.at(-1);
    if (here === destination) return path;
    for (const door of doors) {
      if (door.shortcut && !powered(state) && !state.doorOpen) continue;
      const next = here === door.from ? door.to : here === door.to ? door.from : null;
      if (!next || visited.has(next)) continue;
      visited.add(next);
      queue.push([...path, next]);
    }
  }
  err('No open route to that room.');
}

function travel(state, destination) {
  const path = route(state, destination);
  const minutes = (path.length - 1) * 2;
  step(state, minutes);
  state.room = destination;
  return path.join(' → ') + ' · ' + minutes + ' min';
}

function serviceDoor(state, operation) {
  if (!['Workshop','Quarters'].includes(state.room)) err('Approach the shortcut first.');
  const lead = state.parts.doorLead;
  switch (operation) {
    case 'cycle':
      if (!powered(state)) err('The controls have no power.');
      state.doorOpen = !state.doorOpen;
      step(state);
      return state.doorOpen ? 'The panels slide apart and latch open.' : 'The panels slide shut.';
    case 'salvage':
      if (!powered(state)) err('The control lead is missing.');
      lead.loc = 'pouch';
      step(state, 3);
      return 'Door control lead placed in pouch. The door stays ' + (state.doorOpen ? 'open.' : 'closed.');
    case 'restore':
      if (lead.loc !== 'pouch') err('Bring the control lead back to the door.');
      lead.loc = 'doorControl';
      step(state, 3);
      return 'Pneumatic controls restored.';
    default: err('Unknown door operation.');
  }
}
