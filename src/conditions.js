// The weather and the hour a battle can be fought in, as the menu offers them: [key, label, note].
// 'briefed' is each mission's own.

export const CONDITIONS = [
  ['briefed', 'AS BRIEFED', 'Each mission\'s own weather and light.'],
  ['clear', 'CLEAR', 'A clear day, whatever the briefing said.'],
  ['duststorm', 'DUST STORM', 'The wind up and dust blowing: you see half as far, and so do they.'],
  ['sandstorm', 'SANDSTORM', 'A wall of sand: a few hundred metres at best. Use the thermal sight.'],
  ['mist', 'MIST', 'A light morning haze, with banks of mist lying in the low ground: you see well on the ridges, less in the valleys.'],
  ['fog', 'FOG', 'Thick fog: they loom out of it at close range. Use the thermal sight.'],
  ['densefog', 'DENSE FOG', 'Visibility a few tens of metres, banks piled in the hollows: they are on you before you see them. Use the thermal sight.'],
  ['freezingfog', 'FREEZING FOG', 'Fog that freezes to rime on everything: a white-grey world, cold, and under a hundred metres of view.'],
  ['rain', 'RAIN', 'A wet grey day: the ground turns to mud and the tracks bog down; they see you a little less well.'],
  ['drizzle', 'DRIZZLE', 'A fine, slow mist of rain: damp, a little hazy, and quiet.'],
  ['downpour', 'DOWNPOUR', 'Heavy driving rain in long streaks: mud, a loud hull, and half the view.'],
  ['sleet', 'SLEET', 'Rain and wet snow together, lying as slush: slippery, and you see a little less.'],
  ['freezingrain', 'FREEZING RAIN', 'Rain that freezes where it lands: every surface glazed with ice, and the going very slippery.'],
  ['hail', 'HAIL', 'Stones of ice among the rain, white on the ground: dark cloud and a hammering on the hull.'],
  ['thunderstorm', 'THUNDERSTORM', 'Black cloud and lashing rain, lightning and thunder. The flashes show everything for an instant.'],
  ['snow', 'SNOW', 'Snow falling and lying: white ground, slippery going, and your tracks show dark behind you.'],
  ['flurries', 'FLURRIES', 'A few big flakes drifting down, nothing lying: you can see well.'],
  ['wetsnow', 'HEAVY WET SNOW', 'Big flakes falling fast and sticking: slush underfoot, and a third of the view.'],
  ['blizzard', 'BLIZZARD', 'Driving snow and a hundred metres of view. Use the thermal sight.'],
  ['night', 'NIGHT', 'Moonlight and gun flashes. Your thermal sight sees as by day; theirs is far worse, until you fire.'],
];

export const TIMES = [
  ['briefed', 'AS BRIEFED', 'Each mission at an hour that suits it, different every time: night raids in the small hours, dusk missions an hour before sunset, the rest any time from first light to late afternoon. The clock runs: an hour passes every four minutes.'],
  ['dawn', 'DAWN', 'Starting in the dark before sunrise: the sky pales, the sun comes up red and the shadows run long.'],
  ['morning', 'MORNING', 'A couple of hours after sunrise: low, raking light and long shadows.'],
  ['noon', 'NOON', 'The sun high overhead: hard light and short shadows.'],
  ['afternoon', 'AFTERNOON', 'Late afternoon, running on into sunset and dusk if the fight goes on.'],
  ['dusk', 'DUSK', 'An hour before sunset: the light going gold and red, then dark. Use the thermal sight.'],
  ['night', 'NIGHT', 'Starting late in the evening, dark until the small hours.'],
];
