import { equipment, observe, record } from './observations.mjs';
import { fresh, catalog } from './fixture.mjs';
import { load, execute, acquire, operating, visibleFasteners, assistRemoval } from './model.mjs';

const el = id => document.getElementById(id);
const profile = () => el('profile').value;
const key = () => 'meridian.service-trial.' + profile();
let state;
const kitKey = 'meridian.service-trial.kit';
const kit = new Set(catalog.starter);
const sessions = new Map();
try {
  const saved = JSON.parse(localStorage.getItem(kitKey));
  if (Array.isArray(saved)) {
    for (const tool of saved) if (typeof tool === 'string' && Object.hasOwn(catalog.tools, tool)) kit.add(tool);
  }
} catch {
  // Keep the session kit in memory.
}

function selectFixture() {
  let message = '';
  state = sessions.get(profile());
  if (!state) {
    try {
      const saved = localStorage.getItem(key());
      state = saved ? load(saved) : fresh(profile());
      if (state.profile !== profile()) throw new Error('Wrong fixture');
    } catch {
      state = fresh(profile());
      message = 'Save unavailable. Starting a fresh trial.';
    }
  }
  for (const tool of state.tools) kit.add(tool);
  state = { ...state, tools: [...kit] };
  render(message);
}

function button(area, label, change, available = true) {
  const b = document.createElement('button');
  b.textContent = label;
  if (!available) b.setAttribute('aria-disabled', 'true');
  b.onclick = () => {
    try {
      state = change();
    } catch (error) {
      el('message').textContent = error.message;
      return;
    }
    sessions.set(profile(), state);
    for (const tool of state.tools) kit.add(tool);
    try {
      localStorage.setItem(kitKey, JSON.stringify([...kit]));
      localStorage.setItem(key(), JSON.stringify(state));
      render();
    } catch {
      render('Progress is in memory only.');
    }
  };
  el(area).append(b);
}

function render(message = '') {
  for (const area of ['actions', 'hardware', 'rewards']) el(area).replaceChildren();
  const { open, isolated, minutes, tools } = state;
  const status = operating(state) ? 'Running' : isolated ? 'Power isolated' : 'Stopped';
  el('status').textContent = status + ' · ' + minutes + ' min';
  el('layer').textContent = open ? 'MOTOR MOUNT' : 'SERVICE COVER';
  el('message').textContent = message || (isolated ? '' : 'Isolate power before servicing.');
  el('name').textContent = equipment[state.profile].name;
  const visible = observe(state);
  el('observation').textContent = visible.filter(f => !f.source.includes('marking')).map(f => f.detail).join(' ');
  const next = record(log, state);
  if (next.length !== log.length) updateLog(next, false);
  const toolName = id => catalog.toolNames[id];
  el('kit').textContent = 'Carrying · ' + tools.map(toolName).join(', ');
  for (const id of Object.keys(catalog.tools)) {
    if (!tools.includes(id)) button('rewards', 'Receive ' + toolName(id), () => acquire(state, id));
  }
  for (const { type, id, tight, required, available } of visibleFasteners(state)) {
    const label = (tight ? 'Release ' : 'Secure ') + id + ' · ' + required +
      (available ? '' : ' · Missing tool');
    button('hardware', label, () => execute(state, { type, id, tight: !tight }), available && isolated);
  }
  const act = (label, ...steps) => button('actions', label, () => execute(state, ...steps));
  if (!isolated) return act('Isolate power', { type: 'isolate' });
  if (!open) {
    act('Open cover', { type: 'open' });
    act('Restore power', { type: 'restore' });
    return;
  }
  const motor = Object.keys(state.motors).find(id => state.motors[id].location === 'cabin');
  if (motor) {
    button('actions', 'Assist removal', () => assistRemoval(state, motor));
  } else {
    // Restore the original leads to their previous polarity for this focused trial.
    for (const id of ['original', 'spare']) {
      act('Seat and reconnect ' + id, { type: 'mount', id },
        { type: 'connect', id: 'red', end: 'load', target: id + '.positive' },
        { type: 'connect', id: 'black', end: 'load', target: id + '.negative' });
    }
  }
  act('Seat cover', { type: 'close' });
}

for (const [id, item] of Object.entries(equipment)) {
  el('profile').add(new Option(item.name + ' · ' + id, id));
}

const journalKey = 'meridian.service-trial.journal';
let log = [];
try {
  const saved = JSON.parse(localStorage.getItem(journalKey));
  if (Array.isArray(saved) && saved.every(item => item && typeof item.detail === 'string')) log = saved;
} catch {
  // The journal also works in memory when browser storage is unavailable.
}

const explanations = {
  Exterior: 'What moves? Look for where the force comes from and what carries it. Similar motion is a clue, not proof of matching parts.',
  Structure: 'A bracket holds a part in position. The shaft transfers rotation. A part can fit the bracket and still fail to engage the shaft.',
  Electrical: 'The leads provide a path for current. Counting terminals cannot tell you the rated voltage. Look for a nameplate or catalog entry.',
  Marking: 'A recess takes a matching driver. A socket fits around an external head. Compare both shape and marked size with your kit.'
};

function showLog() {
  el('entries').replaceChildren();
  for (const { name } of Object.values(equipment)) {
    const facts = log.filter(item => item.name === name);
    if (!facts.length) continue;
    const heading = document.createElement('h3');
    heading.textContent = name;
    el('entries').append(heading);
    for (const fact of facts) {
      const row = document.createElement('p');
      row.textContent = fact.minutes + ' min · ' + fact.source + ' — ' + fact.detail;
      el('entries').append(row);
    }
    const concepts = new Set(facts.map(f => f.source.includes('marking') ? 'Marking' : f.source));
    for (const concept of concepts) {
      if (!explanations[concept]) continue;
      const help = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = concept + ' · What can I infer?';
      help.append(summary, explanations[concept]);
      el('entries').append(help);
    }
  }
  if (!log.length) el('entries').textContent = 'Inspect a machine to record evidence.';
}

function updateLog(next, reveal = true) {
  log = next;
  showLog();
  if (reveal) el('journal').open = true;
  try { localStorage.setItem(journalKey, JSON.stringify(log)); }
  catch { el('message').textContent = 'Journal is in memory only.'; }
}

el('clear').onclick = () => updateLog([]);
showLog();
el('profile').onchange = selectFixture;
el('reset').onclick = () => {
  state = { ...fresh(profile()), tools: [...kit] };
  sessions.set(profile(), state);
  try { localStorage.removeItem(key()); } catch { return render('Storage unavailable.'); }
  render();
};
selectFixture();
