import { rig, catalog } from './fixture.mjs';

const { host, inventory, definitions } = rig;
const spec = id => definitions[inventory[id]];
const housing = spec(host);
const motorIds = Object.keys(inventory).filter(id => id !== host && spec(id).mount);
const wireIds = Object.keys(inventory).filter(id => spec(id).ends);
const installed = s => motorIds.find(id => s.motors[id].location === host);
const all = (group, value) => Object.values(group).every(x => x === value);

function requireState(ok, reason) {
  if (!ok) throw new Error(reason);
}

function keys(record, ids) {
  requireState(record && typeof record === 'object' && !Array.isArray(record) &&
    Object.keys(record).length === ids.length && ids.every(id => Object.hasOwn(record, id)),
    'Invalid inventory or fields');
}

function checkHardware(group, ids) {
  keys(group, ids);
  for (const value of Object.values(group)) requireState(typeof value === 'boolean', 'Invalid fastener');
}

// One fixed housing. The motor location is the sole record of mount occupancy.
function validate(s) {
  keys(s, ['version', 'profile', 'tools', 'minutes', 'isolated', 'open', 'screws', 'bolts', 'motors', 'leads']);
  requireState(s.version === 2, 'Unsupported save version');
  requireState(typeof s.profile === 'string' && Object.hasOwn(catalog.profiles, s.profile), 'Unknown hardware profile');
  requireState(Array.isArray(s.tools) && new Set(s.tools).size === s.tools.length &&
    s.tools.every(id => typeof id === 'string' && Object.hasOwn(catalog.tools, id)), 'Invalid toolkit');
  requireState(Number.isSafeInteger(s.minutes) && s.minutes >= 0, 'Invalid clock');
  requireState(typeof s.open === 'boolean' && typeof s.isolated === 'boolean', 'Invalid housing');
  checkHardware(s.screws, housing.cover);
  checkHardware(s.bolts, housing.bolts);
  if (s.open) requireState(all(s.screws, false), 'Release cover screws');
  if (!s.isolated) requireState(!s.open && all(s.screws, true), 'Secure the cover before restoring power');

  keys(s.motors, motorIds);
  for (const id of motorIds) {
    const part = s.motors[id];
    keys(part, ['location', 'damaged']);
    requireState(typeof part.damaged === 'boolean', 'Invalid condition');
    requireState([host, 'pouch'].includes(part.location), 'Unknown location');
    if (part.location === host) {
      requireState(installed(s) === id, 'Mount occupied');
      requireState(spec(id).mount === housing.mount, 'Incompatible mount');
    }
  }
  if (!installed(s)) requireState(all(s.bolts, false), 'Release mount bolts');

  keys(s.leads, wireIds);
  const occupied = new Set();
  for (const wire of wireIds) {
    const ends = spec(wire).ends;
    keys(s.leads[wire], Object.keys(ends));
    for (const [end, target] of Object.entries(s.leads[wire])) {
      if (target === null) continue;
      requireState(typeof target === 'string', 'Invalid endpoint');
      const [id, port] = target.split('.');
      const owner = end === 'supply' ? host : installed(s);
      requireState(owner && id === owner && target === id + '.' + port, 'Endpoint outside assembly');
      requireState(spec(id).ports[port] === ends[end], 'Incompatible port');
      requireState(!occupied.has(target), 'Port occupied');
      occupied.add(target);
    }
  }
  return s;
}

export function load(json) {
  const state = JSON.parse(json);
  if (state?.version === 1) {
    keys(state, ['version', 'minutes', 'isolated', 'open', 'screws', 'bolts', 'motors', 'leads']);
    return validate({ ...state, version: 2, profile: 'basic', tools: [...catalog.starter] });
  }
  return validate(state);
}

// Structural connectivity only. Electrical load and performance remain outside this experiment.
export function operating(s) {
  const id = installed(s);
  if (s.isolated || !id || !all(s.bolts, true) || s.motors[id].damaged) return false;
  if (spec(id).shaftMM !== housing.shaftMM) return false;
  return ['positive', 'negative'].every(port => wireIds.some(wire =>
    s.leads[wire].supply === host + '.' + port && s.leads[wire].load === id + '.' + port));
}

// Acquisition is a scenario event. Service actions cannot grant their own tools.
export function acquire(state, tool) {
  return validate({ ...structuredClone(state), tools: [...state.tools, tool] });
}

// Only expose hardware visible in the current layer.
export function visibleFasteners(s) {
  const group = s.open ? 'bolts' : 'screws';
  if (s.open && !installed(s)) return [];
  const drives = catalog.profiles[s.profile][group];
  return Object.entries(s[group]).map(([id, tight]) => ({
    id, tight, type: s.open ? 'bolt' : 'screw',
    required: catalog.labels[drives[id]],
    available: s.tools.some(tool => catalog.tools[tool].includes(drives[id]))
  }));
}

function setFlag(s, group, id, value) {
  const fastener = visibleFasteners(s).find(item => item.id === id);
  requireState(fastener, 'Unknown fastener');
  requireState(fastener.available, 'Requires ' + fastener.required);
  requireState(typeof value === 'boolean' && group[id] !== value, 'Invalid or unchanged state');
  group[id] = value;
}

function apply(s, action) {
  const { type, id, tight, end, target } = action;
  if (type === 'isolate' || type === 'restore') {
    requireState(s.isolated !== (type === 'isolate'), 'Power already set');
    s.isolated = type === 'isolate';
    return 1;
  }
  requireState(s.isolated, 'Isolate power first');
  if (type === 'screw') {
    requireState(!s.open, 'Seat the cover');
    setFlag(s, s.screws, id, tight);
    return 1;
  }
  if (type === 'open' || type === 'close') {
    requireState(s.open !== (type === 'open'), 'Cover already set');
    s.open = type === 'open';
    return 1;
  }
  requireState(s.open, 'Open the cover');
  switch (type) {
    case 'bolt':
      requireState(installed(s), 'Empty mount');
      setFlag(s, s.bolts, id, tight);
      return 1;
    case 'connect':
    case 'disconnect': {
      requireState(wireIds.includes(id) && ['supply', 'load'].includes(end), 'Unknown lead end');
      if (type === 'disconnect') {
        requireState(s.leads[id][end] !== null, 'Already disconnected');
        s.leads[id][end] = null;
      } else {
        requireState(s.leads[id][end] === null, 'Disconnect lead first');
        requireState(typeof target === 'string', 'Select a port');
        s.leads[id][end] = target;
      }
      return 1;
    }
    case 'remove':
      requireState(id && installed(s) === id, 'Motor not installed');
      requireState(all(s.bolts, false), 'Release mount bolts');
      requireState(wireIds.every(w => !s.leads[w].load), 'Disconnect motor leads');
      s.motors[id].location = 'pouch';
      return 3;
    case 'mount':
      requireState(motorIds.includes(id) && !installed(s), 'Mount occupied or motor unavailable');
      s.motors[id].location = host;
      return 3;
    default: throw new Error('Unknown action');
  }
}

// Publish only a completely validated result, including the clock.
export function execute(state, ...actions) {
  const next = structuredClone(validate(state));
  for (const action of actions) {
    next.minutes += apply(next, action);
    validate(next);
  }
  return next;
}

// Assistance can only finish repetitive work on the selected, accessible assembly.
export function assistRemoval(state, id) {
  requireState(state.isolated && state.open && motorIds.includes(id) && installed(state) === id,
    'Select an accessible installed motor');
  const steps = [];
  for (const wire of wireIds) {
    if (state.leads[wire].load) steps.push({ type: 'disconnect', id: wire, end: 'load' });
  }
  for (const bolt of housing.bolts) {
    if (state.bolts[bolt]) steps.push({ type: 'bolt', id: bolt, tight: false });
  }
  return execute(state, ...steps, { type: 'remove', id });
}
