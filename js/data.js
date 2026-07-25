/* Kyber Run — game configuration and the roster of pilots.
 *
 * Every pilot here is an original archetype. None reproduce a trademarked name,
 * character, or likeness — they evoke the space-fantasy genre the way the rest
 * of the game does. See LICENSE for the trademark note.
 *
 * Balance model: a pilot trades one strength for a weakness across three stats —
 * speed (throttle), agility (turn buffer + handling), and charge (how fast the
 * ability meter fills) — plus a starting trail length. Each carries exactly one
 * signature ability, charged by collecting crystals.
 */
const CONFIG = {
  cols: 40, rows: 24, cell: 30,   // internal board is cols*cell x rows*cell
  baseTick: 0.125,        // seconds per grid step at speed 1.0 on Knight
  minTick: 0.056,         // hard floor so the run stays playable
  maxTick: 0.42,          // ceiling (used when time is slowed)
  growthRamp: 0.965,      // tick multiplier applied per speed level
  stepsPerLevel: 4,       // crystals collected per speed level
  crystalScore: 10,       // base points per kyber crystal
  powerScore: 60,         // base points per power cell
  powerGrow: 2,           // extra segments from a power cell
  comboWindow: 2.6,       // seconds a combo stays alive between grabs
  comboMax: 6,            // highest combo multiplier
  chargePerCrystal: 20,   // ability meter gained per crystal at charge 1.0
  chargePassive: 2.5,     // ability meter gained per second
  powerChance: 0.17,      // chance a power cell appears after a crystal
  powerLife: 8.5,         // seconds a power cell lingers before fading
  graceTime: 0.7,         // invulnerability window after a shield saves you
};
CONFIG.W = CONFIG.cols * CONFIG.cell;
CONFIG.H = CONFIG.rows * CONFIG.cell;

/* Signature abilities. `dur` is seconds; DEFLECTOR banks until a crash spends it. */
const ABILITY = {
  OVERDRIVE: {
    key: 'OVERDRIVE', name: 'Overdrive', color: '#ff8a3c',
    blurb: 'Slam the afterburners — a burst of speed to cross the field or break out of a closing trap.',
    dur: 3.2,
  },
  PHASE: {
    key: 'PHASE', name: 'Phase Shift', color: '#7ad7ff',
    blurb: 'Slip out of phase — your own ion trail passes straight through you for a few seconds.',
    dur: 3.4,
  },
  FORESIGHT: {
    key: 'FORESIGHT', name: 'Foresight', color: '#49ff6a',
    blurb: 'Stretch a heartbeat — time crawls so the tightest corners read clean.',
    dur: 3.0,
  },
  TRACTOR: {
    key: 'TRACTOR', name: 'Tractor Beam', color: '#ffc23c',
    blurb: 'Magnetize the field — nearby crystals drift in toward your flight path.',
    dur: 4.2,
  },
  DEFLECTOR: {
    key: 'DEFLECTOR', name: 'Deflector', color: '#a86bff',
    blurb: 'Raise a shield that shrugs off a single crash, then burns out.',
    dur: 0,
  },
};

/* Each pilot: a trail colour, a stat profile, a starting length, one ability. */
const PILOTS = [
  {
    id: 'vanguard', name: 'Voss Kael', title: 'The Vanguard', face: 'vanguard',
    color: '#35d6c4', speed: 1.00, agility: 1.00, charge: 1.00, start: 4, ability: 'DEFLECTOR',
    bio: 'A frontier patrol captain with ice in the veins. No standout edge and no glaring flaw — just a steady hand at any speed.',
  },
  {
    id: 'ace', name: 'Ryn Talazar', title: 'The Ace', face: 'ace',
    color: '#ff6a3c', speed: 1.28, agility: 1.05, charge: 0.95, start: 4, ability: 'OVERDRIVE',
    bio: 'Fastest stick on the outer runs, and knows it. Blazing throttle — but the trail stacks up quick behind a ship that never slows.',
  },
  {
    id: 'navigator', name: 'Mira Sol', title: 'The Navigator', face: 'navigator',
    color: '#3ba7ff', speed: 0.95, agility: 1.24, charge: 1.00, start: 4, ability: 'FORESIGHT',
    bio: 'Reads an asteroid field like a star chart. A shade slow off the mark, but turns on a credit and never panics in a tight lane.',
  },
  {
    id: 'smuggler', name: 'Kesh Var', title: 'The Smuggler', face: 'smuggler',
    color: '#ffc23c', speed: 1.05, agility: 0.95, charge: 1.26, start: 5, ability: 'TRACTOR',
    bio: 'Would fly through a collapsing moon for the right cargo. Greedy hands pull crystals close and bank power fast — but starts long and loaded.',
  },
  {
    id: 'droid', name: 'Orbo-9', title: 'The Pilot Droid', face: 'droid',
    color: '#49ff6a', speed: 1.10, agility: 1.15, charge: 0.90, start: 4, ability: 'PHASE',
    bio: 'A dueling-grade astromech rebuilt for the runs. Cold, precise, and happy to slip through its own ion wake when the math says so.',
  },
  {
    id: 'renegade', name: 'Zara Vex', title: 'The Renegade', face: 'renegade',
    color: '#ff2d6b', speed: 1.18, agility: 1.10, charge: 1.05, start: 6, ability: 'OVERDRIVE',
    bio: 'Cashiered, blacklisted, and faster for it. Flies long and reckless — more trail, more speed, and more ways to end a run early.',
  },
  {
    id: 'veteran', name: 'Dax Corvann', title: 'The Veteran', face: 'veteran',
    color: '#a86bff', speed: 0.88, agility: 0.98, charge: 1.16, start: 4, ability: 'DEFLECTOR',
    bio: 'Thirty years of trench runs and still flying. Unhurried, unbothered, and armoured — a deflector always warm and a meter quick to fill.',
  },
  {
    id: 'seeker', name: 'Nyx Elaan', title: 'The Seeker', face: 'seeker',
    color: '#7ad7ff', speed: 1.12, agility: 1.28, charge: 0.92, start: 3, ability: 'FORESIGHT',
    bio: 'Feels the field before it forms. A whisper-thin start and razor reflexes — fragile, but almost impossible to corner.',
  },
];

const PILOT_BY_ID = Object.fromEntries(PILOTS.map(p => [p.id, p]));
