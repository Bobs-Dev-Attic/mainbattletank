// Every sound in the game. Each one is synthesized as a placeholder until a recording is dropped
// into public/sfx/ as <id>.mp3 (or .ogg, .wav, .flac, .m4a). Several takes of one sound go in as
// <id>_01.mp3, <id>_02.mp3…: each time it plays, one is picked at random. docs/SOUNDS.md is made
// from this list (npm run sounds:doc) with the prompts for generating them in ComfyUI.
//
// loop: the sound loops (make its end run into its start); sec: a good length; prompt: a
// starting point for a text-to-audio model (Stable Audio Open and the like).
// radio: a voice heard over the radio; the game plays it through a radio's narrow band, with
// hiss and squelch, so a clean recording sounds right too.

import { radioSounds, VOICES } from './callsigns.js';
import { NARRATION, narrationIds } from './narration.js';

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
  { id: 'rock_clank', sec: 0.8, prompt: 'a thrown stone hitting the steel armour of a tank, sharp hollow clank then the stone clattering off, outdoors, close' },
  { id: 'bottle_smash', sec: 1, prompt: 'a thrown glass bottle smashing against steel, bright crash and shards tinkling down, outdoors, close' },
  { id: 'water_splash', sec: 1.2, prompt: 'heavy tank tracks churning through a shallow muddy river, water splashing and sloshing, mud sucking, outdoors' },
  { id: 'rock_clatter', sec: 0.6, prompt: 'a thrown stone landing on hard dusty ground and bouncing, small dry clatter, outdoors' },
  { id: 'throw_whoosh', sec: 0.4, prompt: 'a stone thrown hard by hand, short swish of the arm and the stone whirring away, close' },
  { id: 'glass_break', sec: 1.2, prompt: 'window pane shattering, sharp crash of breaking glass then shards tinkling onto a hard floor, close, outdoors' },
  // ---- fire support ----
  { id: 'shell_incoming', sec: 1.4, prompt: 'artillery shell incoming, falling whistle rising in pitch and loudness, ends abruptly just before impact, outdoors, no explosion' },
  { id: 'gau8', sec: 3, prompt: 'A-10 Warthog GAU-8 Avenger 30mm rotary cannon firing a two second burst, a deep continuous tearing BRRRT, heard from a distance on the ground, with echo rolling across hills' },
  { id: 'heli_rotor', sec: 4, prompt: 'AH-64 Apache attack helicopter hovering at a distance, deep rhythmic rotor blade thump and turbine whine, steady, outdoors, no doppler' },
  { id: 'jet_pass', sec: 8, prompt: 'A-10 Warthog jet low pass overhead, rising turbofan whine and roar, doppler shift as it passes, fading away, outdoors, desert' },
  { id: 'collapse', sec: 4, prompt: 'mud brick building collapsing, rubble crumbling, dust, wooden beams breaking' },
  { id: 'crush', sec: 1.5, prompt: 'heavy tank crushing a wall and bushes, cracking wood, breaking bricks' },
  // ---- the street ----
  { id: 'dog_bark', sec: 1, prompt: 'stray dog barking twice in a city street, medium sized dog, outdoors, slight echo' },
  { id: 'wings_flap', sec: 1.2, prompt: 'a large bird taking off in alarm, a few heavy wingbeats, feathers whooshing, close, outdoors' },
  { id: 'vulture_hiss', sec: 1.5, prompt: 'vultures squabbling over a carcass, harsh hisses, grunts and raspy croaks, wings flapping, close, outdoors' },
  { id: 'crow_caw', sec: 1.2, prompt: 'a carrion crow cawing twice, harsh, outdoors, some distance away' },
  { id: 'flies_buzz', sec: 2.5, prompt: 'a swarm of flies buzzing close by, droning and darting, outdoors, quiet background' },
  { id: 'deer_alarm', sec: 1, prompt: 'a roe deer barking in alarm, a single hoarse gruff bark, forest edge, some distance away' },
  { id: 'bird_song', sec: 2.5, since: '0.44.0', prompt: 'a songbird singing a short bright trill and chirps in a forest, close, quiet background of leaves' },
  { id: 'squirrel_chatter', sec: 1.2, since: '0.44.0', prompt: 'a squirrel chattering and scolding, rapid dry clicking chirps, forest, close' },
  { id: 'boar_grunt', sec: 1.2, prompt: 'a wild boar grunting and snorting while rooting in leaves, low guttural, close, forest' },
  { id: 'goat_bleat', sec: 1.2, since: '0.48.0', prompt: 'a goat bleating, a rough nasal meh-eh-eh, outdoors on a hillside, close' },
  { id: 'sheep_bleat', sec: 1.5, since: '0.48.0', prompt: 'a sheep bleating twice, a flock in the distance, open hillside, outdoors' },
  { id: 'camel_groan', sec: 1.8, since: '0.48.0', prompt: 'a camel groaning and grumbling, a deep gurgling roar, desert, close' },
  { id: 'flare_launch', sec: 1.6, since: '0.50.0', prompt: 'a distant mortar thump firing an illumination round, a dull boom with a short rising whoosh, outdoors at night' },
  { id: 'flare_pop', sec: 1.4, since: '0.50.0', prompt: 'a flare shell bursting high overhead, a soft pop followed by a long sputtering hiss, outdoors at night' },
  { id: 'smoke_launch', sec: 1.5, since: '0.61.0', prompt: 'a tank firing smoke grenades, a rapid series of dull thumps then a hiss of smoke grenades bursting, outdoors' },
  { id: 'cow_moo', sec: 1.8, since: '0.55.0', prompt: 'a cow mooing, a long low lowing call, a field in the countryside, close' },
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
  { id: 'vo_driver_around', sec: 1.5, voice: true, since: '0.135.0', prompt: 'male US Army tank driver over intercom, calm and quick, engine noise behind: "Going round it."' },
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
  { id: 'vo_wing_through', sec: 2.5, voice: true, since: '0.82.2', prompt: 'male tank wingman on military radio, matter-of-fact: "No way round. We\'re going through the buildings." (a wingman ploughing through houses because the streets are blocked)' },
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
  { id: 'vo_a10_guns', sec: 2, voice: true, prompt: 'fighter pilot on cockpit radio, calm and clipped: "Rolling in. Guns, guns, guns."' },
  { id: 'vo_f117_request', sec: 3.5, voice: true, prompt: 'tank commander on military radio: "Ghost, Red One. Request precision strike, target marked by laser, over."' },
  { id: 'vo_f117_ack', sec: 3, voice: true, prompt: 'stealth bomber pilot on cockpit radio, very calm, quiet: "Red One, Ghost One-Seven. Copy. Keep your laser on it."' },
  { id: 'vo_f117_away', sec: 2, voice: true, prompt: 'stealth bomber pilot on cockpit radio, very calm: "Bomb away. Nine seconds."' },
  { id: 'vo_f117_off', sec: 2, voice: true, prompt: 'stealth bomber pilot on cockpit radio, very calm: "Shack. Good hits. Ghost is off."' },
  { id: 'vo_f117_ready', sec: 2.5, voice: true, prompt: 'operations officer on military radio: "Ghost back on station, ready for tasking."' },
  { id: 'vo_apache_request', sec: 3.5, voice: true, prompt: 'tank commander on military radio: "Longbow, Red One. Request close air support at my laser spot, over."' },
  { id: 'vo_apache_ack', sec: 2.5, voice: true, prompt: 'Apache helicopter pilot on radio, rotor noise behind him: "Red One, Longbow Six. Copy, on our way."' },
  { id: 'vo_apache_on_station', sec: 2, voice: true, prompt: 'Apache helicopter pilot on radio, rotor noise behind him: "Longbow on station. Engaging."' },
  { id: 'vo_apache_rifle', sec: 1, voice: true, prompt: 'Apache helicopter gunner on radio, rotor noise behind him, short: "Rifle." (a Hellfire missile launched)' },
  { id: 'vo_apache_off', sec: 3, voice: true, prompt: 'Apache helicopter pilot on radio, rotor noise behind him: "Longbow is Winchester. Returning to rearm."' },
  { id: 'vo_apache_ready', sec: 2.5, voice: true, prompt: 'operations officer on military radio: "Longbow back on station, ready for tasking."' },
  { id: 'vo_air_wait', sec: 2.5, voice: true, prompt: 'operations officer on military radio: "Negative, no air available. Wait one."' },
  // ---- 0.24.0: rocket artillery, and the weapons that used to borrow other sounds ----
  // since: the version that added it; was: what it stood in for before (a recording of that sound
  // may be playing where this one is wanted: record this and it takes over)
  { id: 'mlrs_launch', sec: 4, since: '0.24.0', was: 'rpg_launch', prompt: 'M270 MLRS rocket launcher firing a ripple salvo of twelve rockets, a rolling series of deep whooshing roars and cracks, each rocket rushing away, long echo across open ground, heard from a few hundred metres' },
  { id: 'atgm_launch', sec: 2.5, since: '0.24.0', was: 'rpg_launch', prompt: 'anti-tank guided missile launching from a helicopter, a sharp pop then a hissing rocket motor rushing away into the distance, outdoors' },
  { id: 'zu23_shot', sec: 0.6, since: '0.24.0', was: 'autocannon', prompt: 'single shot of a ZU-23-2 twin 23mm anti-aircraft gun firing at ground targets, sharp, fast and hard, a double crack, outdoors, medium distance' },
  { id: 'm230_shot', sec: 0.5, since: '0.24.0', was: 'autocannon', prompt: 'single shot of the 30mm M230 chain gun on an Apache helicopter, a hard thudding bang, outdoors, medium distance' },
  { id: 'bomb_blast', sec: 7, since: '0.24.0', was: 'explosion_big', prompt: 'enormous explosion of a 2,000 pound laser-guided bomb, a deep thunderous blast and shock wave, rolling roar, rubble and debris raining down for seconds, heard from half a kilometre' },
  { id: 'vo_mlrs_request', sec: 3.5, voice: true, since: '0.24.0', prompt: 'tank commander on military radio: "Thunder, Red One. Fire mission, target marked by laser, over."' },
  { id: 'vo_mlrs_ack', sec: 3, voice: true, since: '0.24.0', prompt: 'rocket artillery radio operator on military radio, flat and calm: "Red One, Thunder. Fire mission, copy. Stand by."' },
  { id: 'vo_mlrs_shot', sec: 2, voice: true, since: '0.24.0', prompt: 'rocket artillery radio operator on military radio: "Rockets away, over." (the launcher has fired)' },
  { id: 'vo_mlrs_wait', sec: 3, voice: true, since: '0.24.0', prompt: 'rocket artillery radio operator on military radio: "Negative, launcher is reloading. Wait one."' },
  { id: 'vo_mlrs_ready', sec: 2.5, voice: true, since: '0.24.0', prompt: 'rocket artillery radio operator on military radio: "Thunder is ready for your fire mission."' },
  // ---- 0.24.0: the bridges and the passes ----
  { id: 'vo_bridge_contact', sec: 3, voice: true, since: '0.24.0', prompt: 'male soldier on military radio, urgent: "Armour on the far bank! They\'re making for the bridge!", radio filter' },
  { id: 'vo_bridge_more', sec: 2.5, voice: true, since: '0.24.0', prompt: 'male soldier on military radio, urgent: "Second group coming down to the bridge!", radio filter' },
  { id: 'vo_bridge_held', sec: 3, voice: true, since: '0.24.0', prompt: 'male US Army officer on military radio, relieved: "The bridge is ours. Well done, Sabre."' },
  { id: 'vo_pass_contact', sec: 3, voice: true, since: '0.24.0', prompt: 'male soldier on military radio, urgent: "Column in the pass! Hold the choke point!", radio filter' },
  { id: 'vo_pass_more', sec: 2.5, voice: true, since: '0.24.0', prompt: 'male soldier on military radio, urgent: "More vehicles behind them, coming up the pass!", radio filter' },
  // ---- 0.25.0: Afghanistan: the Hinds, and the missiles ----
  { id: 'hind_rotor', sec: 4, since: '0.25.0', was: 'heli_rotor', prompt: 'Soviet Mi-24 Hind attack helicopter flying low past, heavy slow rotor blade thump and a whining turbine, closer and louder than a distant Apache, outdoors' },
  { id: 'hind_gun', sec: 0.6, since: '0.150.0', prompt: 'a four-barrel 12.7 mm Gatling machine gun in a helicopter\'s chin turret firing a burst a few hundred metres away, a fast ripping mechanical buzz, outdoors' },
  { id: 'hind_rockets', sec: 3, since: '0.25.0', was: 'rpg_launch', prompt: 'S-8 rocket pod on a helicopter firing a salvo of twenty unguided rockets, a ripping rolling whoosh of rocket motors, outdoors, close then fading' },
  { id: 'hind_crash', sec: 6, since: '0.25.0', was: 'explosion_big', prompt: 'a helicopter hit and crashing: a whining engine and failing rotor, then the tearing crash of the rotor blades striking the ground, a heavy impact and a burst of fire, debris scattering, outdoors, close' },
  { id: 'missile_warning', sec: 2, since: '0.25.0', prompt: 'tank missile launch warning alarm, a rapid urgent electronic beeping, intercom, short' },
  { id: 'vo_hind_inbound', sec: 3, voice: true, since: '0.25.0', prompt: 'male soldier on military radio, urgent: "Helicopters! Hinds inbound, low and fast!", radio filter' },
  { id: 'vo_hind_down', sec: 2, voice: true, since: '0.25.0', prompt: 'male soldier on military radio, elated: "Hind down! Splash one!", radio filter' },
  { id: 'vo_hind_missile', sec: 2, voice: true, since: '0.25.0', prompt: 'tank commander on intercom, sharp: "Missile launch! Missile launch! Break left!"' },
  { id: 'vo_sp_technicals', sec: 3, voice: true, since: '0.83.0', prompt: 'convoy escort commander on military radio from a moving Humvee, urgent, engine roar and a heavy machine gun firing: "Escort One, contact south! Technicals coming out of the dunes!", radio filter (the first raid on the desert convoy)' },
  { id: 'vo_sp_more', sec: 3, voice: true, since: '0.83.0', prompt: 'convoy escort commander on military radio from a moving Humvee, urgent, engine roar and gunfire: "More of them, with a BMP! They\'re going for the trucks!", radio filter (a second raid, with an armoured vehicle, closing on the supply trucks)' },
  { id: 'vo_sp_armour_ahead', sec: 3, voice: true, since: '0.83.0', prompt: 'convoy escort commander on military radio from a moving Humvee, alarmed, engine roar: "Armour on the road ahead, south-west! Get out in front of us!", radio filter (an enemy tank waiting further down the highway; he wants the player\'s tanks to lead)' },
  { id: 'vo_sp_cutting', sec: 3, voice: true, since: '0.83.0', prompt: 'convoy escort commander on military radio from a moving Humvee, urgent, engine roar and gunfire: "Technicals north-west! They\'re trying to cut the road!", radio filter (the last raid, racing to block the highway near its end)' },
  { id: 'vo_sp_ambush', sec: 3, voice: true, since: '0.83.0', prompt: 'convoy escort commander on military radio from a moving Humvee, shouting over heavy gunfire and bullets hitting metal: "Ambush, ambush! We\'re taking fire! Keep the trucks moving!", radio filter (hidden infantry with rockets opening up on the convoy from beside the road)' },
  { id: 'vo_sp_converging', sec: 3, voice: true, since: '0.83.0', prompt: 'frightened UN guard on a handheld radio, out of breath, gunfire close by: "More of them, coming down every street! Hurry, please!", radio filter (the guard pinned down with the aid workers at the crossroads as militia close in)' },
  { id: 'vo_sp_rolling', sec: 5, voice: true, since: '0.83.0', prompt: 'rescue column leader on military radio, calm and purposeful, engines starting up behind him: "Rescue One. We see you at the crossroads. We\'re rolling from the airfield: keep that road open for us!", radio filter (the trucks setting out to fetch the aid workers once the tanks reach them)' },
  { id: 'vo_sp_boarding', sec: 3, voice: true, since: '0.83.0', prompt: 'rescue column leader on military radio, urgent, shouting over a truck engine and gunfire: "Truck\'s at the crossroads! Everybody aboard: move, move!", radio filter (the truck has stopped at the crossroads and the survivors run for it)' },
  { id: 'vo_sp_out', sec: 3.5, voice: true, since: '0.83.0', prompt: 'rescue column leader on military radio, tense but relieved, engines revving: "That\'s everyone we can get. Rescue One moving out, back to the airfield!", radio filter (the loaded trucks turning for home)' },
  { id: 'vo_sp_tank_hit', sec: 4.5, voice: true, since: '0.83.0', prompt: 'tank platoon sergeant on military radio, sharp, a huge fire roaring in the background: "Storage tank\'s going up! Check your fire round the tanks: we need this place standing!", radio filter (a fuel storage tank exploding after a stray round)' },
  { id: 'vo_sp_tank_another', sec: 2.5, voice: true, since: '0.83.0', prompt: 'tank platoon sergeant on military radio, angry, fire roaring in the background: "Another tank\'s burning! Watch your fire!", radio filter (a second or later fuel tank set alight)' },
  { id: 'vo_sp_alert', sec: 2.5, voice: true, since: '0.83.0', prompt: 'tank wingman on military radio, alarmed: "They\'ve seen us! The whole refinery\'s waking up!", radio filter (the refinery garrison spotting the platoon and opening fire)' },
  { id: 'vo_sp_counter', sec: 5.5, voice: true, since: '0.83.0', prompt: 'battalion commander on military radio, steady and firm: "Refinery secured, good work. Enemy armour moving up from the west: counterattack. Hold the refinery.", radio filter (headquarters warning the platoon that has just taken the refinery)' },
  { id: 'vo_sp_west', sec: 2.5, voice: true, since: '0.83.0', prompt: 'tank wingman on military radio, urgent: "Tanks west of the refinery, coming in fast!", radio filter (the first wave of the counterattack in sight)' },
  { id: 'vo_sp_second', sec: 2.5, voice: true, since: '0.83.0', prompt: 'tank wingman on military radio, urgent, gunfire behind: "Second wave! More armour, north-west!", radio filter (the second wave of the counterattack in sight)' },
  { id: 'vo_sp_patrol_contact', sec: 3.5, voice: true, since: '0.83.0', prompt: 'infantry patrol leader on a handheld radio, breathless, rifle fire and shouting around him: "Contact, contact! We\'re pinned down: we need you on that fire!", radio filter (soldiers on foot caught in an ambush in a village, calling the tanks for help)' },
  { id: 'vo_sp_man_down', sec: 2, voice: true, since: '0.83.0', prompt: 'infantry patrol leader on a handheld radio, breathless and shaken, rifle fire around him: "Man down! I\'ve got a man down!", radio filter (one of the patrol hit)' },
  { id: 'vo_af_contact', sec: 3, voice: true, since: '0.25.0', prompt: 'male soldier on military radio, urgent: "Contact! Soviet armour in the valley!", radio filter' },
  // ---- weather (0.27.0) ----
  { id: 'rain', loop: true, sec: 10, since: '0.27.0', was: 'wind', prompt: 'steady heavy rain falling on a tank hull and wet ground, hiss of drops, patter on steel, no thunder, seamless loop' },
  { id: 'thunder_crack', sec: 5, since: '0.27.0', was: 'explosion_big', prompt: 'a close lightning strike: a sharp tearing crack and a huge thunderclap, then a long deep rolling rumble across an open valley' },
  { id: 'ice_crack', sec: 2, since: '0.37.0', was: 'crush', prompt: 'ice on a frozen river cracking and giving way under a heavy tank: a sharp groaning crack that runs away across the surface, then a heavy splash and plates of ice grinding together' },
  { id: 'thunder_roll', sec: 8, since: '0.27.0', was: 'wind', prompt: 'distant thunder, a long low rolling rumble that swells and fades over several seconds, heavy storm, far away' },
  // ---- 0.86.1: the weather coming and going ----
  { id: 'wind_gust', sec: 4, since: '0.86.1', was: 'wind', prompt: 'a single strong gust of wind sweeping across open ground and past a tank, a rising roar and whoosh through grass and trees, flapping canvas, then dying away, outdoors' },
  { id: 'thunder_distant', sec: 9, since: '0.86.1', was: 'thunder_roll', prompt: 'thunder rolling in from very far away before a storm: a faint, deep, muffled rumble low on the horizon that grumbles on for several seconds, no crack, calm air' },
  // ---- 0.87.0: crews bailing out of knocked-out vehicles (bailout.js) ----
  { id: 'hatch_open', sec: 1.2, since: '0.87.0', was: 'part_break', prompt: 'a heavy steel tank hatch flung open from inside: the clunk of the latch, a hinge squeal and a loud ringing clang as the lid slams back against its stop, outdoors, close' },
  { id: 'crew_shout', sec: 2, since: '0.87.0', prompt: 'two soldiers shouting urgently to each other as they scramble out of a burning tank, panicked, coughing in smoke, words unclear, crackling fire behind, outdoors' },
  { id: 'crew_medic', sec: 2.5, since: '0.87.0', prompt: 'wounded American soldier on the ground shouting for help, hoarse and in pain, urgent: "Medic! Medic! I need a medic over here!", gunfire far off, outdoors' },
  { id: 'crew_help', sec: 2.5, since: '0.87.0', prompt: 'wounded American tank crewman calling out weakly, in pain, desperate: "Help! I\'m hit! Somebody help me!", outdoors' },
  // ---- 0.88.0: Dustoff, the medevac mission ----
  { id: 'vo_dustoff_down', sec: 4.5, voice: true, radio: true, since: '0.88.0', prompt: 'male US Army platoon sergeant on military radio, urgent, the sound of a burning vehicle near him: "Sabre Four has hit a mine! The crew is out, three wounded. Dustoff is spinning up: get to them and hold that ground!", radio filter' },
  { id: 'vo_dustoff_eta', sec: 3, voice: true, radio: true, since: '0.88.0', prompt: 'US Army medevac helicopter pilot on military radio, calm, rotor noise behind him: "Dustoff Two-One is airborne. E.T.A. two and a half minutes. Keep them alive till then.", radio filter' },
  { id: 'vo_dustoff_contact', sec: 2.5, voice: true, radio: true, since: '0.88.0', prompt: 'male US soldier on military radio, shouting, gunfire around him: "Troops in the open! They\'re going for the wreck!", radio filter' },
  { id: 'vo_dustoff_aa', sec: 3.5, voice: true, radio: true, since: '0.88.0', prompt: 'male US soldier on military radio, urgent: "More of them, east! An anti-aircraft gun with them: kill it before the bird comes in!", radio filter' },
  { id: 'vo_dustoff_inbound', sec: 2.5, voice: true, radio: true, since: '0.88.0', prompt: 'US Army medevac helicopter pilot on military radio, rotor noise behind him: "Dustoff Two-One inbound from the south, low. One minute.", radio filter' },
  { id: 'vo_dustoff_final', sec: 2.5, voice: true, radio: true, since: '0.88.0', prompt: 'US Army medevac helicopter pilot on military radio, loud rotor noise, tense: "Dustoff Two-One, short final. Keep their heads down!", radio filter' },
  { id: 'vo_dustoff_land', sec: 2.5, voice: true, radio: true, since: '0.88.0', prompt: 'US Army helicopter crew chief on military radio, shouting over rotor wash: "Dustoff is down! Medics are out. Get them aboard!", radio filter' },
  { id: 'vo_dustoff_fire', sec: 2.5, voice: true, radio: true, since: '0.88.0', prompt: 'US Army medevac helicopter pilot on military radio, alarmed, rounds striking the airframe: "Dustoff taking fire! Clear that L.Z.!", radio filter' },
  { id: 'vo_dustoff_lift', sec: 3, voice: true, radio: true, since: '0.88.0', prompt: 'US Army medevac helicopter pilot on military radio, rotor noise rising: "Dustoff lifting! We have your wounded. Thanks for the cover!", radio filter' },
  // ---- kill cam (0.100.2) ----
  { id: 'killcam_rewind', sec: 1.6, since: '0.100.2', prompt: 'a cinematic rewind effect for an instant replay: a fast reversed whoosh that sweeps down in pitch, tape-spool chatter and a soft low thump as it stops, clean, no music' },
  { id: 'killcam_impact', sec: 3, since: '0.100.2', prompt: 'a slow-motion tank round strike for a replay: a deep stretched boom, pitched down and drawn out, a ringing metallic hit and a long low rumble tailing off, cinematic, no music' },
  { id: 'turret_strike', sec: 1.4, since: '0.102.0', was: 'barrier_hit', prompt: 'a tank turret or gun barrel swinging into a brick and concrete wall: a heavy dull thud of steel on masonry, a hollow ring of the steel, cracking plaster and bricks and grit pattering down, outdoors, close' },
  { id: 'vo_gun_struck', sec: 2.5, voice: true, since: '0.102.0', prompt: 'male tank gunner shouting over intercom, annoyed: "Gun hit the wall! Tube\'s out of true!"' },
  { id: 'vo_watch_gun', sec: 1.5, voice: true, since: '0.102.0', prompt: 'male tank driver over intercom, sharp: "Watch the gun!"' },
  { id: 'vo_bustle_hit', sec: 1.5, voice: true, since: '0.102.0', prompt: 'male tank loader over intercom, sharp: "Bustle hit the wall!"' },
  { id: 'vo_hold_traverse', sec: 2.5, voice: true, since: '0.104.0', prompt: 'male US Army tank commander over intercom, sharp warning: "Gunner, hold your traverse! You\'re going to hit it!"' },
  { id: 'vo_traverse_blocked', sec: 1.8, voice: true, since: '0.104.0', prompt: 'male tank gunner over intercom, frustrated: "Traverse blocked!"' },
  // ---- 0.106.0: the Ukraine · NATO campaign ----
  { id: 'vo_ua_belt_through', sec: 3, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, urgent: "Through the belt. Strongpoint at the crossroads, ahead!", radio filter' },
  { id: 'vo_ua_crossroads', sec: 2.5, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, fierce: "Crossroads clear! On to the village!", radio filter' },
  { id: 'vo_ua_counter', sec: 4.5, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, urgent: "Village is ours. Drone sees armour from the north, counterattack! Hold the village!", radio filter' },
  { id: 'vo_ua_counter_contact', sec: 3.5, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, shouting: "Armour and a helicopter from the north! Here they come!", radio filter, gunfire behind' },
  { id: 'vo_ua_tree_contact', sec: 3.5, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, tense, wind behind: "Movement on the road from the north! Armour and infantry!", radio filter' },
  { id: 'vo_ua_tree_more', sec: 3.5, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, shouting over gunfire: "Second assault, bigger! Infantry on foot in the trees!", radio filter' },
  { id: 'vo_ua_tree_last', sec: 3.5, voice: true, since: '0.106.0', prompt: 'Ukrainian army officer on military radio, speaking English with a Ukrainian accent, shouting, explosions behind: "Everything they have, and two helicopters! Hold the line!", radio filter' },
  { id: 'vo_nato_contact', sec: 4, voice: true, since: '0.106.0', prompt: 'male US Army officer on military radio, urgent: "Column on the east road, heading for the bridge! Weapons free on anything armed!", radio filter' },
  { id: 'vo_nato_more', sec: 3.5, voice: true, since: '0.106.0', prompt: 'male US Army officer on military radio, shouting: "Second echelon, tanks and a gunship! Call the guns in on them!", radio filter' },
  { id: 'vo_nato_last', sec: 4, voice: true, since: '0.106.0', prompt: 'male US Army officer on military radio, shouting over explosions: "Their main body! The brigade is ten minutes out, hold that bridge!", radio filter' },
  { id: 'vo_nato_relief', sec: 3, voice: true, since: '0.106.0', prompt: 'male US Army officer on military radio, relieved, calm: "Brigade is up. You held the bridge. Well done.", radio filter' },
  // ---- vehicle breakage (0.41.0) ----
  { id: 'cookoff_pop', sec: 1.5, since: '0.98.0', prompt: 'ammunition cooking off inside a burning tank wreck: a sharp muffled bang, a rattle of smaller cracks and a whoosh of flame, metal ringing, heard from 50 metres' },
  { id: 'part_break', sec: 1.2, since: '0.41.0', was: 'ricochet', prompt: 'a piece of armour skirt or stowage box torn off a tank by a hit: a hard metallic clang, a rending tear of thin steel and the clatter of it tumbling over the ground' },
  // ---- railways (0.40.0) ----
  { id: 'train_horn', sec: 4, since: '0.40.0', prompt: 'a freight locomotive air horn: two long deep blasts and a short one, a loud two-tone chord, outdoors, echoing across open ground' },
  { id: 'train_pass', sec: 10, since: '0.40.0', prompt: 'a long freight train passing close on steel rails: the diesel engine throbbing and then the clatter of wagon wheels over rail joints, rhythmic clack-clack, flanges squealing, fading away' },
  { id: 'building_fire', sec: 6, since: '0.95.0', prompt: 'a house burning fiercely: a deep roaring fire, wood cracking and popping, glass breaking in the heat, timbers groaning, a beam crashing down, outdoors, medium distance' },
  { id: 'bucket_splash', sec: 1.5, since: '0.95.0', prompt: 'a bucket of water thrown hard onto a burning wall: a slosh and splash, then a loud hiss of steam, outdoors, close' },
  { id: 'train_derail', sec: 9, since: '0.93.0', prompt: 'a freight train derailing at speed: a shriek of steel wheels and brakes, then a long grinding crash of heavy wagons ploughing into the ground and slamming into each other, steel tearing and crumpling, ballast spraying, slowing to a groaning stop, outdoors, huge and close' },
  // ---- engine trouble, repairs, barriers, dust devils (0.38.1) ----
  { id: 'engine_stall', sec: 3, since: '0.38.1', prompt: 'M1 Abrams gas turbine engine dying: the jet whine falling away in pitch with a coughing sputter, a last clank, then silence and a metallic tick as it cools, outdoors, close' },
  // ---- the turbine's moods: accelerating, decelerating, gear changes, rough, wrecked, straining (0.107.0) ----
  { id: 'turbine_spool_up', sec: 3, since: '0.107.0', prompt: 'M1 Abrams gas turbine accelerating hard from idle: the jet whine rising steeply in pitch, a deepening exhaust roar building under it, the tank starting to move, outdoors, close' },
  { id: 'turbine_spool_down', sec: 3, since: '0.107.0', prompt: 'M1 Abrams gas turbine throttling back from full power: the jet whine falling away in pitch, the exhaust roar sighing down to a steady idle, outdoors, close' },
  { id: 'transmission_shift', sec: 1, since: '0.107.0', prompt: 'a heavy tank automatic transmission changing gear under a running gas turbine: a dull mechanical clunk, a brief dip and recovery in the turbine whine, outdoors, close' },
  { id: 'turbine_rough', loop: true, sec: 8, since: '0.107.0', prompt: 'a damaged M1 Abrams gas turbine running rough: an uneven surging jet whine that wavers up and down, stuttering and sputtering, a loose panel rattling, outdoors, close, seamless loop' },
  { id: 'turbine_wrecked', loop: true, sec: 8, since: '0.107.0', prompt: 'a badly damaged tank gas turbine barely running: a grinding failing bearing screeching, metal scraping and rattling, a wheezing labouring whine, intermittent hissing, outdoors, close, seamless loop' },
  { id: 'turbine_strain', loop: true, sec: 8, since: '0.107.0', prompt: 'a tank gas turbine labouring and overheating: a strained high-pitched whine, a droning roar, ticking hot metal and a hissing cooling fan, outdoors, close, seamless loop' },
  { id: 'turbine_surge', sec: 1.5, since: '0.107.0', prompt: 'a damaged gas turbine engine surging: a sharp compressor stall bang and cough, a burst of exhaust, the whine dipping then recovering, outdoors, close' },
  { id: 'engine_start_cold', sec: 7, since: '0.107.0', prompt: 'a frozen M1 Abrams gas turbine struggling to start in deep cold: the starter whirring and labouring, a failed light-off, then a cough and the jet whine finally spooling up to idle, outdoors, close' },
  // ---- the other tanks' engines: our Abrams' turbines, the enemy's diesels (0.108.0) ----
  { id: 'ally_turbine_idle', loop: true, sec: 8, since: '0.108.0', prompt: 'another M1 Abrams tank idling about 30 metres away: a steady high gas turbine whine over a low rumble, heard from outside, stationary, outdoors, seamless loop' },
  { id: 'ally_turbine_drive', loop: true, sec: 8, since: '0.108.0', prompt: 'another M1 Abrams tank driving past about 40 metres away: a loud gas turbine whine and roar with steel tracks clanking and squealing, heard from outside, outdoors, no doppler, seamless loop' },
  { id: 'ally_turbine_spool', sec: 2.5, since: '0.108.0', prompt: 'an M1 Abrams tank about 40 metres away moving off: its gas turbine whine rising sharply and the exhaust roar building, heard from outside, outdoors' },
  { id: 'enemy_diesel_idle', loop: true, sec: 8, since: '0.108.0', prompt: 'a Soviet T-72 tank idling about 30 metres away: a lumpy throbbing V-12 diesel engine, a deep uneven chug with a mechanical clatter, heard from outside, outdoors, seamless loop' },
  { id: 'enemy_diesel_drive', loop: true, sec: 8, since: '0.108.0', prompt: 'a Soviet T-72 tank driving past about 40 metres away: a loud labouring V-12 diesel roar with a rough throb, steel tracks clanking and squealing, heard from outside, outdoors, no doppler, seamless loop' },
  { id: 'enemy_diesel_rev', sec: 2.5, since: '0.108.0', prompt: 'a Soviet T-72 tank about 40 metres away revving to move off: the V-12 diesel bellowing up from idle with a rough snarl and a puff of exhaust, heard from outside, outdoors' },
  // ---- trucks and technicals: engines heard from outside (0.109.0) ----
  { id: 'technical_idle', loop: true, sec: 8, since: '0.109.0', prompt: 'a battered old Toyota pickup truck idling about 20 metres away: a tired four-cylinder engine ticking over unevenly, a rattling exhaust and loose metal, heard from outside, outdoors, seamless loop' },
  { id: 'technical_drive', loop: true, sec: 8, since: '0.109.0', prompt: 'a battered old Toyota pickup truck driving fast over rough dirt about 30 metres away: a strained revving engine, a rattling exhaust, the bed and a mounted gun clanking over bumps, heard from outside, outdoors, no doppler, seamless loop' },
  { id: 'technical_rev', sec: 2, since: '0.109.0', prompt: 'a battered old pickup truck about 30 metres away pulling away hard: the engine revving up with a rough rasp, tyres spinning briefly on gravel, heard from outside, outdoors' },
  { id: 'humvee_idle', loop: true, sec: 8, since: '0.109.0', prompt: 'a US Army Humvee idling about 20 metres away: a deep clattering V8 diesel ticking over, a steady knock, heard from outside, outdoors, seamless loop' },
  { id: 'humvee_drive', loop: true, sec: 8, since: '0.109.0', prompt: 'a US Army Humvee driving past about 30 metres away: a gruff V8 diesel under load, the whine of a turbocharger and the hum of chunky off-road tyres, heard from outside, outdoors, no doppler, seamless loop' },
  { id: 'humvee_rev', sec: 2, since: '0.109.0', prompt: 'a US Army Humvee about 30 metres away moving off: the V8 diesel gunning up with a gruff clatter and a turbo whistle, heard from outside, outdoors' },
  { id: 'truck_diesel_idle', loop: true, sec: 8, since: '0.109.0', prompt: 'a big lorry idling about 25 metres away: a large six-cylinder diesel engine rumbling and knocking steadily, heard from outside, outdoors, seamless loop' },
  { id: 'truck_diesel_drive', loop: true, sec: 8, since: '0.109.0', prompt: 'a heavy lorry driving past on a road about 30 metres away: a big diesel engine droning under load, a turbo whine, tyres roaring on tarmac, heard from outside, outdoors, no doppler, seamless loop' },
  { id: 'truck_diesel_rev', sec: 3, since: '0.109.0', prompt: 'a heavy lorry about 30 metres away pulling away: a big diesel engine labouring up through its revs with a deep growl, a puff of exhaust, heard from outside, outdoors' },
  { id: 'truck_air_brake', sec: 1.5, since: '0.109.0', prompt: 'a heavy lorry pulling up about 25 metres away: a short squeal of brakes then the sharp hiss of its air brakes releasing, heard from outside, outdoors' },
  // ---- motorcycles: engines heard from outside (0.109.1) ----
  { id: 'moto_idle', loop: true, sec: 6, since: '0.109.1', prompt: 'a small old two-stroke motorcycle idling about 15 metres away: a thin popping, burbling single-cylinder engine ticking over unevenly, heard from outside, outdoors, seamless loop' },
  { id: 'moto_drive', loop: true, sec: 6, since: '0.109.1', prompt: 'a small two-stroke motorcycle riding along a town street about 20 metres away: a nasal rasping buzz held at steady revs, a tinny rattling exhaust, heard from outside, outdoors, no doppler, seamless loop' },
  { id: 'moto_rev', sec: 2, since: '0.109.1', prompt: 'a small two-stroke motorcycle about 20 metres away pulling away: the engine snarling up through its revs with a high nasal whine and a puff of blue smoke, heard from outside, outdoors' },
  // ---- helicopters: their turbines, heard from the ground (0.110.0) ----
  { id: 'hind_turbine', loop: true, sec: 8, since: '0.110.0', prompt: 'a Soviet Mi-24 Hind helicopter hovering about 150 metres away: the shrill whine of its twin gas turbines and a hot exhaust roar, the rotor beat faint under it, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'hind_turbine_load', loop: true, sec: 8, since: '0.110.0', prompt: 'a Soviet Mi-24 Hind helicopter flying fast and low about 200 metres away: its twin gas turbines at full power, a harsh rising whine and a heavy exhaust roar, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'apache_turbine', loop: true, sec: 8, since: '0.110.0', prompt: 'an AH-64 Apache helicopter hovering about 150 metres away: the steady whine of its twin turboshaft engines, a smooth exhaust hiss, the rotor beat faint under it, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'apache_turbine_load', loop: true, sec: 8, since: '0.110.0', prompt: 'an AH-64 Apache helicopter making a fast attack run about 200 metres away: its turboshaft engines at full power, a strong rising whine and exhaust roar, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'blackhawk_turbine', loop: true, sec: 8, since: '0.110.0', prompt: 'a UH-60 Black Hawk helicopter idling on the ground at a landing zone about 40 metres away: its twin turbines whining at ground idle, the rotor turning slowly overhead with a soft whoosh, heard from outside, outdoors, seamless loop' },
  { id: 'blackhawk_turbine_load', loop: true, sec: 8, since: '0.110.0', prompt: 'a UH-60 Black Hawk helicopter flying about 150 metres away: its twin turbines at flight power, a steady high whine and exhaust roar, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'blackhawk_spool_up', sec: 5, since: '0.110.0', prompt: 'a UH-60 Black Hawk helicopter about 40 metres away pulling pitch to lift off: the turbines spooling up to full power with a rising whine, the rotor beat quickening and deepening, a gust of rotor wash, heard from outside, outdoors' },
  { id: 'blackhawk_spool_down', sec: 5, since: '0.110.0', prompt: 'a UH-60 Black Hawk helicopter about 40 metres away settling onto a landing zone: the turbines easing back from flight power to ground idle with a falling whine, the rotor beat slowing and softening, heard from outside, outdoors' },
  // ---- jets: their engines, heard from the ground (0.111.0) ----
  { id: 'a10_engine', loop: true, sec: 8, since: '0.111.0', prompt: 'an A-10 Warthog jet flying about 400 metres away at cruise power: the distinctive hollow whistling whine of its twin turbofan engines over a broad roar, heard from the ground, outdoors, no doppler, steady, seamless loop' },
  { id: 'a10_engine_power', loop: true, sec: 8, since: '0.111.0', prompt: 'an A-10 Warthog jet climbing away at full power about 400 metres away: its twin turbofans howling, a loud rising whistle and a heavy roar, heard from the ground, outdoors, no doppler, steady, seamless loop' },
  { id: 'f117_engine', loop: true, sec: 8, since: '0.111.0', prompt: 'a jet bomber flying high overhead about a kilometre up: a dull, deep, distant rumbling roar with almost no whine, muffled by the distance, heard from the ground, outdoors, no doppler, steady, seamless loop' },
  // ---- the tracks: by speed, by ground, turning, damaged; and the other tracked vehicles' ----
  { id: 'tracks_crawl', loop: true, sec: 8, since: '0.114.0', prompt: 'heavy steel tank tracks creeping forward at walking pace: slow separate clanks of track links over the drive sprocket, creaking road wheels and squeaking idlers, slack track rattling, no engine, close, outdoors, seamless loop' },
  { id: 'tracks_fast', loop: true, sec: 8, since: '0.114.0', prompt: 'heavy steel tank tracks at full speed, about 65 km/h: a fast continuous metallic roar and whir of track links, a high squeal, rumbling road wheels and suspension thumping, no engine, close, outdoors, seamless loop' },
  { id: 'tracks_hard', loop: true, sec: 8, since: '0.114.0', prompt: 'heavy steel tank tracks running over asphalt and concrete: a sharp ringing clatter and slap of steel links and rubber pads on hard pavement, grit crunching, no engine, close, outdoors, seamless loop' },
  { id: 'tracks_soft', loop: true, sec: 8, since: '0.114.0', prompt: 'heavy tank tracks churning through deep sand, mud and snow: a muffled soft crunching and squelching, sand hissing off the track, clods thrown and pattering, dull track clanks, no engine, close, outdoors, seamless loop' },
  { id: 'tracks_pivot', loop: true, sec: 6, since: '0.114.0', prompt: 'a 60 tonne tank pivot-turning on the spot: steel tracks scrubbing sideways over the ground with a loud grinding squeal and groan, links straining, dirt and gravel scraping, no engine, close, outdoors, seamless loop' },
  { id: 'track_loose', loop: true, sec: 6, since: '0.114.0', prompt: 'a damaged tank track, loose and broken, dragging and slapping as the tank limps along: heavy irregular steel slaps, links clanging against the hull and fenders, a scraping drag, no engine, close, outdoors, seamless loop' },
  { id: 'track_slack', sec: 1.5, since: '0.114.0', prompt: 'a heavy tank moving off from a standstill: the slack in its steel tracks running out with one heavy clunk and a rattling clank of links pulling taut, close, outdoors' },
  { id: 'track_skid', sec: 2.5, since: '0.114.0', prompt: 'a heavy tank braking hard from speed: steel tracks locking and sliding over the ground with a harsh grinding screech, gravel and dirt scraping and spraying, the hull lurching to a stop with a clunk, close, outdoors' },
  { id: 'heavy_tracks', loop: true, sec: 8, since: '0.114.0', prompt: 'another heavy tank driving past about 40 metres away: only its steel tracks, a rhythmic deep clanking and squealing of track links and rumbling road wheels, heard from outside, no engine, outdoors, no doppler, seamless loop' },
  { id: 'light_tracks', loop: true, sec: 8, since: '0.114.0', prompt: 'a light tracked armoured personnel carrier driving past about 40 metres away: only its tracks, a quicker, lighter, tinny rattle and clatter of thin track links, heard from outside, no engine, outdoors, no doppler, seamless loop' },
  // ---- the horse-drawn, and the recon overhead ----
  { id: 'hooves', loop: true, sec: 8, since: '0.115.0', prompt: 'a horse pulling a cart along a dirt road at a steady walk about 15 metres away: rhythmic clip-clop of hooves on packed earth and stones, harness jingling and leather creaking, outdoors, no doppler, seamless loop' },
  { id: 'horse_idle', loop: true, sec: 10, since: '0.115.0', prompt: 'a cart horse standing in harness about 10 metres away: quiet breathing, an occasional soft snort, a hoof stamping and scraping, harness chains jingling, a tail swish, outdoors, seamless loop' },
  { id: 'horse_snort', sec: 1.5, since: '0.115.0', prompt: 'a horse snorting and blowing out through its nose as it starts to pull a cart, a harness jingle, outdoors, about 10 metres away' },
  { id: 'cart_creak', loop: true, sec: 8, since: '0.115.0', prompt: 'an old wooden farm cart rolling along a rough dirt road: wooden wheels creaking and groaning, a dry axle squeaking, boards rattling, iron tyres crunching on stones, no horse, close, outdoors, seamless loop' },
  { id: 'drone_buzz', loop: true, sec: 8, since: '0.115.0', prompt: 'a large military quadcopter drone hovering and circling about 100 metres overhead: a steady high-pitched electric buzz and whine of four propellers, slowly wavering, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'spotter_plane', loop: true, sec: 8, since: '0.115.0', prompt: 'a small single-engine propeller spotter plane circling high overhead, about 300 metres up: a distant droning buzz of a piston engine and propeller, slowly wavering as it banks, heard from the ground, outdoors, no doppler, seamless loop' },
  { id: 'bike_chain', loop: true, sec: 6, since: '0.115.1', prompt: 'an old steel bicycle being pedalled along a dirt street about 5 metres away: the chain whirring and clicking over the sprockets, the pedal stroke creaking rhythmically, tyres crunching softly on grit, outdoors, no doppler, seamless loop' },
  { id: 'bike_freewheel', loop: true, sec: 4, since: '0.115.1', prompt: 'a bicycle coasting without pedalling about 5 metres away: the rear freewheel hub ticking fast and evenly, a light tyre hiss, outdoors, no doppler, seamless loop' },
  // ---- footsteps: soldiers and civilians, by the ground and how they go (footsteps.js) ----
  { id: 'step_hard', sec: 0.5, since: '0.116.0', prompt: 'a single footstep of a man in boots on an asphalt road or concrete: a crisp hard heel slap and a scuff of grit, one step only, close, outdoors' },
  { id: 'step_dirt', sec: 0.5, since: '0.116.0', prompt: 'a single footstep on dry packed earth and dusty dirt: a dull soft thud and a scuff of dust and small stones, one step only, close, outdoors' },
  { id: 'step_sand', sec: 0.5, since: '0.116.0', prompt: 'a single footstep in dry loose desert sand: a soft muffled crunch and a slide of sand, one step only, close, outdoors' },
  { id: 'step_gravel', sec: 0.5, since: '0.116.0', prompt: 'a single footstep on loose gravel and rocky ground: a sharp crunch and the stones shifting and clicking, one step only, close, outdoors' },
  { id: 'step_mud', sec: 0.7, since: '0.116.0', prompt: 'a single footstep in thick wet mud: a squelch as the foot sinks and a wet sucking pull as it comes out, one step only, close, outdoors' },
  { id: 'step_snow', sec: 0.6, since: '0.116.0', prompt: 'a single footstep in fresh cold snow: a crisp squeaky compressing crunch, one step only, close, outdoors' },
  { id: 'step_water', sec: 0.7, since: '0.116.0', prompt: 'a single footstep splashing through ankle-deep water in a stream: a splash and the water swirling, one step only, close, outdoors' },
  { id: 'step_floor', sec: 0.5, since: '0.116.0', prompt: 'a single footstep of a man in boots on a concrete floor or wooden boards inside a building or on a flat roof: a hollow knock with a little grit, one step only, close' },
  { id: 'crawl_rustle', sec: 0.8, since: '0.116.0', prompt: 'a soldier crawling on his belly over dirt: the rustle and scrape of his uniform and kit dragging over the ground, a rifle sling clinking, close, outdoors' },
  { id: 'kit_rattle', sec: 0.6, since: '0.116.0', prompt: 'a running soldier\'s combat kit rattling for one stride: magazines in their pouches, a canteen and webbing buckles jingling and knocking, close, outdoors' },
  { id: 'dog_growl', sec: 1.5, since: '0.117.0', prompt: 'a dog growling low and menacing over its food, a deep rumbling snarl, close, outdoors' },
  { id: 'dog_whine', sec: 1.2, since: '0.117.0', prompt: 'a frightened dog whining and whimpering, high thin cries, close, outdoors' },
  { id: 'dog_howl', sec: 3, since: '0.117.0', prompt: 'a stray dog howling at night, a long mournful rising and falling howl, distant, quiet night, outdoors' },
  { id: 'dog_pack', sec: 2.5, since: '0.117.0', prompt: 'a pack of several stray dogs all barking at once, frantic overlapping barks, a city street, outdoors' },
  { id: 'herd_hooves', sec: 2.5, since: '0.117.0', prompt: 'a herd of animals galloping away over dry ground, many hooves drumming, passing by, outdoors' },
  { id: 'stock_bell', sec: 1.2, since: '0.117.0', prompt: 'a single goat bell clanking as the animal moves, a dull hollow metal clank, hillside, outdoors, close' },
  { id: 'boar_squeal', sec: 1, since: '0.117.0', prompt: 'a wild boar squealing in pain, a shrill piercing scream, forest, close' },
  { id: 'bird_alarm', sec: 1.5, since: '0.117.0', prompt: 'a flock of small birds chattering in alarm as they burst from the trees, sharp rapid chirps, forest, outdoors' },
  { id: 'crickets', loop: true, sec: 8, since: '0.118.0', prompt: 'crickets chirping on a warm still night, many of them near and far in the grass, steady rhythmic trills, quiet countryside, outdoors, seamless loop' },
  { id: 'cicadas', loop: true, sec: 8, since: '0.118.0', prompt: 'cicadas buzzing loudly in the midday heat, a dense pulsing electric drone from the trees and scrub, hot dry hillside, outdoors, seamless loop' },
  { id: 'meadow_insects', loop: true, sec: 8, since: '0.118.0', prompt: 'a summer meadow by day, grasshoppers ticking and rasping, bees and flies humming softly, light breeze in the grass, outdoors, seamless loop' },
  { id: 'insect_flyby', sec: 1.5, since: '0.118.0', prompt: 'a large bee or beetle droning close past the ear and away, a buzzing doppler pass, outdoors, quiet background' },
  { id: 'buzzard_mew', sec: 2, since: '0.118.0', prompt: 'a common buzzard calling high overhead, a long plaintive mewing pee-yow, open hills, outdoors, some distance away' },
  { id: 'eagle_cry', sec: 2, since: '0.118.0', prompt: 'a golden eagle calling high over a mountain valley, a few thin yelping kya cries, echoing slightly, outdoors, far away' },
  { id: 'falcon_cry', sec: 1.5, since: '0.118.0', prompt: 'a falcon calling in flight over the desert, a rapid harsh kek-kek-kek, outdoors, some distance away' },
  { id: 'kite_call', sec: 2, since: '0.118.0', prompt: 'a black kite calling over a city, a high whinnying trill, outdoors, some distance away, faint city noise' },
  { id: 'raptor_stoop', sec: 1.5, since: '0.118.0', prompt: 'a bird of prey diving past at speed, a rising rushing whoosh of air through folded wings, close, outdoors' },
  { id: 'frogs', loop: true, sec: 8, since: '0.119.0', prompt: 'a chorus of frogs croaking by a river and ponds on a warm night, many frogs near and far, ribbits and deep croaks, quiet night, outdoors, seamless loop' },
  { id: 'frog_plop', sec: 0.5, since: '0.119.0', prompt: 'a frog jumping into a pond, a small plop and splash, close, outdoors' },
  { id: 'snake_hiss', sec: 1.4, since: '0.119.0', prompt: 'a snake hissing a warning, a long sharp breathy hiss, close, outdoors, quiet background' },
  { id: 'viper_rasp', sec: 1.5, since: '0.119.0', prompt: 'a saw-scaled viper rubbing its coils together in warning, a dry sizzling rasp like frying fat, desert sand, close, outdoors' },
  { id: 'snake_slither', sec: 1.4, since: '0.119.0', prompt: 'a snake slithering away fast through dry grass and sand, a soft rustling hiss of scales, close, outdoors' },
  { id: 'lizard_scurry', sec: 0.8, since: '0.120.0', prompt: 'a lizard skittering away fast over dry sand, stones and dead leaves, quick tiny scratching patter, close, outdoors' },
  { id: 'lizard_hiss', sec: 1.2, since: '0.120.0', prompt: 'a large desert spiny-tailed lizard hissing and lashing its tail against the sand in warning, a breathy hiss and a dry thwack, close, outdoors' },
  { id: 'gecko_chirp', sec: 1.2, since: '0.120.0', prompt: 'a house gecko chirping on a wall at night, a quick series of sharp clicking chik-chik-chik calls, quiet warm night, outdoors' },
  { id: 'scorpion_hiss', sec: 0.8, since: '0.120.0', prompt: 'a scorpion stridulating in warning, a faint dry rasping hiss, very close, quiet desert night' },
  { id: 'scorpion_scuttle', sec: 1, since: '0.120.0', prompt: 'a scorpion scuttling over sand and small stones, faint rapid clicking of tiny legs, very close, quiet background' },
  { id: 'bat_flutter', sec: 0.8, since: '0.121.0', prompt: 'a bat swerving close past the ear at night, a soft quick papery flutter of leathery wings, very close, quiet night, outdoors' },
  { id: 'bat_squeak', sec: 0.6, since: '0.121.0', prompt: 'a bat squeaking as it hunts insects at night, a few thin high-pitched chirps, close, quiet night, outdoors' },
  { id: 'owl_hoot', sec: 3, since: '0.121.0', prompt: 'a tawny owl hooting from woods at night, a long wavering hoo-hoo-hooooo, about 100 metres away, quiet night, outdoors' },
  { id: 'eagle_owl_hoot', sec: 2.5, since: '0.121.0', prompt: 'an eagle owl calling from rocky hills at night, a deep booming two-note ooh-hu, about 150 metres away, quiet night, outdoors' },
  { id: 'owl_screech', sec: 2, since: '0.121.0', prompt: 'a barn owl screeching at night, a long harsh hissing shriek, about 80 metres away, quiet warm night, outdoors' },
  // ---- 0.125.0: horses and camels ----
  { id: 'horse_neigh', sec: 2, since: '0.125.0', prompt: 'a horse neighing, a loud ringing whinny that rises and falls and carries across open fields, outdoors, about 30 metres away' },
  { id: 'horse_nicker', sec: 1.2, since: '0.125.0', prompt: 'a horse giving a soft low nicker, a quiet fluttering rumble in its throat, very close, outdoors, calm' },
  { id: 'horse_blow', sec: 1.2, since: '0.125.0', prompt: 'a horse blowing out through its lips, a long loose fluttering snort, relaxed, close, outdoors' },
  { id: 'horse_harness', sec: 1.5, since: '0.125.0', prompt: 'a cart horse shaking its head in harness: a jingle of buckles and chains, the creak of leather straps, a hoof stamping on a dirt road, close, outdoors' },
  { id: 'horse_scream', sec: 2, since: '0.125.0', prompt: 'a frightened horse screaming, a shrill panicked whinny, hooves scrabbling and a harness jangling as it rears and plunges, outdoors' },
  { id: 'horse_dying', sec: 2.5, since: '0.125.0', prompt: 'a wounded horse crying out in pain, a harsh high squeal breaking into a groan, a heavy fall and a harness clattering, outdoors, not gory' },
  { id: 'camel_grumble', sec: 2, since: '0.125.0', prompt: 'a camel grumbling and gurgling to itself while it grazes, a low bubbling rumble and a few grunts, close, desert, outdoors' },
  { id: 'camel_chew', sec: 2.5, since: '0.125.0', prompt: 'a camel chewing its cud, slow steady wet grinding and soft lip smacks, very close, quiet, desert' },
  { id: 'camel_snort', sec: 1, since: '0.125.0', prompt: 'a camel lifting its head and snorting in alarm, a sharp blast of air through its nostrils and a short grunt, close, desert, outdoors' },
  { id: 'camel_bellow', sec: 2.5, since: '0.125.0', prompt: 'an alarmed camel bellowing as it lurches up and runs off, a loud deep roaring groan with a gurgle, outdoors, desert, about 20 metres away' },
  { id: 'camel_run', sec: 3, since: '0.125.0', prompt: 'a few camels running away across soft sand: muffled heavy padded footfalls in a loping rhythm, sand thrown up, no hooves, no voices, outdoors' },
  // ---- 0.130.0: goats and sheep ----
  { id: 'goat_kid', sec: 1, since: '0.130.0', prompt: 'a young goat kid bleating for its mother, a high thin wavering maa-aa, close, hillside, outdoors' },
  { id: 'goat_snort', sec: 0.8, since: '0.130.0', prompt: 'a goat lifting its head and giving a sharp alarm snort, a short explosive sneeze through the nose, close, hillside, outdoors' },
  { id: 'goat_scream', sec: 1.5, since: '0.130.0', prompt: 'a frightened goat screaming as the herd bolts, a loud harsh human-like yell, hooves clattering on stones, outdoors' },
  { id: 'goat_dying', sec: 1.8, since: '0.130.0', prompt: 'a wounded goat crying out, a harsh broken bleat fading to a groan, a body falling on stony ground, outdoors, not gory' },
  { id: 'sheep_lamb', sec: 1, since: '0.130.0', prompt: 'a lamb bleating for its mother, a high soft trembling baa, close, open hillside, outdoors' },
  { id: 'sheep_flock', sec: 3, since: '0.130.0', prompt: 'a flock of sheep grazing on a hillside, many overlapping baas near and far, deep ewes and high lambs, a bell or two, outdoors, about 40 metres away' },
  { id: 'sheep_stamp', sec: 0.8, since: '0.130.0', prompt: 'a ewe stamping a front hoof on hard ground in warning and giving a short snort, close, outdoors' },
  { id: 'sheep_alarm', sec: 2, since: '0.130.0', prompt: 'a flock of sheep panicking and running: frightened bleating and a rush of many small hooves, outdoors' },
  { id: 'sheep_dying', sec: 1.8, since: '0.130.0', prompt: 'a wounded sheep crying out, a weak choked bleat fading away, a body falling on grass, outdoors, not gory' },
  // ---- 0.131.0: cattle and donkeys ----
  { id: 'cow_calf', sec: 1.2, since: '0.131.0', prompt: 'a young calf bawling for its mother, a high hoarse maa, close, a field, outdoors' },
  { id: 'cow_low', sec: 1.5, since: '0.131.0', prompt: 'a cow giving a soft short low moo with its mouth closed, a contented rumbling mm-mm, very close, grazing, outdoors' },
  { id: 'cow_chew', sec: 2.5, since: '0.131.0', prompt: 'a cow tearing grass and chewing, the rip of grass stems and slow wet grinding, a breath through the nose, very close, quiet, outdoors' },
  { id: 'cow_snort', sec: 1, since: '0.131.0', prompt: 'a cow lifting its head in alarm, a loud blowing snort and a hoof scuffing the ground, close, outdoors' },
  { id: 'cow_bellow', sec: 2.5, since: '0.131.0', prompt: 'frightened cattle bellowing as the herd breaks into a run, loud panicked moos and heavy hooves thudding, outdoors' },
  { id: 'cow_dying', sec: 2.5, since: '0.131.0', prompt: 'a wounded cow bellowing in pain, a long hoarse cry sinking to a groan, a heavy body falling, outdoors, not gory' },
  { id: 'donkey_bray', sec: 3, since: '0.131.0', prompt: 'a donkey braying, a loud rasping hee-haw repeated several times, wheezing in and out, a village, outdoors, about 30 metres away' },
  { id: 'donkey_grunt', sec: 1.2, since: '0.131.0', prompt: 'a donkey grazing, a soft grunt and a fluttering snort, a tail swishing, very close, quiet, outdoors' },
  { id: 'donkey_snort', sec: 1, since: '0.131.0', prompt: 'a donkey raising its head and blowing a sharp snort of alarm, ears up, a hoof stamping, close, outdoors' },
  { id: 'donkey_alarm', sec: 2, since: '0.131.0', prompt: 'a frightened donkey braying harshly as it trots away, a broken panicked hee-haw and quick hooves on hard ground, outdoors' },
  { id: 'donkey_dying', sec: 2, since: '0.131.0', prompt: 'a wounded donkey crying out, a choked rasping bray that breaks off into a groan, a body falling, outdoors, not gory' },
  // ---- 0.132.0: dogs and chickens ----
  { id: 'dog_gnaw', sec: 2.5, since: '0.132.0', prompt: 'a dog tearing at and gnawing a carcass, wet chewing, a bone cracking, low contented grunts, very close, outdoors, not gory' },
  { id: 'dog_snarl', sec: 2, since: '0.132.0', prompt: 'two stray dogs snarling and snapping at each other over food, vicious growls, a sharp yelp, a brief scuffle, close, outdoors' },
  { id: 'dog_chase', sec: 2.5, since: '0.132.0', prompt: 'a stray dog chasing a vehicle, frenzied rapid barking and yapping while running, paws on dirt, outdoors, moving past close' },
  { id: 'dog_dying', sec: 1.5, since: '0.132.0', prompt: 'a wounded dog crying out, a sharp yelp breaking into a long fading whimper, outdoors, not gory' },
  { id: 'chicken_cluck', sec: 1.5, since: '0.132.0', prompt: 'a few hens clucking contentedly as they peck about a dirt yard, soft bok-bok-bok, close, a village, outdoors' },
  { id: 'chicken_bawk', sec: 2, since: '0.132.0', prompt: 'a hen giving its loud egg song, buk-buk-buk-bukAAWK, repeated, a village yard, outdoors, about 10 metres away' },
  { id: 'rooster_crow', sec: 3, since: '0.132.0', prompt: 'a rooster crowing, a loud cock-a-doodle-doo, a village, outdoors, about 30 metres away, a little echo off walls' },
  { id: 'chicken_alert', sec: 1.2, since: '0.132.0', prompt: 'hens giving a low worried warning call, a rapid tuk-tuk-tuk-tuk rising to a high note, close, outdoors' },
  { id: 'chicken_squawk', sec: 2, since: '0.132.0', prompt: 'chickens scattering in panic, loud squawking and cackling, wings flapping hard, feathers flying, close, outdoors' },
  { id: 'chicken_dying', sec: 1, since: '0.132.0', prompt: 'a chicken hit, one strangled squawk cut short and a flutter of wings, outdoors, not gory' },
  // ---- 0.133.0: cats and crowds ----
  { id: 'cat_meow', sec: 1.2, since: '0.133.0', prompt: 'a street cat meowing, a plaintive drawn-out miaow, once or twice, a quiet village lane, outdoors, close' },
  { id: 'cat_mew', sec: 1, since: '0.133.0', prompt: 'a kitten mewing, thin high little mews, very close, outdoors' },
  { id: 'cat_yowl', sec: 3, since: '0.133.0', prompt: 'two tomcats yowling at each other at night, a long eerie wailing caterwaul rising and falling, then a burst of spitting, a village at night, outdoors, about 20 metres away' },
  { id: 'cat_hiss', sec: 1, since: '0.133.0', prompt: 'a frightened cat hissing and spitting, a sharp hiss and a low growl, then scrabbling claws as it bolts, close, outdoors' },
  { id: 'cat_dying', sec: 1.2, since: '0.133.0', prompt: 'a cat hit, a short shrill screech cut off, outdoors, not gory' },
  { id: 'crowd_roar', sec: 3, since: '0.133.0', prompt: 'an angry crowd surging forward, a rising roar of many voices, men shouting, whistles, running feet, a city street, outdoors' },
  { id: 'crowd_chant', sec: 4, since: '0.133.0', prompt: 'a large angry crowd chanting a short slogan in unison, rhythmic, with clapping and fists, words indistinct (no recognisable language), a street, outdoors, about 20 metres away' },
  { id: 'crowd_jeer', sec: 2.5, since: '0.133.0', prompt: 'a crowd jeering and whooping after a stone hits a tank, mocking cheers, shrill whistles, laughter, outdoors, close' },
  { id: 'crowd_grief', sec: 4, since: '0.133.0', prompt: 'a crowd of villagers finding one of their own killed, women wailing and keening, men shouting in grief and fury, outdoors, about 20 metres away, no clear words' },
  { id: 'dawn_chorus', loop: true, sec: 8, since: '0.134.0', prompt: 'the dawn chorus at first light, many small songbirds singing at once from the trees and bushes near and far, bright trills and warbles, no traffic, outdoors, seamless loop' },
  { id: 'blackbird_song', sec: 2.5, since: '0.134.0', prompt: 'a blackbird singing a rich, slow, fluting phrase from a treetop in a wood, about 30 metres away, outdoors, quiet' },
  { id: 'cuckoo_call', sec: 1.5, since: '0.134.0', prompt: 'a cuckoo calling cu-coo once, soft and hollow, from woods across a valley, about 80 metres away, outdoors' },
  { id: 'woodpecker_drum', sec: 1.5, since: '0.134.0', prompt: 'a woodpecker drumming on a dead branch, one fast hollow rattle of knocks, in a wood, about 40 metres away, outdoors' },
  { id: 'lark_song', sec: 3, since: '0.134.0', prompt: 'a skylark singing high over open grassland, a long fast bubbling warble from up in the sky, outdoors, open country, quiet' },
  { id: 'partridge_call', sec: 2, since: '0.134.0', prompt: 'a chukar partridge calling from rocky hillside, a run of loud chuck chuck chukar notes, echoing a little, outdoors, about 50 metres away' },
  { id: 'dove_coo', sec: 2.5, since: '0.134.0', prompt: 'a dove cooing softly from a tree near some houses, a gentle three-note coo-COO-coo, warm still day, outdoors, about 20 metres away' },
  { id: 'pigeon_coo', sec: 2, since: '0.134.0', prompt: 'a feral pigeon cooing on a rooftop, a low throaty burbling coo, a village, outdoors, close' },
  { id: 'sparrow_chatter', sec: 2, since: '0.134.0', prompt: 'a gang of house sparrows chirping and chattering in a bush by a house, busy cheeps, a village, outdoors, close' },
  { id: 'bulbul_song', sec: 2, since: '0.134.0', prompt: 'a common bulbul singing from a garden tree, a short cheerful liquid bubbling phrase, warm day, outdoors, about 20 metres away' },
  { id: 'gull_cry', sec: 2, since: '0.134.0', prompt: 'seagulls crying over a beach, a few loud yelping kyow calls, a little surf behind, outdoors, about 40 metres away' },
  { id: 'pigeon_flush', sec: 2, since: '0.134.0', prompt: 'a flock of pigeons bursting up off a roof in alarm, a loud clatter of many wings, then flapping away, a village, outdoors, about 30 metres away' },
  // ---- 0.124.0: crows and vultures at the dead; the crew loading the resupply ----
  { id: 'crow_alarm', sec: 1.5, since: '0.124.0', prompt: 'several carrion crows bursting up off the ground in alarm, a rapid volley of harsh cawing and a clatter of wingbeats, close, outdoors' },
  { id: 'crow_flock', sec: 4, since: '0.124.0', prompt: 'a small flock of crows wheeling overhead, cawing back and forth to each other, harsh calls fading in and out, some distance away, outdoors, countryside' },
  { id: 'crow_squabble', sec: 1.5, since: '0.124.0', prompt: 'two crows squabbling on the ground, rattling croaks and a harsh caw, a quick flurry of wings and a hop, close, outdoors' },
  { id: 'crow_peck', sec: 1, since: '0.124.0', prompt: 'a crow pecking and tugging at something on the ground, dry little taps and pulls, a rustle of feathers, very close, quiet, outdoors' },
  { id: 'vulture_takeoff', sec: 2, since: '0.124.0', prompt: 'a large vulture labouring up off the ground: a few slow, heavy, deep wingbeats like a beaten rug, a scrape of feet, close, outdoors, dry and windy' },
  { id: 'vulture_land', sec: 1.5, since: '0.124.0', prompt: 'a large vulture landing: a broad whoosh as its wings flare and spill air, then a heavy thump and shuffle of feet on dry ground, close, outdoors' },
  { id: 'vulture_grunt', sec: 1.2, since: '0.124.0', prompt: 'a vulture feeding, a low guttural grunt and a wet rasping croak, close, outdoors, desert' },
  { id: 'vulture_whoosh', sec: 2, since: '0.124.0', prompt: 'a big vulture gliding low past overhead on fixed wings, a soft rising and falling rush of air through long flight feathers, no calls, outdoors' },
  { id: 'vulture_squabble', sec: 2.5, since: '0.124.0', prompt: 'two vultures fighting over a place at a carcass: loud hisses, harsh grunting squeals, a beating of big wings and scuffling feet, close, outdoors' },
  { id: 'crate_latch', sec: 1, since: '0.124.0', prompt: 'a soldier flipping open the metal latches on a wooden ammunition crate and lifting the inner lid: two springy steel clacks and a wooden creak, close, outdoors' },
  { id: 'shell_tube', sec: 1.2, since: '0.124.0', prompt: 'a 120mm tank round pulled out of its fibreboard packing tube: a cap twisted off with a pop, a long hollow sliding scrape, close, outdoors' },
  { id: 'loader_grunt', sec: 0.8, since: '0.124.0', prompt: 'a soldier grunting with effort as he hefts a heavy armful of tank rounds, a short breathy grunt, no words, close, outdoors' },
  { id: 'hull_climb', sec: 1.5, since: '0.124.0', prompt: 'a soldier in boots scrambling up onto the hull of a tank: hollow steel footsteps, a hand slapping a grab handle, gear rattling, close, outdoors' },
  { id: 'bustle_open', sec: 1.2, since: '0.124.0', prompt: 'the armoured ammunition door on a tank turret bustle swinging up: a heavy steel hinge creak and the hiss of a gas strut, a clunk as it locks open, close, outdoors' },
  { id: 'bustle_shut', sec: 1, since: '0.124.0', prompt: 'the armoured ammunition door on a tank turret bustle pulled down shut: a heavy steel slam and two latches snapping home, close, outdoors' },
  { id: 'rack_latch', sec: 0.5, since: '0.124.0', prompt: 'the spring retaining latch on a tank ammunition rack snapping shut over a round, a crisp metallic click, close' },
  { id: 'crate_toss', sec: 1.5, since: '0.124.0', prompt: 'an empty wooden ammunition crate tossed onto a pile of others: a hollow wooden clatter and a bounce, close, outdoors, dirt ground' },
  { id: 'pallet_thud', sec: 1.5, since: '0.124.0', prompt: 'a pallet of heavy wooden ammunition crates set down hard on dry ground from a helicopter sling: a deep wooden thud, crates creaking and shifting, dust, outdoors' },
  // ---- 0.123.0: resupply by air, a Chinook with a sling load of main gun rounds ----
  { id: 'chinook_rotor', sec: 4, since: '0.123.0', prompt: 'a CH-47 Chinook twin-rotor helicopter flying low nearby: a deep heavy double thudding of two big rotors beating slightly out of step, a turbine whine, rotor wash, outdoors, seamless loop' },
  { id: 'winch', sec: 3, since: '0.123.0', prompt: 'a helicopter cargo hook and sling taking up the weight of a load: a creak of straps tightening, a metallic clunk and strain, heard under heavy rotor noise, outdoors' },
  { id: 'sling_release', sec: 1.5, since: '0.123.0', prompt: 'a helicopter cargo hook releasing a sling load: a sharp metallic clack of the hook opening and the slap of heavy straps falling onto wooden crates, outdoors' },
  { id: 'ammo_crate', sec: 1.5, since: '0.123.0', prompt: 'a soldier cracking open a wooden ammunition crate: the snap of a metal band being cut, latches flipped, a heavy hinged lid thrown back, close, outdoors' },
  { id: 'shell_stow', sec: 1.2, since: '0.123.0', prompt: 'a 120mm tank round in its fibre tube handed up and slid into a steel ammunition rack in a tank turret: a hollow scrape and a solid metallic clunk as it seats, close, outdoors' },
  { id: 'hatch_close', sec: 1, since: '0.123.0', prompt: 'a heavy steel tank hatch pulled shut from inside: a hinge creak and a solid ringing clang, the latch thrown, outdoors, close' },
  { id: 'vo_resupply_request', sec: 4, voice: true, radio: true, since: '0.123.0', prompt: 'male US Army tank commander on military radio, the tank engine idling behind him, urgent but controlled: "Hauler, Hauler. Request emergency resupply, class five, main gun, at my position, over.", radio filter' },
  { id: 'vo_resupply_eta', sec: 4, voice: true, radio: true, since: '0.123.0', prompt: 'US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "Roger. Wheels up with a full load. E.T.A. under a minute. Pop smoke if you need to.", radio filter' },
  { id: 'vo_resupply_final', sec: 3, voice: true, radio: true, since: '0.123.0', prompt: 'US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: loud: "Hauler Two-Six, short final with your load. Keep your heads down.", radio filter' },
  { id: 'vo_resupply_release', sec: 4, voice: true, radio: true, since: '0.123.0', prompt: 'US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "Load is on the deck. Releasing. Hauler is R.T.B. Good hunting.", radio filter' },
  { id: 'vo_resupply_wait', sec: 3, voice: true, radio: true, since: '0.123.0', prompt: 'US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "Negative. Hauler is turning around for another lift. Wait one.", radio filter' },
  { id: 'vo_resupply_nodz', sec: 3.5, voice: true, radio: true, since: '0.123.0', prompt: 'US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "No safe drop zone at your position. Move to open ground.", radio filter' },
  { id: 'vo_resupply_low', sec: 3.5, voice: true, since: '0.123.0', prompt: 'male US Army tank loader over the intercom, a little worried: "Main gun rounds running low, sir. Call Hauler for a resupply."' },
  { id: 'vo_resupply_full', sec: 2, voice: true, since: '0.123.0', prompt: 'male US Army tank loader over the intercom, matter-of-fact: "We\'re fully stowed, sir. No need."' },
  { id: 'vo_resupply_go', sec: 2.5, voice: true, since: '0.123.0', prompt: 'male US Army tank commander over the intercom, brisk: "Loader, gunner, go get it. Make it quick."' },
  { id: 'vo_resupply_stow', sec: 3, voice: true, since: '0.123.0', prompt: 'male US Army tank loader outdoors beside the tank, a helicopter fading away behind, a little out of breath: "Going in the ready rack. Keep \'em coming!"' },
  { id: 'vo_resupply_abort', sec: 2, voice: true, since: '0.123.0', prompt: 'male US Army tank loader outdoors, shouting, alarmed, the tank engine revving: "Tank\'s moving! Mounting up!"' },
  { id: 'vo_resupply_done', sec: 4, voice: true, since: '0.123.0', prompt: 'male US Army tank commander over the intercom, satisfied: "Resupply complete. All rounds stowed, machine guns topped up. Crew up, let\'s go."' },
  { id: 'vo_resupply_part', sec: 2.5, voice: true, since: '0.123.0', prompt: 'male US Army tank commander over the intercom, terse: "That\'s all we could get. It\'ll have to do."' },
  { id: 'repair_work', sec: 2, since: '0.38.1', prompt: 'two soldiers repairing a tank in the field: a hammer ringing on steel, a wrench ratcheting, a short burst of cutting torch hiss, grunts of effort, outdoors' },
  { id: 'barrier_hit', sec: 1.5, since: '0.38.1', was: 'crush', prompt: 'a heavy tank running into a concrete anti-tank barrier: a deep dull concrete thud, steel hull groan, a scrape and a shower of gravel, close' },
  { id: 'dust_devil', sec: 8, since: '0.38.1', prompt: 'a dust devil passing in a desert: a rising and falling hollow whirl of wind with hissing sand and the rattle of small debris, outdoors, no voices' },
  { id: 'vo_engine_warn_hot', sec: 3, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, urgent: "Engine temperature is climbing, ease off!"' },
  { id: 'vo_engine_warn_cold', sec: 3, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, urgent: "The oil is thickening, keep her moving!"' },
  { id: 'vo_engine_overheated', sec: 3.5, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, alarmed: "Engine has overheated! Shutting down to cool!"' },
  { id: 'vo_engine_frozen', sec: 3.5, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, alarmed: "The engine has frozen! Trying to restart!"' },
  { id: 'vo_engine_back', sec: 3, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, relieved: "Engine is back. We are moving."' },
  { id: 'vo_crew_on_it', sec: 2.5, voice: true, since: '0.38.1', prompt: 'male US Army tank crewman over intercom: "On it. Hold still." (the crew going out to repair)' },
  { id: 'vo_crew_stop_first', sec: 2.5, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom: "We have to stop first."' },
  { id: 'vo_crew_under_fire', sec: 2.5, voice: true, since: '0.38.1', prompt: 'male US Army tank crewman over intercom, sharp: "Not while we are under fire!"' },
  { id: 'vo_crew_track_back', sec: 2.5, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, pleased: "The track is back on."' },
  { id: 'vo_crew_turret_ok', sec: 2.5, voice: true, since: '0.38.1', prompt: 'male US Army tank gunner over intercom: "Turret drive is working."' },
  { id: 'vo_crew_repairs_done', sec: 3, voice: true, since: '0.38.1', prompt: 'male US Army tank crewman over intercom: "Repairs done." (the hull percentage is shown on screen, not spoken)' },
  { id: 'vo_crew_morale_low', sec: 2.5, voice: true, since: '0.38.1', prompt: 'male US Army tank crewman over intercom, tired and flat: "Morale is low."' },
  { id: 'vo_crew_morale_broken', sec: 3, voice: true, since: '0.38.1', prompt: 'male US Army tank crewman over intercom, near panic: "We can\'t take much more of this!"' },
  { id: 'vo_crew_ice_cracking', sec: 3, voice: true, since: '0.38.1', prompt: 'male US Army tank driver over intercom, shouting: "Ice is cracking under us! Get off it!"' },
  // ---- 0.72.4: bridges, markets and riders ----
  { id: 'bridge_creak', sec: 3, since: '0.72.4', prompt: 'a damaged old stone arch bridge groaning under strain, deep grinding of masonry, stones cracking and shifting, grit trickling, outdoors, close' },
  { id: 'bridge_fall', sec: 6, since: '0.72.4', was: 'collapse', prompt: 'a stone bridge span collapsing into a river, a thunderous crack, huge blocks of masonry tumbling and crashing into deep water, enormous splashes, rumble fading, outdoors' },
  { id: 'big_splash', sec: 2, since: '0.72.4', was: 'water_splash', prompt: 'a huge heavy object plunging into a river, deep whoomp of water, big splash and spray falling back, outdoors, close' },
  { id: 'metal_crunch', sec: 2, since: '0.72.4', was: 'impact_ground', prompt: 'a heavy armoured vehicle crashing down onto rocks after a fall, deep metal crunch and slam, steel groaning, water sloshing, close' },
  { id: 'rope_snap', sec: 1, since: '0.72.4', prompt: 'a thick hemp rope snapping under load, a sharp twang and whip crack, then creaking wood, outdoors, close' },
  { id: 'plank_break', sec: 1, since: '0.72.4', was: 'crush', prompt: 'a wooden plank splintering and breaking, sharp crack of dry timber, splinters, outdoors, close' },
  { id: 'stall_crush', sec: 2, since: '0.72.4', was: 'crush', prompt: 'a market stall smashed flat by a vehicle: wooden poles snapping, canvas tearing, crates and fruit and pots spilling and clattering onto the street, close' },
  { id: 'market_chatter', sec: 6, since: '0.72.4', prompt: 'a busy open-air market in a small town, many voices talking and haggling, vendors calling out, no clear words, footsteps, a few clinks, outdoors' },
  { id: 'bike_bell', sec: 1, since: '0.72.4', prompt: 'an old bicycle bell ringing twice, bright ding-ding, outdoors in a street, close' },
  { id: 'moped_pass', sec: 3, since: '0.72.4', prompt: 'a small two-stroke motorbike buzzing past in a town street, nasal rasping engine, doppler as it goes by, outdoors' },
  { id: 'moped_horn', sec: 0.8, since: '0.72.4', prompt: 'a small motorbike horn, a thin nasal beep beep, outdoors, close' },
  // ---- 0.74.0: enemy sappers ----
  { id: 'vo_sappers', sec: 2.5, voice: true, since: '0.74.0', prompt: 'male soldier on military radio, urgent: "Sappers on the bridge! They\'re going to blow it!", radio filter' },
  { id: 'vo_charge_set', sec: 2.5, voice: true, since: '0.74.0', prompt: 'male soldier on military radio, alarmed: "Charge is set on the bridge! Hit it, or get clear!", radio filter' },
  { id: 'fuse_hiss', sec: 2, since: '0.74.0', prompt: 'a demolition time fuse lit: a sharp click and pop, then a fizzing, sputtering hiss of burning safety fuse, close, outdoors' },
  { id: 'demolition', sec: 6, since: '0.74.0', was: 'explosion_big', prompt: 'a large demolition charge detonating on a stone bridge, an enormous sharp blast and concussion, masonry blown apart, heavy stones raining down into a river, long echo down a valley' },
  // ---- 0.75.0: the bridge layer ----
  { id: 'avlb_launch', sec: 6, since: '0.75.0', prompt: 'an armoured bridge-launching vehicle unfolding its scissor bridge: a loud hydraulic whine rising and falling, heavy steel hinges groaning, chains and clanks, diesel engine idling under it, outdoors, close' },
  { id: 'bridge_clank', sec: 2, since: '0.75.0', prompt: 'a huge steel military bridge section set down onto stone, a deep heavy metallic clang and thud, a rattle of steel, short ring, outdoors, close' },
  { id: 'vo_avlb_coming', sec: 3, voice: true, since: '0.75.0', prompt: 'male soldier on military radio: "Bridge layer coming up the road behind you. Keep their heads down!", radio filter' },
  { id: 'vo_enemy_wavering', sec: 2.5, voice: true, since: '0.76.0', prompt: 'male US Army tank commander over intercom, focused: "They\'re wavering. Keep the pressure on!"' },
  { id: 'vo_enemy_breaking', sec: 2.5, voice: true, since: '0.76.0', prompt: 'male US Army tank commander over intercom, excited: "They\'re breaking! The enemy is running!"' },
  { id: 'vo_enemy_pulling_back', sec: 2, voice: true, since: '0.76.0', prompt: 'male soldier on military radio: "Enemy armour is pulling back!", radio filter' },
  { id: 'vo_enemy_surrender_vehicle', sec: 3.5, voice: true, since: '0.76.0', prompt: 'male soldier on military radio, urgent: "White flag! The crew is surrendering! Cease fire on that vehicle!", radio filter' },
  { id: 'vo_enemy_surrender', sec: 3, voice: true, since: '0.76.0', prompt: 'male soldier on military radio, urgent: "Hands up out there! Infantry surrendering! Check your fire!", radio filter' },
  { id: 'vo_check_fire_pow', sec: 2.5, voice: true, since: '0.76.0', prompt: 'male US Army officer on military radio, shouting, angry: "Cease fire! Cease fire! They were surrendering!", radio filter' },
  // ---- 0.89.0: sounds that borrowed another one ----
  { id: 'grenade_blast', sec: 1.6, since: '0.89.0', was: 'explosion_small', prompt: 'a hand grenade exploding on open ground nearby: a sharp, cracking bang, much smaller than a shell, a quick burst of dirt and fragments whizzing, short echo, outdoors' },
  { id: 'blackhawk_rotor', sec: 4, since: '0.89.0', was: 'heli_rotor', prompt: 'a UH-60 Black Hawk helicopter hovering low nearby: a deep, heavy four-blade rotor thump, turbine whine, rotor wash blasting sand, outdoors, seamless loop' },
  { id: 'airframe_hit', sec: 0.8, since: '0.89.0', was: 'ricochet', prompt: 'rifle and machine gun bullets punching through the thin aluminium skin of a helicopter: sharp metallic pops and tinny bangs, a short burst, outdoors' },
  { id: 'tree_fall', sec: 3, since: '0.89.0', was: 'crush', prompt: 'a tree snapped by a tank: a loud splintering crack of the trunk, creaking wood, then the crash and swish of branches hitting the ground, outdoors' },
  { id: 'vehicle_rollover', sec: 2.5, since: '0.89.0', was: 'crush', prompt: 'an armoured vehicle rolling onto its side: grinding steel, a huge heavy crunch and thud into dirt, loose equipment clattering, outdoors, close' },
  // ---- 0.92.0: a medevac sent for a knocked-out tank's wounded ----
  { id: 'vo_casevac_coming', sec: 4, voice: true, radio: true, since: '0.92.0', prompt: 'US Army medevac helicopter pilot on military radio, rotor noise behind him, urgent: "Dustoff is on the way for your wounded, one minute out. Secure the landing zone!", radio filter' },
  { id: 'vo_casevac_inbound', sec: 3, voice: true, radio: true, since: '0.92.0', prompt: 'US Army medevac helicopter pilot on military radio, loud rotor noise: "Dustoff inbound, low and fast. Keep that landing zone clear!", radio filter' },
  { id: 'vo_casevac_down', sec: 2.5, voice: true, radio: true, since: '0.92.0', prompt: 'male US soldier on military radio, shouting, horrified, an explosion behind him: "Dustoff is down! The medevac is down!", radio filter' },
  // ---- 0.91.0: power lines ----
  { id: 'pole_crack', sec: 1.5, since: '0.91.0', prompt: 'a wooden telephone pole snapping: a sharp, loud splintering crack of thick timber breaking, creaking fibres tearing, outdoors, close' },
  { id: 'pole_fall', sec: 2.5, since: '0.91.0', prompt: 'a heavy wooden utility pole crashing to the ground: a deep thud into dirt, the crossarm and glass insulators smashing, slack wires twanging and slapping, outdoors' },
  { id: 'wire_snap', sec: 1.2, since: '0.91.0', prompt: 'a taut overhead power cable snapping under strain: a sharp metallic twang and a whipping whoosh as the loose end lashes away, outdoors' },
  { id: 'arc_bang', sec: 1.5, since: '0.91.0', prompt: 'a high voltage power line fault: a violent electric arc flash, a loud crackling bang like a gunshot with a buzzing, sizzling tail, outdoors' },
  { id: 'arc_buzz', sec: 2, since: '0.91.0', prompt: 'a live downed power line arcing on wet ground: an angry crackling, sputtering electric buzz and sizzle, sparks popping, irregular, outdoors, close' },
  { id: 'electrocute', sec: 1.5, since: '0.91.0', prompt: 'a person touching a live power line: a loud electric zap and harsh buzzing crackle, a body thrown to the ground with a thud, no voice' },
  // ---- 0.89.0: radio and intercom lines that were text only ----
  { id: 'vo_bail_own', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army tank crewman over the tank intercom, urgent, in pain: "Crew\'s out! We\'ve got wounded! Medic!" (the player\'s own tank knocked out, crew bailing out)' },
  { id: 'vo_bail_wing', sec: 3, voice: true, since: '0.89.0', prompt: 'male soldier on military radio, urgent, shouting over gunfire: "Crew is out, we have wounded! We need a medic!" (a wingman\'s crew bailing out)' },
  { id: 'vo_crew_down', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male soldier on military radio, shocked: "A tank crewman is down!"' },
  { id: 'vo_support_down', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male soldier on military radio, shocked: "A support soldier is down!"' },
  { id: 'vo_roe_civ', sec: 2, voice: true, since: '0.89.0', prompt: 'male US Army officer on military radio, shouting, angry: "Civilian casualties! Check fire!"' },
  { id: 'vo_roe_friendly', sec: 2, voice: true, since: '0.89.0', prompt: 'male US Army officer on military radio, shouting: "Friendly fire! Check fire, check fire!"' },
  { id: 'vo_roe_livestock', sec: 2, voice: true, since: '0.89.0', prompt: 'male US Army officer on military radio, annoyed: "Livestock killed! Check fire!"' },
  { id: 'vo_roe_civ_vehicle', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army officer on military radio, angry: "Civilian vehicle destroyed! Check fire!"' },
  { id: 'vo_roe_friendly_vehicle', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army officer on military radio, shouting: "Friendly vehicle destroyed! Check fire!"' },
  { id: 'vo_smoke', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male US Army tank commander over the tank intercom, sharp: "Smoke, smoke, smoke!" (firing the smoke grenade launchers)' },
  { id: 'vo_smoke_empty', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male US Army tank crewman over the tank intercom: "Smoke launchers empty."' },
  { id: 'vo_wing_smoke', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male tank wingman on military radio, urgent: "Smoke, smoke. Breaking contact."' },
  { id: 'vo_wing_flank', sec: 2.5, voice: true, since: '0.96.0', prompt: 'male tank wingman on military radio, calm but quick, engine noise behind: "Moving to flank. Cover me."' },
  { id: 'vo_flank', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army tank commander over the tank intercom, urgent: "Contact! Tank swinging wide for our flank!"' },
  { id: 'vo_flare_shot', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male artillery radio operator on military radio, calm: "Illumination, shot. Stand by."' },
  { id: 'vo_enemy_arty', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army tank commander over the tank intercom, shouting: "Incoming! Enemy artillery! Get us out of here!"' },
  { id: 'vo_train_hit', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male US Army tank driver over the tank intercom, shocked, after a heavy impact: "The train hit us!"' },
  { id: 'vo_bridge_fall', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army tank driver over the tank intercom, shaken: "We went down with the bridge! Track\'s damaged!"' },
  { id: 'vo_ice_through', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army tank driver over the tank intercom, panicking: "The ice is gone! We\'re in the water!"' },
  { id: 'vo_rollover', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male US Army tank driver over the tank intercom, panicking: "We\'re going over! Hold on!"' },
  { id: 'vo_cant_climb', sec: 2, voice: true, since: '0.89.0', prompt: 'male US Army tank driver over the tank intercom, strained: "Can\'t climb that! Backing off!"' },
  { id: 'vo_rails', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army tank driver over the tank intercom, wincing: "Over the rails. I\'ll slow down for them next time."' },
  { id: 'vo_minefield', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army tank commander over the tank intercom, urgent: "Minefield ahead! Driver, go round it!"' },
  { id: 'vo_sappers_charge', sec: 2, voice: true, since: '0.89.0', prompt: 'male soldier on military radio, relieved: "The charge is off the bridge! Good shot!"' },
  { id: 'vo_sappers_down', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male soldier on military radio: "Sappers down. The bridge is safe for now."' },
  { id: 'vo_support_coming', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army engineer on military radio: "Engineers and medics on the way. Hold still."' },
  { id: 'vo_support_leaving', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male US Army engineer on military radio, annoyed: "You moved. We\'re falling back."' },
  { id: 'vo_avlb_go', sec: 2, voice: true, since: '0.89.0', prompt: 'male bridge layer crewman on military radio: "On the way to the gap. Cover me."' },
  { id: 'vo_avlb_launch', sec: 2, voice: true, since: '0.89.0', prompt: 'male bridge layer crewman on military radio: "At the gap. Launching the bridge."' },
  { id: 'vo_avlb_in', sec: 2.5, voice: true, since: '0.89.0', prompt: 'male bridge layer crewman on military radio, relieved: "Bridge is in. The gap is open, cross now."' },
  { id: 'vo_avlb_lost', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male soldier on military radio, dismayed: "We lost the bridge layer!"' },
  { id: 'vo_convoy_halt', sec: 2, voice: true, since: '0.89.0', prompt: 'male convoy commander on military radio, urgent: "Convoy halt! Armour ahead!"' },
  { id: 'vo_convoy_move', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male convoy commander on military radio: "Convoy moving."' },
  { id: 'vo_crossed', sec: 2, voice: true, since: '0.89.0', prompt: 'male US Army tank commander over the tank intercom, urgent: "Across the river! Clear the bank!"' },
  { id: 'vo_bounding', sec: 1.5, voice: true, since: '0.89.0', prompt: 'male tank platoon leader on military radio: "Bounding overwatch."' },
  { id: 'vo_range_hot', sec: 4, voice: true, since: '0.89.0', prompt: 'male range control officer on military radio, formal: "Red One, range control. The range is hot. Call your fire missions."' },
  { id: 'vo_range_berm', sec: 3.5, voice: true, since: '0.89.0', prompt: 'male driving instructor on military radio, calm: "Berm ahead. Square on, steady up the slope, ease off over the crest."' },
  { id: 'vo_range_dip', sec: 3, voice: true, since: '0.89.0', prompt: 'male driving instructor on military radio, calm: "Hollow ahead. Slow down into it, then power up and out."' },
  { id: 'vo_night', sec: 2, voice: true, since: '0.89.0', prompt: 'male US Army tank crewman over the tank intercom, calm: "Light\'s going. Thermals from here on."' },
  { id: 'vo_dawn', sec: 1, voice: true, since: '0.89.0', prompt: 'male US Army tank crewman over the tank intercom, tired: "First light."' },
  { id: 'vo_wx_overcast', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Cloud building from the west." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_drizzle', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Light rain moving in." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_rain', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Rain moving in." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_downpour', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Heavy rain coming through." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_thunderstorm', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Thunderstorms moving in." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_duststorm', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Wind getting up, dust storm coming." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_sandstorm', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Sandstorm rolling in. You will lose visibility, use thermals." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_mist', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Fog thinning to mist." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_fog', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Fog lifting a little." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_flurries', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Snow flurries coming." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_snow', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Snow moving in." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_wetsnow', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Heavy wet snow coming." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_blizzard', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: Blizzard coming. Visibility will drop, use thermals." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_clear', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: It\'s clearing." (a forecast, forty seconds ahead of the change)' },
  { id: 'vo_wx_clearaftermist', sec: 3, voice: true, since: '0.89.0', prompt: 'male US Army weather officer on military radio, calm and brief: "Weather: The mist is burning off." (a forecast, forty seconds ahead of the change)' },
];

// ---- civilians (src/infantry.js thinkCiv, game.civVoice) ----
// Wordless sounds for anyone, by man / woman / child; and spoken lines in each theatre's language:
// so Somali (Mogadishu), bs Bosnian (the Balkans), sq Albanian (Kosovo), ar Iraqi Arabic (the
// desert), uk Ukrainian, pl Polish (the NATO border, where the refugees speak Ukrainian), prs Dari
// and ps Pashto (Afghanistan; written in a Latin spelling, as the Arabic is), ru Russian (some of the
// villagers in eastern Ukraine: the mission's langMix). docs/CIVILIANS.md is the dialogue sheet,
// with what each line means and when it's heard.
/** Languages added after the first: the version their lines came in. */
const LANG_SINCE = { uk: '0.106.0', pl: '0.127.0', ps: '0.127.0', prs: '0.127.0', ru: '0.129.0' };
export const CIV_LANGS = { so: 'Somali', bs: 'Bosnian', sq: 'Albanian', ar: 'Iraqi Arabic', uk: 'Ukrainian', pl: 'Polish', ps: 'Afghan Pashto', prs: 'Afghan Dari', ru: 'Russian (as spoken in eastern Ukraine)' };
const NONVERBAL = [
  ['civ_laugh_m', 1.5, 'man laughing heartily at a joke, outdoors in a street, no words'],
  ['civ_laugh_f', 1.5, 'woman laughing warmly, outdoors in a street, no words'],
  ['civ_laugh_kid', 1.5, 'children giggling and laughing while playing, outdoors, no words'],
  ['civ_cry_m', 3, 'man sobbing quietly in grief, outdoors, no words'],
  ['civ_cry_f', 3, 'woman crying and sobbing in fear and grief, outdoors, no words'],
  ['civ_cry_kid', 3, 'small child crying, frightened, outdoors, no words'],
  ['civ_scream_m', 1.2, 'man yelling in terror, one short scream, outdoors'],
  ['civ_scream_f', 1.2, 'woman screaming in terror, one scream, outdoors'],
  ['civ_scream_kid', 1.2, 'child screaming in fear, one scream, outdoors'],
  ['civ_pain_m', 2, 'wounded man groaning in pain, outdoors, no words'],
  ['civ_pain_f', 2, 'wounded woman moaning in pain, outdoors, no words'],
  ['civ_wail_f', 4, 'woman keening and wailing in mourning over the dead, ululating grief, outdoors'],
  ['civ_gasp', 0.6, 'person gasping in shock, one sharp intake of breath'],
  ['civ_cough', 1.2, 'person coughing in thick smoke, outdoors'],
];
/** The spoken lines: [what, who and how, seconds, { lang: words }]. */
export const CIV_LINES = [
  ['chatter_m', 'man chatting casually with a neighbour, relaxed', 4, {
    so: 'Suuqa maanta waa mashquul. Qiimuhu wuu kacay.', bs: 'Jesi čuo? Opet nema struje. A cijene, ne pitaj.',
    sq: 'A ke dëgjuar? Prapë s’ka rrymë.', ar: 'Shlonak? Is-suq il-yom ghali kulish.',
    uk: 'Чув? Знову світло вимкнули. А ціни, краще не питай.',
    pl: 'Słyszałeś? Znowu nie ma prądu. A ceny, nawet nie pytaj.', ps: 'Ta wawredal? Nan bazaar dera garan de.', prs: 'Shunidi? Bazaar imroz besyar qimat ast.',
    ru: 'Слышал? Опять свет отключили. А цены, лучше не спрашивай.' }],
  ['chatter_f', 'woman chatting with a neighbour, warm', 4, {
    so: 'Carruurtu waa fiican yihiin, Ilaah mahadii.', bs: 'Djeca su dobro, hvala Bogu. Hajde na kafu.',
    sq: 'Fëmijët janë mirë, falë Zotit.', ar: 'Il-wilid zeinin, il-hamdulillah.',
    uk: 'Діти здорові, слава Богу. Заходь на каву.',
    pl: 'Dzieci zdrowe, dzięki Bogu. Wpadnij na kawę.', ps: 'Mashuman kha di, da Khdai shukar.', prs: 'Bachaha khub hastan, shukr-e Khuda.',
    ru: 'Дети здоровы, слава Богу. Заходи на чай.' }],
  ['kids', 'children shouting to each other while they play, excited, laughing', 2.5, {
    so: 'Kaalay! Kaalay! Qabo!', bs: 'Hajde! Uhvati me!', sq: 'Eja! Më kap!', ar: 'Ta‘al! Ilzamni!',
    uk: 'Давай! Лови мене!',
    pl: 'Chodź! Złap mnie!', ps: 'Raza! Raza! Ma wanisa!', prs: 'Biya! Biya! Mara begir!',
    ru: 'Давай! Догони меня!' }],
  ['run', 'man shouting urgently to everyone to run, panicked', 1.5, {
    so: 'Orda! Orda!', bs: 'Bježite! Bježite!', sq: 'Ikni! Ikni!', ar: 'Ihrabu! Yalla, ihrabu!',
    uk: 'Тікайте! Тікайте!',
    pl: 'Uciekajcie! Uciekajcie!', ps: 'Wutashtai! Wutashtai!', prs: 'Bodawen! Bodawen!',
    ru: 'Бегите! Бегите!' }],
  ['help', 'wounded man calling for help, desperate, weak', 2, {
    so: 'I caawiya! I caawiya!', bs: 'Upomoć! Pomozite mi!', sq: 'Ndihmë! Më ndihmoni!', ar: 'Sa‘iduni! Sa‘iduni!',
    uk: 'Допоможіть! Допоможіть мені!',
    pl: 'Pomocy! Pomóżcie mi!', ps: 'Mrasta! Mrasta raka!', prs: 'Komak! Komakam konen!',
    ru: 'Помогите! Помогите мне!' }],
  ['child', 'mother calling her children inside, frightened, urgent', 2, {
    so: 'Carruurta! Gudaha gala, dhaqso!', bs: 'Djeco! Unutra, brzo!', sq: 'Fëmijë! Brenda, shpejt!', ar: 'Ya wilid! Jawwa, bsur‘a!',
    uk: 'Діти! Додому, швидко!',
    pl: 'Dzieci! Do domu, szybko!', ps: 'Mashumano! Kor ta nanawzai, zhar!', prs: 'Bachaha! Dakhel-e khana, zud!',
    ru: 'Дети! Домой, быстро!' }],
  ['angry', 'young man yelling angrily at soldiers, hostile', 2, {
    so: 'Iska taga! Dalkayaga ka baxa!', bs: 'Idite odavde! Odlazite!', sq: 'Ikni nga këtu! Largohuni!', ar: 'Imshu! Itla‘u min hnaa!',
    uk: 'Їдьте звідси! Тут люди живуть!',
    pl: 'Jedźcie stąd! Tu mieszkają ludzie!', ps: 'Lar shai! Zmung la watana wuzai!', prs: 'Boro! Az watan-e ma berun shawen!',
    ru: 'Уезжайте отсюда! Тут люди живут!' }],
  ['look', 'curious teenager pointing something out to a friend, excited', 1.5, {
    so: 'Eeg! Taangi!', bs: 'Gledaj, tenk!', sq: 'Shiko, tank!', ar: 'Shuf! Dabbaba!',
    uk: 'Дивись, танк!',
    pl: 'Patrz, czołg!', ps: 'Wugora! Tank!', prs: 'Bebin! Tank!',
    ru: 'Смотри, танк!' }],
  ['god', 'frightened person praying aloud as explosions go off', 2, {
    so: 'Ilaahow! Ilaahow naga badbaadi!', bs: 'Bože moj! Bože, sačuvaj!', sq: 'O Zot! O Zot i madh!', ar: 'Ya Allah! Ya Rabb!',
    uk: 'Господи! Господи, збережи!',
    pl: 'Boże! Boże, ratuj!', ps: 'Ya Allah! Khdaya, mung wusatey!', prs: 'Ya Khuda! Khudaya, ma ra nejat bedeh!',
    ru: 'Господи! Господи, спаси!' }],
  ['fire', 'man shouting urgently that a house is on fire, calling for water, panicked', 1.8, {
    so: 'Dab! Biyo keena!', bs: 'Požar! Donesite vodu!', sq: 'Zjarr! Sillni ujë!', ar: 'Hariqa! Jibu mai!',
    uk: 'Пожежа! Несіть воду!',
    pl: 'Pali się! Dawajcie wodę!', ps: 'Or! Obu rawrai!', prs: 'Atesh! Ab biyawren!',
    ru: 'Пожар! Несите воду!' }],
  ['elder', 'old man muttering wearily to himself as soldiers go by', 2.5, {
    so: 'Dagaal mar kale…', bs: 'Opet rat… opet.', sq: 'Përsëri luftë…', ar: 'Harb marra thanya…',
    uk: 'Знову війна… знову.',
    pl: 'Znowu wojna… znowu.', ps: 'Bya jang… bya jang.', prs: 'Baz jang… baz jang.',
    ru: 'Опять война… опять.' }],
];
for (const [id, sec, prompt] of NONVERBAL) SOUNDS.push({ id, sec, civ: true, prompt });
for (const [what, how, sec, words] of CIV_LINES) {
  for (const [lang, text] of Object.entries(words)) {
    const id = what === 'chatter_m' || what === 'chatter_f' ? `civ_chatter_${what.slice(-1)}_${lang}` : `civ_${what}_${lang}`;
    SOUNDS.push({ id, sec, voice: true, civ: true, ...(LANG_SINCE[lang] ? { since: LANG_SINCE[lang] } : {}), prompt: `${how}, speaking ${CIV_LANGS[lang]}: "${text}", outdoors, a city street` });
  }
}

// ---- 0.81.0: the chit-chat of people talking in the street (infantry.js chat groups): each
// remark is for a man (m), a woman (f) or an old man (e); a group's next speaker may answer it
// with a short reply. Each line: [the words, what they mean]. Until a line is recorded, the
// recorded civ_chatter line for that voice is said in its place ----
const CHAT = [
  ['m_market', 'man grumbling to a neighbour about prices, casual', 3, {
    so: ['Suuqa maanta qiimuhu aad buu u sarreeyaa.', 'Prices at the market are very high today.'],
    bs: ['Na pijaci je danas sve skupo.', 'Everything at the market is expensive today.'],
    sq: ['Në treg sot çdo gjë është shtrenjtë.', 'Everything at the market is expensive today.'],
    ar: ['Is-suq il-yom kullshi ghali.', 'Everything at the market is expensive today.'],
    uk: ['На ринку сьогодні все дороге.', 'Everything at the market is expensive today.'],
    pl: ['Na targu wszystko dzisiaj drogie.', 'Everything at the market is expensive today.'],
    ps: ['Nan pa bazaar ki har shay garan de.', 'Everything at the market is expensive today.'],
    prs: ['Imroz dar bazaar hama chiz qimat ast.', 'Everything at the market is expensive today.'],
    ru: ['На рынке сегодня всё дорогое.', 'Everything at the market is expensive today.'] }],
  ['m_power', 'man complaining to a neighbour, weary', 3, {
    so: ['Korontadii mar kale way go’day.', 'The electricity is off again.'],
    bs: ['Opet nema struje. Treći put ove sedmice.', 'No power again. Third time this week.'],
    sq: ['Prapë nuk ka rrymë. Për të tretën herë këtë javë.', 'No power again. Third time this week.'],
    ar: ['Il-kahraba ingita‘at marra lukh.', 'The electricity is off again.'],
    uk: ['Знову нема світла. Втретє за тиждень.', 'No power again. Third time this week.'],
    pl: ['Znowu nie ma prądu. Trzeci raz w tym tygodniu.', 'No power again. Third time this week.'],
    ps: ['Wyala wucha shwey da. Kakhto ta obu nishta.', 'The irrigation channel has dried up. There’s no water for the fields.'],
    prs: ['Jui khoshk shoda. Ab bara-ye zamin nist.', 'The irrigation channel has dried up. There’s no water for the fields.'],
    ru: ['Опять света нет. Третий раз за неделю.', 'No power again. Third time this week.'] }],
  ['m_football', 'man talking about yesterday’s match, animated', 3, {
    so: ['Ciyaarta xalay ma daawatay? Waa nala badiyay.', 'Did you watch the match last night? We lost.'],
    bs: ['Jesi gledao utakmicu sinoć? Izgubili smo.', 'Did you watch the match last night? We lost.'],
    sq: ['A e pe ndeshjen mbrëmë? Humbëm.', 'Did you see the match last night? We lost.'],
    ar: ['Shifit il-mubaraat il-barha? Khsarna.', 'Did you see the match last night? We lost.'],
    uk: ['Дивився вчора матч? Програли.', 'Did you watch the match last night? We lost.'],
    pl: ['Oglądałeś wczoraj mecz? Przegraliśmy.', 'Did you watch the match last night? We lost.'],
    ps: ['Parun de buzkashi wulida? Zmung chapandaz wugatal.', 'Did you see the buzkashi yesterday? Our rider won.'],
    prs: ['Diroz buzkashi ra didi? Chapandaz-e ma burd.', 'Did you see the buzkashi yesterday? Our rider won.'],
    ru: ['Смотрел вчера матч? Проиграли.', 'Did you watch the match yesterday? We lost.'] }],
  ['m_car', 'man telling a friend his troubles, exasperated', 3, {
    so: ['Gaarigaygu ma shidmayo. Baytariga mar kale.', 'My car won’t start. The battery again.'],
    bs: ['Auto mi opet neće da upali. Akumulator.', 'My car won’t start again. The battery.'],
    sq: ['Vetura nuk po ndizet prapë. Bateria.', 'The car won’t start again. The battery.'],
    ar: ['Is-sayyara ma da-tishtighil. Il-batri marra lukh.', 'The car won’t start. The battery again.'],
    uk: ['Машина знову не заводиться. Акумулятор.', 'My car won’t start again. The battery.'],
    pl: ['Samochód znowu nie chce odpalić. Akumulator.', 'The car won’t start again. The battery.'],
    ps: ['Zma khar bya naroghe de.', 'My donkey is sick again.'],
    prs: ['Khar-am baz mariz ast.', 'My donkey is sick again.'],
    ru: ['Машина опять не заводится. Аккумулятор.', 'The car won’t start again. The battery.'] }],
  ['m_work', 'man telling a friend there is no work, tired', 3, {
    so: ['Shaqo ma jirto. Maalin walba waan raadiyaa.', 'There’s no work. I look every day.'],
    bs: ['Nema posla. Svaki dan tražim.', 'There’s no work. I look every day.'],
    sq: ['S’ka punë. Çdo ditë kërkoj.', 'There’s no work. I look every day.'],
    ar: ['Maku shughul. Kull yom adawwur.', 'There’s no work. I look every day.'],
    uk: ['Роботи нема. Щодня шукаю.', 'There’s no work. I look every day.'],
    pl: ['Pracy nie ma. Codziennie szukam.', 'There’s no work. I look every day.'],
    ps: ['Kar nishta. Har wraz pasey garzam.', 'There’s no work. I look every day.'],
    prs: ['Kar nist. Har roz mepalam.', 'There’s no work. I look every day.'],
    ru: ['Работы нет. Каждый день ищу.', 'There’s no work. I look every day.'] }],
  ['m_weather', 'man remarking on the weather to a neighbour, casual', 3, {
    so: ['Kulaylka maanta wuu ka badan yahay shalay.', 'It’s hotter today than yesterday.'],
    bs: ['Hladno je jutros. Zima dolazi.', 'It’s cold this morning. Winter is coming.'],
    sq: ['Bën ftohtë sot në mëngjes. Po vjen dimri.', 'It’s cold this morning. Winter is coming.'],
    ar: ['Il-yom il-harr akthar min il-baarha.', 'It’s hotter today than yesterday.'],
    uk: ['Зранку холодно. Зима йде.', 'It’s cold this morning. Winter is coming.'],
    pl: ['Zimno rano. Idzie zima.', 'It’s cold this morning. Winter is coming.'],
    ps: ['Nan dera sara da. Zhamay ragi.', 'It’s very cold today. Winter is coming.'],
    prs: ['Imroz besyar sard ast. Zemestan meyayad.', 'It’s very cold today. Winter is coming.'],
    ru: ['С утра мороз. Ещё и снег пошёл.', 'Frost since this morning. And now it’s snowing too.'] }],
  ['m_cousin', 'man sharing news with a friend, pleased', 3, {
    so: ['Ina adeerkay ayaa lacag nooga soo diray Maraykanka.', 'My cousin sent us money from America.'],
    bs: ['Brat od tetke mi je poslao pare iz Njemačke.', 'My cousin sent me money from Germany.'],
    sq: ['Kushëriri më dërgoi pare nga Gjermania.', 'My cousin sent me money from Germany.'],
    ar: ['Ibn ‘ammi dazz-li flus min Amrika.', 'My cousin sent me money from America.'],
    uk: ['Двоюрідний брат прислав гроші з Польщі.', 'My cousin sent me money from Poland.'],
    pl: ['Kuzyn przysłał pieniądze z Anglii.', 'My cousin sent money from England.'],
    ps: ['Zma da tra zuy la Pekhawara paisey raolezhali.', 'My cousin sent money from Peshawar.'],
    prs: ['Bacha-e kakaim az Peshawar paisa rawan kard.', 'My cousin sent money from Peshawar.'],
    ru: ['Двоюродный брат деньги прислал из Польши.', 'My cousin sent money from Poland.'] }],
  ['m_soldiers', 'man muttering to a friend about the soldiers, wary, low voice', 3, {
    so: ['Askartan mar walba halkan way joogaan.', 'These soldiers are always here.'],
    bs: ['Opet ti vojnici. Svaki dan prolaze.', 'Those soldiers again. They come through every day.'],
    sq: ['Prapë këta ushtarë. Çdo ditë kalojnë.', 'These soldiers again. They pass every day.'],
    ar: ['Hal-jinood kull yom ymurrun minnaa.', 'These soldiers come by here every day.'],
    uk: ['Знову ці солдати. Щодня тут їздять.', 'Those soldiers again. They come through every day.'],
    pl: ['Coraz więcej wojska. Codziennie tędy jadą.', 'More and more soldiers. They come through every day.'],
    ps: ['Shurawiyan bya pa sarak ragli.', 'The Soviets came up the road again.'],
    prs: ['Shurawiha baz az sarak amadan.', 'The Soviets came up the road again.'],
    ru: ['Опять эти солдаты. Каждый день тут ездят.', 'Those soldiers again. They come through every day.'] }],
  ['f_children', 'woman chatting with a neighbour about her children, warm', 3, {
    so: ['Carruurtu maanta dugsiga way tageen, Ilaah mahadii.', 'The children went to school today, thank God.'],
    bs: ['Djeca su danas otišla u školu, hvala Bogu.', 'The children went to school today, thank God.'],
    sq: ['Fëmijët shkuan sot në shkollë, falë Zotit.', 'The children went to school today, thank God.'],
    ar: ['Il-wilid raahaw lil-madrasa il-yom, il-hamdulillah.', 'The children went to school today, thank God.'],
    uk: ['Діти сьогодні пішли до школи, слава Богу.', 'The children went to school today, thank God.'],
    pl: ['Dzieci poszły dziś do szkoły, dzięki Bogu.', 'The children went to school today, thank God.'],
    ps: ['Mashuman nan madrasey ta tlali, da Khdai shukar.', 'The children went to school today, thank God.'],
    prs: ['Bachaha imroz ba maktab raftan, shukr-e Khuda.', 'The children went to school today, thank God.'],
    ru: ['Дети сегодня пошли в школу, слава Богу.', 'The children went to school today, thank God.'] }],
  ['f_cooking', 'woman telling a neighbour what she is cooking tonight, cheerful', 3, {
    so: ['Caawa waxaan karinayaa bariis iyo hilib.', 'Tonight I’m cooking rice and meat.'],
    bs: ['Večeras pravim pitu.', 'Tonight I’m making pita.'],
    sq: ['Sonte po gatuaj flija.', 'Tonight I’m cooking flija.'],
    ar: ['Il-lela da-atbukh timman w marga.', 'Tonight I’m cooking rice and stew.'],
    uk: ['Сьогодні ввечері варю борщ.', 'Tonight I’m making borscht.'],
    pl: ['Dziś wieczorem robię pierogi.', 'Tonight I’m making pierogi.'],
    ps: ['Nan shpa qabuli palaw pakhawom.', 'Tonight I’m cooking qabuli palaw.'],
    prs: ['Imshab qabuli palaw mepazam.', 'Tonight I’m cooking qabuli palaw.'],
    ru: ['Сегодня вечером варю борщ.', 'Tonight I’m making borscht.'] }],
  ['f_water', 'woman complaining to a neighbour, fed up', 3, {
    so: ['Biyihii weli ma iman. Saddex maalmood.', 'The water still hasn’t come. Three days.'],
    bs: ['Vode nema od jutros.', 'There’s been no water since this morning.'],
    sq: ['S’ka ujë që nga mëngjesi.', 'There’s been no water since this morning.'],
    ar: ['Il-mayy ma ija min is-subuh.', 'The water hasn’t come since this morning.'],
    uk: ['З самого ранку нема води.', 'There’s been no water since this morning.'],
    pl: ['Od rana nie ma wody.', 'There’s been no water since this morning.'],
    ps: ['La sahara obu na di raghali.', 'The water hasn’t come since this morning.'],
    prs: ['Az sobh ab nayamada.', 'The water hasn’t come since this morning.'],
    ru: ['С самого утра нет воды.', 'There’s been no water since this morning.'] }],
  ['f_wedding', 'woman excitedly telling a friend about a wedding', 3, {
    so: ['Arooska Faadumo waa toddobaadka dambe!', 'Fadumo’s wedding is next week!'],
    bs: ['Svadba je iduće subote! Šta ćeš obući?', 'The wedding is next Saturday! What will you wear?'],
    sq: ['Dasma është të shtunën tjetër! Çka do të veshësh?', 'The wedding is next Saturday! What will you wear?'],
    ar: ['Il-‘iris il-khamis ij-jaay! Shi-raah tilbisin?', 'The wedding is next Thursday! What will you wear?'],
    uk: ['Весілля наступної суботи! Що вдягнеш?', 'The wedding is next Saturday! What will you wear?'],
    pl: ['Wesele w przyszłą sobotę! W co się ubierzesz?', 'The wedding is next Saturday! What will you wear?'],
    ps: ['Wadeh ratlunkey juma da! Ta ba sa wagundey?', 'The wedding is next Friday! What will you wear?'],
    prs: ['Arusi juma-e ayanda ast! Chi mepushi?', 'The wedding is next Friday! What will you wear?'],
    ru: ['Свадьба в следующую субботу! Что наденешь?', 'The wedding is next Saturday! What will you wear?'] }],
  ['f_baby', 'woman sharing happy news with a neighbour', 3, {
    so: ['Deriskayaga ayaa gabar dhashay.', 'Our neighbour had a baby girl.'],
    bs: ['Komšinica je rodila curicu.', 'The neighbour had a baby girl.'],
    sq: ['Fqinja lindi një vajzë.', 'The neighbour had a baby girl.'],
    ar: ['Jaaratna jaabat binit.', 'Our neighbour had a baby girl.'],
    uk: ['У сусідів дівчинка народилася.', 'The neighbours had a baby girl.'],
    pl: ['Sąsiadom urodziła się córeczka.', 'The neighbours had a baby girl.'],
    ps: ['Zmung gawandi lur paida shwa.', 'Our neighbours had a baby girl.'],
    prs: ['Hamsaya-e ma dokhtar zad.', 'Our neighbour had a baby girl.'],
    ru: ['У соседей девочка родилась.', 'The neighbours had a baby girl.'] }],
  ['f_flour', 'woman grumbling about prices, shaking her head', 3, {
    so: ['Burku aad buu qaali u noqday.', 'Flour has got very expensive.'],
    bs: ['Brašno je opet poskupjelo.', 'Flour has gone up again.'],
    sq: ['Mielli u shtrenjtua prapë.', 'Flour has gone up again.'],
    ar: ['It-taheen ghala marra lukh.', 'Flour has gone up again.'],
    uk: ['Борошно знову подорожчало.', 'Flour has gone up again.'],
    pl: ['Mąka znowu podrożała.', 'Flour has gone up again.'],
    ps: ['Orrah bya garana shwey da.', 'Flour has got dear again.'],
    prs: ['Ard baz qimat shoda.', 'Flour has gone up again.'],
    ru: ['Мука опять подорожала.', 'Flour has gone up again.'] }],
  ['f_clinic', 'woman telling a neighbour about her morning, tired', 3, {
    so: ['Isbitaalka saf dheer baa yiil subaxdii oo dhan.', 'There was a long queue at the clinic all morning.'],
    bs: ['U ambulanti sam čekala cijelo jutro.', 'I waited at the clinic all morning.'],
    sq: ['Prita në ambulancë gjithë mëngjesin.', 'I waited at the clinic all morning.'],
    ar: ['Intidharit bil-mustawsaf is-subuh kulla.', 'I waited at the clinic all morning.'],
    uk: ['Цілий ранок просиділа в поліклініці.', 'I waited at the clinic all morning.'],
    pl: ['Cały ranek siedziałam u lekarza.', 'I sat at the doctor’s all morning.'],
    ps: ['Tol sahar pa roghtun ki wem.', 'I was at the clinic all morning.'],
    prs: ['Tamam-e sobh dar shifakhana entezar keshidam.', 'I waited at the clinic all morning.'],
    ru: ['Всё утро просидела в поликлинике.', 'I sat at the clinic all morning.'] }],
  ['f_sister', 'woman telling a neighbour her sister is visiting, glad', 3, {
    so: ['Walaashay ayaa berri noo imanaysa.', 'My sister is coming to see us tomorrow.'],
    bs: ['Sestra mi dolazi sutra iz Sarajeva.', 'My sister is coming tomorrow from Sarajevo.'],
    sq: ['Motra më vjen nesër nga Prishtina.', 'My sister is coming tomorrow from Pristina.'],
    ar: ['Ukhti jaaya baachir min Baghdad.', 'My sister is coming tomorrow from Baghdad.'],
    uk: ['Сестра завтра приїжджає з Києва.', 'My sister is coming tomorrow from Kyiv.'],
    pl: ['Siostra przyjeżdża jutro z Lublina.', 'My sister is coming tomorrow from Lublin.'],
    ps: ['Zma khor saba la Kabula razi.', 'My sister is coming tomorrow from Kabul.'],
    prs: ['Khaharam farda az Kabul meyayad.', 'My sister is coming tomorrow from Kabul.'],
    ru: ['Сестра завтра приезжает из Харькова.', 'My sister is coming tomorrow from Kharkiv.'] }],
  ['e_old', 'old man reminiscing to a friend, slow, wistful', 3, {
    so: ['Waagii hore, noloshu way ka fududayd.', 'In the old days, life was easier.'],
    bs: ['Prije rata je bilo bolje, vjeruj mi.', 'It was better before the war, believe me.'],
    sq: ['Më parë ishte më mirë, besomë.', 'It was better before, believe me.'],
    ar: ['Zamaan chaanat id-dinya ahsan, sadgni.', 'Back then life was better, believe me.'],
    uk: ['До війни було краще, повір мені.', 'It was better before the war, believe me.'],
    pl: ['Kiedyś było lepiej, wierz mi.', 'It used to be better, believe me.'],
    ps: ['Pakhwa zhwand asan wu, ma bawar wuka.', 'Life used to be easier, believe me.'],
    prs: ['Pesh az jang zendagi behtar bud, bawar kon.', 'Life was better before the war, believe me.'],
    ru: ['До войны было лучше, поверь мне.', 'It was better before the war, believe me.'] }],
  ['e_back', 'old man complaining about his aches, slow', 3, {
    so: ['Dhabarkaygu wuu i xanuunayaa maalintii oo dhan.', 'My back has hurt all day.'],
    bs: ['Leđa me bole od jutros.', 'My back has hurt since this morning.'],
    sq: ['Më dhemb shpina që nga mëngjesi.', 'My back has hurt since this morning.'],
    ar: ['Dhahri da-yoja‘ni min is-subuh.', 'My back has hurt since this morning.'],
    uk: ['Спина болить з самого ранку.', 'My back has hurt since this morning.'],
    pl: ['Krzyż mnie boli od rana.', 'My back has hurt since this morning.'],
    ps: ['La sahara mi mla khuzhizhi.', 'My back has hurt since this morning.'],
    prs: ['Az sobh kamaram dard mekuna.', 'My back has hurt since this morning.'],
    ru: ['Спина болит с самого утра.', 'My back has hurt since this morning.'] }],
  ['e_young', 'old man grumbling about young people, shaking his head', 3, {
    so: ['Dhallinyarada maanta ma dhegeystaan.', 'Young people today don’t listen.'],
    bs: ['Ova današnja omladina nikog ne sluša.', 'Young people today don’t listen to anyone.'],
    sq: ['Të rinjtë e sotëm nuk dëgjojnë askënd.', 'Young people today don’t listen to anyone.'],
    ar: ['Shabaab hal-yom ma yisma‘un kalaam ahad.', 'Young people today don’t listen to anyone.'],
    uk: ['Молодь сьогодні нікого не слухає.', 'Young people today don’t listen to anyone.'],
    pl: ['Ta dzisiejsza młodzież nikogo nie słucha.', 'Young people today don’t listen to anyone.'],
    ps: ['Nan saba zwanan da hechaa khabara na awri.', 'Young people today don’t listen to anyone.'],
    prs: ['Jawanha-e imroz ba gap-e hichkas gosh nemetan.', 'Young people today don’t listen to anyone.'],
    ru: ['Молодёжь сейчас никого не слушает.', 'Young people today don’t listen to anyone.'] }],
  ['e_prayer', 'old man telling his friends it is time to pray, calm', 3, {
    so: ['Waa waqtigii salaadda. Aan tagno.', 'It’s time for prayer. Let’s go.'],
    bs: ['Ezan je. Idem u džamiju.', 'That’s the call to prayer. I’m going to the mosque.'],
    sq: ['Po thërret ezani. Po shkoj në xhami.', 'That’s the call to prayer. I’m going to the mosque.'],
    ar: ['Hadha il-adhaan. Khalli nruuh nsalli.', 'That’s the call to prayer. Let’s go and pray.'],
    uk: ['Дзвонять до служби. Піду до церкви.', 'The bells are ringing for the service. I’m going to church.'],
    pl: ['Dzwonią na mszę. Idę do kościoła.', 'The bells are ringing for Mass. I’m going to church.'],
    ps: ['Azan shu. Raza chi jumat ta lar shu.', 'That’s the call to prayer. Come, let’s go to the mosque.'],
    prs: ['Azan shod. Biya ki ba masjid berim.', 'That’s the call to prayer. Come, let’s go to the mosque.'],
    ru: ['Звонят к службе. Пойду в церковь.', 'The bells are ringing for the service. I’m going to church.'] }],
];
/** The replies a listener gives, in a man's and a woman's voice: [how, [words, meaning] by language]. */
const REPLIES = [
  ['surprised, “really?”', 1.2, {
    so: ['Run miyaa?', 'Really?'], bs: ['Stvarno?', 'Really?'], sq: ['Vërtet?', 'Really?'], ar: ['Sudug?', 'Really?'],
    uk: ['Справді?', 'Really?'],
    pl: ['Naprawdę?', 'Really?'],
    ps: ['Rishtiya?', 'Really?'],
    prs: ['Rasti?', 'Really?'],
    ru: ['Правда?', 'Really?'] }],
  ['agreeing, nodding', 1.5, {
    so: ['Haa, haa. Run baad sheegtay.', 'Yes, yes. That’s true.'], bs: ['Tako je, tako je.', 'That’s right, that’s right.'],
    sq: ['Ashtu është, ashtu.', 'That’s how it is.'], ar: ['Ee, sahh, sahh.', 'Yes, right, right.'],
    uk: ['Так, так. Правду кажеш.', 'Yes, yes. That’s true.'],
    pl: ['No tak, tak. Prawda.', 'Yes, yes. That’s true.'],
    ps: ['Ho, ho. Rishtiya waye.', 'Yes, yes. That’s true.'],
    prs: ['Ha, ha. Rast megi.', 'Yes, yes. That’s true.'],
    ru: ['Да, да. Правду говоришь.', 'Yes, yes. That’s true.'] }],
  ['hopeful, a sigh', 1.2, {
    so: ['Inshallah.', 'God willing.'], bs: ['Ako Bog da.', 'God willing.'], sq: ['Në dashtë Zoti.', 'God willing.'], ar: ['Inshallah.', 'God willing.'],
    uk: ['Дай Боже.', 'God willing.'],
    pl: ['Daj Boże.', 'God willing.'],
    ps: ['Inshallah.', 'God willing.'],
    prs: ['Inshallah.', 'God willing.'],
    ru: ['Дай Бог.', 'God willing.'] }],
  ['amazed, “no way!”', 1.2, {
    so: ['Maya! Ha i sheegin!', 'No! You don’t say!'], bs: ['Ma, nemoj!', 'No way!'], sq: ['Mos e thuaj!', 'You don’t say!'], ar: ['La, walla?', 'No, really?'],
    uk: ['Та ну! Не може бути!', 'No way! It can’t be!'],
    pl: ['Nie gadaj! Niemożliwe!', 'You don’t say! It can’t be!'],
    ps: ['Na! Rishtiya?', 'No! Really?'],
    prs: ['Na baba! Rasti?', 'No! Really?'],
    ru: ['Да ну! Не может быть!', 'No way! It can’t be!'] }],
];
/** Chat remark topics by voice, and how many replies there are (for game.civVoice). */
export const CHAT_TOPICS = { m: [], f: [], e: [] };
export const REPLY_COUNT = REPLIES.length;
for (const [topic, how, sec, words] of CHAT) {
  CHAT_TOPICS[topic[0]].push(topic);
  for (const [lang, [text, en]] of Object.entries(words)) {
    SOUNDS.push({ id: `civ_chat_${topic}_${lang}`, sec, voice: true, civ: true, since: LANG_SINCE[lang] || '0.81.0', en, prompt: `${how}, speaking ${CIV_LANGS[lang]}: "${text}", outdoors, a city street` });
  }
}
REPLIES.forEach(([how, sec, words], k) => {
  for (const [sex, who] of [['m', 'man'], ['f', 'woman']]) {
    for (const [lang, [text, en]] of Object.entries(words)) {
      SOUNDS.push({ id: `civ_reply_${'abcd'[k]}_${sex}_${lang}`, sec, voice: true, civ: true, since: LANG_SINCE[lang] || '0.81.0', en, prompt: `${who} answering a neighbour in conversation, ${how}, speaking ${CIV_LANGS[lang]}: "${text}", outdoors, a city street` });
    }
  }
});

// ---- 0.75.1: the bearing to a contact, called on the intercom after "Contact front!", every 5°
// (0 north, clockwise), spoken the radio way, digit by digit ----
const DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'niner'];
/** The id for the bearing nearest b degrees (to 5°). */
export const bearingId = (b) => `vo_bearing_${String(((Math.round(b / 5) * 5) % 360 + 360) % 360).padStart(3, '0')}`;
/** A bearing as it's spoken: 275 → "two-seven-five". */
export const bearingWords = (b) => String(b).padStart(3, '0').split('').map((d) => DIGITS[+d]).join('-');
for (let b = 0; b < 360; b += 5) {
  SOUNDS.push({ id: `vo_bearing_${String(b).padStart(3, '0')}`, sec: 1.8, voice: true, since: '0.75.1', prompt: `male US Army tank commander over intercom, urgent and clipped: "Bearing ${bearingWords(b)}!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words)` });
}

// ---- 0.90.0: what is shooting at us, called on the intercom just before its bearing: "Hind!
// Bearing zero-four-five!". One word each, the same voice and urgency as the bearings ----
export const TARGET_WORDS = {
  armor: ['ARMOR', 'Armor!', 'an enemy tank firing on us'],
  pc: ['PC', 'P-C!', 'an armoured personnel carrier or BMP firing on us'],
  technical: ['TECHNICAL', 'Technical!', 'a pickup truck with a gun mounted on it'],
  hind: ['HIND', 'Hind!', 'a Soviet Mi-24 attack helicopter'],
  rpg: ['RPG', 'R-P-G!', 'a rocket-propelled grenade fired at us'],
  mg: ['MACHINE GUN', 'Machine gun!', 'a machine gun firing on us'],
  troops: ['TROOPS', 'Troops!', 'enemy infantry firing rifles at us'],
};
/** The id of the intercom word for a kind of target. */
export const targetId = (type) => `vo_tgt_${type}`;
for (const [type, [, said, what]] of Object.entries(TARGET_WORDS)) {
  SOUNDS.push({ id: targetId(type), sec: 0.9, voice: true, since: '0.90.0', prompt: `male US Army tank commander over intercom, urgent and clipped, one word: "${said}" (${what}; said straight before its bearing, e.g. "${said} Bearing zero-four-five!", so cut it tight, no breath after)` });
}

// ---- 0.92.0: the wingmen on the platoon radio. Each call is the wingman's callsign ("Sabre Two,")
// then what he's doing ("Contact, armor!" or "Engaging P-C!"), one straight after the other ----
const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six'];
/** The id of a wingman's callsign, from his name ("SABRE 3"), or null. */
export const callsignId = (name) => { const m = /^SABRE ([1-6])$/.exec(name || ''); return m ? `vo_cs_${m[1]}` : null; };
NUMBERS.forEach((n, i) => SOUNDS.push({ id: `vo_cs_${i + 1}`, sec: 0.9, voice: true, radio: true, since: '0.92.0', prompt: `male US Army tank commander on military radio, clipped, just his callsign: "Sabre ${n[0].toUpperCase() + n.slice(1)}," (said straight before his report, e.g. "Sabre ${n}, contact, armor!", so cut it tight, no breath after), radio filter` }));
/** What a wingman calls, by what he's seen: type → [the words on the screen, spotted, engaging]. */
export const WING_WORDS = {
  armor: ['TANK', 'Contact, armor!', 'Engaging armor!'],
  pc: ['PC', 'Contact, P-C!', 'Engaging P-C!'],
  technical: ['TECHNICAL', 'Contact, technical!', 'Engaging technical!'],
  hind: ['HIND', 'Contact, Hind!', 'Engaging Hind!'],
  rpg: ['RPG TEAM', 'Contact, R-P-G team!', 'Engaging R-P-G team!'],
  troops: ['TROOPS', 'Contact, troops!', 'Engaging troops!'],
};
for (const [type, [, spot, eng]] of Object.entries(WING_WORDS)) {
  SOUNDS.push({ id: `vo_wing_spot_${type}`, sec: 1.4, voice: true, radio: true, since: '0.92.0', prompt: `male US Army tank commander on military radio, alert and clipped: "${spot}" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter` });
  SOUNDS.push({ id: `vo_wing_eng_${type}`, sec: 1.4, voice: true, radio: true, since: '0.92.0', prompt: `male US Army tank commander on military radio, firm, his gun about to fire: "${eng}" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter` });
}

// ---- 0.126.0: the platoon's call signs and the new platoon net (callsigns.js, radionet.js). The
// call signs ("Warhorse Three,"), the player's net call ("Warhorse, Warhorse One,") and every line
// in each speaker's voice; the game strings them together. Listed for recording in
// docs/platoon-radio.csv, by speaker ----
for (const [id, v, said, how, sec] of radioSounds()) {
  SOUNDS.push({ id, sec: +sec.toFixed(1), voice: true, radio: true, since: '0.126.0', net: v, prompt: `${VOICES[v]}, on the platoon radio, ${how}: "${said}", radio filter` });
}

// ---- 0.80.0: the commander calling out what's in the way, while the player drives from the
// gunner's seat (drivecalls.js): kind → [the words, how he says it] ----
export const HAZARD_LINES = {
  building: ['Building ahead! Steer clear!', 'sharp warning'],
  wall: ['Wall ahead! Go round it!', 'sharp warning'],
  barrier: ['Tank barrier ahead! Find the gap!', 'urgent'],
  rock: ['Boulder ahead, watch it!', 'quick warning'],
  pole: ['Telephone pole ahead! Mind the wires!', 'quick warning'],
  lamp: ['Street light ahead, mind it!', 'quick warning'],
  deep: ["Deep water ahead! We can't ford that!", 'urgent, alarmed'],
  ford: ['Water ahead, take it slow.', 'calm, steady'],
  ice: ['Ice ahead! It may not hold us!', 'worried, urgent'],
  bridge: ['Bridge ahead, keep her straight.', 'calm, focused'],
  steep: ['Steep bank ahead!', 'quick warning'],
  drop: ['Drop-off ahead! Easy!', 'urgent'],
  mines: ['Mines ahead! Stop!', 'shouting, alarmed'],
  rails: ['Rail line ahead, slow down!', 'firm'],
  vehicle: ['Vehicle ahead, watch it!', 'quick warning'],
  wreck: ['Wreck ahead, go round!', 'firm'],
  people: ['Civilians ahead! Watch the people!', 'urgent, alarmed'],
  troops: ['Our troops ahead! Watch them!', 'urgent'],
  animal: ['Animals ahead, watch them!', 'quick warning'],
  train: ['Train coming! Hold short of the line!', 'shouting, alarmed'],
};
for (const [kind, [words, how]] of Object.entries(HAZARD_LINES)) {
  SOUNDS.push({ id: `vo_hz_${kind}`, sec: 2, voice: true, since: kind === 'pole' ? '0.135.1' : ['lamp', 'troops', 'animal', 'train'].includes(kind) ? '0.135.2' : '0.80.0', prompt: `male US Army tank commander over intercom, ${how}, warning the driver of an obstacle: "${words}"` });
}

/** The driver's words when he can't find a way round and stops the tank (drivecalls.js), by what's
 *  in the way: [words, how they're said]. */
export const BLOCKED_LINES = {
  building: ["Building's in the way and there's no way round. Stopping.", 'firm'],
  wall: ["Wall all the way across, I can't get round it. Stopping.", 'firm'],
  barrier: ["Barriers right across, no gap. Stopping.", 'firm, frustrated'],
  rock: ["Boulders everywhere, no way through. Stopping.", 'firm'],
  pole: ["Poles and wires all round, I can't get past. Stopping.", 'firm'],
  deep: ["Water's too deep and there's no way round. Stopping.", 'firm, careful'],
  drop: ["There's a drop ahead, no way down. Stopping.", 'urgent'],
  mines: ["Mines ahead, I'm not driving into that. Stopping.", 'urgent, alarmed'],
  vehicle: ["Vehicles blocking the way. Stopping.", 'firm'],
  wreck: ["Wreck's blocking us, can't get past. Stopping.", 'firm'],
  people: ["People in the way, I'm not running them down. Stopping.", 'urgent, firm'],
  lamp: ["Street lights all along, no way past. Stopping.", 'firm'],
  troops: ["Our own guys in the way. Stopping.", 'firm'],
  animal: ["Animals all over, I can't get round them. Stopping.", 'firm, patient'],
  train: ["Train coming through. Holding short of the line.", 'firm, alert'],
};
for (const [kind, [words, how]] of Object.entries(BLOCKED_LINES)) {
  SOUNDS.push({ id: `vo_drv_stop_${kind}`, sec: 3, voice: true, since: ['lamp', 'troops', 'animal', 'train'].includes(kind) ? '0.135.2' : '0.135.1', prompt: `male US Army tank driver over intercom, ${how}, stopping the tank because there is no way round an obstacle: "${words}"` });
}

// ---- 0.140.1: the fly-over's narration (flyover.js, narration.js): each mission's brief read
// over the opening flight a sentence at a time, the place and date over the title card. One
// narrator for them all; until a sentence is recorded it is only shown ----
const NARRATOR = 'male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style';
for (const [mission, n] of Object.entries(NARRATION)) {
  const ids = narrationIds(mission);
  // (a quote inside the words in single quotes, so the prompt keeps one pair of double ones)
  const say = (t) => t.replace(/"/g, "'");
  const sec = (t) => Math.max(2, Math.round((t.split(/\s+/).length / 2.6 + 0.6) * 2) / 2);
  if (n.when) SOUNDS.push({ id: ids.when, sec: sec(n.when), voice: true, since: '0.140.1', prompt: `${NARRATOR}, setting the scene, slowly: "${say(n.when)}.", a quiet room` });
  n.story.forEach((t, i) => SOUNDS.push({ id: ids.story[i], sec: sec(t), voice: true, since: '0.140.1', prompt: `${NARRATOR}: "${say(t)}", a quiet room` }));
}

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
