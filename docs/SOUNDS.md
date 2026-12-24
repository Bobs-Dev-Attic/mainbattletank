# Sounds

Every sound in the game is synthesized as a placeholder until a recording replaces it. To replace
one, put a file named after its id in `public/sfx/`: `main_gun.mp3` (or `.ogg`, `.wav`, `.flac`,
`.m4a`). For variety, give several takes as `main_gun_01.mp3`, `main_gun_02.mp3`…: each time the
sound plays, one is picked at random. Rebuild (or restart `npm run dev`) and the game uses them;
the menu says how many of the 1447 sounds are recordings.

Making them in ComfyUI: the prompts below are starting points for a text-to-audio model (Stable
Audio Open, for instance). Tips:
- **Loops** (the turbine, the tracks, the turret drive, the hum, the wind) should be steady, with no
  start or end to them and an even level throughout. The game trims any silence at the ends, evens
  out slow drift and crossfades the end into the start over half a second, but a steadier take
  loops better. It changes the playback rate with speed and load, so record them at a middling pitch.
- **One-shots** should start right on the sound (trim any silence before it).
- **Voices** are optional: the words are shown on screen anyway.
  - **Civilians** (`civ_*`) are people in the street: record them natural, with no radio or
    intercom filter, just the street around them.
  - **The crew and the military** on the radio or the tank's intercom (their prompts say so) want
    that filter on the recording. The exception is the lines marked `radio` in `src/sounds.js`
    (the wingmen's calls and the medevac): the game puts those through a radio itself, so a clean
    take works there too.
- Mono or stereo, any sample rate. Normalise to about -1 dBFS peak; the game sets the levels.

This table is made from `src/sounds.js` by `npm run sounds:doc` (run it again to update the
status column after adding files).

## New and borrowed sounds

Sounds added since the last recording pass, newest first, and what they stand in for until they
have a recording of their own. Where a sound was `borrowed` from a recorded sound, that recording
is still what plays for the old use, but the new weapon only sounds like it until you make this one
(recording it, or giving it a take, is what makes it sound right).

| id | since | stood in for | status |
| --- | --- | --- | --- |
| `vo_brief_nato_border_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_nato_border_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_nato_border_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_nato_border_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_nato_border_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_treeline_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_treeline_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_treeline_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_treeline_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_belt_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_belt_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_belt_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ua_belt_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_dustoff_s5` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_dustoff_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_dustoff_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_dustoff_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_dustoff_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_dustoff_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_patrol_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_patrol_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_patrol_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_patrol_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_patrol_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_refinery_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_refinery_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_refinery_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_refinery_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_refinery_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_rescue_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_rescue_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_rescue_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_rescue_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_rescue_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_convoy_s5` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_convoy_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_convoy_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_convoy_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_convoy_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_sp_convoy_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_blackout_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_blackout_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_blackout_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_blackout_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_raid_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_raid_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_raid_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_raid_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_patrol_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_patrol_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_patrol_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_no_patrol_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_firebase_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_firebase_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_firebase_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_convoy_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_convoy_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_convoy_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_pass_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_pass_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_pass_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_pass_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_hind_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_hind_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_hind_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_hind_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_valley_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_valley_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_af_valley_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_pass_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_pass_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_pass_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge2_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge2_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge2_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_crossing_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_crossing_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_crossing_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_crossing_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_demolition_s5` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_demolition_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_demolition_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_demolition_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_demolition_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_demolition_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_bridge_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_longbow_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_longbow_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_longbow_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_ghost_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_ghost_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_ghost_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_ghost_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_ghost_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_hawg_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_hawg_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_hawg_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_hawg_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_thunder_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_thunder_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_thunder_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_thunder_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_steel_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_steel_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ca_steel_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_village_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_village_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_village_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_convoy_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_convoy_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_convoy_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_convoy_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_convoy_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_checkpoint_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_checkpoint_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_checkpoint_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_yu_checkpoint_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_mile_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_mile_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_mile_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_crash_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_crash_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_market_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_market_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_so_market_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_oilfield_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_oilfield_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_oilfield_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_storm_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_storm_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_storm_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_breach_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_breach_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_ds_breach_when` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_free_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_free_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_defend_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_defend_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_town_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_town_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_town_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_battle_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_battle_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_fires_s4` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_fires_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_fires_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_fires_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_range_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_range_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_range_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_practice_s3` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_practice_s2` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_brief_practice_s1` | 0.140.1 | nothing (silent, the words show on screen) | needs a recording |
| `vo_drv_stop_train` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_animal` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_troops` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_lamp` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_people` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_wreck` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_vehicle` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_mines` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_drop` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_deep` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_pole` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_rock` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_barrier` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_wall` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_drv_stop_building` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_train` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_animal` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_troops` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_people` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_wreck` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_vehicle` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_rails` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_mines` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_drop` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_steep` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_bridge` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_ice` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_ford` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_deep` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_lamp` | 0.135.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_pole` | 0.135.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_rock` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_barrier` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_wall` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hz_building` | 0.80.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_bound` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_slow` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_normal` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_fast` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_tight` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_free` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_objective` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_move` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_hold` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_follow` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_echelon` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_column` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_line` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rp_order_wedge` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_ack_tight` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_ack_free` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_ack_moving` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_ack_hold` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_ack_wilco` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_ack_roger` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_set` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_smoke` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_through` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_damaged` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_rolled` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_bail` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_lost_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_lost_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_lost_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_lost_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_lost_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_any` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_kill_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_any` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_eng_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_dir_rear` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_dir_right_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_dir_left_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_dir_right_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_dir_left_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_dir_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_spot_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_spot_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_spot_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_spot_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_spot_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rc_spot_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_ack_tight` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_ack_free` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_ack_moving` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_ack_hold` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_ack_wilco` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_ack_roger` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_set` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_smoke` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_through` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_damaged` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_rolled` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_bail` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_lost_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_lost_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_lost_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_lost_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_lost_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_any` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_kill_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_any` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_eng_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_dir_rear` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_dir_right_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_dir_left_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_dir_right_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_dir_left_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_dir_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_spot_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_spot_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_spot_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_spot_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_spot_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rb_spot_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_ack_tight` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_ack_free` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_ack_moving` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_ack_hold` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_ack_wilco` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_ack_roger` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_set` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_smoke` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_through` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_damaged` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_rolled` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_bail` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_lost_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_lost_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_lost_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_lost_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_lost_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_any` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_kill_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_any` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_eng_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_dir_rear` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_dir_right_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_dir_left_flank` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_dir_right_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_dir_left_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_dir_front` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_spot_troops` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_spot_rpg` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_spot_hind` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_spot_technical` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_spot_pc` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ra_spot_armor` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_raider_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_raider_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_raider_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_raider_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_raider_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_raider` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_nomad_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_nomad_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_nomad_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_nomad_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_nomad_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_nomad` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_hammer_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_hammer_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_hammer_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_hammer_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_hammer_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_hammer` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_dragoon_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_dragoon_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_dragoon_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_dragoon_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_dragoon_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_dragoon` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_blackjack_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_blackjack_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_blackjack_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_blackjack_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_blackjack_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_blackjack` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_spartan_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_spartan_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_spartan_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_spartan_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_spartan_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_spartan` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_gunslinger_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_gunslinger_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_gunslinger_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_gunslinger_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_gunslinger_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_gunslinger` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_reaper_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_reaper_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_reaper_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_reaper_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_reaper_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_reaper` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_mustang_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_mustang_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_mustang_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_mustang_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_mustang_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_mustang` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_ironhorse_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_ironhorse_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_ironhorse_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_ironhorse_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_ironhorse_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_ironhorse` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_viper_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_viper_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_viper_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_viper_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_viper_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_viper` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_outlaw_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_outlaw_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_outlaw_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_outlaw_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_outlaw_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_outlaw` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_comanche_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_comanche_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_comanche_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_comanche_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_comanche_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_comanche` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_bulldog_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_bulldog_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_bulldog_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_bulldog_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_bulldog_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_bulldog` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_warhorse_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_warhorse_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_warhorse_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_warhorse_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_warhorse_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_warhorse` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_sabre_6` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_sabre_5` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_sabre_4` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_sabre_3` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_sabre_2` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_net_sabre` | 0.126.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_eng_troops` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_spot_troops` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_eng_rpg` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_spot_rpg` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_eng_hind` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_spot_hind` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_eng_technical` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_spot_technical` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_eng_pc` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_spot_pc` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_eng_armor` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_spot_armor` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_6` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_5` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_4` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_3` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_2` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cs_1` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_troops` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_mg` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_rpg` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_hind` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_technical` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_pc` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_tgt_armor` | 0.90.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_355` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_350` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_345` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_340` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_335` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_330` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_325` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_320` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_315` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_310` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_305` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_300` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_295` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_290` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_285` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_280` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_275` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_270` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_265` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_260` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_255` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_250` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_245` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_240` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_235` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_230` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_225` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_220` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_215` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_210` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_205` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_200` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_195` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_190` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_185` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_180` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_175` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_170` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_165` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_160` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_155` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_150` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_145` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_140` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_135` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_130` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_125` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_120` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_115` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_110` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_105` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_100` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_095` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_090` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_085` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_080` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_075` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_070` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_065` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_060` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_055` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_050` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_045` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_040` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_035` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_030` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_025` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_020` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_015` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_010` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_005` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bearing_000` | 0.75.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_f_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_d_m_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_f_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_c_m_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_f_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_b_m_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_f_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_reply_a_m_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_prayer_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_young_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_back_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_e_old_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_sister_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_clinic_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_flour_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_baby_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_wedding_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_water_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_cooking_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_f_children_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_soldiers_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_cousin_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_weather_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_work_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_car_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_football_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_power_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_ar` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_sq` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_bs` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chat_m_market_so` | 0.81.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_elder_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_elder_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_elder_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_elder_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_elder_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_fire_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_fire_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_fire_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_fire_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_fire_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_god_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_god_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_god_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_god_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_god_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_look_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_look_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_look_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_look_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_look_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_angry_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_angry_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_angry_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_angry_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_angry_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_child_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_child_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_child_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_child_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_child_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_help_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_help_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_help_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_help_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_help_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_run_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_run_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_run_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_run_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_run_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_kids_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_kids_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_kids_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_kids_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_kids_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_f_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_f_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_f_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_f_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_f_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_m_ru` | 0.129.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_m_prs` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_m_ps` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_m_pl` | 0.127.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `civ_chatter_m_uk` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_clearaftermist` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_clear` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_blizzard` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_wetsnow` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_snow` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_flurries` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_fog` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_mist` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_sandstorm` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_duststorm` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_thunderstorm` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_downpour` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_rain` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_drizzle` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wx_overcast` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dawn` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_night` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_range_dip` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_range_berm` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_range_hot` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bounding` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crossed` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_convoy_move` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_convoy_halt` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_avlb_lost` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_avlb_in` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_avlb_launch` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_avlb_go` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_support_leaving` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_support_coming` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sappers_down` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sappers_charge` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_minefield` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rails` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_cant_climb` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_rollover` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ice_through` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bridge_fall` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_train_hit` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_enemy_arty` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_flare_shot` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_flank` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_flank` | 0.96.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_wing_smoke` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_smoke_empty` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_smoke` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_roe_friendly_vehicle` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_roe_civ_vehicle` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_roe_livestock` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_roe_friendly` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_roe_civ` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_support_down` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_down` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bail_wing` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bail_own` | 0.89.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `electrocute` | 0.91.0 | nothing | ✅ recorded |
| `arc_buzz` | 0.91.0 | nothing | ✅ recorded |
| `arc_bang` | 0.91.0 | nothing | ✅ recorded |
| `wire_snap` | 0.91.0 | nothing | ✅ recorded |
| `pole_fall` | 0.91.0 | nothing | ✅ recorded |
| `pole_crack` | 0.91.0 | nothing | ✅ recorded |
| `vo_casevac_down` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_casevac_inbound` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_casevac_coming` | 0.92.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vehicle_rollover` | 0.89.0 | `crush` | ✅ recorded |
| `tree_fall` | 0.89.0 | `crush` | ✅ recorded |
| `airframe_hit` | 0.89.0 | `ricochet` | ✅ recorded |
| `blackhawk_rotor` | 0.89.0 | `heli_rotor` | ✅ recorded |
| `grenade_blast` | 0.89.0 | `explosion_small` | ✅ recorded |
| `vo_check_fire_pow` | 0.76.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_enemy_surrender` | 0.76.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_enemy_surrender_vehicle` | 0.76.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_enemy_pulling_back` | 0.76.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_enemy_breaking` | 0.76.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_enemy_wavering` | 0.76.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_avlb_coming` | 0.75.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `bridge_clank` | 0.75.0 | nothing | ✅ recorded |
| `avlb_launch` | 0.75.0 | nothing | ✅ recorded |
| `demolition` | 0.74.0 | `explosion_big` | ✅ recorded |
| `fuse_hiss` | 0.74.0 | nothing | ✅ recorded |
| `vo_charge_set` | 0.74.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sappers` | 0.74.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `moped_horn` | 0.72.4 | nothing | ✅ recorded |
| `moped_pass` | 0.72.4 | nothing | ✅ recorded |
| `bike_bell` | 0.72.4 | nothing | ✅ recorded |
| `market_chatter` | 0.72.4 | nothing | ✅ recorded |
| `stall_crush` | 0.72.4 | `crush` | ✅ recorded |
| `plank_break` | 0.72.4 | `crush` | ✅ recorded |
| `rope_snap` | 0.72.4 | nothing | ✅ recorded |
| `metal_crunch` | 0.72.4 | `impact_ground` | ✅ recorded |
| `big_splash` | 0.72.4 | `water_splash` | ✅ recorded |
| `bridge_fall` | 0.72.4 | `collapse` | ✅ recorded |
| `bridge_creak` | 0.72.4 | nothing | ✅ recorded |
| `vo_crew_ice_cracking` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_morale_broken` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_morale_low` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_repairs_done` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_turret_ok` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_track_back` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_under_fire` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_stop_first` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_crew_on_it` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_engine_back` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_engine_frozen` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_engine_overheated` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_engine_warn_cold` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_engine_warn_hot` | 0.38.1 | nothing (silent, the words show on screen) | ✅ recorded |
| `dust_devil` | 0.38.1 | nothing | ✅ recorded |
| `barrier_hit` | 0.38.1 | `crush` | ✅ recorded |
| `repair_work` | 0.38.1 | nothing | ✅ recorded |
| `vo_resupply_part` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_done` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_abort` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_stow` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_go` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_full` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_low` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_nodz` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_wait` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_release` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_final` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_eta` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_resupply_request` | 0.123.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `hatch_close` | 0.123.0 | nothing | ✅ recorded |
| `shell_stow` | 0.123.0 | nothing | ✅ recorded |
| `ammo_crate` | 0.123.0 | nothing | ✅ recorded |
| `sling_release` | 0.123.0 | nothing | ✅ recorded |
| `winch` | 0.123.0 | nothing | ✅ recorded |
| `chinook_rotor` | 0.123.0 | nothing | ✅ recorded |
| `pallet_thud` | 0.124.0 | nothing | ✅ recorded |
| `crate_toss` | 0.124.0 | nothing | ✅ recorded |
| `rack_latch` | 0.124.0 | nothing | ✅ recorded |
| `bustle_shut` | 0.124.0 | nothing | ✅ recorded |
| `bustle_open` | 0.124.0 | nothing | ✅ recorded |
| `hull_climb` | 0.124.0 | nothing | ✅ recorded |
| `loader_grunt` | 0.124.0 | nothing | ✅ recorded |
| `shell_tube` | 0.124.0 | nothing | ✅ recorded |
| `crate_latch` | 0.124.0 | nothing | ✅ recorded |
| `vulture_squabble` | 0.124.0 | nothing | ✅ recorded |
| `vulture_whoosh` | 0.124.0 | nothing | ✅ recorded |
| `vulture_grunt` | 0.124.0 | nothing | ✅ recorded |
| `vulture_land` | 0.124.0 | nothing | ✅ recorded |
| `vulture_takeoff` | 0.124.0 | nothing | ✅ recorded |
| `crow_peck` | 0.124.0 | nothing | ✅ recorded |
| `crow_squabble` | 0.124.0 | nothing | ✅ recorded |
| `crow_flock` | 0.124.0 | nothing | ✅ recorded |
| `crow_alarm` | 0.124.0 | nothing | ✅ recorded |
| `pigeon_flush` | 0.134.0 | nothing | ✅ recorded |
| `gull_cry` | 0.134.0 | nothing | ✅ recorded |
| `bulbul_song` | 0.134.0 | nothing | ✅ recorded |
| `sparrow_chatter` | 0.134.0 | nothing | ✅ recorded |
| `pigeon_coo` | 0.134.0 | nothing | ✅ recorded |
| `dove_coo` | 0.134.0 | nothing | ✅ recorded |
| `partridge_call` | 0.134.0 | nothing | ✅ recorded |
| `lark_song` | 0.134.0 | nothing | ✅ recorded |
| `woodpecker_drum` | 0.134.0 | nothing | ✅ recorded |
| `cuckoo_call` | 0.134.0 | nothing | ✅ recorded |
| `blackbird_song` | 0.134.0 | nothing | ✅ recorded |
| `dawn_chorus` | 0.134.0 | nothing | ✅ recorded |
| `crowd_grief` | 0.133.0 | nothing | ✅ recorded |
| `crowd_jeer` | 0.133.0 | nothing | ✅ recorded |
| `crowd_chant` | 0.133.0 | nothing | ✅ recorded |
| `crowd_roar` | 0.133.0 | nothing | ✅ recorded |
| `cat_dying` | 0.133.0 | nothing | ✅ recorded |
| `cat_hiss` | 0.133.0 | nothing | ✅ recorded |
| `cat_yowl` | 0.133.0 | nothing | ✅ recorded |
| `cat_mew` | 0.133.0 | nothing | ✅ recorded |
| `cat_meow` | 0.133.0 | nothing | ✅ recorded |
| `chicken_dying` | 0.132.0 | nothing | ✅ recorded |
| `chicken_squawk` | 0.132.0 | nothing | ✅ recorded |
| `chicken_alert` | 0.132.0 | nothing | ✅ recorded |
| `rooster_crow` | 0.132.0 | nothing | ✅ recorded |
| `chicken_bawk` | 0.132.0 | nothing | ✅ recorded |
| `chicken_cluck` | 0.132.0 | nothing | ✅ recorded |
| `dog_dying` | 0.132.0 | nothing | ✅ recorded |
| `dog_chase` | 0.132.0 | nothing | ✅ recorded |
| `dog_snarl` | 0.132.0 | nothing | ✅ recorded |
| `dog_gnaw` | 0.132.0 | nothing | ✅ recorded |
| `donkey_dying` | 0.131.0 | nothing | ✅ recorded |
| `donkey_alarm` | 0.131.0 | nothing | ✅ recorded |
| `donkey_snort` | 0.131.0 | nothing | ✅ recorded |
| `donkey_grunt` | 0.131.0 | nothing | ✅ recorded |
| `donkey_bray` | 0.131.0 | nothing | ✅ recorded |
| `cow_dying` | 0.131.0 | nothing | ✅ recorded |
| `cow_bellow` | 0.131.0 | nothing | ✅ recorded |
| `cow_snort` | 0.131.0 | nothing | ✅ recorded |
| `cow_chew` | 0.131.0 | nothing | ✅ recorded |
| `cow_low` | 0.131.0 | nothing | ✅ recorded |
| `cow_calf` | 0.131.0 | nothing | ✅ recorded |
| `sheep_dying` | 0.130.0 | nothing | ✅ recorded |
| `sheep_alarm` | 0.130.0 | nothing | ✅ recorded |
| `sheep_stamp` | 0.130.0 | nothing | ✅ recorded |
| `sheep_flock` | 0.130.0 | nothing | ✅ recorded |
| `sheep_lamb` | 0.130.0 | nothing | ✅ recorded |
| `goat_dying` | 0.130.0 | nothing | ✅ recorded |
| `goat_scream` | 0.130.0 | nothing | ✅ recorded |
| `goat_snort` | 0.130.0 | nothing | ✅ recorded |
| `goat_kid` | 0.130.0 | nothing | ✅ recorded |
| `camel_run` | 0.125.0 | nothing | ✅ recorded |
| `camel_bellow` | 0.125.0 | nothing | ✅ recorded |
| `camel_snort` | 0.125.0 | nothing | ✅ recorded |
| `camel_chew` | 0.125.0 | nothing | ✅ recorded |
| `camel_grumble` | 0.125.0 | nothing | ✅ recorded |
| `horse_dying` | 0.125.0 | nothing | ✅ recorded |
| `horse_scream` | 0.125.0 | nothing | ✅ recorded |
| `horse_harness` | 0.125.0 | nothing | ✅ recorded |
| `horse_blow` | 0.125.0 | nothing | ✅ recorded |
| `horse_nicker` | 0.125.0 | nothing | ✅ recorded |
| `horse_neigh` | 0.125.0 | nothing | ✅ recorded |
| `owl_screech` | 0.121.0 | nothing | ✅ recorded |
| `eagle_owl_hoot` | 0.121.0 | nothing | ✅ recorded |
| `owl_hoot` | 0.121.0 | nothing | ✅ recorded |
| `bat_squeak` | 0.121.0 | nothing | ✅ recorded |
| `bat_flutter` | 0.121.0 | nothing | ✅ recorded |
| `scorpion_scuttle` | 0.120.0 | nothing | ✅ recorded |
| `scorpion_hiss` | 0.120.0 | nothing | ✅ recorded |
| `gecko_chirp` | 0.120.0 | nothing | ✅ recorded |
| `lizard_hiss` | 0.120.0 | nothing | ✅ recorded |
| `lizard_scurry` | 0.120.0 | nothing | ✅ recorded |
| `snake_slither` | 0.119.0 | nothing | ✅ recorded |
| `viper_rasp` | 0.119.0 | nothing | ✅ recorded |
| `snake_hiss` | 0.119.0 | nothing | ✅ recorded |
| `frog_plop` | 0.119.0 | nothing | ✅ recorded |
| `frogs` | 0.119.0 | nothing | ✅ recorded |
| `raptor_stoop` | 0.118.0 | nothing | ✅ recorded |
| `kite_call` | 0.118.0 | nothing | ✅ recorded |
| `falcon_cry` | 0.118.0 | nothing | ✅ recorded |
| `eagle_cry` | 0.118.0 | nothing | ✅ recorded |
| `buzzard_mew` | 0.118.0 | nothing | ✅ recorded |
| `insect_flyby` | 0.118.0 | nothing | ✅ recorded |
| `meadow_insects` | 0.118.0 | nothing | ✅ recorded |
| `cicadas` | 0.118.0 | nothing | ✅ recorded |
| `crickets` | 0.118.0 | nothing | ✅ recorded |
| `bird_alarm` | 0.117.0 | nothing | ✅ recorded |
| `boar_squeal` | 0.117.0 | nothing | ✅ recorded |
| `stock_bell` | 0.117.0 | nothing | ✅ recorded |
| `herd_hooves` | 0.117.0 | nothing | ✅ recorded |
| `dog_pack` | 0.117.0 | nothing | ✅ recorded |
| `dog_howl` | 0.117.0 | nothing | ✅ recorded |
| `dog_whine` | 0.117.0 | nothing | ✅ recorded |
| `dog_growl` | 0.117.0 | nothing | ✅ recorded |
| `kit_rattle` | 0.116.0 | nothing | ✅ recorded |
| `crawl_rustle` | 0.116.0 | nothing | ✅ recorded |
| `step_floor` | 0.116.0 | nothing | ✅ recorded |
| `step_water` | 0.116.0 | nothing | ✅ recorded |
| `step_snow` | 0.116.0 | nothing | ✅ recorded |
| `step_mud` | 0.116.0 | nothing | ✅ recorded |
| `step_gravel` | 0.116.0 | nothing | ✅ recorded |
| `step_sand` | 0.116.0 | nothing | ✅ recorded |
| `step_dirt` | 0.116.0 | nothing | ✅ recorded |
| `step_hard` | 0.116.0 | nothing | ✅ recorded |
| `bike_freewheel` | 0.115.1 | nothing | ✅ recorded |
| `bike_chain` | 0.115.1 | nothing | ✅ recorded |
| `spotter_plane` | 0.115.0 | nothing | ✅ recorded |
| `drone_buzz` | 0.115.0 | nothing | ✅ recorded |
| `cart_creak` | 0.115.0 | nothing | ✅ recorded |
| `horse_snort` | 0.115.0 | nothing | ✅ recorded |
| `horse_idle` | 0.115.0 | nothing | ✅ recorded |
| `hooves` | 0.115.0 | nothing | ✅ recorded |
| `light_tracks` | 0.114.0 | nothing | ✅ recorded |
| `heavy_tracks` | 0.114.0 | nothing | ✅ recorded |
| `track_skid` | 0.114.0 | nothing | ✅ recorded |
| `track_slack` | 0.114.0 | nothing | ✅ recorded |
| `track_loose` | 0.114.0 | nothing | ✅ recorded |
| `tracks_pivot` | 0.114.0 | nothing | ✅ recorded |
| `tracks_soft` | 0.114.0 | nothing | ✅ recorded |
| `tracks_hard` | 0.114.0 | nothing | ✅ recorded |
| `tracks_fast` | 0.114.0 | nothing | ✅ recorded |
| `tracks_crawl` | 0.114.0 | nothing | ✅ recorded |
| `f117_engine` | 0.111.0 | nothing | ✅ recorded |
| `a10_engine_power` | 0.111.0 | nothing | ✅ recorded |
| `a10_engine` | 0.111.0 | nothing | ✅ recorded |
| `blackhawk_spool_down` | 0.110.0 | nothing | ✅ recorded |
| `blackhawk_spool_up` | 0.110.0 | nothing | ✅ recorded |
| `blackhawk_turbine_load` | 0.110.0 | nothing | ✅ recorded |
| `blackhawk_turbine` | 0.110.0 | nothing | ✅ recorded |
| `apache_turbine_load` | 0.110.0 | nothing | ✅ recorded |
| `apache_turbine` | 0.110.0 | nothing | ✅ recorded |
| `hind_turbine_load` | 0.110.0 | nothing | ✅ recorded |
| `hind_turbine` | 0.110.0 | nothing | ✅ recorded |
| `moto_rev` | 0.109.1 | nothing | ✅ recorded |
| `moto_drive` | 0.109.1 | nothing | ✅ recorded |
| `moto_idle` | 0.109.1 | nothing | ✅ recorded |
| `truck_air_brake` | 0.109.0 | nothing | ✅ recorded |
| `truck_diesel_rev` | 0.109.0 | nothing | ✅ recorded |
| `truck_diesel_drive` | 0.109.0 | nothing | ✅ recorded |
| `truck_diesel_idle` | 0.109.0 | nothing | ✅ recorded |
| `humvee_rev` | 0.109.0 | nothing | ✅ recorded |
| `humvee_drive` | 0.109.0 | nothing | ✅ recorded |
| `humvee_idle` | 0.109.0 | nothing | ✅ recorded |
| `technical_rev` | 0.109.0 | nothing | ✅ recorded |
| `technical_drive` | 0.109.0 | nothing | ✅ recorded |
| `technical_idle` | 0.109.0 | nothing | ✅ recorded |
| `enemy_diesel_rev` | 0.108.0 | nothing | ✅ recorded |
| `enemy_diesel_drive` | 0.108.0 | nothing | ✅ recorded |
| `enemy_diesel_idle` | 0.108.0 | nothing | ✅ recorded |
| `ally_turbine_spool` | 0.108.0 | nothing | ✅ recorded |
| `ally_turbine_drive` | 0.108.0 | nothing | ✅ recorded |
| `ally_turbine_idle` | 0.108.0 | nothing | ✅ recorded |
| `engine_start_cold` | 0.107.0 | nothing | ✅ recorded |
| `turbine_surge` | 0.107.0 | nothing | ✅ recorded |
| `turbine_strain` | 0.107.0 | nothing | ✅ recorded |
| `turbine_wrecked` | 0.107.0 | nothing | ✅ recorded |
| `turbine_rough` | 0.107.0 | nothing | ✅ recorded |
| `transmission_shift` | 0.107.0 | nothing | ✅ recorded |
| `turbine_spool_down` | 0.107.0 | nothing | ✅ recorded |
| `turbine_spool_up` | 0.107.0 | nothing | ✅ recorded |
| `engine_stall` | 0.38.1 | nothing | ✅ recorded |
| `train_derail` | 0.93.0 | nothing | ✅ recorded |
| `bucket_splash` | 0.95.0 | nothing | ✅ recorded |
| `building_fire` | 0.95.0 | nothing | ✅ recorded |
| `train_pass` | 0.40.0 | nothing | ✅ recorded |
| `train_horn` | 0.40.0 | nothing | ✅ recorded |
| `part_break` | 0.41.0 | `ricochet` | ✅ recorded |
| `cookoff_pop` | 0.98.0 | nothing | ✅ recorded |
| `vo_nato_relief` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_nato_last` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_nato_more` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_nato_contact` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_tree_last` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_tree_more` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_tree_contact` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_counter_contact` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_counter` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_crossroads` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_ua_belt_through` | 0.106.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_traverse_blocked` | 0.104.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hold_traverse` | 0.104.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bustle_hit` | 0.102.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_watch_gun` | 0.102.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_gun_struck` | 0.102.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `turret_strike` | 0.102.0 | `barrier_hit` | ✅ recorded |
| `killcam_impact` | 0.100.2 | nothing | ✅ recorded |
| `killcam_rewind` | 0.100.2 | nothing | ✅ recorded |
| `vo_dustoff_lift` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_fire` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_land` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_final` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_inbound` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_aa` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_contact` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_eta` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_dustoff_down` | 0.88.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `crew_help` | 0.87.0 | nothing | ✅ recorded |
| `crew_medic` | 0.87.0 | nothing | ✅ recorded |
| `crew_shout` | 0.87.0 | nothing | ✅ recorded |
| `hatch_open` | 0.87.0 | `part_break` | ✅ recorded |
| `thunder_distant` | 0.86.1 | `thunder_roll` | ✅ recorded |
| `wind_gust` | 0.86.1 | `wind` | ✅ recorded |
| `thunder_roll` | 0.27.0 | `wind` | ✅ recorded |
| `ice_crack` | 0.37.0 | `crush` | ✅ recorded |
| `thunder_crack` | 0.27.0 | `explosion_big` | ✅ recorded |
| `rain` | 0.27.0 | `wind` | ✅ recorded |
| `vo_af_contact` | 0.25.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_man_down` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_patrol_contact` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_second` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_west` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_counter` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_alert` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_tank_another` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_tank_hit` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_out` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_boarding` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_rolling` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_converging` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_ambush` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_cutting` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_armour_ahead` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_more` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_sp_technicals` | 0.83.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hind_missile` | 0.25.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hind_down` | 0.25.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_hind_inbound` | 0.25.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `missile_warning` | 0.25.0 | nothing | ✅ recorded |
| `hind_crash` | 0.25.0 | `explosion_big` | ✅ recorded |
| `hind_rockets` | 0.25.0 | `rpg_launch` | ✅ recorded |
| `hind_rotor` | 0.25.0 | `heli_rotor` | ✅ recorded |
| `vo_pass_more` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_pass_contact` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bridge_held` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bridge_more` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_bridge_contact` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_mlrs_ready` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_mlrs_wait` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_mlrs_shot` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_mlrs_ack` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_mlrs_request` | 0.24.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `bomb_blast` | 0.24.0 | `explosion_big` | ✅ recorded |
| `m230_shot` | 0.24.0 | `autocannon` | ✅ recorded |
| `zu23_shot` | 0.24.0 | `autocannon` | ✅ recorded |
| `atgm_launch` | 0.24.0 | `rpg_launch` | ✅ recorded |
| `mlrs_launch` | 0.24.0 | `rpg_launch` | ✅ recorded |
| `vo_wing_through` | 0.82.2 | nothing (silent, the words show on screen) | ✅ recorded |
| `vo_driver_around` | 0.135.0 | nothing (silent, the words show on screen) | ✅ recorded |
| `cow_moo` | 0.55.0 | nothing | ✅ recorded |
| `smoke_launch` | 0.61.0 | nothing | ✅ recorded |
| `flare_pop` | 0.50.0 | nothing | ✅ recorded |
| `flare_launch` | 0.50.0 | nothing | ✅ recorded |
| `camel_groan` | 0.48.0 | nothing | ✅ recorded |
| `sheep_bleat` | 0.48.0 | nothing | ✅ recorded |
| `goat_bleat` | 0.48.0 | nothing | ✅ recorded |
| `squirrel_chatter` | 0.44.0 | nothing | ✅ recorded |
| `bird_song` | 0.44.0 | nothing | ✅ recorded |

## All sounds

| id | kind | length | status | prompt |
| --- | --- | --- | --- | --- |
| `engine_start` | one-shot | 6 s | ✅ engine_start_01.mp3, engine_start_02.mp3, engine_start_03.mp3, engine_start_04.mp3, engine_start_05.mp3 | M1 Abrams AGT1500 gas turbine engine starting up, rising jet turbine whine spooling up, starter motor, then settling to idle, outdoors, close |
| `turbine_idle` | loop | 8 s | ✅ turbine_idle_01.mp3, turbine_idle_02.mp3, turbine_idle_03.mp3, turbine_idle_04.mp3, turbine_idle_05.mp3 | M1 Abrams tank gas turbine idling, steady high-pitched jet whine over a low rumble, stationary, outdoors, close, seamless loop |
| `turbine_drive` | loop | 8 s | ✅ turbine_drive_01.mp3, turbine_drive_02.mp3, turbine_drive_03.mp3, turbine_drive_04.mp3, turbine_drive_05.mp3 | M1 Abrams tank gas turbine under heavy load while driving, loud rising jet whine and deep roar, exhaust blast, close, seamless loop |
| `tracks` | loop | 6 s | ✅ tracks_01.mp3, tracks_02.mp3, tracks_03.mp3, tracks_04.mp3, tracks_05.mp3 | heavy steel tank tracks clanking and squealing at moderate speed, rhythmic track links over drive sprocket, gravel and dirt, no engine, seamless loop |
| `turret_traverse` | loop | 4 s | ✅ turret_traverse_01.mp3, turret_traverse_02.mp3, turret_traverse_03.mp3, turret_traverse_04.mp3, turret_traverse_05.mp3 | tank turret traversing, electric hydraulic drive whine, servo motor hum, steady, interior, seamless loop |
| `interior_hum` | loop | 8 s | ✅ interior_hum_01.mp3, interior_hum_02.mp3, interior_hum_03.mp3, interior_hum_04.mp3, interior_hum_05.mp3 | inside a tank crew compartment, electronics hum, ventilation fans, muffled engine rumble through the hull, seamless loop |
| `wind` | loop | 8 s | ✅ wind_01.mp3, wind_02.mp3, wind_03.mp3, wind_04.mp3, wind_05.mp3 | desert wind blowing past an open tank hatch, gusts, sand hiss, seamless loop |
| `main_gun` | one-shot | 4 s | ✅ main_gun_01.mp3, main_gun_02.mp3, main_gun_03.mp3, main_gun_04.mp3, main_gun_05.mp3, main_gun_06.mp3, main_gun_07.mp3, main_gun_08.mp3, main_gun_09.mp3, main_gun_10.mp3 | 120mm tank cannon firing, enormous sharp blast and concussion, deep boom with long rolling echo across open desert, close |
| `main_gun_interior` | one-shot | 3 s | ✅ main_gun_interior_01.mp3, main_gun_interior_02.mp3, main_gun_interior_03.mp3, main_gun_interior_04.mp3, main_gun_interior_05.mp3, main_gun_interior_06.mp3, main_gun_interior_07.mp3, main_gun_interior_08.mp3 | tank main gun firing heard from inside the turret, heavy muffled thump, recoil clank of the breech, rattling equipment |
| `main_gun_distant` | one-shot | 4 s | ✅ main_gun_distant_01.mp3, main_gun_distant_02.mp3, main_gun_distant_03.mp3, main_gun_distant_04.mp3, main_gun_distant_05.mp3 | distant tank cannon shot across a desert valley, deep boom with long echo, far away |
| `breech_open` | one-shot | 1 s | ✅ breech_open_01.mp3, breech_open_02.mp3, breech_open_03.mp3, breech_open_04.mp3, breech_open_05.mp3, breech_open_06.mp3, breech_open_07.mp3, breech_open_08.mp3, breech_open_09.mp3, breech_open_10.mp3, breech_open_11.mp3, breech_open_12.mp3 | tank gun breech block dropping open, heavy steel clank, spent cartridge stub ejecting onto metal floor |
| `load` | one-shot | 2.5 s | ✅ load_01.mp3, load_02.mp3, load_03.mp3, load_04.mp3, load_05.mp3 | tank loader ramming a 120mm round into the breech, heavy metal slide, breech block slamming shut with a loud clack |
| `m2_shot` | one-shot | 0.6 s | ✅ m2_shot_01.mp3, m2_shot_02.mp3, m2_shot_03.mp3, m2_shot_04.mp3, m2_shot_05.mp3, m2_shot_06.mp3, m2_shot_07.mp3, m2_shot_08.mp3, m2_shot_09.mp3 | single shot of a .50 caliber M2 heavy machine gun, deep powerful bang, outdoors, close |
| `m2_burst` | one-shot | 1.4 s | ✅ m2_burst_01.mp3, m2_burst_02.mp3, m2_burst_03.mp3, m2_burst_04.mp3, m2_burst_05.mp3, m2_burst_06.mp3 | short burst of .50 caliber M2 heavy machine gun fire, 3 to 6 deep heavy rounds, with long echo, outdoors, close (chained while the commander's CROWS gun fires) |
| `m240_shot` | one-shot | 0.4 s | ✅ m240_shot_01.mp3, m240_shot_02.mp3, m240_shot_03.mp3, m240_shot_04.mp3, m240_shot_05.mp3, m240_shot_06.mp3, m240_shot_07.mp3, m240_shot_08.mp3, m240_shot_09.mp3, m240_shot_10.mp3, m240_shot_11.mp3, m240_shot_12.mp3 | single shot of a 7.62mm M240 machine gun, sharp crack, outdoors, close |
| `m240_burst` | one-shot | 1.2 s | ✅ m240_burst_01.mp3, m240_burst_02.mp3, m240_burst_03.mp3, m240_burst_04.mp3, m240_burst_05.mp3 | short burst of 7.62mm M240 machine gun fire, 6 to 10 rounds, with echo tail, outdoors, close (chained while the trigger is held: the coax and the loader's gun) |
| `brass` | one-shot | 1.5 s | ✅ brass_01.mp3, brass_02.mp3, brass_03.mp3, brass_04.mp3, brass_05.mp3, brass_06.mp3, brass_07.mp3, brass_08.mp3, brass_09.mp3, brass_10.mp3 | spent brass shell casings and links tinkling onto a steel tank roof |
| `enemy_cannon` | one-shot | 3 s | ✅ enemy_cannon_01.mp3, enemy_cannon_02.mp3, enemy_cannon_03.mp3, enemy_cannon_04.mp3, enemy_cannon_05.mp3, enemy_cannon_06.mp3, enemy_cannon_07.mp3, enemy_cannon_08.mp3 | 125mm tank cannon firing at medium distance, heavy boom, echo across open terrain |
| `autocannon` | one-shot | 0.6 s | ✅ autocannon_01.mp3, autocannon_02.mp3, autocannon_03.mp3, autocannon_04.mp3, autocannon_05.mp3, autocannon_06.mp3, autocannon_07.mp3, autocannon_08.mp3, autocannon_09.mp3, autocannon_10.mp3 | single shot of a 30mm autocannon at medium distance, punchy thud |
| `enemy_mg` | one-shot | 0.4 s | ✅ enemy_mg_01.mp3, enemy_mg_02.mp3, enemy_mg_03.mp3, enemy_mg_04.mp3, enemy_mg_05.mp3, enemy_mg_06.mp3, enemy_mg_07.mp3, enemy_mg_08.mp3, enemy_mg_09.mp3, enemy_mg_10.mp3, enemy_mg_11.mp3, enemy_mg_12.mp3, enemy_mg_13.mp3, enemy_mg_14.mp3, enemy_mg_15.mp3, enemy_mg_16.mp3 | single shot of a heavy machine gun at a distance, dull crack |
| `rifle` | one-shot | 0.4 s | ✅ rifle_01.mp3, rifle_02.mp3, rifle_03.mp3, rifle_04.mp3, rifle_05.mp3, rifle_06.mp3, rifle_07.mp3, rifle_08.mp3, rifle_09.mp3, rifle_10.mp3, rifle_11.mp3, rifle_12.mp3, rifle_13.mp3, rifle_14.mp3, rifle_15.mp3 | single assault rifle shot at a distance, sharp crack |
| `rpg_launch` | one-shot | 2 s | ✅ rpg_launch_01.mp3, rpg_launch_02.mp3, rpg_launch_03.mp3, rpg_launch_04.mp3, rpg_launch_05.mp3 | RPG rocket launch, pop then rocket motor whoosh flying away, outdoors |
| `explosion_big` | one-shot | 5 s | ✅ explosion_big_01.mp3, explosion_big_02.mp3, explosion_big_03.mp3, explosion_big_04.mp3, explosion_big_05.mp3 | huge explosion of an armoured vehicle, ammunition cook-off, deep blast, metal debris falling, fire crackling, close |
| `explosion_small` | one-shot | 3 s | ✅ explosion_small_01.mp3, explosion_small_02.mp3, explosion_small_03.mp3, explosion_small_04.mp3, explosion_small_05.mp3 | high explosive tank shell impact explosion in desert sand, sharp blast, dirt and debris falling |
| `impact_ground` | one-shot | 1.5 s | ✅ impact_ground_01.mp3, impact_ground_02.mp3, impact_ground_03.mp3, impact_ground_04.mp3, impact_ground_05.mp3 | kinetic tank round hitting sand and rock, heavy thud, dirt spray |
| `hit_armor` | one-shot | 2 s | ✅ hit_armor_01.mp3, hit_armor_02.mp3, hit_armor_03.mp3, hit_armor_04.mp3, hit_armor_05.mp3 | tank shell striking thick steel armour, enormous metallic clang and ring, heard from inside the tank |
| `ricochet` | one-shot | 1.5 s | ✅ ricochet_01.mp3, ricochet_02.mp3, ricochet_03.mp3, ricochet_04.mp3, ricochet_05.mp3 | tank round ricocheting off sloped armour, loud metallic ping and whine flying away |
| `bullet_ricochet` | one-shot | 0.8 s | ✅ bullet_ricochet_01.mp3, bullet_ricochet_02.mp3, bullet_ricochet_03.mp3, bullet_ricochet_04.mp3, bullet_ricochet_05.mp3 | single bullet ricochet off rock, sharp ping then a falling whine zipping away, outdoors, close |
| `body_hit` | one-shot | 0.4 s | ✅ body_hit_01.mp3, body_hit_02.mp3, body_hit_03.mp3, body_hit_04.mp3, body_hit_05.mp3, body_hit_06.mp3, body_hit_07.mp3, body_hit_08.mp3, body_hit_09.mp3 | bullet striking a human body, dull heavy thwack through cloth and gear, short, close, no voice |
| `body_fall` | one-shot | 1 s | ✅ body_fall_01.mp3, body_fall_02.mp3, body_fall_03.mp3, body_fall_04.mp3, body_fall_05.mp3 | soldier collapsing onto sand and gravel, heavy body thud, rifle and equipment rattling, short, close, no voice |
| `bullet_ping` | one-shot | 0.5 s | ✅ bullet_ping_01.mp3, bullet_ping_02.mp3, bullet_ping_03.mp3, bullet_ping_04.mp3, bullet_ping_05.mp3, bullet_ping_06.mp3, bullet_ping_07.mp3, bullet_ping_08.mp3, bullet_ping_09.mp3, bullet_ping_10.mp3, bullet_ping_11.mp3, bullet_ping_12.mp3, bullet_ping_13.mp3, bullet_ping_14.mp3, bullet_ping_15.mp3, bullet_ping_16.mp3 | bullets hitting steel armour plate, sharp metallic pings and sparks |
| `round_pass` | one-shot | 1 s | ✅ round_pass_01.mp3, round_pass_02.mp3, round_pass_03.mp3, round_pass_04.mp3, round_pass_05.mp3 | supersonic tank round passing close overhead, sharp crack and whoosh |
| `brick_debris` | one-shot | 1.5 s | ✅ brick_debris_01.mp3, brick_debris_02.mp3, brick_debris_03.mp3, brick_debris_04.mp3, brick_debris_05.mp3 | brick wall bursting apart, bricks and chunks of masonry tumbling and clattering onto the ground, dust, close |
| `rock_clank` | one-shot | 0.8 s | ✅ rock_clank_01.mp3, rock_clank_02.mp3, rock_clank_03.mp3, rock_clank_04.mp3, rock_clank_05.mp3 | a thrown stone hitting the steel armour of a tank, sharp hollow clank then the stone clattering off, outdoors, close |
| `bottle_smash` | one-shot | 1 s | ✅ bottle_smash_01.mp3, bottle_smash_02.mp3, bottle_smash_03.mp3, bottle_smash_04.mp3, bottle_smash_05.mp3 | a thrown glass bottle smashing against steel, bright crash and shards tinkling down, outdoors, close |
| `water_splash` | one-shot | 1.2 s | ✅ water_splash_01.mp3, water_splash_02.mp3, water_splash_03.mp3, water_splash_04.mp3, water_splash_05.mp3 | heavy tank tracks churning through a shallow muddy river, water splashing and sloshing, mud sucking, outdoors |
| `rock_clatter` | one-shot | 0.6 s | ✅ rock_clatter_01.mp3, rock_clatter_02.mp3, rock_clatter_03.mp3, rock_clatter_04.mp3, rock_clatter_05.mp3 | a thrown stone landing on hard dusty ground and bouncing, small dry clatter, outdoors |
| `throw_whoosh` | one-shot | 0.4 s | ✅ throw_whoosh_01.mp3, throw_whoosh_02.mp3, throw_whoosh_03.mp3, throw_whoosh_04.mp3, throw_whoosh_05.mp3 | a stone thrown hard by hand, short swish of the arm and the stone whirring away, close |
| `glass_break` | one-shot | 1.2 s | ✅ glass_break_01.mp3, glass_break_02.mp3, glass_break_03.mp3, glass_break_04.mp3, glass_break_05.mp3 | window pane shattering, sharp crash of breaking glass then shards tinkling onto a hard floor, close, outdoors |
| `shell_incoming` | one-shot | 1.4 s | ✅ shell_incoming_01.mp3, shell_incoming_02.mp3, shell_incoming_03.mp3, shell_incoming_04.mp3, shell_incoming_05.mp3 | artillery shell incoming, falling whistle rising in pitch and loudness, ends abruptly just before impact, outdoors, no explosion |
| `gau8` | one-shot | 3 s | ✅ gau8_01.mp3, gau8_02.mp3, gau8_03.mp3, gau8_04.mp3, gau8_05.mp3, gau8_06.mp3, gau8_07.mp3, gau8_08.mp3, gau8_09.mp3, gau8_10.mp3, gau8_11.mp3, gau8_12.mp3 | A-10 Warthog GAU-8 Avenger 30mm rotary cannon firing a two second burst, a deep continuous tearing BRRRT, heard from a distance on the ground, with echo rolling across hills |
| `heli_rotor` | one-shot | 4 s | ✅ heli_rotor_01.mp3, heli_rotor_02.mp3, heli_rotor_03.mp3, heli_rotor_04.mp3, heli_rotor_05.mp3, heli_rotor_06.mp3 | AH-64 Apache attack helicopter hovering at a distance, deep rhythmic rotor blade thump and turbine whine, steady, outdoors, no doppler |
| `jet_pass` | one-shot | 8 s | ✅ jet_pass_01.mp3, jet_pass_02.mp3, jet_pass_03.mp3, jet_pass_04.mp3, jet_pass_05.mp3 | A-10 Warthog jet low pass overhead, rising turbofan whine and roar, doppler shift as it passes, fading away, outdoors, desert |
| `collapse` | one-shot | 4 s | ✅ collapse_01.mp3, collapse_02.mp3, collapse_03.mp3, collapse_04.mp3, collapse_05.mp3 | mud brick building collapsing, rubble crumbling, dust, wooden beams breaking |
| `crush` | one-shot | 1.5 s | ✅ crush_01.mp3, crush_02.mp3, crush_03.mp3, crush_04.mp3, crush_05.mp3 | heavy tank crushing a wall and bushes, cracking wood, breaking bricks |
| `dog_bark` | one-shot | 1 s | ✅ dog_bark_01.mp3, dog_bark_02.mp3, dog_bark_03.mp3, dog_bark_04.mp3, dog_bark_05.mp3, dog_bark_06.mp3, dog_bark_07.mp3, dog_bark_08.mp3, dog_bark_09.mp3, dog_bark_10.mp3, dog_bark_11.mp3, dog_bark_12.mp3, dog_bark_13.mp3, dog_bark_14.mp3, dog_bark_15.mp3, dog_bark_16.mp3 | stray dog barking twice in a city street, medium sized dog, outdoors, slight echo |
| `wings_flap` | one-shot | 1.2 s | ✅ wings_flap_01.mp3, wings_flap_02.mp3, wings_flap_03.mp3, wings_flap_04.mp3, wings_flap_05.mp3 | a large bird taking off in alarm, a few heavy wingbeats, feathers whooshing, close, outdoors |
| `vulture_hiss` | one-shot | 1.5 s | ✅ vulture_hiss_01.mp3, vulture_hiss_02.mp3, vulture_hiss_03.mp3, vulture_hiss_04.mp3, vulture_hiss_05.mp3 | vultures squabbling over a carcass, harsh hisses, grunts and raspy croaks, wings flapping, close, outdoors |
| `crow_caw` | one-shot | 1.2 s | ✅ crow_caw_01.mp3, crow_caw_02.mp3, crow_caw_03.mp3, crow_caw_04.mp3, crow_caw_05.mp3 | a carrion crow cawing twice, harsh, outdoors, some distance away |
| `flies_buzz` | one-shot | 2.5 s | ✅ flies_buzz_01.mp3, flies_buzz_02.mp3, flies_buzz_03.mp3, flies_buzz_04.mp3, flies_buzz_05.mp3 | a swarm of flies buzzing close by, droning and darting, outdoors, quiet background |
| `deer_alarm` | one-shot | 1 s | ✅ deer_alarm_01.mp3, deer_alarm_02.mp3, deer_alarm_03.mp3, deer_alarm_04.mp3, deer_alarm_05.mp3 | a roe deer barking in alarm, a single hoarse gruff bark, forest edge, some distance away |
| `bird_song` | one-shot | 2.5 s | ✅ bird_song_01.mp3, bird_song_02.mp3, bird_song_03.mp3, bird_song_04.mp3, bird_song_05.mp3 | a songbird singing a short bright trill and chirps in a forest, close, quiet background of leaves |
| `squirrel_chatter` | one-shot | 1.2 s | ✅ squirrel_chatter_01.mp3, squirrel_chatter_02.mp3, squirrel_chatter_03.mp3, squirrel_chatter_04.mp3, squirrel_chatter_05.mp3 | a squirrel chattering and scolding, rapid dry clicking chirps, forest, close |
| `boar_grunt` | one-shot | 1.2 s | ✅ boar_grunt_01.mp3, boar_grunt_02.mp3, boar_grunt_03.mp3, boar_grunt_04.mp3, boar_grunt_05.mp3 | a wild boar grunting and snorting while rooting in leaves, low guttural, close, forest |
| `goat_bleat` | one-shot | 1.2 s | ✅ goat_bleat_01.mp3, goat_bleat_02.mp3, goat_bleat_03.mp3, goat_bleat_04.mp3, goat_bleat_05.mp3 | a goat bleating, a rough nasal meh-eh-eh, outdoors on a hillside, close |
| `sheep_bleat` | one-shot | 1.5 s | ✅ sheep_bleat_01.mp3, sheep_bleat_02.mp3, sheep_bleat_03.mp3, sheep_bleat_04.mp3, sheep_bleat_05.mp3 | a sheep bleating twice, a flock in the distance, open hillside, outdoors |
| `camel_groan` | one-shot | 1.8 s | ✅ camel_groan_01.mp3, camel_groan_02.mp3, camel_groan_03.mp3, camel_groan_04.mp3, camel_groan_05.mp3 | a camel groaning and grumbling, a deep gurgling roar, desert, close |
| `flare_launch` | one-shot | 1.6 s | ✅ flare_launch_01.mp3, flare_launch_02.mp3, flare_launch_03.mp3, flare_launch_04.mp3, flare_launch_05.mp3 | a distant mortar thump firing an illumination round, a dull boom with a short rising whoosh, outdoors at night |
| `flare_pop` | one-shot | 1.4 s | ✅ flare_pop_01.mp3, flare_pop_02.mp3, flare_pop_03.mp3, flare_pop_04.mp3, flare_pop_05.mp3 | a flare shell bursting high overhead, a soft pop followed by a long sputtering hiss, outdoors at night |
| `smoke_launch` | one-shot | 1.5 s | ✅ smoke_launch_01.mp3, smoke_launch_02.mp3, smoke_launch_03.mp3, smoke_launch_04.mp3, smoke_launch_05.mp3 | a tank firing smoke grenades, a rapid series of dull thumps then a hiss of smoke grenades bursting, outdoors |
| `cow_moo` | one-shot | 1.8 s | ✅ cow_moo_01.mp3, cow_moo_02.mp3, cow_moo_03.mp3, cow_moo_04.mp3, cow_moo_05.mp3 | a cow mooing, a long low lowing call, a field in the countryside, close |
| `dog_yelp` | one-shot | 0.6 s | ✅ dog_yelp_01.mp3, dog_yelp_02.mp3, dog_yelp_03.mp3, dog_yelp_04.mp3, dog_yelp_05.mp3 | dog yelping in pain once, sharp high cry, outdoors |
| `crowd_shouting` | one-shot | 4 s | ✅ crowd_shouting_01.mp3, crowd_shouting_02.mp3, crowd_shouting_03.mp3, crowd_shouting_04.mp3, crowd_shouting_05.mp3, crowd_shouting_06.mp3, crowd_shouting_07.mp3, crowd_shouting_08.mp3, crowd_shouting_09.mp3, crowd_shouting_10.mp3, crowd_shouting_11.mp3, crowd_shouting_12.mp3, crowd_shouting_13.mp3, crowd_shouting_14.mp3, crowd_shouting_15.mp3 | angry crowd of men shouting and jeering in a city street, many voices, no clear words, outdoors |
| `crowd_panic` | one-shot | 3 s | ✅ crowd_panic_01.mp3, crowd_panic_02.mp3, crowd_panic_03.mp3, crowd_panic_04.mp3, crowd_panic_05.mp3, crowd_panic_06.mp3, crowd_panic_07.mp3, crowd_panic_08.mp3, crowd_panic_09.mp3, crowd_panic_10.mp3, crowd_panic_11.mp3, crowd_panic_12.mp3, crowd_panic_13.mp3, crowd_panic_14.mp3, crowd_panic_15.mp3, crowd_panic_16.mp3, crowd_panic_17.mp3, crowd_panic_18.mp3, crowd_panic_19.mp3, crowd_panic_20.mp3 | crowd panicking and scattering, screams and shouts, running feet, city street, outdoors |
| `fire_crackle` | one-shot | 3 s | ✅ fire_crackle_01.mp3, fire_crackle_02.mp3, fire_crackle_03.mp3, fire_crackle_04.mp3, fire_crackle_05.mp3, fire_crackle_06.mp3, fire_crackle_07.mp3, fire_crackle_08.mp3, fire_crackle_09.mp3, fire_crackle_10.mp3 | fire crackling and roaring, burning tyres and wood, close, popping embers |
| `laser` | one-shot | 0.5 s | ✅ laser_01.mp3, laser_02.mp3, laser_03.mp3, laser_04.mp3, laser_05.mp3, laser_06.mp3, laser_07.mp3, laser_08.mp3, laser_09.mp3, laser_10.mp3, laser_11.mp3 | military laser rangefinder beep, short electronic tone, tank fire control computer |
| `radio` | one-shot | 0.6 s | ✅ radio_01.mp3, radio_02.mp3, radio_03.mp3, radio_04.mp3, radio_05.mp3 | military radio squelch, click and short burst of static |
| `ui_click` | one-shot | 0.2 s | ✅ ui_click_01.mp3, ui_click_02.mp3, ui_click_03.mp3, ui_click_04.mp3, ui_click_05.mp3 | heavy toggle switch click on a military control panel |
| `warning` | one-shot | 1 s | ✅ warning_01.mp3, warning_02.mp3, warning_03.mp3, warning_04.mp3, warning_05.mp3, warning_06.mp3, warning_07.mp3, warning_08.mp3, warning_09.mp3, warning_10.mp3 | tank cockpit warning buzzer, short repeated electronic alarm tone |
| `vo_gunner_sabot` | voice | 2 s | ✅ vo_gunner_sabot_01.mp3, vo_gunner_sabot_02.mp3, vo_gunner_sabot_03.mp3, vo_gunner_sabot_04.mp3, vo_gunner_sabot_05.mp3, vo_gunner_sabot_06.mp3, vo_gunner_sabot_07.mp3 | male US Army tank commander shouting over intercom: "Gunner, sabot, tank!", radio intercom filter |
| `vo_gunner_heat_pc` | voice | 2 s | ✅ vo_gunner_heat_pc_01.mp3, vo_gunner_heat_pc_02.mp3 | male US Army tank commander shouting over intercom: "Gunner, HEAT, PC!" (hands the gunner an armoured personnel carrier or fighting vehicle) |
| `vo_gunner_coax_troops` | voice | 2 s | ✅ vo_gunner_coax_troops_01.mp3, vo_gunner_coax_troops_02.mp3, vo_gunner_coax_troops_03.mp3 | male US Army tank commander shouting over intercom: "Gunner, coax, troops!" (hands the gunner infantry) |
| `vo_no_target` | voice | 1.5 s | ✅ vo_no_target_01.mp3, vo_no_target_02.mp3, vo_no_target_03.mp3, vo_no_target_04.mp3 | male tank gunner over intercom: "No target!" (the commander designated, but there is nothing in the sight) |
| `vo_track_damaged` | voice | 1.5 s | ✅ vo_track_damaged_01.mp3, vo_track_damaged_02.mp3, vo_track_damaged_03.mp3, vo_track_damaged_04.mp3 | male tank driver shouting over intercom, urgent: "Track damaged!" |
| `vo_turret_damaged` | voice | 1.5 s | ✅ vo_turret_damaged_01.mp3, vo_turret_damaged_02.mp3 | male tank gunner shouting over intercom, urgent: "Turret drive's out!" |
| `vo_knocked_out` | voice | 2 s | ✅ vo_knocked_out_01.mp3, vo_knocked_out_02.mp3, vo_knocked_out_03.mp3, vo_knocked_out_04.mp3 | male tank commander shouting over intercom, urgent: "Bail out! Bail out!" (the tank is knocked out) |
| `vo_enemy_armor_north` | voice | 2 s | ✅ vo_enemy_armor_north_01.mp3, vo_enemy_armor_north_02.mp3, vo_enemy_armor_north_03.mp3, vo_enemy_armor_north_04.mp3 | male soldier on military radio, urgent: "Contact! Enemy armour, north!", radio filter |
| `vo_enemy_east` | voice | 2 s | ✅ vo_enemy_east_01.mp3, vo_enemy_east_02.mp3, vo_enemy_east_03.mp3, vo_enemy_east_04.mp3 | male soldier on military radio, urgent: "Enemy advancing, east!", radio filter |
| `vo_enemy_west` | voice | 2 s | ✅ vo_enemy_west_01.mp3, vo_enemy_west_02.mp3, vo_enemy_west_03.mp3, vo_enemy_west_04.mp3 | male soldier on military radio, urgent: "Enemy advancing, west!", radio filter |
| `vo_enemy_centre` | voice | 2 s | ✅ vo_enemy_centre_01.mp3, vo_enemy_centre_02.mp3, vo_enemy_centre_03.mp3, vo_enemy_centre_04.mp3 | male soldier on military radio, urgent: "Enemy advancing, centre!", radio filter |
| `vo_breakthrough` | voice | 2 s | ✅ vo_breakthrough_01.mp3, vo_breakthrough_02.mp3, vo_breakthrough_03.mp3, vo_breakthrough_04.mp3 | male soldier on military radio, alarmed: "Enemy vehicle through the line!", radio filter |
| `vo_range_gates` | voice | 2 s | ✅ vo_range_gates_01.mp3, vo_range_gates_02.mp3, vo_range_gates_03.mp3, vo_range_gates_04.mp3 | range safety officer on radio, calm and firm: "Drive through the orange gates.", radio filter |
| `vo_range_fire` | voice | 2 s | ✅ vo_range_fire_01.mp3, vo_range_fire_02.mp3, vo_range_fire_03.mp3, vo_range_fire_04.mp3 | range safety officer on radio, firm: "Firing point. Stop and engage.", radio filter |
| `vo_range_clear` | voice | 2 s | ✅ vo_range_clear_01.mp3, vo_range_clear_02.mp3, vo_range_clear_03.mp3, vo_range_clear_04.mp3 | range safety officer on radio, approving: "Targets down. Drive on.", radio filter |
| `vo_ds_push` | voice | 2.5 s | ✅ vo_ds_push_01.mp3, vo_ds_push_02.mp3, vo_ds_push_03.mp3, vo_ds_push_04.mp3, vo_ds_push_05.mp3 | male US Army officer on military radio: "The line is broken. Push north to the objective.", radio filter |
| `vo_ds_contact` | voice | 2.5 s | ✅ vo_ds_contact_01.mp3, vo_ds_contact_02.mp3, vo_ds_contact_03.mp3, vo_ds_contact_04.mp3, vo_ds_contact_05.mp3 | male soldier on military radio, urgent: "Contact! T-72s out of the dust, north-east!", radio filter, wind |
| `vo_ds_wave` | voice | 2 s | ✅ vo_ds_wave_01.mp3, vo_ds_wave_02.mp3, vo_ds_wave_03.mp3, vo_ds_wave_04.mp3, vo_ds_wave_05.mp3 | male soldier on military radio, urgent: "Another wave! More armour!", radio filter |
| `vo_so_converging` | voice | 2.5 s | ✅ vo_so_converging_01.mp3, vo_so_converging_02.mp3, vo_so_converging_03.mp3, vo_so_converging_04.mp3, vo_so_converging_05.mp3 | male soldier on military radio, gunfire behind: "More of them, converging on the crash site!", radio filter |
| `vo_yu_armour` | voice | 3 s | ✅ vo_yu_armour_01.mp3, vo_yu_armour_02.mp3, vo_yu_armour_03.mp3, vo_yu_armour_04.mp3, vo_yu_armour_05.mp3 | male soldier on military radio: "Armour coming down the valley road! Weapons free!", radio filter |
| `vo_yu_more` | voice | 2.5 s | ✅ vo_yu_more_02.mp3, vo_yu_more_03.mp3, vo_yu_more_04.mp3, vo_yu_more_05.mp3, vo_yu_more_06.mp3 | male soldier on military radio: "More of them, and infantry on the slopes!", radio filter |
| `vo_identified` | voice | 1 s | ✅ vo_identified_01.mp3 | male soldier over tank intercom: "Identified!" |
| `vo_up` | voice | 1 s | ✅ vo_up_06.mp3, vo_up_07.mp3, vo_up_08.mp3, vo_up_09.mp3, vo_up_10.mp3 | male tank loader shouting: "Up!" over intercom |
| `vo_up_sabot` | voice | 1.2 s | ✅ vo_up_sabot_01.mp3, vo_up_sabot_02.mp3 | male tank loader shouting: "Sabot up!" over intercom (used instead of "Up!" when a sabot round is loaded) |
| `vo_up_heat` | voice | 1.2 s | ✅ vo_up_heat_01.mp3, vo_up_heat_02.mp3, vo_up_heat_03.mp3, vo_up_heat_19.mp3, vo_up_heat_21.mp3, vo_up_heat_22.mp3 | male tank loader shouting: "HEAT up!" over intercom (used instead of "Up!" when a HEAT round is loaded) |
| `vo_up_he` | voice | 1.2 s | ✅ vo_up_he_01.mp3, vo_up_he_02.mp3, vo_up_he_03.mp3, vo_up_he_04.mp3, vo_up_he_05.mp3, vo_up_he_06.mp3 | male tank loader shouting: "HE up!" over intercom (used instead of "Up!" when an HE round is loaded) |
| `vo_sabot_low` | voice | 1.5 s | ✅ vo_sabot_low_01.mp3, vo_sabot_low_02.mp3, vo_sabot_low_03.mp3, vo_sabot_low_04.mp3, vo_sabot_low_05.mp3, vo_sabot_low_10.mp3, vo_sabot_low_11.mp3, vo_sabot_low_12.mp3, vo_sabot_low_13.mp3, vo_sabot_low_14.mp3 | male tank loader over intercom: "Sabot low!" (said when only three sabot rounds are left) |
| `vo_heat_low` | voice | 1.5 s | ✅ vo_heat_low_01.mp3, vo_heat_low_02.mp3 | male tank loader over intercom: "HEAT low!" (said when only three HEAT rounds are left) |
| `vo_he_low` | voice | 1.5 s | ✅ vo_he_low_01.mp3, vo_he_low_02.mp3, vo_he_low_03.mp3 | male tank loader over intercom: "HE low!" (said when only three HE rounds are left) |
| `vo_sabot_out` | voice | 1.5 s | ✅ vo_sabot_out_01.mp3 | male tank loader over intercom: "Sabot out!" (the last sabot round is in the breech; the racks are empty) |
| `vo_heat_out` | voice | 1.5 s | ✅ vo_heat_out_01.mp3, vo_heat_out_02.mp3, vo_heat_out_03.mp3, vo_heat_out_04.mp3 | male tank loader over intercom: "HEAT out!" (the last HEAT round is in the breech) |
| `vo_he_out` | voice | 1.5 s | ✅ vo_he_out_01.mp3, vo_he_out_02.mp3 | male tank loader over intercom: "HE out!" (the last HE round is in the breech) |
| `vo_fire` | voice | 1 s | ✅ vo_fire_01.mp3, vo_fire_02.mp3, vo_fire_03.mp3, vo_fire_04.mp3, vo_fire_05.mp3, vo_fire_06.mp3, vo_fire_07.mp3, vo_fire_08.mp3, vo_fire_09.mp3, vo_fire_10.mp3 | male tank commander shouting "Fire!" over intercom |
| `vo_on_the_way` | voice | 1.2 s | ✅ vo_on_the_way_01.mp3, vo_on_the_way_02.mp3, vo_on_the_way_03.mp3, vo_on_the_way_04.mp3 | male tank gunner shouting "On the way!" over intercom |
| `vo_on_the_way_sabot` | voice | 1.5 s | ✅ vo_on_the_way_sabot_01.mp3, vo_on_the_way_sabot_02.mp3, vo_on_the_way_sabot_03.mp3, vo_on_the_way_sabot_04.mp3, vo_on_the_way_sabot_05.mp3 | male tank gunner shouting "Sabot, on the way!" over intercom (used instead of "On the way!" when firing sabot) |
| `vo_on_the_way_heat` | voice | 1.5 s | ✅ vo_on_the_way_heat_01.mp3, vo_on_the_way_heat_02.mp3, vo_on_the_way_heat_03.mp3, vo_on_the_way_heat_04.mp3 | male tank gunner shouting "HEAT, on the way!" over intercom (used instead of "On the way!" when firing HEAT) |
| `vo_on_the_way_he` | voice | 1.5 s | ✅ vo_on_the_way_he_01.mp3, vo_on_the_way_he_02.mp3, vo_on_the_way_he_03.mp3 | male tank gunner shouting "HE, on the way!" over intercom (used instead of "On the way!" when firing HE) |
| `vo_target` | voice | 1 s | ✅ vo_target_01.mp3, vo_target_02.mp3, vo_target_03.mp3, vo_target_04.mp3 | male tank commander over intercom: "Target! Cease fire." |
| `vo_contact` | voice | 1.5 s | ✅ vo_contact_01.mp3, vo_contact_02.mp3, vo_contact_03.mp3, vo_contact_04.mp3 | male soldier on radio: "Contact front!", military radio filter, urgent |
| `vo_hit` | voice | 1.2 s | ✅ vo_hit_01.mp3, vo_hit_02.mp3, vo_hit_03.mp3, vo_hit_04.mp3 | male tank crewman shouting "We're hit!" over intercom, urgent |
| `vo_driver_move` | voice | 1.2 s | ✅ vo_driver_move_01.mp3, vo_driver_move_02.mp3, vo_driver_move_03.mp3, vo_driver_move_04.mp3, vo_driver_move_05.mp3, vo_driver_move_06.mp3, vo_driver_move_07.mp3, vo_driver_move_08.mp3, vo_driver_move_09.mp3 | male tank commander over intercom: "Driver, move out." |
| `vo_driver_stop` | voice | 1 s | ✅ vo_driver_stop_01.mp3, vo_driver_stop_02.mp3, vo_driver_stop_03.mp3, vo_driver_stop_04.mp3, vo_driver_stop_05.mp3, vo_driver_stop_06.mp3, vo_driver_stop_07.mp3, vo_driver_stop_08.mp3, vo_driver_stop_09.mp3 | male tank commander over intercom: "Driver, stop." |
| `vo_driver_back` | voice | 1.2 s | ✅ vo_driver_back_01.mp3, vo_driver_back_02.mp3, vo_driver_back_03.mp3, vo_driver_back_04.mp3 | male tank commander over intercom: "Driver, back up." |
| `vo_driver_around` | voice | 1.5 s | ✅ vo_driver_around_01.mp3, vo_driver_around_02.mp3, vo_driver_around_03.mp3, vo_driver_around_04.mp3, vo_driver_around_05.mp3 | male US Army tank driver over intercom, calm and quick, engine noise behind: "Going round it." |
| `vo_roger` | voice | 1.2 s | ✅ vo_roger_01.mp3, vo_roger_02.mp3, vo_roger_03.mp3, vo_roger_04.mp3 | male soldier on military radio: "Roger, wilco.", radio static filter |
| `vo_moving` | voice | 1.2 s | ✅ vo_moving_01.mp3, vo_moving_02.mp3, vo_moving_03.mp3, vo_moving_04.mp3 | male soldier on military radio: "Moving now.", radio filter |
| `vo_plt_wedge` | voice | 1.5 s | ✅ vo_plt_wedge_01.mp3, vo_plt_wedge_02.mp3 | male tank platoon leader on military radio: "Platoon, wedge." |
| `vo_plt_line` | voice | 1.5 s | ✅ vo_plt_line_01.mp3, vo_plt_line_02.mp3 | male tank platoon leader on military radio: "Platoon, line." |
| `vo_plt_column` | voice | 1.5 s | ✅ vo_plt_column_01.mp3, vo_plt_column_02.mp3, vo_plt_column_03.mp3 | male tank platoon leader on military radio: "Platoon, form column." |
| `vo_plt_echelon` | voice | 1.5 s | ✅ vo_plt_echelon_01.mp3, vo_plt_echelon_02.mp3, vo_plt_echelon_03.mp3 | male tank platoon leader on military radio: "Platoon, echelon." |
| `vo_plt_follow` | voice | 1.5 s | ✅ vo_plt_follow_01.mp3, vo_plt_follow_02.mp3, vo_plt_follow_03.mp3 | male tank platoon leader on military radio: "Platoon, follow me." |
| `vo_plt_hold` | voice | 2 s | ✅ vo_plt_hold_01.mp3, vo_plt_hold_02.mp3, vo_plt_hold_03.mp3, vo_plt_hold_04.mp3 | male tank platoon leader on military radio: "Platoon, halt. Hold here." |
| `vo_plt_move` | voice | 2 s | ✅ vo_plt_move_01.mp3, vo_plt_move_02.mp3, vo_plt_move_03.mp3, vo_plt_move_04.mp3 | male tank platoon leader on military radio: "Platoon, move to the marked grid." (sent from the map) |
| `vo_plt_weapons_free` | voice | 1.5 s | ✅ vo_plt_weapons_free_01.mp3, vo_plt_weapons_free_02.mp3, vo_plt_weapons_free_03.mp3 | male tank platoon leader on military radio: "Platoon, weapons free." |
| `vo_plt_hold_fire` | voice | 1.5 s | ✅ vo_plt_hold_fire_01.mp3, vo_plt_hold_fire_02.mp3, vo_plt_hold_fire_03.mp3, vo_plt_hold_fire_04.mp3 | male tank platoon leader on military radio: "Platoon, hold fire." |
| `vo_plt_speed` | voice | 1.5 s | ✅ vo_plt_speed_01.mp3, vo_plt_speed_02.mp3 | male tank platoon leader on military radio: "Platoon, pick up the pace." (when the platoon goes to full speed) |
| `vo_wing_kill` | voice | 1.5 s | ✅ vo_wing_kill_01.mp3, vo_wing_kill_02.mp3, vo_wing_kill_03.mp3, vo_wing_kill_04.mp3 | male tank wingman on military radio, steady: "Sabre, target destroyed." (a wingman's kill) |
| `vo_wing_hit` | voice | 2 s | ✅ vo_wing_hit_01.mp3, vo_wing_hit_02.mp3, vo_wing_hit_03.mp3, vo_wing_hit_04.mp3 | male tank wingman on military radio, urgent: "Sabre's hit. We're out of action." (a wingman knocked out) |
| `vo_wing_through` | voice | 2.5 s | ✅ vo_wing_through_01.mp3, vo_wing_through_02.mp3, vo_wing_through_03.mp3, vo_wing_through_04.mp3, vo_wing_through_05.mp3 | male tank wingman on military radio, matter-of-fact: "No way round. We're going through the buildings." (a wingman ploughing through houses because the streets are blocked) |
| `vo_laser_on` | voice | 1.5 s | ✅ vo_laser_on_01.mp3, vo_laser_on_02.mp3, vo_laser_on_03.mp3, vo_laser_on_04.mp3, vo_laser_on_05.mp3, vo_laser_on_06.mp3, vo_laser_on_07.mp3, vo_laser_on_08.mp3, vo_laser_on_09.mp3 | tank commander on intercom, calm: "Laser on. Target marked." |
| `vo_arty_request` | voice | 3.5 s | ✅ vo_arty_request_01.mp3, vo_arty_request_02.mp3, vo_arty_request_03.mp3, vo_arty_request_04.mp3 | tank commander on military radio: "Steel, Red One. Fire mission, target marked by laser, over." |
| `vo_arty_ack` | voice | 3 s | ✅ vo_arty_ack_01.mp3, vo_arty_ack_02.mp3, vo_arty_ack_03.mp3, vo_arty_ack_04.mp3 | artillery radio operator on military radio, flat and calm: "Red One, Steel. Fire mission, copy. Stand by." |
| `vo_arty_shot` | voice | 1.5 s | ✅ vo_arty_shot_01.mp3, vo_arty_shot_02.mp3, vo_arty_shot_03.mp3 | artillery radio operator on military radio: "Shot, over." (the guns have fired) |
| `vo_arty_splash` | voice | 1.5 s | ✅ vo_arty_splash_01.mp3, vo_arty_splash_02.mp3 | artillery radio operator on military radio: "Splash, over." (five seconds to impact) |
| `vo_arty_complete` | voice | 1.5 s | ✅ vo_arty_complete_01.mp3, vo_arty_complete_02.mp3, vo_arty_complete_03.mp3 | artillery radio operator on military radio: "Rounds complete, over." |
| `vo_arty_effect` | voice | 2.5 s | ✅ vo_arty_effect_01.mp3, vo_arty_effect_02.mp3, vo_arty_effect_03.mp3, vo_arty_effect_04.mp3 | tank commander on military radio: "Good effect on target. End of mission." (the barrage killed something) |
| `vo_arty_wait` | voice | 2.5 s | ✅ vo_arty_wait_01.mp3, vo_arty_wait_02.mp3, vo_arty_wait_03.mp3, vo_arty_wait_04.mp3 | artillery radio operator on military radio: "Negative, guns are reloading. Wait one." |
| `vo_arty_ready` | voice | 2.5 s | ✅ vo_arty_ready_01.mp3, vo_arty_ready_02.mp3, vo_arty_ready_03.mp3 | artillery radio operator on military radio: "Steel is ready for your fire mission." |
| `vo_danger_close` | voice | 1.5 s | ✅ vo_danger_close_01.mp3, vo_danger_close_02.mp3, vo_danger_close_03.mp3, vo_danger_close_04.mp3 | tank commander on military radio, urgent: "Danger close! Button up!" (the strike is near friendly tanks) |
| `vo_air_request` | voice | 3.5 s | ✅ vo_air_request_01.mp3, vo_air_request_02.mp3, vo_air_request_03.mp3, vo_air_request_04.mp3 | tank commander on military radio: "Hawg, Red One. Request air strike, target marked by laser, over." |
| `vo_air_ack` | voice | 3 s | ✅ vo_air_ack_01.mp3, vo_air_ack_02.mp3, vo_air_ack_03.mp3, vo_air_ack_04.mp3 | fighter pilot on cockpit radio, calm and clipped: "Red One, Hawg Two-One. Copy, inbound, one minute." |
| `vo_air_spot` | voice | 1.5 s | ✅ vo_air_spot_01.mp3, vo_air_spot_02.mp3, vo_air_spot_03.mp3, vo_air_spot_04.mp3 | fighter pilot on cockpit radio: "Spot. Captured." (his pod has found the laser spot) |
| `vo_air_cleared` | voice | 1.5 s | ✅ vo_air_cleared_01.mp3, vo_air_cleared_02.mp3 | tank commander on military radio: "Cleared hot!" |
| `vo_air_rolling` | voice | 1.5 s | ✅ vo_air_rolling_01.mp3, vo_air_rolling_02.mp3, vo_air_rolling_03.mp3, vo_air_rolling_04.mp3 | fighter pilot on cockpit radio: "Rolling in, weapon away." |
| `vo_air_lost_spot` | voice | 2 s | ✅ vo_air_lost_spot_01.mp3, vo_air_lost_spot_02.mp3, vo_air_lost_spot_03.mp3, vo_air_lost_spot_04.mp3 | fighter pilot on cockpit radio, urgent: "Lost the spot! Keep your laser on!" |
| `vo_air_off` | voice | 1.5 s | ✅ vo_air_off_01.mp3, vo_air_off_02.mp3, vo_air_off_03.mp3, vo_air_off_04.mp3 | fighter pilot on cockpit radio: "Off target, good hits." |
| `vo_air_ready` | voice | 2.5 s | ✅ vo_air_ready_01.mp3, vo_air_ready_02.mp3 | operations officer on military radio: "Hawg flight back on station, ready for tasking." |
| `vo_a10_guns` | voice | 2 s | ✅ vo_a10_guns_01.mp3, vo_a10_guns_02.mp3, vo_a10_guns_03.mp3, vo_a10_guns_04.mp3, vo_a10_guns_05.mp3 | fighter pilot on cockpit radio, calm and clipped: "Rolling in. Guns, guns, guns." |
| `vo_f117_request` | voice | 3.5 s | ✅ vo_f117_request_01.mp3, vo_f117_request_02.mp3, vo_f117_request_03.mp3, vo_f117_request_04.mp3, vo_f117_request_05.mp3 | tank commander on military radio: "Ghost, Red One. Request precision strike, target marked by laser, over." |
| `vo_f117_ack` | voice | 3 s | ✅ vo_f117_ack_01.mp3, vo_f117_ack_02.mp3, vo_f117_ack_03.mp3, vo_f117_ack_04.mp3, vo_f117_ack_05.mp3 | stealth bomber pilot on cockpit radio, very calm, quiet: "Red One, Ghost One-Seven. Copy. Keep your laser on it." |
| `vo_f117_away` | voice | 2 s | ✅ vo_f117_away_01.mp3, vo_f117_away_02.mp3, vo_f117_away_03.mp3, vo_f117_away_04.mp3, vo_f117_away_05.mp3 | stealth bomber pilot on cockpit radio, very calm: "Bomb away. Nine seconds." |
| `vo_f117_off` | voice | 2 s | ✅ vo_f117_off_01.mp3, vo_f117_off_02.mp3, vo_f117_off_03.mp3, vo_f117_off_04.mp3, vo_f117_off_05.mp3 | stealth bomber pilot on cockpit radio, very calm: "Shack. Good hits. Ghost is off." |
| `vo_f117_ready` | voice | 2.5 s | ✅ vo_f117_ready_01.mp3, vo_f117_ready_02.mp3, vo_f117_ready_03.mp3, vo_f117_ready_04.mp3, vo_f117_ready_05.mp3 | operations officer on military radio: "Ghost back on station, ready for tasking." |
| `vo_apache_request` | voice | 3.5 s | ✅ vo_apache_request_01.mp3, vo_apache_request_02.mp3, vo_apache_request_03.mp3, vo_apache_request_04.mp3, vo_apache_request_05.mp3 | tank commander on military radio: "Longbow, Red One. Request close air support at my laser spot, over." |
| `vo_apache_ack` | voice | 2.5 s | ✅ vo_apache_ack_01.mp3, vo_apache_ack_02.mp3, vo_apache_ack_03.mp3, vo_apache_ack_04.mp3, vo_apache_ack_05.mp3 | Apache helicopter pilot on radio, rotor noise behind him: "Red One, Longbow Six. Copy, on our way." |
| `vo_apache_on_station` | voice | 2 s | ✅ vo_apache_on_station_01.mp3, vo_apache_on_station_02.mp3, vo_apache_on_station_03.mp3, vo_apache_on_station_04.mp3, vo_apache_on_station_05.mp3 | Apache helicopter pilot on radio, rotor noise behind him: "Longbow on station. Engaging." |
| `vo_apache_rifle` | voice | 1 s | ✅ vo_apache_rifle_01.mp3, vo_apache_rifle_02.mp3, vo_apache_rifle_03.mp3, vo_apache_rifle_04.mp3, vo_apache_rifle_05.mp3 | Apache helicopter gunner on radio, rotor noise behind him, short: "Rifle." (a Hellfire missile launched) |
| `vo_apache_off` | voice | 3 s | ✅ vo_apache_off_01.mp3, vo_apache_off_02.mp3, vo_apache_off_03.mp3, vo_apache_off_04.mp3, vo_apache_off_05.mp3 | Apache helicopter pilot on radio, rotor noise behind him: "Longbow is Winchester. Returning to rearm." |
| `vo_apache_ready` | voice | 2.5 s | ✅ vo_apache_ready_06.mp3, vo_apache_ready_07.mp3, vo_apache_ready_08.mp3, vo_apache_ready_09.mp3, vo_apache_ready_10.mp3 | operations officer on military radio: "Longbow back on station, ready for tasking." |
| `vo_air_wait` | voice | 2.5 s | ✅ vo_air_wait_01.mp3, vo_air_wait_02.mp3, vo_air_wait_03.mp3, vo_air_wait_04.mp3 | operations officer on military radio: "Negative, no air available. Wait one." |
| `mlrs_launch` | one-shot | 4 s | ✅ mlrs_launch_01.mp3, mlrs_launch_02.mp3, mlrs_launch_03.mp3, mlrs_launch_04.mp3, mlrs_launch_05.mp3 | M270 MLRS rocket launcher firing a ripple salvo of twelve rockets, a rolling series of deep whooshing roars and cracks, each rocket rushing away, long echo across open ground, heard from a few hundred metres |
| `atgm_launch` | one-shot | 2.5 s | ✅ atgm_launch_01.mp3, atgm_launch_02.mp3, atgm_launch_03.mp3, atgm_launch_04.mp3, atgm_launch_05.mp3 | anti-tank guided missile launching from a helicopter, a sharp pop then a hissing rocket motor rushing away into the distance, outdoors |
| `zu23_shot` | one-shot | 0.6 s | ✅ zu23_shot_01.mp3, zu23_shot_02.mp3, zu23_shot_03.mp3, zu23_shot_04.mp3, zu23_shot_05.mp3 | single shot of a ZU-23-2 twin 23mm anti-aircraft gun firing at ground targets, sharp, fast and hard, a double crack, outdoors, medium distance |
| `m230_shot` | one-shot | 0.5 s | ✅ m230_shot_01.mp3, m230_shot_02.mp3, m230_shot_03.mp3, m230_shot_04.mp3, m230_shot_05.mp3 | single shot of the 30mm M230 chain gun on an Apache helicopter, a hard thudding bang, outdoors, medium distance |
| `bomb_blast` | one-shot | 7 s | ✅ bomb_blast_01.mp3, bomb_blast_02.mp3, bomb_blast_03.mp3, bomb_blast_04.mp3, bomb_blast_05.mp3 | enormous explosion of a 2,000 pound laser-guided bomb, a deep thunderous blast and shock wave, rolling roar, rubble and debris raining down for seconds, heard from half a kilometre |
| `vo_mlrs_request` | voice | 3.5 s | ✅ vo_mlrs_request_06.mp3, vo_mlrs_request_07.mp3, vo_mlrs_request_08.mp3, vo_mlrs_request_09.mp3, vo_mlrs_request_10.mp3 | tank commander on military radio: "Thunder, Red One. Fire mission, target marked by laser, over." |
| `vo_mlrs_ack` | voice | 3 s | ✅ vo_mlrs_ack_06.mp3, vo_mlrs_ack_07.mp3, vo_mlrs_ack_08.mp3, vo_mlrs_ack_09.mp3, vo_mlrs_ack_10.mp3 | rocket artillery radio operator on military radio, flat and calm: "Red One, Thunder. Fire mission, copy. Stand by." |
| `vo_mlrs_shot` | voice | 2 s | ✅ vo_mlrs_shot_06.mp3, vo_mlrs_shot_07.mp3, vo_mlrs_shot_08.mp3, vo_mlrs_shot_09.mp3, vo_mlrs_shot_10.mp3 | rocket artillery radio operator on military radio: "Rockets away, over." (the launcher has fired) |
| `vo_mlrs_wait` | voice | 3 s | ✅ vo_mlrs_wait_05.mp3, vo_mlrs_wait_06.mp3, vo_mlrs_wait_07.mp3, vo_mlrs_wait_08.mp3, vo_mlrs_wait_09.mp3 | rocket artillery radio operator on military radio: "Negative, launcher is reloading. Wait one." |
| `vo_mlrs_ready` | voice | 2.5 s | ✅ vo_mlrs_ready_01.mp3, vo_mlrs_ready_02.mp3, vo_mlrs_ready_03.mp3, vo_mlrs_ready_04.mp3, vo_mlrs_ready_05.mp3 | rocket artillery radio operator on military radio: "Thunder is ready for your fire mission." |
| `vo_bridge_contact` | voice | 3 s | ✅ vo_bridge_contact_01.mp3, vo_bridge_contact_02.mp3, vo_bridge_contact_03.mp3, vo_bridge_contact_04.mp3, vo_bridge_contact_05.mp3 | male soldier on military radio, urgent: "Armour on the far bank! They're making for the bridge!", radio filter |
| `vo_bridge_more` | voice | 2.5 s | ✅ vo_bridge_more_01.mp3, vo_bridge_more_02.mp3, vo_bridge_more_03.mp3, vo_bridge_more_04.mp3, vo_bridge_more_05.mp3 | male soldier on military radio, urgent: "Second group coming down to the bridge!", radio filter |
| `vo_bridge_held` | voice | 3 s | ✅ vo_bridge_held_01.mp3, vo_bridge_held_02.mp3, vo_bridge_held_03.mp3, vo_bridge_held_04.mp3, vo_bridge_held_05.mp3 | male US Army officer on military radio, relieved: "The bridge is ours. Well done, Sabre." |
| `vo_pass_contact` | voice | 3 s | ✅ vo_pass_contact_01.mp3, vo_pass_contact_02.mp3, vo_pass_contact_03.mp3, vo_pass_contact_04.mp3, vo_pass_contact_05.mp3 | male soldier on military radio, urgent: "Column in the pass! Hold the choke point!", radio filter |
| `vo_pass_more` | voice | 2.5 s | ✅ vo_pass_more_01.mp3, vo_pass_more_02.mp3, vo_pass_more_03.mp3, vo_pass_more_04.mp3, vo_pass_more_05.mp3 | male soldier on military radio, urgent: "More vehicles behind them, coming up the pass!", radio filter |
| `hind_rotor` | one-shot | 4 s | ✅ hind_rotor_01.mp3, hind_rotor_02.mp3, hind_rotor_03.mp3, hind_rotor_04.mp3, hind_rotor_05.mp3 | Soviet Mi-24 Hind attack helicopter flying low past, heavy slow rotor blade thump and a whining turbine, closer and louder than a distant Apache, outdoors |
| `hind_rockets` | one-shot | 3 s | ✅ hind_rockets_01.mp3, hind_rockets_02.mp3, hind_rockets_03.mp3, hind_rockets_04.mp3, hind_rockets_05.mp3 | S-8 rocket pod on a helicopter firing a salvo of twenty unguided rockets, a ripping rolling whoosh of rocket motors, outdoors, close then fading |
| `hind_crash` | one-shot | 6 s | ✅ hind_crash_01.mp3, hind_crash_02.mp3, hind_crash_03.mp3, hind_crash_04.mp3, hind_crash_05.mp3 | a helicopter hit and crashing: a whining engine and failing rotor, then the tearing crash of the rotor blades striking the ground, a heavy impact and a burst of fire, debris scattering, outdoors, close |
| `missile_warning` | one-shot | 2 s | ✅ missile_warning_01.mp3, missile_warning_02.mp3, missile_warning_03.mp3, missile_warning_04.mp3, missile_warning_05.mp3 | tank missile launch warning alarm, a rapid urgent electronic beeping, intercom, short |
| `vo_hind_inbound` | voice | 3 s | ✅ vo_hind_inbound_01.mp3, vo_hind_inbound_02.mp3, vo_hind_inbound_03.mp3, vo_hind_inbound_04.mp3, vo_hind_inbound_05.mp3 | male soldier on military radio, urgent: "Helicopters! Hinds inbound, low and fast!", radio filter |
| `vo_hind_down` | voice | 2 s | ✅ vo_hind_down_01.mp3, vo_hind_down_02.mp3, vo_hind_down_03.mp3, vo_hind_down_04.mp3, vo_hind_down_05.mp3 | male soldier on military radio, elated: "Hind down! Splash one!", radio filter |
| `vo_hind_missile` | voice | 2 s | ✅ vo_hind_missile_01.mp3, vo_hind_missile_02.mp3, vo_hind_missile_03.mp3, vo_hind_missile_04.mp3, vo_hind_missile_05.mp3 | tank commander on intercom, sharp: "Missile launch! Missile launch! Break left!" |
| `vo_sp_technicals` | voice | 3 s | ✅ vo_sp_technicals_01.mp3, vo_sp_technicals_02.mp3, vo_sp_technicals_03.mp3, vo_sp_technicals_04.mp3, vo_sp_technicals_05.mp3 | convoy escort commander on military radio from a moving Humvee, urgent, engine roar and a heavy machine gun firing: "Escort One, contact south! Technicals coming out of the dunes!", radio filter (the first raid on the desert convoy) |
| `vo_sp_more` | voice | 3 s | ✅ vo_sp_more_01.mp3, vo_sp_more_02.mp3, vo_sp_more_03.mp3, vo_sp_more_04.mp3, vo_sp_more_05.mp3 | convoy escort commander on military radio from a moving Humvee, urgent, engine roar and gunfire: "More of them, with a BMP! They're going for the trucks!", radio filter (a second raid, with an armoured vehicle, closing on the supply trucks) |
| `vo_sp_armour_ahead` | voice | 3 s | ✅ vo_sp_armour_ahead_01.mp3, vo_sp_armour_ahead_02.mp3, vo_sp_armour_ahead_03.mp3, vo_sp_armour_ahead_04.mp3, vo_sp_armour_ahead_05.mp3 | convoy escort commander on military radio from a moving Humvee, alarmed, engine roar: "Armour on the road ahead, south-west! Get out in front of us!", radio filter (an enemy tank waiting further down the highway; he wants the player's tanks to lead) |
| `vo_sp_cutting` | voice | 3 s | ✅ vo_sp_cutting_01.mp3, vo_sp_cutting_02.mp3, vo_sp_cutting_03.mp3, vo_sp_cutting_04.mp3, vo_sp_cutting_05.mp3 | convoy escort commander on military radio from a moving Humvee, urgent, engine roar and gunfire: "Technicals north-west! They're trying to cut the road!", radio filter (the last raid, racing to block the highway near its end) |
| `vo_sp_ambush` | voice | 3 s | ✅ vo_sp_ambush_01.mp3, vo_sp_ambush_02.mp3, vo_sp_ambush_03.mp3, vo_sp_ambush_04.mp3, vo_sp_ambush_05.mp3 | convoy escort commander on military radio from a moving Humvee, shouting over heavy gunfire and bullets hitting metal: "Ambush, ambush! We're taking fire! Keep the trucks moving!", radio filter (hidden infantry with rockets opening up on the convoy from beside the road) |
| `vo_sp_converging` | voice | 3 s | ✅ vo_sp_converging_01.mp3, vo_sp_converging_02.mp3, vo_sp_converging_03.mp3, vo_sp_converging_04.mp3, vo_sp_converging_05.mp3 | frightened UN guard on a handheld radio, out of breath, gunfire close by: "More of them, coming down every street! Hurry, please!", radio filter (the guard pinned down with the aid workers at the crossroads as militia close in) |
| `vo_sp_rolling` | voice | 5 s | ✅ vo_sp_rolling_01.mp3, vo_sp_rolling_02.mp3, vo_sp_rolling_03.mp3, vo_sp_rolling_04.mp3, vo_sp_rolling_05.mp3 | rescue column leader on military radio, calm and purposeful, engines starting up behind him: "Rescue One. We see you at the crossroads. We're rolling from the airfield: keep that road open for us!", radio filter (the trucks setting out to fetch the aid workers once the tanks reach them) |
| `vo_sp_boarding` | voice | 3 s | ✅ vo_sp_boarding_01.mp3, vo_sp_boarding_02.mp3, vo_sp_boarding_03.mp3, vo_sp_boarding_04.mp3, vo_sp_boarding_05.mp3 | rescue column leader on military radio, urgent, shouting over a truck engine and gunfire: "Truck's at the crossroads! Everybody aboard: move, move!", radio filter (the truck has stopped at the crossroads and the survivors run for it) |
| `vo_sp_out` | voice | 3.5 s | ✅ vo_sp_out_01.mp3, vo_sp_out_02.mp3, vo_sp_out_03.mp3, vo_sp_out_04.mp3, vo_sp_out_05.mp3 | rescue column leader on military radio, tense but relieved, engines revving: "That's everyone we can get. Rescue One moving out, back to the airfield!", radio filter (the loaded trucks turning for home) |
| `vo_sp_tank_hit` | voice | 4.5 s | ✅ vo_sp_tank_hit_01.mp3, vo_sp_tank_hit_02.mp3, vo_sp_tank_hit_03.mp3, vo_sp_tank_hit_04.mp3, vo_sp_tank_hit_05.mp3 | tank platoon sergeant on military radio, sharp, a huge fire roaring in the background: "Storage tank's going up! Check your fire round the tanks: we need this place standing!", radio filter (a fuel storage tank exploding after a stray round) |
| `vo_sp_tank_another` | voice | 2.5 s | ✅ vo_sp_tank_another_01.mp3, vo_sp_tank_another_02.mp3, vo_sp_tank_another_03.mp3, vo_sp_tank_another_04.mp3, vo_sp_tank_another_05.mp3 | tank platoon sergeant on military radio, angry, fire roaring in the background: "Another tank's burning! Watch your fire!", radio filter (a second or later fuel tank set alight) |
| `vo_sp_alert` | voice | 2.5 s | ✅ vo_sp_alert_01.mp3, vo_sp_alert_02.mp3, vo_sp_alert_03.mp3, vo_sp_alert_04.mp3, vo_sp_alert_05.mp3 | tank wingman on military radio, alarmed: "They've seen us! The whole refinery's waking up!", radio filter (the refinery garrison spotting the platoon and opening fire) |
| `vo_sp_counter` | voice | 5.5 s | ✅ vo_sp_counter_01.mp3, vo_sp_counter_02.mp3, vo_sp_counter_03.mp3, vo_sp_counter_04.mp3, vo_sp_counter_05.mp3 | battalion commander on military radio, steady and firm: "Refinery secured, good work. Enemy armour moving up from the west: counterattack. Hold the refinery.", radio filter (headquarters warning the platoon that has just taken the refinery) |
| `vo_sp_west` | voice | 2.5 s | ✅ vo_sp_west_01.mp3, vo_sp_west_02.mp3, vo_sp_west_03.mp3, vo_sp_west_04.mp3, vo_sp_west_05.mp3 | tank wingman on military radio, urgent: "Tanks west of the refinery, coming in fast!", radio filter (the first wave of the counterattack in sight) |
| `vo_sp_second` | voice | 2.5 s | ✅ vo_sp_second_01.mp3, vo_sp_second_02.mp3, vo_sp_second_03.mp3, vo_sp_second_04.mp3, vo_sp_second_05.mp3 | tank wingman on military radio, urgent, gunfire behind: "Second wave! More armour, north-west!", radio filter (the second wave of the counterattack in sight) |
| `vo_sp_patrol_contact` | voice | 3.5 s | ✅ vo_sp_patrol_contact_01.mp3, vo_sp_patrol_contact_02.mp3, vo_sp_patrol_contact_03.mp3, vo_sp_patrol_contact_04.mp3, vo_sp_patrol_contact_05.mp3 | infantry patrol leader on a handheld radio, breathless, rifle fire and shouting around him: "Contact, contact! We're pinned down: we need you on that fire!", radio filter (soldiers on foot caught in an ambush in a village, calling the tanks for help) |
| `vo_sp_man_down` | voice | 2 s | ✅ vo_sp_man_down_01.mp3, vo_sp_man_down_02.mp3, vo_sp_man_down_03.mp3, vo_sp_man_down_04.mp3, vo_sp_man_down_05.mp3 | infantry patrol leader on a handheld radio, breathless and shaken, rifle fire around him: "Man down! I've got a man down!", radio filter (one of the patrol hit) |
| `vo_af_contact` | voice | 3 s | ✅ vo_af_contact_01.mp3, vo_af_contact_02.mp3, vo_af_contact_03.mp3, vo_af_contact_04.mp3, vo_af_contact_05.mp3 | male soldier on military radio, urgent: "Contact! Soviet armour in the valley!", radio filter |
| `rain` | loop | 10 s | ✅ rain_01.mp3, rain_02.mp3, rain_03.mp3, rain_04.mp3, rain_05.mp3, rain_06.mp3 | steady heavy rain falling on a tank hull and wet ground, hiss of drops, patter on steel, no thunder, seamless loop |
| `thunder_crack` | one-shot | 5 s | ✅ thunder_crack_01.mp3, thunder_crack_02.mp3, thunder_crack_03.mp3, thunder_crack_04.mp3, thunder_crack_05.mp3, thunder_crack_06.mp3 | a close lightning strike: a sharp tearing crack and a huge thunderclap, then a long deep rolling rumble across an open valley |
| `ice_crack` | one-shot | 2 s | ✅ ice_crack_01.mp3, ice_crack_02.mp3, ice_crack_03.mp3, ice_crack_04.mp3, ice_crack_05.mp3 | ice on a frozen river cracking and giving way under a heavy tank: a sharp groaning crack that runs away across the surface, then a heavy splash and plates of ice grinding together |
| `thunder_roll` | one-shot | 8 s | ✅ thunder_roll_01.mp3, thunder_roll_02.mp3, thunder_roll_03.mp3, thunder_roll_04.mp3, thunder_roll_05.mp3 | distant thunder, a long low rolling rumble that swells and fades over several seconds, heavy storm, far away |
| `wind_gust` | one-shot | 4 s | ✅ wind_gust_01.mp3, wind_gust_02.mp3, wind_gust_03.mp3, wind_gust_04.mp3, wind_gust_05.mp3 | a single strong gust of wind sweeping across open ground and past a tank, a rising roar and whoosh through grass and trees, flapping canvas, then dying away, outdoors |
| `thunder_distant` | one-shot | 9 s | ✅ thunder_distant_01.mp3, thunder_distant_02.mp3, thunder_distant_03.mp3, thunder_distant_04.mp3, thunder_distant_05.mp3 | thunder rolling in from very far away before a storm: a faint, deep, muffled rumble low on the horizon that grumbles on for several seconds, no crack, calm air |
| `hatch_open` | one-shot | 1.2 s | ✅ hatch_open_01.mp3, hatch_open_02.mp3, hatch_open_03.mp3, hatch_open_04.mp3, hatch_open_05.mp3 | a heavy steel tank hatch flung open from inside: the clunk of the latch, a hinge squeal and a loud ringing clang as the lid slams back against its stop, outdoors, close |
| `crew_shout` | one-shot | 2 s | ✅ crew_shout_01.mp3, crew_shout_02.mp3, crew_shout_03.mp3, crew_shout_04.mp3, crew_shout_05.mp3 | two soldiers shouting urgently to each other as they scramble out of a burning tank, panicked, coughing in smoke, words unclear, crackling fire behind, outdoors |
| `crew_medic` | one-shot | 2.5 s | ✅ crew_medic_01.mp3, crew_medic_02.mp3, crew_medic_03.mp3, crew_medic_04.mp3, crew_medic_05.mp3 | wounded American soldier on the ground shouting for help, hoarse and in pain, urgent: "Medic! Medic! I need a medic over here!", gunfire far off, outdoors |
| `crew_help` | one-shot | 2.5 s | ✅ crew_help_01.mp3, crew_help_02.mp3, crew_help_03.mp3, crew_help_04.mp3, crew_help_05.mp3 | wounded American tank crewman calling out weakly, in pain, desperate: "Help! I'm hit! Somebody help me!", outdoors |
| `vo_dustoff_down` | voice | 4.5 s | ✅ vo_dustoff_down_01.mp3, vo_dustoff_down_02.mp3, vo_dustoff_down_03.mp3, vo_dustoff_down_04.mp3, vo_dustoff_down_05.mp3 | male US Army platoon sergeant on military radio, urgent, the sound of a burning vehicle near him: "Sabre Four has hit a mine! The crew is out, three wounded. Dustoff is spinning up: get to them and hold that ground!", radio filter |
| `vo_dustoff_eta` | voice | 3 s | ✅ vo_dustoff_eta_01.mp3, vo_dustoff_eta_02.mp3, vo_dustoff_eta_03.mp3, vo_dustoff_eta_04.mp3, vo_dustoff_eta_05.mp3 | US Army medevac helicopter pilot on military radio, calm, rotor noise behind him: "Dustoff Two-One is airborne. E.T.A. two and a half minutes. Keep them alive till then.", radio filter |
| `vo_dustoff_contact` | voice | 2.5 s | ✅ vo_dustoff_contact_01.mp3, vo_dustoff_contact_02.mp3, vo_dustoff_contact_03.mp3, vo_dustoff_contact_04.mp3, vo_dustoff_contact_05.mp3 | male US soldier on military radio, shouting, gunfire around him: "Troops in the open! They're going for the wreck!", radio filter |
| `vo_dustoff_aa` | voice | 3.5 s | ✅ vo_dustoff_aa_01.mp3, vo_dustoff_aa_02.mp3, vo_dustoff_aa_03.mp3, vo_dustoff_aa_04.mp3, vo_dustoff_aa_05.mp3 | male US soldier on military radio, urgent: "More of them, east! An anti-aircraft gun with them: kill it before the bird comes in!", radio filter |
| `vo_dustoff_inbound` | voice | 2.5 s | ✅ vo_dustoff_inbound_01.mp3, vo_dustoff_inbound_02.mp3, vo_dustoff_inbound_03.mp3, vo_dustoff_inbound_04.mp3, vo_dustoff_inbound_05.mp3 | US Army medevac helicopter pilot on military radio, rotor noise behind him: "Dustoff Two-One inbound from the south, low. One minute.", radio filter |
| `vo_dustoff_final` | voice | 2.5 s | ✅ vo_dustoff_final_01.mp3, vo_dustoff_final_02.mp3, vo_dustoff_final_03.mp3, vo_dustoff_final_04.mp3, vo_dustoff_final_05.mp3 | US Army medevac helicopter pilot on military radio, loud rotor noise, tense: "Dustoff Two-One, short final. Keep their heads down!", radio filter |
| `vo_dustoff_land` | voice | 2.5 s | ✅ vo_dustoff_land_01.mp3, vo_dustoff_land_02.mp3, vo_dustoff_land_03.mp3, vo_dustoff_land_04.mp3, vo_dustoff_land_05.mp3 | US Army helicopter crew chief on military radio, shouting over rotor wash: "Dustoff is down! Medics are out. Get them aboard!", radio filter |
| `vo_dustoff_fire` | voice | 2.5 s | ✅ vo_dustoff_fire_01.mp3, vo_dustoff_fire_02.mp3, vo_dustoff_fire_03.mp3, vo_dustoff_fire_04.mp3, vo_dustoff_fire_05.mp3 | US Army medevac helicopter pilot on military radio, alarmed, rounds striking the airframe: "Dustoff taking fire! Clear that L.Z.!", radio filter |
| `vo_dustoff_lift` | voice | 3 s | ✅ vo_dustoff_lift_01.mp3, vo_dustoff_lift_02.mp3, vo_dustoff_lift_03.mp3, vo_dustoff_lift_04.mp3, vo_dustoff_lift_05.mp3 | US Army medevac helicopter pilot on military radio, rotor noise rising: "Dustoff lifting! We have your wounded. Thanks for the cover!", radio filter |
| `killcam_rewind` | one-shot | 1.6 s | ✅ killcam_rewind_01.mp3, killcam_rewind_02.mp3, killcam_rewind_03.mp3, killcam_rewind_04.mp3, killcam_rewind_05.mp3 | a cinematic rewind effect for an instant replay: a fast reversed whoosh that sweeps down in pitch, tape-spool chatter and a soft low thump as it stops, clean, no music |
| `killcam_impact` | one-shot | 3 s | ✅ killcam_impact_01.mp3, killcam_impact_02.mp3, killcam_impact_03.mp3, killcam_impact_04.mp3, killcam_impact_05.mp3 | a slow-motion tank round strike for a replay: a deep stretched boom, pitched down and drawn out, a ringing metallic hit and a long low rumble tailing off, cinematic, no music |
| `turret_strike` | one-shot | 1.4 s | ✅ turret_strike_01.mp3, turret_strike_02.mp3, turret_strike_03.mp3, turret_strike_04.mp3, turret_strike_05.mp3 | a tank turret or gun barrel swinging into a brick and concrete wall: a heavy dull thud of steel on masonry, a hollow ring of the steel, cracking plaster and bricks and grit pattering down, outdoors, close |
| `vo_gun_struck` | voice | 2.5 s | ✅ vo_gun_struck_01.mp3, vo_gun_struck_02.mp3, vo_gun_struck_03.mp3, vo_gun_struck_04.mp3, vo_gun_struck_05.mp3, vo_gun_struck_06.mp3 | male tank gunner shouting over intercom, annoyed: "Gun hit the wall! Tube's out of true!" |
| `vo_watch_gun` | voice | 1.5 s | ✅ vo_watch_gun_01.mp3, vo_watch_gun_02.mp3, vo_watch_gun_03.mp3, vo_watch_gun_04.mp3, vo_watch_gun_05.mp3 | male tank driver over intercom, sharp: "Watch the gun!" |
| `vo_bustle_hit` | voice | 1.5 s | ✅ vo_bustle_hit_01.mp3, vo_bustle_hit_02.mp3, vo_bustle_hit_03.mp3, vo_bustle_hit_04.mp3, vo_bustle_hit_05.mp3 | male tank loader over intercom, sharp: "Bustle hit the wall!" |
| `vo_hold_traverse` | voice | 2.5 s | ✅ vo_hold_traverse_01.mp3, vo_hold_traverse_02.mp3, vo_hold_traverse_03.mp3, vo_hold_traverse_04.mp3, vo_hold_traverse_05.mp3 | male US Army tank commander over intercom, sharp warning: "Gunner, hold your traverse! You're going to hit it!" |
| `vo_traverse_blocked` | voice | 1.8 s | ✅ vo_traverse_blocked_01.mp3, vo_traverse_blocked_02.mp3, vo_traverse_blocked_03.mp3, vo_traverse_blocked_04.mp3, vo_traverse_blocked_05.mp3 | male tank gunner over intercom, frustrated: "Traverse blocked!" |
| `vo_ua_belt_through` | voice | 3 s | ✅ vo_ua_belt_through_01.mp3, vo_ua_belt_through_02.mp3, vo_ua_belt_through_03.mp3, vo_ua_belt_through_04.mp3, vo_ua_belt_through_05.mp3, vo_ua_belt_through_06.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, urgent: "Through the belt. Strongpoint at the crossroads, ahead!", radio filter |
| `vo_ua_crossroads` | voice | 2.5 s | ✅ vo_ua_crossroads_01.mp3, vo_ua_crossroads_02.mp3, vo_ua_crossroads_03.mp3, vo_ua_crossroads_04.mp3, vo_ua_crossroads_05.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, fierce: "Crossroads clear! On to the village!", radio filter |
| `vo_ua_counter` | voice | 4.5 s | ✅ vo_ua_counter_01.mp3, vo_ua_counter_02.mp3, vo_ua_counter_03.mp3, vo_ua_counter_04.mp3, vo_ua_counter_05.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, urgent: "Village is ours. Drone sees armour from the north, counterattack! Hold the village!", radio filter |
| `vo_ua_counter_contact` | voice | 3.5 s | ✅ vo_ua_counter_contact_01.mp3, vo_ua_counter_contact_02.mp3, vo_ua_counter_contact_03.mp3, vo_ua_counter_contact_04.mp3, vo_ua_counter_contact_05.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, shouting: "Armour and a helicopter from the north! Here they come!", radio filter, gunfire behind |
| `vo_ua_tree_contact` | voice | 3.5 s | ✅ vo_ua_tree_contact_01.mp3, vo_ua_tree_contact_02.mp3, vo_ua_tree_contact_03.mp3, vo_ua_tree_contact_04.mp3, vo_ua_tree_contact_05.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, tense, wind behind: "Movement on the road from the north! Armour and infantry!", radio filter |
| `vo_ua_tree_more` | voice | 3.5 s | ✅ vo_ua_tree_more_01.mp3, vo_ua_tree_more_02.mp3, vo_ua_tree_more_03.mp3, vo_ua_tree_more_04.mp3, vo_ua_tree_more_05.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, shouting over gunfire: "Second assault, bigger! Infantry on foot in the trees!", radio filter |
| `vo_ua_tree_last` | voice | 3.5 s | ✅ vo_ua_tree_last_01.mp3, vo_ua_tree_last_02.mp3, vo_ua_tree_last_03.mp3, vo_ua_tree_last_04.mp3, vo_ua_tree_last_05.mp3 | Ukrainian army officer on military radio, speaking English with a Ukrainian accent, shouting, explosions behind: "Everything they have, and two helicopters! Hold the line!", radio filter |
| `vo_nato_contact` | voice | 4 s | ✅ vo_nato_contact_01.mp3, vo_nato_contact_02.mp3, vo_nato_contact_03.mp3, vo_nato_contact_04.mp3, vo_nato_contact_05.mp3 | male US Army officer on military radio, urgent: "Column on the east road, heading for the bridge! Weapons free on anything armed!", radio filter |
| `vo_nato_more` | voice | 3.5 s | ✅ vo_nato_more_01.mp3, vo_nato_more_02.mp3, vo_nato_more_03.mp3, vo_nato_more_04.mp3, vo_nato_more_05.mp3 | male US Army officer on military radio, shouting: "Second echelon, tanks and a gunship! Call the guns in on them!", radio filter |
| `vo_nato_last` | voice | 4 s | ✅ vo_nato_last_01.mp3, vo_nato_last_02.mp3, vo_nato_last_03.mp3, vo_nato_last_04.mp3, vo_nato_last_05.mp3 | male US Army officer on military radio, shouting over explosions: "Their main body! The brigade is ten minutes out, hold that bridge!", radio filter |
| `vo_nato_relief` | voice | 3 s | ✅ vo_nato_relief_01.mp3, vo_nato_relief_02.mp3, vo_nato_relief_03.mp3, vo_nato_relief_04.mp3, vo_nato_relief_05.mp3 | male US Army officer on military radio, relieved, calm: "Brigade is up. You held the bridge. Well done.", radio filter |
| `cookoff_pop` | one-shot | 1.5 s | ✅ cookoff_pop_01.mp3, cookoff_pop_02.mp3, cookoff_pop_03.mp3, cookoff_pop_04.mp3, cookoff_pop_05.mp3 | ammunition cooking off inside a burning tank wreck: a sharp muffled bang, a rattle of smaller cracks and a whoosh of flame, metal ringing, heard from 50 metres |
| `part_break` | one-shot | 1.2 s | ✅ part_break_01.mp3, part_break_02.mp3, part_break_03.mp3, part_break_04.mp3, part_break_05.mp3 | a piece of armour skirt or stowage box torn off a tank by a hit: a hard metallic clang, a rending tear of thin steel and the clatter of it tumbling over the ground |
| `train_horn` | one-shot | 4 s | ✅ train_horn_01.mp3, train_horn_02.mp3, train_horn_03.mp3, train_horn_04.mp3, train_horn_05.mp3 | a freight locomotive air horn: two long deep blasts and a short one, a loud two-tone chord, outdoors, echoing across open ground |
| `train_pass` | one-shot | 10 s | ✅ train_pass_01.mp3, train_pass_02.mp3, train_pass_03.mp3, train_pass_04.mp3, train_pass_05.mp3 | a long freight train passing close on steel rails: the diesel engine throbbing and then the clatter of wagon wheels over rail joints, rhythmic clack-clack, flanges squealing, fading away |
| `building_fire` | one-shot | 6 s | ✅ building_fire_01.mp3, building_fire_02.mp3, building_fire_03.mp3, building_fire_04.mp3, building_fire_05.mp3 | a house burning fiercely: a deep roaring fire, wood cracking and popping, glass breaking in the heat, timbers groaning, a beam crashing down, outdoors, medium distance |
| `bucket_splash` | one-shot | 1.5 s | ✅ bucket_splash_01.mp3, bucket_splash_02.mp3, bucket_splash_03.mp3, bucket_splash_04.mp3, bucket_splash_05.mp3 | a bucket of water thrown hard onto a burning wall: a slosh and splash, then a loud hiss of steam, outdoors, close |
| `train_derail` | one-shot | 9 s | ✅ train_derail_01.mp3, train_derail_02.mp3, train_derail_03.mp3, train_derail_04.mp3, train_derail_05.mp3 | a freight train derailing at speed: a shriek of steel wheels and brakes, then a long grinding crash of heavy wagons ploughing into the ground and slamming into each other, steel tearing and crumpling, ballast spraying, slowing to a groaning stop, outdoors, huge and close |
| `engine_stall` | one-shot | 3 s | ✅ engine_stall_01.mp3, engine_stall_02.mp3, engine_stall_03.mp3, engine_stall_04.mp3, engine_stall_05.mp3 | M1 Abrams gas turbine engine dying: the jet whine falling away in pitch with a coughing sputter, a last clank, then silence and a metallic tick as it cools, outdoors, close |
| `turbine_spool_up` | one-shot | 3 s | ✅ turbine_spool_up_01.mp3, turbine_spool_up_02.mp3, turbine_spool_up_03.mp3, turbine_spool_up_04.mp3, turbine_spool_up_05.mp3 | M1 Abrams gas turbine accelerating hard from idle: the jet whine rising steeply in pitch, a deepening exhaust roar building under it, the tank starting to move, outdoors, close |
| `turbine_spool_down` | one-shot | 3 s | ✅ turbine_spool_down_01.mp3, turbine_spool_down_02.mp3, turbine_spool_down_03.mp3, turbine_spool_down_04.mp3, turbine_spool_down_05.mp3 | M1 Abrams gas turbine throttling back from full power: the jet whine falling away in pitch, the exhaust roar sighing down to a steady idle, outdoors, close |
| `transmission_shift` | one-shot | 1 s | ✅ transmission_shift_01.mp3, transmission_shift_02.mp3, transmission_shift_03.mp3, transmission_shift_04.mp3, transmission_shift_05.mp3 | a heavy tank automatic transmission changing gear under a running gas turbine: a dull mechanical clunk, a brief dip and recovery in the turbine whine, outdoors, close |
| `turbine_rough` | loop | 8 s | ✅ turbine_rough_01.mp3, turbine_rough_02.mp3, turbine_rough_03.mp3, turbine_rough_04.mp3, turbine_rough_05.mp3, turbine_rough_06.mp3, turbine_rough_07.mp3, turbine_rough_08.mp3, turbine_rough_09.mp3, turbine_rough_10.mp3 | a damaged M1 Abrams gas turbine running rough: an uneven surging jet whine that wavers up and down, stuttering and sputtering, a loose panel rattling, outdoors, close, seamless loop |
| `turbine_wrecked` | loop | 8 s | ✅ turbine_wrecked_01.mp3, turbine_wrecked_02.mp3, turbine_wrecked_03.mp3, turbine_wrecked_04.mp3, turbine_wrecked_05.mp3 | a badly damaged tank gas turbine barely running: a grinding failing bearing screeching, metal scraping and rattling, a wheezing labouring whine, intermittent hissing, outdoors, close, seamless loop |
| `turbine_strain` | loop | 8 s | ✅ turbine_strain_01.mp3, turbine_strain_02.mp3, turbine_strain_03.mp3, turbine_strain_04.mp3, turbine_strain_05.mp3 | a tank gas turbine labouring and overheating: a strained high-pitched whine, a droning roar, ticking hot metal and a hissing cooling fan, outdoors, close, seamless loop |
| `turbine_surge` | one-shot | 1.5 s | ✅ turbine_surge_01.mp3, turbine_surge_02.mp3, turbine_surge_03.mp3, turbine_surge_04.mp3, turbine_surge_05.mp3 | a damaged gas turbine engine surging: a sharp compressor stall bang and cough, a burst of exhaust, the whine dipping then recovering, outdoors, close |
| `engine_start_cold` | one-shot | 7 s | ✅ engine_start_cold_01.mp3, engine_start_cold_02.mp3, engine_start_cold_03.mp3, engine_start_cold_04.mp3, engine_start_cold_05.mp3 | a frozen M1 Abrams gas turbine struggling to start in deep cold: the starter whirring and labouring, a failed light-off, then a cough and the jet whine finally spooling up to idle, outdoors, close |
| `ally_turbine_idle` | loop | 8 s | ✅ ally_turbine_idle_01.mp3, ally_turbine_idle_02.mp3, ally_turbine_idle_03.mp3, ally_turbine_idle_04.mp3, ally_turbine_idle_05.mp3 | another M1 Abrams tank idling about 30 metres away: a steady high gas turbine whine over a low rumble, heard from outside, stationary, outdoors, seamless loop |
| `ally_turbine_drive` | loop | 8 s | ✅ ally_turbine_drive_01.mp3, ally_turbine_drive_02.mp3, ally_turbine_drive_03.mp3, ally_turbine_drive_04.mp3, ally_turbine_drive_05.mp3 | another M1 Abrams tank driving past about 40 metres away: a loud gas turbine whine and roar with steel tracks clanking and squealing, heard from outside, outdoors, no doppler, seamless loop |
| `ally_turbine_spool` | one-shot | 2.5 s | ✅ ally_turbine_spool_01.mp3, ally_turbine_spool_02.mp3, ally_turbine_spool_03.mp3, ally_turbine_spool_04.mp3, ally_turbine_spool_05.mp3 | an M1 Abrams tank about 40 metres away moving off: its gas turbine whine rising sharply and the exhaust roar building, heard from outside, outdoors |
| `enemy_diesel_idle` | loop | 8 s | ✅ enemy_diesel_idle_01.mp3, enemy_diesel_idle_02.mp3, enemy_diesel_idle_03.mp3, enemy_diesel_idle_04.mp3, enemy_diesel_idle_05.mp3 | a Soviet T-72 tank idling about 30 metres away: a lumpy throbbing V-12 diesel engine, a deep uneven chug with a mechanical clatter, heard from outside, outdoors, seamless loop |
| `enemy_diesel_drive` | loop | 8 s | ✅ enemy_diesel_drive_01.mp3, enemy_diesel_drive_02.mp3, enemy_diesel_drive_03.mp3, enemy_diesel_drive_04.mp3, enemy_diesel_drive_05.mp3 | a Soviet T-72 tank driving past about 40 metres away: a loud labouring V-12 diesel roar with a rough throb, steel tracks clanking and squealing, heard from outside, outdoors, no doppler, seamless loop |
| `enemy_diesel_rev` | one-shot | 2.5 s | ✅ enemy_diesel_rev_01.mp3, enemy_diesel_rev_02.mp3, enemy_diesel_rev_03.mp3, enemy_diesel_rev_04.mp3, enemy_diesel_rev_05.mp3 | a Soviet T-72 tank about 40 metres away revving to move off: the V-12 diesel bellowing up from idle with a rough snarl and a puff of exhaust, heard from outside, outdoors |
| `technical_idle` | loop | 8 s | ✅ technical_idle_01.mp3, technical_idle_02.mp3, technical_idle_03.mp3, technical_idle_04.mp3, technical_idle_05.mp3 | a battered old Toyota pickup truck idling about 20 metres away: a tired four-cylinder engine ticking over unevenly, a rattling exhaust and loose metal, heard from outside, outdoors, seamless loop |
| `technical_drive` | loop | 8 s | ✅ technical_drive_01.mp3, technical_drive_02.mp3, technical_drive_03.mp3, technical_drive_04.mp3, technical_drive_05.mp3 | a battered old Toyota pickup truck driving fast over rough dirt about 30 metres away: a strained revving engine, a rattling exhaust, the bed and a mounted gun clanking over bumps, heard from outside, outdoors, no doppler, seamless loop |
| `technical_rev` | one-shot | 2 s | ✅ technical_rev_01.mp3, technical_rev_02.mp3, technical_rev_03.mp3, technical_rev_04.mp3, technical_rev_05.mp3 | a battered old pickup truck about 30 metres away pulling away hard: the engine revving up with a rough rasp, tyres spinning briefly on gravel, heard from outside, outdoors |
| `humvee_idle` | loop | 8 s | ✅ humvee_idle_01.mp3, humvee_idle_02.mp3, humvee_idle_03.mp3, humvee_idle_04.mp3, humvee_idle_05.mp3 | a US Army Humvee idling about 20 metres away: a deep clattering V8 diesel ticking over, a steady knock, heard from outside, outdoors, seamless loop |
| `humvee_drive` | loop | 8 s | ✅ humvee_drive_01.mp3, humvee_drive_02.mp3, humvee_drive_03.mp3, humvee_drive_04.mp3, humvee_drive_05.mp3 | a US Army Humvee driving past about 30 metres away: a gruff V8 diesel under load, the whine of a turbocharger and the hum of chunky off-road tyres, heard from outside, outdoors, no doppler, seamless loop |
| `humvee_rev` | one-shot | 2 s | ✅ humvee_rev_01.mp3, humvee_rev_02.mp3, humvee_rev_03.mp3, humvee_rev_04.mp3, humvee_rev_05.mp3 | a US Army Humvee about 30 metres away moving off: the V8 diesel gunning up with a gruff clatter and a turbo whistle, heard from outside, outdoors |
| `truck_diesel_idle` | loop | 8 s | ✅ truck_diesel_idle_01.mp3, truck_diesel_idle_02.mp3, truck_diesel_idle_03.mp3, truck_diesel_idle_04.mp3, truck_diesel_idle_05.mp3 | a big lorry idling about 25 metres away: a large six-cylinder diesel engine rumbling and knocking steadily, heard from outside, outdoors, seamless loop |
| `truck_diesel_drive` | loop | 8 s | ✅ truck_diesel_drive_01.mp3, truck_diesel_drive_02.mp3, truck_diesel_drive_03.mp3, truck_diesel_drive_04.mp3, truck_diesel_drive_05.mp3 | a heavy lorry driving past on a road about 30 metres away: a big diesel engine droning under load, a turbo whine, tyres roaring on tarmac, heard from outside, outdoors, no doppler, seamless loop |
| `truck_diesel_rev` | one-shot | 3 s | ✅ truck_diesel_rev_01.mp3, truck_diesel_rev_02.mp3, truck_diesel_rev_03.mp3, truck_diesel_rev_04.mp3, truck_diesel_rev_05.mp3 | a heavy lorry about 30 metres away pulling away: a big diesel engine labouring up through its revs with a deep growl, a puff of exhaust, heard from outside, outdoors |
| `truck_air_brake` | one-shot | 1.5 s | ✅ truck_air_brake_01.mp3, truck_air_brake_02.mp3, truck_air_brake_03.mp3, truck_air_brake_04.mp3, truck_air_brake_05.mp3 | a heavy lorry pulling up about 25 metres away: a short squeal of brakes then the sharp hiss of its air brakes releasing, heard from outside, outdoors |
| `moto_idle` | loop | 6 s | ✅ moto_idle_01.mp3, moto_idle_02.mp3, moto_idle_03.mp3, moto_idle_04.mp3, moto_idle_05.mp3 | a small old two-stroke motorcycle idling about 15 metres away: a thin popping, burbling single-cylinder engine ticking over unevenly, heard from outside, outdoors, seamless loop |
| `moto_drive` | loop | 6 s | ✅ moto_drive_01.mp3, moto_drive_02.mp3, moto_drive_03.mp3, moto_drive_04.mp3, moto_drive_05.mp3 | a small two-stroke motorcycle riding along a town street about 20 metres away: a nasal rasping buzz held at steady revs, a tinny rattling exhaust, heard from outside, outdoors, no doppler, seamless loop |
| `moto_rev` | one-shot | 2 s | ✅ moto_rev_01.mp3, moto_rev_02.mp3, moto_rev_03.mp3, moto_rev_04.mp3, moto_rev_05.mp3 | a small two-stroke motorcycle about 20 metres away pulling away: the engine snarling up through its revs with a high nasal whine and a puff of blue smoke, heard from outside, outdoors |
| `hind_turbine` | loop | 8 s | ✅ hind_turbine_01.mp3, hind_turbine_02.mp3, hind_turbine_03.mp3, hind_turbine_04.mp3, hind_turbine_05.mp3 | a Soviet Mi-24 Hind helicopter hovering about 150 metres away: the shrill whine of its twin gas turbines and a hot exhaust roar, the rotor beat faint under it, heard from the ground, outdoors, no doppler, seamless loop |
| `hind_turbine_load` | loop | 8 s | ✅ hind_turbine_load_01.mp3, hind_turbine_load_02.mp3, hind_turbine_load_03.mp3, hind_turbine_load_04.mp3, hind_turbine_load_05.mp3 | a Soviet Mi-24 Hind helicopter flying fast and low about 200 metres away: its twin gas turbines at full power, a harsh rising whine and a heavy exhaust roar, heard from the ground, outdoors, no doppler, seamless loop |
| `apache_turbine` | loop | 8 s | ✅ apache_turbine_01.mp3, apache_turbine_02.mp3, apache_turbine_03.mp3, apache_turbine_04.mp3, apache_turbine_05.mp3 | an AH-64 Apache helicopter hovering about 150 metres away: the steady whine of its twin turboshaft engines, a smooth exhaust hiss, the rotor beat faint under it, heard from the ground, outdoors, no doppler, seamless loop |
| `apache_turbine_load` | loop | 8 s | ✅ apache_turbine_load_01.mp3, apache_turbine_load_02.mp3, apache_turbine_load_03.mp3, apache_turbine_load_04.mp3, apache_turbine_load_05.mp3 | an AH-64 Apache helicopter making a fast attack run about 200 metres away: its turboshaft engines at full power, a strong rising whine and exhaust roar, heard from the ground, outdoors, no doppler, seamless loop |
| `blackhawk_turbine` | loop | 8 s | ✅ blackhawk_turbine_01.mp3, blackhawk_turbine_02.mp3, blackhawk_turbine_03.mp3, blackhawk_turbine_04.mp3, blackhawk_turbine_05.mp3 | a UH-60 Black Hawk helicopter idling on the ground at a landing zone about 40 metres away: its twin turbines whining at ground idle, the rotor turning slowly overhead with a soft whoosh, heard from outside, outdoors, seamless loop |
| `blackhawk_turbine_load` | loop | 8 s | ✅ blackhawk_turbine_load_01.mp3, blackhawk_turbine_load_02.mp3, blackhawk_turbine_load_03.mp3, blackhawk_turbine_load_04.mp3, blackhawk_turbine_load_05.mp3 | a UH-60 Black Hawk helicopter flying about 150 metres away: its twin turbines at flight power, a steady high whine and exhaust roar, heard from the ground, outdoors, no doppler, seamless loop |
| `blackhawk_spool_up` | one-shot | 5 s | ✅ blackhawk_spool_up_01.mp3, blackhawk_spool_up_02.mp3, blackhawk_spool_up_03.mp3, blackhawk_spool_up_04.mp3, blackhawk_spool_up_05.mp3 | a UH-60 Black Hawk helicopter about 40 metres away pulling pitch to lift off: the turbines spooling up to full power with a rising whine, the rotor beat quickening and deepening, a gust of rotor wash, heard from outside, outdoors |
| `blackhawk_spool_down` | one-shot | 5 s | ✅ blackhawk_spool_down_01.mp3, blackhawk_spool_down_02.mp3, blackhawk_spool_down_03.mp3, blackhawk_spool_down_04.mp3, blackhawk_spool_down_05.mp3 | a UH-60 Black Hawk helicopter about 40 metres away settling onto a landing zone: the turbines easing back from flight power to ground idle with a falling whine, the rotor beat slowing and softening, heard from outside, outdoors |
| `a10_engine` | loop | 8 s | ✅ a10_engine_01.mp3, a10_engine_02.mp3, a10_engine_03.mp3, a10_engine_04.mp3, a10_engine_05.mp3 | an A-10 Warthog jet flying about 400 metres away at cruise power: the distinctive hollow whistling whine of its twin turbofan engines over a broad roar, heard from the ground, outdoors, no doppler, steady, seamless loop |
| `a10_engine_power` | loop | 8 s | ✅ a10_engine_power_01.mp3, a10_engine_power_02.mp3, a10_engine_power_03.mp3, a10_engine_power_04.mp3, a10_engine_power_05.mp3 | an A-10 Warthog jet climbing away at full power about 400 metres away: its twin turbofans howling, a loud rising whistle and a heavy roar, heard from the ground, outdoors, no doppler, steady, seamless loop |
| `f117_engine` | loop | 8 s | ✅ f117_engine_01.mp3, f117_engine_02.mp3, f117_engine_03.mp3, f117_engine_04.mp3, f117_engine_05.mp3 | a jet bomber flying high overhead about a kilometre up: a dull, deep, distant rumbling roar with almost no whine, muffled by the distance, heard from the ground, outdoors, no doppler, steady, seamless loop |
| `tracks_crawl` | loop | 8 s | ✅ tracks_crawl_01.mp3, tracks_crawl_02.mp3, tracks_crawl_03.mp3, tracks_crawl_04.mp3, tracks_crawl_05.mp3 | heavy steel tank tracks creeping forward at walking pace: slow separate clanks of track links over the drive sprocket, creaking road wheels and squeaking idlers, slack track rattling, no engine, close, outdoors, seamless loop |
| `tracks_fast` | loop | 8 s | ✅ tracks_fast_01.mp3, tracks_fast_02.mp3, tracks_fast_03.mp3, tracks_fast_04.mp3, tracks_fast_05.mp3 | heavy steel tank tracks at full speed, about 65 km/h: a fast continuous metallic roar and whir of track links, a high squeal, rumbling road wheels and suspension thumping, no engine, close, outdoors, seamless loop |
| `tracks_hard` | loop | 8 s | ✅ tracks_hard_01.mp3, tracks_hard_02.mp3, tracks_hard_03.mp3, tracks_hard_04.mp3, tracks_hard_05.mp3 | heavy steel tank tracks running over asphalt and concrete: a sharp ringing clatter and slap of steel links and rubber pads on hard pavement, grit crunching, no engine, close, outdoors, seamless loop |
| `tracks_soft` | loop | 8 s | ✅ tracks_soft_01.mp3, tracks_soft_02.mp3, tracks_soft_03.mp3, tracks_soft_04.mp3, tracks_soft_05.mp3 | heavy tank tracks churning through deep sand, mud and snow: a muffled soft crunching and squelching, sand hissing off the track, clods thrown and pattering, dull track clanks, no engine, close, outdoors, seamless loop |
| `tracks_pivot` | loop | 6 s | ✅ tracks_pivot_01.mp3, tracks_pivot_02.mp3, tracks_pivot_03.mp3, tracks_pivot_04.mp3, tracks_pivot_05.mp3 | a 60 tonne tank pivot-turning on the spot: steel tracks scrubbing sideways over the ground with a loud grinding squeal and groan, links straining, dirt and gravel scraping, no engine, close, outdoors, seamless loop |
| `track_loose` | loop | 6 s | ✅ track_loose_01.mp3, track_loose_02.mp3, track_loose_03.mp3, track_loose_04.mp3, track_loose_05.mp3 | a damaged tank track, loose and broken, dragging and slapping as the tank limps along: heavy irregular steel slaps, links clanging against the hull and fenders, a scraping drag, no engine, close, outdoors, seamless loop |
| `track_slack` | one-shot | 1.5 s | ✅ track_slack_01.mp3, track_slack_02.mp3, track_slack_03.mp3, track_slack_04.mp3, track_slack_05.mp3 | a heavy tank moving off from a standstill: the slack in its steel tracks running out with one heavy clunk and a rattling clank of links pulling taut, close, outdoors |
| `track_skid` | one-shot | 2.5 s | ✅ track_skid_01.mp3, track_skid_02.mp3, track_skid_03.mp3, track_skid_04.mp3, track_skid_05.mp3 | a heavy tank braking hard from speed: steel tracks locking and sliding over the ground with a harsh grinding screech, gravel and dirt scraping and spraying, the hull lurching to a stop with a clunk, close, outdoors |
| `heavy_tracks` | loop | 8 s | ✅ heavy_tracks_01.mp3, heavy_tracks_02.mp3, heavy_tracks_03.mp3, heavy_tracks_04.mp3, heavy_tracks_05.mp3 | another heavy tank driving past about 40 metres away: only its steel tracks, a rhythmic deep clanking and squealing of track links and rumbling road wheels, heard from outside, no engine, outdoors, no doppler, seamless loop |
| `light_tracks` | loop | 8 s | ✅ light_tracks_01.mp3, light_tracks_02.mp3, light_tracks_03.mp3, light_tracks_04.mp3, light_tracks_05.mp3 | a light tracked armoured personnel carrier driving past about 40 metres away: only its tracks, a quicker, lighter, tinny rattle and clatter of thin track links, heard from outside, no engine, outdoors, no doppler, seamless loop |
| `hooves` | loop | 8 s | ✅ hooves_01.mp3, hooves_02.mp3, hooves_03.mp3, hooves_04.mp3, hooves_05.mp3 | a horse pulling a cart along a dirt road at a steady walk about 15 metres away: rhythmic clip-clop of hooves on packed earth and stones, harness jingling and leather creaking, outdoors, no doppler, seamless loop |
| `horse_idle` | loop | 10 s | ✅ horse_idle_01.mp3, horse_idle_02.mp3, horse_idle_03.mp3, horse_idle_04.mp3, horse_idle_05.mp3 | a cart horse standing in harness about 10 metres away: quiet breathing, an occasional soft snort, a hoof stamping and scraping, harness chains jingling, a tail swish, outdoors, seamless loop |
| `horse_snort` | one-shot | 1.5 s | ✅ horse_snort_01.mp3, horse_snort_02.mp3, horse_snort_03.mp3, horse_snort_04.mp3, horse_snort_05.mp3 | a horse snorting and blowing out through its nose as it starts to pull a cart, a harness jingle, outdoors, about 10 metres away |
| `cart_creak` | loop | 8 s | ✅ cart_creak_01.mp3, cart_creak_02.mp3, cart_creak_03.mp3, cart_creak_04.mp3, cart_creak_05.mp3 | an old wooden farm cart rolling along a rough dirt road: wooden wheels creaking and groaning, a dry axle squeaking, boards rattling, iron tyres crunching on stones, no horse, close, outdoors, seamless loop |
| `drone_buzz` | loop | 8 s | ✅ drone_buzz_01.mp3, drone_buzz_02.mp3, drone_buzz_03.mp3, drone_buzz_04.mp3, drone_buzz_05.mp3 | a large military quadcopter drone hovering and circling about 100 metres overhead: a steady high-pitched electric buzz and whine of four propellers, slowly wavering, heard from the ground, outdoors, no doppler, seamless loop |
| `spotter_plane` | loop | 8 s | ✅ spotter_plane_01.mp3, spotter_plane_02.mp3, spotter_plane_03.mp3, spotter_plane_04.mp3, spotter_plane_05.mp3 | a small single-engine propeller spotter plane circling high overhead, about 300 metres up: a distant droning buzz of a piston engine and propeller, slowly wavering as it banks, heard from the ground, outdoors, no doppler, seamless loop |
| `bike_chain` | loop | 6 s | ✅ bike_chain_01.mp3, bike_chain_02.mp3, bike_chain_03.mp3, bike_chain_04.mp3, bike_chain_05.mp3 | an old steel bicycle being pedalled along a dirt street about 5 metres away: the chain whirring and clicking over the sprockets, the pedal stroke creaking rhythmically, tyres crunching softly on grit, outdoors, no doppler, seamless loop |
| `bike_freewheel` | loop | 4 s | ✅ bike_freewheel_01.mp3, bike_freewheel_02.mp3, bike_freewheel_03.mp3, bike_freewheel_04.mp3, bike_freewheel_05.mp3 | a bicycle coasting without pedalling about 5 metres away: the rear freewheel hub ticking fast and evenly, a light tyre hiss, outdoors, no doppler, seamless loop |
| `step_hard` | one-shot | 0.5 s | ✅ step_hard_01.mp3, step_hard_02.mp3, step_hard_03.mp3, step_hard_04.mp3, step_hard_05.mp3 | a single footstep of a man in boots on an asphalt road or concrete: a crisp hard heel slap and a scuff of grit, one step only, close, outdoors |
| `step_dirt` | one-shot | 0.5 s | ✅ step_dirt_01.mp3, step_dirt_02.mp3, step_dirt_03.mp3, step_dirt_04.mp3, step_dirt_05.mp3 | a single footstep on dry packed earth and dusty dirt: a dull soft thud and a scuff of dust and small stones, one step only, close, outdoors |
| `step_sand` | one-shot | 0.5 s | ✅ step_sand_01.mp3, step_sand_02.mp3, step_sand_03.mp3, step_sand_04.mp3, step_sand_05.mp3 | a single footstep in dry loose desert sand: a soft muffled crunch and a slide of sand, one step only, close, outdoors |
| `step_gravel` | one-shot | 0.5 s | ✅ step_gravel_01.mp3, step_gravel_02.mp3, step_gravel_03.mp3, step_gravel_04.mp3, step_gravel_05.mp3 | a single footstep on loose gravel and rocky ground: a sharp crunch and the stones shifting and clicking, one step only, close, outdoors |
| `step_mud` | one-shot | 0.7 s | ✅ step_mud_01.mp3, step_mud_02.mp3, step_mud_03.mp3, step_mud_04.mp3, step_mud_05.mp3 | a single footstep in thick wet mud: a squelch as the foot sinks and a wet sucking pull as it comes out, one step only, close, outdoors |
| `step_snow` | one-shot | 0.6 s | ✅ step_snow_01.mp3, step_snow_02.mp3, step_snow_03.mp3, step_snow_04.mp3, step_snow_05.mp3 | a single footstep in fresh cold snow: a crisp squeaky compressing crunch, one step only, close, outdoors |
| `step_water` | one-shot | 0.7 s | ✅ step_water_01.mp3, step_water_02.mp3, step_water_03.mp3, step_water_04.mp3, step_water_05.mp3 | a single footstep splashing through ankle-deep water in a stream: a splash and the water swirling, one step only, close, outdoors |
| `step_floor` | one-shot | 0.5 s | ✅ step_floor_01.mp3, step_floor_02.mp3, step_floor_03.mp3, step_floor_04.mp3, step_floor_05.mp3 | a single footstep of a man in boots on a concrete floor or wooden boards inside a building or on a flat roof: a hollow knock with a little grit, one step only, close |
| `crawl_rustle` | one-shot | 0.8 s | ✅ crawl_rustle_01.mp3, crawl_rustle_02.mp3, crawl_rustle_03.mp3, crawl_rustle_04.mp3, crawl_rustle_05.mp3 | a soldier crawling on his belly over dirt: the rustle and scrape of his uniform and kit dragging over the ground, a rifle sling clinking, close, outdoors |
| `kit_rattle` | one-shot | 0.6 s | ✅ kit_rattle_01.mp3, kit_rattle_02.mp3, kit_rattle_03.mp3, kit_rattle_04.mp3, kit_rattle_05.mp3 | a running soldier's combat kit rattling for one stride: magazines in their pouches, a canteen and webbing buckles jingling and knocking, close, outdoors |
| `dog_growl` | one-shot | 1.5 s | ✅ dog_growl_01.mp3, dog_growl_02.mp3, dog_growl_03.mp3, dog_growl_04.mp3, dog_growl_05.mp3 | a dog growling low and menacing over its food, a deep rumbling snarl, close, outdoors |
| `dog_whine` | one-shot | 1.2 s | ✅ dog_whine_01.mp3, dog_whine_02.mp3, dog_whine_03.mp3, dog_whine_04.mp3, dog_whine_05.mp3 | a frightened dog whining and whimpering, high thin cries, close, outdoors |
| `dog_howl` | one-shot | 3 s | ✅ dog_howl_01.mp3, dog_howl_02.mp3, dog_howl_03.mp3, dog_howl_04.mp3, dog_howl_05.mp3 | a stray dog howling at night, a long mournful rising and falling howl, distant, quiet night, outdoors |
| `dog_pack` | one-shot | 2.5 s | ✅ dog_pack_01.mp3, dog_pack_02.mp3, dog_pack_03.mp3, dog_pack_04.mp3, dog_pack_05.mp3 | a pack of several stray dogs all barking at once, frantic overlapping barks, a city street, outdoors |
| `herd_hooves` | one-shot | 2.5 s | ✅ herd_hooves_01.mp3, herd_hooves_02.mp3, herd_hooves_03.mp3, herd_hooves_04.mp3, herd_hooves_05.mp3 | a herd of animals galloping away over dry ground, many hooves drumming, passing by, outdoors |
| `stock_bell` | one-shot | 1.2 s | ✅ stock_bell_01.mp3, stock_bell_02.mp3, stock_bell_03.mp3, stock_bell_04.mp3, stock_bell_05.mp3 | a single goat bell clanking as the animal moves, a dull hollow metal clank, hillside, outdoors, close |
| `boar_squeal` | one-shot | 1 s | ✅ boar_squeal_01.mp3, boar_squeal_02.mp3, boar_squeal_03.mp3, boar_squeal_04.mp3, boar_squeal_05.mp3 | a wild boar squealing in pain, a shrill piercing scream, forest, close |
| `bird_alarm` | one-shot | 1.5 s | ✅ bird_alarm_01.mp3, bird_alarm_02.mp3, bird_alarm_03.mp3, bird_alarm_04.mp3, bird_alarm_05.mp3 | a flock of small birds chattering in alarm as they burst from the trees, sharp rapid chirps, forest, outdoors |
| `crickets` | loop | 8 s | ✅ crickets_01.mp3, crickets_02.mp3, crickets_03.mp3, crickets_04.mp3, crickets_05.mp3 | crickets chirping on a warm still night, many of them near and far in the grass, steady rhythmic trills, quiet countryside, outdoors, seamless loop |
| `cicadas` | loop | 8 s | ✅ cicadas_01.mp3, cicadas_02.mp3, cicadas_03.mp3, cicadas_04.mp3, cicadas_05.mp3 | cicadas buzzing loudly in the midday heat, a dense pulsing electric drone from the trees and scrub, hot dry hillside, outdoors, seamless loop |
| `meadow_insects` | loop | 8 s | ✅ meadow_insects_01.mp3, meadow_insects_02.mp3, meadow_insects_03.mp3, meadow_insects_04.mp3, meadow_insects_05.mp3 | a summer meadow by day, grasshoppers ticking and rasping, bees and flies humming softly, light breeze in the grass, outdoors, seamless loop |
| `insect_flyby` | one-shot | 1.5 s | ✅ insect_flyby_01.mp3, insect_flyby_02.mp3, insect_flyby_03.mp3, insect_flyby_04.mp3, insect_flyby_05.mp3 | a large bee or beetle droning close past the ear and away, a buzzing doppler pass, outdoors, quiet background |
| `buzzard_mew` | one-shot | 2 s | ✅ buzzard_mew_01.mp3, buzzard_mew_02.mp3, buzzard_mew_03.mp3, buzzard_mew_04.mp3, buzzard_mew_05.mp3 | a common buzzard calling high overhead, a long plaintive mewing pee-yow, open hills, outdoors, some distance away |
| `eagle_cry` | one-shot | 2 s | ✅ eagle_cry_01.mp3, eagle_cry_02.mp3, eagle_cry_03.mp3, eagle_cry_04.mp3, eagle_cry_05.mp3 | a golden eagle calling high over a mountain valley, a few thin yelping kya cries, echoing slightly, outdoors, far away |
| `falcon_cry` | one-shot | 1.5 s | ✅ falcon_cry_01.mp3, falcon_cry_02.mp3, falcon_cry_03.mp3, falcon_cry_04.mp3, falcon_cry_05.mp3 | a falcon calling in flight over the desert, a rapid harsh kek-kek-kek, outdoors, some distance away |
| `kite_call` | one-shot | 2 s | ✅ kite_call_01.mp3, kite_call_02.mp3, kite_call_03.mp3, kite_call_04.mp3, kite_call_05.mp3 | a black kite calling over a city, a high whinnying trill, outdoors, some distance away, faint city noise |
| `raptor_stoop` | one-shot | 1.5 s | ✅ raptor_stoop_01.mp3, raptor_stoop_02.mp3, raptor_stoop_03.mp3, raptor_stoop_04.mp3, raptor_stoop_05.mp3 | a bird of prey diving past at speed, a rising rushing whoosh of air through folded wings, close, outdoors |
| `frogs` | loop | 8 s | ✅ frogs_01.mp3, frogs_02.mp3, frogs_03.mp3, frogs_04.mp3, frogs_05.mp3 | a chorus of frogs croaking by a river and ponds on a warm night, many frogs near and far, ribbits and deep croaks, quiet night, outdoors, seamless loop |
| `frog_plop` | one-shot | 0.5 s | ✅ frog_plop_01.mp3, frog_plop_02.mp3, frog_plop_03.mp3, frog_plop_04.mp3, frog_plop_05.mp3 | a frog jumping into a pond, a small plop and splash, close, outdoors |
| `snake_hiss` | one-shot | 1.4 s | ✅ snake_hiss_01.mp3, snake_hiss_02.mp3, snake_hiss_03.mp3, snake_hiss_04.mp3, snake_hiss_05.mp3 | a snake hissing a warning, a long sharp breathy hiss, close, outdoors, quiet background |
| `viper_rasp` | one-shot | 1.5 s | ✅ viper_rasp_01.mp3, viper_rasp_02.mp3, viper_rasp_03.mp3, viper_rasp_04.mp3, viper_rasp_05.mp3 | a saw-scaled viper rubbing its coils together in warning, a dry sizzling rasp like frying fat, desert sand, close, outdoors |
| `snake_slither` | one-shot | 1.4 s | ✅ snake_slither_01.mp3, snake_slither_02.mp3, snake_slither_03.mp3, snake_slither_04.mp3, snake_slither_05.mp3 | a snake slithering away fast through dry grass and sand, a soft rustling hiss of scales, close, outdoors |
| `lizard_scurry` | one-shot | 0.8 s | ✅ lizard_scurry_01.mp3, lizard_scurry_02.mp3, lizard_scurry_03.mp3, lizard_scurry_04.mp3, lizard_scurry_05.mp3 | a lizard skittering away fast over dry sand, stones and dead leaves, quick tiny scratching patter, close, outdoors |
| `lizard_hiss` | one-shot | 1.2 s | ✅ lizard_hiss_01.mp3, lizard_hiss_02.mp3, lizard_hiss_03.mp3, lizard_hiss_04.mp3, lizard_hiss_05.mp3 | a large desert spiny-tailed lizard hissing and lashing its tail against the sand in warning, a breathy hiss and a dry thwack, close, outdoors |
| `gecko_chirp` | one-shot | 1.2 s | ✅ gecko_chirp_01.mp3, gecko_chirp_02.mp3, gecko_chirp_03.mp3, gecko_chirp_04.mp3, gecko_chirp_05.mp3 | a house gecko chirping on a wall at night, a quick series of sharp clicking chik-chik-chik calls, quiet warm night, outdoors |
| `scorpion_hiss` | one-shot | 0.8 s | ✅ scorpion_hiss_01.mp3, scorpion_hiss_02.mp3, scorpion_hiss_03.mp3, scorpion_hiss_04.mp3, scorpion_hiss_05.mp3 | a scorpion stridulating in warning, a faint dry rasping hiss, very close, quiet desert night |
| `scorpion_scuttle` | one-shot | 1 s | ✅ scorpion_scuttle_01.mp3, scorpion_scuttle_02.mp3, scorpion_scuttle_03.mp3, scorpion_scuttle_04.mp3, scorpion_scuttle_05.mp3 | a scorpion scuttling over sand and small stones, faint rapid clicking of tiny legs, very close, quiet background |
| `bat_flutter` | one-shot | 0.8 s | ✅ bat_flutter_01.mp3, bat_flutter_02.mp3, bat_flutter_03.mp3, bat_flutter_04.mp3, bat_flutter_05.mp3 | a bat swerving close past the ear at night, a soft quick papery flutter of leathery wings, very close, quiet night, outdoors |
| `bat_squeak` | one-shot | 0.6 s | ✅ bat_squeak_01.mp3, bat_squeak_02.mp3, bat_squeak_03.mp3, bat_squeak_04.mp3, bat_squeak_05.mp3 | a bat squeaking as it hunts insects at night, a few thin high-pitched chirps, close, quiet night, outdoors |
| `owl_hoot` | one-shot | 3 s | ✅ owl_hoot_01.mp3, owl_hoot_02.mp3, owl_hoot_03.mp3, owl_hoot_04.mp3, owl_hoot_05.mp3 | a tawny owl hooting from woods at night, a long wavering hoo-hoo-hooooo, about 100 metres away, quiet night, outdoors |
| `eagle_owl_hoot` | one-shot | 2.5 s | ✅ eagle_owl_hoot_01.mp3, eagle_owl_hoot_02.mp3, eagle_owl_hoot_03.mp3, eagle_owl_hoot_04.mp3, eagle_owl_hoot_05.mp3 | an eagle owl calling from rocky hills at night, a deep booming two-note ooh-hu, about 150 metres away, quiet night, outdoors |
| `owl_screech` | one-shot | 2 s | ✅ owl_screech_01.mp3, owl_screech_02.mp3, owl_screech_03.mp3, owl_screech_04.mp3, owl_screech_05.mp3 | a barn owl screeching at night, a long harsh hissing shriek, about 80 metres away, quiet warm night, outdoors |
| `horse_neigh` | one-shot | 2 s | ✅ horse_neigh_01.mp3, horse_neigh_02.mp3, horse_neigh_03.mp3, horse_neigh_04.mp3, horse_neigh_05.mp3 | a horse neighing, a loud ringing whinny that rises and falls and carries across open fields, outdoors, about 30 metres away |
| `horse_nicker` | one-shot | 1.2 s | ✅ horse_nicker_01.mp3, horse_nicker_02.mp3, horse_nicker_03.mp3, horse_nicker_04.mp3, horse_nicker_05.mp3 | a horse giving a soft low nicker, a quiet fluttering rumble in its throat, very close, outdoors, calm |
| `horse_blow` | one-shot | 1.2 s | ✅ horse_blow_01.mp3, horse_blow_02.mp3, horse_blow_03.mp3, horse_blow_04.mp3, horse_blow_05.mp3 | a horse blowing out through its lips, a long loose fluttering snort, relaxed, close, outdoors |
| `horse_harness` | one-shot | 1.5 s | ✅ horse_harness_01.mp3, horse_harness_02.mp3, horse_harness_03.mp3, horse_harness_04.mp3, horse_harness_05.mp3 | a cart horse shaking its head in harness: a jingle of buckles and chains, the creak of leather straps, a hoof stamping on a dirt road, close, outdoors |
| `horse_scream` | one-shot | 2 s | ✅ horse_scream_01.mp3, horse_scream_02.mp3, horse_scream_03.mp3, horse_scream_04.mp3, horse_scream_05.mp3 | a frightened horse screaming, a shrill panicked whinny, hooves scrabbling and a harness jangling as it rears and plunges, outdoors |
| `horse_dying` | one-shot | 2.5 s | ✅ horse_dying_01.mp3, horse_dying_02.mp3, horse_dying_03.mp3, horse_dying_04.mp3, horse_dying_05.mp3 | a wounded horse crying out in pain, a harsh high squeal breaking into a groan, a heavy fall and a harness clattering, outdoors, not gory |
| `camel_grumble` | one-shot | 2 s | ✅ camel_grumble_01.mp3, camel_grumble_02.mp3, camel_grumble_03.mp3, camel_grumble_04.mp3, camel_grumble_05.mp3 | a camel grumbling and gurgling to itself while it grazes, a low bubbling rumble and a few grunts, close, desert, outdoors |
| `camel_chew` | one-shot | 2.5 s | ✅ camel_chew_01.mp3, camel_chew_02.mp3, camel_chew_03.mp3, camel_chew_04.mp3, camel_chew_05.mp3 | a camel chewing its cud, slow steady wet grinding and soft lip smacks, very close, quiet, desert |
| `camel_snort` | one-shot | 1 s | ✅ camel_snort_01.mp3, camel_snort_02.mp3, camel_snort_03.mp3, camel_snort_04.mp3, camel_snort_05.mp3 | a camel lifting its head and snorting in alarm, a sharp blast of air through its nostrils and a short grunt, close, desert, outdoors |
| `camel_bellow` | one-shot | 2.5 s | ✅ camel_bellow_01.mp3, camel_bellow_02.mp3, camel_bellow_03.mp3, camel_bellow_04.mp3, camel_bellow_05.mp3 | an alarmed camel bellowing as it lurches up and runs off, a loud deep roaring groan with a gurgle, outdoors, desert, about 20 metres away |
| `camel_run` | one-shot | 3 s | ✅ camel_run_01.mp3, camel_run_02.mp3, camel_run_03.mp3, camel_run_04.mp3, camel_run_05.mp3 | a few camels running away across soft sand: muffled heavy padded footfalls in a loping rhythm, sand thrown up, no hooves, no voices, outdoors |
| `goat_kid` | one-shot | 1 s | ✅ goat_kid_01.mp3, goat_kid_02.mp3, goat_kid_03.mp3, goat_kid_04.mp3, goat_kid_05.mp3 | a young goat kid bleating for its mother, a high thin wavering maa-aa, close, hillside, outdoors |
| `goat_snort` | one-shot | 0.8 s | ✅ goat_snort_01.mp3, goat_snort_02.mp3, goat_snort_03.mp3, goat_snort_04.mp3, goat_snort_05.mp3 | a goat lifting its head and giving a sharp alarm snort, a short explosive sneeze through the nose, close, hillside, outdoors |
| `goat_scream` | one-shot | 1.5 s | ✅ goat_scream_01.mp3, goat_scream_02.mp3, goat_scream_03.mp3, goat_scream_04.mp3, goat_scream_05.mp3 | a frightened goat screaming as the herd bolts, a loud harsh human-like yell, hooves clattering on stones, outdoors |
| `goat_dying` | one-shot | 1.8 s | ✅ goat_dying_01.mp3, goat_dying_02.mp3, goat_dying_03.mp3, goat_dying_04.mp3, goat_dying_05.mp3 | a wounded goat crying out, a harsh broken bleat fading to a groan, a body falling on stony ground, outdoors, not gory |
| `sheep_lamb` | one-shot | 1 s | ✅ sheep_lamb_01.mp3, sheep_lamb_02.mp3, sheep_lamb_03.mp3, sheep_lamb_04.mp3, sheep_lamb_05.mp3 | a lamb bleating for its mother, a high soft trembling baa, close, open hillside, outdoors |
| `sheep_flock` | one-shot | 3 s | ✅ sheep_flock_01.mp3, sheep_flock_02.mp3, sheep_flock_03.mp3, sheep_flock_04.mp3, sheep_flock_05.mp3 | a flock of sheep grazing on a hillside, many overlapping baas near and far, deep ewes and high lambs, a bell or two, outdoors, about 40 metres away |
| `sheep_stamp` | one-shot | 0.8 s | ✅ sheep_stamp_01.mp3, sheep_stamp_02.mp3, sheep_stamp_03.mp3, sheep_stamp_04.mp3, sheep_stamp_05.mp3 | a ewe stamping a front hoof on hard ground in warning and giving a short snort, close, outdoors |
| `sheep_alarm` | one-shot | 2 s | ✅ sheep_alarm_01.mp3, sheep_alarm_02.mp3, sheep_alarm_03.mp3, sheep_alarm_04.mp3, sheep_alarm_05.mp3 | a flock of sheep panicking and running: frightened bleating and a rush of many small hooves, outdoors |
| `sheep_dying` | one-shot | 1.8 s | ✅ sheep_dying_01.mp3, sheep_dying_02.mp3, sheep_dying_03.mp3, sheep_dying_04.mp3, sheep_dying_05.mp3 | a wounded sheep crying out, a weak choked bleat fading away, a body falling on grass, outdoors, not gory |
| `cow_calf` | one-shot | 1.2 s | ✅ cow_calf_01.mp3, cow_calf_02.mp3, cow_calf_03.mp3, cow_calf_04.mp3, cow_calf_05.mp3 | a young calf bawling for its mother, a high hoarse maa, close, a field, outdoors |
| `cow_low` | one-shot | 1.5 s | ✅ cow_low_01.mp3, cow_low_02.mp3, cow_low_03.mp3, cow_low_04.mp3, cow_low_05.mp3 | a cow giving a soft short low moo with its mouth closed, a contented rumbling mm-mm, very close, grazing, outdoors |
| `cow_chew` | one-shot | 2.5 s | ✅ cow_chew_01.mp3, cow_chew_02.mp3, cow_chew_03.mp3, cow_chew_04.mp3, cow_chew_05.mp3 | a cow tearing grass and chewing, the rip of grass stems and slow wet grinding, a breath through the nose, very close, quiet, outdoors |
| `cow_snort` | one-shot | 1 s | ✅ cow_snort_01.mp3, cow_snort_02.mp3, cow_snort_03.mp3, cow_snort_04.mp3, cow_snort_05.mp3 | a cow lifting its head in alarm, a loud blowing snort and a hoof scuffing the ground, close, outdoors |
| `cow_bellow` | one-shot | 2.5 s | ✅ cow_bellow_01.mp3, cow_bellow_02.mp3, cow_bellow_03.mp3, cow_bellow_04.mp3, cow_bellow_05.mp3 | frightened cattle bellowing as the herd breaks into a run, loud panicked moos and heavy hooves thudding, outdoors |
| `cow_dying` | one-shot | 2.5 s | ✅ cow_dying_01.mp3, cow_dying_02.mp3, cow_dying_03.mp3, cow_dying_04.mp3, cow_dying_05.mp3 | a wounded cow bellowing in pain, a long hoarse cry sinking to a groan, a heavy body falling, outdoors, not gory |
| `donkey_bray` | one-shot | 3 s | ✅ donkey_bray_01.mp3, donkey_bray_02.mp3, donkey_bray_03.mp3, donkey_bray_04.mp3, donkey_bray_05.mp3 | a donkey braying, a loud rasping hee-haw repeated several times, wheezing in and out, a village, outdoors, about 30 metres away |
| `donkey_grunt` | one-shot | 1.2 s | ✅ donkey_grunt_01.mp3, donkey_grunt_02.mp3, donkey_grunt_03.mp3, donkey_grunt_04.mp3, donkey_grunt_05.mp3 | a donkey grazing, a soft grunt and a fluttering snort, a tail swishing, very close, quiet, outdoors |
| `donkey_snort` | one-shot | 1 s | ✅ donkey_snort_01.mp3, donkey_snort_02.mp3, donkey_snort_03.mp3, donkey_snort_04.mp3, donkey_snort_05.mp3 | a donkey raising its head and blowing a sharp snort of alarm, ears up, a hoof stamping, close, outdoors |
| `donkey_alarm` | one-shot | 2 s | ✅ donkey_alarm_01.mp3, donkey_alarm_02.mp3, donkey_alarm_03.mp3, donkey_alarm_04.mp3, donkey_alarm_05.mp3 | a frightened donkey braying harshly as it trots away, a broken panicked hee-haw and quick hooves on hard ground, outdoors |
| `donkey_dying` | one-shot | 2 s | ✅ donkey_dying_01.mp3, donkey_dying_02.mp3, donkey_dying_03.mp3, donkey_dying_04.mp3, donkey_dying_05.mp3 | a wounded donkey crying out, a choked rasping bray that breaks off into a groan, a body falling, outdoors, not gory |
| `dog_gnaw` | one-shot | 2.5 s | ✅ dog_gnaw_01.mp3, dog_gnaw_02.mp3, dog_gnaw_03.mp3, dog_gnaw_04.mp3, dog_gnaw_05.mp3 | a dog tearing at and gnawing a carcass, wet chewing, a bone cracking, low contented grunts, very close, outdoors, not gory |
| `dog_snarl` | one-shot | 2 s | ✅ dog_snarl_01.mp3, dog_snarl_02.mp3, dog_snarl_03.mp3, dog_snarl_04.mp3, dog_snarl_05.mp3 | two stray dogs snarling and snapping at each other over food, vicious growls, a sharp yelp, a brief scuffle, close, outdoors |
| `dog_chase` | one-shot | 2.5 s | ✅ dog_chase_01.mp3, dog_chase_02.mp3, dog_chase_03.mp3, dog_chase_04.mp3, dog_chase_05.mp3 | a stray dog chasing a vehicle, frenzied rapid barking and yapping while running, paws on dirt, outdoors, moving past close |
| `dog_dying` | one-shot | 1.5 s | ✅ dog_dying_01.mp3, dog_dying_02.mp3, dog_dying_03.mp3, dog_dying_04.mp3, dog_dying_05.mp3 | a wounded dog crying out, a sharp yelp breaking into a long fading whimper, outdoors, not gory |
| `chicken_cluck` | one-shot | 1.5 s | ✅ chicken_cluck_01.mp3, chicken_cluck_02.mp3, chicken_cluck_03.mp3, chicken_cluck_04.mp3, chicken_cluck_05.mp3 | a few hens clucking contentedly as they peck about a dirt yard, soft bok-bok-bok, close, a village, outdoors |
| `chicken_bawk` | one-shot | 2 s | ✅ chicken_bawk_01.mp3, chicken_bawk_02.mp3, chicken_bawk_03.mp3, chicken_bawk_04.mp3, chicken_bawk_05.mp3 | a hen giving its loud egg song, buk-buk-buk-bukAAWK, repeated, a village yard, outdoors, about 10 metres away |
| `rooster_crow` | one-shot | 3 s | ✅ rooster_crow_01.mp3, rooster_crow_02.mp3, rooster_crow_03.mp3, rooster_crow_04.mp3, rooster_crow_05.mp3 | a rooster crowing, a loud cock-a-doodle-doo, a village, outdoors, about 30 metres away, a little echo off walls |
| `chicken_alert` | one-shot | 1.2 s | ✅ chicken_alert_01.mp3, chicken_alert_02.mp3, chicken_alert_03.mp3, chicken_alert_04.mp3, chicken_alert_05.mp3 | hens giving a low worried warning call, a rapid tuk-tuk-tuk-tuk rising to a high note, close, outdoors |
| `chicken_squawk` | one-shot | 2 s | ✅ chicken_squawk_01.mp3, chicken_squawk_02.mp3, chicken_squawk_03.mp3, chicken_squawk_04.mp3, chicken_squawk_05.mp3 | chickens scattering in panic, loud squawking and cackling, wings flapping hard, feathers flying, close, outdoors |
| `chicken_dying` | one-shot | 1 s | ✅ chicken_dying_01.mp3, chicken_dying_02.mp3, chicken_dying_03.mp3, chicken_dying_04.mp3, chicken_dying_05.mp3 | a chicken hit, one strangled squawk cut short and a flutter of wings, outdoors, not gory |
| `cat_meow` | one-shot | 1.2 s | ✅ cat_meow_01.mp3, cat_meow_02.mp3, cat_meow_03.mp3, cat_meow_04.mp3, cat_meow_05.mp3 | a street cat meowing, a plaintive drawn-out miaow, once or twice, a quiet village lane, outdoors, close |
| `cat_mew` | one-shot | 1 s | ✅ cat_mew_01.mp3, cat_mew_02.mp3, cat_mew_03.mp3, cat_mew_04.mp3, cat_mew_05.mp3 | a kitten mewing, thin high little mews, very close, outdoors |
| `cat_yowl` | one-shot | 3 s | ✅ cat_yowl_01.mp3, cat_yowl_02.mp3, cat_yowl_03.mp3, cat_yowl_04.mp3, cat_yowl_05.mp3 | two tomcats yowling at each other at night, a long eerie wailing caterwaul rising and falling, then a burst of spitting, a village at night, outdoors, about 20 metres away |
| `cat_hiss` | one-shot | 1 s | ✅ cat_hiss_01.mp3, cat_hiss_02.mp3, cat_hiss_03.mp3, cat_hiss_04.mp3, cat_hiss_05.mp3 | a frightened cat hissing and spitting, a sharp hiss and a low growl, then scrabbling claws as it bolts, close, outdoors |
| `cat_dying` | one-shot | 1.2 s | ✅ cat_dying_01.mp3, cat_dying_02.mp3, cat_dying_03.mp3, cat_dying_04.mp3, cat_dying_05.mp3 | a cat hit, a short shrill screech cut off, outdoors, not gory |
| `crowd_roar` | one-shot | 3 s | ✅ crowd_roar_01.mp3, crowd_roar_02.mp3, crowd_roar_03.mp3, crowd_roar_04.mp3, crowd_roar_05.mp3 | an angry crowd surging forward, a rising roar of many voices, men shouting, whistles, running feet, a city street, outdoors |
| `crowd_chant` | one-shot | 4 s | ✅ crowd_chant_01.mp3, crowd_chant_02.mp3, crowd_chant_03.mp3, crowd_chant_04.mp3, crowd_chant_05.mp3 | a large angry crowd chanting a short slogan in unison, rhythmic, with clapping and fists, words indistinct (no recognisable language), a street, outdoors, about 20 metres away |
| `crowd_jeer` | one-shot | 2.5 s | ✅ crowd_jeer_01.mp3, crowd_jeer_02.mp3, crowd_jeer_03.mp3, crowd_jeer_04.mp3, crowd_jeer_05.mp3 | a crowd jeering and whooping after a stone hits a tank, mocking cheers, shrill whistles, laughter, outdoors, close |
| `crowd_grief` | one-shot | 4 s | ✅ crowd_grief_01.mp3, crowd_grief_02.mp3, crowd_grief_03.mp3, crowd_grief_04.mp3, crowd_grief_05.mp3 | a crowd of villagers finding one of their own killed, women wailing and keening, men shouting in grief and fury, outdoors, about 20 metres away, no clear words |
| `dawn_chorus` | loop | 8 s | ✅ dawn_chorus_01.mp3, dawn_chorus_02.mp3, dawn_chorus_03.mp3, dawn_chorus_04.mp3, dawn_chorus_05.mp3 | the dawn chorus at first light, many small songbirds singing at once from the trees and bushes near and far, bright trills and warbles, no traffic, outdoors, seamless loop |
| `blackbird_song` | one-shot | 2.5 s | ✅ blackbird_song_01.mp3, blackbird_song_02.mp3, blackbird_song_03.mp3, blackbird_song_04.mp3, blackbird_song_05.mp3 | a blackbird singing a rich, slow, fluting phrase from a treetop in a wood, about 30 metres away, outdoors, quiet |
| `cuckoo_call` | one-shot | 1.5 s | ✅ cuckoo_call_01.mp3, cuckoo_call_02.mp3, cuckoo_call_03.mp3, cuckoo_call_04.mp3, cuckoo_call_05.mp3 | a cuckoo calling cu-coo once, soft and hollow, from woods across a valley, about 80 metres away, outdoors |
| `woodpecker_drum` | one-shot | 1.5 s | ✅ woodpecker_drum_01.mp3, woodpecker_drum_02.mp3, woodpecker_drum_03.mp3, woodpecker_drum_04.mp3, woodpecker_drum_05.mp3 | a woodpecker drumming on a dead branch, one fast hollow rattle of knocks, in a wood, about 40 metres away, outdoors |
| `lark_song` | one-shot | 3 s | ✅ lark_song_01.mp3, lark_song_02.mp3, lark_song_03.mp3, lark_song_04.mp3, lark_song_05.mp3 | a skylark singing high over open grassland, a long fast bubbling warble from up in the sky, outdoors, open country, quiet |
| `partridge_call` | one-shot | 2 s | ✅ partridge_call_01.mp3, partridge_call_02.mp3, partridge_call_03.mp3, partridge_call_04.mp3, partridge_call_05.mp3 | a chukar partridge calling from rocky hillside, a run of loud chuck chuck chukar notes, echoing a little, outdoors, about 50 metres away |
| `dove_coo` | one-shot | 2.5 s | ✅ dove_coo_01.mp3, dove_coo_02.mp3, dove_coo_03.mp3, dove_coo_04.mp3, dove_coo_05.mp3 | a dove cooing softly from a tree near some houses, a gentle three-note coo-COO-coo, warm still day, outdoors, about 20 metres away |
| `pigeon_coo` | one-shot | 2 s | ✅ pigeon_coo_01.mp3, pigeon_coo_02.mp3, pigeon_coo_03.mp3, pigeon_coo_04.mp3, pigeon_coo_05.mp3 | a feral pigeon cooing on a rooftop, a low throaty burbling coo, a village, outdoors, close |
| `sparrow_chatter` | one-shot | 2 s | ✅ sparrow_chatter_01.mp3, sparrow_chatter_02.mp3, sparrow_chatter_03.mp3, sparrow_chatter_04.mp3, sparrow_chatter_05.mp3 | a gang of house sparrows chirping and chattering in a bush by a house, busy cheeps, a village, outdoors, close |
| `bulbul_song` | one-shot | 2 s | ✅ bulbul_song_01.mp3, bulbul_song_02.mp3, bulbul_song_03.mp3, bulbul_song_04.mp3, bulbul_song_05.mp3 | a common bulbul singing from a garden tree, a short cheerful liquid bubbling phrase, warm day, outdoors, about 20 metres away |
| `gull_cry` | one-shot | 2 s | ✅ gull_cry_01.mp3, gull_cry_02.mp3, gull_cry_03.mp3, gull_cry_04.mp3, gull_cry_05.mp3 | seagulls crying over a beach, a few loud yelping kyow calls, a little surf behind, outdoors, about 40 metres away |
| `pigeon_flush` | one-shot | 2 s | ✅ pigeon_flush_01.mp3, pigeon_flush_02.mp3, pigeon_flush_03.mp3, pigeon_flush_04.mp3, pigeon_flush_05.mp3 | a flock of pigeons bursting up off a roof in alarm, a loud clatter of many wings, then flapping away, a village, outdoors, about 30 metres away |
| `crow_alarm` | one-shot | 1.5 s | ✅ crow_alarm_01.mp3, crow_alarm_02.mp3, crow_alarm_03.mp3, crow_alarm_04.mp3, crow_alarm_05.mp3 | several carrion crows bursting up off the ground in alarm, a rapid volley of harsh cawing and a clatter of wingbeats, close, outdoors |
| `crow_flock` | one-shot | 4 s | ✅ crow_flock_01.mp3, crow_flock_02.mp3, crow_flock_03.mp3, crow_flock_04.mp3, crow_flock_05.mp3 | a small flock of crows wheeling overhead, cawing back and forth to each other, harsh calls fading in and out, some distance away, outdoors, countryside |
| `crow_squabble` | one-shot | 1.5 s | ✅ crow_squabble_01.mp3, crow_squabble_02.mp3, crow_squabble_03.mp3, crow_squabble_04.mp3, crow_squabble_05.mp3 | two crows squabbling on the ground, rattling croaks and a harsh caw, a quick flurry of wings and a hop, close, outdoors |
| `crow_peck` | one-shot | 1 s | ✅ crow_peck_01.mp3, crow_peck_02.mp3, crow_peck_03.mp3, crow_peck_04.mp3, crow_peck_05.mp3 | a crow pecking and tugging at something on the ground, dry little taps and pulls, a rustle of feathers, very close, quiet, outdoors |
| `vulture_takeoff` | one-shot | 2 s | ✅ vulture_takeoff_01.mp3, vulture_takeoff_02.mp3, vulture_takeoff_03.mp3, vulture_takeoff_04.mp3, vulture_takeoff_05.mp3 | a large vulture labouring up off the ground: a few slow, heavy, deep wingbeats like a beaten rug, a scrape of feet, close, outdoors, dry and windy |
| `vulture_land` | one-shot | 1.5 s | ✅ vulture_land_01.mp3, vulture_land_02.mp3, vulture_land_03.mp3, vulture_land_04.mp3, vulture_land_05.mp3 | a large vulture landing: a broad whoosh as its wings flare and spill air, then a heavy thump and shuffle of feet on dry ground, close, outdoors |
| `vulture_grunt` | one-shot | 1.2 s | ✅ vulture_grunt_01.mp3, vulture_grunt_02.mp3, vulture_grunt_03.mp3, vulture_grunt_04.mp3, vulture_grunt_05.mp3 | a vulture feeding, a low guttural grunt and a wet rasping croak, close, outdoors, desert |
| `vulture_whoosh` | one-shot | 2 s | ✅ vulture_whoosh_01.mp3, vulture_whoosh_02.mp3, vulture_whoosh_03.mp3, vulture_whoosh_04.mp3, vulture_whoosh_05.mp3 | a big vulture gliding low past overhead on fixed wings, a soft rising and falling rush of air through long flight feathers, no calls, outdoors |
| `vulture_squabble` | one-shot | 2.5 s | ✅ vulture_squabble_01.mp3, vulture_squabble_02.mp3, vulture_squabble_03.mp3, vulture_squabble_04.mp3, vulture_squabble_05.mp3 | two vultures fighting over a place at a carcass: loud hisses, harsh grunting squeals, a beating of big wings and scuffling feet, close, outdoors |
| `crate_latch` | one-shot | 1 s | ✅ crate_latch_01.mp3, crate_latch_02.mp3, crate_latch_03.mp3, crate_latch_04.mp3, crate_latch_05.mp3 | a soldier flipping open the metal latches on a wooden ammunition crate and lifting the inner lid: two springy steel clacks and a wooden creak, close, outdoors |
| `shell_tube` | one-shot | 1.2 s | ✅ shell_tube_01.mp3, shell_tube_02.mp3, shell_tube_03.mp3, shell_tube_04.mp3, shell_tube_05.mp3 | a 120mm tank round pulled out of its fibreboard packing tube: a cap twisted off with a pop, a long hollow sliding scrape, close, outdoors |
| `loader_grunt` | one-shot | 0.8 s | ✅ loader_grunt_01.mp3, loader_grunt_02.mp3, loader_grunt_03.mp3, loader_grunt_04.mp3, loader_grunt_05.mp3 | a soldier grunting with effort as he hefts a heavy armful of tank rounds, a short breathy grunt, no words, close, outdoors |
| `hull_climb` | one-shot | 1.5 s | ✅ hull_climb_01.mp3, hull_climb_02.mp3, hull_climb_03.mp3, hull_climb_04.mp3, hull_climb_05.mp3 | a soldier in boots scrambling up onto the hull of a tank: hollow steel footsteps, a hand slapping a grab handle, gear rattling, close, outdoors |
| `bustle_open` | one-shot | 1.2 s | ✅ bustle_open_01.mp3, bustle_open_02.mp3, bustle_open_03.mp3, bustle_open_04.mp3, bustle_open_05.mp3 | the armoured ammunition door on a tank turret bustle swinging up: a heavy steel hinge creak and the hiss of a gas strut, a clunk as it locks open, close, outdoors |
| `bustle_shut` | one-shot | 1 s | ✅ bustle_shut_01.mp3, bustle_shut_02.mp3, bustle_shut_03.mp3, bustle_shut_04.mp3, bustle_shut_05.mp3 | the armoured ammunition door on a tank turret bustle pulled down shut: a heavy steel slam and two latches snapping home, close, outdoors |
| `rack_latch` | one-shot | 0.5 s | ✅ rack_latch_01.mp3, rack_latch_02.mp3, rack_latch_03.mp3, rack_latch_04.mp3, rack_latch_05.mp3 | the spring retaining latch on a tank ammunition rack snapping shut over a round, a crisp metallic click, close |
| `crate_toss` | one-shot | 1.5 s | ✅ crate_toss_01.mp3, crate_toss_02.mp3, crate_toss_03.mp3, crate_toss_04.mp3, crate_toss_05.mp3 | an empty wooden ammunition crate tossed onto a pile of others: a hollow wooden clatter and a bounce, close, outdoors, dirt ground |
| `pallet_thud` | one-shot | 1.5 s | ✅ pallet_thud_01.mp3, pallet_thud_02.mp3, pallet_thud_03.mp3, pallet_thud_04.mp3, pallet_thud_05.mp3 | a pallet of heavy wooden ammunition crates set down hard on dry ground from a helicopter sling: a deep wooden thud, crates creaking and shifting, dust, outdoors |
| `chinook_rotor` | one-shot | 4 s | ✅ chinook_rotor_01.mp3, chinook_rotor_02.mp3, chinook_rotor_03.mp3, chinook_rotor_04.mp3, chinook_rotor_05.mp3 | a CH-47 Chinook twin-rotor helicopter flying low nearby: a deep heavy double thudding of two big rotors beating slightly out of step, a turbine whine, rotor wash, outdoors, seamless loop |
| `winch` | one-shot | 3 s | ✅ winch_01.mp3, winch_02.mp3, winch_03.mp3, winch_04.mp3, winch_05.mp3 | a helicopter cargo hook and sling taking up the weight of a load: a creak of straps tightening, a metallic clunk and strain, heard under heavy rotor noise, outdoors |
| `sling_release` | one-shot | 1.5 s | ✅ sling_release_01.mp3, sling_release_02.mp3, sling_release_03.mp3, sling_release_04.mp3, sling_release_05.mp3 | a helicopter cargo hook releasing a sling load: a sharp metallic clack of the hook opening and the slap of heavy straps falling onto wooden crates, outdoors |
| `ammo_crate` | one-shot | 1.5 s | ✅ ammo_crate_01.mp3, ammo_crate_02.mp3, ammo_crate_03.mp3, ammo_crate_04.mp3, ammo_crate_05.mp3 | a soldier cracking open a wooden ammunition crate: the snap of a metal band being cut, latches flipped, a heavy hinged lid thrown back, close, outdoors |
| `shell_stow` | one-shot | 1.2 s | ✅ shell_stow_01.mp3, shell_stow_02.mp3, shell_stow_03.mp3, shell_stow_04.mp3, shell_stow_05.mp3 | a 120mm tank round in its fibre tube handed up and slid into a steel ammunition rack in a tank turret: a hollow scrape and a solid metallic clunk as it seats, close, outdoors |
| `hatch_close` | one-shot | 1 s | ✅ hatch_close_01.mp3, hatch_close_02.mp3, hatch_close_03.mp3, hatch_close_04.mp3, hatch_close_05.mp3 | a heavy steel tank hatch pulled shut from inside: a hinge creak and a solid ringing clang, the latch thrown, outdoors, close |
| `vo_resupply_request` | voice | 4 s | ✅ vo_resupply_request_01.mp3, vo_resupply_request_02.mp3, vo_resupply_request_03.mp3, vo_resupply_request_04.mp3, vo_resupply_request_05.mp3, vo_resupply_request_06.mp3, vo_resupply_request_07.mp3, vo_resupply_request_08.mp3 | male US Army tank commander on military radio, the tank engine idling behind him, urgent but controlled: "Hauler, Hauler. Request emergency resupply, class five, main gun, at my position, over.", radio filter |
| `vo_resupply_eta` | voice | 4 s | ✅ vo_resupply_eta_01.mp3, vo_resupply_eta_02.mp3, vo_resupply_eta_03.mp3, vo_resupply_eta_04.mp3, vo_resupply_eta_05.mp3, vo_resupply_eta_06.mp3, vo_resupply_eta_07.mp3, vo_resupply_eta_08.mp3 | US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "Roger. Wheels up with a full load. E.T.A. under a minute. Pop smoke if you need to.", radio filter |
| `vo_resupply_final` | voice | 3 s | ✅ vo_resupply_final_01.mp3, vo_resupply_final_02.mp3, vo_resupply_final_03.mp3, vo_resupply_final_04.mp3, vo_resupply_final_05.mp3, vo_resupply_final_06.mp3, vo_resupply_final_07.mp3, vo_resupply_final_08.mp3 | US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: loud: "Hauler Two-Six, short final with your load. Keep your heads down.", radio filter |
| `vo_resupply_release` | voice | 4 s | ✅ vo_resupply_release_01.mp3, vo_resupply_release_02.mp3, vo_resupply_release_03.mp3, vo_resupply_release_04.mp3, vo_resupply_release_05.mp3, vo_resupply_release_06.mp3, vo_resupply_release_07.mp3, vo_resupply_release_08.mp3 | US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "Load is on the deck. Releasing. Hauler is R.T.B. Good hunting.", radio filter |
| `vo_resupply_wait` | voice | 3 s | ✅ vo_resupply_wait_01.mp3, vo_resupply_wait_02.mp3, vo_resupply_wait_03.mp3, vo_resupply_wait_04.mp3, vo_resupply_wait_05.mp3, vo_resupply_wait_06.mp3, vo_resupply_wait_07.mp3, vo_resupply_wait_08.mp3 | US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "Negative. Hauler is turning around for another lift. Wait one.", radio filter |
| `vo_resupply_nodz` | voice | 3.5 s | ✅ vo_resupply_nodz_01.mp3, vo_resupply_nodz_02.mp3, vo_resupply_nodz_03.mp3, vo_resupply_nodz_04.mp3, vo_resupply_nodz_05.mp3, vo_resupply_nodz_06.mp3, vo_resupply_nodz_07.mp3, vo_resupply_nodz_08.mp3 | US Army CH-47 Chinook pilot on military radio, calm, heavy twin-rotor noise behind him: "No safe drop zone at your position. Move to open ground.", radio filter |
| `vo_resupply_low` | voice | 3.5 s | ✅ vo_resupply_low_01.mp3, vo_resupply_low_02.mp3, vo_resupply_low_03.mp3, vo_resupply_low_04.mp3, vo_resupply_low_05.mp3, vo_resupply_low_06.mp3, vo_resupply_low_07.mp3, vo_resupply_low_08.mp3 | male US Army tank loader over the intercom, a little worried: "Main gun rounds running low, sir. Call Hauler for a resupply." |
| `vo_resupply_full` | voice | 2 s | ✅ vo_resupply_full_01.mp3, vo_resupply_full_02.mp3, vo_resupply_full_03.mp3, vo_resupply_full_04.mp3, vo_resupply_full_05.mp3, vo_resupply_full_06.mp3, vo_resupply_full_07.mp3, vo_resupply_full_08.mp3 | male US Army tank loader over the intercom, matter-of-fact: "We're fully stowed, sir. No need." |
| `vo_resupply_go` | voice | 2.5 s | ✅ vo_resupply_go_01.mp3, vo_resupply_go_02.mp3, vo_resupply_go_03.mp3, vo_resupply_go_04.mp3, vo_resupply_go_05.mp3, vo_resupply_go_06.mp3, vo_resupply_go_07.mp3, vo_resupply_go_08.mp3 | male US Army tank commander over the intercom, brisk: "Loader, gunner, go get it. Make it quick." |
| `vo_resupply_stow` | voice | 3 s | ✅ vo_resupply_stow_01.mp3, vo_resupply_stow_02.mp3, vo_resupply_stow_03.mp3, vo_resupply_stow_04.mp3, vo_resupply_stow_05.mp3, vo_resupply_stow_06.mp3, vo_resupply_stow_07.mp3, vo_resupply_stow_08.mp3 | male US Army tank loader outdoors beside the tank, a helicopter fading away behind, a little out of breath: "Going in the ready rack. Keep 'em coming!" |
| `vo_resupply_abort` | voice | 2 s | ✅ vo_resupply_abort_01.mp3, vo_resupply_abort_02.mp3, vo_resupply_abort_03.mp3, vo_resupply_abort_04.mp3, vo_resupply_abort_05.mp3, vo_resupply_abort_06.mp3, vo_resupply_abort_07.mp3, vo_resupply_abort_08.mp3 | male US Army tank loader outdoors, shouting, alarmed, the tank engine revving: "Tank's moving! Mounting up!" |
| `vo_resupply_done` | voice | 4 s | ✅ vo_resupply_done_01.mp3, vo_resupply_done_02.mp3, vo_resupply_done_03.mp3, vo_resupply_done_04.mp3, vo_resupply_done_05.mp3, vo_resupply_done_06.mp3, vo_resupply_done_07.mp3, vo_resupply_done_08.mp3 | male US Army tank commander over the intercom, satisfied: "Resupply complete. All rounds stowed, machine guns topped up. Crew up, let's go." |
| `vo_resupply_part` | voice | 2.5 s | ✅ vo_resupply_part_01.mp3, vo_resupply_part_02.mp3, vo_resupply_part_03.mp3, vo_resupply_part_04.mp3, vo_resupply_part_05.mp3, vo_resupply_part_06.mp3, vo_resupply_part_07.mp3, vo_resupply_part_08.mp3 | male US Army tank commander over the intercom, terse: "That's all we could get. It'll have to do." |
| `repair_work` | one-shot | 2 s | ✅ repair_work_01.mp3, repair_work_02.mp3, repair_work_03.mp3, repair_work_04.mp3, repair_work_05.mp3 | two soldiers repairing a tank in the field: a hammer ringing on steel, a wrench ratcheting, a short burst of cutting torch hiss, grunts of effort, outdoors |
| `barrier_hit` | one-shot | 1.5 s | ✅ barrier_hit_01.mp3, barrier_hit_02.mp3, barrier_hit_03.mp3, barrier_hit_04.mp3, barrier_hit_05.mp3 | a heavy tank running into a concrete anti-tank barrier: a deep dull concrete thud, steel hull groan, a scrape and a shower of gravel, close |
| `dust_devil` | one-shot | 8 s | ✅ dust_devil_01.mp3, dust_devil_02.mp3, dust_devil_03.mp3, dust_devil_04.mp3, dust_devil_05.mp3 | a dust devil passing in a desert: a rising and falling hollow whirl of wind with hissing sand and the rattle of small debris, outdoors, no voices |
| `vo_engine_warn_hot` | voice | 3 s | ✅ vo_engine_warn_hot_01.mp3, vo_engine_warn_hot_02.mp3, vo_engine_warn_hot_03.mp3, vo_engine_warn_hot_04.mp3, vo_engine_warn_hot_05.mp3 | male US Army tank driver over intercom, urgent: "Engine temperature is climbing, ease off!" |
| `vo_engine_warn_cold` | voice | 3 s | ✅ vo_engine_warn_cold_01.mp3, vo_engine_warn_cold_02.mp3, vo_engine_warn_cold_03.mp3, vo_engine_warn_cold_04.mp3, vo_engine_warn_cold_05.mp3 | male US Army tank driver over intercom, urgent: "The oil is thickening, keep her moving!" |
| `vo_engine_overheated` | voice | 3.5 s | ✅ vo_engine_overheated_01.mp3, vo_engine_overheated_02.mp3, vo_engine_overheated_03.mp3, vo_engine_overheated_04.mp3, vo_engine_overheated_05.mp3 | male US Army tank driver over intercom, alarmed: "Engine has overheated! Shutting down to cool!" |
| `vo_engine_frozen` | voice | 3.5 s | ✅ vo_engine_frozen_01.mp3, vo_engine_frozen_02.mp3, vo_engine_frozen_03.mp3, vo_engine_frozen_04.mp3, vo_engine_frozen_05.mp3 | male US Army tank driver over intercom, alarmed: "The engine has frozen! Trying to restart!" |
| `vo_engine_back` | voice | 3 s | ✅ vo_engine_back_01.mp3, vo_engine_back_02.mp3, vo_engine_back_03.mp3, vo_engine_back_04.mp3, vo_engine_back_05.mp3 | male US Army tank driver over intercom, relieved: "Engine is back. We are moving." |
| `vo_crew_on_it` | voice | 2.5 s | ✅ vo_crew_on_it_01.mp3, vo_crew_on_it_02.mp3, vo_crew_on_it_03.mp3, vo_crew_on_it_04.mp3, vo_crew_on_it_05.mp3 | male US Army tank crewman over intercom: "On it. Hold still." (the crew going out to repair) |
| `vo_crew_stop_first` | voice | 2.5 s | ✅ vo_crew_stop_first_01.mp3, vo_crew_stop_first_02.mp3, vo_crew_stop_first_03.mp3, vo_crew_stop_first_04.mp3, vo_crew_stop_first_05.mp3 | male US Army tank driver over intercom: "We have to stop first." |
| `vo_crew_under_fire` | voice | 2.5 s | ✅ vo_crew_under_fire_01.mp3, vo_crew_under_fire_02.mp3, vo_crew_under_fire_03.mp3, vo_crew_under_fire_04.mp3, vo_crew_under_fire_05.mp3 | male US Army tank crewman over intercom, sharp: "Not while we are under fire!" |
| `vo_crew_track_back` | voice | 2.5 s | ✅ vo_crew_track_back_01.mp3, vo_crew_track_back_02.mp3, vo_crew_track_back_03.mp3, vo_crew_track_back_04.mp3, vo_crew_track_back_05.mp3 | male US Army tank driver over intercom, pleased: "The track is back on." |
| `vo_crew_turret_ok` | voice | 2.5 s | ✅ vo_crew_turret_ok_01.mp3, vo_crew_turret_ok_02.mp3, vo_crew_turret_ok_03.mp3, vo_crew_turret_ok_04.mp3, vo_crew_turret_ok_05.mp3 | male US Army tank gunner over intercom: "Turret drive is working." |
| `vo_crew_repairs_done` | voice | 3 s | ✅ vo_crew_repairs_done_01.mp3, vo_crew_repairs_done_02.mp3, vo_crew_repairs_done_03.mp3, vo_crew_repairs_done_04.mp3, vo_crew_repairs_done_05.mp3 | male US Army tank crewman over intercom: "Repairs done." (the hull percentage is shown on screen, not spoken) |
| `vo_crew_morale_low` | voice | 2.5 s | ✅ vo_crew_morale_low_01.mp3, vo_crew_morale_low_02.mp3, vo_crew_morale_low_03.mp3, vo_crew_morale_low_04.mp3, vo_crew_morale_low_05.mp3 | male US Army tank crewman over intercom, tired and flat: "Morale is low." |
| `vo_crew_morale_broken` | voice | 3 s | ✅ vo_crew_morale_broken_01.mp3, vo_crew_morale_broken_02.mp3, vo_crew_morale_broken_03.mp3, vo_crew_morale_broken_04.mp3, vo_crew_morale_broken_05.mp3 | male US Army tank crewman over intercom, near panic: "We can't take much more of this!" |
| `vo_crew_ice_cracking` | voice | 3 s | ✅ vo_crew_ice_cracking_01.mp3, vo_crew_ice_cracking_02.mp3, vo_crew_ice_cracking_03.mp3, vo_crew_ice_cracking_04.mp3, vo_crew_ice_cracking_05.mp3 | male US Army tank driver over intercom, shouting: "Ice is cracking under us! Get off it!" |
| `bridge_creak` | one-shot | 3 s | ✅ bridge_creak_01.mp3, bridge_creak_02.mp3, bridge_creak_03.mp3, bridge_creak_04.mp3, bridge_creak_05.mp3 | a damaged old stone arch bridge groaning under strain, deep grinding of masonry, stones cracking and shifting, grit trickling, outdoors, close |
| `bridge_fall` | one-shot | 6 s | ✅ bridge_fall_01.mp3, bridge_fall_02.mp3, bridge_fall_03.mp3, bridge_fall_04.mp3, bridge_fall_05.mp3 | a stone bridge span collapsing into a river, a thunderous crack, huge blocks of masonry tumbling and crashing into deep water, enormous splashes, rumble fading, outdoors |
| `big_splash` | one-shot | 2 s | ✅ big_splash_01.mp3, big_splash_02.mp3, big_splash_03.mp3, big_splash_04.mp3, big_splash_05.mp3 | a huge heavy object plunging into a river, deep whoomp of water, big splash and spray falling back, outdoors, close |
| `metal_crunch` | one-shot | 2 s | ✅ metal_crunch_01.mp3, metal_crunch_02.mp3, metal_crunch_03.mp3, metal_crunch_04.mp3, metal_crunch_05.mp3 | a heavy armoured vehicle crashing down onto rocks after a fall, deep metal crunch and slam, steel groaning, water sloshing, close |
| `rope_snap` | one-shot | 1 s | ✅ rope_snap_01.mp3, rope_snap_02.mp3, rope_snap_03.mp3, rope_snap_04.mp3, rope_snap_05.mp3 | a thick hemp rope snapping under load, a sharp twang and whip crack, then creaking wood, outdoors, close |
| `plank_break` | one-shot | 1 s | ✅ plank_break_01.mp3, plank_break_02.mp3, plank_break_03.mp3, plank_break_04.mp3, plank_break_05.mp3 | a wooden plank splintering and breaking, sharp crack of dry timber, splinters, outdoors, close |
| `stall_crush` | one-shot | 2 s | ✅ stall_crush_01.mp3, stall_crush_02.mp3, stall_crush_03.mp3, stall_crush_04.mp3, stall_crush_05.mp3 | a market stall smashed flat by a vehicle: wooden poles snapping, canvas tearing, crates and fruit and pots spilling and clattering onto the street, close |
| `market_chatter` | one-shot | 6 s | ✅ market_chatter_01.mp3, market_chatter_02.mp3, market_chatter_03.mp3, market_chatter_04.mp3, market_chatter_05.mp3 | a busy open-air market in a small town, many voices talking and haggling, vendors calling out, no clear words, footsteps, a few clinks, outdoors |
| `bike_bell` | one-shot | 1 s | ✅ bike_bell_01.mp3, bike_bell_02.mp3, bike_bell_03.mp3, bike_bell_04.mp3, bike_bell_05.mp3 | an old bicycle bell ringing twice, bright ding-ding, outdoors in a street, close |
| `moped_pass` | one-shot | 3 s | ✅ moped_pass_01.mp3, moped_pass_02.mp3, moped_pass_03.mp3, moped_pass_04.mp3, moped_pass_05.mp3 | a small two-stroke motorbike buzzing past in a town street, nasal rasping engine, doppler as it goes by, outdoors |
| `moped_horn` | one-shot | 0.8 s | ✅ moped_horn_01.mp3, moped_horn_02.mp3, moped_horn_03.mp3, moped_horn_04.mp3, moped_horn_05.mp3 | a small motorbike horn, a thin nasal beep beep, outdoors, close |
| `vo_sappers` | voice | 2.5 s | ✅ vo_sappers_01.mp3, vo_sappers_02.mp3, vo_sappers_03.mp3, vo_sappers_04.mp3, vo_sappers_05.mp3 | male soldier on military radio, urgent: "Sappers on the bridge! They're going to blow it!", radio filter |
| `vo_charge_set` | voice | 2.5 s | ✅ vo_charge_set_01.mp3, vo_charge_set_02.mp3, vo_charge_set_03.mp3, vo_charge_set_04.mp3, vo_charge_set_05.mp3 | male soldier on military radio, alarmed: "Charge is set on the bridge! Hit it, or get clear!", radio filter |
| `fuse_hiss` | one-shot | 2 s | ✅ fuse_hiss_01.mp3, fuse_hiss_02.mp3, fuse_hiss_03.mp3, fuse_hiss_04.mp3, fuse_hiss_05.mp3 | a demolition time fuse lit: a sharp click and pop, then a fizzing, sputtering hiss of burning safety fuse, close, outdoors |
| `demolition` | one-shot | 6 s | ✅ demolition_01.mp3, demolition_02.mp3, demolition_03.mp3, demolition_04.mp3, demolition_05.mp3 | a large demolition charge detonating on a stone bridge, an enormous sharp blast and concussion, masonry blown apart, heavy stones raining down into a river, long echo down a valley |
| `avlb_launch` | one-shot | 6 s | ✅ avlb_launch_01.mp3, avlb_launch_02.mp3, avlb_launch_03.mp3, avlb_launch_04.mp3, avlb_launch_05.mp3 | an armoured bridge-launching vehicle unfolding its scissor bridge: a loud hydraulic whine rising and falling, heavy steel hinges groaning, chains and clanks, diesel engine idling under it, outdoors, close |
| `bridge_clank` | one-shot | 2 s | ✅ bridge_clank_01.mp3, bridge_clank_02.mp3, bridge_clank_03.mp3, bridge_clank_04.mp3, bridge_clank_05.mp3 | a huge steel military bridge section set down onto stone, a deep heavy metallic clang and thud, a rattle of steel, short ring, outdoors, close |
| `vo_avlb_coming` | voice | 3 s | ✅ vo_avlb_coming_01.mp3, vo_avlb_coming_02.mp3, vo_avlb_coming_03.mp3, vo_avlb_coming_04.mp3, vo_avlb_coming_05.mp3 | male soldier on military radio: "Bridge layer coming up the road behind you. Keep their heads down!", radio filter |
| `vo_enemy_wavering` | voice | 2.5 s | ✅ vo_enemy_wavering_01.mp3, vo_enemy_wavering_02.mp3, vo_enemy_wavering_03.mp3, vo_enemy_wavering_04.mp3, vo_enemy_wavering_05.mp3 | male US Army tank commander over intercom, focused: "They're wavering. Keep the pressure on!" |
| `vo_enemy_breaking` | voice | 2.5 s | ✅ vo_enemy_breaking_01.mp3, vo_enemy_breaking_02.mp3, vo_enemy_breaking_03.mp3, vo_enemy_breaking_04.mp3, vo_enemy_breaking_05.mp3 | male US Army tank commander over intercom, excited: "They're breaking! The enemy is running!" |
| `vo_enemy_pulling_back` | voice | 2 s | ✅ vo_enemy_pulling_back_01.mp3, vo_enemy_pulling_back_02.mp3, vo_enemy_pulling_back_03.mp3, vo_enemy_pulling_back_04.mp3, vo_enemy_pulling_back_05.mp3 | male soldier on military radio: "Enemy armour is pulling back!", radio filter |
| `vo_enemy_surrender_vehicle` | voice | 3.5 s | ✅ vo_enemy_surrender_vehicle_01.mp3, vo_enemy_surrender_vehicle_02.mp3, vo_enemy_surrender_vehicle_03.mp3, vo_enemy_surrender_vehicle_04.mp3, vo_enemy_surrender_vehicle_05.mp3 | male soldier on military radio, urgent: "White flag! The crew is surrendering! Cease fire on that vehicle!", radio filter |
| `vo_enemy_surrender` | voice | 3 s | ✅ vo_enemy_surrender_01.mp3, vo_enemy_surrender_02.mp3, vo_enemy_surrender_03.mp3, vo_enemy_surrender_04.mp3, vo_enemy_surrender_05.mp3 | male soldier on military radio, urgent: "Hands up out there! Infantry surrendering! Check your fire!", radio filter |
| `vo_check_fire_pow` | voice | 2.5 s | ✅ vo_check_fire_pow_01.mp3, vo_check_fire_pow_02.mp3, vo_check_fire_pow_03.mp3, vo_check_fire_pow_04.mp3, vo_check_fire_pow_05.mp3 | male US Army officer on military radio, shouting, angry: "Cease fire! Cease fire! They were surrendering!", radio filter |
| `grenade_blast` | one-shot | 1.6 s | ✅ grenade_blast_01.mp3, grenade_blast_02.mp3, grenade_blast_03.mp3, grenade_blast_04.mp3, grenade_blast_05.mp3 | a hand grenade exploding on open ground nearby: a sharp, cracking bang, much smaller than a shell, a quick burst of dirt and fragments whizzing, short echo, outdoors |
| `blackhawk_rotor` | one-shot | 4 s | ✅ blackhawk_rotor_01.mp3, blackhawk_rotor_02.mp3, blackhawk_rotor_03.mp3, blackhawk_rotor_04.mp3, blackhawk_rotor_05.mp3 | a UH-60 Black Hawk helicopter hovering low nearby: a deep, heavy four-blade rotor thump, turbine whine, rotor wash blasting sand, outdoors, seamless loop |
| `airframe_hit` | one-shot | 0.8 s | ✅ airframe_hit_01.mp3, airframe_hit_02.mp3, airframe_hit_03.mp3, airframe_hit_04.mp3, airframe_hit_05.mp3 | rifle and machine gun bullets punching through the thin aluminium skin of a helicopter: sharp metallic pops and tinny bangs, a short burst, outdoors |
| `tree_fall` | one-shot | 3 s | ✅ tree_fall_01.mp3, tree_fall_02.mp3, tree_fall_03.mp3, tree_fall_04.mp3, tree_fall_05.mp3 | a tree snapped by a tank: a loud splintering crack of the trunk, creaking wood, then the crash and swish of branches hitting the ground, outdoors |
| `vehicle_rollover` | one-shot | 2.5 s | ✅ vehicle_rollover_01.mp3, vehicle_rollover_02.mp3, vehicle_rollover_03.mp3, vehicle_rollover_04.mp3, vehicle_rollover_05.mp3 | an armoured vehicle rolling onto its side: grinding steel, a huge heavy crunch and thud into dirt, loose equipment clattering, outdoors, close |
| `vo_casevac_coming` | voice | 4 s | ✅ vo_casevac_coming_01.mp3, vo_casevac_coming_02.mp3, vo_casevac_coming_03.mp3, vo_casevac_coming_04.mp3, vo_casevac_coming_05.mp3 | US Army medevac helicopter pilot on military radio, rotor noise behind him, urgent: "Dustoff is on the way for your wounded, one minute out. Secure the landing zone!", radio filter |
| `vo_casevac_inbound` | voice | 3 s | ✅ vo_casevac_inbound_01.mp3, vo_casevac_inbound_02.mp3, vo_casevac_inbound_03.mp3, vo_casevac_inbound_04.mp3, vo_casevac_inbound_05.mp3 | US Army medevac helicopter pilot on military radio, loud rotor noise: "Dustoff inbound, low and fast. Keep that landing zone clear!", radio filter |
| `vo_casevac_down` | voice | 2.5 s | ✅ vo_casevac_down_01.mp3, vo_casevac_down_02.mp3, vo_casevac_down_03.mp3, vo_casevac_down_04.mp3, vo_casevac_down_05.mp3 | male US soldier on military radio, shouting, horrified, an explosion behind him: "Dustoff is down! The medevac is down!", radio filter |
| `pole_crack` | one-shot | 1.5 s | ✅ pole_crack_01.mp3, pole_crack_02.mp3, pole_crack_03.mp3, pole_crack_04.mp3, pole_crack_05.mp3 | a wooden telephone pole snapping: a sharp, loud splintering crack of thick timber breaking, creaking fibres tearing, outdoors, close |
| `pole_fall` | one-shot | 2.5 s | ✅ pole_fall_01.mp3, pole_fall_02.mp3, pole_fall_03.mp3, pole_fall_04.mp3, pole_fall_05.mp3 | a heavy wooden utility pole crashing to the ground: a deep thud into dirt, the crossarm and glass insulators smashing, slack wires twanging and slapping, outdoors |
| `wire_snap` | one-shot | 1.2 s | ✅ wire_snap_01.mp3, wire_snap_02.mp3, wire_snap_03.mp3, wire_snap_04.mp3, wire_snap_05.mp3 | a taut overhead power cable snapping under strain: a sharp metallic twang and a whipping whoosh as the loose end lashes away, outdoors |
| `arc_bang` | one-shot | 1.5 s | ✅ arc_bang_01.mp3, arc_bang_02.mp3, arc_bang_03.mp3, arc_bang_04.mp3, arc_bang_05.mp3 | a high voltage power line fault: a violent electric arc flash, a loud crackling bang like a gunshot with a buzzing, sizzling tail, outdoors |
| `arc_buzz` | one-shot | 2 s | ✅ arc_buzz_01.mp3, arc_buzz_02.mp3, arc_buzz_03.mp3, arc_buzz_04.mp3, arc_buzz_05.mp3 | a live downed power line arcing on wet ground: an angry crackling, sputtering electric buzz and sizzle, sparks popping, irregular, outdoors, close |
| `electrocute` | one-shot | 1.5 s | ✅ electrocute_01.mp3, electrocute_02.mp3, electrocute_03.mp3, electrocute_04.mp3, electrocute_05.mp3 | a person touching a live power line: a loud electric zap and harsh buzzing crackle, a body thrown to the ground with a thud, no voice |
| `vo_bail_own` | voice | 2.5 s | ✅ vo_bail_own_01.mp3, vo_bail_own_02.mp3, vo_bail_own_03.mp3, vo_bail_own_04.mp3, vo_bail_own_05.mp3 | male US Army tank crewman over the tank intercom, urgent, in pain: "Crew's out! We've got wounded! Medic!" (the player's own tank knocked out, crew bailing out) |
| `vo_bail_wing` | voice | 3 s | ✅ vo_bail_wing_01.mp3, vo_bail_wing_02.mp3, vo_bail_wing_03.mp3, vo_bail_wing_04.mp3, vo_bail_wing_05.mp3 | male soldier on military radio, urgent, shouting over gunfire: "Crew is out, we have wounded! We need a medic!" (a wingman's crew bailing out) |
| `vo_crew_down` | voice | 1.5 s | ✅ vo_crew_down_01.mp3, vo_crew_down_02.mp3, vo_crew_down_03.mp3, vo_crew_down_04.mp3, vo_crew_down_05.mp3 | male soldier on military radio, shocked: "A tank crewman is down!" |
| `vo_support_down` | voice | 1.5 s | ✅ vo_support_down_01.mp3, vo_support_down_02.mp3, vo_support_down_03.mp3, vo_support_down_04.mp3, vo_support_down_05.mp3 | male soldier on military radio, shocked: "A support soldier is down!" |
| `vo_roe_civ` | voice | 2 s | ✅ vo_roe_civ_01.mp3, vo_roe_civ_02.mp3, vo_roe_civ_03.mp3, vo_roe_civ_04.mp3, vo_roe_civ_05.mp3 | male US Army officer on military radio, shouting, angry: "Civilian casualties! Check fire!" |
| `vo_roe_friendly` | voice | 2 s | ✅ vo_roe_friendly_01.mp3, vo_roe_friendly_02.mp3, vo_roe_friendly_03.mp3, vo_roe_friendly_04.mp3, vo_roe_friendly_05.mp3 | male US Army officer on military radio, shouting: "Friendly fire! Check fire, check fire!" |
| `vo_roe_livestock` | voice | 2 s | ✅ vo_roe_livestock_01.mp3, vo_roe_livestock_02.mp3, vo_roe_livestock_03.mp3, vo_roe_livestock_04.mp3, vo_roe_livestock_05.mp3 | male US Army officer on military radio, annoyed: "Livestock killed! Check fire!" |
| `vo_roe_civ_vehicle` | voice | 2.5 s | ✅ vo_roe_civ_vehicle_01.mp3, vo_roe_civ_vehicle_02.mp3, vo_roe_civ_vehicle_03.mp3, vo_roe_civ_vehicle_04.mp3, vo_roe_civ_vehicle_05.mp3 | male US Army officer on military radio, angry: "Civilian vehicle destroyed! Check fire!" |
| `vo_roe_friendly_vehicle` | voice | 2.5 s | ✅ vo_roe_friendly_vehicle_01.mp3, vo_roe_friendly_vehicle_02.mp3, vo_roe_friendly_vehicle_03.mp3, vo_roe_friendly_vehicle_04.mp3, vo_roe_friendly_vehicle_05.mp3 | male US Army officer on military radio, shouting: "Friendly vehicle destroyed! Check fire!" |
| `vo_smoke` | voice | 1.5 s | ✅ vo_smoke_01.mp3, vo_smoke_02.mp3, vo_smoke_03.mp3, vo_smoke_04.mp3, vo_smoke_05.mp3 | male US Army tank commander over the tank intercom, sharp: "Smoke, smoke, smoke!" (firing the smoke grenade launchers) |
| `vo_smoke_empty` | voice | 1.5 s | ✅ vo_smoke_empty_01.mp3, vo_smoke_empty_02.mp3, vo_smoke_empty_03.mp3, vo_smoke_empty_04.mp3, vo_smoke_empty_05.mp3 | male US Army tank crewman over the tank intercom: "Smoke launchers empty." |
| `vo_wing_smoke` | voice | 2.5 s | ✅ vo_wing_smoke_01.mp3, vo_wing_smoke_02.mp3, vo_wing_smoke_03.mp3, vo_wing_smoke_04.mp3, vo_wing_smoke_05.mp3 | male tank wingman on military radio, urgent: "Smoke, smoke. Breaking contact." |
| `vo_wing_flank` | voice | 2.5 s | ✅ vo_wing_flank_01.mp3, vo_wing_flank_02.mp3, vo_wing_flank_03.mp3, vo_wing_flank_04.mp3, vo_wing_flank_05.mp3 | male tank wingman on military radio, calm but quick, engine noise behind: "Moving to flank. Cover me." |
| `vo_flank` | voice | 2.5 s | ✅ vo_flank_01.mp3, vo_flank_02.mp3, vo_flank_03.mp3, vo_flank_04.mp3, vo_flank_05.mp3 | male US Army tank commander over the tank intercom, urgent: "Contact! Tank swinging wide for our flank!" |
| `vo_flare_shot` | voice | 2.5 s | ✅ vo_flare_shot_01.mp3, vo_flare_shot_02.mp3, vo_flare_shot_03.mp3, vo_flare_shot_04.mp3, vo_flare_shot_05.mp3 | male artillery radio operator on military radio, calm: "Illumination, shot. Stand by." |
| `vo_enemy_arty` | voice | 2.5 s | ✅ vo_enemy_arty_01.mp3, vo_enemy_arty_02.mp3, vo_enemy_arty_03.mp3, vo_enemy_arty_04.mp3, vo_enemy_arty_05.mp3 | male US Army tank commander over the tank intercom, shouting: "Incoming! Enemy artillery! Get us out of here!" |
| `vo_train_hit` | voice | 1.5 s | ✅ vo_train_hit_01.mp3, vo_train_hit_02.mp3, vo_train_hit_03.mp3, vo_train_hit_04.mp3, vo_train_hit_05.mp3 | male US Army tank driver over the tank intercom, shocked, after a heavy impact: "The train hit us!" |
| `vo_bridge_fall` | voice | 3 s | ✅ vo_bridge_fall_01.mp3, vo_bridge_fall_02.mp3, vo_bridge_fall_03.mp3, vo_bridge_fall_04.mp3, vo_bridge_fall_05.mp3 | male US Army tank driver over the tank intercom, shaken: "We went down with the bridge! Track's damaged!" |
| `vo_ice_through` | voice | 2.5 s | ✅ vo_ice_through_01.mp3, vo_ice_through_02.mp3, vo_ice_through_03.mp3, vo_ice_through_04.mp3, vo_ice_through_05.mp3 | male US Army tank driver over the tank intercom, panicking: "The ice is gone! We're in the water!" |
| `vo_rollover` | voice | 1.5 s | ✅ vo_rollover_01.mp3, vo_rollover_02.mp3, vo_rollover_03.mp3, vo_rollover_04.mp3, vo_rollover_05.mp3 | male US Army tank driver over the tank intercom, panicking: "We're going over! Hold on!" |
| `vo_cant_climb` | voice | 2 s | ✅ vo_cant_climb_01.mp3, vo_cant_climb_02.mp3, vo_cant_climb_03.mp3, vo_cant_climb_04.mp3, vo_cant_climb_05.mp3 | male US Army tank driver over the tank intercom, strained: "Can't climb that! Backing off!" |
| `vo_rails` | voice | 2.5 s | ✅ vo_rails_01.mp3, vo_rails_02.mp3, vo_rails_03.mp3, vo_rails_04.mp3, vo_rails_05.mp3 | male US Army tank driver over the tank intercom, wincing: "Over the rails. I'll slow down for them next time." |
| `vo_minefield` | voice | 3 s | ✅ vo_minefield_01.mp3, vo_minefield_02.mp3, vo_minefield_03.mp3, vo_minefield_04.mp3, vo_minefield_05.mp3 | male US Army tank commander over the tank intercom, urgent: "Minefield ahead! Driver, go round it!" |
| `vo_sappers_charge` | voice | 2 s | ✅ vo_sappers_charge_01.mp3, vo_sappers_charge_02.mp3, vo_sappers_charge_03.mp3, vo_sappers_charge_04.mp3, vo_sappers_charge_05.mp3 | male soldier on military radio, relieved: "The charge is off the bridge! Good shot!" |
| `vo_sappers_down` | voice | 2.5 s | ✅ vo_sappers_down_01.mp3, vo_sappers_down_02.mp3, vo_sappers_down_03.mp3, vo_sappers_down_04.mp3, vo_sappers_down_05.mp3 | male soldier on military radio: "Sappers down. The bridge is safe for now." |
| `vo_support_coming` | voice | 3 s | ✅ vo_support_coming_01.mp3, vo_support_coming_02.mp3, vo_support_coming_03.mp3, vo_support_coming_04.mp3, vo_support_coming_05.mp3 | male US Army engineer on military radio: "Engineers and medics on the way. Hold still." |
| `vo_support_leaving` | voice | 2.5 s | ✅ vo_support_leaving_01.mp3, vo_support_leaving_02.mp3, vo_support_leaving_03.mp3, vo_support_leaving_04.mp3, vo_support_leaving_05.mp3 | male US Army engineer on military radio, annoyed: "You moved. We're falling back." |
| `vo_avlb_go` | voice | 2 s | ✅ vo_avlb_go_01.mp3, vo_avlb_go_02.mp3, vo_avlb_go_03.mp3, vo_avlb_go_04.mp3, vo_avlb_go_05.mp3 | male bridge layer crewman on military radio: "On the way to the gap. Cover me." |
| `vo_avlb_launch` | voice | 2 s | ✅ vo_avlb_launch_01.mp3, vo_avlb_launch_02.mp3, vo_avlb_launch_03.mp3, vo_avlb_launch_04.mp3, vo_avlb_launch_05.mp3 | male bridge layer crewman on military radio: "At the gap. Launching the bridge." |
| `vo_avlb_in` | voice | 2.5 s | ✅ vo_avlb_in_01.mp3, vo_avlb_in_02.mp3, vo_avlb_in_03.mp3, vo_avlb_in_04.mp3, vo_avlb_in_05.mp3 | male bridge layer crewman on military radio, relieved: "Bridge is in. The gap is open, cross now." |
| `vo_avlb_lost` | voice | 1.5 s | ✅ vo_avlb_lost_01.mp3, vo_avlb_lost_02.mp3, vo_avlb_lost_03.mp3, vo_avlb_lost_04.mp3, vo_avlb_lost_05.mp3 | male soldier on military radio, dismayed: "We lost the bridge layer!" |
| `vo_convoy_halt` | voice | 2 s | ✅ vo_convoy_halt_01.mp3, vo_convoy_halt_02.mp3, vo_convoy_halt_03.mp3, vo_convoy_halt_04.mp3, vo_convoy_halt_05.mp3 | male convoy commander on military radio, urgent: "Convoy halt! Armour ahead!" |
| `vo_convoy_move` | voice | 1.5 s | ✅ vo_convoy_move_01.mp3, vo_convoy_move_02.mp3, vo_convoy_move_03.mp3, vo_convoy_move_04.mp3, vo_convoy_move_05.mp3 | male convoy commander on military radio: "Convoy moving." |
| `vo_crossed` | voice | 2 s | ✅ vo_crossed_01.mp3, vo_crossed_02.mp3, vo_crossed_03.mp3, vo_crossed_04.mp3, vo_crossed_05.mp3 | male US Army tank commander over the tank intercom, urgent: "Across the river! Clear the bank!" |
| `vo_bounding` | voice | 1.5 s | ✅ vo_bounding_01.mp3, vo_bounding_02.mp3, vo_bounding_03.mp3, vo_bounding_04.mp3, vo_bounding_05.mp3 | male tank platoon leader on military radio: "Bounding overwatch." |
| `vo_range_hot` | voice | 4 s | ✅ vo_range_hot_01.mp3, vo_range_hot_02.mp3, vo_range_hot_03.mp3, vo_range_hot_04.mp3, vo_range_hot_05.mp3 | male range control officer on military radio, formal: "Red One, range control. The range is hot. Call your fire missions." |
| `vo_range_berm` | voice | 3.5 s | ✅ vo_range_berm_01.mp3, vo_range_berm_02.mp3, vo_range_berm_03.mp3, vo_range_berm_04.mp3, vo_range_berm_05.mp3 | male driving instructor on military radio, calm: "Berm ahead. Square on, steady up the slope, ease off over the crest." |
| `vo_range_dip` | voice | 3 s | ✅ vo_range_dip_01.mp3, vo_range_dip_02.mp3, vo_range_dip_03.mp3, vo_range_dip_04.mp3, vo_range_dip_05.mp3 | male driving instructor on military radio, calm: "Hollow ahead. Slow down into it, then power up and out." |
| `vo_night` | voice | 2 s | ✅ vo_night_01.mp3, vo_night_02.mp3, vo_night_03.mp3, vo_night_04.mp3, vo_night_05.mp3 | male US Army tank crewman over the tank intercom, calm: "Light's going. Thermals from here on." |
| `vo_dawn` | voice | 1 s | ✅ vo_dawn_01.mp3, vo_dawn_02.mp3, vo_dawn_03.mp3, vo_dawn_04.mp3, vo_dawn_05.mp3 | male US Army tank crewman over the tank intercom, tired: "First light." |
| `vo_wx_overcast` | voice | 3 s | ✅ vo_wx_overcast_01.mp3, vo_wx_overcast_02.mp3, vo_wx_overcast_03.mp3, vo_wx_overcast_04.mp3, vo_wx_overcast_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Cloud building from the west." (a forecast, forty seconds ahead of the change) |
| `vo_wx_drizzle` | voice | 3 s | ✅ vo_wx_drizzle_01.mp3, vo_wx_drizzle_02.mp3, vo_wx_drizzle_03.mp3, vo_wx_drizzle_04.mp3, vo_wx_drizzle_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Light rain moving in." (a forecast, forty seconds ahead of the change) |
| `vo_wx_rain` | voice | 3 s | ✅ vo_wx_rain_01.mp3, vo_wx_rain_02.mp3, vo_wx_rain_03.mp3, vo_wx_rain_04.mp3, vo_wx_rain_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Rain moving in." (a forecast, forty seconds ahead of the change) |
| `vo_wx_downpour` | voice | 3 s | ✅ vo_wx_downpour_01.mp3, vo_wx_downpour_02.mp3, vo_wx_downpour_03.mp3, vo_wx_downpour_04.mp3, vo_wx_downpour_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Heavy rain coming through." (a forecast, forty seconds ahead of the change) |
| `vo_wx_thunderstorm` | voice | 3 s | ✅ vo_wx_thunderstorm_01.mp3, vo_wx_thunderstorm_02.mp3, vo_wx_thunderstorm_03.mp3, vo_wx_thunderstorm_04.mp3, vo_wx_thunderstorm_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Thunderstorms moving in." (a forecast, forty seconds ahead of the change) |
| `vo_wx_duststorm` | voice | 3 s | ✅ vo_wx_duststorm_01.mp3, vo_wx_duststorm_02.mp3, vo_wx_duststorm_03.mp3, vo_wx_duststorm_04.mp3, vo_wx_duststorm_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Wind getting up, dust storm coming." (a forecast, forty seconds ahead of the change) |
| `vo_wx_sandstorm` | voice | 3 s | ✅ vo_wx_sandstorm_01.mp3, vo_wx_sandstorm_02.mp3, vo_wx_sandstorm_03.mp3, vo_wx_sandstorm_04.mp3, vo_wx_sandstorm_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Sandstorm rolling in. You will lose visibility, use thermals." (a forecast, forty seconds ahead of the change) |
| `vo_wx_mist` | voice | 3 s | ✅ vo_wx_mist_01.mp3, vo_wx_mist_02.mp3, vo_wx_mist_03.mp3, vo_wx_mist_04.mp3, vo_wx_mist_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Fog thinning to mist." (a forecast, forty seconds ahead of the change) |
| `vo_wx_fog` | voice | 3 s | ✅ vo_wx_fog_01.mp3, vo_wx_fog_02.mp3, vo_wx_fog_03.mp3, vo_wx_fog_04.mp3, vo_wx_fog_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Fog lifting a little." (a forecast, forty seconds ahead of the change) |
| `vo_wx_flurries` | voice | 3 s | ✅ vo_wx_flurries_01.mp3, vo_wx_flurries_02.mp3, vo_wx_flurries_03.mp3, vo_wx_flurries_04.mp3, vo_wx_flurries_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Snow flurries coming." (a forecast, forty seconds ahead of the change) |
| `vo_wx_snow` | voice | 3 s | ✅ vo_wx_snow_01.mp3, vo_wx_snow_02.mp3, vo_wx_snow_03.mp3, vo_wx_snow_04.mp3, vo_wx_snow_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Snow moving in." (a forecast, forty seconds ahead of the change) |
| `vo_wx_wetsnow` | voice | 3 s | ✅ vo_wx_wetsnow_01.mp3, vo_wx_wetsnow_02.mp3, vo_wx_wetsnow_03.mp3, vo_wx_wetsnow_04.mp3, vo_wx_wetsnow_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Heavy wet snow coming." (a forecast, forty seconds ahead of the change) |
| `vo_wx_blizzard` | voice | 3 s | ✅ vo_wx_blizzard_01.mp3, vo_wx_blizzard_02.mp3, vo_wx_blizzard_03.mp3, vo_wx_blizzard_04.mp3, vo_wx_blizzard_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: Blizzard coming. Visibility will drop, use thermals." (a forecast, forty seconds ahead of the change) |
| `vo_wx_clear` | voice | 3 s | ✅ vo_wx_clear_01.mp3, vo_wx_clear_02.mp3, vo_wx_clear_03.mp3, vo_wx_clear_04.mp3, vo_wx_clear_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: It's clearing." (a forecast, forty seconds ahead of the change) |
| `vo_wx_clearaftermist` | voice | 3 s | ✅ vo_wx_clearaftermist_01.mp3, vo_wx_clearaftermist_02.mp3, vo_wx_clearaftermist_03.mp3, vo_wx_clearaftermist_04.mp3, vo_wx_clearaftermist_05.mp3 | male US Army weather officer on military radio, calm and brief: "Weather: The mist is burning off." (a forecast, forty seconds ahead of the change) |
| `civ_laugh_m` | one-shot | 1.5 s | ✅ civ_laugh_m_01.mp3, civ_laugh_m_02.mp3, civ_laugh_m_03.mp3, civ_laugh_m_04.mp3, civ_laugh_m_05.mp3 | man laughing heartily at a joke, outdoors in a street, no words |
| `civ_laugh_f` | one-shot | 1.5 s | ✅ civ_laugh_f_01.mp3, civ_laugh_f_02.mp3, civ_laugh_f_03.mp3, civ_laugh_f_04.mp3, civ_laugh_f_05.mp3 | woman laughing warmly, outdoors in a street, no words |
| `civ_laugh_kid` | one-shot | 1.5 s | ✅ civ_laugh_kid_01.mp3, civ_laugh_kid_02.mp3, civ_laugh_kid_03.mp3, civ_laugh_kid_04.mp3, civ_laugh_kid_05.mp3 | children giggling and laughing while playing, outdoors, no words |
| `civ_cry_m` | one-shot | 3 s | ✅ civ_cry_m_01.mp3, civ_cry_m_02.mp3, civ_cry_m_03.mp3, civ_cry_m_04.mp3, civ_cry_m_05.mp3 | man sobbing quietly in grief, outdoors, no words |
| `civ_cry_f` | one-shot | 3 s | ✅ civ_cry_f_01.mp3, civ_cry_f_02.mp3, civ_cry_f_03.mp3, civ_cry_f_04.mp3, civ_cry_f_05.mp3 | woman crying and sobbing in fear and grief, outdoors, no words |
| `civ_cry_kid` | one-shot | 3 s | ✅ civ_cry_kid_01.mp3, civ_cry_kid_02.mp3, civ_cry_kid_03.mp3, civ_cry_kid_04.mp3, civ_cry_kid_05.mp3 | small child crying, frightened, outdoors, no words |
| `civ_scream_m` | one-shot | 1.2 s | ✅ civ_scream_m_01.mp3, civ_scream_m_02.mp3, civ_scream_m_03.mp3, civ_scream_m_04.mp3, civ_scream_m_05.mp3 | man yelling in terror, one short scream, outdoors |
| `civ_scream_f` | one-shot | 1.2 s | ✅ civ_scream_f_01.mp3, civ_scream_f_02.mp3, civ_scream_f_03.mp3, civ_scream_f_04.mp3, civ_scream_f_05.mp3 | woman screaming in terror, one scream, outdoors |
| `civ_scream_kid` | one-shot | 1.2 s | ✅ civ_scream_kid_01.mp3, civ_scream_kid_02.mp3, civ_scream_kid_03.mp3, civ_scream_kid_04.mp3, civ_scream_kid_05.mp3 | child screaming in fear, one scream, outdoors |
| `civ_pain_m` | one-shot | 2 s | ✅ civ_pain_m_01.mp3, civ_pain_m_02.mp3, civ_pain_m_03.mp3, civ_pain_m_04.mp3, civ_pain_m_05.mp3 | wounded man groaning in pain, outdoors, no words |
| `civ_pain_f` | one-shot | 2 s | ✅ civ_pain_f_01.mp3, civ_pain_f_02.mp3, civ_pain_f_03.mp3, civ_pain_f_04.mp3, civ_pain_f_05.mp3 | wounded woman moaning in pain, outdoors, no words |
| `civ_wail_f` | one-shot | 4 s | ✅ civ_wail_f_01.mp3, civ_wail_f_02.mp3, civ_wail_f_03.mp3, civ_wail_f_04.mp3, civ_wail_f_05.mp3 | woman keening and wailing in mourning over the dead, ululating grief, outdoors |
| `civ_gasp` | one-shot | 0.6 s | ✅ civ_gasp_01.mp3, civ_gasp_02.mp3, civ_gasp_03.mp3, civ_gasp_04.mp3, civ_gasp_05.mp3 | person gasping in shock, one sharp intake of breath |
| `civ_cough` | one-shot | 1.2 s | ✅ civ_cough_01.mp3, civ_cough_02.mp3, civ_cough_03.mp3, civ_cough_04.mp3, civ_cough_05.mp3 | person coughing in thick smoke, outdoors |
| `civ_chatter_m_so` | voice | 4 s | ✅ civ_chatter_m_so_01.mp3, civ_chatter_m_so_02.mp3, civ_chatter_m_so_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Somali: "Suuqa maanta waa mashquul. Qiimuhu wuu kacay.", outdoors, a city street |
| `civ_chatter_m_bs` | voice | 4 s | ✅ civ_chatter_m_bs_01.mp3, civ_chatter_m_bs_02.mp3, civ_chatter_m_bs_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Bosnian: "Jesi čuo? Opet nema struje. A cijene, ne pitaj.", outdoors, a city street |
| `civ_chatter_m_sq` | voice | 4 s | ✅ civ_chatter_m_sq_01.mp3, civ_chatter_m_sq_02.mp3, civ_chatter_m_sq_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Albanian: "A ke dëgjuar? Prapë s’ka rrymë.", outdoors, a city street |
| `civ_chatter_m_ar` | voice | 4 s | ✅ civ_chatter_m_ar_01.mp3, civ_chatter_m_ar_02.mp3, civ_chatter_m_ar_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Iraqi Arabic: "Shlonak? Is-suq il-yom ghali kulish.", outdoors, a city street |
| `civ_chatter_m_uk` | voice | 4 s | ✅ civ_chatter_m_uk_01.mp3, civ_chatter_m_uk_02.mp3, civ_chatter_m_uk_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Ukrainian: "Чув? Знову світло вимкнули. А ціни, краще не питай.", outdoors, a city street |
| `civ_chatter_m_pl` | voice | 4 s | ✅ civ_chatter_m_pl_01.mp3, civ_chatter_m_pl_02.mp3, civ_chatter_m_pl_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Polish: "Słyszałeś? Znowu nie ma prądu. A ceny, nawet nie pytaj.", outdoors, a city street |
| `civ_chatter_m_ps` | voice | 4 s | ✅ civ_chatter_m_ps_01.mp3, civ_chatter_m_ps_02.mp3, civ_chatter_m_ps_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Afghan Pashto: "Ta wawredal? Nan bazaar dera garan de.", outdoors, a city street |
| `civ_chatter_m_prs` | voice | 4 s | ✅ civ_chatter_m_prs_01.mp3, civ_chatter_m_prs_02.mp3, civ_chatter_m_prs_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Afghan Dari: "Shunidi? Bazaar imroz besyar qimat ast.", outdoors, a city street |
| `civ_chatter_m_ru` | voice | 4 s | ✅ civ_chatter_m_ru_01.mp3, civ_chatter_m_ru_02.mp3, civ_chatter_m_ru_03.mp3 | man chatting casually with a neighbour, relaxed, speaking Russian (as spoken in eastern Ukraine): "Слышал? Опять свет отключили. А цены, лучше не спрашивай.", outdoors, a city street |
| `civ_chatter_f_so` | voice | 4 s | ✅ civ_chatter_f_so_01.mp3, civ_chatter_f_so_02.mp3, civ_chatter_f_so_03.mp3 | woman chatting with a neighbour, warm, speaking Somali: "Carruurtu waa fiican yihiin, Ilaah mahadii.", outdoors, a city street |
| `civ_chatter_f_bs` | voice | 4 s | ✅ civ_chatter_f_bs_01.mp3, civ_chatter_f_bs_02.mp3, civ_chatter_f_bs_03.mp3 | woman chatting with a neighbour, warm, speaking Bosnian: "Djeca su dobro, hvala Bogu. Hajde na kafu.", outdoors, a city street |
| `civ_chatter_f_sq` | voice | 4 s | ✅ civ_chatter_f_sq_01.mp3, civ_chatter_f_sq_02.mp3, civ_chatter_f_sq_03.mp3 | woman chatting with a neighbour, warm, speaking Albanian: "Fëmijët janë mirë, falë Zotit.", outdoors, a city street |
| `civ_chatter_f_ar` | voice | 4 s | ✅ civ_chatter_f_ar_01.mp3, civ_chatter_f_ar_02.mp3, civ_chatter_f_ar_03.mp3 | woman chatting with a neighbour, warm, speaking Iraqi Arabic: "Il-wilid zeinin, il-hamdulillah.", outdoors, a city street |
| `civ_chatter_f_uk` | voice | 4 s | ✅ civ_chatter_f_uk_01.mp3, civ_chatter_f_uk_02.mp3, civ_chatter_f_uk_03.mp3 | woman chatting with a neighbour, warm, speaking Ukrainian: "Діти здорові, слава Богу. Заходь на каву.", outdoors, a city street |
| `civ_chatter_f_pl` | voice | 4 s | ✅ civ_chatter_f_pl_01.mp3, civ_chatter_f_pl_02.mp3, civ_chatter_f_pl_03.mp3 | woman chatting with a neighbour, warm, speaking Polish: "Dzieci zdrowe, dzięki Bogu. Wpadnij na kawę.", outdoors, a city street |
| `civ_chatter_f_ps` | voice | 4 s | ✅ civ_chatter_f_ps_01.mp3, civ_chatter_f_ps_02.mp3, civ_chatter_f_ps_03.mp3 | woman chatting with a neighbour, warm, speaking Afghan Pashto: "Mashuman kha di, da Khdai shukar.", outdoors, a city street |
| `civ_chatter_f_prs` | voice | 4 s | ✅ civ_chatter_f_prs_01.mp3, civ_chatter_f_prs_02.mp3, civ_chatter_f_prs_03.mp3 | woman chatting with a neighbour, warm, speaking Afghan Dari: "Bachaha khub hastan, shukr-e Khuda.", outdoors, a city street |
| `civ_chatter_f_ru` | voice | 4 s | ✅ civ_chatter_f_ru_01.mp3, civ_chatter_f_ru_02.mp3, civ_chatter_f_ru_03.mp3 | woman chatting with a neighbour, warm, speaking Russian (as spoken in eastern Ukraine): "Дети здоровы, слава Богу. Заходи на чай.", outdoors, a city street |
| `civ_kids_so` | voice | 2.5 s | ✅ civ_kids_so_01.mp3, civ_kids_so_02.mp3, civ_kids_so_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Somali: "Kaalay! Kaalay! Qabo!", outdoors, a city street |
| `civ_kids_bs` | voice | 2.5 s | ✅ civ_kids_bs_01.mp3, civ_kids_bs_02.mp3, civ_kids_bs_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Bosnian: "Hajde! Uhvati me!", outdoors, a city street |
| `civ_kids_sq` | voice | 2.5 s | ✅ civ_kids_sq_01.mp3, civ_kids_sq_02.mp3, civ_kids_sq_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Albanian: "Eja! Më kap!", outdoors, a city street |
| `civ_kids_ar` | voice | 2.5 s | ✅ civ_kids_ar_01.mp3, civ_kids_ar_02.mp3, civ_kids_ar_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Iraqi Arabic: "Ta‘al! Ilzamni!", outdoors, a city street |
| `civ_kids_uk` | voice | 2.5 s | ✅ civ_kids_uk_01.mp3, civ_kids_uk_02.mp3, civ_kids_uk_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Ukrainian: "Давай! Лови мене!", outdoors, a city street |
| `civ_kids_pl` | voice | 2.5 s | ✅ civ_kids_pl_01.mp3, civ_kids_pl_02.mp3, civ_kids_pl_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Polish: "Chodź! Złap mnie!", outdoors, a city street |
| `civ_kids_ps` | voice | 2.5 s | ✅ civ_kids_ps_01.mp3, civ_kids_ps_02.mp3, civ_kids_ps_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Afghan Pashto: "Raza! Raza! Ma wanisa!", outdoors, a city street |
| `civ_kids_prs` | voice | 2.5 s | ✅ civ_kids_prs_01.mp3, civ_kids_prs_02.mp3, civ_kids_prs_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Afghan Dari: "Biya! Biya! Mara begir!", outdoors, a city street |
| `civ_kids_ru` | voice | 2.5 s | ✅ civ_kids_ru_01.mp3, civ_kids_ru_02.mp3, civ_kids_ru_03.mp3 | children shouting to each other while they play, excited, laughing, speaking Russian (as spoken in eastern Ukraine): "Давай! Догони меня!", outdoors, a city street |
| `civ_run_so` | voice | 1.5 s | ✅ civ_run_so_01.mp3, civ_run_so_02.mp3, civ_run_so_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Somali: "Orda! Orda!", outdoors, a city street |
| `civ_run_bs` | voice | 1.5 s | ✅ civ_run_bs_01.mp3, civ_run_bs_02.mp3, civ_run_bs_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Bosnian: "Bježite! Bježite!", outdoors, a city street |
| `civ_run_sq` | voice | 1.5 s | ✅ civ_run_sq_01.mp3, civ_run_sq_02.mp3, civ_run_sq_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Albanian: "Ikni! Ikni!", outdoors, a city street |
| `civ_run_ar` | voice | 1.5 s | ✅ civ_run_ar_01.mp3, civ_run_ar_02.mp3, civ_run_ar_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Iraqi Arabic: "Ihrabu! Yalla, ihrabu!", outdoors, a city street |
| `civ_run_uk` | voice | 1.5 s | ✅ civ_run_uk_01.mp3, civ_run_uk_02.mp3, civ_run_uk_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Ukrainian: "Тікайте! Тікайте!", outdoors, a city street |
| `civ_run_pl` | voice | 1.5 s | ✅ civ_run_pl_01.mp3, civ_run_pl_02.mp3, civ_run_pl_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Polish: "Uciekajcie! Uciekajcie!", outdoors, a city street |
| `civ_run_ps` | voice | 1.5 s | ✅ civ_run_ps_01.mp3, civ_run_ps_02.mp3, civ_run_ps_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Afghan Pashto: "Wutashtai! Wutashtai!", outdoors, a city street |
| `civ_run_prs` | voice | 1.5 s | ✅ civ_run_prs_01.mp3, civ_run_prs_02.mp3, civ_run_prs_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Afghan Dari: "Bodawen! Bodawen!", outdoors, a city street |
| `civ_run_ru` | voice | 1.5 s | ✅ civ_run_ru_01.mp3, civ_run_ru_02.mp3, civ_run_ru_03.mp3 | man shouting urgently to everyone to run, panicked, speaking Russian (as spoken in eastern Ukraine): "Бегите! Бегите!", outdoors, a city street |
| `civ_help_so` | voice | 2 s | ✅ civ_help_so_01.mp3, civ_help_so_02.mp3, civ_help_so_03.mp3 | wounded man calling for help, desperate, weak, speaking Somali: "I caawiya! I caawiya!", outdoors, a city street |
| `civ_help_bs` | voice | 2 s | ✅ civ_help_bs_01.mp3, civ_help_bs_02.mp3, civ_help_bs_03.mp3 | wounded man calling for help, desperate, weak, speaking Bosnian: "Upomoć! Pomozite mi!", outdoors, a city street |
| `civ_help_sq` | voice | 2 s | ✅ civ_help_sq_01.mp3, civ_help_sq_02.mp3, civ_help_sq_03.mp3 | wounded man calling for help, desperate, weak, speaking Albanian: "Ndihmë! Më ndihmoni!", outdoors, a city street |
| `civ_help_ar` | voice | 2 s | ✅ civ_help_ar_01.mp3, civ_help_ar_02.mp3, civ_help_ar_03.mp3 | wounded man calling for help, desperate, weak, speaking Iraqi Arabic: "Sa‘iduni! Sa‘iduni!", outdoors, a city street |
| `civ_help_uk` | voice | 2 s | ✅ civ_help_uk_01.mp3, civ_help_uk_02.mp3, civ_help_uk_03.mp3 | wounded man calling for help, desperate, weak, speaking Ukrainian: "Допоможіть! Допоможіть мені!", outdoors, a city street |
| `civ_help_pl` | voice | 2 s | ✅ civ_help_pl_01.mp3, civ_help_pl_02.mp3, civ_help_pl_03.mp3 | wounded man calling for help, desperate, weak, speaking Polish: "Pomocy! Pomóżcie mi!", outdoors, a city street |
| `civ_help_ps` | voice | 2 s | ✅ civ_help_ps_01.mp3, civ_help_ps_02.mp3, civ_help_ps_03.mp3 | wounded man calling for help, desperate, weak, speaking Afghan Pashto: "Mrasta! Mrasta raka!", outdoors, a city street |
| `civ_help_prs` | voice | 2 s | ✅ civ_help_prs_01.mp3, civ_help_prs_02.mp3, civ_help_prs_03.mp3 | wounded man calling for help, desperate, weak, speaking Afghan Dari: "Komak! Komakam konen!", outdoors, a city street |
| `civ_help_ru` | voice | 2 s | ✅ civ_help_ru_01.mp3, civ_help_ru_02.mp3, civ_help_ru_03.mp3 | wounded man calling for help, desperate, weak, speaking Russian (as spoken in eastern Ukraine): "Помогите! Помогите мне!", outdoors, a city street |
| `civ_child_so` | voice | 2 s | ✅ civ_child_so_01.mp3, civ_child_so_02.mp3, civ_child_so_03.mp3 | mother calling her children inside, frightened, urgent, speaking Somali: "Carruurta! Gudaha gala, dhaqso!", outdoors, a city street |
| `civ_child_bs` | voice | 2 s | ✅ civ_child_bs_01.mp3, civ_child_bs_02.mp3, civ_child_bs_03.mp3 | mother calling her children inside, frightened, urgent, speaking Bosnian: "Djeco! Unutra, brzo!", outdoors, a city street |
| `civ_child_sq` | voice | 2 s | ✅ civ_child_sq_01.mp3, civ_child_sq_02.mp3, civ_child_sq_03.mp3 | mother calling her children inside, frightened, urgent, speaking Albanian: "Fëmijë! Brenda, shpejt!", outdoors, a city street |
| `civ_child_ar` | voice | 2 s | ✅ civ_child_ar_01.mp3, civ_child_ar_02.mp3, civ_child_ar_03.mp3 | mother calling her children inside, frightened, urgent, speaking Iraqi Arabic: "Ya wilid! Jawwa, bsur‘a!", outdoors, a city street |
| `civ_child_uk` | voice | 2 s | ✅ civ_child_uk_01.mp3, civ_child_uk_02.mp3, civ_child_uk_03.mp3 | mother calling her children inside, frightened, urgent, speaking Ukrainian: "Діти! Додому, швидко!", outdoors, a city street |
| `civ_child_pl` | voice | 2 s | ✅ civ_child_pl_01.mp3, civ_child_pl_02.mp3, civ_child_pl_03.mp3 | mother calling her children inside, frightened, urgent, speaking Polish: "Dzieci! Do domu, szybko!", outdoors, a city street |
| `civ_child_ps` | voice | 2 s | ✅ civ_child_ps_01.mp3, civ_child_ps_02.mp3, civ_child_ps_03.mp3 | mother calling her children inside, frightened, urgent, speaking Afghan Pashto: "Mashumano! Kor ta nanawzai, zhar!", outdoors, a city street |
| `civ_child_prs` | voice | 2 s | ✅ civ_child_prs_01.mp3, civ_child_prs_02.mp3, civ_child_prs_03.mp3 | mother calling her children inside, frightened, urgent, speaking Afghan Dari: "Bachaha! Dakhel-e khana, zud!", outdoors, a city street |
| `civ_child_ru` | voice | 2 s | ✅ civ_child_ru_01.mp3, civ_child_ru_02.mp3, civ_child_ru_03.mp3 | mother calling her children inside, frightened, urgent, speaking Russian (as spoken in eastern Ukraine): "Дети! Домой, быстро!", outdoors, a city street |
| `civ_angry_so` | voice | 2 s | ✅ civ_angry_so_01.mp3, civ_angry_so_02.mp3, civ_angry_so_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Somali: "Iska taga! Dalkayaga ka baxa!", outdoors, a city street |
| `civ_angry_bs` | voice | 2 s | ✅ civ_angry_bs_01.mp3, civ_angry_bs_02.mp3, civ_angry_bs_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Bosnian: "Idite odavde! Odlazite!", outdoors, a city street |
| `civ_angry_sq` | voice | 2 s | ✅ civ_angry_sq_01.mp3, civ_angry_sq_02.mp3, civ_angry_sq_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Albanian: "Ikni nga këtu! Largohuni!", outdoors, a city street |
| `civ_angry_ar` | voice | 2 s | ✅ civ_angry_ar_01.mp3, civ_angry_ar_02.mp3, civ_angry_ar_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Iraqi Arabic: "Imshu! Itla‘u min hnaa!", outdoors, a city street |
| `civ_angry_uk` | voice | 2 s | ✅ civ_angry_uk_01.mp3, civ_angry_uk_02.mp3, civ_angry_uk_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Ukrainian: "Їдьте звідси! Тут люди живуть!", outdoors, a city street |
| `civ_angry_pl` | voice | 2 s | ✅ civ_angry_pl_01.mp3, civ_angry_pl_02.mp3, civ_angry_pl_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Polish: "Jedźcie stąd! Tu mieszkają ludzie!", outdoors, a city street |
| `civ_angry_ps` | voice | 2 s | ✅ civ_angry_ps_01.mp3, civ_angry_ps_02.mp3, civ_angry_ps_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Afghan Pashto: "Lar shai! Zmung la watana wuzai!", outdoors, a city street |
| `civ_angry_prs` | voice | 2 s | ✅ civ_angry_prs_01.mp3, civ_angry_prs_02.mp3, civ_angry_prs_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Afghan Dari: "Boro! Az watan-e ma berun shawen!", outdoors, a city street |
| `civ_angry_ru` | voice | 2 s | ✅ civ_angry_ru_01.mp3, civ_angry_ru_02.mp3, civ_angry_ru_03.mp3 | young man yelling angrily at soldiers, hostile, speaking Russian (as spoken in eastern Ukraine): "Уезжайте отсюда! Тут люди живут!", outdoors, a city street |
| `civ_look_so` | voice | 1.5 s | ✅ civ_look_so_01.mp3, civ_look_so_02.mp3, civ_look_so_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Somali: "Eeg! Taangi!", outdoors, a city street |
| `civ_look_bs` | voice | 1.5 s | ✅ civ_look_bs_01.mp3, civ_look_bs_02.mp3, civ_look_bs_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Bosnian: "Gledaj, tenk!", outdoors, a city street |
| `civ_look_sq` | voice | 1.5 s | ✅ civ_look_sq_01.mp3, civ_look_sq_02.mp3, civ_look_sq_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Albanian: "Shiko, tank!", outdoors, a city street |
| `civ_look_ar` | voice | 1.5 s | ✅ civ_look_ar_01.mp3, civ_look_ar_02.mp3, civ_look_ar_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Iraqi Arabic: "Shuf! Dabbaba!", outdoors, a city street |
| `civ_look_uk` | voice | 1.5 s | ✅ civ_look_uk_01.mp3, civ_look_uk_02.mp3, civ_look_uk_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Ukrainian: "Дивись, танк!", outdoors, a city street |
| `civ_look_pl` | voice | 1.5 s | ✅ civ_look_pl_01.mp3, civ_look_pl_02.mp3, civ_look_pl_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Polish: "Patrz, czołg!", outdoors, a city street |
| `civ_look_ps` | voice | 1.5 s | ✅ civ_look_ps_01.mp3, civ_look_ps_02.mp3, civ_look_ps_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Afghan Pashto: "Wugora! Tank!", outdoors, a city street |
| `civ_look_prs` | voice | 1.5 s | ✅ civ_look_prs_01.mp3, civ_look_prs_02.mp3, civ_look_prs_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Afghan Dari: "Bebin! Tank!", outdoors, a city street |
| `civ_look_ru` | voice | 1.5 s | ✅ civ_look_ru_01.mp3, civ_look_ru_02.mp3, civ_look_ru_03.mp3 | curious teenager pointing something out to a friend, excited, speaking Russian (as spoken in eastern Ukraine): "Смотри, танк!", outdoors, a city street |
| `civ_god_so` | voice | 2 s | ✅ civ_god_so_01.mp3, civ_god_so_02.mp3, civ_god_so_03.mp3 | frightened person praying aloud as explosions go off, speaking Somali: "Ilaahow! Ilaahow naga badbaadi!", outdoors, a city street |
| `civ_god_bs` | voice | 2 s | ✅ civ_god_bs_01.mp3, civ_god_bs_02.mp3, civ_god_bs_03.mp3 | frightened person praying aloud as explosions go off, speaking Bosnian: "Bože moj! Bože, sačuvaj!", outdoors, a city street |
| `civ_god_sq` | voice | 2 s | ✅ civ_god_sq_01.mp3, civ_god_sq_02.mp3, civ_god_sq_03.mp3 | frightened person praying aloud as explosions go off, speaking Albanian: "O Zot! O Zot i madh!", outdoors, a city street |
| `civ_god_ar` | voice | 2 s | ✅ civ_god_ar_01.mp3, civ_god_ar_02.mp3, civ_god_ar_03.mp3 | frightened person praying aloud as explosions go off, speaking Iraqi Arabic: "Ya Allah! Ya Rabb!", outdoors, a city street |
| `civ_god_uk` | voice | 2 s | ✅ civ_god_uk_01.mp3, civ_god_uk_02.mp3, civ_god_uk_03.mp3 | frightened person praying aloud as explosions go off, speaking Ukrainian: "Господи! Господи, збережи!", outdoors, a city street |
| `civ_god_pl` | voice | 2 s | ✅ civ_god_pl_01.mp3, civ_god_pl_02.mp3, civ_god_pl_03.mp3 | frightened person praying aloud as explosions go off, speaking Polish: "Boże! Boże, ratuj!", outdoors, a city street |
| `civ_god_ps` | voice | 2 s | ✅ civ_god_ps_01.mp3, civ_god_ps_02.mp3, civ_god_ps_03.mp3 | frightened person praying aloud as explosions go off, speaking Afghan Pashto: "Ya Allah! Khdaya, mung wusatey!", outdoors, a city street |
| `civ_god_prs` | voice | 2 s | ✅ civ_god_prs_01.mp3, civ_god_prs_02.mp3, civ_god_prs_03.mp3 | frightened person praying aloud as explosions go off, speaking Afghan Dari: "Ya Khuda! Khudaya, ma ra nejat bedeh!", outdoors, a city street |
| `civ_god_ru` | voice | 2 s | ✅ civ_god_ru_01.mp3, civ_god_ru_02.mp3, civ_god_ru_03.mp3 | frightened person praying aloud as explosions go off, speaking Russian (as spoken in eastern Ukraine): "Господи! Господи, спаси!", outdoors, a city street |
| `civ_fire_so` | voice | 1.8 s | ✅ civ_fire_so_01.mp3, civ_fire_so_02.mp3, civ_fire_so_03.mp3, civ_fire_so_04.mp3, civ_fire_so_05.mp3, civ_fire_so_06.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Somali: "Dab! Biyo keena!", outdoors, a city street |
| `civ_fire_bs` | voice | 1.8 s | ✅ civ_fire_bs_01.mp3, civ_fire_bs_02.mp3, civ_fire_bs_03.mp3, civ_fire_bs_04.mp3, civ_fire_bs_05.mp3, civ_fire_bs_06.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Bosnian: "Požar! Donesite vodu!", outdoors, a city street |
| `civ_fire_sq` | voice | 1.8 s | ✅ civ_fire_sq_01.mp3, civ_fire_sq_02.mp3, civ_fire_sq_03.mp3, civ_fire_sq_04.mp3, civ_fire_sq_05.mp3, civ_fire_sq_06.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Albanian: "Zjarr! Sillni ujë!", outdoors, a city street |
| `civ_fire_ar` | voice | 1.8 s | ✅ civ_fire_ar_01.mp3, civ_fire_ar_02.mp3, civ_fire_ar_03.mp3, civ_fire_ar_04.mp3, civ_fire_ar_05.mp3, civ_fire_ar_06.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Iraqi Arabic: "Hariqa! Jibu mai!", outdoors, a city street |
| `civ_fire_uk` | voice | 1.8 s | ✅ civ_fire_uk_01.mp3, civ_fire_uk_02.mp3, civ_fire_uk_03.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Ukrainian: "Пожежа! Несіть воду!", outdoors, a city street |
| `civ_fire_pl` | voice | 1.8 s | ✅ civ_fire_pl_01.mp3, civ_fire_pl_02.mp3, civ_fire_pl_03.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Polish: "Pali się! Dawajcie wodę!", outdoors, a city street |
| `civ_fire_ps` | voice | 1.8 s | ✅ civ_fire_ps_01.mp3, civ_fire_ps_02.mp3, civ_fire_ps_03.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Afghan Pashto: "Or! Obu rawrai!", outdoors, a city street |
| `civ_fire_prs` | voice | 1.8 s | ✅ civ_fire_prs_01.mp3, civ_fire_prs_02.mp3, civ_fire_prs_03.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Afghan Dari: "Atesh! Ab biyawren!", outdoors, a city street |
| `civ_fire_ru` | voice | 1.8 s | ✅ civ_fire_ru_01.mp3, civ_fire_ru_02.mp3, civ_fire_ru_03.mp3 | man shouting urgently that a house is on fire, calling for water, panicked, speaking Russian (as spoken in eastern Ukraine): "Пожар! Несите воду!", outdoors, a city street |
| `civ_elder_so` | voice | 2.5 s | ✅ civ_elder_so_01.mp3, civ_elder_so_02.mp3, civ_elder_so_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Somali: "Dagaal mar kale…", outdoors, a city street |
| `civ_elder_bs` | voice | 2.5 s | ✅ civ_elder_bs_01.mp3, civ_elder_bs_02.mp3, civ_elder_bs_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Bosnian: "Opet rat… opet.", outdoors, a city street |
| `civ_elder_sq` | voice | 2.5 s | ✅ civ_elder_sq_01.mp3, civ_elder_sq_02.mp3, civ_elder_sq_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Albanian: "Përsëri luftë…", outdoors, a city street |
| `civ_elder_ar` | voice | 2.5 s | ✅ civ_elder_ar_01.mp3, civ_elder_ar_02.mp3, civ_elder_ar_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Iraqi Arabic: "Harb marra thanya…", outdoors, a city street |
| `civ_elder_uk` | voice | 2.5 s | ✅ civ_elder_uk_01.mp3, civ_elder_uk_02.mp3, civ_elder_uk_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Ukrainian: "Знову війна… знову.", outdoors, a city street |
| `civ_elder_pl` | voice | 2.5 s | ✅ civ_elder_pl_01.mp3, civ_elder_pl_02.mp3, civ_elder_pl_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Polish: "Znowu wojna… znowu.", outdoors, a city street |
| `civ_elder_ps` | voice | 2.5 s | ✅ civ_elder_ps_01.mp3, civ_elder_ps_02.mp3, civ_elder_ps_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Afghan Pashto: "Bya jang… bya jang.", outdoors, a city street |
| `civ_elder_prs` | voice | 2.5 s | ✅ civ_elder_prs_01.mp3, civ_elder_prs_02.mp3, civ_elder_prs_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Afghan Dari: "Baz jang… baz jang.", outdoors, a city street |
| `civ_elder_ru` | voice | 2.5 s | ✅ civ_elder_ru_01.mp3, civ_elder_ru_02.mp3, civ_elder_ru_03.mp3 | old man muttering wearily to himself as soldiers go by, speaking Russian (as spoken in eastern Ukraine): "Опять война… опять.", outdoors, a city street |
| `civ_chat_m_market_so` | voice | 3 s | ✅ civ_chat_m_market_so_01.mp3, civ_chat_m_market_so_02.mp3, civ_chat_m_market_so_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Somali: "Suuqa maanta qiimuhu aad buu u sarreeyaa.", outdoors, a city street |
| `civ_chat_m_market_bs` | voice | 3 s | ✅ civ_chat_m_market_bs_01.mp3, civ_chat_m_market_bs_02.mp3, civ_chat_m_market_bs_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Bosnian: "Na pijaci je danas sve skupo.", outdoors, a city street |
| `civ_chat_m_market_sq` | voice | 3 s | ✅ civ_chat_m_market_sq_01.mp3, civ_chat_m_market_sq_02.mp3, civ_chat_m_market_sq_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Albanian: "Në treg sot çdo gjë është shtrenjtë.", outdoors, a city street |
| `civ_chat_m_market_ar` | voice | 3 s | ✅ civ_chat_m_market_ar_01.mp3, civ_chat_m_market_ar_02.mp3, civ_chat_m_market_ar_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Iraqi Arabic: "Is-suq il-yom kullshi ghali.", outdoors, a city street |
| `civ_chat_m_market_uk` | voice | 3 s | ✅ civ_chat_m_market_uk_01.mp3, civ_chat_m_market_uk_02.mp3, civ_chat_m_market_uk_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Ukrainian: "На ринку сьогодні все дороге.", outdoors, a city street |
| `civ_chat_m_market_pl` | voice | 3 s | ✅ civ_chat_m_market_pl_01.mp3, civ_chat_m_market_pl_02.mp3, civ_chat_m_market_pl_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Polish: "Na targu wszystko dzisiaj drogie.", outdoors, a city street |
| `civ_chat_m_market_ps` | voice | 3 s | ✅ civ_chat_m_market_ps_01.mp3, civ_chat_m_market_ps_02.mp3, civ_chat_m_market_ps_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Afghan Pashto: "Nan pa bazaar ki har shay garan de.", outdoors, a city street |
| `civ_chat_m_market_prs` | voice | 3 s | ✅ civ_chat_m_market_prs_01.mp3, civ_chat_m_market_prs_02.mp3, civ_chat_m_market_prs_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Afghan Dari: "Imroz dar bazaar hama chiz qimat ast.", outdoors, a city street |
| `civ_chat_m_market_ru` | voice | 3 s | ✅ civ_chat_m_market_ru_01.mp3, civ_chat_m_market_ru_02.mp3, civ_chat_m_market_ru_03.mp3 | man grumbling to a neighbour about prices, casual, speaking Russian (as spoken in eastern Ukraine): "На рынке сегодня всё дорогое.", outdoors, a city street |
| `civ_chat_m_power_so` | voice | 3 s | ✅ civ_chat_m_power_so_01.mp3, civ_chat_m_power_so_02.mp3, civ_chat_m_power_so_03.mp3 | man complaining to a neighbour, weary, speaking Somali: "Korontadii mar kale way go’day.", outdoors, a city street |
| `civ_chat_m_power_bs` | voice | 3 s | ✅ civ_chat_m_power_bs_01.mp3, civ_chat_m_power_bs_02.mp3, civ_chat_m_power_bs_03.mp3 | man complaining to a neighbour, weary, speaking Bosnian: "Opet nema struje. Treći put ove sedmice.", outdoors, a city street |
| `civ_chat_m_power_sq` | voice | 3 s | ✅ civ_chat_m_power_sq_01.mp3, civ_chat_m_power_sq_02.mp3, civ_chat_m_power_sq_03.mp3 | man complaining to a neighbour, weary, speaking Albanian: "Prapë nuk ka rrymë. Për të tretën herë këtë javë.", outdoors, a city street |
| `civ_chat_m_power_ar` | voice | 3 s | ✅ civ_chat_m_power_ar_01.mp3, civ_chat_m_power_ar_02.mp3, civ_chat_m_power_ar_03.mp3 | man complaining to a neighbour, weary, speaking Iraqi Arabic: "Il-kahraba ingita‘at marra lukh.", outdoors, a city street |
| `civ_chat_m_power_uk` | voice | 3 s | ✅ civ_chat_m_power_uk_01.mp3, civ_chat_m_power_uk_02.mp3, civ_chat_m_power_uk_03.mp3 | man complaining to a neighbour, weary, speaking Ukrainian: "Знову нема світла. Втретє за тиждень.", outdoors, a city street |
| `civ_chat_m_power_pl` | voice | 3 s | ✅ civ_chat_m_power_pl_01.mp3, civ_chat_m_power_pl_02.mp3, civ_chat_m_power_pl_03.mp3 | man complaining to a neighbour, weary, speaking Polish: "Znowu nie ma prądu. Trzeci raz w tym tygodniu.", outdoors, a city street |
| `civ_chat_m_power_ps` | voice | 3 s | ✅ civ_chat_m_power_ps_01.mp3, civ_chat_m_power_ps_02.mp3, civ_chat_m_power_ps_03.mp3 | man complaining to a neighbour, weary, speaking Afghan Pashto: "Wyala wucha shwey da. Kakhto ta obu nishta.", outdoors, a city street |
| `civ_chat_m_power_prs` | voice | 3 s | ✅ civ_chat_m_power_prs_01.mp3, civ_chat_m_power_prs_02.mp3, civ_chat_m_power_prs_03.mp3 | man complaining to a neighbour, weary, speaking Afghan Dari: "Jui khoshk shoda. Ab bara-ye zamin nist.", outdoors, a city street |
| `civ_chat_m_power_ru` | voice | 3 s | ✅ civ_chat_m_power_ru_01.mp3, civ_chat_m_power_ru_02.mp3, civ_chat_m_power_ru_03.mp3 | man complaining to a neighbour, weary, speaking Russian (as spoken in eastern Ukraine): "Опять света нет. Третий раз за неделю.", outdoors, a city street |
| `civ_chat_m_football_so` | voice | 3 s | ✅ civ_chat_m_football_so_01.mp3, civ_chat_m_football_so_02.mp3, civ_chat_m_football_so_03.mp3 | man talking about yesterday’s match, animated, speaking Somali: "Ciyaarta xalay ma daawatay? Waa nala badiyay.", outdoors, a city street |
| `civ_chat_m_football_bs` | voice | 3 s | ✅ civ_chat_m_football_bs_01.mp3, civ_chat_m_football_bs_02.mp3, civ_chat_m_football_bs_03.mp3 | man talking about yesterday’s match, animated, speaking Bosnian: "Jesi gledao utakmicu sinoć? Izgubili smo.", outdoors, a city street |
| `civ_chat_m_football_sq` | voice | 3 s | ✅ civ_chat_m_football_sq_01.mp3, civ_chat_m_football_sq_02.mp3, civ_chat_m_football_sq_03.mp3 | man talking about yesterday’s match, animated, speaking Albanian: "A e pe ndeshjen mbrëmë? Humbëm.", outdoors, a city street |
| `civ_chat_m_football_ar` | voice | 3 s | ✅ civ_chat_m_football_ar_01.mp3, civ_chat_m_football_ar_02.mp3, civ_chat_m_football_ar_03.mp3 | man talking about yesterday’s match, animated, speaking Iraqi Arabic: "Shifit il-mubaraat il-barha? Khsarna.", outdoors, a city street |
| `civ_chat_m_football_uk` | voice | 3 s | ✅ civ_chat_m_football_uk_01.mp3, civ_chat_m_football_uk_02.mp3, civ_chat_m_football_uk_03.mp3 | man talking about yesterday’s match, animated, speaking Ukrainian: "Дивився вчора матч? Програли.", outdoors, a city street |
| `civ_chat_m_football_pl` | voice | 3 s | ✅ civ_chat_m_football_pl_01.mp3, civ_chat_m_football_pl_02.mp3, civ_chat_m_football_pl_03.mp3 | man talking about yesterday’s match, animated, speaking Polish: "Oglądałeś wczoraj mecz? Przegraliśmy.", outdoors, a city street |
| `civ_chat_m_football_ps` | voice | 3 s | ✅ civ_chat_m_football_ps_01.mp3, civ_chat_m_football_ps_02.mp3, civ_chat_m_football_ps_03.mp3 | man talking about yesterday’s match, animated, speaking Afghan Pashto: "Parun de buzkashi wulida? Zmung chapandaz wugatal.", outdoors, a city street |
| `civ_chat_m_football_prs` | voice | 3 s | ✅ civ_chat_m_football_prs_01.mp3, civ_chat_m_football_prs_02.mp3, civ_chat_m_football_prs_03.mp3 | man talking about yesterday’s match, animated, speaking Afghan Dari: "Diroz buzkashi ra didi? Chapandaz-e ma burd.", outdoors, a city street |
| `civ_chat_m_football_ru` | voice | 3 s | ✅ civ_chat_m_football_ru_01.mp3, civ_chat_m_football_ru_02.mp3, civ_chat_m_football_ru_03.mp3 | man talking about yesterday’s match, animated, speaking Russian (as spoken in eastern Ukraine): "Смотрел вчера матч? Проиграли.", outdoors, a city street |
| `civ_chat_m_car_so` | voice | 3 s | ✅ civ_chat_m_car_so_01.mp3, civ_chat_m_car_so_02.mp3, civ_chat_m_car_so_03.mp3 | man telling a friend his troubles, exasperated, speaking Somali: "Gaarigaygu ma shidmayo. Baytariga mar kale.", outdoors, a city street |
| `civ_chat_m_car_bs` | voice | 3 s | ✅ civ_chat_m_car_bs_01.mp3, civ_chat_m_car_bs_02.mp3, civ_chat_m_car_bs_03.mp3 | man telling a friend his troubles, exasperated, speaking Bosnian: "Auto mi opet neće da upali. Akumulator.", outdoors, a city street |
| `civ_chat_m_car_sq` | voice | 3 s | ✅ civ_chat_m_car_sq_01.mp3, civ_chat_m_car_sq_02.mp3, civ_chat_m_car_sq_03.mp3 | man telling a friend his troubles, exasperated, speaking Albanian: "Vetura nuk po ndizet prapë. Bateria.", outdoors, a city street |
| `civ_chat_m_car_ar` | voice | 3 s | ✅ civ_chat_m_car_ar_01.mp3, civ_chat_m_car_ar_02.mp3, civ_chat_m_car_ar_03.mp3 | man telling a friend his troubles, exasperated, speaking Iraqi Arabic: "Is-sayyara ma da-tishtighil. Il-batri marra lukh.", outdoors, a city street |
| `civ_chat_m_car_uk` | voice | 3 s | ✅ civ_chat_m_car_uk_01.mp3, civ_chat_m_car_uk_02.mp3, civ_chat_m_car_uk_03.mp3 | man telling a friend his troubles, exasperated, speaking Ukrainian: "Машина знову не заводиться. Акумулятор.", outdoors, a city street |
| `civ_chat_m_car_pl` | voice | 3 s | ✅ civ_chat_m_car_pl_01.mp3, civ_chat_m_car_pl_02.mp3, civ_chat_m_car_pl_03.mp3 | man telling a friend his troubles, exasperated, speaking Polish: "Samochód znowu nie chce odpalić. Akumulator.", outdoors, a city street |
| `civ_chat_m_car_ps` | voice | 3 s | ✅ civ_chat_m_car_ps_01.mp3, civ_chat_m_car_ps_02.mp3, civ_chat_m_car_ps_03.mp3 | man telling a friend his troubles, exasperated, speaking Afghan Pashto: "Zma khar bya naroghe de.", outdoors, a city street |
| `civ_chat_m_car_prs` | voice | 3 s | ✅ civ_chat_m_car_prs_01.mp3, civ_chat_m_car_prs_02.mp3, civ_chat_m_car_prs_03.mp3 | man telling a friend his troubles, exasperated, speaking Afghan Dari: "Khar-am baz mariz ast.", outdoors, a city street |
| `civ_chat_m_car_ru` | voice | 3 s | ✅ civ_chat_m_car_ru_01.mp3, civ_chat_m_car_ru_02.mp3, civ_chat_m_car_ru_03.mp3 | man telling a friend his troubles, exasperated, speaking Russian (as spoken in eastern Ukraine): "Машина опять не заводится. Аккумулятор.", outdoors, a city street |
| `civ_chat_m_work_so` | voice | 3 s | ✅ civ_chat_m_work_so_01.mp3, civ_chat_m_work_so_02.mp3, civ_chat_m_work_so_03.mp3 | man telling a friend there is no work, tired, speaking Somali: "Shaqo ma jirto. Maalin walba waan raadiyaa.", outdoors, a city street |
| `civ_chat_m_work_bs` | voice | 3 s | ✅ civ_chat_m_work_bs_01.mp3, civ_chat_m_work_bs_02.mp3, civ_chat_m_work_bs_03.mp3 | man telling a friend there is no work, tired, speaking Bosnian: "Nema posla. Svaki dan tražim.", outdoors, a city street |
| `civ_chat_m_work_sq` | voice | 3 s | ✅ civ_chat_m_work_sq_01.mp3, civ_chat_m_work_sq_02.mp3, civ_chat_m_work_sq_03.mp3 | man telling a friend there is no work, tired, speaking Albanian: "S’ka punë. Çdo ditë kërkoj.", outdoors, a city street |
| `civ_chat_m_work_ar` | voice | 3 s | ✅ civ_chat_m_work_ar_01.mp3, civ_chat_m_work_ar_02.mp3, civ_chat_m_work_ar_03.mp3 | man telling a friend there is no work, tired, speaking Iraqi Arabic: "Maku shughul. Kull yom adawwur.", outdoors, a city street |
| `civ_chat_m_work_uk` | voice | 3 s | ✅ civ_chat_m_work_uk_01.mp3, civ_chat_m_work_uk_02.mp3, civ_chat_m_work_uk_03.mp3 | man telling a friend there is no work, tired, speaking Ukrainian: "Роботи нема. Щодня шукаю.", outdoors, a city street |
| `civ_chat_m_work_pl` | voice | 3 s | ✅ civ_chat_m_work_pl_01.mp3, civ_chat_m_work_pl_02.mp3, civ_chat_m_work_pl_03.mp3 | man telling a friend there is no work, tired, speaking Polish: "Pracy nie ma. Codziennie szukam.", outdoors, a city street |
| `civ_chat_m_work_ps` | voice | 3 s | ✅ civ_chat_m_work_ps_01.mp3, civ_chat_m_work_ps_02.mp3, civ_chat_m_work_ps_03.mp3 | man telling a friend there is no work, tired, speaking Afghan Pashto: "Kar nishta. Har wraz pasey garzam.", outdoors, a city street |
| `civ_chat_m_work_prs` | voice | 3 s | ✅ civ_chat_m_work_prs_01.mp3, civ_chat_m_work_prs_02.mp3, civ_chat_m_work_prs_03.mp3 | man telling a friend there is no work, tired, speaking Afghan Dari: "Kar nist. Har roz mepalam.", outdoors, a city street |
| `civ_chat_m_work_ru` | voice | 3 s | ✅ civ_chat_m_work_ru_01.mp3, civ_chat_m_work_ru_02.mp3, civ_chat_m_work_ru_03.mp3 | man telling a friend there is no work, tired, speaking Russian (as spoken in eastern Ukraine): "Работы нет. Каждый день ищу.", outdoors, a city street |
| `civ_chat_m_weather_so` | voice | 3 s | ✅ civ_chat_m_weather_so_01.mp3, civ_chat_m_weather_so_02.mp3, civ_chat_m_weather_so_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Somali: "Kulaylka maanta wuu ka badan yahay shalay.", outdoors, a city street |
| `civ_chat_m_weather_bs` | voice | 3 s | ✅ civ_chat_m_weather_bs_01.mp3, civ_chat_m_weather_bs_02.mp3, civ_chat_m_weather_bs_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Bosnian: "Hladno je jutros. Zima dolazi.", outdoors, a city street |
| `civ_chat_m_weather_sq` | voice | 3 s | ✅ civ_chat_m_weather_sq_01.mp3, civ_chat_m_weather_sq_02.mp3, civ_chat_m_weather_sq_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Albanian: "Bën ftohtë sot në mëngjes. Po vjen dimri.", outdoors, a city street |
| `civ_chat_m_weather_ar` | voice | 3 s | ✅ civ_chat_m_weather_ar_01.mp3, civ_chat_m_weather_ar_02.mp3, civ_chat_m_weather_ar_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Iraqi Arabic: "Il-yom il-harr akthar min il-baarha.", outdoors, a city street |
| `civ_chat_m_weather_uk` | voice | 3 s | ✅ civ_chat_m_weather_uk_01.mp3, civ_chat_m_weather_uk_02.mp3, civ_chat_m_weather_uk_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Ukrainian: "Зранку холодно. Зима йде.", outdoors, a city street |
| `civ_chat_m_weather_pl` | voice | 3 s | ✅ civ_chat_m_weather_pl_01.mp3, civ_chat_m_weather_pl_02.mp3, civ_chat_m_weather_pl_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Polish: "Zimno rano. Idzie zima.", outdoors, a city street |
| `civ_chat_m_weather_ps` | voice | 3 s | ✅ civ_chat_m_weather_ps_01.mp3, civ_chat_m_weather_ps_02.mp3, civ_chat_m_weather_ps_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Afghan Pashto: "Nan dera sara da. Zhamay ragi.", outdoors, a city street |
| `civ_chat_m_weather_prs` | voice | 3 s | ✅ civ_chat_m_weather_prs_01.mp3, civ_chat_m_weather_prs_02.mp3, civ_chat_m_weather_prs_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Afghan Dari: "Imroz besyar sard ast. Zemestan meyayad.", outdoors, a city street |
| `civ_chat_m_weather_ru` | voice | 3 s | ✅ civ_chat_m_weather_ru_01.mp3, civ_chat_m_weather_ru_02.mp3, civ_chat_m_weather_ru_03.mp3 | man remarking on the weather to a neighbour, casual, speaking Russian (as spoken in eastern Ukraine): "С утра мороз. Ещё и снег пошёл.", outdoors, a city street |
| `civ_chat_m_cousin_so` | voice | 3 s | ✅ civ_chat_m_cousin_so_01.mp3, civ_chat_m_cousin_so_02.mp3, civ_chat_m_cousin_so_03.mp3 | man sharing news with a friend, pleased, speaking Somali: "Ina adeerkay ayaa lacag nooga soo diray Maraykanka.", outdoors, a city street |
| `civ_chat_m_cousin_bs` | voice | 3 s | ✅ civ_chat_m_cousin_bs_01.mp3, civ_chat_m_cousin_bs_02.mp3, civ_chat_m_cousin_bs_03.mp3 | man sharing news with a friend, pleased, speaking Bosnian: "Brat od tetke mi je poslao pare iz Njemačke.", outdoors, a city street |
| `civ_chat_m_cousin_sq` | voice | 3 s | ✅ civ_chat_m_cousin_sq_01.mp3, civ_chat_m_cousin_sq_02.mp3, civ_chat_m_cousin_sq_03.mp3 | man sharing news with a friend, pleased, speaking Albanian: "Kushëriri më dërgoi pare nga Gjermania.", outdoors, a city street |
| `civ_chat_m_cousin_ar` | voice | 3 s | ✅ civ_chat_m_cousin_ar_01.mp3, civ_chat_m_cousin_ar_02.mp3, civ_chat_m_cousin_ar_03.mp3 | man sharing news with a friend, pleased, speaking Iraqi Arabic: "Ibn ‘ammi dazz-li flus min Amrika.", outdoors, a city street |
| `civ_chat_m_cousin_uk` | voice | 3 s | ✅ civ_chat_m_cousin_uk_01.mp3, civ_chat_m_cousin_uk_02.mp3, civ_chat_m_cousin_uk_03.mp3 | man sharing news with a friend, pleased, speaking Ukrainian: "Двоюрідний брат прислав гроші з Польщі.", outdoors, a city street |
| `civ_chat_m_cousin_pl` | voice | 3 s | ✅ civ_chat_m_cousin_pl_01.mp3, civ_chat_m_cousin_pl_02.mp3, civ_chat_m_cousin_pl_03.mp3 | man sharing news with a friend, pleased, speaking Polish: "Kuzyn przysłał pieniądze z Anglii.", outdoors, a city street |
| `civ_chat_m_cousin_ps` | voice | 3 s | ✅ civ_chat_m_cousin_ps_01.mp3, civ_chat_m_cousin_ps_02.mp3, civ_chat_m_cousin_ps_03.mp3 | man sharing news with a friend, pleased, speaking Afghan Pashto: "Zma da tra zuy la Pekhawara paisey raolezhali.", outdoors, a city street |
| `civ_chat_m_cousin_prs` | voice | 3 s | ✅ civ_chat_m_cousin_prs_01.mp3, civ_chat_m_cousin_prs_02.mp3, civ_chat_m_cousin_prs_03.mp3 | man sharing news with a friend, pleased, speaking Afghan Dari: "Bacha-e kakaim az Peshawar paisa rawan kard.", outdoors, a city street |
| `civ_chat_m_cousin_ru` | voice | 3 s | ✅ civ_chat_m_cousin_ru_01.mp3, civ_chat_m_cousin_ru_02.mp3, civ_chat_m_cousin_ru_03.mp3 | man sharing news with a friend, pleased, speaking Russian (as spoken in eastern Ukraine): "Двоюродный брат деньги прислал из Польши.", outdoors, a city street |
| `civ_chat_m_soldiers_so` | voice | 3 s | ✅ civ_chat_m_soldiers_so_01.mp3, civ_chat_m_soldiers_so_02.mp3, civ_chat_m_soldiers_so_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Somali: "Askartan mar walba halkan way joogaan.", outdoors, a city street |
| `civ_chat_m_soldiers_bs` | voice | 3 s | ✅ civ_chat_m_soldiers_bs_01.mp3, civ_chat_m_soldiers_bs_02.mp3, civ_chat_m_soldiers_bs_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Bosnian: "Opet ti vojnici. Svaki dan prolaze.", outdoors, a city street |
| `civ_chat_m_soldiers_sq` | voice | 3 s | ✅ civ_chat_m_soldiers_sq_01.mp3, civ_chat_m_soldiers_sq_02.mp3, civ_chat_m_soldiers_sq_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Albanian: "Prapë këta ushtarë. Çdo ditë kalojnë.", outdoors, a city street |
| `civ_chat_m_soldiers_ar` | voice | 3 s | ✅ civ_chat_m_soldiers_ar_01.mp3, civ_chat_m_soldiers_ar_02.mp3, civ_chat_m_soldiers_ar_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Iraqi Arabic: "Hal-jinood kull yom ymurrun minnaa.", outdoors, a city street |
| `civ_chat_m_soldiers_uk` | voice | 3 s | ✅ civ_chat_m_soldiers_uk_01.mp3, civ_chat_m_soldiers_uk_02.mp3, civ_chat_m_soldiers_uk_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Ukrainian: "Знову ці солдати. Щодня тут їздять.", outdoors, a city street |
| `civ_chat_m_soldiers_pl` | voice | 3 s | ✅ civ_chat_m_soldiers_pl_01.mp3, civ_chat_m_soldiers_pl_02.mp3, civ_chat_m_soldiers_pl_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Polish: "Coraz więcej wojska. Codziennie tędy jadą.", outdoors, a city street |
| `civ_chat_m_soldiers_ps` | voice | 3 s | ✅ civ_chat_m_soldiers_ps_01.mp3, civ_chat_m_soldiers_ps_02.mp3, civ_chat_m_soldiers_ps_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Afghan Pashto: "Shurawiyan bya pa sarak ragli.", outdoors, a city street |
| `civ_chat_m_soldiers_prs` | voice | 3 s | ✅ civ_chat_m_soldiers_prs_01.mp3, civ_chat_m_soldiers_prs_02.mp3, civ_chat_m_soldiers_prs_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Afghan Dari: "Shurawiha baz az sarak amadan.", outdoors, a city street |
| `civ_chat_m_soldiers_ru` | voice | 3 s | ✅ civ_chat_m_soldiers_ru_01.mp3, civ_chat_m_soldiers_ru_02.mp3, civ_chat_m_soldiers_ru_03.mp3 | man muttering to a friend about the soldiers, wary, low voice, speaking Russian (as spoken in eastern Ukraine): "Опять эти солдаты. Каждый день тут ездят.", outdoors, a city street |
| `civ_chat_f_children_so` | voice | 3 s | ✅ civ_chat_f_children_so_01.mp3, civ_chat_f_children_so_02.mp3, civ_chat_f_children_so_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Somali: "Carruurtu maanta dugsiga way tageen, Ilaah mahadii.", outdoors, a city street |
| `civ_chat_f_children_bs` | voice | 3 s | ✅ civ_chat_f_children_bs_01.mp3, civ_chat_f_children_bs_02.mp3, civ_chat_f_children_bs_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Bosnian: "Djeca su danas otišla u školu, hvala Bogu.", outdoors, a city street |
| `civ_chat_f_children_sq` | voice | 3 s | ✅ civ_chat_f_children_sq_01.mp3, civ_chat_f_children_sq_02.mp3, civ_chat_f_children_sq_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Albanian: "Fëmijët shkuan sot në shkollë, falë Zotit.", outdoors, a city street |
| `civ_chat_f_children_ar` | voice | 3 s | ✅ civ_chat_f_children_ar_01.mp3, civ_chat_f_children_ar_02.mp3, civ_chat_f_children_ar_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Iraqi Arabic: "Il-wilid raahaw lil-madrasa il-yom, il-hamdulillah.", outdoors, a city street |
| `civ_chat_f_children_uk` | voice | 3 s | ✅ civ_chat_f_children_uk_01.mp3, civ_chat_f_children_uk_02.mp3, civ_chat_f_children_uk_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Ukrainian: "Діти сьогодні пішли до школи, слава Богу.", outdoors, a city street |
| `civ_chat_f_children_pl` | voice | 3 s | ✅ civ_chat_f_children_pl_01.mp3, civ_chat_f_children_pl_02.mp3, civ_chat_f_children_pl_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Polish: "Dzieci poszły dziś do szkoły, dzięki Bogu.", outdoors, a city street |
| `civ_chat_f_children_ps` | voice | 3 s | ✅ civ_chat_f_children_ps_01.mp3, civ_chat_f_children_ps_02.mp3, civ_chat_f_children_ps_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Afghan Pashto: "Mashuman nan madrasey ta tlali, da Khdai shukar.", outdoors, a city street |
| `civ_chat_f_children_prs` | voice | 3 s | ✅ civ_chat_f_children_prs_01.mp3, civ_chat_f_children_prs_02.mp3, civ_chat_f_children_prs_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Afghan Dari: "Bachaha imroz ba maktab raftan, shukr-e Khuda.", outdoors, a city street |
| `civ_chat_f_children_ru` | voice | 3 s | ✅ civ_chat_f_children_ru_01.mp3, civ_chat_f_children_ru_02.mp3, civ_chat_f_children_ru_03.mp3 | woman chatting with a neighbour about her children, warm, speaking Russian (as spoken in eastern Ukraine): "Дети сегодня пошли в школу, слава Богу.", outdoors, a city street |
| `civ_chat_f_cooking_so` | voice | 3 s | ✅ civ_chat_f_cooking_so_01.mp3, civ_chat_f_cooking_so_02.mp3, civ_chat_f_cooking_so_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Somali: "Caawa waxaan karinayaa bariis iyo hilib.", outdoors, a city street |
| `civ_chat_f_cooking_bs` | voice | 3 s | ✅ civ_chat_f_cooking_bs_01.mp3, civ_chat_f_cooking_bs_02.mp3, civ_chat_f_cooking_bs_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Bosnian: "Večeras pravim pitu.", outdoors, a city street |
| `civ_chat_f_cooking_sq` | voice | 3 s | ✅ civ_chat_f_cooking_sq_01.mp3, civ_chat_f_cooking_sq_02.mp3, civ_chat_f_cooking_sq_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Albanian: "Sonte po gatuaj flija.", outdoors, a city street |
| `civ_chat_f_cooking_ar` | voice | 3 s | ✅ civ_chat_f_cooking_ar_01.mp3, civ_chat_f_cooking_ar_02.mp3, civ_chat_f_cooking_ar_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Iraqi Arabic: "Il-lela da-atbukh timman w marga.", outdoors, a city street |
| `civ_chat_f_cooking_uk` | voice | 3 s | ✅ civ_chat_f_cooking_uk_01.mp3, civ_chat_f_cooking_uk_02.mp3, civ_chat_f_cooking_uk_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Ukrainian: "Сьогодні ввечері варю борщ.", outdoors, a city street |
| `civ_chat_f_cooking_pl` | voice | 3 s | ✅ civ_chat_f_cooking_pl_01.mp3, civ_chat_f_cooking_pl_02.mp3, civ_chat_f_cooking_pl_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Polish: "Dziś wieczorem robię pierogi.", outdoors, a city street |
| `civ_chat_f_cooking_ps` | voice | 3 s | ✅ civ_chat_f_cooking_ps_01.mp3, civ_chat_f_cooking_ps_02.mp3, civ_chat_f_cooking_ps_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Afghan Pashto: "Nan shpa qabuli palaw pakhawom.", outdoors, a city street |
| `civ_chat_f_cooking_prs` | voice | 3 s | ✅ civ_chat_f_cooking_prs_01.mp3, civ_chat_f_cooking_prs_02.mp3, civ_chat_f_cooking_prs_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Afghan Dari: "Imshab qabuli palaw mepazam.", outdoors, a city street |
| `civ_chat_f_cooking_ru` | voice | 3 s | ✅ civ_chat_f_cooking_ru_01.mp3, civ_chat_f_cooking_ru_02.mp3, civ_chat_f_cooking_ru_03.mp3 | woman telling a neighbour what she is cooking tonight, cheerful, speaking Russian (as spoken in eastern Ukraine): "Сегодня вечером варю борщ.", outdoors, a city street |
| `civ_chat_f_water_so` | voice | 3 s | ✅ civ_chat_f_water_so_01.mp3, civ_chat_f_water_so_02.mp3, civ_chat_f_water_so_03.mp3 | woman complaining to a neighbour, fed up, speaking Somali: "Biyihii weli ma iman. Saddex maalmood.", outdoors, a city street |
| `civ_chat_f_water_bs` | voice | 3 s | ✅ civ_chat_f_water_bs_01.mp3, civ_chat_f_water_bs_02.mp3, civ_chat_f_water_bs_03.mp3 | woman complaining to a neighbour, fed up, speaking Bosnian: "Vode nema od jutros.", outdoors, a city street |
| `civ_chat_f_water_sq` | voice | 3 s | ✅ civ_chat_f_water_sq_01.mp3, civ_chat_f_water_sq_02.mp3, civ_chat_f_water_sq_03.mp3 | woman complaining to a neighbour, fed up, speaking Albanian: "S’ka ujë që nga mëngjesi.", outdoors, a city street |
| `civ_chat_f_water_ar` | voice | 3 s | ✅ civ_chat_f_water_ar_01.mp3, civ_chat_f_water_ar_02.mp3, civ_chat_f_water_ar_03.mp3 | woman complaining to a neighbour, fed up, speaking Iraqi Arabic: "Il-mayy ma ija min is-subuh.", outdoors, a city street |
| `civ_chat_f_water_uk` | voice | 3 s | ✅ civ_chat_f_water_uk_01.mp3, civ_chat_f_water_uk_02.mp3, civ_chat_f_water_uk_03.mp3 | woman complaining to a neighbour, fed up, speaking Ukrainian: "З самого ранку нема води.", outdoors, a city street |
| `civ_chat_f_water_pl` | voice | 3 s | ✅ civ_chat_f_water_pl_01.mp3, civ_chat_f_water_pl_02.mp3, civ_chat_f_water_pl_03.mp3 | woman complaining to a neighbour, fed up, speaking Polish: "Od rana nie ma wody.", outdoors, a city street |
| `civ_chat_f_water_ps` | voice | 3 s | ✅ civ_chat_f_water_ps_01.mp3, civ_chat_f_water_ps_02.mp3, civ_chat_f_water_ps_03.mp3 | woman complaining to a neighbour, fed up, speaking Afghan Pashto: "La sahara obu na di raghali.", outdoors, a city street |
| `civ_chat_f_water_prs` | voice | 3 s | ✅ civ_chat_f_water_prs_01.mp3, civ_chat_f_water_prs_02.mp3, civ_chat_f_water_prs_03.mp3 | woman complaining to a neighbour, fed up, speaking Afghan Dari: "Az sobh ab nayamada.", outdoors, a city street |
| `civ_chat_f_water_ru` | voice | 3 s | ✅ civ_chat_f_water_ru_01.mp3, civ_chat_f_water_ru_02.mp3, civ_chat_f_water_ru_03.mp3 | woman complaining to a neighbour, fed up, speaking Russian (as spoken in eastern Ukraine): "С самого утра нет воды.", outdoors, a city street |
| `civ_chat_f_wedding_so` | voice | 3 s | ✅ civ_chat_f_wedding_so_01.mp3, civ_chat_f_wedding_so_02.mp3, civ_chat_f_wedding_so_03.mp3 | woman excitedly telling a friend about a wedding, speaking Somali: "Arooska Faadumo waa toddobaadka dambe!", outdoors, a city street |
| `civ_chat_f_wedding_bs` | voice | 3 s | ✅ civ_chat_f_wedding_bs_01.mp3, civ_chat_f_wedding_bs_02.mp3, civ_chat_f_wedding_bs_03.mp3 | woman excitedly telling a friend about a wedding, speaking Bosnian: "Svadba je iduće subote! Šta ćeš obući?", outdoors, a city street |
| `civ_chat_f_wedding_sq` | voice | 3 s | ✅ civ_chat_f_wedding_sq_01.mp3, civ_chat_f_wedding_sq_02.mp3, civ_chat_f_wedding_sq_03.mp3 | woman excitedly telling a friend about a wedding, speaking Albanian: "Dasma është të shtunën tjetër! Çka do të veshësh?", outdoors, a city street |
| `civ_chat_f_wedding_ar` | voice | 3 s | ✅ civ_chat_f_wedding_ar_01.mp3, civ_chat_f_wedding_ar_02.mp3, civ_chat_f_wedding_ar_03.mp3 | woman excitedly telling a friend about a wedding, speaking Iraqi Arabic: "Il-‘iris il-khamis ij-jaay! Shi-raah tilbisin?", outdoors, a city street |
| `civ_chat_f_wedding_uk` | voice | 3 s | ✅ civ_chat_f_wedding_uk_01.mp3, civ_chat_f_wedding_uk_02.mp3, civ_chat_f_wedding_uk_03.mp3 | woman excitedly telling a friend about a wedding, speaking Ukrainian: "Весілля наступної суботи! Що вдягнеш?", outdoors, a city street |
| `civ_chat_f_wedding_pl` | voice | 3 s | ✅ civ_chat_f_wedding_pl_01.mp3, civ_chat_f_wedding_pl_02.mp3, civ_chat_f_wedding_pl_03.mp3 | woman excitedly telling a friend about a wedding, speaking Polish: "Wesele w przyszłą sobotę! W co się ubierzesz?", outdoors, a city street |
| `civ_chat_f_wedding_ps` | voice | 3 s | ✅ civ_chat_f_wedding_ps_01.mp3, civ_chat_f_wedding_ps_02.mp3, civ_chat_f_wedding_ps_03.mp3 | woman excitedly telling a friend about a wedding, speaking Afghan Pashto: "Wadeh ratlunkey juma da! Ta ba sa wagundey?", outdoors, a city street |
| `civ_chat_f_wedding_prs` | voice | 3 s | ✅ civ_chat_f_wedding_prs_01.mp3, civ_chat_f_wedding_prs_02.mp3, civ_chat_f_wedding_prs_03.mp3 | woman excitedly telling a friend about a wedding, speaking Afghan Dari: "Arusi juma-e ayanda ast! Chi mepushi?", outdoors, a city street |
| `civ_chat_f_wedding_ru` | voice | 3 s | ✅ civ_chat_f_wedding_ru_01.mp3, civ_chat_f_wedding_ru_02.mp3, civ_chat_f_wedding_ru_03.mp3 | woman excitedly telling a friend about a wedding, speaking Russian (as spoken in eastern Ukraine): "Свадьба в следующую субботу! Что наденешь?", outdoors, a city street |
| `civ_chat_f_baby_so` | voice | 3 s | ✅ civ_chat_f_baby_so_01.mp3, civ_chat_f_baby_so_02.mp3, civ_chat_f_baby_so_03.mp3 | woman sharing happy news with a neighbour, speaking Somali: "Deriskayaga ayaa gabar dhashay.", outdoors, a city street |
| `civ_chat_f_baby_bs` | voice | 3 s | ✅ civ_chat_f_baby_bs_01.mp3, civ_chat_f_baby_bs_02.mp3, civ_chat_f_baby_bs_03.mp3 | woman sharing happy news with a neighbour, speaking Bosnian: "Komšinica je rodila curicu.", outdoors, a city street |
| `civ_chat_f_baby_sq` | voice | 3 s | ✅ civ_chat_f_baby_sq_01.mp3, civ_chat_f_baby_sq_02.mp3, civ_chat_f_baby_sq_03.mp3 | woman sharing happy news with a neighbour, speaking Albanian: "Fqinja lindi një vajzë.", outdoors, a city street |
| `civ_chat_f_baby_ar` | voice | 3 s | ✅ civ_chat_f_baby_ar_01.mp3, civ_chat_f_baby_ar_02.mp3, civ_chat_f_baby_ar_03.mp3 | woman sharing happy news with a neighbour, speaking Iraqi Arabic: "Jaaratna jaabat binit.", outdoors, a city street |
| `civ_chat_f_baby_uk` | voice | 3 s | ✅ civ_chat_f_baby_uk_01.mp3, civ_chat_f_baby_uk_02.mp3, civ_chat_f_baby_uk_03.mp3 | woman sharing happy news with a neighbour, speaking Ukrainian: "У сусідів дівчинка народилася.", outdoors, a city street |
| `civ_chat_f_baby_pl` | voice | 3 s | ✅ civ_chat_f_baby_pl_01.mp3, civ_chat_f_baby_pl_02.mp3, civ_chat_f_baby_pl_03.mp3 | woman sharing happy news with a neighbour, speaking Polish: "Sąsiadom urodziła się córeczka.", outdoors, a city street |
| `civ_chat_f_baby_ps` | voice | 3 s | ✅ civ_chat_f_baby_ps_01.mp3, civ_chat_f_baby_ps_02.mp3, civ_chat_f_baby_ps_03.mp3 | woman sharing happy news with a neighbour, speaking Afghan Pashto: "Zmung gawandi lur paida shwa.", outdoors, a city street |
| `civ_chat_f_baby_prs` | voice | 3 s | ✅ civ_chat_f_baby_prs_01.mp3, civ_chat_f_baby_prs_02.mp3, civ_chat_f_baby_prs_03.mp3 | woman sharing happy news with a neighbour, speaking Afghan Dari: "Hamsaya-e ma dokhtar zad.", outdoors, a city street |
| `civ_chat_f_baby_ru` | voice | 3 s | ✅ civ_chat_f_baby_ru_01.mp3, civ_chat_f_baby_ru_02.mp3, civ_chat_f_baby_ru_03.mp3 | woman sharing happy news with a neighbour, speaking Russian (as spoken in eastern Ukraine): "У соседей девочка родилась.", outdoors, a city street |
| `civ_chat_f_flour_so` | voice | 3 s | ✅ civ_chat_f_flour_so_01.mp3, civ_chat_f_flour_so_02.mp3, civ_chat_f_flour_so_03.mp3 | woman grumbling about prices, shaking her head, speaking Somali: "Burku aad buu qaali u noqday.", outdoors, a city street |
| `civ_chat_f_flour_bs` | voice | 3 s | ✅ civ_chat_f_flour_bs_01.mp3, civ_chat_f_flour_bs_02.mp3, civ_chat_f_flour_bs_03.mp3 | woman grumbling about prices, shaking her head, speaking Bosnian: "Brašno je opet poskupjelo.", outdoors, a city street |
| `civ_chat_f_flour_sq` | voice | 3 s | ✅ civ_chat_f_flour_sq_01.mp3, civ_chat_f_flour_sq_02.mp3, civ_chat_f_flour_sq_03.mp3 | woman grumbling about prices, shaking her head, speaking Albanian: "Mielli u shtrenjtua prapë.", outdoors, a city street |
| `civ_chat_f_flour_ar` | voice | 3 s | ✅ civ_chat_f_flour_ar_01.mp3, civ_chat_f_flour_ar_02.mp3, civ_chat_f_flour_ar_03.mp3 | woman grumbling about prices, shaking her head, speaking Iraqi Arabic: "It-taheen ghala marra lukh.", outdoors, a city street |
| `civ_chat_f_flour_uk` | voice | 3 s | ✅ civ_chat_f_flour_uk_01.mp3, civ_chat_f_flour_uk_02.mp3, civ_chat_f_flour_uk_03.mp3 | woman grumbling about prices, shaking her head, speaking Ukrainian: "Борошно знову подорожчало.", outdoors, a city street |
| `civ_chat_f_flour_pl` | voice | 3 s | ✅ civ_chat_f_flour_pl_01.mp3, civ_chat_f_flour_pl_02.mp3, civ_chat_f_flour_pl_03.mp3 | woman grumbling about prices, shaking her head, speaking Polish: "Mąka znowu podrożała.", outdoors, a city street |
| `civ_chat_f_flour_ps` | voice | 3 s | ✅ civ_chat_f_flour_ps_01.mp3, civ_chat_f_flour_ps_02.mp3, civ_chat_f_flour_ps_03.mp3 | woman grumbling about prices, shaking her head, speaking Afghan Pashto: "Orrah bya garana shwey da.", outdoors, a city street |
| `civ_chat_f_flour_prs` | voice | 3 s | ✅ civ_chat_f_flour_prs_01.mp3, civ_chat_f_flour_prs_02.mp3, civ_chat_f_flour_prs_03.mp3 | woman grumbling about prices, shaking her head, speaking Afghan Dari: "Ard baz qimat shoda.", outdoors, a city street |
| `civ_chat_f_flour_ru` | voice | 3 s | ✅ civ_chat_f_flour_ru_01.mp3, civ_chat_f_flour_ru_02.mp3, civ_chat_f_flour_ru_03.mp3 | woman grumbling about prices, shaking her head, speaking Russian (as spoken in eastern Ukraine): "Мука опять подорожала.", outdoors, a city street |
| `civ_chat_f_clinic_so` | voice | 3 s | ✅ civ_chat_f_clinic_so_01.mp3, civ_chat_f_clinic_so_02.mp3, civ_chat_f_clinic_so_03.mp3 | woman telling a neighbour about her morning, tired, speaking Somali: "Isbitaalka saf dheer baa yiil subaxdii oo dhan.", outdoors, a city street |
| `civ_chat_f_clinic_bs` | voice | 3 s | ✅ civ_chat_f_clinic_bs_01.mp3, civ_chat_f_clinic_bs_02.mp3, civ_chat_f_clinic_bs_03.mp3 | woman telling a neighbour about her morning, tired, speaking Bosnian: "U ambulanti sam čekala cijelo jutro.", outdoors, a city street |
| `civ_chat_f_clinic_sq` | voice | 3 s | ✅ civ_chat_f_clinic_sq_01.mp3, civ_chat_f_clinic_sq_02.mp3, civ_chat_f_clinic_sq_03.mp3 | woman telling a neighbour about her morning, tired, speaking Albanian: "Prita në ambulancë gjithë mëngjesin.", outdoors, a city street |
| `civ_chat_f_clinic_ar` | voice | 3 s | ✅ civ_chat_f_clinic_ar_01.mp3, civ_chat_f_clinic_ar_02.mp3, civ_chat_f_clinic_ar_03.mp3 | woman telling a neighbour about her morning, tired, speaking Iraqi Arabic: "Intidharit bil-mustawsaf is-subuh kulla.", outdoors, a city street |
| `civ_chat_f_clinic_uk` | voice | 3 s | ✅ civ_chat_f_clinic_uk_01.mp3, civ_chat_f_clinic_uk_02.mp3, civ_chat_f_clinic_uk_03.mp3 | woman telling a neighbour about her morning, tired, speaking Ukrainian: "Цілий ранок просиділа в поліклініці.", outdoors, a city street |
| `civ_chat_f_clinic_pl` | voice | 3 s | ✅ civ_chat_f_clinic_pl_01.mp3, civ_chat_f_clinic_pl_02.mp3, civ_chat_f_clinic_pl_03.mp3 | woman telling a neighbour about her morning, tired, speaking Polish: "Cały ranek siedziałam u lekarza.", outdoors, a city street |
| `civ_chat_f_clinic_ps` | voice | 3 s | ✅ civ_chat_f_clinic_ps_01.mp3, civ_chat_f_clinic_ps_02.mp3, civ_chat_f_clinic_ps_03.mp3 | woman telling a neighbour about her morning, tired, speaking Afghan Pashto: "Tol sahar pa roghtun ki wem.", outdoors, a city street |
| `civ_chat_f_clinic_prs` | voice | 3 s | ✅ civ_chat_f_clinic_prs_01.mp3, civ_chat_f_clinic_prs_02.mp3, civ_chat_f_clinic_prs_03.mp3 | woman telling a neighbour about her morning, tired, speaking Afghan Dari: "Tamam-e sobh dar shifakhana entezar keshidam.", outdoors, a city street |
| `civ_chat_f_clinic_ru` | voice | 3 s | ✅ civ_chat_f_clinic_ru_01.mp3, civ_chat_f_clinic_ru_02.mp3, civ_chat_f_clinic_ru_03.mp3 | woman telling a neighbour about her morning, tired, speaking Russian (as spoken in eastern Ukraine): "Всё утро просидела в поликлинике.", outdoors, a city street |
| `civ_chat_f_sister_so` | voice | 3 s | ✅ civ_chat_f_sister_so_01.mp3, civ_chat_f_sister_so_02.mp3, civ_chat_f_sister_so_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Somali: "Walaashay ayaa berri noo imanaysa.", outdoors, a city street |
| `civ_chat_f_sister_bs` | voice | 3 s | ✅ civ_chat_f_sister_bs_01.mp3, civ_chat_f_sister_bs_02.mp3, civ_chat_f_sister_bs_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Bosnian: "Sestra mi dolazi sutra iz Sarajeva.", outdoors, a city street |
| `civ_chat_f_sister_sq` | voice | 3 s | ✅ civ_chat_f_sister_sq_01.mp3, civ_chat_f_sister_sq_02.mp3, civ_chat_f_sister_sq_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Albanian: "Motra më vjen nesër nga Prishtina.", outdoors, a city street |
| `civ_chat_f_sister_ar` | voice | 3 s | ✅ civ_chat_f_sister_ar_01.mp3, civ_chat_f_sister_ar_02.mp3, civ_chat_f_sister_ar_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Iraqi Arabic: "Ukhti jaaya baachir min Baghdad.", outdoors, a city street |
| `civ_chat_f_sister_uk` | voice | 3 s | ✅ civ_chat_f_sister_uk_01.mp3, civ_chat_f_sister_uk_02.mp3, civ_chat_f_sister_uk_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Ukrainian: "Сестра завтра приїжджає з Києва.", outdoors, a city street |
| `civ_chat_f_sister_pl` | voice | 3 s | ✅ civ_chat_f_sister_pl_01.mp3, civ_chat_f_sister_pl_02.mp3, civ_chat_f_sister_pl_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Polish: "Siostra przyjeżdża jutro z Lublina.", outdoors, a city street |
| `civ_chat_f_sister_ps` | voice | 3 s | ✅ civ_chat_f_sister_ps_01.mp3, civ_chat_f_sister_ps_02.mp3, civ_chat_f_sister_ps_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Afghan Pashto: "Zma khor saba la Kabula razi.", outdoors, a city street |
| `civ_chat_f_sister_prs` | voice | 3 s | ✅ civ_chat_f_sister_prs_01.mp3, civ_chat_f_sister_prs_02.mp3, civ_chat_f_sister_prs_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Afghan Dari: "Khaharam farda az Kabul meyayad.", outdoors, a city street |
| `civ_chat_f_sister_ru` | voice | 3 s | ✅ civ_chat_f_sister_ru_01.mp3, civ_chat_f_sister_ru_02.mp3, civ_chat_f_sister_ru_03.mp3 | woman telling a neighbour her sister is visiting, glad, speaking Russian (as spoken in eastern Ukraine): "Сестра завтра приезжает из Харькова.", outdoors, a city street |
| `civ_chat_e_old_so` | voice | 3 s | ✅ civ_chat_e_old_so_01.mp3, civ_chat_e_old_so_02.mp3, civ_chat_e_old_so_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Somali: "Waagii hore, noloshu way ka fududayd.", outdoors, a city street |
| `civ_chat_e_old_bs` | voice | 3 s | ✅ civ_chat_e_old_bs_01.mp3, civ_chat_e_old_bs_02.mp3, civ_chat_e_old_bs_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Bosnian: "Prije rata je bilo bolje, vjeruj mi.", outdoors, a city street |
| `civ_chat_e_old_sq` | voice | 3 s | ✅ civ_chat_e_old_sq_01.mp3, civ_chat_e_old_sq_02.mp3, civ_chat_e_old_sq_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Albanian: "Më parë ishte më mirë, besomë.", outdoors, a city street |
| `civ_chat_e_old_ar` | voice | 3 s | ✅ civ_chat_e_old_ar_01.mp3, civ_chat_e_old_ar_02.mp3, civ_chat_e_old_ar_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Iraqi Arabic: "Zamaan chaanat id-dinya ahsan, sadgni.", outdoors, a city street |
| `civ_chat_e_old_uk` | voice | 3 s | ✅ civ_chat_e_old_uk_01.mp3, civ_chat_e_old_uk_02.mp3, civ_chat_e_old_uk_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Ukrainian: "До війни було краще, повір мені.", outdoors, a city street |
| `civ_chat_e_old_pl` | voice | 3 s | ✅ civ_chat_e_old_pl_01.mp3, civ_chat_e_old_pl_02.mp3, civ_chat_e_old_pl_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Polish: "Kiedyś było lepiej, wierz mi.", outdoors, a city street |
| `civ_chat_e_old_ps` | voice | 3 s | ✅ civ_chat_e_old_ps_01.mp3, civ_chat_e_old_ps_02.mp3, civ_chat_e_old_ps_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Afghan Pashto: "Pakhwa zhwand asan wu, ma bawar wuka.", outdoors, a city street |
| `civ_chat_e_old_prs` | voice | 3 s | ✅ civ_chat_e_old_prs_01.mp3, civ_chat_e_old_prs_02.mp3, civ_chat_e_old_prs_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Afghan Dari: "Pesh az jang zendagi behtar bud, bawar kon.", outdoors, a city street |
| `civ_chat_e_old_ru` | voice | 3 s | ✅ civ_chat_e_old_ru_01.mp3, civ_chat_e_old_ru_02.mp3, civ_chat_e_old_ru_03.mp3 | old man reminiscing to a friend, slow, wistful, speaking Russian (as spoken in eastern Ukraine): "До войны было лучше, поверь мне.", outdoors, a city street |
| `civ_chat_e_back_so` | voice | 3 s | ✅ civ_chat_e_back_so_01.mp3, civ_chat_e_back_so_02.mp3, civ_chat_e_back_so_03.mp3 | old man complaining about his aches, slow, speaking Somali: "Dhabarkaygu wuu i xanuunayaa maalintii oo dhan.", outdoors, a city street |
| `civ_chat_e_back_bs` | voice | 3 s | ✅ civ_chat_e_back_bs_01.mp3, civ_chat_e_back_bs_02.mp3, civ_chat_e_back_bs_03.mp3 | old man complaining about his aches, slow, speaking Bosnian: "Leđa me bole od jutros.", outdoors, a city street |
| `civ_chat_e_back_sq` | voice | 3 s | ✅ civ_chat_e_back_sq_01.mp3, civ_chat_e_back_sq_02.mp3, civ_chat_e_back_sq_03.mp3 | old man complaining about his aches, slow, speaking Albanian: "Më dhemb shpina që nga mëngjesi.", outdoors, a city street |
| `civ_chat_e_back_ar` | voice | 3 s | ✅ civ_chat_e_back_ar_01.mp3, civ_chat_e_back_ar_02.mp3, civ_chat_e_back_ar_03.mp3 | old man complaining about his aches, slow, speaking Iraqi Arabic: "Dhahri da-yoja‘ni min is-subuh.", outdoors, a city street |
| `civ_chat_e_back_uk` | voice | 3 s | ✅ civ_chat_e_back_uk_01.mp3, civ_chat_e_back_uk_02.mp3, civ_chat_e_back_uk_03.mp3 | old man complaining about his aches, slow, speaking Ukrainian: "Спина болить з самого ранку.", outdoors, a city street |
| `civ_chat_e_back_pl` | voice | 3 s | ✅ civ_chat_e_back_pl_01.mp3, civ_chat_e_back_pl_02.mp3, civ_chat_e_back_pl_03.mp3 | old man complaining about his aches, slow, speaking Polish: "Krzyż mnie boli od rana.", outdoors, a city street |
| `civ_chat_e_back_ps` | voice | 3 s | ✅ civ_chat_e_back_ps_01.mp3, civ_chat_e_back_ps_02.mp3, civ_chat_e_back_ps_03.mp3 | old man complaining about his aches, slow, speaking Afghan Pashto: "La sahara mi mla khuzhizhi.", outdoors, a city street |
| `civ_chat_e_back_prs` | voice | 3 s | ✅ civ_chat_e_back_prs_01.mp3, civ_chat_e_back_prs_02.mp3, civ_chat_e_back_prs_03.mp3 | old man complaining about his aches, slow, speaking Afghan Dari: "Az sobh kamaram dard mekuna.", outdoors, a city street |
| `civ_chat_e_back_ru` | voice | 3 s | ✅ civ_chat_e_back_ru_01.mp3, civ_chat_e_back_ru_02.mp3, civ_chat_e_back_ru_03.mp3 | old man complaining about his aches, slow, speaking Russian (as spoken in eastern Ukraine): "Спина болит с самого утра.", outdoors, a city street |
| `civ_chat_e_young_so` | voice | 3 s | ✅ civ_chat_e_young_so_01.mp3, civ_chat_e_young_so_02.mp3, civ_chat_e_young_so_03.mp3 | old man grumbling about young people, shaking his head, speaking Somali: "Dhallinyarada maanta ma dhegeystaan.", outdoors, a city street |
| `civ_chat_e_young_bs` | voice | 3 s | ✅ civ_chat_e_young_bs_01.mp3, civ_chat_e_young_bs_02.mp3, civ_chat_e_young_bs_03.mp3 | old man grumbling about young people, shaking his head, speaking Bosnian: "Ova današnja omladina nikog ne sluša.", outdoors, a city street |
| `civ_chat_e_young_sq` | voice | 3 s | ✅ civ_chat_e_young_sq_01.mp3, civ_chat_e_young_sq_02.mp3, civ_chat_e_young_sq_03.mp3 | old man grumbling about young people, shaking his head, speaking Albanian: "Të rinjtë e sotëm nuk dëgjojnë askënd.", outdoors, a city street |
| `civ_chat_e_young_ar` | voice | 3 s | ✅ civ_chat_e_young_ar_01.mp3, civ_chat_e_young_ar_02.mp3, civ_chat_e_young_ar_03.mp3 | old man grumbling about young people, shaking his head, speaking Iraqi Arabic: "Shabaab hal-yom ma yisma‘un kalaam ahad.", outdoors, a city street |
| `civ_chat_e_young_uk` | voice | 3 s | ✅ civ_chat_e_young_uk_01.mp3, civ_chat_e_young_uk_02.mp3, civ_chat_e_young_uk_03.mp3 | old man grumbling about young people, shaking his head, speaking Ukrainian: "Молодь сьогодні нікого не слухає.", outdoors, a city street |
| `civ_chat_e_young_pl` | voice | 3 s | ✅ civ_chat_e_young_pl_01.mp3, civ_chat_e_young_pl_02.mp3, civ_chat_e_young_pl_03.mp3 | old man grumbling about young people, shaking his head, speaking Polish: "Ta dzisiejsza młodzież nikogo nie słucha.", outdoors, a city street |
| `civ_chat_e_young_ps` | voice | 3 s | ✅ civ_chat_e_young_ps_01.mp3, civ_chat_e_young_ps_02.mp3, civ_chat_e_young_ps_03.mp3 | old man grumbling about young people, shaking his head, speaking Afghan Pashto: "Nan saba zwanan da hechaa khabara na awri.", outdoors, a city street |
| `civ_chat_e_young_prs` | voice | 3 s | ✅ civ_chat_e_young_prs_01.mp3, civ_chat_e_young_prs_02.mp3, civ_chat_e_young_prs_03.mp3 | old man grumbling about young people, shaking his head, speaking Afghan Dari: "Jawanha-e imroz ba gap-e hichkas gosh nemetan.", outdoors, a city street |
| `civ_chat_e_young_ru` | voice | 3 s | ✅ civ_chat_e_young_ru_01.mp3, civ_chat_e_young_ru_02.mp3, civ_chat_e_young_ru_03.mp3 | old man grumbling about young people, shaking his head, speaking Russian (as spoken in eastern Ukraine): "Молодёжь сейчас никого не слушает.", outdoors, a city street |
| `civ_chat_e_prayer_so` | voice | 3 s | ✅ civ_chat_e_prayer_so_01.mp3, civ_chat_e_prayer_so_02.mp3, civ_chat_e_prayer_so_03.mp3 | old man telling his friends it is time to pray, calm, speaking Somali: "Waa waqtigii salaadda. Aan tagno.", outdoors, a city street |
| `civ_chat_e_prayer_bs` | voice | 3 s | ✅ civ_chat_e_prayer_bs_01.mp3, civ_chat_e_prayer_bs_02.mp3, civ_chat_e_prayer_bs_03.mp3 | old man telling his friends it is time to pray, calm, speaking Bosnian: "Ezan je. Idem u džamiju.", outdoors, a city street |
| `civ_chat_e_prayer_sq` | voice | 3 s | ✅ civ_chat_e_prayer_sq_01.mp3, civ_chat_e_prayer_sq_02.mp3, civ_chat_e_prayer_sq_03.mp3 | old man telling his friends it is time to pray, calm, speaking Albanian: "Po thërret ezani. Po shkoj në xhami.", outdoors, a city street |
| `civ_chat_e_prayer_ar` | voice | 3 s | ✅ civ_chat_e_prayer_ar_01.mp3, civ_chat_e_prayer_ar_02.mp3, civ_chat_e_prayer_ar_03.mp3 | old man telling his friends it is time to pray, calm, speaking Iraqi Arabic: "Hadha il-adhaan. Khalli nruuh nsalli.", outdoors, a city street |
| `civ_chat_e_prayer_uk` | voice | 3 s | ✅ civ_chat_e_prayer_uk_01.mp3, civ_chat_e_prayer_uk_02.mp3, civ_chat_e_prayer_uk_03.mp3 | old man telling his friends it is time to pray, calm, speaking Ukrainian: "Дзвонять до служби. Піду до церкви.", outdoors, a city street |
| `civ_chat_e_prayer_pl` | voice | 3 s | ✅ civ_chat_e_prayer_pl_01.mp3, civ_chat_e_prayer_pl_02.mp3, civ_chat_e_prayer_pl_03.mp3 | old man telling his friends it is time to pray, calm, speaking Polish: "Dzwonią na mszę. Idę do kościoła.", outdoors, a city street |
| `civ_chat_e_prayer_ps` | voice | 3 s | ✅ civ_chat_e_prayer_ps_01.mp3, civ_chat_e_prayer_ps_02.mp3, civ_chat_e_prayer_ps_03.mp3 | old man telling his friends it is time to pray, calm, speaking Afghan Pashto: "Azan shu. Raza chi jumat ta lar shu.", outdoors, a city street |
| `civ_chat_e_prayer_prs` | voice | 3 s | ✅ civ_chat_e_prayer_prs_01.mp3, civ_chat_e_prayer_prs_02.mp3, civ_chat_e_prayer_prs_03.mp3 | old man telling his friends it is time to pray, calm, speaking Afghan Dari: "Azan shod. Biya ki ba masjid berim.", outdoors, a city street |
| `civ_chat_e_prayer_ru` | voice | 3 s | ✅ civ_chat_e_prayer_ru_01.mp3, civ_chat_e_prayer_ru_02.mp3, civ_chat_e_prayer_ru_03.mp3 | old man telling his friends it is time to pray, calm, speaking Russian (as spoken in eastern Ukraine): "Звонят к службе. Пойду в церковь.", outdoors, a city street |
| `civ_reply_a_m_so` | voice | 1.2 s | ✅ civ_reply_a_m_so_01.mp3, civ_reply_a_m_so_02.mp3, civ_reply_a_m_so_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Somali: "Run miyaa?", outdoors, a city street |
| `civ_reply_a_m_bs` | voice | 1.2 s | ✅ civ_reply_a_m_bs_01.mp3, civ_reply_a_m_bs_02.mp3, civ_reply_a_m_bs_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Bosnian: "Stvarno?", outdoors, a city street |
| `civ_reply_a_m_sq` | voice | 1.2 s | ✅ civ_reply_a_m_sq_01.mp3, civ_reply_a_m_sq_02.mp3, civ_reply_a_m_sq_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Albanian: "Vërtet?", outdoors, a city street |
| `civ_reply_a_m_ar` | voice | 1.2 s | ✅ civ_reply_a_m_ar_01.mp3, civ_reply_a_m_ar_02.mp3, civ_reply_a_m_ar_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Iraqi Arabic: "Sudug?", outdoors, a city street |
| `civ_reply_a_m_uk` | voice | 1.2 s | ✅ civ_reply_a_m_uk_01.mp3, civ_reply_a_m_uk_02.mp3, civ_reply_a_m_uk_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Ukrainian: "Справді?", outdoors, a city street |
| `civ_reply_a_m_pl` | voice | 1.2 s | ✅ civ_reply_a_m_pl_01.mp3, civ_reply_a_m_pl_02.mp3, civ_reply_a_m_pl_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Polish: "Naprawdę?", outdoors, a city street |
| `civ_reply_a_m_ps` | voice | 1.2 s | ✅ civ_reply_a_m_ps_01.mp3, civ_reply_a_m_ps_02.mp3, civ_reply_a_m_ps_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Afghan Pashto: "Rishtiya?", outdoors, a city street |
| `civ_reply_a_m_prs` | voice | 1.2 s | ✅ civ_reply_a_m_prs_01.mp3, civ_reply_a_m_prs_02.mp3, civ_reply_a_m_prs_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Afghan Dari: "Rasti?", outdoors, a city street |
| `civ_reply_a_m_ru` | voice | 1.2 s | ✅ civ_reply_a_m_ru_01.mp3, civ_reply_a_m_ru_02.mp3, civ_reply_a_m_ru_03.mp3 | man answering a neighbour in conversation, surprised, “really?”, speaking Russian (as spoken in eastern Ukraine): "Правда?", outdoors, a city street |
| `civ_reply_a_f_so` | voice | 1.2 s | ✅ civ_reply_a_f_so_01.mp3, civ_reply_a_f_so_02.mp3, civ_reply_a_f_so_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Somali: "Run miyaa?", outdoors, a city street |
| `civ_reply_a_f_bs` | voice | 1.2 s | ✅ civ_reply_a_f_bs_01.mp3, civ_reply_a_f_bs_02.mp3, civ_reply_a_f_bs_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Bosnian: "Stvarno?", outdoors, a city street |
| `civ_reply_a_f_sq` | voice | 1.2 s | ✅ civ_reply_a_f_sq_01.mp3, civ_reply_a_f_sq_02.mp3, civ_reply_a_f_sq_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Albanian: "Vërtet?", outdoors, a city street |
| `civ_reply_a_f_ar` | voice | 1.2 s | ✅ civ_reply_a_f_ar_01.mp3, civ_reply_a_f_ar_02.mp3, civ_reply_a_f_ar_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Iraqi Arabic: "Sudug?", outdoors, a city street |
| `civ_reply_a_f_uk` | voice | 1.2 s | ✅ civ_reply_a_f_uk_01.mp3, civ_reply_a_f_uk_02.mp3, civ_reply_a_f_uk_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Ukrainian: "Справді?", outdoors, a city street |
| `civ_reply_a_f_pl` | voice | 1.2 s | ✅ civ_reply_a_f_pl_01.mp3, civ_reply_a_f_pl_02.mp3, civ_reply_a_f_pl_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Polish: "Naprawdę?", outdoors, a city street |
| `civ_reply_a_f_ps` | voice | 1.2 s | ✅ civ_reply_a_f_ps_01.mp3, civ_reply_a_f_ps_02.mp3, civ_reply_a_f_ps_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Afghan Pashto: "Rishtiya?", outdoors, a city street |
| `civ_reply_a_f_prs` | voice | 1.2 s | ✅ civ_reply_a_f_prs_01.mp3, civ_reply_a_f_prs_02.mp3, civ_reply_a_f_prs_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Afghan Dari: "Rasti?", outdoors, a city street |
| `civ_reply_a_f_ru` | voice | 1.2 s | ✅ civ_reply_a_f_ru_01.mp3, civ_reply_a_f_ru_02.mp3, civ_reply_a_f_ru_03.mp3 | woman answering a neighbour in conversation, surprised, “really?”, speaking Russian (as spoken in eastern Ukraine): "Правда?", outdoors, a city street |
| `civ_reply_b_m_so` | voice | 1.5 s | ✅ civ_reply_b_m_so_01.mp3, civ_reply_b_m_so_02.mp3, civ_reply_b_m_so_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Somali: "Haa, haa. Run baad sheegtay.", outdoors, a city street |
| `civ_reply_b_m_bs` | voice | 1.5 s | ✅ civ_reply_b_m_bs_01.mp3, civ_reply_b_m_bs_02.mp3, civ_reply_b_m_bs_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Bosnian: "Tako je, tako je.", outdoors, a city street |
| `civ_reply_b_m_sq` | voice | 1.5 s | ✅ civ_reply_b_m_sq_01.mp3, civ_reply_b_m_sq_02.mp3, civ_reply_b_m_sq_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Albanian: "Ashtu është, ashtu.", outdoors, a city street |
| `civ_reply_b_m_ar` | voice | 1.5 s | ✅ civ_reply_b_m_ar_01.mp3, civ_reply_b_m_ar_02.mp3, civ_reply_b_m_ar_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Iraqi Arabic: "Ee, sahh, sahh.", outdoors, a city street |
| `civ_reply_b_m_uk` | voice | 1.5 s | ✅ civ_reply_b_m_uk_01.mp3, civ_reply_b_m_uk_02.mp3, civ_reply_b_m_uk_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Ukrainian: "Так, так. Правду кажеш.", outdoors, a city street |
| `civ_reply_b_m_pl` | voice | 1.5 s | ✅ civ_reply_b_m_pl_01.mp3, civ_reply_b_m_pl_02.mp3, civ_reply_b_m_pl_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Polish: "No tak, tak. Prawda.", outdoors, a city street |
| `civ_reply_b_m_ps` | voice | 1.5 s | ✅ civ_reply_b_m_ps_01.mp3, civ_reply_b_m_ps_02.mp3, civ_reply_b_m_ps_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Afghan Pashto: "Ho, ho. Rishtiya waye.", outdoors, a city street |
| `civ_reply_b_m_prs` | voice | 1.5 s | ✅ civ_reply_b_m_prs_01.mp3, civ_reply_b_m_prs_02.mp3, civ_reply_b_m_prs_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Afghan Dari: "Ha, ha. Rast megi.", outdoors, a city street |
| `civ_reply_b_m_ru` | voice | 1.5 s | ✅ civ_reply_b_m_ru_01.mp3, civ_reply_b_m_ru_02.mp3, civ_reply_b_m_ru_03.mp3 | man answering a neighbour in conversation, agreeing, nodding, speaking Russian (as spoken in eastern Ukraine): "Да, да. Правду говоришь.", outdoors, a city street |
| `civ_reply_b_f_so` | voice | 1.5 s | ✅ civ_reply_b_f_so_01.mp3, civ_reply_b_f_so_02.mp3, civ_reply_b_f_so_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Somali: "Haa, haa. Run baad sheegtay.", outdoors, a city street |
| `civ_reply_b_f_bs` | voice | 1.5 s | ✅ civ_reply_b_f_bs_01.mp3, civ_reply_b_f_bs_02.mp3, civ_reply_b_f_bs_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Bosnian: "Tako je, tako je.", outdoors, a city street |
| `civ_reply_b_f_sq` | voice | 1.5 s | ✅ civ_reply_b_f_sq_01.mp3, civ_reply_b_f_sq_02.mp3, civ_reply_b_f_sq_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Albanian: "Ashtu është, ashtu.", outdoors, a city street |
| `civ_reply_b_f_ar` | voice | 1.5 s | ✅ civ_reply_b_f_ar_01.mp3, civ_reply_b_f_ar_02.mp3, civ_reply_b_f_ar_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Iraqi Arabic: "Ee, sahh, sahh.", outdoors, a city street |
| `civ_reply_b_f_uk` | voice | 1.5 s | ✅ civ_reply_b_f_uk_01.mp3, civ_reply_b_f_uk_02.mp3, civ_reply_b_f_uk_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Ukrainian: "Так, так. Правду кажеш.", outdoors, a city street |
| `civ_reply_b_f_pl` | voice | 1.5 s | ✅ civ_reply_b_f_pl_01.mp3, civ_reply_b_f_pl_02.mp3, civ_reply_b_f_pl_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Polish: "No tak, tak. Prawda.", outdoors, a city street |
| `civ_reply_b_f_ps` | voice | 1.5 s | ✅ civ_reply_b_f_ps_01.mp3, civ_reply_b_f_ps_02.mp3, civ_reply_b_f_ps_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Afghan Pashto: "Ho, ho. Rishtiya waye.", outdoors, a city street |
| `civ_reply_b_f_prs` | voice | 1.5 s | ✅ civ_reply_b_f_prs_01.mp3, civ_reply_b_f_prs_02.mp3, civ_reply_b_f_prs_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Afghan Dari: "Ha, ha. Rast megi.", outdoors, a city street |
| `civ_reply_b_f_ru` | voice | 1.5 s | ✅ civ_reply_b_f_ru_01.mp3, civ_reply_b_f_ru_02.mp3, civ_reply_b_f_ru_03.mp3 | woman answering a neighbour in conversation, agreeing, nodding, speaking Russian (as spoken in eastern Ukraine): "Да, да. Правду говоришь.", outdoors, a city street |
| `civ_reply_c_m_so` | voice | 1.2 s | ✅ civ_reply_c_m_so_01.mp3, civ_reply_c_m_so_02.mp3, civ_reply_c_m_so_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Somali: "Inshallah.", outdoors, a city street |
| `civ_reply_c_m_bs` | voice | 1.2 s | ✅ civ_reply_c_m_bs_01.mp3, civ_reply_c_m_bs_02.mp3, civ_reply_c_m_bs_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Bosnian: "Ako Bog da.", outdoors, a city street |
| `civ_reply_c_m_sq` | voice | 1.2 s | ✅ civ_reply_c_m_sq_01.mp3, civ_reply_c_m_sq_02.mp3, civ_reply_c_m_sq_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Albanian: "Në dashtë Zoti.", outdoors, a city street |
| `civ_reply_c_m_ar` | voice | 1.2 s | ✅ civ_reply_c_m_ar_01.mp3, civ_reply_c_m_ar_02.mp3, civ_reply_c_m_ar_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Iraqi Arabic: "Inshallah.", outdoors, a city street |
| `civ_reply_c_m_uk` | voice | 1.2 s | ✅ civ_reply_c_m_uk_01.mp3, civ_reply_c_m_uk_02.mp3, civ_reply_c_m_uk_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Ukrainian: "Дай Боже.", outdoors, a city street |
| `civ_reply_c_m_pl` | voice | 1.2 s | ✅ civ_reply_c_m_pl_01.mp3, civ_reply_c_m_pl_02.mp3, civ_reply_c_m_pl_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Polish: "Daj Boże.", outdoors, a city street |
| `civ_reply_c_m_ps` | voice | 1.2 s | ✅ civ_reply_c_m_ps_01.mp3, civ_reply_c_m_ps_02.mp3, civ_reply_c_m_ps_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Afghan Pashto: "Inshallah.", outdoors, a city street |
| `civ_reply_c_m_prs` | voice | 1.2 s | ✅ civ_reply_c_m_prs_01.mp3, civ_reply_c_m_prs_02.mp3, civ_reply_c_m_prs_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Afghan Dari: "Inshallah.", outdoors, a city street |
| `civ_reply_c_m_ru` | voice | 1.2 s | ✅ civ_reply_c_m_ru_01.mp3, civ_reply_c_m_ru_02.mp3, civ_reply_c_m_ru_03.mp3 | man answering a neighbour in conversation, hopeful, a sigh, speaking Russian (as spoken in eastern Ukraine): "Дай Бог.", outdoors, a city street |
| `civ_reply_c_f_so` | voice | 1.2 s | ✅ civ_reply_c_f_so_01.mp3, civ_reply_c_f_so_02.mp3, civ_reply_c_f_so_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Somali: "Inshallah.", outdoors, a city street |
| `civ_reply_c_f_bs` | voice | 1.2 s | ✅ civ_reply_c_f_bs_01.mp3, civ_reply_c_f_bs_02.mp3, civ_reply_c_f_bs_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Bosnian: "Ako Bog da.", outdoors, a city street |
| `civ_reply_c_f_sq` | voice | 1.2 s | ✅ civ_reply_c_f_sq_01.mp3, civ_reply_c_f_sq_02.mp3, civ_reply_c_f_sq_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Albanian: "Në dashtë Zoti.", outdoors, a city street |
| `civ_reply_c_f_ar` | voice | 1.2 s | ✅ civ_reply_c_f_ar_01.mp3, civ_reply_c_f_ar_02.mp3, civ_reply_c_f_ar_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Iraqi Arabic: "Inshallah.", outdoors, a city street |
| `civ_reply_c_f_uk` | voice | 1.2 s | ✅ civ_reply_c_f_uk_01.mp3, civ_reply_c_f_uk_02.mp3, civ_reply_c_f_uk_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Ukrainian: "Дай Боже.", outdoors, a city street |
| `civ_reply_c_f_pl` | voice | 1.2 s | ✅ civ_reply_c_f_pl_01.mp3, civ_reply_c_f_pl_02.mp3, civ_reply_c_f_pl_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Polish: "Daj Boże.", outdoors, a city street |
| `civ_reply_c_f_ps` | voice | 1.2 s | ✅ civ_reply_c_f_ps_01.mp3, civ_reply_c_f_ps_02.mp3, civ_reply_c_f_ps_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Afghan Pashto: "Inshallah.", outdoors, a city street |
| `civ_reply_c_f_prs` | voice | 1.2 s | ✅ civ_reply_c_f_prs_01.mp3, civ_reply_c_f_prs_02.mp3, civ_reply_c_f_prs_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Afghan Dari: "Inshallah.", outdoors, a city street |
| `civ_reply_c_f_ru` | voice | 1.2 s | ✅ civ_reply_c_f_ru_01.mp3, civ_reply_c_f_ru_02.mp3, civ_reply_c_f_ru_03.mp3 | woman answering a neighbour in conversation, hopeful, a sigh, speaking Russian (as spoken in eastern Ukraine): "Дай Бог.", outdoors, a city street |
| `civ_reply_d_m_so` | voice | 1.2 s | ✅ civ_reply_d_m_so_01.mp3, civ_reply_d_m_so_02.mp3, civ_reply_d_m_so_03.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Somali: "Maya! Ha i sheegin!", outdoors, a city street |
| `civ_reply_d_m_bs` | voice | 1.2 s | ✅ civ_reply_d_m_bs_01.mp3, civ_reply_d_m_bs_02.mp3, civ_reply_d_m_bs_03.mp3, civ_reply_d_m_bs_04.mp3, civ_reply_d_m_bs_05.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Bosnian: "Ma, nemoj!", outdoors, a city street |
| `civ_reply_d_m_sq` | voice | 1.2 s | ✅ civ_reply_d_m_sq_01.mp3, civ_reply_d_m_sq_02.mp3, civ_reply_d_m_sq_03.mp3, civ_reply_d_m_sq_04.mp3, civ_reply_d_m_sq_05.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Albanian: "Mos e thuaj!", outdoors, a city street |
| `civ_reply_d_m_ar` | voice | 1.2 s | ✅ civ_reply_d_m_ar_01.mp3, civ_reply_d_m_ar_02.mp3, civ_reply_d_m_ar_03.mp3, civ_reply_d_m_ar_04.mp3, civ_reply_d_m_ar_05.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Iraqi Arabic: "La, walla?", outdoors, a city street |
| `civ_reply_d_m_uk` | voice | 1.2 s | ✅ civ_reply_d_m_uk_01.mp3, civ_reply_d_m_uk_02.mp3, civ_reply_d_m_uk_03.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Ukrainian: "Та ну! Не може бути!", outdoors, a city street |
| `civ_reply_d_m_pl` | voice | 1.2 s | ✅ civ_reply_d_m_pl_01.mp3, civ_reply_d_m_pl_02.mp3, civ_reply_d_m_pl_03.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Polish: "Nie gadaj! Niemożliwe!", outdoors, a city street |
| `civ_reply_d_m_ps` | voice | 1.2 s | ✅ civ_reply_d_m_ps_01.mp3, civ_reply_d_m_ps_02.mp3, civ_reply_d_m_ps_03.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Afghan Pashto: "Na! Rishtiya?", outdoors, a city street |
| `civ_reply_d_m_prs` | voice | 1.2 s | ✅ civ_reply_d_m_prs_01.mp3, civ_reply_d_m_prs_02.mp3, civ_reply_d_m_prs_03.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Afghan Dari: "Na baba! Rasti?", outdoors, a city street |
| `civ_reply_d_m_ru` | voice | 1.2 s | ✅ civ_reply_d_m_ru_01.mp3, civ_reply_d_m_ru_02.mp3, civ_reply_d_m_ru_03.mp3 | man answering a neighbour in conversation, amazed, “no way!”, speaking Russian (as spoken in eastern Ukraine): "Да ну! Не может быть!", outdoors, a city street |
| `civ_reply_d_f_so` | voice | 1.2 s | ✅ civ_reply_d_f_so_01.mp3, civ_reply_d_f_so_02.mp3, civ_reply_d_f_so_03.mp3, civ_reply_d_f_so_04.mp3, civ_reply_d_f_so_05.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Somali: "Maya! Ha i sheegin!", outdoors, a city street |
| `civ_reply_d_f_bs` | voice | 1.2 s | ✅ civ_reply_d_f_bs_01.mp3, civ_reply_d_f_bs_02.mp3, civ_reply_d_f_bs_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Bosnian: "Ma, nemoj!", outdoors, a city street |
| `civ_reply_d_f_sq` | voice | 1.2 s | ✅ civ_reply_d_f_sq_01.mp3, civ_reply_d_f_sq_02.mp3, civ_reply_d_f_sq_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Albanian: "Mos e thuaj!", outdoors, a city street |
| `civ_reply_d_f_ar` | voice | 1.2 s | ✅ civ_reply_d_f_ar_01.mp3, civ_reply_d_f_ar_02.mp3, civ_reply_d_f_ar_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Iraqi Arabic: "La, walla?", outdoors, a city street |
| `civ_reply_d_f_uk` | voice | 1.2 s | ✅ civ_reply_d_f_uk_01.mp3, civ_reply_d_f_uk_02.mp3, civ_reply_d_f_uk_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Ukrainian: "Та ну! Не може бути!", outdoors, a city street |
| `civ_reply_d_f_pl` | voice | 1.2 s | ✅ civ_reply_d_f_pl_01.mp3, civ_reply_d_f_pl_02.mp3, civ_reply_d_f_pl_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Polish: "Nie gadaj! Niemożliwe!", outdoors, a city street |
| `civ_reply_d_f_ps` | voice | 1.2 s | ✅ civ_reply_d_f_ps_01.mp3, civ_reply_d_f_ps_02.mp3, civ_reply_d_f_ps_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Afghan Pashto: "Na! Rishtiya?", outdoors, a city street |
| `civ_reply_d_f_prs` | voice | 1.2 s | ✅ civ_reply_d_f_prs_01.mp3, civ_reply_d_f_prs_02.mp3, civ_reply_d_f_prs_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Afghan Dari: "Na baba! Rasti?", outdoors, a city street |
| `civ_reply_d_f_ru` | voice | 1.2 s | ✅ civ_reply_d_f_ru_01.mp3, civ_reply_d_f_ru_02.mp3, civ_reply_d_f_ru_03.mp3 | woman answering a neighbour in conversation, amazed, “no way!”, speaking Russian (as spoken in eastern Ukraine): "Да ну! Не может быть!", outdoors, a city street |
| `vo_bearing_000` | voice | 1.8 s | ✅ vo_bearing_000_01.mp3, vo_bearing_000_02.mp3, vo_bearing_000_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-zero-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_005` | voice | 1.8 s | ✅ vo_bearing_005_01.mp3, vo_bearing_005_02.mp3, vo_bearing_005_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-zero-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_010` | voice | 1.8 s | ✅ vo_bearing_010_01.mp3, vo_bearing_010_02.mp3, vo_bearing_010_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-one-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_015` | voice | 1.8 s | ✅ vo_bearing_015_01.mp3, vo_bearing_015_02.mp3, vo_bearing_015_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-one-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_020` | voice | 1.8 s | ✅ vo_bearing_020_01.mp3, vo_bearing_020_02.mp3, vo_bearing_020_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-two-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_025` | voice | 1.8 s | ✅ vo_bearing_025_01.mp3, vo_bearing_025_02.mp3, vo_bearing_025_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-two-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_030` | voice | 1.8 s | ✅ vo_bearing_030_01.mp3, vo_bearing_030_02.mp3, vo_bearing_030_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-three-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_035` | voice | 1.8 s | ✅ vo_bearing_035_01.mp3, vo_bearing_035_02.mp3, vo_bearing_035_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-three-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_040` | voice | 1.8 s | ✅ vo_bearing_040_01.mp3, vo_bearing_040_02.mp3, vo_bearing_040_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-four-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_045` | voice | 1.8 s | ✅ vo_bearing_045_01.mp3, vo_bearing_045_02.mp3, vo_bearing_045_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-four-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_050` | voice | 1.8 s | ✅ vo_bearing_050_01.mp3, vo_bearing_050_02.mp3, vo_bearing_050_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-five-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_055` | voice | 1.8 s | ✅ vo_bearing_055_01.mp3, vo_bearing_055_02.mp3, vo_bearing_055_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-five-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_060` | voice | 1.8 s | ✅ vo_bearing_060_01.mp3, vo_bearing_060_02.mp3, vo_bearing_060_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-six-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_065` | voice | 1.8 s | ✅ vo_bearing_065_01.mp3, vo_bearing_065_02.mp3, vo_bearing_065_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-six-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_070` | voice | 1.8 s | ✅ vo_bearing_070_01.mp3, vo_bearing_070_02.mp3, vo_bearing_070_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-seven-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_075` | voice | 1.8 s | ✅ vo_bearing_075_01.mp3, vo_bearing_075_02.mp3, vo_bearing_075_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-seven-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_080` | voice | 1.8 s | ✅ vo_bearing_080_01.mp3, vo_bearing_080_02.mp3, vo_bearing_080_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-eight-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_085` | voice | 1.8 s | ✅ vo_bearing_085_01.mp3, vo_bearing_085_02.mp3, vo_bearing_085_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-eight-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_090` | voice | 1.8 s | ✅ vo_bearing_090_01.mp3, vo_bearing_090_02.mp3, vo_bearing_090_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-niner-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_095` | voice | 1.8 s | ✅ vo_bearing_095_01.mp3, vo_bearing_095_02.mp3, vo_bearing_095_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing zero-niner-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_100` | voice | 1.8 s | ✅ vo_bearing_100_01.mp3, vo_bearing_100_02.mp3, vo_bearing_100_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-zero-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_105` | voice | 1.8 s | ✅ vo_bearing_105_01.mp3, vo_bearing_105_02.mp3, vo_bearing_105_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-zero-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_110` | voice | 1.8 s | ✅ vo_bearing_110_01.mp3, vo_bearing_110_02.mp3, vo_bearing_110_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-one-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_115` | voice | 1.8 s | ✅ vo_bearing_115_01.mp3, vo_bearing_115_02.mp3, vo_bearing_115_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-one-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_120` | voice | 1.8 s | ✅ vo_bearing_120_01.mp3, vo_bearing_120_02.mp3, vo_bearing_120_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-two-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_125` | voice | 1.8 s | ✅ vo_bearing_125_01.mp3, vo_bearing_125_02.mp3, vo_bearing_125_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-two-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_130` | voice | 1.8 s | ✅ vo_bearing_130_01.mp3, vo_bearing_130_02.mp3, vo_bearing_130_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-three-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_135` | voice | 1.8 s | ✅ vo_bearing_135_01.mp3, vo_bearing_135_02.mp3, vo_bearing_135_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-three-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_140` | voice | 1.8 s | ✅ vo_bearing_140_01.mp3, vo_bearing_140_02.mp3, vo_bearing_140_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-four-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_145` | voice | 1.8 s | ✅ vo_bearing_145_01.mp3, vo_bearing_145_02.mp3, vo_bearing_145_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-four-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_150` | voice | 1.8 s | ✅ vo_bearing_150_01.mp3, vo_bearing_150_02.mp3, vo_bearing_150_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-five-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_155` | voice | 1.8 s | ✅ vo_bearing_155_01.mp3, vo_bearing_155_02.mp3, vo_bearing_155_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-five-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_160` | voice | 1.8 s | ✅ vo_bearing_160_01.mp3, vo_bearing_160_02.mp3, vo_bearing_160_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-six-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_165` | voice | 1.8 s | ✅ vo_bearing_165_01.mp3, vo_bearing_165_02.mp3, vo_bearing_165_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-six-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_170` | voice | 1.8 s | ✅ vo_bearing_170_01.mp3, vo_bearing_170_02.mp3, vo_bearing_170_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-seven-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_175` | voice | 1.8 s | ✅ vo_bearing_175_01.mp3, vo_bearing_175_02.mp3, vo_bearing_175_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-seven-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_180` | voice | 1.8 s | ✅ vo_bearing_180_01.mp3, vo_bearing_180_02.mp3, vo_bearing_180_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-eight-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_185` | voice | 1.8 s | ✅ vo_bearing_185_01.mp3, vo_bearing_185_02.mp3, vo_bearing_185_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-eight-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_190` | voice | 1.8 s | ✅ vo_bearing_190_01.mp3, vo_bearing_190_02.mp3, vo_bearing_190_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-niner-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_195` | voice | 1.8 s | ✅ vo_bearing_195_01.mp3, vo_bearing_195_02.mp3, vo_bearing_195_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing one-niner-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_200` | voice | 1.8 s | ✅ vo_bearing_200_01.mp3, vo_bearing_200_02.mp3, vo_bearing_200_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-zero-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_205` | voice | 1.8 s | ✅ vo_bearing_205_01.mp3, vo_bearing_205_02.mp3, vo_bearing_205_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-zero-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_210` | voice | 1.8 s | ✅ vo_bearing_210_01.mp3, vo_bearing_210_02.mp3, vo_bearing_210_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-one-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_215` | voice | 1.8 s | ✅ vo_bearing_215_01.mp3, vo_bearing_215_02.mp3, vo_bearing_215_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-one-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_220` | voice | 1.8 s | ✅ vo_bearing_220_01.mp3, vo_bearing_220_02.mp3, vo_bearing_220_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-two-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_225` | voice | 1.8 s | ✅ vo_bearing_225_01.mp3, vo_bearing_225_02.mp3, vo_bearing_225_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-two-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_230` | voice | 1.8 s | ✅ vo_bearing_230_01.mp3, vo_bearing_230_02.mp3, vo_bearing_230_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-three-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_235` | voice | 1.8 s | ✅ vo_bearing_235_01.mp3, vo_bearing_235_02.mp3, vo_bearing_235_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-three-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_240` | voice | 1.8 s | ✅ vo_bearing_240_01.mp3, vo_bearing_240_02.mp3, vo_bearing_240_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-four-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_245` | voice | 1.8 s | ✅ vo_bearing_245_01.mp3, vo_bearing_245_02.mp3, vo_bearing_245_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-four-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_250` | voice | 1.8 s | ✅ vo_bearing_250_01.mp3, vo_bearing_250_02.mp3, vo_bearing_250_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-five-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_255` | voice | 1.8 s | ✅ vo_bearing_255_01.mp3, vo_bearing_255_02.mp3, vo_bearing_255_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-five-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_260` | voice | 1.8 s | ✅ vo_bearing_260_01.mp3, vo_bearing_260_02.mp3, vo_bearing_260_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-six-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_265` | voice | 1.8 s | ✅ vo_bearing_265_01.mp3, vo_bearing_265_02.mp3, vo_bearing_265_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-six-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_270` | voice | 1.8 s | ✅ vo_bearing_270_01.mp3, vo_bearing_270_02.mp3, vo_bearing_270_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-seven-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_275` | voice | 1.8 s | ✅ vo_bearing_275_01.mp3, vo_bearing_275_02.mp3, vo_bearing_275_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-seven-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_280` | voice | 1.8 s | ✅ vo_bearing_280_01.mp3, vo_bearing_280_02.mp3, vo_bearing_280_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-eight-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_285` | voice | 1.8 s | ✅ vo_bearing_285_01.mp3, vo_bearing_285_02.mp3, vo_bearing_285_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-eight-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_290` | voice | 1.8 s | ✅ vo_bearing_290_01.mp3, vo_bearing_290_02.mp3, vo_bearing_290_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-niner-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_295` | voice | 1.8 s | ✅ vo_bearing_295_01.mp3, vo_bearing_295_02.mp3, vo_bearing_295_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing two-niner-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_300` | voice | 1.8 s | ✅ vo_bearing_300_01.mp3, vo_bearing_300_02.mp3, vo_bearing_300_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-zero-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_305` | voice | 1.8 s | ✅ vo_bearing_305_01.mp3, vo_bearing_305_02.mp3, vo_bearing_305_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-zero-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_310` | voice | 1.8 s | ✅ vo_bearing_310_01.mp3, vo_bearing_310_02.mp3, vo_bearing_310_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-one-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_315` | voice | 1.8 s | ✅ vo_bearing_315_01.mp3, vo_bearing_315_02.mp3, vo_bearing_315_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-one-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_320` | voice | 1.8 s | ✅ vo_bearing_320_01.mp3, vo_bearing_320_02.mp3, vo_bearing_320_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-two-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_325` | voice | 1.8 s | ✅ vo_bearing_325_01.mp3, vo_bearing_325_02.mp3, vo_bearing_325_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-two-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_330` | voice | 1.8 s | ✅ vo_bearing_330_01.mp3, vo_bearing_330_02.mp3, vo_bearing_330_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-three-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_335` | voice | 1.8 s | ✅ vo_bearing_335_01.mp3, vo_bearing_335_02.mp3, vo_bearing_335_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-three-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_340` | voice | 1.8 s | ✅ vo_bearing_340_01.mp3, vo_bearing_340_02.mp3, vo_bearing_340_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-four-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_345` | voice | 1.8 s | ✅ vo_bearing_345_01.mp3, vo_bearing_345_02.mp3, vo_bearing_345_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-four-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_350` | voice | 1.8 s | ✅ vo_bearing_350_01.mp3, vo_bearing_350_02.mp3, vo_bearing_350_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-five-zero!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_bearing_355` | voice | 1.8 s | ✅ vo_bearing_355_01.mp3, vo_bearing_355_02.mp3, vo_bearing_355_03.mp3 | male US Army tank commander over intercom, urgent and clipped: "Bearing three-five-five!" (said straight after the target word, e.g. "Hind!", or "Contact front!": which way the enemy fire came from, in degrees; the same voice as the target words) |
| `vo_tgt_armor` | voice | 0.9 s | ✅ vo_tgt_armor_01.mp3, vo_tgt_armor_02.mp3, vo_tgt_armor_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "Armor!" (an enemy tank firing on us; said straight before its bearing, e.g. "Armor! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_tgt_pc` | voice | 0.9 s | ✅ vo_tgt_pc_01.mp3, vo_tgt_pc_02.mp3, vo_tgt_pc_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "P-C!" (an armoured personnel carrier or BMP firing on us; said straight before its bearing, e.g. "P-C! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_tgt_technical` | voice | 0.9 s | ✅ vo_tgt_technical_01.mp3, vo_tgt_technical_02.mp3, vo_tgt_technical_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "Technical!" (a pickup truck with a gun mounted on it; said straight before its bearing, e.g. "Technical! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_tgt_hind` | voice | 0.9 s | ✅ vo_tgt_hind_01.mp3, vo_tgt_hind_02.mp3, vo_tgt_hind_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "Hind!" (a Soviet Mi-24 attack helicopter; said straight before its bearing, e.g. "Hind! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_tgt_rpg` | voice | 0.9 s | ✅ vo_tgt_rpg_01.mp3, vo_tgt_rpg_02.mp3, vo_tgt_rpg_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "R-P-G!" (a rocket-propelled grenade fired at us; said straight before its bearing, e.g. "R-P-G! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_tgt_mg` | voice | 0.9 s | ✅ vo_tgt_mg_01.mp3, vo_tgt_mg_02.mp3, vo_tgt_mg_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "Machine gun!" (a machine gun firing on us; said straight before its bearing, e.g. "Machine gun! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_tgt_troops` | voice | 0.9 s | ✅ vo_tgt_troops_01.mp3, vo_tgt_troops_02.mp3, vo_tgt_troops_03.mp3 | male US Army tank commander over intercom, urgent and clipped, one word: "Troops!" (enemy infantry firing rifles at us; said straight before its bearing, e.g. "Troops! Bearing zero-four-five!", so cut it tight, no breath after) |
| `vo_cs_1` | voice | 0.9 s | ✅ vo_cs_1_01.mp3, vo_cs_1_02.mp3, vo_cs_1_03.mp3, vo_cs_1_04.mp3, vo_cs_1_05.mp3 | male US Army tank commander on military radio, clipped, just his callsign: "Sabre One," (said straight before his report, e.g. "Sabre one, contact, armor!", so cut it tight, no breath after), radio filter |
| `vo_cs_2` | voice | 0.9 s | ✅ vo_cs_2_01.mp3, vo_cs_2_02.mp3, vo_cs_2_03.mp3, vo_cs_2_04.mp3, vo_cs_2_05.mp3 | male US Army tank commander on military radio, clipped, just his callsign: "Sabre Two," (said straight before his report, e.g. "Sabre two, contact, armor!", so cut it tight, no breath after), radio filter |
| `vo_cs_3` | voice | 0.9 s | ✅ vo_cs_3_01.mp3, vo_cs_3_02.mp3, vo_cs_3_03.mp3, vo_cs_3_04.mp3, vo_cs_3_05.mp3 | male US Army tank commander on military radio, clipped, just his callsign: "Sabre Three," (said straight before his report, e.g. "Sabre three, contact, armor!", so cut it tight, no breath after), radio filter |
| `vo_cs_4` | voice | 0.9 s | ✅ vo_cs_4_01.mp3, vo_cs_4_02.mp3, vo_cs_4_03.mp3, vo_cs_4_04.mp3, vo_cs_4_05.mp3 | male US Army tank commander on military radio, clipped, just his callsign: "Sabre Four," (said straight before his report, e.g. "Sabre four, contact, armor!", so cut it tight, no breath after), radio filter |
| `vo_cs_5` | voice | 0.9 s | ✅ vo_cs_5_01.mp3, vo_cs_5_02.mp3, vo_cs_5_03.mp3, vo_cs_5_04.mp3, vo_cs_5_05.mp3 | male US Army tank commander on military radio, clipped, just his callsign: "Sabre Five," (said straight before his report, e.g. "Sabre five, contact, armor!", so cut it tight, no breath after), radio filter |
| `vo_cs_6` | voice | 0.9 s | ✅ vo_cs_6_01.mp3, vo_cs_6_02.mp3, vo_cs_6_03.mp3, vo_cs_6_04.mp3, vo_cs_6_05.mp3 | male US Army tank commander on military radio, clipped, just his callsign: "Sabre Six," (said straight before his report, e.g. "Sabre six, contact, armor!", so cut it tight, no breath after), radio filter |
| `vo_wing_spot_armor` | voice | 1.4 s | ✅ vo_wing_spot_armor_01.mp3, vo_wing_spot_armor_02.mp3, vo_wing_spot_armor_03.mp3, vo_wing_spot_armor_04.mp3, vo_wing_spot_armor_05.mp3 | male US Army tank commander on military radio, alert and clipped: "Contact, armor!" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter |
| `vo_wing_eng_armor` | voice | 1.4 s | ✅ vo_wing_eng_armor_01.mp3, vo_wing_eng_armor_02.mp3, vo_wing_eng_armor_03.mp3, vo_wing_eng_armor_04.mp3, vo_wing_eng_armor_05.mp3 | male US Army tank commander on military radio, firm, his gun about to fire: "Engaging armor!" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter |
| `vo_wing_spot_pc` | voice | 1.4 s | ✅ vo_wing_spot_pc_01.mp3, vo_wing_spot_pc_02.mp3, vo_wing_spot_pc_03.mp3, vo_wing_spot_pc_04.mp3, vo_wing_spot_pc_05.mp3 | male US Army tank commander on military radio, alert and clipped: "Contact, P-C!" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter |
| `vo_wing_eng_pc` | voice | 1.4 s | ✅ vo_wing_eng_pc_01.mp3, vo_wing_eng_pc_02.mp3, vo_wing_eng_pc_03.mp3, vo_wing_eng_pc_04.mp3, vo_wing_eng_pc_05.mp3 | male US Army tank commander on military radio, firm, his gun about to fire: "Engaging P-C!" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter |
| `vo_wing_spot_technical` | voice | 1.4 s | ✅ vo_wing_spot_technical_01.mp3, vo_wing_spot_technical_02.mp3, vo_wing_spot_technical_03.mp3, vo_wing_spot_technical_04.mp3, vo_wing_spot_technical_05.mp3 | male US Army tank commander on military radio, alert and clipped: "Contact, technical!" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter |
| `vo_wing_eng_technical` | voice | 1.4 s | ✅ vo_wing_eng_technical_01.mp3, vo_wing_eng_technical_02.mp3, vo_wing_eng_technical_03.mp3, vo_wing_eng_technical_04.mp3, vo_wing_eng_technical_05.mp3 | male US Army tank commander on military radio, firm, his gun about to fire: "Engaging technical!" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter |
| `vo_wing_spot_hind` | voice | 1.4 s | ✅ vo_wing_spot_hind_01.mp3, vo_wing_spot_hind_02.mp3, vo_wing_spot_hind_03.mp3, vo_wing_spot_hind_04.mp3, vo_wing_spot_hind_05.mp3 | male US Army tank commander on military radio, alert and clipped: "Contact, Hind!" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter |
| `vo_wing_eng_hind` | voice | 1.4 s | ✅ vo_wing_eng_hind_01.mp3, vo_wing_eng_hind_02.mp3, vo_wing_eng_hind_03.mp3, vo_wing_eng_hind_04.mp3, vo_wing_eng_hind_05.mp3 | male US Army tank commander on military radio, firm, his gun about to fire: "Engaging Hind!" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter |
| `vo_wing_spot_rpg` | voice | 1.4 s | ✅ vo_wing_spot_rpg_01.mp3, vo_wing_spot_rpg_02.mp3, vo_wing_spot_rpg_03.mp3, vo_wing_spot_rpg_04.mp3, vo_wing_spot_rpg_05.mp3 | male US Army tank commander on military radio, alert and clipped: "Contact, R-P-G team!" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter |
| `vo_wing_eng_rpg` | voice | 1.4 s | ✅ vo_wing_eng_rpg_01.mp3, vo_wing_eng_rpg_02.mp3, vo_wing_eng_rpg_03.mp3, vo_wing_eng_rpg_04.mp3, vo_wing_eng_rpg_05.mp3 | male US Army tank commander on military radio, firm, his gun about to fire: "Engaging R-P-G team!" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter |
| `vo_wing_spot_troops` | voice | 1.4 s | ✅ vo_wing_spot_troops_01.mp3, vo_wing_spot_troops_02.mp3, vo_wing_spot_troops_03.mp3, vo_wing_spot_troops_04.mp3, vo_wing_spot_troops_05.mp3 | male US Army tank commander on military radio, alert and clipped: "Contact, troops!" (a wingman reporting an enemy he has just seen; it follows his callsign, so no breath before), radio filter |
| `vo_wing_eng_troops` | voice | 1.4 s | ✅ vo_wing_eng_troops_01.mp3, vo_wing_eng_troops_02.mp3, vo_wing_eng_troops_03.mp3, vo_wing_eng_troops_04.mp3, vo_wing_eng_troops_05.mp3 | male US Army tank commander on military radio, firm, his gun about to fire: "Engaging troops!" (a wingman opening fire on it; it follows his callsign, so no breath before), radio filter |
| `vo_net_sabre` | voice | 1.4 s | ✅ vo_net_sabre_01.mp3, vo_net_sabre_02.mp3, vo_net_sabre_03.mp3, vo_net_sabre_04.mp3, vo_net_sabre_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Sabre, Sabre One,", radio filter |
| `vo_cs_sabre_2` | voice | 1 s | ✅ vo_cs_sabre_2_01.mp3, vo_cs_sabre_2_02.mp3, vo_cs_sabre_2_03.mp3, vo_cs_sabre_2_04.mp3, vo_cs_sabre_2_05.mp3, vo_cs_sabre_2_06.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Sabre Two,", radio filter |
| `vo_cs_sabre_3` | voice | 1 s | ✅ vo_cs_sabre_3_01.mp3, vo_cs_sabre_3_02.mp3, vo_cs_sabre_3_03.mp3, vo_cs_sabre_3_04.mp3, vo_cs_sabre_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Sabre Three,", radio filter |
| `vo_cs_sabre_4` | voice | 1 s | ✅ vo_cs_sabre_4_01.mp3, vo_cs_sabre_4_02.mp3, vo_cs_sabre_4_03.mp3, vo_cs_sabre_4_04.mp3, vo_cs_sabre_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Sabre Four,", radio filter |
| `vo_cs_sabre_5` | voice | 1 s | ✅ vo_cs_sabre_5_01.mp3, vo_cs_sabre_5_02.mp3, vo_cs_sabre_5_03.mp3, vo_cs_sabre_5_04.mp3, vo_cs_sabre_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Sabre Five,", radio filter |
| `vo_cs_sabre_6` | voice | 1 s | ✅ vo_cs_sabre_6_01.mp3, vo_cs_sabre_6_02.mp3, vo_cs_sabre_6_03.mp3, vo_cs_sabre_6_04.mp3, vo_cs_sabre_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Sabre Six,", radio filter |
| `vo_net_warhorse` | voice | 1.4 s | ✅ vo_net_warhorse_01.mp3, vo_net_warhorse_02.mp3, vo_net_warhorse_03.mp3, vo_net_warhorse_04.mp3, vo_net_warhorse_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Warhorse, Warhorse One,", radio filter |
| `vo_cs_warhorse_2` | voice | 1 s | ✅ vo_cs_warhorse_2_01.mp3, vo_cs_warhorse_2_02.mp3, vo_cs_warhorse_2_03.mp3, vo_cs_warhorse_2_04.mp3, vo_cs_warhorse_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Warhorse Two,", radio filter |
| `vo_cs_warhorse_3` | voice | 1 s | ✅ vo_cs_warhorse_3_01.mp3, vo_cs_warhorse_3_02.mp3, vo_cs_warhorse_3_03.mp3, vo_cs_warhorse_3_04.mp3, vo_cs_warhorse_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Warhorse Three,", radio filter |
| `vo_cs_warhorse_4` | voice | 1 s | ✅ vo_cs_warhorse_4_01.mp3, vo_cs_warhorse_4_02.mp3, vo_cs_warhorse_4_03.mp3, vo_cs_warhorse_4_04.mp3, vo_cs_warhorse_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Warhorse Four,", radio filter |
| `vo_cs_warhorse_5` | voice | 1 s | ✅ vo_cs_warhorse_5_01.mp3, vo_cs_warhorse_5_02.mp3, vo_cs_warhorse_5_03.mp3, vo_cs_warhorse_5_04.mp3, vo_cs_warhorse_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Warhorse Five,", radio filter |
| `vo_cs_warhorse_6` | voice | 1 s | ✅ vo_cs_warhorse_6_01.mp3, vo_cs_warhorse_6_02.mp3, vo_cs_warhorse_6_03.mp3, vo_cs_warhorse_6_04.mp3, vo_cs_warhorse_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Warhorse Six,", radio filter |
| `vo_net_bulldog` | voice | 1.4 s | ✅ vo_net_bulldog_01.mp3, vo_net_bulldog_02.mp3, vo_net_bulldog_03.mp3, vo_net_bulldog_04.mp3, vo_net_bulldog_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Bulldog, Bulldog One,", radio filter |
| `vo_cs_bulldog_2` | voice | 1 s | ✅ vo_cs_bulldog_2_01.mp3, vo_cs_bulldog_2_02.mp3, vo_cs_bulldog_2_03.mp3, vo_cs_bulldog_2_04.mp3, vo_cs_bulldog_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Bulldog Two,", radio filter |
| `vo_cs_bulldog_3` | voice | 1 s | ✅ vo_cs_bulldog_3_01.mp3, vo_cs_bulldog_3_02.mp3, vo_cs_bulldog_3_03.mp3, vo_cs_bulldog_3_04.mp3, vo_cs_bulldog_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Bulldog Three,", radio filter |
| `vo_cs_bulldog_4` | voice | 1 s | ✅ vo_cs_bulldog_4_01.mp3, vo_cs_bulldog_4_02.mp3, vo_cs_bulldog_4_03.mp3, vo_cs_bulldog_4_04.mp3, vo_cs_bulldog_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Bulldog Four,", radio filter |
| `vo_cs_bulldog_5` | voice | 1 s | ✅ vo_cs_bulldog_5_01.mp3, vo_cs_bulldog_5_02.mp3, vo_cs_bulldog_5_03.mp3, vo_cs_bulldog_5_04.mp3, vo_cs_bulldog_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Bulldog Five,", radio filter |
| `vo_cs_bulldog_6` | voice | 1 s | ✅ vo_cs_bulldog_6_01.mp3, vo_cs_bulldog_6_02.mp3, vo_cs_bulldog_6_03.mp3, vo_cs_bulldog_6_04.mp3, vo_cs_bulldog_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Bulldog Six,", radio filter |
| `vo_net_comanche` | voice | 1.4 s | ✅ vo_net_comanche_01.mp3, vo_net_comanche_02.mp3, vo_net_comanche_03.mp3, vo_net_comanche_04.mp3, vo_net_comanche_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Comanche, Comanche One,", radio filter |
| `vo_cs_comanche_2` | voice | 1 s | ✅ vo_cs_comanche_2_01.mp3, vo_cs_comanche_2_02.mp3, vo_cs_comanche_2_03.mp3, vo_cs_comanche_2_04.mp3, vo_cs_comanche_2_05.mp3, vo_cs_comanche_2_06.mp3, vo_cs_comanche_2_07.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Comanche Two,", radio filter |
| `vo_cs_comanche_3` | voice | 1 s | ✅ vo_cs_comanche_3_01.mp3, vo_cs_comanche_3_02.mp3, vo_cs_comanche_3_03.mp3, vo_cs_comanche_3_04.mp3, vo_cs_comanche_3_05.mp3, vo_cs_comanche_3_06.mp3, vo_cs_comanche_3_07.mp3, vo_cs_comanche_3_08.mp3, vo_cs_comanche_3_09.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Comanche Three,", radio filter |
| `vo_cs_comanche_4` | voice | 1 s | ✅ vo_cs_comanche_4_01.mp3, vo_cs_comanche_4_02.mp3, vo_cs_comanche_4_03.mp3, vo_cs_comanche_4_04.mp3, vo_cs_comanche_4_05.mp3, vo_cs_comanche_4_06.mp3, vo_cs_comanche_4_07.mp3, vo_cs_comanche_4_08.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Comanche Four,", radio filter |
| `vo_cs_comanche_5` | voice | 1 s | ✅ vo_cs_comanche_5_01.mp3, vo_cs_comanche_5_02.mp3, vo_cs_comanche_5_03.mp3, vo_cs_comanche_5_04.mp3, vo_cs_comanche_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Comanche Five,", radio filter |
| `vo_cs_comanche_6` | voice | 1 s | ✅ vo_cs_comanche_6_01.mp3, vo_cs_comanche_6_02.mp3, vo_cs_comanche_6_03.mp3, vo_cs_comanche_6_04.mp3, vo_cs_comanche_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Comanche Six,", radio filter |
| `vo_net_outlaw` | voice | 1.4 s | ✅ vo_net_outlaw_01.mp3, vo_net_outlaw_02.mp3, vo_net_outlaw_03.mp3, vo_net_outlaw_04.mp3, vo_net_outlaw_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Outlaw, Outlaw One,", radio filter |
| `vo_cs_outlaw_2` | voice | 1 s | ✅ vo_cs_outlaw_2_01.mp3, vo_cs_outlaw_2_02.mp3, vo_cs_outlaw_2_03.mp3, vo_cs_outlaw_2_04.mp3, vo_cs_outlaw_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Outlaw Two,", radio filter |
| `vo_cs_outlaw_3` | voice | 1 s | ✅ vo_cs_outlaw_3_01.mp3, vo_cs_outlaw_3_02.mp3, vo_cs_outlaw_3_03.mp3, vo_cs_outlaw_3_04.mp3, vo_cs_outlaw_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Outlaw Three,", radio filter |
| `vo_cs_outlaw_4` | voice | 1 s | ✅ vo_cs_outlaw_4_01.mp3, vo_cs_outlaw_4_02.mp3, vo_cs_outlaw_4_03.mp3, vo_cs_outlaw_4_04.mp3, vo_cs_outlaw_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Outlaw Four,", radio filter |
| `vo_cs_outlaw_5` | voice | 1 s | ✅ vo_cs_outlaw_5_01.mp3, vo_cs_outlaw_5_02.mp3, vo_cs_outlaw_5_03.mp3, vo_cs_outlaw_5_04.mp3, vo_cs_outlaw_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Outlaw Five,", radio filter |
| `vo_cs_outlaw_6` | voice | 1 s | ✅ vo_cs_outlaw_6_01.mp3, vo_cs_outlaw_6_02.mp3, vo_cs_outlaw_6_03.mp3, vo_cs_outlaw_6_04.mp3, vo_cs_outlaw_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Outlaw Six,", radio filter |
| `vo_net_viper` | voice | 1.4 s | ✅ vo_net_viper_01.mp3, vo_net_viper_02.mp3, vo_net_viper_03.mp3, vo_net_viper_04.mp3, vo_net_viper_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Viper, Viper One,", radio filter |
| `vo_cs_viper_2` | voice | 1 s | ✅ vo_cs_viper_2_01.mp3, vo_cs_viper_2_02.mp3, vo_cs_viper_2_03.mp3, vo_cs_viper_2_04.mp3, vo_cs_viper_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Viper Two,", radio filter |
| `vo_cs_viper_3` | voice | 1 s | ✅ vo_cs_viper_3_01.mp3, vo_cs_viper_3_02.mp3, vo_cs_viper_3_03.mp3, vo_cs_viper_3_04.mp3, vo_cs_viper_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Viper Three,", radio filter |
| `vo_cs_viper_4` | voice | 1 s | ✅ vo_cs_viper_4_01.mp3, vo_cs_viper_4_02.mp3, vo_cs_viper_4_03.mp3, vo_cs_viper_4_04.mp3, vo_cs_viper_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Viper Four,", radio filter |
| `vo_cs_viper_5` | voice | 1 s | ✅ vo_cs_viper_5_01.mp3, vo_cs_viper_5_02.mp3, vo_cs_viper_5_03.mp3, vo_cs_viper_5_04.mp3, vo_cs_viper_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Viper Five,", radio filter |
| `vo_cs_viper_6` | voice | 1 s | ✅ vo_cs_viper_6_01.mp3, vo_cs_viper_6_02.mp3, vo_cs_viper_6_03.mp3, vo_cs_viper_6_04.mp3, vo_cs_viper_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Viper Six,", radio filter |
| `vo_net_ironhorse` | voice | 1.4 s | ✅ vo_net_ironhorse_01.mp3, vo_net_ironhorse_02.mp3, vo_net_ironhorse_03.mp3, vo_net_ironhorse_04.mp3, vo_net_ironhorse_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Ironhorse, Ironhorse One,", radio filter |
| `vo_cs_ironhorse_2` | voice | 1 s | ✅ vo_cs_ironhorse_2_01.mp3, vo_cs_ironhorse_2_02.mp3, vo_cs_ironhorse_2_03.mp3, vo_cs_ironhorse_2_04.mp3, vo_cs_ironhorse_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Ironhorse Two,", radio filter |
| `vo_cs_ironhorse_3` | voice | 1 s | ✅ vo_cs_ironhorse_3_01.mp3, vo_cs_ironhorse_3_02.mp3, vo_cs_ironhorse_3_03.mp3, vo_cs_ironhorse_3_04.mp3, vo_cs_ironhorse_3_05.mp3, vo_cs_ironhorse_3_06.mp3, vo_cs_ironhorse_3_07.mp3, vo_cs_ironhorse_3_08.mp3, vo_cs_ironhorse_3_09.mp3, vo_cs_ironhorse_3_10.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Ironhorse Three,", radio filter |
| `vo_cs_ironhorse_4` | voice | 1 s | ✅ vo_cs_ironhorse_4_01.mp3, vo_cs_ironhorse_4_02.mp3, vo_cs_ironhorse_4_03.mp3, vo_cs_ironhorse_4_04.mp3, vo_cs_ironhorse_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Ironhorse Four,", radio filter |
| `vo_cs_ironhorse_5` | voice | 1 s | ✅ vo_cs_ironhorse_5_01.mp3, vo_cs_ironhorse_5_02.mp3, vo_cs_ironhorse_5_03.mp3, vo_cs_ironhorse_5_04.mp3, vo_cs_ironhorse_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Ironhorse Five,", radio filter |
| `vo_cs_ironhorse_6` | voice | 1 s | ✅ vo_cs_ironhorse_6_01.mp3, vo_cs_ironhorse_6_02.mp3, vo_cs_ironhorse_6_03.mp3, vo_cs_ironhorse_6_04.mp3, vo_cs_ironhorse_6_05.mp3, vo_cs_ironhorse_6_06.mp3, vo_cs_ironhorse_6_07.mp3, vo_cs_ironhorse_6_08.mp3, vo_cs_ironhorse_6_09.mp3, vo_cs_ironhorse_6_10.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Ironhorse Six,", radio filter |
| `vo_net_mustang` | voice | 1.4 s | ✅ vo_net_mustang_01.mp3, vo_net_mustang_02.mp3, vo_net_mustang_03.mp3, vo_net_mustang_04.mp3, vo_net_mustang_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Mustang, Mustang One,", radio filter |
| `vo_cs_mustang_2` | voice | 1 s | ✅ vo_cs_mustang_2_01.mp3, vo_cs_mustang_2_02.mp3, vo_cs_mustang_2_03.mp3, vo_cs_mustang_2_04.mp3, vo_cs_mustang_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Mustang Two,", radio filter |
| `vo_cs_mustang_3` | voice | 1 s | ✅ vo_cs_mustang_3_01.mp3, vo_cs_mustang_3_02.mp3, vo_cs_mustang_3_03.mp3, vo_cs_mustang_3_04.mp3, vo_cs_mustang_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Mustang Three,", radio filter |
| `vo_cs_mustang_4` | voice | 1 s | ✅ vo_cs_mustang_4_01.mp3, vo_cs_mustang_4_02.mp3, vo_cs_mustang_4_03.mp3, vo_cs_mustang_4_04.mp3, vo_cs_mustang_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Mustang Four,", radio filter |
| `vo_cs_mustang_5` | voice | 1 s | ✅ vo_cs_mustang_5_01.mp3, vo_cs_mustang_5_02.mp3, vo_cs_mustang_5_03.mp3, vo_cs_mustang_5_04.mp3, vo_cs_mustang_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Mustang Five,", radio filter |
| `vo_cs_mustang_6` | voice | 1 s | ✅ vo_cs_mustang_6_01.mp3, vo_cs_mustang_6_02.mp3, vo_cs_mustang_6_03.mp3, vo_cs_mustang_6_04.mp3, vo_cs_mustang_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Mustang Six,", radio filter |
| `vo_net_reaper` | voice | 1.4 s | ✅ vo_net_reaper_01.mp3, vo_net_reaper_02.mp3, vo_net_reaper_03.mp3, vo_net_reaper_04.mp3, vo_net_reaper_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Reaper, Reaper One,", radio filter |
| `vo_cs_reaper_2` | voice | 1 s | ✅ vo_cs_reaper_2_01.mp3, vo_cs_reaper_2_02.mp3, vo_cs_reaper_2_03.mp3, vo_cs_reaper_2_04.mp3, vo_cs_reaper_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Reaper Two,", radio filter |
| `vo_cs_reaper_3` | voice | 1 s | ✅ vo_cs_reaper_3_01.mp3, vo_cs_reaper_3_02.mp3, vo_cs_reaper_3_03.mp3, vo_cs_reaper_3_04.mp3, vo_cs_reaper_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Reaper Three,", radio filter |
| `vo_cs_reaper_4` | voice | 1 s | ✅ vo_cs_reaper_4_01.mp3, vo_cs_reaper_4_02.mp3, vo_cs_reaper_4_03.mp3, vo_cs_reaper_4_04.mp3, vo_cs_reaper_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Reaper Four,", radio filter |
| `vo_cs_reaper_5` | voice | 1 s | ✅ vo_cs_reaper_5_01.mp3, vo_cs_reaper_5_02.mp3, vo_cs_reaper_5_03.mp3, vo_cs_reaper_5_04.mp3, vo_cs_reaper_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Reaper Five,", radio filter |
| `vo_cs_reaper_6` | voice | 1 s | ✅ vo_cs_reaper_6_01.mp3, vo_cs_reaper_6_02.mp3, vo_cs_reaper_6_03.mp3, vo_cs_reaper_6_04.mp3, vo_cs_reaper_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Reaper Six,", radio filter |
| `vo_net_gunslinger` | voice | 1.4 s | ✅ vo_net_gunslinger_01.mp3, vo_net_gunslinger_02.mp3, vo_net_gunslinger_03.mp3, vo_net_gunslinger_04.mp3, vo_net_gunslinger_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Gunslinger, Gunslinger One,", radio filter |
| `vo_cs_gunslinger_2` | voice | 1 s | ✅ vo_cs_gunslinger_2_01.mp3, vo_cs_gunslinger_2_02.mp3, vo_cs_gunslinger_2_03.mp3, vo_cs_gunslinger_2_04.mp3, vo_cs_gunslinger_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Gunslinger Two,", radio filter |
| `vo_cs_gunslinger_3` | voice | 1 s | ✅ vo_cs_gunslinger_3_01.mp3, vo_cs_gunslinger_3_02.mp3, vo_cs_gunslinger_3_03.mp3, vo_cs_gunslinger_3_04.mp3, vo_cs_gunslinger_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Gunslinger Three,", radio filter |
| `vo_cs_gunslinger_4` | voice | 1 s | ✅ vo_cs_gunslinger_4_01.mp3, vo_cs_gunslinger_4_02.mp3, vo_cs_gunslinger_4_03.mp3, vo_cs_gunslinger_4_04.mp3, vo_cs_gunslinger_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Gunslinger Four,", radio filter |
| `vo_cs_gunslinger_5` | voice | 1 s | ✅ vo_cs_gunslinger_5_01.mp3, vo_cs_gunslinger_5_02.mp3, vo_cs_gunslinger_5_03.mp3, vo_cs_gunslinger_5_04.mp3, vo_cs_gunslinger_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Gunslinger Five,", radio filter |
| `vo_cs_gunslinger_6` | voice | 1 s | ✅ vo_cs_gunslinger_6_01.mp3, vo_cs_gunslinger_6_02.mp3, vo_cs_gunslinger_6_03.mp3, vo_cs_gunslinger_6_04.mp3, vo_cs_gunslinger_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Gunslinger Six,", radio filter |
| `vo_net_spartan` | voice | 1.4 s | ✅ vo_net_spartan_01.mp3, vo_net_spartan_02.mp3, vo_net_spartan_03.mp3, vo_net_spartan_04.mp3, vo_net_spartan_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Spartan, Spartan One,", radio filter |
| `vo_cs_spartan_2` | voice | 1 s | ✅ vo_cs_spartan_2_01.mp3, vo_cs_spartan_2_02.mp3, vo_cs_spartan_2_03.mp3, vo_cs_spartan_2_04.mp3, vo_cs_spartan_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Spartan Two,", radio filter |
| `vo_cs_spartan_3` | voice | 1 s | ✅ vo_cs_spartan_3_01.mp3, vo_cs_spartan_3_02.mp3, vo_cs_spartan_3_03.mp3, vo_cs_spartan_3_04.mp3, vo_cs_spartan_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Spartan Three,", radio filter |
| `vo_cs_spartan_4` | voice | 1 s | ✅ vo_cs_spartan_4_01.mp3, vo_cs_spartan_4_02.mp3, vo_cs_spartan_4_03.mp3, vo_cs_spartan_4_04.mp3, vo_cs_spartan_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Spartan Four,", radio filter |
| `vo_cs_spartan_5` | voice | 1 s | ✅ vo_cs_spartan_5_01.mp3, vo_cs_spartan_5_02.mp3, vo_cs_spartan_5_03.mp3, vo_cs_spartan_5_04.mp3, vo_cs_spartan_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Spartan Five,", radio filter |
| `vo_cs_spartan_6` | voice | 1 s | ✅ vo_cs_spartan_6_01.mp3, vo_cs_spartan_6_02.mp3, vo_cs_spartan_6_03.mp3, vo_cs_spartan_6_04.mp3, vo_cs_spartan_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Spartan Six,", radio filter |
| `vo_net_blackjack` | voice | 1.4 s | ✅ vo_net_blackjack_01.mp3, vo_net_blackjack_02.mp3, vo_net_blackjack_03.mp3, vo_net_blackjack_04.mp3, vo_net_blackjack_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Blackjack, Blackjack One,", radio filter |
| `vo_cs_blackjack_2` | voice | 1 s | ✅ vo_cs_blackjack_2_01.mp3, vo_cs_blackjack_2_02.mp3, vo_cs_blackjack_2_03.mp3, vo_cs_blackjack_2_04.mp3, vo_cs_blackjack_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Blackjack Two,", radio filter |
| `vo_cs_blackjack_3` | voice | 1 s | ✅ vo_cs_blackjack_3_01.mp3, vo_cs_blackjack_3_02.mp3, vo_cs_blackjack_3_03.mp3, vo_cs_blackjack_3_04.mp3, vo_cs_blackjack_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Blackjack Three,", radio filter |
| `vo_cs_blackjack_4` | voice | 1 s | ✅ vo_cs_blackjack_4_01.mp3, vo_cs_blackjack_4_02.mp3, vo_cs_blackjack_4_03.mp3, vo_cs_blackjack_4_04.mp3, vo_cs_blackjack_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Blackjack Four,", radio filter |
| `vo_cs_blackjack_5` | voice | 1 s | ✅ vo_cs_blackjack_5_01.mp3, vo_cs_blackjack_5_02.mp3, vo_cs_blackjack_5_03.mp3, vo_cs_blackjack_5_04.mp3, vo_cs_blackjack_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Blackjack Five,", radio filter |
| `vo_cs_blackjack_6` | voice | 1 s | ✅ vo_cs_blackjack_6_01.mp3, vo_cs_blackjack_6_02.mp3, vo_cs_blackjack_6_03.mp3, vo_cs_blackjack_6_04.mp3, vo_cs_blackjack_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Blackjack Six,", radio filter |
| `vo_net_dragoon` | voice | 1.4 s | ✅ vo_net_dragoon_01.mp3, vo_net_dragoon_02.mp3, vo_net_dragoon_03.mp3, vo_net_dragoon_04.mp3, vo_net_dragoon_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Dragoon, Dragoon One,", radio filter |
| `vo_cs_dragoon_2` | voice | 1 s | ✅ vo_cs_dragoon_2_01.mp3, vo_cs_dragoon_2_02.mp3, vo_cs_dragoon_2_03.mp3, vo_cs_dragoon_2_04.mp3, vo_cs_dragoon_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Dragoon Two,", radio filter |
| `vo_cs_dragoon_3` | voice | 1 s | ✅ vo_cs_dragoon_3_01.mp3, vo_cs_dragoon_3_02.mp3, vo_cs_dragoon_3_03.mp3, vo_cs_dragoon_3_04.mp3, vo_cs_dragoon_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Dragoon Three,", radio filter |
| `vo_cs_dragoon_4` | voice | 1 s | ✅ vo_cs_dragoon_4_01.mp3, vo_cs_dragoon_4_02.mp3, vo_cs_dragoon_4_03.mp3, vo_cs_dragoon_4_04.mp3, vo_cs_dragoon_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Dragoon Four,", radio filter |
| `vo_cs_dragoon_5` | voice | 1 s | ✅ vo_cs_dragoon_5_01.mp3, vo_cs_dragoon_5_02.mp3, vo_cs_dragoon_5_03.mp3, vo_cs_dragoon_5_04.mp3, vo_cs_dragoon_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Dragoon Five,", radio filter |
| `vo_cs_dragoon_6` | voice | 1 s | ✅ vo_cs_dragoon_6_01.mp3, vo_cs_dragoon_6_02.mp3, vo_cs_dragoon_6_03.mp3, vo_cs_dragoon_6_04.mp3, vo_cs_dragoon_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Dragoon Six,", radio filter |
| `vo_net_hammer` | voice | 1.4 s | ✅ vo_net_hammer_01.mp3, vo_net_hammer_02.mp3, vo_net_hammer_03.mp3, vo_net_hammer_04.mp3, vo_net_hammer_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Hammer, Hammer One,", radio filter |
| `vo_cs_hammer_2` | voice | 1 s | ✅ vo_cs_hammer_2_01.mp3, vo_cs_hammer_2_02.mp3, vo_cs_hammer_2_03.mp3, vo_cs_hammer_2_04.mp3, vo_cs_hammer_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Hammer Two,", radio filter |
| `vo_cs_hammer_3` | voice | 1 s | ✅ vo_cs_hammer_3_01.mp3, vo_cs_hammer_3_02.mp3, vo_cs_hammer_3_03.mp3, vo_cs_hammer_3_04.mp3, vo_cs_hammer_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Hammer Three,", radio filter |
| `vo_cs_hammer_4` | voice | 1 s | ✅ vo_cs_hammer_4_01.mp3, vo_cs_hammer_4_02.mp3, vo_cs_hammer_4_03.mp3, vo_cs_hammer_4_04.mp3, vo_cs_hammer_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Hammer Four,", radio filter |
| `vo_cs_hammer_5` | voice | 1 s | ✅ vo_cs_hammer_5_01.mp3, vo_cs_hammer_5_02.mp3, vo_cs_hammer_5_03.mp3, vo_cs_hammer_5_04.mp3, vo_cs_hammer_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Hammer Five,", radio filter |
| `vo_cs_hammer_6` | voice | 1 s | ✅ vo_cs_hammer_6_01.mp3, vo_cs_hammer_6_02.mp3, vo_cs_hammer_6_03.mp3, vo_cs_hammer_6_04.mp3, vo_cs_hammer_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Hammer Six,", radio filter |
| `vo_net_nomad` | voice | 1.4 s | ✅ vo_net_nomad_01.mp3, vo_net_nomad_02.mp3, vo_net_nomad_03.mp3, vo_net_nomad_04.mp3, vo_net_nomad_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Nomad, Nomad One,", radio filter |
| `vo_cs_nomad_2` | voice | 1 s | ✅ vo_cs_nomad_2_01.mp3, vo_cs_nomad_2_02.mp3, vo_cs_nomad_2_03.mp3, vo_cs_nomad_2_04.mp3, vo_cs_nomad_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Nomad Two,", radio filter |
| `vo_cs_nomad_3` | voice | 1 s | ✅ vo_cs_nomad_3_01.mp3, vo_cs_nomad_3_02.mp3, vo_cs_nomad_3_03.mp3, vo_cs_nomad_3_04.mp3, vo_cs_nomad_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Nomad Three,", radio filter |
| `vo_cs_nomad_4` | voice | 1 s | ✅ vo_cs_nomad_4_01.mp3, vo_cs_nomad_4_02.mp3, vo_cs_nomad_4_03.mp3, vo_cs_nomad_4_04.mp3, vo_cs_nomad_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Nomad Four,", radio filter |
| `vo_cs_nomad_5` | voice | 1 s | ✅ vo_cs_nomad_5_01.mp3, vo_cs_nomad_5_02.mp3, vo_cs_nomad_5_03.mp3, vo_cs_nomad_5_04.mp3, vo_cs_nomad_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Nomad Five,", radio filter |
| `vo_cs_nomad_6` | voice | 1 s | ✅ vo_cs_nomad_6_01.mp3, vo_cs_nomad_6_02.mp3, vo_cs_nomad_6_03.mp3, vo_cs_nomad_6_04.mp3, vo_cs_nomad_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Nomad Six,", radio filter |
| `vo_net_raider` | voice | 1.4 s | ✅ vo_net_raider_01.mp3, vo_net_raider_02.mp3, vo_net_raider_03.mp3, vo_net_raider_04.mp3, vo_net_raider_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, the net call to his whole platoon before an order; the order follows straight on, so no breath after: "Raider, Raider One,", radio filter |
| `vo_cs_raider_2` | voice | 1 s | ✅ vo_cs_raider_2_01.mp3, vo_cs_raider_2_02.mp3, vo_cs_raider_2_03.mp3, vo_cs_raider_2_04.mp3, vo_cs_raider_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Raider Two,", radio filter |
| `vo_cs_raider_3` | voice | 1 s | ✅ vo_cs_raider_3_01.mp3, vo_cs_raider_3_02.mp3, vo_cs_raider_3_03.mp3, vo_cs_raider_3_04.mp3, vo_cs_raider_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Raider Three,", radio filter |
| `vo_cs_raider_4` | voice | 1 s | ✅ vo_cs_raider_4_01.mp3, vo_cs_raider_4_02.mp3, vo_cs_raider_4_03.mp3, vo_cs_raider_4_04.mp3, vo_cs_raider_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Raider Four,", radio filter |
| `vo_cs_raider_5` | voice | 1 s | ✅ vo_cs_raider_5_01.mp3, vo_cs_raider_5_02.mp3, vo_cs_raider_5_03.mp3, vo_cs_raider_5_04.mp3, vo_cs_raider_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Raider Five,", radio filter |
| `vo_cs_raider_6` | voice | 1 s | ✅ vo_cs_raider_6_01.mp3, vo_cs_raider_6_02.mp3, vo_cs_raider_6_03.mp3, vo_cs_raider_6_04.mp3, vo_cs_raider_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, just his own call sign, said before his report; it follows straight on, so cut it tight, no breath after: "Raider Six,", radio filter |
| `vo_ra_spot_armor` | voice | 1.2 s | ✅ vo_ra_spot_armor_01.mp3, vo_ra_spot_armor_02.mp3, vo_ra_spot_armor_03.mp3, vo_ra_spot_armor_04.mp3, vo_ra_spot_armor_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, tank,", radio filter |
| `vo_ra_spot_pc` | voice | 1.2 s | ✅ vo_ra_spot_pc_01.mp3, vo_ra_spot_pc_02.mp3, vo_ra_spot_pc_03.mp3, vo_ra_spot_pc_04.mp3, vo_ra_spot_pc_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, P-C,", radio filter |
| `vo_ra_spot_technical` | voice | 1.2 s | ✅ vo_ra_spot_technical_01.mp3, vo_ra_spot_technical_02.mp3, vo_ra_spot_technical_03.mp3, vo_ra_spot_technical_04.mp3, vo_ra_spot_technical_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, technical,", radio filter |
| `vo_ra_spot_hind` | voice | 1.2 s | ✅ vo_ra_spot_hind_01.mp3, vo_ra_spot_hind_02.mp3, vo_ra_spot_hind_03.mp3, vo_ra_spot_hind_04.mp3, vo_ra_spot_hind_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, Hind,", radio filter |
| `vo_ra_spot_rpg` | voice | 1.5 s | ✅ vo_ra_spot_rpg_01.mp3, vo_ra_spot_rpg_02.mp3, vo_ra_spot_rpg_03.mp3, vo_ra_spot_rpg_04.mp3, vo_ra_spot_rpg_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, R-P-G team,", radio filter |
| `vo_ra_spot_troops` | voice | 1.2 s | ✅ vo_ra_spot_troops_01.mp3, vo_ra_spot_troops_02.mp3, vo_ra_spot_troops_03.mp3, vo_ra_spot_troops_04.mp3, vo_ra_spot_troops_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, dismounts,", radio filter |
| `vo_ra_dir_front` | voice | 1.2 s | ✅ vo_ra_dir_front_01.mp3, vo_ra_dir_front_02.mp3, vo_ra_dir_front_03.mp3, vo_ra_dir_front_04.mp3, vo_ra_dir_front_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "direct front!", radio filter |
| `vo_ra_dir_left_front` | voice | 1.2 s | ✅ vo_ra_dir_left_front_01.mp3, vo_ra_dir_left_front_02.mp3, vo_ra_dir_left_front_03.mp3, vo_ra_dir_left_front_04.mp3, vo_ra_dir_left_front_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "left front!", radio filter |
| `vo_ra_dir_right_front` | voice | 1.2 s | ✅ vo_ra_dir_right_front_01.mp3, vo_ra_dir_right_front_02.mp3, vo_ra_dir_right_front_03.mp3, vo_ra_dir_right_front_04.mp3, vo_ra_dir_right_front_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "right front!", radio filter |
| `vo_ra_dir_left_flank` | voice | 1.2 s | ✅ vo_ra_dir_left_flank_01.mp3, vo_ra_dir_left_flank_02.mp3, vo_ra_dir_left_flank_03.mp3, vo_ra_dir_left_flank_04.mp3, vo_ra_dir_left_flank_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "left flank!", radio filter |
| `vo_ra_dir_right_flank` | voice | 1.2 s | ✅ vo_ra_dir_right_flank_01.mp3, vo_ra_dir_right_flank_02.mp3, vo_ra_dir_right_flank_03.mp3, vo_ra_dir_right_flank_04.mp3, vo_ra_dir_right_flank_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "right flank!", radio filter |
| `vo_ra_dir_rear` | voice | 0.8 s | ✅ vo_ra_dir_rear_01.mp3, vo_ra_dir_rear_02.mp3, vo_ra_dir_rear_03.mp3, vo_ra_dir_rear_04.mp3, vo_ra_dir_rear_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "rear!", radio filter |
| `vo_ra_eng_armor` | voice | 1.2 s | ✅ vo_ra_eng_armor_01.mp3, vo_ra_eng_armor_02.mp3, vo_ra_eng_armor_03.mp3, vo_ra_eng_armor_04.mp3, vo_ra_eng_armor_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gun about to fire: "engaging tank!", radio filter |
| `vo_ra_eng_pc` | voice | 1.2 s | ✅ vo_ra_eng_pc_01.mp3, vo_ra_eng_pc_02.mp3, vo_ra_eng_pc_03.mp3, vo_ra_eng_pc_04.mp3, vo_ra_eng_pc_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gun about to fire: "engaging P-C!", radio filter |
| `vo_ra_eng_technical` | voice | 1.2 s | ✅ vo_ra_eng_technical_01.mp3, vo_ra_eng_technical_02.mp3, vo_ra_eng_technical_03.mp3, vo_ra_eng_technical_04.mp3, vo_ra_eng_technical_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gun about to fire: "engaging technical!", radio filter |
| `vo_ra_eng_hind` | voice | 1.2 s | ✅ vo_ra_eng_hind_01.mp3, vo_ra_eng_hind_02.mp3, vo_ra_eng_hind_03.mp3, vo_ra_eng_hind_04.mp3, vo_ra_eng_hind_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gun about to fire: "engaging Hind!", radio filter |
| `vo_ra_eng_rpg` | voice | 1.5 s | ✅ vo_ra_eng_rpg_01.mp3, vo_ra_eng_rpg_02.mp3, vo_ra_eng_rpg_03.mp3, vo_ra_eng_rpg_04.mp3, vo_ra_eng_rpg_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gun about to fire: "engaging R-P-G team!", radio filter |
| `vo_ra_eng_troops` | voice | 1.2 s | ✅ vo_ra_eng_troops_01.mp3, vo_ra_eng_troops_02.mp3, vo_ra_eng_troops_03.mp3, vo_ra_eng_troops_04.mp3, vo_ra_eng_troops_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gun about to fire: "engaging dismounts!", radio filter |
| `vo_ra_eng_any` | voice | 1.9 s | ✅ vo_ra_eng_any_01.mp3, vo_ra_eng_any_02.mp3, vo_ra_eng_any_03.mp3, vo_ra_eng_any_04.mp3, vo_ra_eng_any_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, his gunner firing: "identified, on the way!", radio filter |
| `vo_ra_kill_armor` | voice | 1.2 s | ✅ vo_ra_kill_armor_01.mp3, vo_ra_kill_armor_02.mp3, vo_ra_kill_armor_03.mp3, vo_ra_kill_armor_04.mp3, vo_ra_kill_armor_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, satisfied, a kill: "Tank destroyed.", radio filter |
| `vo_ra_kill_pc` | voice | 1.2 s | ✅ vo_ra_kill_pc_01.mp3, vo_ra_kill_pc_02.mp3, vo_ra_kill_pc_03.mp3, vo_ra_kill_pc_04.mp3, vo_ra_kill_pc_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, satisfied, a kill: "P-C destroyed.", radio filter |
| `vo_ra_kill_technical` | voice | 1.2 s | ✅ vo_ra_kill_technical_01.mp3, vo_ra_kill_technical_02.mp3, vo_ra_kill_technical_03.mp3, vo_ra_kill_technical_04.mp3, vo_ra_kill_technical_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, satisfied, a kill: "Technical destroyed.", radio filter |
| `vo_ra_kill_hind` | voice | 1.9 s | ✅ vo_ra_kill_hind_01.mp3, vo_ra_kill_hind_02.mp3, vo_ra_kill_hind_03.mp3, vo_ra_kill_hind_04.mp3, vo_ra_kill_hind_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, satisfied, a kill: "Hind down! Splash one!", radio filter |
| `vo_ra_kill_rpg` | voice | 1.5 s | ✅ vo_ra_kill_rpg_01.mp3, vo_ra_kill_rpg_02.mp3, vo_ra_kill_rpg_03.mp3, vo_ra_kill_rpg_04.mp3, vo_ra_kill_rpg_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, satisfied, a kill: "R-P-G team down.", radio filter |
| `vo_ra_kill_troops` | voice | 1.2 s | ✅ vo_ra_kill_troops_01.mp3, vo_ra_kill_troops_02.mp3, vo_ra_kill_troops_03.mp3, vo_ra_kill_troops_04.mp3, vo_ra_kill_troops_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, satisfied, a kill: "Dismounts down.", radio filter |
| `vo_ra_kill_any` | voice | 1.2 s | ✅ vo_ra_kill_any_01.mp3, vo_ra_kill_any_02.mp3, vo_ra_kill_any_03.mp3, vo_ra_kill_any_04.mp3, vo_ra_kill_any_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, steady, a kill: "target destroyed.", radio filter |
| `vo_ra_lost_2` | voice | 2.7 s | ✅ vo_ra_lost_2_01.mp3, vo_ra_lost_2_02.mp3, vo_ra_lost_2_03.mp3, vo_ra_lost_2_04.mp3, vo_ra_lost_2_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Two's hit! Two's hit! No movement!", radio filter |
| `vo_ra_lost_3` | voice | 2.7 s | ✅ vo_ra_lost_3_01.mp3, vo_ra_lost_3_02.mp3, vo_ra_lost_3_03.mp3, vo_ra_lost_3_04.mp3, vo_ra_lost_3_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Three's hit! Three's hit! No movement!", radio filter |
| `vo_ra_lost_4` | voice | 2.7 s | ✅ vo_ra_lost_4_01.mp3, vo_ra_lost_4_02.mp3, vo_ra_lost_4_03.mp3, vo_ra_lost_4_04.mp3, vo_ra_lost_4_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Four's hit! Four's hit! No movement!", radio filter |
| `vo_ra_lost_5` | voice | 2.7 s | ✅ vo_ra_lost_5_01.mp3, vo_ra_lost_5_02.mp3, vo_ra_lost_5_03.mp3, vo_ra_lost_5_04.mp3, vo_ra_lost_5_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Five's hit! Five's hit! No movement!", radio filter |
| `vo_ra_lost_6` | voice | 2.7 s | ✅ vo_ra_lost_6_01.mp3, vo_ra_lost_6_02.mp3, vo_ra_lost_6_03.mp3, vo_ra_lost_6_04.mp3, vo_ra_lost_6_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Six's hit! Six's hit! No movement!", radio filter |
| `vo_ra_bail` | voice | 2.7 s | ✅ vo_ra_bail_01.mp3, vo_ra_bail_02.mp3, vo_ra_bail_03.mp3, vo_ra_bail_04.mp3, vo_ra_bail_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shouting, alarmed, his own tank knocked out, the crew getting out: "we're hit, we're hit! Bailing out!", radio filter |
| `vo_ra_rolled` | voice | 3 s | ✅ vo_ra_rolled_01.mp3, vo_ra_rolled_02.mp3, vo_ra_rolled_03.mp3, vo_ra_rolled_04.mp3, vo_ra_rolled_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, shaken, urgent: "we've rolled over! We're out of the fight!", radio filter |
| `vo_ra_damaged` | voice | 2.7 s | ✅ vo_ra_damaged_01.mp3, vo_ra_damaged_02.mp3, vo_ra_damaged_03.mp3, vo_ra_damaged_04.mp3, vo_ra_damaged_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, tense, breathing hard, his tank just took a round but kept going: "we're hit! Still in the fight.", radio filter |
| `vo_ra_through` | voice | 3 s | ✅ vo_ra_through_01.mp3, vo_ra_through_02.mp3, vo_ra_through_03.mp3, vo_ra_through_04.mp3, vo_ra_through_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, matter-of-fact, engine revving: "no way round. Going through the buildings.", radio filter |
| `vo_ra_smoke` | voice | 1.9 s | ✅ vo_ra_smoke_01.mp3, vo_ra_smoke_02.mp3, vo_ra_smoke_03.mp3, vo_ra_smoke_04.mp3, vo_ra_smoke_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, urgent, his tank hurt: "popping smoke! Backing out!", radio filter |
| `vo_ra_flank` | voice | 2.7 s | ✅ vo_ra_flank_01.mp3, vo_ra_flank_02.mp3, vo_ra_flank_03.mp3, vo_ra_flank_04.mp3, vo_ra_flank_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, calm but quick, engine noise: "moving to the flank. Cover me.", radio filter |
| `vo_ra_set` | voice | 0.8 s | ✅ vo_ra_set_01.mp3, vo_ra_set_02.mp3, vo_ra_set_03.mp3, vo_ra_set_04.mp3, vo_ra_set_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, calm, he has halted in a firing position covering the others: "set.", radio filter |
| `vo_ra_ack_roger` | voice | 0.8 s | ✅ vo_ra_ack_roger_01.mp3, vo_ra_ack_roger_02.mp3, vo_ra_ack_roger_03.mp3, vo_ra_ack_roger_04.mp3, vo_ra_ack_roger_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, calm, acknowledging an order: "roger.", radio filter |
| `vo_ra_ack_wilco` | voice | 0.8 s | ✅ vo_ra_ack_wilco_01.mp3, vo_ra_ack_wilco_02.mp3, vo_ra_ack_wilco_03.mp3, vo_ra_ack_wilco_04.mp3, vo_ra_ack_wilco_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, calm, acknowledging an order: "wilco.", radio filter |
| `vo_ra_ack_hold` | voice | 1.2 s | ✅ vo_ra_ack_hold_01.mp3, vo_ra_ack_hold_02.mp3, vo_ra_ack_hold_03.mp3, vo_ra_ack_hold_04.mp3, vo_ra_ack_hold_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, calm, acknowledging an order to halt: "roger, holding.", radio filter |
| `vo_ra_ack_moving` | voice | 1.2 s | ✅ vo_ra_ack_moving_01.mp3, vo_ra_ack_moving_02.mp3, vo_ra_ack_moving_03.mp3, vo_ra_ack_moving_04.mp3, vo_ra_ack_moving_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, acknowledging an order to move, engine revving: "roger, moving.", radio filter |
| `vo_ra_ack_free` | voice | 1.5 s | ✅ vo_ra_ack_free_01.mp3, vo_ra_ack_free_02.mp3, vo_ra_ack_free_03.mp3, vo_ra_ack_free_04.mp3, vo_ra_ack_free_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, firm, acknowledging: "roger, weapons free.", radio filter |
| `vo_ra_ack_tight` | voice | 1.5 s | ✅ vo_ra_ack_tight_01.mp3, vo_ra_ack_tight_02.mp3, vo_ra_ack_tight_03.mp3, vo_ra_ack_tight_04.mp3, vo_ra_ack_tight_05.mp3 | male US Army tank commander, a staff sergeant in his 30s, gravelly, laid-back Texas drawl, on the platoon radio, calm, acknowledging: "roger, weapons tight.", radio filter |
| `vo_rb_spot_armor` | voice | 1.2 s | ✅ vo_rb_spot_armor_01.mp3, vo_rb_spot_armor_02.mp3, vo_rb_spot_armor_03.mp3, vo_rb_spot_armor_04.mp3, vo_rb_spot_armor_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, tank,", radio filter |
| `vo_rb_spot_pc` | voice | 1.2 s | ✅ vo_rb_spot_pc_01.mp3, vo_rb_spot_pc_02.mp3, vo_rb_spot_pc_03.mp3, vo_rb_spot_pc_04.mp3, vo_rb_spot_pc_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, P-C,", radio filter |
| `vo_rb_spot_technical` | voice | 1.2 s | ✅ vo_rb_spot_technical_01.mp3, vo_rb_spot_technical_02.mp3, vo_rb_spot_technical_03.mp3, vo_rb_spot_technical_04.mp3, vo_rb_spot_technical_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, technical,", radio filter |
| `vo_rb_spot_hind` | voice | 1.2 s | ✅ vo_rb_spot_hind_01.mp3, vo_rb_spot_hind_02.mp3, vo_rb_spot_hind_03.mp3, vo_rb_spot_hind_04.mp3, vo_rb_spot_hind_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, Hind,", radio filter |
| `vo_rb_spot_rpg` | voice | 1.5 s | ✅ vo_rb_spot_rpg_01.mp3, vo_rb_spot_rpg_02.mp3, vo_rb_spot_rpg_03.mp3, vo_rb_spot_rpg_04.mp3, vo_rb_spot_rpg_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, R-P-G team,", radio filter |
| `vo_rb_spot_troops` | voice | 1.2 s | ✅ vo_rb_spot_troops_01.mp3, vo_rb_spot_troops_02.mp3, vo_rb_spot_troops_03.mp3, vo_rb_spot_troops_04.mp3, vo_rb_spot_troops_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, dismounts,", radio filter |
| `vo_rb_dir_front` | voice | 1.2 s | ✅ vo_rb_dir_front_01.mp3, vo_rb_dir_front_02.mp3, vo_rb_dir_front_03.mp3, vo_rb_dir_front_04.mp3, vo_rb_dir_front_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "direct front!", radio filter |
| `vo_rb_dir_left_front` | voice | 1.2 s | ✅ vo_rb_dir_left_front_01.mp3, vo_rb_dir_left_front_02.mp3, vo_rb_dir_left_front_03.mp3, vo_rb_dir_left_front_04.mp3, vo_rb_dir_left_front_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "left front!", radio filter |
| `vo_rb_dir_right_front` | voice | 1.2 s | ✅ vo_rb_dir_right_front_01.mp3, vo_rb_dir_right_front_02.mp3, vo_rb_dir_right_front_03.mp3, vo_rb_dir_right_front_04.mp3, vo_rb_dir_right_front_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "right front!", radio filter |
| `vo_rb_dir_left_flank` | voice | 1.2 s | ✅ vo_rb_dir_left_flank_01.mp3, vo_rb_dir_left_flank_02.mp3, vo_rb_dir_left_flank_03.mp3, vo_rb_dir_left_flank_04.mp3, vo_rb_dir_left_flank_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "left flank!", radio filter |
| `vo_rb_dir_right_flank` | voice | 1.2 s | ✅ vo_rb_dir_right_flank_01.mp3, vo_rb_dir_right_flank_02.mp3, vo_rb_dir_right_flank_03.mp3, vo_rb_dir_right_flank_04.mp3, vo_rb_dir_right_flank_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "right flank!", radio filter |
| `vo_rb_dir_rear` | voice | 0.8 s | ✅ vo_rb_dir_rear_01.mp3, vo_rb_dir_rear_02.mp3, vo_rb_dir_rear_03.mp3, vo_rb_dir_rear_04.mp3, vo_rb_dir_rear_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "rear!", radio filter |
| `vo_rb_eng_armor` | voice | 1.2 s | ✅ vo_rb_eng_armor_01.mp3, vo_rb_eng_armor_02.mp3, vo_rb_eng_armor_03.mp3, vo_rb_eng_armor_04.mp3, vo_rb_eng_armor_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gun about to fire: "engaging tank!", radio filter |
| `vo_rb_eng_pc` | voice | 1.2 s | ✅ vo_rb_eng_pc_01.mp3, vo_rb_eng_pc_02.mp3, vo_rb_eng_pc_03.mp3, vo_rb_eng_pc_04.mp3, vo_rb_eng_pc_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gun about to fire: "engaging P-C!", radio filter |
| `vo_rb_eng_technical` | voice | 1.2 s | ✅ vo_rb_eng_technical_01.mp3, vo_rb_eng_technical_02.mp3, vo_rb_eng_technical_03.mp3, vo_rb_eng_technical_04.mp3, vo_rb_eng_technical_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gun about to fire: "engaging technical!", radio filter |
| `vo_rb_eng_hind` | voice | 1.2 s | ✅ vo_rb_eng_hind_01.mp3, vo_rb_eng_hind_02.mp3, vo_rb_eng_hind_03.mp3, vo_rb_eng_hind_04.mp3, vo_rb_eng_hind_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gun about to fire: "engaging Hind!", radio filter |
| `vo_rb_eng_rpg` | voice | 1.5 s | ✅ vo_rb_eng_rpg_01.mp3, vo_rb_eng_rpg_02.mp3, vo_rb_eng_rpg_03.mp3, vo_rb_eng_rpg_04.mp3, vo_rb_eng_rpg_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gun about to fire: "engaging R-P-G team!", radio filter |
| `vo_rb_eng_troops` | voice | 1.2 s | ✅ vo_rb_eng_troops_01.mp3, vo_rb_eng_troops_02.mp3, vo_rb_eng_troops_03.mp3, vo_rb_eng_troops_04.mp3, vo_rb_eng_troops_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gun about to fire: "engaging dismounts!", radio filter |
| `vo_rb_eng_any` | voice | 1.9 s | ✅ vo_rb_eng_any_01.mp3, vo_rb_eng_any_02.mp3, vo_rb_eng_any_03.mp3, vo_rb_eng_any_04.mp3, vo_rb_eng_any_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, his gunner firing: "identified, on the way!", radio filter |
| `vo_rb_kill_armor` | voice | 1.2 s | ✅ vo_rb_kill_armor_01.mp3, vo_rb_kill_armor_02.mp3, vo_rb_kill_armor_03.mp3, vo_rb_kill_armor_04.mp3, vo_rb_kill_armor_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, satisfied, a kill: "Tank destroyed.", radio filter |
| `vo_rb_kill_pc` | voice | 1.2 s | ✅ vo_rb_kill_pc_01.mp3, vo_rb_kill_pc_02.mp3, vo_rb_kill_pc_03.mp3, vo_rb_kill_pc_04.mp3, vo_rb_kill_pc_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, satisfied, a kill: "P-C destroyed.", radio filter |
| `vo_rb_kill_technical` | voice | 1.2 s | ✅ vo_rb_kill_technical_01.mp3, vo_rb_kill_technical_02.mp3, vo_rb_kill_technical_03.mp3, vo_rb_kill_technical_04.mp3, vo_rb_kill_technical_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, satisfied, a kill: "Technical destroyed.", radio filter |
| `vo_rb_kill_hind` | voice | 1.9 s | ✅ vo_rb_kill_hind_01.mp3, vo_rb_kill_hind_02.mp3, vo_rb_kill_hind_03.mp3, vo_rb_kill_hind_04.mp3, vo_rb_kill_hind_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, satisfied, a kill: "Hind down! Splash one!", radio filter |
| `vo_rb_kill_rpg` | voice | 1.5 s | ✅ vo_rb_kill_rpg_01.mp3, vo_rb_kill_rpg_02.mp3, vo_rb_kill_rpg_03.mp3, vo_rb_kill_rpg_04.mp3, vo_rb_kill_rpg_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, satisfied, a kill: "R-P-G team down.", radio filter |
| `vo_rb_kill_troops` | voice | 1.2 s | ✅ vo_rb_kill_troops_01.mp3, vo_rb_kill_troops_02.mp3, vo_rb_kill_troops_03.mp3, vo_rb_kill_troops_04.mp3, vo_rb_kill_troops_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, satisfied, a kill: "Dismounts down.", radio filter |
| `vo_rb_kill_any` | voice | 1.2 s | ✅ vo_rb_kill_any_01.mp3, vo_rb_kill_any_02.mp3, vo_rb_kill_any_03.mp3, vo_rb_kill_any_04.mp3, vo_rb_kill_any_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, steady, a kill: "target destroyed.", radio filter |
| `vo_rb_lost_2` | voice | 2.7 s | ✅ vo_rb_lost_2_01.mp3, vo_rb_lost_2_02.mp3, vo_rb_lost_2_03.mp3, vo_rb_lost_2_04.mp3, vo_rb_lost_2_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Two's hit! Two's hit! No movement!", radio filter |
| `vo_rb_lost_3` | voice | 2.7 s | ✅ vo_rb_lost_3_01.mp3, vo_rb_lost_3_02.mp3, vo_rb_lost_3_03.mp3, vo_rb_lost_3_04.mp3, vo_rb_lost_3_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Three's hit! Three's hit! No movement!", radio filter |
| `vo_rb_lost_4` | voice | 2.7 s | ✅ vo_rb_lost_4_01.mp3, vo_rb_lost_4_02.mp3, vo_rb_lost_4_03.mp3, vo_rb_lost_4_04.mp3, vo_rb_lost_4_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Four's hit! Four's hit! No movement!", radio filter |
| `vo_rb_lost_5` | voice | 2.7 s | ✅ vo_rb_lost_5_01.mp3, vo_rb_lost_5_02.mp3, vo_rb_lost_5_03.mp3, vo_rb_lost_5_04.mp3, vo_rb_lost_5_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Five's hit! Five's hit! No movement!", radio filter |
| `vo_rb_lost_6` | voice | 2.7 s | ✅ vo_rb_lost_6_01.mp3, vo_rb_lost_6_02.mp3, vo_rb_lost_6_03.mp3, vo_rb_lost_6_04.mp3, vo_rb_lost_6_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Six's hit! Six's hit! No movement!", radio filter |
| `vo_rb_bail` | voice | 2.7 s | ✅ vo_rb_bail_01.mp3, vo_rb_bail_02.mp3, vo_rb_bail_03.mp3, vo_rb_bail_04.mp3, vo_rb_bail_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shouting, alarmed, his own tank knocked out, the crew getting out: "we're hit, we're hit! Bailing out!", radio filter |
| `vo_rb_rolled` | voice | 3 s | ✅ vo_rb_rolled_01.mp3, vo_rb_rolled_02.mp3, vo_rb_rolled_03.mp3, vo_rb_rolled_04.mp3, vo_rb_rolled_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, shaken, urgent: "we've rolled over! We're out of the fight!", radio filter |
| `vo_rb_damaged` | voice | 2.7 s | ✅ vo_rb_damaged_01.mp3, vo_rb_damaged_02.mp3, vo_rb_damaged_03.mp3, vo_rb_damaged_04.mp3, vo_rb_damaged_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, tense, breathing hard, his tank just took a round but kept going: "we're hit! Still in the fight.", radio filter |
| `vo_rb_through` | voice | 3 s | ✅ vo_rb_through_01.mp3, vo_rb_through_02.mp3, vo_rb_through_03.mp3, vo_rb_through_04.mp3, vo_rb_through_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, matter-of-fact, engine revving: "no way round. Going through the buildings.", radio filter |
| `vo_rb_smoke` | voice | 1.9 s | ✅ vo_rb_smoke_01.mp3, vo_rb_smoke_02.mp3, vo_rb_smoke_03.mp3, vo_rb_smoke_04.mp3, vo_rb_smoke_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, urgent, his tank hurt: "popping smoke! Backing out!", radio filter |
| `vo_rb_flank` | voice | 2.7 s | ✅ vo_rb_flank_01.mp3, vo_rb_flank_02.mp3, vo_rb_flank_03.mp3, vo_rb_flank_04.mp3, vo_rb_flank_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, calm but quick, engine noise: "moving to the flank. Cover me.", radio filter |
| `vo_rb_set` | voice | 0.8 s | ✅ vo_rb_set_01.mp3, vo_rb_set_02.mp3, vo_rb_set_03.mp3, vo_rb_set_04.mp3, vo_rb_set_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, calm, he has halted in a firing position covering the others: "set.", radio filter |
| `vo_rb_ack_roger` | voice | 0.8 s | ✅ vo_rb_ack_roger_01.mp3, vo_rb_ack_roger_02.mp3, vo_rb_ack_roger_03.mp3, vo_rb_ack_roger_04.mp3, vo_rb_ack_roger_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, calm, acknowledging an order: "roger.", radio filter |
| `vo_rb_ack_wilco` | voice | 0.8 s | ✅ vo_rb_ack_wilco_01.mp3, vo_rb_ack_wilco_02.mp3, vo_rb_ack_wilco_03.mp3, vo_rb_ack_wilco_04.mp3, vo_rb_ack_wilco_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, calm, acknowledging an order: "wilco.", radio filter |
| `vo_rb_ack_hold` | voice | 1.2 s | ✅ vo_rb_ack_hold_01.mp3, vo_rb_ack_hold_02.mp3, vo_rb_ack_hold_03.mp3, vo_rb_ack_hold_04.mp3, vo_rb_ack_hold_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, calm, acknowledging an order to halt: "roger, holding.", radio filter |
| `vo_rb_ack_moving` | voice | 1.2 s | ✅ vo_rb_ack_moving_01.mp3, vo_rb_ack_moving_02.mp3, vo_rb_ack_moving_03.mp3, vo_rb_ack_moving_04.mp3, vo_rb_ack_moving_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, acknowledging an order to move, engine revving: "roger, moving.", radio filter |
| `vo_rb_ack_free` | voice | 1.5 s | ✅ vo_rb_ack_free_01.mp3, vo_rb_ack_free_02.mp3, vo_rb_ack_free_03.mp3, vo_rb_ack_free_04.mp3, vo_rb_ack_free_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, firm, acknowledging: "roger, weapons free.", radio filter |
| `vo_rb_ack_tight` | voice | 1.5 s | ✅ vo_rb_ack_tight_01.mp3, vo_rb_ack_tight_02.mp3, vo_rb_ack_tight_03.mp3, vo_rb_ack_tight_04.mp3, vo_rb_ack_tight_05.mp3 | male US Army tank commander, a sergeant in his late 20s, quick and sharp, New York accent, on the platoon radio, calm, acknowledging: "roger, weapons tight.", radio filter |
| `vo_rc_spot_armor` | voice | 1.2 s | ✅ vo_rc_spot_armor_01.mp3, vo_rc_spot_armor_02.mp3, vo_rc_spot_armor_03.mp3, vo_rc_spot_armor_04.mp3, vo_rc_spot_armor_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, tank,", radio filter |
| `vo_rc_spot_pc` | voice | 1.2 s | ✅ vo_rc_spot_pc_01.mp3, vo_rc_spot_pc_02.mp3, vo_rc_spot_pc_03.mp3, vo_rc_spot_pc_04.mp3, vo_rc_spot_pc_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, P-C,", radio filter |
| `vo_rc_spot_technical` | voice | 1.2 s | ✅ vo_rc_spot_technical_01.mp3, vo_rc_spot_technical_02.mp3, vo_rc_spot_technical_03.mp3, vo_rc_spot_technical_04.mp3, vo_rc_spot_technical_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, technical,", radio filter |
| `vo_rc_spot_hind` | voice | 1.2 s | ✅ vo_rc_spot_hind_01.mp3, vo_rc_spot_hind_02.mp3, vo_rc_spot_hind_03.mp3, vo_rc_spot_hind_04.mp3, vo_rc_spot_hind_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, Hind,", radio filter |
| `vo_rc_spot_rpg` | voice | 1.5 s | ✅ vo_rc_spot_rpg_01.mp3, vo_rc_spot_rpg_02.mp3, vo_rc_spot_rpg_03.mp3, vo_rc_spot_rpg_04.mp3, vo_rc_spot_rpg_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, R-P-G team,", radio filter |
| `vo_rc_spot_troops` | voice | 1.2 s | ✅ vo_rc_spot_troops_01.mp3, vo_rc_spot_troops_02.mp3, vo_rc_spot_troops_03.mp3, vo_rc_spot_troops_04.mp3, vo_rc_spot_troops_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, alert and clipped, an enemy he has just seen; the direction follows straight on, so no breath after and the voice left up: "contact, dismounts,", radio filter |
| `vo_rc_dir_front` | voice | 1.2 s | ✅ vo_rc_dir_front_01.mp3, vo_rc_dir_front_02.mp3, vo_rc_dir_front_03.mp3, vo_rc_dir_front_04.mp3, vo_rc_dir_front_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "direct front!", radio filter |
| `vo_rc_dir_left_front` | voice | 1.2 s | ✅ vo_rc_dir_left_front_01.mp3, vo_rc_dir_left_front_02.mp3, vo_rc_dir_left_front_03.mp3, vo_rc_dir_left_front_04.mp3, vo_rc_dir_left_front_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "left front!", radio filter |
| `vo_rc_dir_right_front` | voice | 1.2 s | ✅ vo_rc_dir_right_front_01.mp3, vo_rc_dir_right_front_02.mp3, vo_rc_dir_right_front_03.mp3, vo_rc_dir_right_front_04.mp3, vo_rc_dir_right_front_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "right front!", radio filter |
| `vo_rc_dir_left_flank` | voice | 1.2 s | ✅ vo_rc_dir_left_flank_01.mp3, vo_rc_dir_left_flank_02.mp3, vo_rc_dir_left_flank_03.mp3, vo_rc_dir_left_flank_04.mp3, vo_rc_dir_left_flank_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "left flank!", radio filter |
| `vo_rc_dir_right_flank` | voice | 1.2 s | ✅ vo_rc_dir_right_flank_01.mp3, vo_rc_dir_right_flank_02.mp3, vo_rc_dir_right_flank_03.mp3, vo_rc_dir_right_flank_04.mp3, vo_rc_dir_right_flank_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "right flank!", radio filter |
| `vo_rc_dir_rear` | voice | 0.8 s | ✅ vo_rc_dir_rear_01.mp3, vo_rc_dir_rear_02.mp3, vo_rc_dir_rear_03.mp3, vo_rc_dir_rear_04.mp3, vo_rc_dir_rear_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, clipped, finishing a contact report straight after "contact, tank," so no breath before: "rear!", radio filter |
| `vo_rc_eng_armor` | voice | 1.2 s | ✅ vo_rc_eng_armor_01.mp3, vo_rc_eng_armor_02.mp3, vo_rc_eng_armor_03.mp3, vo_rc_eng_armor_04.mp3, vo_rc_eng_armor_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gun about to fire: "engaging tank!", radio filter |
| `vo_rc_eng_pc` | voice | 1.2 s | ✅ vo_rc_eng_pc_01.mp3, vo_rc_eng_pc_02.mp3, vo_rc_eng_pc_03.mp3, vo_rc_eng_pc_04.mp3, vo_rc_eng_pc_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gun about to fire: "engaging P-C!", radio filter |
| `vo_rc_eng_technical` | voice | 1.2 s | ✅ vo_rc_eng_technical_01.mp3, vo_rc_eng_technical_02.mp3, vo_rc_eng_technical_03.mp3, vo_rc_eng_technical_04.mp3, vo_rc_eng_technical_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gun about to fire: "engaging technical!", radio filter |
| `vo_rc_eng_hind` | voice | 1.2 s | ✅ vo_rc_eng_hind_01.mp3, vo_rc_eng_hind_02.mp3, vo_rc_eng_hind_03.mp3, vo_rc_eng_hind_04.mp3, vo_rc_eng_hind_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gun about to fire: "engaging Hind!", radio filter |
| `vo_rc_eng_rpg` | voice | 1.5 s | ✅ vo_rc_eng_rpg_01.mp3, vo_rc_eng_rpg_02.mp3, vo_rc_eng_rpg_03.mp3, vo_rc_eng_rpg_04.mp3, vo_rc_eng_rpg_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gun about to fire: "engaging R-P-G team!", radio filter |
| `vo_rc_eng_troops` | voice | 1.2 s | ✅ vo_rc_eng_troops_01.mp3, vo_rc_eng_troops_02.mp3, vo_rc_eng_troops_03.mp3, vo_rc_eng_troops_04.mp3, vo_rc_eng_troops_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gun about to fire: "engaging dismounts!", radio filter |
| `vo_rc_eng_any` | voice | 1.9 s | ✅ vo_rc_eng_any_01.mp3, vo_rc_eng_any_02.mp3, vo_rc_eng_any_03.mp3, vo_rc_eng_any_04.mp3, vo_rc_eng_any_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, his gunner firing: "identified, on the way!", radio filter |
| `vo_rc_kill_armor` | voice | 1.2 s | ✅ vo_rc_kill_armor_01.mp3, vo_rc_kill_armor_02.mp3, vo_rc_kill_armor_03.mp3, vo_rc_kill_armor_04.mp3, vo_rc_kill_armor_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, satisfied, a kill: "Tank destroyed.", radio filter |
| `vo_rc_kill_pc` | voice | 1.2 s | ✅ vo_rc_kill_pc_01.mp3, vo_rc_kill_pc_02.mp3, vo_rc_kill_pc_03.mp3, vo_rc_kill_pc_04.mp3, vo_rc_kill_pc_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, satisfied, a kill: "P-C destroyed.", radio filter |
| `vo_rc_kill_technical` | voice | 1.2 s | ✅ vo_rc_kill_technical_01.mp3, vo_rc_kill_technical_02.mp3, vo_rc_kill_technical_03.mp3, vo_rc_kill_technical_04.mp3, vo_rc_kill_technical_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, satisfied, a kill: "Technical destroyed.", radio filter |
| `vo_rc_kill_hind` | voice | 1.9 s | ✅ vo_rc_kill_hind_01.mp3, vo_rc_kill_hind_02.mp3, vo_rc_kill_hind_03.mp3, vo_rc_kill_hind_04.mp3, vo_rc_kill_hind_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, satisfied, a kill: "Hind down! Splash one!", radio filter |
| `vo_rc_kill_rpg` | voice | 1.5 s | ✅ vo_rc_kill_rpg_01.mp3, vo_rc_kill_rpg_02.mp3, vo_rc_kill_rpg_03.mp3, vo_rc_kill_rpg_04.mp3, vo_rc_kill_rpg_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, satisfied, a kill: "R-P-G team down.", radio filter |
| `vo_rc_kill_troops` | voice | 1.2 s | ✅ vo_rc_kill_troops_01.mp3, vo_rc_kill_troops_02.mp3, vo_rc_kill_troops_03.mp3, vo_rc_kill_troops_04.mp3, vo_rc_kill_troops_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, satisfied, a kill: "Dismounts down.", radio filter |
| `vo_rc_kill_any` | voice | 1.2 s | ✅ vo_rc_kill_any_01.mp3, vo_rc_kill_any_02.mp3, vo_rc_kill_any_03.mp3, vo_rc_kill_any_04.mp3, vo_rc_kill_any_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, steady, a kill: "target destroyed.", radio filter |
| `vo_rc_lost_2` | voice | 2.7 s | ✅ vo_rc_lost_2_01.mp3, vo_rc_lost_2_02.mp3, vo_rc_lost_2_03.mp3, vo_rc_lost_2_04.mp3, vo_rc_lost_2_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Two's hit! Two's hit! No movement!", radio filter |
| `vo_rc_lost_3` | voice | 2.7 s | ✅ vo_rc_lost_3_01.mp3, vo_rc_lost_3_02.mp3, vo_rc_lost_3_03.mp3, vo_rc_lost_3_04.mp3, vo_rc_lost_3_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Three's hit! Three's hit! No movement!", radio filter |
| `vo_rc_lost_4` | voice | 2.7 s | ✅ vo_rc_lost_4_01.mp3, vo_rc_lost_4_02.mp3, vo_rc_lost_4_03.mp3, vo_rc_lost_4_04.mp3, vo_rc_lost_4_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Four's hit! Four's hit! No movement!", radio filter |
| `vo_rc_lost_5` | voice | 2.7 s | ✅ vo_rc_lost_5_01.mp3, vo_rc_lost_5_02.mp3, vo_rc_lost_5_03.mp3, vo_rc_lost_5_04.mp3, vo_rc_lost_5_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Five's hit! Five's hit! No movement!", radio filter |
| `vo_rc_lost_6` | voice | 2.7 s | ✅ vo_rc_lost_6_01.mp3, vo_rc_lost_6_02.mp3, vo_rc_lost_6_03.mp3, vo_rc_lost_6_04.mp3, vo_rc_lost_6_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shouting, shocked, another tank of the platoon just blown up beside him: "Six's hit! Six's hit! No movement!", radio filter |
| `vo_rc_bail` | voice | 2.7 s | ✅ vo_rc_bail_01.mp3, vo_rc_bail_02.mp3, vo_rc_bail_03.mp3, vo_rc_bail_04.mp3, vo_rc_bail_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shouting, alarmed, his own tank knocked out, the crew getting out: "we're hit, we're hit! Bailing out!", radio filter |
| `vo_rc_rolled` | voice | 3 s | ✅ vo_rc_rolled_01.mp3, vo_rc_rolled_02.mp3, vo_rc_rolled_03.mp3, vo_rc_rolled_04.mp3, vo_rc_rolled_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, shaken, urgent: "we've rolled over! We're out of the fight!", radio filter |
| `vo_rc_damaged` | voice | 2.7 s | ✅ vo_rc_damaged_01.mp3, vo_rc_damaged_02.mp3, vo_rc_damaged_03.mp3, vo_rc_damaged_04.mp3, vo_rc_damaged_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, tense, breathing hard, his tank just took a round but kept going: "we're hit! Still in the fight.", radio filter |
| `vo_rc_through` | voice | 3 s | ✅ vo_rc_through_01.mp3, vo_rc_through_02.mp3, vo_rc_through_03.mp3, vo_rc_through_04.mp3, vo_rc_through_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, matter-of-fact, engine revving: "no way round. Going through the buildings.", radio filter |
| `vo_rc_smoke` | voice | 1.9 s | ✅ vo_rc_smoke_01.mp3, vo_rc_smoke_02.mp3, vo_rc_smoke_03.mp3, vo_rc_smoke_04.mp3, vo_rc_smoke_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, urgent, his tank hurt: "popping smoke! Backing out!", radio filter |
| `vo_rc_flank` | voice | 2.7 s | ✅ vo_rc_flank_01.mp3, vo_rc_flank_02.mp3, vo_rc_flank_03.mp3, vo_rc_flank_04.mp3, vo_rc_flank_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, calm but quick, engine noise: "moving to the flank. Cover me.", radio filter |
| `vo_rc_set` | voice | 0.8 s | ✅ vo_rc_set_01.mp3, vo_rc_set_02.mp3, vo_rc_set_03.mp3, vo_rc_set_04.mp3, vo_rc_set_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, calm, he has halted in a firing position covering the others: "set.", radio filter |
| `vo_rc_ack_roger` | voice | 0.8 s | ✅ vo_rc_ack_roger_01.mp3, vo_rc_ack_roger_02.mp3, vo_rc_ack_roger_03.mp3, vo_rc_ack_roger_04.mp3, vo_rc_ack_roger_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, calm, acknowledging an order: "roger.", radio filter |
| `vo_rc_ack_wilco` | voice | 0.8 s | ✅ vo_rc_ack_wilco_01.mp3, vo_rc_ack_wilco_02.mp3, vo_rc_ack_wilco_03.mp3, vo_rc_ack_wilco_04.mp3, vo_rc_ack_wilco_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, calm, acknowledging an order: "wilco.", radio filter |
| `vo_rc_ack_hold` | voice | 1.2 s | ✅ vo_rc_ack_hold_01.mp3, vo_rc_ack_hold_02.mp3, vo_rc_ack_hold_03.mp3, vo_rc_ack_hold_04.mp3, vo_rc_ack_hold_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, calm, acknowledging an order to halt: "roger, holding.", radio filter |
| `vo_rc_ack_moving` | voice | 1.2 s | ✅ vo_rc_ack_moving_01.mp3, vo_rc_ack_moving_02.mp3, vo_rc_ack_moving_03.mp3, vo_rc_ack_moving_04.mp3, vo_rc_ack_moving_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, acknowledging an order to move, engine revving: "roger, moving.", radio filter |
| `vo_rc_ack_free` | voice | 1.5 s | ✅ vo_rc_ack_free_01.mp3, vo_rc_ack_free_02.mp3, vo_rc_ack_free_03.mp3, vo_rc_ack_free_04.mp3, vo_rc_ack_free_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, firm, acknowledging: "roger, weapons free.", radio filter |
| `vo_rc_ack_tight` | voice | 1.5 s | ✅ vo_rc_ack_tight_01.mp3, vo_rc_ack_tight_02.mp3, vo_rc_ack_tight_03.mp3, vo_rc_ack_tight_04.mp3, vo_rc_ack_tight_05.mp3 | male US Army platoon sergeant, a sergeant first class in his 40s, deep, slow and steady, Midwestern, on the platoon radio, calm, acknowledging: "roger, weapons tight.", radio filter |
| `vo_rp_order_wedge` | voice | 1.5 s | ✅ vo_rp_order_wedge_01.mp3, vo_rp_order_wedge_02.mp3, vo_rp_order_wedge_03.mp3, vo_rp_order_wedge_04.mp3, vo_rp_order_wedge_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "form wedge, over.", radio filter |
| `vo_rp_order_line` | voice | 1.5 s | ✅ vo_rp_order_line_01.mp3, vo_rp_order_line_02.mp3, vo_rp_order_line_03.mp3, vo_rp_order_line_04.mp3, vo_rp_order_line_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "form line, over.", radio filter |
| `vo_rp_order_column` | voice | 1.5 s | ✅ vo_rp_order_column_01.mp3, vo_rp_order_column_02.mp3, vo_rp_order_column_03.mp3, vo_rp_order_column_04.mp3, vo_rp_order_column_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "form column, over.", radio filter |
| `vo_rp_order_echelon` | voice | 1.5 s | ✅ vo_rp_order_echelon_01.mp3, vo_rp_order_echelon_02.mp3, vo_rp_order_echelon_03.mp3, vo_rp_order_echelon_04.mp3, vo_rp_order_echelon_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "form echelon, over.", radio filter |
| `vo_rp_order_follow` | voice | 1.5 s | ✅ vo_rp_order_follow_01.mp3, vo_rp_order_follow_02.mp3, vo_rp_order_follow_03.mp3, vo_rp_order_follow_04.mp3, vo_rp_order_follow_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "follow me, over.", radio filter |
| `vo_rp_order_hold` | voice | 2.3 s | ✅ vo_rp_order_hold_01.mp3, vo_rp_order_hold_02.mp3, vo_rp_order_hold_03.mp3, vo_rp_order_hold_04.mp3, vo_rp_order_hold_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "halt, hold present positions, over.", radio filter |
| `vo_rp_order_move` | voice | 2.7 s | ✅ vo_rp_order_move_01.mp3, vo_rp_order_move_02.mp3, vo_rp_order_move_03.mp3, vo_rp_order_move_04.mp3, vo_rp_order_move_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "move to the marked grid, over.", radio filter |
| `vo_rp_order_objective` | voice | 2.7 s | ✅ vo_rp_order_objective_01.mp3, vo_rp_order_objective_02.mp3, vo_rp_order_objective_03.mp3, vo_rp_order_objective_04.mp3, vo_rp_order_objective_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "move out to the objective, over.", radio filter |
| `vo_rp_order_free` | voice | 3.4 s | ✅ vo_rp_order_free_01.mp3, vo_rp_order_free_02.mp3, vo_rp_order_free_03.mp3, vo_rp_order_free_04.mp3, vo_rp_order_free_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "weapons free, I say again, weapons free, over.", radio filter |
| `vo_rp_order_tight` | voice | 2.7 s | ✅ vo_rp_order_tight_01.mp3, vo_rp_order_tight_02.mp3, vo_rp_order_tight_03.mp3, vo_rp_order_tight_04.mp3, vo_rp_order_tight_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "weapons tight, hold your fire, over.", radio filter |
| `vo_rp_order_fast` | voice | 2.3 s | ✅ vo_rp_order_fast_01.mp3, vo_rp_order_fast_02.mp3, vo_rp_order_fast_03.mp3, vo_rp_order_fast_04.mp3, vo_rp_order_fast_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "pick up the pace, over.", radio filter |
| `vo_rp_order_normal` | voice | 1.5 s | ✅ vo_rp_order_normal_01.mp3, vo_rp_order_normal_02.mp3, vo_rp_order_normal_03.mp3, vo_rp_order_normal_04.mp3, vo_rp_order_normal_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "normal speed, over.", radio filter |
| `vo_rp_order_slow` | voice | 1.9 s | ✅ vo_rp_order_slow_01.mp3, vo_rp_order_slow_02.mp3, vo_rp_order_slow_03.mp3, vo_rp_order_slow_04.mp3, vo_rp_order_slow_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "slow it down, over.", radio filter |
| `vo_rp_order_bound` | voice | 1.5 s | ✅ vo_rp_order_bound_01.mp3, vo_rp_order_bound_02.mp3, vo_rp_order_bound_03.mp3, vo_rp_order_bound_04.mp3, vo_rp_order_bound_05.mp3 | male US Army tank platoon leader, a lieutenant in his mid-20s, calm, clear and measured, General American accent, on the platoon radio, an order to his platoon, following the net call straight on: "bounding overwatch, over.", radio filter |
| `vo_hz_building` | voice | 2 s | ✅ vo_hz_building_01.mp3, vo_hz_building_02.mp3, vo_hz_building_03.mp3, vo_hz_building_04.mp3, vo_hz_building_05.mp3 | male US Army tank commander over intercom, sharp warning, warning the driver of an obstacle: "Building ahead! Steer clear!" |
| `vo_hz_wall` | voice | 2 s | ✅ vo_hz_wall_01.mp3, vo_hz_wall_02.mp3, vo_hz_wall_03.mp3, vo_hz_wall_04.mp3, vo_hz_wall_05.mp3 | male US Army tank commander over intercom, sharp warning, warning the driver of an obstacle: "Wall ahead! Go round it!" |
| `vo_hz_barrier` | voice | 2 s | ✅ vo_hz_barrier_01.mp3, vo_hz_barrier_02.mp3, vo_hz_barrier_03.mp3, vo_hz_barrier_04.mp3, vo_hz_barrier_05.mp3 | male US Army tank commander over intercom, urgent, warning the driver of an obstacle: "Tank barrier ahead! Find the gap!" |
| `vo_hz_rock` | voice | 2 s | ✅ vo_hz_rock_01.mp3, vo_hz_rock_02.mp3, vo_hz_rock_03.mp3, vo_hz_rock_04.mp3, vo_hz_rock_05.mp3 | male US Army tank commander over intercom, quick warning, warning the driver of an obstacle: "Boulder ahead, watch it!" |
| `vo_hz_pole` | voice | 2 s | ✅ vo_hz_pole_01.mp3, vo_hz_pole_02.mp3, vo_hz_pole_03.mp3, vo_hz_pole_04.mp3, vo_hz_pole_05.mp3 | male US Army tank commander over intercom, quick warning, warning the driver of an obstacle: "Telephone pole ahead! Mind the wires!" |
| `vo_hz_lamp` | voice | 2 s | ✅ vo_hz_lamp_01.mp3, vo_hz_lamp_02.mp3, vo_hz_lamp_03.mp3, vo_hz_lamp_04.mp3, vo_hz_lamp_05.mp3 | male US Army tank commander over intercom, quick warning, warning the driver of an obstacle: "Street light ahead, mind it!" |
| `vo_hz_deep` | voice | 2 s | ✅ vo_hz_deep_01.mp3, vo_hz_deep_02.mp3, vo_hz_deep_03.mp3, vo_hz_deep_04.mp3, vo_hz_deep_05.mp3 | male US Army tank commander over intercom, urgent, alarmed, warning the driver of an obstacle: "Deep water ahead! We can't ford that!" |
| `vo_hz_ford` | voice | 2 s | ✅ vo_hz_ford_01.mp3, vo_hz_ford_02.mp3, vo_hz_ford_03.mp3, vo_hz_ford_04.mp3, vo_hz_ford_05.mp3 | male US Army tank commander over intercom, calm, steady, warning the driver of an obstacle: "Water ahead, take it slow." |
| `vo_hz_ice` | voice | 2 s | ✅ vo_hz_ice_01.mp3, vo_hz_ice_02.mp3, vo_hz_ice_03.mp3, vo_hz_ice_04.mp3, vo_hz_ice_05.mp3 | male US Army tank commander over intercom, worried, urgent, warning the driver of an obstacle: "Ice ahead! It may not hold us!" |
| `vo_hz_bridge` | voice | 2 s | ✅ vo_hz_bridge_01.mp3, vo_hz_bridge_02.mp3, vo_hz_bridge_03.mp3, vo_hz_bridge_04.mp3, vo_hz_bridge_05.mp3 | male US Army tank commander over intercom, calm, focused, warning the driver of an obstacle: "Bridge ahead, keep her straight." |
| `vo_hz_steep` | voice | 2 s | ✅ vo_hz_steep_01.mp3, vo_hz_steep_02.mp3, vo_hz_steep_03.mp3, vo_hz_steep_04.mp3, vo_hz_steep_05.mp3 | male US Army tank commander over intercom, quick warning, warning the driver of an obstacle: "Steep bank ahead!" |
| `vo_hz_drop` | voice | 2 s | ✅ vo_hz_drop_01.mp3, vo_hz_drop_02.mp3, vo_hz_drop_03.mp3, vo_hz_drop_04.mp3, vo_hz_drop_05.mp3 | male US Army tank commander over intercom, urgent, warning the driver of an obstacle: "Drop-off ahead! Easy!" |
| `vo_hz_mines` | voice | 2 s | ✅ vo_hz_mines_01.mp3, vo_hz_mines_02.mp3, vo_hz_mines_03.mp3, vo_hz_mines_04.mp3, vo_hz_mines_05.mp3 | male US Army tank commander over intercom, shouting, alarmed, warning the driver of an obstacle: "Mines ahead! Stop!" |
| `vo_hz_rails` | voice | 2 s | ✅ vo_hz_rails_01.mp3, vo_hz_rails_02.mp3, vo_hz_rails_03.mp3, vo_hz_rails_04.mp3, vo_hz_rails_05.mp3 | male US Army tank commander over intercom, firm, warning the driver of an obstacle: "Rail line ahead, slow down!" |
| `vo_hz_vehicle` | voice | 2 s | ✅ vo_hz_vehicle_01.mp3, vo_hz_vehicle_02.mp3, vo_hz_vehicle_03.mp3, vo_hz_vehicle_04.mp3, vo_hz_vehicle_05.mp3 | male US Army tank commander over intercom, quick warning, warning the driver of an obstacle: "Vehicle ahead, watch it!" |
| `vo_hz_wreck` | voice | 2 s | ✅ vo_hz_wreck_01.mp3, vo_hz_wreck_02.mp3, vo_hz_wreck_03.mp3, vo_hz_wreck_04.mp3, vo_hz_wreck_05.mp3 | male US Army tank commander over intercom, firm, warning the driver of an obstacle: "Wreck ahead, go round!" |
| `vo_hz_people` | voice | 2 s | ✅ vo_hz_people_01.mp3, vo_hz_people_02.mp3, vo_hz_people_03.mp3, vo_hz_people_04.mp3, vo_hz_people_05.mp3 | male US Army tank commander over intercom, urgent, alarmed, warning the driver of an obstacle: "Civilians ahead! Watch the people!" |
| `vo_hz_troops` | voice | 2 s | ✅ vo_hz_troops_01.mp3, vo_hz_troops_02.mp3, vo_hz_troops_03.mp3, vo_hz_troops_04.mp3, vo_hz_troops_05.mp3 | male US Army tank commander over intercom, urgent, warning the driver of an obstacle: "Our troops ahead! Watch them!" |
| `vo_hz_animal` | voice | 2 s | ✅ vo_hz_animal_01.mp3, vo_hz_animal_02.mp3, vo_hz_animal_03.mp3, vo_hz_animal_04.mp3, vo_hz_animal_05.mp3 | male US Army tank commander over intercom, quick warning, warning the driver of an obstacle: "Animals ahead, watch them!" |
| `vo_hz_train` | voice | 2 s | ✅ vo_hz_train_01.mp3, vo_hz_train_02.mp3, vo_hz_train_03.mp3, vo_hz_train_04.mp3, vo_hz_train_05.mp3 | male US Army tank commander over intercom, shouting, alarmed, warning the driver of an obstacle: "Train coming! Hold short of the line!" |
| `vo_drv_stop_building` | voice | 3 s | ✅ vo_drv_stop_building_01.mp3, vo_drv_stop_building_02.mp3, vo_drv_stop_building_03.mp3, vo_drv_stop_building_04.mp3, vo_drv_stop_building_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Building's in the way and there's no way round. Stopping." |
| `vo_drv_stop_wall` | voice | 3 s | ✅ vo_drv_stop_wall_01.mp3, vo_drv_stop_wall_02.mp3, vo_drv_stop_wall_03.mp3, vo_drv_stop_wall_04.mp3, vo_drv_stop_wall_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Wall all the way across, I can't get round it. Stopping." |
| `vo_drv_stop_barrier` | voice | 3 s | ✅ vo_drv_stop_barrier_01.mp3, vo_drv_stop_barrier_02.mp3, vo_drv_stop_barrier_03.mp3, vo_drv_stop_barrier_04.mp3, vo_drv_stop_barrier_05.mp3 | male US Army tank driver over intercom, firm, frustrated, stopping the tank because there is no way round an obstacle: "Barriers right across, no gap. Stopping." |
| `vo_drv_stop_rock` | voice | 3 s | ✅ vo_drv_stop_rock_01.mp3, vo_drv_stop_rock_02.mp3, vo_drv_stop_rock_03.mp3, vo_drv_stop_rock_04.mp3, vo_drv_stop_rock_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Boulders everywhere, no way through. Stopping." |
| `vo_drv_stop_pole` | voice | 3 s | ✅ vo_drv_stop_pole_01.mp3, vo_drv_stop_pole_02.mp3, vo_drv_stop_pole_03.mp3, vo_drv_stop_pole_04.mp3, vo_drv_stop_pole_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Poles and wires all round, I can't get past. Stopping." |
| `vo_drv_stop_deep` | voice | 3 s | ✅ vo_drv_stop_deep_01.mp3, vo_drv_stop_deep_02.mp3, vo_drv_stop_deep_03.mp3, vo_drv_stop_deep_04.mp3, vo_drv_stop_deep_05.mp3 | male US Army tank driver over intercom, firm, careful, stopping the tank because there is no way round an obstacle: "Water's too deep and there's no way round. Stopping." |
| `vo_drv_stop_drop` | voice | 3 s | ✅ vo_drv_stop_drop_01.mp3, vo_drv_stop_drop_02.mp3, vo_drv_stop_drop_03.mp3, vo_drv_stop_drop_04.mp3, vo_drv_stop_drop_05.mp3 | male US Army tank driver over intercom, urgent, stopping the tank because there is no way round an obstacle: "There's a drop ahead, no way down. Stopping." |
| `vo_drv_stop_mines` | voice | 3 s | ✅ vo_drv_stop_mines_01.mp3, vo_drv_stop_mines_02.mp3, vo_drv_stop_mines_03.mp3, vo_drv_stop_mines_04.mp3, vo_drv_stop_mines_05.mp3 | male US Army tank driver over intercom, urgent, alarmed, stopping the tank because there is no way round an obstacle: "Mines ahead, I'm not driving into that. Stopping." |
| `vo_drv_stop_vehicle` | voice | 3 s | ✅ vo_drv_stop_vehicle_01.mp3, vo_drv_stop_vehicle_02.mp3, vo_drv_stop_vehicle_03.mp3, vo_drv_stop_vehicle_04.mp3, vo_drv_stop_vehicle_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Vehicles blocking the way. Stopping." |
| `vo_drv_stop_wreck` | voice | 3 s | ✅ vo_drv_stop_wreck_01.mp3, vo_drv_stop_wreck_02.mp3, vo_drv_stop_wreck_03.mp3, vo_drv_stop_wreck_04.mp3, vo_drv_stop_wreck_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Wreck's blocking us, can't get past. Stopping." |
| `vo_drv_stop_people` | voice | 3 s | ✅ vo_drv_stop_people_01.mp3, vo_drv_stop_people_02.mp3, vo_drv_stop_people_03.mp3, vo_drv_stop_people_04.mp3, vo_drv_stop_people_05.mp3 | male US Army tank driver over intercom, urgent, firm, stopping the tank because there is no way round an obstacle: "People in the way, I'm not running them down. Stopping." |
| `vo_drv_stop_lamp` | voice | 3 s | ✅ vo_drv_stop_lamp_01.mp3, vo_drv_stop_lamp_02.mp3, vo_drv_stop_lamp_03.mp3, vo_drv_stop_lamp_04.mp3, vo_drv_stop_lamp_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Street lights all along, no way past. Stopping." |
| `vo_drv_stop_troops` | voice | 3 s | ✅ vo_drv_stop_troops_01.mp3, vo_drv_stop_troops_02.mp3, vo_drv_stop_troops_03.mp3, vo_drv_stop_troops_04.mp3, vo_drv_stop_troops_05.mp3 | male US Army tank driver over intercom, firm, stopping the tank because there is no way round an obstacle: "Our own guys in the way. Stopping." |
| `vo_drv_stop_animal` | voice | 3 s | ✅ vo_drv_stop_animal_01.mp3, vo_drv_stop_animal_02.mp3, vo_drv_stop_animal_03.mp3, vo_drv_stop_animal_04.mp3, vo_drv_stop_animal_05.mp3 | male US Army tank driver over intercom, firm, patient, stopping the tank because there is no way round an obstacle: "Animals all over, I can't get round them. Stopping." |
| `vo_drv_stop_train` | voice | 3 s | ✅ vo_drv_stop_train_01.mp3, vo_drv_stop_train_02.mp3, vo_drv_stop_train_03.mp3, vo_drv_stop_train_04.mp3, vo_drv_stop_train_05.mp3 | male US Army tank driver over intercom, firm, alert, stopping the tank because there is no way round an obstacle: "Train coming through. Holding short of the line." |
| `vo_brief_practice_s1` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Start here.", a quiet room |
| `vo_brief_practice_s2` | voice | 14.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Drive the course through the orange gates, up and over the earth berms and down through the hollows, and at the two firing points shoot the targets: vehicles with the main gun, infantry with the coax.", a quiet room |
| `vo_brief_practice_s3` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Nobody shoots back.", a quiet room |
| `vo_brief_range_s1` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Qualify on the range.", a quiet room |
| `vo_brief_range_s2` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Ten targets from 700 to 2,400 metres, some of them moving.", a quiet room |
| `vo_brief_range_s3` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Lase, fire, and watch the fall of shot.", a quiet room |
| `vo_brief_fires_s1` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Learn to call for fire.", a quiet room |
| `vo_brief_fires_s2` | voice | 13.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "From the commander's station, lase a target area and call in the Paladin guns (ARTY), the MLRS rockets, or an A-10, F-117 or Apache (AIR); or pick the spot on the PLATOON map.", a quiet room |
| `vo_brief_fires_s3` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Use each of the five once and clear the range.", a quiet room |
| `vo_brief_fires_s4` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Nobody shoots back, and everything reloads quickly here.", a quiet room |
| `vo_brief_battle_s1` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Enemy armour is coming down the valley from the north in three waves.", a quiet room |
| `vo_brief_battle_s2` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Meet it with the platoon and destroy it.", a quiet room |
| `vo_brief_town_s1` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Clear the town.", a quiet room |
| `vo_brief_town_s2` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Infantry with RPGs, technicals and fighting vehicles hold it, and there may be a tank.", a quiet room |
| `vo_brief_town_s3` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Use HE and the machine guns on the infantry.", a quiet room |
| `vo_brief_defend_s1` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the ridge south of the town for five minutes.", a quiet room |
| `vo_brief_defend_s2` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Do not let the enemy reach the base behind you.", a quiet room |
| `vo_brief_free_s1` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "No enemy, no clock.", a quiet room |
| `vo_brief_free_s2` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Drive the Abrams anywhere, try every crew station, knock down a few walls.", a quiet room |
| `vo_brief_ds_breach_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "24 February 1991, G-Day.", a quiet room |
| `vo_brief_ds_breach_s1` | voice | 3 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The engineers have cut the berm.", a quiet room |
| `vo_brief_ds_breach_s2` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Destroy the dug-in tanks and fighting vehicles behind it, then push north through the town to the objective.", a quiet room |
| `vo_brief_ds_storm_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "26 February 1991.", a quiet room |
| `vo_brief_ds_storm_s1` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A Republican Guard brigade counterattacks out of a sandstorm.", a quiet room |
| `vo_brief_ds_storm_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "You can barely see 400 m: use the thermal sight (THM), which sees through the dust, and hold the line.", a quiet room |
| `vo_brief_ds_oilfield_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "27 February 1991.", a quiet room |
| `vo_brief_ds_oilfield_s1` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The retreating army has set the wells alight; the sky is black at noon.", a quiet room |
| `vo_brief_ds_oilfield_s2` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Clear the Guard tanks hiding among the burning wellheads.", a quiet room |
| `vo_brief_so_market_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Mogadishu, 3 October 1993.", a quiet room |
| `vo_brief_so_market_s1` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Drive from the airfield compound into the city by the main road, through the market to the crossroads.", a quiet room |
| `vo_brief_so_market_s2` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Gunmen on the rooftops, RPGs in the alleys, crowds in the street: watch your fire.", a quiet room |
| `vo_brief_so_crash_s1` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A helicopter is down at the crossroads and the crew are pinned.", a quiet room |
| `vo_brief_so_crash_s2` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the ground round it for five minutes while the militia come from every street.", a quiet room |
| `vo_brief_so_mile_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Morning, 4 October.", a quiet room |
| `vo_brief_so_mile_s1` | voice | 8 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Break out from the crash site and lead the column through the city to the safety of the stadium.", a quiet room |
| `vo_brief_so_mile_s2` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Every rooftop on the way has a gunman.", a quiet room |
| `vo_brief_yu_checkpoint_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Bosnia, 1996.", a quiet room |
| `vo_brief_yu_checkpoint_s1` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Your section holds the checkpoint on the valley road; refugees are on the move.", a quiet room |
| `vo_brief_yu_checkpoint_s2` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A militia that hasn't heard of the peace is coming down the valley with armour.", a quiet room |
| `vo_brief_yu_checkpoint_s3` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Mind the civilians.", a quiet room |
| `vo_brief_yu_convoy_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Bosnia, 1996.", a quiet room |
| `vo_brief_yu_convoy_s1` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Escort the aid convoy (four white trucks) up the valley road to the village.", a quiet room |
| `vo_brief_yu_convoy_s2` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Two of our armed Humvees go with it.", a quiet room |
| `vo_brief_yu_convoy_s3` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Ambushes are likely; the trucks halt when armour is close ahead.", a quiet room |
| `vo_brief_yu_convoy_s4` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Two must get through.", a quiet room |
| `vo_brief_yu_village_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Kosovo, 1999.", a quiet room |
| `vo_brief_yu_village_s1` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A paramilitary unit with armour holds the village and is burning it.", a quiet room |
| `vo_brief_yu_village_s2` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Clear it, and spare the people still hiding there.", a quiet room |
| `vo_brief_ca_steel_s1` | voice | 9 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The Guard has dug a company of tanks in along a ridge, and you have only a few rounds for the gun.", a quiet room |
| `vo_brief_ca_steel_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Your battalion's 155 mm guns (Paladins, 'Steel') are the answer: lase them from the commander's station (CDR) and call in ARTY.", a quiet room |
| `vo_brief_ca_steel_s3` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Artillery only.", a quiet room |
| `vo_brief_ca_thunder_s1` | voice | 9 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A whole Guard battalion is massing in the open, tanks and troop carriers nose to tail, waiting for the order to attack.", a quiet room |
| `vo_brief_ca_thunder_s2` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A single MLRS salvo, a dozen rockets over a wide patch, can break it up before it moves.", a quiet room |
| `vo_brief_ca_thunder_s3` | voice | 3 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Call in ARTY (the rocket launcher).", a quiet room |
| `vo_brief_ca_thunder_s4` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "MLRS only.", a quiet room |
| `vo_brief_ca_hawg_s1` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A counterattack, three waves of armour down the valley, and your platoon is thin.", a quiet room |
| `vo_brief_ca_hawg_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The A-10 is your answer: lase a target and call in AIR, and the Warthog walks its cannon through the column.", a quiet room |
| `vo_brief_ca_hawg_s3` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Keep your laser on the spot as it comes in.", a quiet room |
| `vo_brief_ca_hawg_s4` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A-10 only.", a quiet room |
| `vo_brief_ca_ghost_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Night.", a quiet room |
| `vo_brief_ca_ghost_s1` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "An enemy command post, three command vehicles in a cluster in the town, is under tanks and guns.", a quiet room |
| `vo_brief_ca_ghost_s2` | voice | 11.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "One F-117 can put a single 2,000 lb laser-guided bomb on it: lase the spot, call it in, and keep the laser on it till the bomb lands.", a quiet room |
| `vo_brief_ca_ghost_s3` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Use the thermal sight (THM).", a quiet room |
| `vo_brief_ca_ghost_s4` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "F-117 only.", a quiet room |
| `vo_brief_ca_longbow_s1` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Technicals and armour are pouring down the valley road into an ambush.", a quiet room |
| `vo_brief_ca_longbow_s2` | voice | 12 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Call in the Apache: it comes in, hovers off your laser spot for half a minute and finds its own targets, Hellfires for vehicles and the 30 mm for infantry.", a quiet room |
| `vo_brief_ca_longbow_s3` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Apache only.", a quiet room |
| `vo_brief_yu_bridge_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Bosnia.", a quiet room |
| `vo_brief_yu_bridge_s1` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The old stone bridge north of the checkpoint is the only crossing for twenty kilometres.", a quiet room |
| `vo_brief_yu_bridge_s2` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A militia with armour is coming down off the eastern hills to take it.", a quiet room |
| `vo_brief_yu_bridge_s3` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the west bank: if enemy armour gets across, the valley is open.", a quiet room |
| `vo_brief_yu_demolition_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Bosnia.", a quiet room |
| `vo_brief_yu_demolition_s1` | voice | 8 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The militia is pulling back over the stone bridge, and their engineers have orders to blow it behind them.", a quiet room |
| `vo_brief_yu_demolition_s2` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "IFOR needs that bridge standing.", a quiet room |
| `vo_brief_yu_demolition_s3` | voice | 11.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Sapper teams will run out onto the spans with charges: kill them before the charge is set, or put an HE round on a charge once it is.", a quiet room |
| `vo_brief_yu_demolition_s4` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Four teams are expected.", a quiet room |
| `vo_brief_yu_demolition_s5` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Don't lose a span.", a quiet room |
| `vo_brief_yu_crossing_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Bosnia.", a quiet room |
| `vo_brief_yu_crossing_s1` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The militia blew the middle span of the lower bridge, and is dug in on the far bank.", a quiet room |
| `vo_brief_yu_crossing_s2` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "An AVLB bridge layer is coming up behind you to put a 24 m bridge across the gap.", a quiet room |
| `vo_brief_yu_crossing_s3` | voice | 16 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "It has no gun and thin armour, and it has to drive out onto the bridge in full view: cover it, knock out whatever is shooting at it, and once the bridge is in, cross and clear the far bank.", a quiet room |
| `vo_brief_yu_bridge2_s1` | voice | 7 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The militia has swung south and is coming for the lower bridge, out of the western hills.", a quiet room |
| `vo_brief_yu_bridge2_s2` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "This time you have the guns (ARTY) and the A-10 and Apache to help.", a quiet room |
| `vo_brief_yu_bridge2_s3` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the east bank; don't let anything cross.", a quiet room |
| `vo_brief_yu_pass_s1` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The valley road climbs to a narrow pass at its northern end.", a quiet room |
| `vo_brief_yu_pass_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A column is coming through it, armour, trucks and infantry, and the pass is the one place it can be stopped.", a quiet room |
| `vo_brief_yu_pass_s3` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the choke point at the head of the valley; if they break through to the south, it is over.", a quiet room |
| `vo_brief_af_valley_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "The Hindu Kush, 1987.", a quiet room |
| `vo_brief_af_valley_s1` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A Soviet motor-rifle regiment is coming down the valley road with T-72s and BMPs and its infantry behind.", a quiet room |
| `vo_brief_af_valley_s2` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the valley floor from the rocks above the road and break them.", a quiet room |
| `vo_brief_af_hind_s1` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The Hinds are out.", a quiet room |
| `vo_brief_af_hind_s2` | voice | 11.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Mi-24 gunships hunt tanks in this valley with rockets, a guided missile and a heavy machine gun, and they stand off a few hundred metres to do it.", a quiet room |
| `vo_brief_af_hind_s3` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "They are thinly armoured: one hit from the main gun brings a Hind down.", a quiet room |
| `vo_brief_af_hind_s4` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Shoot down all of them.", a quiet room |
| `vo_brief_af_pass_s1` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The valley narrows to a pass, and the Soviets must come through it.", a quiet room |
| `vo_brief_af_pass_s2` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the south end.", a quiet room |
| `vo_brief_af_pass_s3` | voice | 7.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Tanks and BMPs will come up the road with Hinds overhead: kill the gunships first, then the armour.", a quiet room |
| `vo_brief_af_pass_s4` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Don't let anything through.", a quiet room |
| `vo_brief_af_convoy_s1` | voice | 10 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A Soviet supply convoy is coming down the valley road through the pass: six trucks, tanks and BMPs as escort, a pair of Hinds overhead.", a quiet room |
| `vo_brief_af_convoy_s2` | voice | 3 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Ambush it as it comes through.", a quiet room |
| `vo_brief_af_convoy_s3` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Destroy every truck before any gets away south.", a quiet room |
| `vo_brief_af_firebase_s1` | voice | 12 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The Soviets hold the village at the centre of the valley as a firebase: dug-in tanks, BMPs, technicals and infantry on the roofs, and the Hinds are parked there.", a quiet room |
| `vo_brief_af_firebase_s2` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Drive up the valley, break the firebase and shoot down the gunships when they lift.", a quiet room |
| `vo_brief_af_firebase_s3` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Spare the villagers.", a quiet room |
| `vo_brief_no_patrol_when` | voice | 3 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Bosnia, 1996, an hour past midnight.", a quiet room |
| `vo_brief_no_patrol_s1` | voice | 5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Lead the patrol up the valley road to the village without lights.", a quiet room |
| `vo_brief_no_patrol_s2` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The road has traffic, lit up like a Christmas tree; the ambushes will not be.", a quiet room |
| `vo_brief_no_patrol_s3` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Use the thermal and night sights, and call a FLARE from the commander's station over anything you cannot make out.", a quiet room |
| `vo_brief_no_raid_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Iraq, 1991, night.", a quiet room |
| `vo_brief_no_raid_s1` | voice | 8 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "An enemy fuel depot lies in the desert ahead: four tanker trucks under the guns of a tank company.", a quiet room |
| `vo_brief_no_raid_s2` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Take out the tankers; each one burns like a torch.", a quiet room |
| `vo_brief_no_raid_s3` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The enemy's night sights are poor, but a flare lights you up too.", a quiet room |
| `vo_brief_no_blackout_when` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Mogadishu, a night in October.", a quiet room |
| `vo_brief_no_blackout_s1` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The power is out, the streets are black, and the militia know them.", a quiet room |
| `vo_brief_no_blackout_s2` | voice | 8 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Drive to the crossroads through the dark city: rooftop gunmen, RPGs in the alleys, and crowds you cannot see.", a quiet room |
| `vo_brief_no_blackout_s3` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A flare shows the street; so does a burning wreck.", a quiet room |
| `vo_brief_sp_convoy_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Iraq, 1991.", a quiet room |
| `vo_brief_sp_convoy_s1` | voice | 10 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A supply column (four trucks, an armed Humvee at each end) has to get down the highway from east to west, past the town.", a quiet room |
| `vo_brief_sp_convoy_s2` | voice | 5.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "It will not stop: halting in an ambush is how a column dies.", a quiet room |
| `vo_brief_sp_convoy_s3` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Technicals and RPG teams are out in the dunes.", a quiet room |
| `vo_brief_sp_convoy_s4` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Stay with it and kill what comes for it.", a quiet room |
| `vo_brief_sp_convoy_s5` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Two trucks must get through.", a quiet room |
| `vo_brief_sp_rescue_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Mogadishu, 1993.", a quiet room |
| `vo_brief_sp_rescue_s1` | voice | 9.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Four aid workers and the three UN soldiers guarding them are pinned down at the market crossroads, and the militia are closing in.", a quiet room |
| `vo_brief_sp_rescue_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Fight your way to them first; then the rescue column (two armed Humvees and a truck) comes in from the airfield.", a quiet room |
| `vo_brief_sp_rescue_s3` | voice | 6.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Keep the road open, cover them while they climb aboard, and see the truck home.", a quiet room |
| `vo_brief_sp_rescue_s4` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "At least four must come out alive.", a quiet room |
| `vo_brief_sp_refinery_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Iraq, 1991.", a quiet room |
| `vo_brief_sp_refinery_s1` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The enemy holds the oil refinery north-west of the town: tanks and BMPs among the storage tanks, technicals and infantry.", a quiet room |
| `vo_brief_sp_refinery_s2` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The engineers need it working.", a quiet room |
| `vo_brief_sp_refinery_s3` | voice | 8 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Take it, but mind your fire: if three of the six storage tanks go up, the whole place burns.", a quiet room |
| `vo_brief_sp_refinery_s4` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Then hold it, because they will want it back.", a quiet room |
| `vo_brief_sp_patrol_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Kosovo, 1999.", a quiet room |
| `vo_brief_sp_patrol_s1` | voice | 9 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A KFOR foot patrol of eight is walking from the checkpoint up the valley road to the village square, showing the flag.", a quiet room |
| `vo_brief_sp_patrol_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Your tank is their overwatch: stay back, watch the slopes and the houses, and kill whatever opens up on them.", a quiet room |
| `vo_brief_sp_patrol_s3` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The people in the village are not the enemy.", a quiet room |
| `vo_brief_sp_patrol_s4` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "At least four of the patrol must reach the square.", a quiet room |
| `vo_brief_sp_dustoff_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Iraq, 1991.", a quiet room |
| `vo_brief_sp_dustoff_s1` | voice | 6 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "SABRE 4 ran onto a mine out in the open desert and is burning.", a quiet room |
| `vo_brief_sp_dustoff_s2` | voice | 7 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Its crew got out, three of them badly hurt, and the enemy has seen the smoke.", a quiet room |
| `vo_brief_sp_dustoff_s3` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "A medevac helicopter is on its way.", a quiet room |
| `vo_brief_sp_dustoff_s4` | voice | 13 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Get to them, hold the ground round the wreck till it comes, then keep the landing zone clear while it sets down, its medics bring the wounded aboard, and it lifts off.", a quiet room |
| `vo_brief_sp_dustoff_s5` | voice | 4.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "At least two of the wounded must be flown out.", a quiet room |
| `vo_brief_ua_belt_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Southern Ukraine, summer 2023.", a quiet room |
| `vo_brief_ua_belt_s1` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Your Ukrainian Abrams platoon leads the assault.", a quiet room |
| `vo_brief_ua_belt_s2` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The engineers have cleared one lane up the road through the mine belt, and the fields either side are sown thick.", a quiet room |
| `vo_brief_ua_belt_s3` | voice | 8.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Stay in the lane, break the strongpoint at the crossroads, then take the village and hold it against the counterattack.", a quiet room |
| `vo_brief_ua_treeline_when` | voice | 2 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "Eastern Ukraine, winter 2024.", a quiet room |
| `vo_brief_ua_treeline_s1` | voice | 10 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The village at the edge of the forest is the last before the town, and the few people left in it would not leave.", a quiet room |
| `vo_brief_ua_treeline_s2` | voice | 7 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Wave after wave of armour and infantry will come down the valley road out of the north.", a quiet room |
| `vo_brief_ua_treeline_s3` | voice | 4 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Hold the tree line; nothing gets into the village.", a quiet room |
| `vo_brief_nato_border_when` | voice | 2.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style, setting the scene, slowly: "NATO's eastern flank, a what-if.", a quiet room |
| `vo_brief_nato_border_s1` | voice | 7 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The war has spilled over the border, and a column is coming for the river bridge.", a quiet room |
| `vo_brief_nato_border_s2` | voice | 3 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Refugees are still crossing it, westward.", a quiet room |
| `vo_brief_nato_border_s3` | voice | 11.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "Your US platoon and an allied infantry section hold the west bank until the brigade comes up: let the refugees over, and let nothing with a gun across.", a quiet room |
| `vo_brief_nato_border_s4` | voice | 3.5 s | placeholder | male narrator, a seasoned US Army officer giving a mission briefing over pictures of the ground, calm, low and measured, serious, documentary style: "The guns (ARTY) and the Apaches are yours.", a quiet room |
