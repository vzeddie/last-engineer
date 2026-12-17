import { operating, visibleFasteners } from './model.mjs';

// These are visible clues for the trial, independent of any hidden catalog ratings.
export const equipment = {
  basic: { name: 'Cabin fan', clue: 'A rotor behind a grille moves air across the bunks.' },
  mixed: { name: 'Galley vent', clue: 'Curved blades draw steam through a mesh filter.' },
  specialist: { name: 'Cabinet cooler', clue: 'Air passes over a row of metal fins.' },
  industrial: { name: 'Cargo extractor', clue: 'A large impeller draws air into a duct.' }
};

export function observe(state) {
  const { name, clue } = equipment[state.profile];
  const hardware = visibleFasteners(state);
  const facts = [];
  const add = (source, detail) => facts.push({ name, source, detail, minutes: state.minutes });
  if (!state.open) {
    add('Exterior', clue);
    if (operating(state)) add('Operation', 'There is a steady hum and a stream of air.');
  } else if (hardware.length) {
    add('Structure', 'Two mounting points hold a motor in line with the rotor shaft.');
    const connected = Object.values(state.leads).filter(lead => lead.load).length;
    add('Electrical', connected + ' of 2 motor terminals have leads attached. The voltage rating is unknown.');
  } else {
    add('Structure', 'The motor mount is empty.');
  }
  for (const item of hardware) {
    const layer = state.open ? 'Mount' : 'Cover';
    add(layer + ' marking · ' + item.id, item.required);
  }
  return facts;
}

// Compare with the most recent observation of each feature so A → B → A survives.
export function record(log, state) {
  const next = [...log];
  for (const fact of observe(state)) {
    const last = next.findLast(entry => entry.name === fact.name && entry.source === fact.source);
    if (last?.detail !== fact.detail) next.push(fact);
  }
  return next;
}
