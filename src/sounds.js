// Every sound in the game. Each one is synthesized as a placeholder until a recording is dropped
// into public/sfx/ as <id>.mp3 (or .ogg, .wav, .flac, .m4a). Several takes of one sound go in as
// <id>_01.mp3, <id>_02.mp3…: each time it plays, one is picked at random. docs/SOUNDS.md is made
// from this list (npm run sounds:doc) with the prompts for generating them in ComfyUI.
//
// loop: the sound loops (make its end run into its start); sec: a good length; prompt: a
// starting point for a text-to-audio model (Stable Audio Open and the like).

export const SOUNDS = [
  // ---- the Abrams ----
  { id: 'engine_start', sec: 6, prompt: 'M1 Abrams AGT1500 gas turbine engine starting up, rising jet turbine whine spooling up, starter motor, then settling to idle, outdoors, close' },
  { id: 'turbine_idle', loop: true, sec: 8, prompt: 'M1 Abrams tank gas turbine idling, steady high-pitched jet whine over a low rumble, stationary, outdoors, close, seamless loop' },
  { id: 'turbine_drive', loop: true, sec: 8, prompt: 'M1 Abrams tank gas turbine under heavy load while driving, loud rising jet whine and deep roar, exhaust blast, close, seamless loop' },
  { id: 'tracks', loop: true, sec: 6, prompt: 'heavy steel tank tracks clanking and squealing at moderate speed, rhythmic track links over drive sprocket, gravel and dirt, no engine, seamless loop' },
  { id: 'turret_traverse', loop: true, sec: 4, prompt: 'tank turret traversing, electric hydraulic drive whine, servo motor hum, steady, interior, seamless loop' },
  { id: 'interior_hum', loop: true, sec: 8, prompt: 'inside a tank crew compartment, electronics hum, ventilation fans, muffled engine rumble through the hull, seamless loop' },
  { id: 'wind', loop: true, sec: 8, prompt: 'desert wind blowing past an open tank hatch, gusts, sand hiss, seamless loop' },
  // ---- weapons ----
  { id: 'main_gun', sec: 4, prompt: '120mm tank cannon firing, enormous sharp blast and concussion, deep boom with long rolling echo across open desert, close' },
  { id: 'main_gun_interior', sec: 3, prompt: 'tank main gun firing heard from inside the turret, heavy muffled thump, recoil clank of the breech, rattling equipment' },
  { id: 'main_gun_distant', sec: 4, prompt: 'distant tank cannon shot across a desert valley, deep boom with long echo, far away' },
  { id: 'breech_open', sec: 1, prompt: 'tank gun breech block dropping open, heavy steel clank, spent cartridge stub ejecting onto metal floor' },
  { id: 'load', sec: 2.5, prompt: 'tank loader ramming a 120mm round into the breech, heavy metal slide, breech block slamming shut with a loud clack' },
  { id: 'm2_shot', sec: 0.6, prompt: 'single shot of a .50 caliber M2 heavy machine gun, deep powerful bang, outdoors, close' },
  { id: 'm2_burst', sec: 1.4, prompt: 'short burst of .50 caliber M2 heavy machine gun fire, 3 to 6 deep heavy rounds, with long echo, outdoors, close (chained while the commander\'s CROWS gun fires)' },
  { id: 'm240_shot', sec: 0.4, prompt: 'single shot of a 7.62mm M240 machine gun, sharp crack, outdoors, close' },
  { id: 'm240_burst', sec: 1.2, prompt: 'short burst of 7.62mm M240 machine gun fire, 6 to 10 rounds, with echo tail, outdoors, close (chained while the trigger is held: the coax and the loader\'s gun)' },
  { id: 'brass', sec: 1.5, prompt: 'spent brass shell casings and links tinkling onto a steel tank roof' },
  // ---- the enemy's weapons ----
  { id: 'enemy_cannon', sec: 3, prompt: '125mm tank cannon firing at medium distance, heavy boom, echo across open terrain' },
  { id: 'autocannon', sec: 0.6, prompt: 'single shot of a 30mm autocannon at medium distance, punchy thud' },
  { id: 'enemy_mg', sec: 0.4, prompt: 'single shot of a heavy machine gun at a distance, dull crack' },
  { id: 'rifle', sec: 0.4, prompt: 'single assault rifle shot at a distance, sharp crack' },
  { id: 'rpg_launch', sec: 2, prompt: 'RPG rocket launch, pop then rocket motor whoosh flying away, outdoors' },
  // ---- hits ----
  { id: 'explosion_big', sec: 5, prompt: 'huge explosion of an armoured vehicle, ammunition cook-off, deep blast, metal debris falling, fire crackling, close' },
  { id: 'explosion_small', sec: 3, prompt: 'high explosive tank shell impact explosion in desert sand, sharp blast, dirt and debris falling' },
  { id: 'impact_ground', sec: 1.5, prompt: 'kinetic tank round hitting sand and rock, heavy thud, dirt spray' },
  { id: 'hit_armor', sec: 2, prompt: 'tank shell striking thick steel armour, enormous metallic clang and ring, heard from inside the tank' },
  { id: 'ricochet', sec: 1.5, prompt: 'tank round ricocheting off sloped armour, loud metallic ping and whine flying away' },
  { id: 'bullet_ricochet', sec: 0.8, prompt: 'single bullet ricochet off rock, sharp ping then a falling whine zipping away, outdoors, close' },
  { id: 'body_hit', sec: 0.4, prompt: 'bullet striking a human body, dull heavy thwack through cloth and gear, short, close, no voice' },
  { id: 'body_fall', sec: 1, prompt: 'soldier collapsing onto sand and gravel, heavy body thud, rifle and equipment rattling, short, close, no voice' },
  { id: 'bullet_ping', sec: 0.5, prompt: 'bullets hitting steel armour plate, sharp metallic pings and sparks' },
  { id: 'round_pass', sec: 1, prompt: 'supersonic tank round passing close overhead, sharp crack and whoosh' },
  { id: 'brick_debris', sec: 1.5, prompt: 'brick wall bursting apart, bricks and chunks of masonry tumbling and clattering onto the ground, dust, close' },
  // ---- fire support ----
  { id: 'shell_incoming', sec: 1.4, prompt: 'artillery shell incoming, falling whistle rising in pitch and loudness, ends abruptly just before impact, outdoors, no explosion' },
  { id: 'jet_pass', sec: 8, prompt: 'A-10 Warthog jet low pass overhead, rising turbofan whine and roar, doppler shift as it passes, fading away, outdoors, desert' },
  { id: 'collapse', sec: 4, prompt: 'mud brick building collapsing, rubble crumbling, dust, wooden beams breaking' },
  { id: 'crush', sec: 1.5, prompt: 'heavy tank crushing a wall and bushes, cracking wood, breaking bricks' },
  // ---- the street ----
  { id: 'dog_bark', sec: 1, prompt: 'stray dog barking twice in a city street, medium sized dog, outdoors, slight echo' },
  { id: 'dog_yelp', sec: 0.6, prompt: 'dog yelping in pain once, sharp high cry, outdoors' },
  { id: 'crowd_shouting', sec: 4, prompt: 'angry crowd of men shouting and jeering in a city street, many voices, no clear words, outdoors' },
  { id: 'crowd_panic', sec: 3, prompt: 'crowd panicking and scattering, screams and shouts, running feet, city street, outdoors' },
  { id: 'fire_crackle', sec: 3, prompt: 'fire crackling and roaring, burning tyres and wood, close, popping embers' },
  // ---- the crew's equipment ----
  { id: 'laser', sec: 0.5, prompt: 'military laser rangefinder beep, short electronic tone, tank fire control computer' },
  { id: 'radio', sec: 0.6, prompt: 'military radio squelch, click and short burst of static' },
  { id: 'ui_click', sec: 0.2, prompt: 'heavy toggle switch click on a military control panel' },
  { id: 'warning', sec: 1, prompt: 'tank cockpit warning buzzer, short repeated electronic alarm tone' },
  // ---- crew voices (the words are shown on screen too) ----
  { id: 'vo_gunner_sabot', sec: 2, voice: true, prompt: 'male US Army tank commander shouting over intercom: "Gunner, sabot, tank!", radio intercom filter' },
  { id: 'vo_gunner_heat_pc', sec: 2, voice: true, prompt: 'male US Army tank commander shouting over intercom: "Gunner, HEAT, PC!" (hands the gunner an armoured personnel carrier or fighting vehicle)' },
  { id: 'vo_gunner_coax_troops', sec: 2, voice: true, prompt: 'male US Army tank commander shouting over intercom: "Gunner, coax, troops!" (hands the gunner infantry)' },
  { id: 'vo_no_target', sec: 1.5, voice: true, prompt: 'male tank gunner over intercom: "No target!" (the commander designated, but there is nothing in the sight)' },
  { id: 'vo_track_damaged', sec: 1.5, voice: true, prompt: 'male tank driver shouting over intercom, urgent: "Track damaged!"' },
  { id: 'vo_turret_damaged', sec: 1.5, voice: true, prompt: 'male tank gunner shouting over intercom, urgent: "Turret drive\'s out!"' },
  { id: 'vo_knocked_out', sec: 2, voice: true, prompt: 'male tank commander shouting over intercom, urgent: "Bail out! Bail out!" (the tank is knocked out)' },
  { id: 'vo_enemy_armor_north', sec: 2, voice: true, prompt: 'male soldier on military radio, urgent: "Contact! Enemy armour, north!", radio filter' },
  { id: 'vo_enemy_east', sec: 2, voice: true, prompt: 'male soldier on military radio, urgent: "Enemy advancing, east!", radio filter' },
  { id: 'vo_enemy_west', sec: 2, voice: true, prompt: 'male soldier on military radio, urgent: "Enemy advancing, west!", radio filter' },
  { id: 'vo_enemy_centre', sec: 2, voice: true, prompt: 'male soldier on military radio, urgent: "Enemy advancing, centre!", radio filter' },
  { id: 'vo_breakthrough', sec: 2, voice: true, prompt: 'male soldier on military radio, alarmed: "Enemy vehicle through the line!", radio filter' },
  { id: 'vo_range_gates', sec: 2, voice: true, prompt: 'range safety officer on radio, calm and firm: "Drive through the orange gates.", radio filter' },
  { id: 'vo_range_fire', sec: 2, voice: true, prompt: 'range safety officer on radio, firm: "Firing point. Stop and engage.", radio filter' },
  { id: 'vo_range_clear', sec: 2, voice: true, prompt: 'range safety officer on radio, approving: "Targets down. Drive on.", radio filter' },
  { id: 'vo_ds_push', sec: 2.5, voice: true, prompt: 'male US Army officer on military radio: "The line is broken. Push north to the objective.", radio filter' },
  { id: 'vo_ds_contact', sec: 2.5, voice: true, prompt: 'male soldier on military radio, urgent: "Contact! T-72s out of the dust, north-east!", radio filter, wind' },
  { id: 'vo_ds_wave', sec: 2, voice: true, prompt: 'male soldier on military radio, urgent: "Another wave! More armour!", radio filter' },
  { id: 'vo_so_converging', sec: 2.5, voice: true, prompt: 'male soldier on military radio, gunfire behind: "More of them, converging on the crash site!", radio filter' },
  { id: 'vo_yu_armour', sec: 3, voice: true, prompt: 'male soldier on military radio: "Armour coming down the valley road! Weapons free!", radio filter' },
  { id: 'vo_yu_more', sec: 2.5, voice: true, prompt: 'male soldier on military radio: "More of them, and infantry on the slopes!", radio filter' },
  { id: 'vo_identified', sec: 1, voice: true, prompt: 'male soldier over tank intercom: "Identified!"' },
  { id: 'vo_up', sec: 1, voice: true, prompt: 'male tank loader shouting: "Up!" over intercom' },
  { id: 'vo_up_sabot', sec: 1.2, voice: true, prompt: 'male tank loader shouting: "Sabot up!" over intercom (used instead of "Up!" when a sabot round is loaded)' },
  { id: 'vo_up_heat', sec: 1.2, voice: true, prompt: 'male tank loader shouting: "HEAT up!" over intercom (used instead of "Up!" when a HEAT round is loaded)' },
  { id: 'vo_up_he', sec: 1.2, voice: true, prompt: 'male tank loader shouting: "HE up!" over intercom (used instead of "Up!" when an HE round is loaded)' },
  { id: 'vo_sabot_low', sec: 1.5, voice: true, prompt: 'male tank loader over intercom: "Sabot low!" (said when only three sabot rounds are left)' },
  { id: 'vo_heat_low', sec: 1.5, voice: true, prompt: 'male tank loader over intercom: "HEAT low!" (said when only three HEAT rounds are left)' },
  { id: 'vo_he_low', sec: 1.5, voice: true, prompt: 'male tank loader over intercom: "HE low!" (said when only three HE rounds are left)' },
  { id: 'vo_sabot_out', sec: 1.5, voice: true, prompt: 'male tank loader over intercom: "Sabot out!" (the last sabot round is in the breech; the racks are empty)' },
  { id: 'vo_heat_out', sec: 1.5, voice: true, prompt: 'male tank loader over intercom: "HEAT out!" (the last HEAT round is in the breech)' },
  { id: 'vo_he_out', sec: 1.5, voice: true, prompt: 'male tank loader over intercom: "HE out!" (the last HE round is in the breech)' },
  { id: 'vo_fire', sec: 1, voice: true, prompt: 'male tank commander shouting "Fire!" over intercom' },
  { id: 'vo_on_the_way', sec: 1.2, voice: true, prompt: 'male tank gunner shouting "On the way!" over intercom' },
  { id: 'vo_on_the_way_sabot', sec: 1.5, voice: true, prompt: 'male tank gunner shouting "Sabot, on the way!" over intercom (used instead of "On the way!" when firing sabot)' },
  { id: 'vo_on_the_way_heat', sec: 1.5, voice: true, prompt: 'male tank gunner shouting "HEAT, on the way!" over intercom (used instead of "On the way!" when firing HEAT)' },
  { id: 'vo_on_the_way_he', sec: 1.5, voice: true, prompt: 'male tank gunner shouting "HE, on the way!" over intercom (used instead of "On the way!" when firing HE)' },
  { id: 'vo_target', sec: 1, voice: true, prompt: 'male tank commander over intercom: "Target! Cease fire."' },
  { id: 'vo_contact', sec: 1.5, voice: true, prompt: 'male soldier on radio: "Contact front!", military radio filter, urgent' },
  { id: 'vo_hit', sec: 1.2, voice: true, prompt: 'male tank crewman shouting "We\'re hit!" over intercom, urgent' },
  { id: 'vo_driver_move', sec: 1.2, voice: true, prompt: 'male tank commander over intercom: "Driver, move out."' },
  { id: 'vo_driver_stop', sec: 1, voice: true, prompt: 'male tank commander over intercom: "Driver, stop."' },
  { id: 'vo_driver_back', sec: 1.2, voice: true, prompt: 'male tank commander over intercom: "Driver, back up."' },
  { id: 'vo_roger', sec: 1.2, voice: true, prompt: 'male soldier on military radio: "Roger, wilco.", radio static filter' },
  { id: 'vo_moving', sec: 1.2, voice: true, prompt: 'male soldier on military radio: "Moving now.", radio filter' },
  // ---- the platoon on the radio: the player's orders, and the wingmen ----
  { id: 'vo_plt_wedge', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, wedge."' },
  { id: 'vo_plt_line', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, line."' },
  { id: 'vo_plt_column', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, form column."' },
  { id: 'vo_plt_echelon', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, echelon."' },
  { id: 'vo_plt_follow', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, follow me."' },
  { id: 'vo_plt_hold', sec: 2, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, halt. Hold here."' },
  { id: 'vo_plt_move', sec: 2, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, move to the marked grid." (sent from the map)' },
  { id: 'vo_plt_weapons_free', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, weapons free."' },
  { id: 'vo_plt_hold_fire', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, hold fire."' },
  { id: 'vo_plt_speed', sec: 1.5, voice: true, prompt: 'male tank platoon leader on military radio: "Platoon, pick up the pace." (when the platoon goes to full speed)' },
  { id: 'vo_wing_kill', sec: 1.5, voice: true, prompt: 'male tank wingman on military radio, steady: "Sabre, target destroyed." (a wingman\'s kill)' },
  { id: 'vo_wing_hit', sec: 2, voice: true, prompt: 'male tank wingman on military radio, urgent: "Sabre\'s hit. We\'re out of action." (a wingman knocked out)' },
  // ---- fire support on the radio ----
  { id: 'vo_laser_on', sec: 1.5, voice: true, prompt: 'tank commander on intercom, calm: "Laser on. Target marked."' },
  { id: 'vo_arty_request', sec: 3.5, voice: true, prompt: 'tank commander on military radio: "Steel, Red One. Fire mission, target marked by laser, over."' },
  { id: 'vo_arty_ack', sec: 3, voice: true, prompt: 'artillery radio operator on military radio, flat and calm: "Red One, Steel. Fire mission, copy. Stand by."' },
  { id: 'vo_arty_shot', sec: 1.5, voice: true, prompt: 'artillery radio operator on military radio: "Shot, over." (the guns have fired)' },
  { id: 'vo_arty_splash', sec: 1.5, voice: true, prompt: 'artillery radio operator on military radio: "Splash, over." (five seconds to impact)' },
  { id: 'vo_arty_complete', sec: 1.5, voice: true, prompt: 'artillery radio operator on military radio: "Rounds complete, over."' },
  { id: 'vo_arty_effect', sec: 2.5, voice: true, prompt: 'tank commander on military radio: "Good effect on target. End of mission." (the barrage killed something)' },
  { id: 'vo_arty_wait', sec: 2.5, voice: true, prompt: 'artillery radio operator on military radio: "Negative, guns are reloading. Wait one."' },
  { id: 'vo_arty_ready', sec: 2.5, voice: true, prompt: 'artillery radio operator on military radio: "Steel is ready for your fire mission."' },
  { id: 'vo_danger_close', sec: 1.5, voice: true, prompt: 'tank commander on military radio, urgent: "Danger close! Button up!" (the strike is near friendly tanks)' },
  { id: 'vo_air_request', sec: 3.5, voice: true, prompt: 'tank commander on military radio: "Hawg, Red One. Request air strike, target marked by laser, over."' },
  { id: 'vo_air_ack', sec: 3, voice: true, prompt: 'fighter pilot on cockpit radio, calm and clipped: "Red One, Hawg Two-One. Copy, inbound, one minute."' },
  { id: 'vo_air_spot', sec: 1.5, voice: true, prompt: 'fighter pilot on cockpit radio: "Spot. Captured." (his pod has found the laser spot)' },
  { id: 'vo_air_cleared', sec: 1.5, voice: true, prompt: 'tank commander on military radio: "Cleared hot!"' },
  { id: 'vo_air_rolling', sec: 1.5, voice: true, prompt: 'fighter pilot on cockpit radio: "Rolling in, weapon away."' },
  { id: 'vo_air_lost_spot', sec: 2, voice: true, prompt: 'fighter pilot on cockpit radio, urgent: "Lost the spot! Keep your laser on!"' },
  { id: 'vo_air_off', sec: 1.5, voice: true, prompt: 'fighter pilot on cockpit radio: "Off target, good hits."' },
  { id: 'vo_air_ready', sec: 2.5, voice: true, prompt: 'operations officer on military radio: "Hawg flight back on station, ready for tasking."' },
  { id: 'vo_air_wait', sec: 2.5, voice: true, prompt: 'operations officer on military radio: "Negative, no air available. Wait one."' },
];

export const SOUND_IDS = new Set(SOUNDS.map((s) => s.id));

/** The recordings present for each sound, from the build's list of files in public/sfx/. */
export function recordingsFor(files) {
  const map = {};
  for (const f of files) {
    const m = /^(.+?)(?:_(\d+))?\.(mp3|ogg|wav|flac|m4a)$/i.exec(f);
    if (!m) continue;
    // prefer the exact id (an id may itself end in digits, e.g. a file "m2_shot.mp3")
    const whole = f.replace(/\.(mp3|ogg|wav|flac|m4a)$/i, '');
    const id = SOUND_IDS.has(whole) ? whole : m[1];
    if (!SOUND_IDS.has(id)) continue;
    (map[id] ||= []).push(f);
  }
  return map;
}
