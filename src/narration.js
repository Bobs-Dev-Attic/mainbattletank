// The fly-over's narration (flyover.js): each mission's brief, read a sentence at a time over the
// opening flight, with the place and date (the dateline) said over the title card. Each sentence
// is a voice line of its own (sounds.js, vo_brief_<mission>_when and _s1, _s2…); until one is
// recorded the words are only shown. Written from the missions' briefs by `npm run narration`
// (test/narration.test.js checks that it still matches them): don't edit it by hand.

export const NARRATION = {
  practice: {
    when: "",
    story: [
      "Start here.",
      "Drive the course through the orange gates, up and over the earth berms and down through the hollows, and at the two firing points shoot the targets: vehicles with the main gun, infantry with the coax.",
      "Nobody shoots back.",
    ],
  },
  range: {
    when: "",
    story: [
      "Qualify on the range.",
      "Ten targets from 700 to 2,400 metres, some of them moving.",
      "Lase, fire, and watch the fall of shot.",
    ],
  },
  fires: {
    when: "",
    story: [
      "Learn to call for fire.",
      "From the commander's station, lase a target area and call in the Paladin guns (ARTY), the MLRS rockets, or an A-10, F-117 or Apache (AIR); or pick the spot on the PLATOON map.",
      "Use each of the five once and clear the range.",
      "Nobody shoots back, and everything reloads quickly here.",
    ],
  },
  battle: {
    when: "",
    story: [
      "Enemy armour is coming down the valley from the north in three waves.",
      "Meet it with the platoon and destroy it.",
    ],
  },
  town: {
    when: "",
    story: [
      "Clear the town.",
      "Infantry with RPGs, technicals and fighting vehicles hold it, and there may be a tank.",
      "Use HE and the machine guns on the infantry.",
    ],
  },
  defend: {
    when: "",
    story: [
      "Hold the ridge south of the town for five minutes.",
      "Do not let the enemy reach the base behind you.",
    ],
  },
  free: {
    when: "",
    story: [
      "No enemy, no clock.",
      "Drive the Abrams anywhere, try every crew station, knock down a few walls.",
    ],
  },
  ds_breach: {
    when: "24 February 1991, G-Day",
    story: [
      "The engineers have cut the berm.",
      "Destroy the dug-in tanks and fighting vehicles behind it, then push north through the town to the objective.",
    ],
  },
  ds_storm: {
    when: "26 February 1991",
    story: [
      "A Republican Guard brigade counterattacks out of a sandstorm.",
      "You can barely see 400 m: use the thermal sight (THM), which sees through the dust, and hold the line.",
    ],
  },
  ds_oilfield: {
    when: "27 February 1991",
    story: [
      "The retreating army has set the wells alight; the sky is black at noon.",
      "Clear the Guard tanks hiding among the burning wellheads.",
    ],
  },
  so_market: {
    when: "Mogadishu, 3 October 1993",
    story: [
      "Drive from the airfield compound into the city by the main road, through the market to the crossroads.",
      "Gunmen on the rooftops, RPGs in the alleys, crowds in the street: watch your fire.",
    ],
  },
  so_crash: {
    when: "",
    story: [
      "A helicopter is down at the crossroads and the crew are pinned.",
      "Hold the ground round it for five minutes while the militia come from every street.",
    ],
  },
  so_mile: {
    when: "Morning, 4 October",
    story: [
      "Break out from the crash site and lead the column through the city to the safety of the stadium.",
      "Every rooftop on the way has a gunman.",
    ],
  },
  yu_checkpoint: {
    when: "Bosnia, 1996",
    story: [
      "Your section holds the checkpoint on the valley road; refugees are on the move.",
      "A militia that hasn't heard of the peace is coming down the valley with armour.",
      "Mind the civilians.",
    ],
  },
  yu_convoy: {
    when: "Bosnia, 1996",
    story: [
      "Escort the aid convoy (four white trucks) up the valley road to the village.",
      "Two of our armed Humvees go with it.",
      "Ambushes are likely; the trucks halt when armour is close ahead.",
      "Two must get through.",
    ],
  },
  yu_village: {
    when: "Kosovo, 1999",
    story: [
      "A paramilitary unit with armour holds the village and is burning it.",
      "Clear it, and spare the people still hiding there.",
    ],
  },
  ca_steel: {
    when: "",
    story: [
      "The Guard has dug a company of tanks in along a ridge, and you have only a few rounds for the gun.",
      "Your battalion's 155 mm guns (Paladins, \"Steel\") are the answer: lase them from the commander's station (CDR) and call in ARTY.",
      "Artillery only.",
    ],
  },
  ca_thunder: {
    when: "",
    story: [
      "A whole Guard battalion is massing in the open, tanks and troop carriers nose to tail, waiting for the order to attack.",
      "A single MLRS salvo, a dozen rockets over a wide patch, can break it up before it moves.",
      "Call in ARTY (the rocket launcher).",
      "MLRS only.",
    ],
  },
  ca_hawg: {
    when: "",
    story: [
      "A counterattack, three waves of armour down the valley, and your platoon is thin.",
      "The A-10 is your answer: lase a target and call in AIR, and the Warthog walks its cannon through the column.",
      "Keep your laser on the spot as it comes in.",
      "A-10 only.",
    ],
  },
  ca_ghost: {
    when: "Night",
    story: [
      "An enemy command post, three command vehicles in a cluster in the town, is under tanks and guns.",
      "One F-117 can put a single 2,000 lb laser-guided bomb on it: lase the spot, call it in, and keep the laser on it till the bomb lands.",
      "Use the thermal sight (THM).",
      "F-117 only.",
    ],
  },
  ca_longbow: {
    when: "",
    story: [
      "Technicals and armour are pouring down the valley road into an ambush.",
      "Call in the Apache: it comes in, hovers off your laser spot for half a minute and finds its own targets, Hellfires for vehicles and the 30 mm for infantry.",
      "Apache only.",
    ],
  },
  yu_bridge: {
    when: "Bosnia",
    story: [
      "The old stone bridge north of the checkpoint is the only crossing for twenty kilometres.",
      "A militia with armour is coming down off the eastern hills to take it.",
      "Hold the west bank: if enemy armour gets across, the valley is open.",
    ],
  },
  yu_demolition: {
    when: "Bosnia",
    story: [
      "The militia is pulling back over the stone bridge, and their engineers have orders to blow it behind them.",
      "IFOR needs that bridge standing.",
      "Sapper teams will run out onto the spans with charges: kill them before the charge is set, or put an HE round on a charge once it is.",
      "Four teams are expected.",
      "Don't lose a span.",
    ],
  },
  yu_crossing: {
    when: "Bosnia",
    story: [
      "The militia blew the middle span of the lower bridge, and is dug in on the far bank.",
      "An AVLB bridge layer is coming up behind you to put a 24 m bridge across the gap.",
      "It has no gun and thin armour, and it has to drive out onto the bridge in full view: cover it, knock out whatever is shooting at it, and once the bridge is in, cross and clear the far bank.",
    ],
  },
  yu_bridge2: {
    when: "",
    story: [
      "The militia has swung south and is coming for the lower bridge, out of the western hills.",
      "This time you have the guns (ARTY) and the A-10 and Apache to help.",
      "Hold the east bank; don't let anything cross.",
    ],
  },
  yu_pass: {
    when: "",
    story: [
      "The valley road climbs to a narrow pass at its northern end.",
      "A column is coming through it, armour, trucks and infantry, and the pass is the one place it can be stopped.",
      "Hold the choke point at the head of the valley; if they break through to the south, it is over.",
    ],
  },
  af_valley: {
    when: "The Hindu Kush, 1987",
    story: [
      "A Soviet motor-rifle regiment is coming down the valley road with T-72s and BMPs and its infantry behind.",
      "Hold the valley floor from the rocks above the road and break them.",
    ],
  },
  af_hind: {
    when: "",
    story: [
      "The Hinds are out.",
      "Mi-24 gunships hunt tanks in this valley with rockets, a guided missile and a heavy machine gun, and they stand off a few hundred metres to do it.",
      "They are thinly armoured: one hit from the main gun brings a Hind down.",
      "Shoot down all of them.",
    ],
  },
  af_pass: {
    when: "",
    story: [
      "The valley narrows to a pass, and the Soviets must come through it.",
      "Hold the south end.",
      "Tanks and BMPs will come up the road with Hinds overhead: kill the gunships first, then the armour.",
      "Don't let anything through.",
    ],
  },
  af_convoy: {
    when: "",
    story: [
      "A Soviet supply convoy is coming down the valley road through the pass: six trucks, tanks and BMPs as escort, a pair of Hinds overhead.",
      "Ambush it as it comes through.",
      "Destroy every truck before any gets away south.",
    ],
  },
  af_firebase: {
    when: "",
    story: [
      "The Soviets hold the village at the centre of the valley as a firebase: dug-in tanks, BMPs, technicals and infantry on the roofs, and the Hinds are parked there.",
      "Drive up the valley, break the firebase and shoot down the gunships when they lift.",
      "Spare the villagers.",
    ],
  },
  no_patrol: {
    when: "Bosnia, 1996, an hour past midnight",
    story: [
      "Lead the patrol up the valley road to the village without lights.",
      "The road has traffic, lit up like a Christmas tree; the ambushes will not be.",
      "Use the thermal and night sights, and call a FLARE from the commander's station over anything you cannot make out.",
    ],
  },
  no_raid: {
    when: "Iraq, 1991, night",
    story: [
      "An enemy fuel depot lies in the desert ahead: four tanker trucks under the guns of a tank company.",
      "Take out the tankers; each one burns like a torch.",
      "The enemy's night sights are poor, but a flare lights you up too.",
    ],
  },
  no_blackout: {
    when: "Mogadishu, a night in October",
    story: [
      "The power is out, the streets are black, and the militia know them.",
      "Drive to the crossroads through the dark city: rooftop gunmen, RPGs in the alleys, and crowds you cannot see.",
      "A flare shows the street; so does a burning wreck.",
    ],
  },
  sp_convoy: {
    when: "Iraq, 1991",
    story: [
      "A supply column (four trucks, an armed Humvee at each end) has to get down the highway from east to west, past the town.",
      "It will not stop: halting in an ambush is how a column dies.",
      "Technicals and RPG teams are out in the dunes.",
      "Stay with it and kill what comes for it.",
      "Two trucks must get through.",
    ],
  },
  sp_rescue: {
    when: "Mogadishu, 1993",
    story: [
      "Four aid workers and the three UN soldiers guarding them are pinned down at the market crossroads, and the militia are closing in.",
      "Fight your way to them first; then the rescue column (two armed Humvees and a truck) comes in from the airfield.",
      "Keep the road open, cover them while they climb aboard, and see the truck home.",
      "At least four must come out alive.",
    ],
  },
  sp_refinery: {
    when: "Iraq, 1991",
    story: [
      "The enemy holds the oil refinery north-west of the town: tanks and BMPs among the storage tanks, technicals and infantry.",
      "The engineers need it working.",
      "Take it, but mind your fire: if three of the six storage tanks go up, the whole place burns.",
      "Then hold it, because they will want it back.",
    ],
  },
  sp_patrol: {
    when: "Kosovo, 1999",
    story: [
      "A KFOR foot patrol of eight is walking from the checkpoint up the valley road to the village square, showing the flag.",
      "Your tank is their overwatch: stay back, watch the slopes and the houses, and kill whatever opens up on them.",
      "The people in the village are not the enemy.",
      "At least four of the patrol must reach the square.",
    ],
  },
  sp_dustoff: {
    when: "Iraq, 1991",
    story: [
      "SABRE 4 ran onto a mine out in the open desert and is burning.",
      "Its crew got out, three of them badly hurt, and the enemy has seen the smoke.",
      "A medevac helicopter is on its way.",
      "Get to them, hold the ground round the wreck till it comes, then keep the landing zone clear while it sets down, its medics bring the wounded aboard, and it lifts off.",
      "At least two of the wounded must be flown out.",
    ],
  },
  ua_belt: {
    when: "Southern Ukraine, summer 2023",
    story: [
      "Your Ukrainian Abrams platoon leads the assault.",
      "The engineers have cleared one lane up the road through the mine belt, and the fields either side are sown thick.",
      "Stay in the lane, break the strongpoint at the crossroads, then take the village and hold it against the counterattack.",
    ],
  },
  ua_treeline: {
    when: "Eastern Ukraine, winter 2024",
    story: [
      "The village at the edge of the forest is the last before the town, and the few people left in it would not leave.",
      "Wave after wave of armour and infantry will come down the valley road out of the north.",
      "Hold the tree line; nothing gets into the village.",
    ],
  },
  nato_border: {
    when: "NATO's eastern flank, a what-if",
    story: [
      "The war has spilled over the border, and a column is coming for the river bridge.",
      "Refugees are still crossing it, westward.",
      "Your US platoon and an allied infantry section hold the west bank until the brigade comes up: let the refugees over, and let nothing with a gun across.",
      "The guns (ARTY) and the Apaches are yours.",
    ],
  },
};

/** The voice lines of a mission's narration: { when (the dateline's), story: [one a sentence] }. */
export function narrationIds(mission) {
  const n = NARRATION[mission];
  return { when: `vo_brief_${mission}_when`, story: n ? n.story.map((_, i) => `vo_brief_${mission}_s${i + 1}`) : [] };
}
