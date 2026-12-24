// Tidebell Vale — the drowned valley, as data.
// One flooded valley, eleven islands, seven dark beacons. The route the
// keeper must sail is the order of BEACONS; everything else is free roam.

export const WORLD = { w: 3800, h: 2800 };

// rx/ry are the island's radii; `seed` drives its wobbly shoreline and the
// scatter of trees, rocks and flowers, so the vale is the same every visit.
export const ISLANDS = [
  { id: 'home',    name: 'Keeper’s Cottage', x: 520,  y: 2280, rx: 330, ry: 250, seed: 11, kind: 'village' },
  { id: 'windmill',name: 'Windmill Village', x: 1080, y: 1760, rx: 380, ry: 300, seed: 23, kind: 'village' },
  { id: 'crystal', name: 'Crystal Grove',    x: 760,  y: 1080, rx: 300, ry: 260, seed: 37, kind: 'crystal' },
  { id: 'bell',    name: 'Sunken Bell',      x: 1560, y: 1180, rx: 270, ry: 220, seed: 41, kind: 'ruin' },
  { id: 'whale',   name: 'Whalebone Shore',  x: 2050, y: 2050, rx: 360, ry: 260, seed: 53, kind: 'bones' },
  { id: 'falls',   name: 'Rainbow Falls',    x: 2380, y: 1420, rx: 330, ry: 300, seed: 67, kind: 'falls' },
  { id: 'ember',   name: 'Ember Peak',       x: 3020, y: 1960, rx: 400, ry: 340, seed: 71, kind: 'volcano' },
  { id: 'orchard', name: 'Lantern Orchard',  x: 2920, y: 980,  rx: 340, ry: 280, seed: 83, kind: 'orchard' },
  { id: 'turtle',  name: 'Old Turtle Isle',  x: 1760, y: 520,  rx: 320, ry: 240, seed: 97, kind: 'turtle' },
  { id: 'frost',   name: 'Frostcap Rock',    x: 900,  y: 420,  rx: 280, ry: 230, seed: 103, kind: 'frost' },
  { id: 'lighthouse', name: 'Tidebell Light', x: 3320, y: 460, rx: 360, ry: 300, seed: 113, kind: 'lighthouse' },
];

// The seven beacons, in sailing order. Each stands a little inland from its
// island's heart so the keeper lands, walks, and lights it on foot.
export const BEACONS = [
  { island: 'windmill',   name: 'Windmill Beacon',  dx: 150,  dy: -120, hue: 42 },
  { island: 'crystal',    name: 'Crystal Beacon',   dx: -60,  dy: -110, hue: 190 },
  { island: 'bell',       name: 'Sunken Beacon',    dx: 90,   dy: -80,  hue: 265 },
  { island: 'whale',      name: 'Whalebone Beacon', dx: -140, dy: -90,  hue: 150 },
  { island: 'falls',      name: 'Rainbow Beacon',   dx: 120,  dy: -140, hue: 320 },
  { island: 'ember',      name: 'Ember Beacon',     dx: -170, dy: 60,   hue: 14 },
  { island: 'lighthouse', name: 'Tidebell Light',   dx: 0,    dy: -60,  hue: 48 },
];

export const NPCS = [
  { island: 'home', dx: 60, dy: 40, name: 'Grandma Wren', color: '#e86a92',
    lines: ['The tide took the roads, love, but it left us the water. Sail it.',
            'Seven beacons dark. Light them, and the vale remembers its way home.'] },
  { island: 'windmill', dx: -80, dy: 90, name: 'Miller Bram', color: '#f2b544',
    lines: ['Wind’s fair from the west today. Your paper boat will fly.',
            'Mind the shallows by Whalebone Shore — pretty, and grabby.'] },
  { island: 'crystal', dx: 90, dy: 60, name: 'Pell the Glassblower', color: '#7fd4e8',
    lines: ['The crystals sing when a beacon wakes. Listen on your way out.',
            'Star shells? Twelve in the vale. I count them every spring.'] },
  { island: 'whale', dx: 40, dy: 110, name: 'Captain Soru', color: '#9be15d',
    lines: ['That whale carried my grandfather home once. We keep her shore tidy.',
            'Ember Peak smokes, but it has never once been rude about it.'] },
  { island: 'orchard', dx: -60, dy: 70, name: 'Aunt Lampion', color: '#ffb3c7',
    lines: ['Every lantern in my orchard is a wish somebody floated downstream.',
            'Ring the Tidebell when the last light wakes. We will all hear it.'] },
  { island: 'turtle', dx: 0, dy: 90, name: 'Old Turtle', color: '#6fbf73',
    lines: ['…', '…you are doing well, keeper.'] },
];

// Twelve star shells hidden around the vale — the optional treasure hunt.
export const SHELLS = [
  [880, 2050], [1240, 1420], [520, 760], [1420, 860], [1880, 1620], [2260, 2380],
  [2680, 1720], [3300, 1500], [2620, 620], [1980, 300], [1180, 300], [3560, 900],
].map(([x, y], i) => ({ id: i, x, y }));

export function islandById(id) { return ISLANDS.find((i) => i.id === id); }

export function beaconPos(b) {
  const isl = islandById(b.island);
  return { x: isl.x + b.dx, y: isl.y + b.dy };
}

// Shoreline wobble: radius multiplier for a direction, shared by the land
// test and the drawing so what you see is exactly where you can walk.
export function shoreWobble(isl, ang) {
  const s = isl.seed;
  return 1 + 0.10 * Math.sin(ang * 3 + s) + 0.07 * Math.sin(ang * 5 + s * 1.7)
           + 0.045 * Math.sin(ang * 8 + s * 2.3);
}

// 0 in open water, 1 at an island's heart; ~0.86 is the waterline.
export function landness(x, y) {
  let best = 0;
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / isl.rx, dy = (y - isl.y) / isl.ry;
    const d = Math.hypot(dx, dy);
    if (d > 1.35) continue;
    const v = shoreWobble(isl, Math.atan2(dy, dx)) - d + 0.86;
    if (v > best) best = v;
  }
  return best;
}

export const isLand = (x, y) => landness(x, y) > 0.86;

// Deterministic scatter for one island: trees, rocks, flowers, houses.
export function scatter(isl) {
  let s = isl.seed * 7919 + 13;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const out = { trees: [], rocks: [], flowers: [], houses: [], palms: [] };
  const place = (arr, n, maxR) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * maxR;
      const x = isl.x + Math.cos(a) * isl.rx * r, y = isl.y + Math.sin(a) * isl.ry * r;
      if (landness(x, y) > 0.95) arr.push({ x, y, s: 0.7 + rnd() * 0.7, r: rnd() });
    }
  };
  place(out.trees, isl.kind === 'frost' || isl.kind === 'volcano' ? 7 : 26, 0.82);
  place(out.palms, 8, 0.92);
  place(out.rocks, 9, 0.9);
  place(out.flowers, 42, 0.85);
  if (isl.kind === 'village' || isl.kind === 'orchard') place(out.houses, isl.id === 'home' ? 3 : 6, 0.62);
  return out;
}
