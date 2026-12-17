import hardware from './hardware.json' with { type: 'json' };

// Test-only inventory. Nothing here adds equipment to the playable voyage.
const definitions = {
  fan: {
    mount: 'two-point', shaftMM: 5,
    ports: { positive: 'dc', negative: 'dc', spindle: 'shaft' },
    cover: ['top', 'bottom'], bolts: ['left', 'right']
  },
  drive: {
    mount: 'two-point', shaftMM: 5,
    ports: { positive: 'dc', negative: 'dc', spindle: 'shaft' }
  },
  narrow: {
    mount: 'two-point', shaftMM: 4,
    ports: { positive: 'dc', negative: 'dc', spindle: 'shaft' }
  },
  lead: { ends: { supply: 'dc', load: 'dc' } }
};

const inventory = {
  cabin: 'fan', original: 'drive', spare: 'drive', mismatch: 'narrow',
  red: 'lead', black: 'lead'
};

function freeze(value) {
  for (const child of Object.values(value)) {
    if (typeof child === 'object') freeze(child);
  }
  return Object.freeze(value);
}

export const rig = freeze({ definitions, inventory, host: 'cabin' });

export const catalog = freeze(hardware);

export function fresh(profile = 'basic') {
  if (typeof profile !== 'string' || !Object.hasOwn(catalog.profiles, profile)) {
    throw new Error('Unknown hardware profile');
  }
  return {
    version: 2, profile, tools: [...catalog.starter],
    minutes: 0, isolated: false, open: false,
    screws: { top: true, bottom: true },
    bolts: { left: true, right: true },
    motors: {
      original: { location: 'cabin', damaged: false },
      spare: { location: 'pouch', damaged: false },
      mismatch: { location: 'pouch', damaged: false }
    },
    leads: {
      red: { supply: 'cabin.positive', load: 'original.positive' },
      black: { supply: 'cabin.negative', load: 'original.negative' }
    }
  };
}
