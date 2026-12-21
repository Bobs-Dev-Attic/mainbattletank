// The theatres the campaigns are fought in: the ground (terrain.js profile), its colours, the sky,
// the haze and the light, what grows there, what is built there, and the roads.

export const THEATRES = {
  // the desert of the training area, the battles and Desert Storm
  desert: {
    terrain: 'desert', name: 'DESERT', heat: 1, devils: 3, climate: { temp: 34, hum: 15 }, traffic: 5,
    ground: { a: '#c9ad78', b: '#bda06b', low: '#a59a68', rock: '#9b8464', road: '#a68a62', crest: '#d6bd8c' },
    sky: { top: '#5f8cbf', horizon: '#d8cdb4' }, fog: { color: '#cdbfa2', near: 300, far: 2300 },
    hemi: ['#e4ecf4', '#8a7450', 1.25], sun: ['#fff0d8', 2.7],
    flora: 'desert', town: 'mudbrick', base: true, lang: 'ar',
    // the main road through the town is tarmac; pole lines along the roads, street lights in town
    paved: [{ road: 0, width: 8, kind: 'worn' }], lamps: 0.7,
    // an obstacle belt of dragon's teeth across the valley south of the town, gaps for tanks, and
    // a hedgehog roadblock on the main road
    // a paved highway across the valley south of the town, and a railway down its west side
    highways: [{ pts: [[-1500, -640], [-700, -655], [0, -640], [700, -655], [1500, -635]], width: 12 }],
    rails: [{ pts: [[-430, -1500], [-440, -700], [-425, 0], [-440, 700], [-430, 1500]] }],
    barriers: [
      { kind: 'teeth', from: [-620, -330], to: [620, -330], gap: 22, gapAt: 20 },
      { kind: 'teeth', from: [-620, -338], to: [620, -338], gap: 22, gapAt: 20 },
      { kind: 'hedgehog', from: [-30, -560], to: [-8, -560], gap: 0 },
      { kind: 'hedgehog', from: [16, -566], to: [40, -566], gap: 0 },
    ],
    roads: [
      [[0, -1080], [0, -600], [60, -300], [0, 0], [-40, 400], [0, 1200]],
      [[-1300, 60], [-600, 20], [0, 0], [700, -80], [1300, -40]],
      [[0, -600], [400, -650], [650, -700]],
      [[-600, 20], [-680, 300], [-680, 520], [-730, 590]],
    ],
    // the oil refinery north-west of the town (refinery.js), on its own road
    refinery: { x: -750, z: 650 },
  },
  // a city on the Indian Ocean: dense, poor, burning
  mogadishu: {
    terrain: 'coast', name: 'MOGADISHU', traffic: 4, climate: { temp: 31, hum: 78 },
    ground: { a: '#c8a77a', b: '#bb9a6c', low: '#d9c49a', rock: '#a08566', road: '#8f7457', crest: '#d2b98c' },
    sky: { top: '#6d8fb0', horizon: '#cdbfa8' }, fog: { color: '#b8aa94', near: 150, far: 1300 },
    hemi: ['#e8e2d6', '#7a6248', 1.2], sun: ['#ffe8c8', 2.5],
    flora: 'coast', town: 'city', base: true, sea: true, lang: 'so',
    // the two main roads are old tarmac; a few of the street lights still work
    paved: [{ road: 0, width: 9, kind: 'worn' }, { road: 1, width: 9, kind: 'worn' }], lamps: 0.25,
    roads: [
      [[820, -420], [520, -380], [200, -300], [0, -120], [-160, 60], [-420, 220], [-760, 360]], // the main road, airfield to stadium
      [[-1200, -40], [-420, -60], [0, -120], [420, 10], [1200, 60]], // the cross-town road
      [[0, -120], [30, 200], [0, 420], [60, 900]], // north to the dunes
      [[-260, -420], [-180, -200], [-160, 60], [-200, 340]],
      [[260, -420], [300, -160], [420, 10], [360, 320]],
    ],
  },
  // the Balkans: wooded hills, a river, red-roofed villages
  balkans: {
    terrain: 'hills', name: 'BALKANS', traffic: 4, climate: { temp: 14, hum: 62 },
    // a railway up the valley west of the village
    rails: [{ pts: [[-540, -1500], [-520, -600], [-480, 100], [-520, 800], [-540, 1500]] }],
    // the checkpoint's chicane: teeth staggered either side of the road, so you must slow and weave
    barriers: [
      { kind: 'teeth', from: [-70, -372], to: [-10, -372], gap: 0 },
      { kind: 'teeth', from: [30, -392], to: [90, -392], gap: 0 },
    ],
    ground: { a: '#7d9156', b: '#738a4f', low: '#8a9a62', rock: '#8c8a80', road: '#8d8069', crest: '#9aa874' },
    sky: { top: '#7d93ab', horizon: '#c9cdcc' }, fog: { color: '#b9bfc0', near: 250, far: 1900 },
    hemi: ['#dfe6ea', '#56603f', 1.3], sun: ['#f4f0e6', 2.1],
    flora: 'forest', town: 'village', base: true, river: true, mountains: true, lang: 'bs',
    // the valley road is a narrow country road; lights in the village
    paved: [{ road: 0, width: 7, kind: 'country' }], lamps: 0.6,
    roads: [
      [[0, -1100], [0, -700], [10, -380], [-40, -100], [-170, 120], [-120, 400], [-40, 900], [0, 1300]],
      [[-170, 120], [-600, 180], [-1100, 260]],
      // over the stone bridge (terrain.js BRIDGES) into the hills beyond the river
      [[-88, 603], [41, 605.4], [281, 594.6], [420, 588]],
      // and over the second bridge, south of the checkpoint, west into the hills
      [[6, -497.3], [-160, -504.4], [-330, -480], [-480, -425]],
    ],
  },
};

// Afghanistan: a dry valley between bare mountains, mud-brick villages, one road
THEATRES.afghanistan = {
  terrain: 'highlands', name: 'AFGHANISTAN', traffic: 2, climate: { temp: 9, hum: 30 },
  ground: { a: '#a08a68', b: '#94805f', low: '#9a8f6c', rock: '#7d7566', road: '#8e7c5e', crest: '#b19b76' },
  sky: { top: '#6c93c0', horizon: '#d2cbbb' }, fog: { color: '#c4bba8', near: 260, far: 2200 },
  hemi: ['#e6ecf2', '#7a6a4c', 1.25], sun: ['#fff0d6', 2.6],
  flora: 'desert', palms: false, town: 'mudbrick', base: true, mountains: true, lang: 'prs', // Dari (the Pashto-speaking valleys: missions' lang)
  poles: [0], // a single pole line up the valley road; no tarmac, no street lights
  roads: [
    [[0, -1100], [0, -700], [20, -380], [-10, -100], [0, 150], [30, 420], [0, 700], [-20, 1000], [0, 1300]],
    [[-5, -120], [-320, -60], [-700, 10]], // a track up a side valley
  ],
};

/** A mission may change the air: { fog: { color, near, far }, sun (intensity ×), hemi (×),
 *  sky ([top, horizon]), dust (a sandstorm's blowing dust) }. */
export const WEATHER = {
  // night: a little moonlight, the sky black, the gun flashes and the fires the brightest things
  // about; through the thermal sight it might as well be day (see: how far the enemy can see, ×)
  night: { dT: -12, hum: 55, fog: { color: '#0b0f17', near: 25, far: 520 }, sun: 0.07, hemi: 0.14, sky: ['#03050a', '#101622'], night: true, see: 0.3, thermalFar: 6, sunColor: '#9fb4d8' },
  // a dust storm: the wind up, dust blowing, the far side of the valley gone
  duststorm: { dT: -4, hum: 12, gale: 2, fog: { color: '#c2a67c', near: 30, far: 600 }, sun: 0.65, hemi: 0.9, sky: ['#b89d74', '#c9b08a'], dust: 0.5, see: 0.5, thermalFar: 3 },
  // fog lying in the valley in the morning
  fog: { dT: -8, hum: 98, gale: 0.4, fog: { color: '#c6cbcc', near: 12, far: 320 }, sun: 0.5, hemi: 1.0, sky: ['#bfc5c7', '#c6cbcc'], mist: 0.8, see: 0.25, thermalFar: 4 },
  // mist: a light morning haze, banks of it lying in the low ground
  mist: { dT: -5, hum: 94, gale: 0.3, fog: { color: '#cdd2d2', near: 60, far: 900 }, sun: 0.65, hemi: 1.0, sky: ['#b6bec2', '#cdd2d2'], mist: 1, see: 0.7, thermalFar: 2.5 },
  // dense fog: a few tens of metres, banks piled in the hollows; they are on you before you see them
  densefog: { dT: -9, hum: 100, gale: 0.2, fog: { color: '#bfc4c5', near: 4, far: 140 }, sun: 0.4, hemi: 1.0, sky: ['#b3b9bb', '#bfc4c5'], mist: 1, see: 0.12, thermalFar: 5 },
  // freezing fog: fog that freezes to rime on every surface, white ground and a grey-white world
  freezingfog: { dT: -18, hum: 100, gale: 0.2, fog: { color: '#d2d8dc', near: 8, far: 220 }, sun: 0.45, hemi: 1.05, sky: ['#c3cacf', '#d2d8dc'], mist: 0.9, snow: 0.4, wet: 0.2, see: 0.18, thermalFar: 4.5 },
  sandstorm: { dT: 2, hum: 10, gale: 3, fog: { color: '#b49a72', near: 20, far: 420 }, sun: 0.45, hemi: 0.8, sky: ['#b49a72', '#b49a72'], dust: 1, see: 0.3, thermalFar: 4 },
  oilfires: { dT: 6, hum: 20, heat: 0.35, fog: { color: '#6f655a', near: 120, far: 1300 }, sun: 0.4, hemi: 0.65, sky: ['#2e2b28', '#7c7064'] },
  // rain: a grey wet day; the ground darkens, sand and dirt go to mud, and the rain hisses on the hull
  rain: { dT: -5, hum: 92, gale: 1.6, fog: { color: '#8b949a', near: 60, far: 950 }, sun: 0.4, hemi: 0.9, sky: ['#6d767c', '#9aa2a6'], precip: 'rain', amt: 0.65, wet: 1, wind: [-3, -1], see: 0.7, thermalFar: 2.5 },
  // a thunderstorm: black cloud, lashing rain, lightning and the thunder after it
  thunderstorm: { dT: -3, hum: 95, gale: 3, fog: { color: '#4d545a', near: 30, far: 700 }, sun: 0.22, hemi: 0.6, sky: ['#2c3238', '#586068'], precip: 'rain', amt: 1, wet: 1, lightning: true, wind: [-8, -3], see: 0.55, thermalFar: 3 },
  // snow falling, and lying
  snow: { dT: -16, hum: 88, gale: 1.2, fog: { color: '#c9d0d6', near: 40, far: 800 }, sun: 0.55, hemi: 1.05, sky: ['#a8b2bb', '#cfd5da'], precip: 'snow', amt: 0.8, snow: 1, whiteout: 0.2, see: 0.6, thermalFar: 2.5 },
  // a blizzard: the wind up, the snow driving past, a hundred metres of view
  blizzard: { dT: -26, hum: 85, gale: 3.2, fog: { color: '#d3d8dc', near: 15, far: 380 }, sun: 0.5, hemi: 1.05, sky: ['#bcc4ca', '#d3d8dc'], precip: 'snow', amt: 1, snow: 1, wind: [9, 4], whiteout: 1, see: 0.35, thermalFar: 4 },
  // ---- more kinds of rain and snow ----
  // drizzle: a fine, slow mist of rain; damp, not drenching
  drizzle: { dT: -3, hum: 88, gale: 0.7, fog: { color: '#a3abb0', near: 90, far: 1250 }, sun: 0.5, hemi: 0.95, sky: ['#7f898f', '#a9b0b2'], precip: 'rain', amt: 0.5, wet: 0.7, wind: [-1, 0], look: { len: 0.35, alpha: 0.2, speed: 9, loud: 0.45 }, see: 0.85, thermalFar: 2 },
  // a downpour: heavy, driving rain in long streaks; the ground runs
  downpour: { dT: -6, hum: 98, gale: 2.2, fog: { color: '#737c82', near: 35, far: 620 }, sun: 0.3, hemi: 0.75, sky: ['#565e64', '#868e92'], precip: 'rain', amt: 1, wet: 1, wind: [-5, -2], look: { len: 1.7, alpha: 0.42, speed: 32, loud: 1 }, see: 0.5, thermalFar: 3 },
  // sleet: rain and wet snow together, lying as slush
  sleet: { dT: -12, hum: 92, gale: 1.6, fog: { color: '#aab2b7', near: 50, far: 850 }, sun: 0.45, hemi: 0.95, sky: ['#8d979e', '#b3babe'], precip: 'sleet', amt: 0.85, wet: 1, snow: 0.6, slush: 1, wind: [-4, -1], look: { len: 0.55, alpha: 0.28, speed: 15, fall: 4.5, flake: 0.7, sway: 0.4 }, see: 0.6, thermalFar: 2.5 },
  // freezing rain: rain that freezes where it lands, glazing the road and everything else with ice
  freezingrain: { dT: -16, hum: 96, gale: 1, fog: { color: '#b4bcc0', near: 70, far: 1000 }, sun: 0.4, hemi: 0.95, sky: ['#8a949b', '#b0b7ba'], precip: 'rain', amt: 0.6, wet: 1, glaze: 1, wind: [-2, -1], look: { len: 0.7, alpha: 0.3, speed: 17, loud: 0.6 }, see: 0.75, thermalFar: 2.5 },
  // hail: stones bouncing off the hull among the rain, white on the ground
  hail: { dT: -8, hum: 90, gale: 2, fog: { color: '#5d666c', near: 40, far: 720 }, sun: 0.28, hemi: 0.7, sky: ['#3a4248', '#6a737a'], precip: 'hail', amt: 0.9, wet: 0.8, snow: 0.35, wind: [-7, -3], see: 0.6, thermalFar: 3 },
  // flurries: a few big flakes drifting down, nothing lying
  flurries: { dT: -14, hum: 75, gale: 0.8, fog: { color: '#cdd3d8', near: 120, far: 1300 }, sun: 0.65, hemi: 1.1, sky: ['#aab4bd', '#d3d8dc'], precip: 'snow', amt: 0.3, snow: 0.35, look: { flake: 1.5, fall: 1.0, sway: 1.6 }, see: 0.9, thermalFar: 2 },
  // heavy wet snow: big flakes falling fast and sticking, the going slushy
  wetsnow: { dT: -14, hum: 95, gale: 1.3, fog: { color: '#bfc6cb', near: 30, far: 650 }, sun: 0.4, hemi: 1.0, sky: ['#9aa4ac', '#c4cacf'], precip: 'snow', amt: 1, snow: 0.9, slush: 1, whiteout: 0.45, look: { flake: 2.0, fall: 2.6, sway: 0.5 }, see: 0.45, thermalFar: 3 },
  overcast: { dT: -3, hum: 70, fog: { color: '#a9b0b2', near: 200, far: 1500 }, sun: 0.55, hemi: 1.05, sky: ['#8f99a3', '#b4b9ba'] },
  dusk: { dT: -6, heat: 0.5, fog: { color: '#a07d62', near: 200, far: 1400 }, sun: 0.6, hemi: 0.8, sky: ['#3e4e73', '#d08a5a'] },
};
