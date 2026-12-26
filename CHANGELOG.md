# Changelog

## 0.154.1
**Riflemen and machine gunners no longer shoot through houses.** Like the RPG gunners before the
last update, soldiers on foot could pick a target behind a building and empty their magazines
into the wall in front of them.
- Soldiers on both sides now pick only targets with no house or brick wall in the way.
- If a target moves behind a building, a soldier stops shooting at it and looks for another.
- A man crouched behind a low wall still counts as having a view over it, because he comes up
  over it to fire. A man at a window or on a roof still fires out of his own building.

## 0.154.0
**Enemy RPG gunners now fight like real RPG-7 gunners.** Until now they aimed at where a vehicle
was rather than where it was going, so they almost never hit anything moving, and their rockets
flew wild and never ran out.
- **The rocket.** It leaves the launcher slowly, then its motor kicks in a few metres out and drives
  it to nearly 300 m/s: 300 m takes about 1.2 seconds. A rocket that misses blows itself up in the
  air some 900 m out.
- **Aim by eye.** The gunner guesses the range with his sight's scale, so he's off by tens of
  metres at 300 m. He leads a moving vehicle by eye, often half too much or too little, so a tank
  on the move at 300 m is hard for him to hit. His hold is shakier under fire, when wounded, and
  at night. On Normal he hits a tank standing broadside about two shots in three at 150 m and
  about half the time at 300 m.
- **Wind.** The rocket's fins turn it into a crosswind. A gunner allows for some of that, but in a
  strong wind his rockets still go astray.
- **A few rockets each.** A gunner carries two to four. Each reload takes 6 to 9 seconds, and he
  lays the launcher down when he runs out. A man who picks up a dead gunner's launcher gets
  whatever rockets he had left.
- **No more rockets into walls.** Gunners no longer fire through houses and walls at a tank they
  can't hit. A gunner with a building in the way holds his fire and looks for a clear spot close
  by, or keeps moving round with his squad.

## 0.153.0
**The enemy's T-72s now fight with a T-72's gun.** Until now they loaded in a fixed time, with an
endless supply of whatever round suited the target, and fired soon after spotting you.
- **The autoloader and what it carries.** A 22-round carousel of armour-piercing darts and high
  explosive, loaded in 7 to 9 seconds. It takes a few seconds more when the carousel has to turn
  round to the other kind. The round in the breech is the one fired, so a T-72 loaded with HE for
  a truck fires HE at you if you turn up first. Once the carousel is empty, the crew loads from
  the hull racks by hand, at 20 to 30 seconds a round.
- **Slower to fire first.** A T-72 crew takes 5 to 10 seconds from spotting you to its first
  round on Normal, a little less on Hard and Veteran. That's longer than your crew needs.
- **A laser rangefinder, but a lead by eye.** Its gunner gets the range right, but on a tank
  crossing his sight he guesses the lead from his reticle, so a crossing tank is much harder to
  hit. That's worse with the slower HE round. His lay is good halted, poor on the move, and worse
  at night through his infrared sight. His first round at you is his worst, and he lays each
  after it closer.

## 0.152.0
**The BMPs' 30 mm cannons now work like the real BMP-2's.** They used to fire one kind of round
in fixed five-round bursts, aimed as precisely as a tank's gun with its laser rangefinder.
- **Two belts on a dual feed.** Armour-piercing for vehicles (160 rounds) and high explosive for
  men and trucks (340 rounds). Switching the feed takes the gunner a moment. A BMP that has used
  up its rounds has only its missiles left.
- **Short, slow bursts at armour.** Against armour the gunner fires 2 to 5 rounds at about 300 a
  minute. Against men and soft vehicles close in, he fires longer bursts at about 550 a minute.
- **He guesses the range.** The BMP-2's sight has a range scale but no laser rangefinder. His
  first burst at a target often falls short or goes over, more so far off and at night. He
  corrects from where the tracer went, so each burst lands closer. Sitting still in his sight
  gets more dangerous by the burst.
- **Steady halted, poor on the move.** Its old stabilizer keeps the sight on you while the BMP
  sits still, but it's a poor shot on the move.
- **No cannon while it flies a missile.** The same gunner guides the missiles, so the cannon is
  quiet until the missile is home.

## 0.151.1
**The Hind's chin gun has its real sound.** Five recordings of the Gatling's ripping buzz replace
the synthesized placeholder, one picked at random for each burst. Each one is cut, with a quick
fade, when the burst ends, so a short burst sounds short. Every sound in the game now has a
recording.

## 0.151.0
**The technicals' guns now fire the way a man in a pickup's bed fires them.** They used to put
nearly every round of a 12-round burst on target, every couple of seconds, without end.
- **Short bursts, then a belt change.** The DShK fires 4 to 12 rounds at a time from a 50-round
  belt. The twin ZU-23 fires short bursts, now at its real rate of about 2,000 rounds a minute,
  from a 50-round box per barrel. When the belt or boxes run dry, the gunner spends 12 to 30
  seconds reloading, stood up in the open. That's your moment.
- **Off the mark at first.** Each burst starts wide: more at range, on lower difficulty, and much
  more when the truck is moving and its bed is pitching under him. He walks the tracer on, but a
  DShK climbs as it fires. The gun also shakes on its mount, so the rounds spread.
- **The gunner is exposed.** A hit on the truck can kill or wound the man on the gun. The gun goes
  quiet until another man climbs up, and after two replacements there's no one left to man it.
  Your coax and the .50 count for something against a technical now, even if the truck still runs.

## 0.150.0
**The Hind's gun is now what the Mi-24 really carried: a four-barrel Gatling in a chin turret.**
It used to be a slow single gun fixed to the nose, firing 9 rounds a second only when the pilot
pointed the helicopter at you.
- **A YakB-12.7 Gatling.** It fires about 4,000 rounds a minute in short ripping bursts, with
  1,470 rounds aboard. The gun was known to jam if held on too long, so the gunner fires half a
  second to a second and a half at a time. Now and then it jams anyway and stays silent a while.
- **In a turret, worked by the gunner.** It swings 60° either side of the nose, from 20° up to
  40° down, so a Hind can fire at you while it dives, breaks away or circles, not only head on.
  You can see the turret and barrels turn. The turret takes a moment to swing round, so it
  trails a fast-moving target.
- **The gunner walks his fire onto you.** Each burst starts off the mark, worse the farther off,
  the faster the Hind is flying and on lower difficulty. He walks the tracer onto the target over
  the next half second, and his next burst at the same target starts closer.
- **He picks targets the gun is good for.** Men in the open first, then light vehicles, out to
  about 1,300 m. Tanks only inside about 850 m, to make the crew button up.
- **A new sound** for the gun, a fast mechanical buzz. It's a synthesized placeholder for now;
  its recording prompt is in docs/SOUNDS.md.

## 0.149.1
**The Hinds' rockets now land the way a real rocket salvo does.** Each rocket used to scatter on
its own in a wide circle, as if fired from a shotgun.
- **One aim for the salvo.** The pilot aims a salvo by pointing the helicopter, so all its rockets
  share one aiming error. That error grows with range, with his speed, and on lower difficulty.
  His next salvo at the same target is better.
- **A long, narrow strip.** A salvo walks from short to long during the ripple, and each rocket
  strays a little on its own, more in range than to the side. The rockets land as a strip along
  the line of fire, a few metres wide and up to a hundred long. Driving across a Hind's line of
  fire takes you out of the strip faster than driving toward or away from it.
- **The sight is accounted for.** Rockets fired in a fast dive used to go long, because the
  helicopter's own speed was added to them and the aiming ignored it. The Hind's sight now allows
  for its speed, the rocket's drop and its slowing in the air.

## 0.149.0
**The Hind's missile is guided now.** The Hind's AT-6 Spiral used to fly straight at where the
gunner aimed when he fired it. Now he flies it in, as the BMPs' missiles are flown: he keeps
your tank in his sight and the missile follows, so driving off after launch won't shake it.
- **The Hind stays up while it flies.** A Hind that fires from a hover stays in view until the
  missile hits or goes wide, then drops back behind cover. That's several seconds hanging in
  your sight at 1.5 to 2 km: shoot back.
- **How to beat it:** break the gunner's line of sight (behind a crest or a house, or under
  smoke), get his nose off you (his sight looks forward only), or hit the Hind. Any of those
  and the missile goes wide, and you hear "MISSILE WENT WIDE!"
- **Your wingmen** pop smoke toward a Hind that fires one at them, and turn their guns on it.
- **Guided missiles wander a little.** Each gunner holds his cross on the target only so well,
  less well the farther off it is. The hand-flown Sagger is the worst, and the difficulty
  scales it.

## 0.148.0
**The enemy's aim now depends on the difficulty, and it's worse on Normal.** Until now the
difficulty only changed how much damage you take and how fast your loader works. The enemy's
gunners were as sharp on Normal as on Hard: a tank of theirs inside a kilometre hit with nearly
every first round, and leading a moving tank was no trouble for them.
- **Difficulty sets their aim.** Hard keeps the old aim. Normal misses a good deal more, Easy
  more still, Veteran less. It covers their tank and cannon gunners, RPGs, rifles, the Hinds'
  rockets and missiles, and how steadily the BMPs' missiles are flown.
- **First round, then the next one closer.** A gunner's first round at you is his worst. He
  watches where it goes and lays the next one closer, so the longer you sit in one gunner's
  sight, the surer he gets. On Normal at a kilometre, his first round hits about two times in
  five, his third nearly always. Move, or kill him first.
- **Moving targets are harder to hit.** The enemy's lead on a tank crossing his sight is now a
  guess, so driving across his line of fire makes you much harder to hit, on any difficulty.

## 0.147.0
**BMPs fire guided anti-tank missiles.** Like the real ones, the enemy's fighting vehicles now
carry four wire-guided missiles: the BMP-2's AT-5 Spandrel in Afghanistan, the BMP-1's AT-3 Sagger
elsewhere.
- Against a tank out past its cannon's reach (up to about 3 km), a BMP stops and fires a missile.
  It also fires at other vehicles too far off for its cannon. You'll hear "MISSILE LAUNCH! BREAK!"
- **They're slow, and the gunner steers them all the way in.** The BMP stays halted while its
  gunner keeps you in his sight, so you have many seconds to answer. The Sagger wobbles about
  as it's flown by hand. Each missile trails fire and smoke, so you can see it coming.
- **How to beat one:**
  - kill the BMP before the missile arrives;
  - get out of its sight behind a crest or a house;
  - fire smoke between you and the BMP;
  - hit the BMP: its gunner often loses control.

  If the missile goes wide, you'll see "MISSILE WENT WIDE!"
- **Keep your front to them:** neither missile goes through an Abrams' front armour, though the
  hit still hurts. Your side and rear are another matter.
- Your wingmen react too: a wingman with a missile coming at him fires smoke toward the
  launcher and turns his gun on it.

## 0.146.0
**Technicals and fighting vehicles use tactics.** The enemy's tanks already fought like tank
crews; now the rest of their vehicles do too.

Technicals fight the way militias used them against armour:
- **Stand off:** a pickup's sheet steel stops nothing, so a technical keeps out of a tank's easy
  range when it's in sight, and fights from the edge of its own. The ZU-23 stays farthest, the
  recoilless rifle comes closest.
- **Hit and run:** a technical stops to fire for a few seconds (the recoilless rifle for one
  round), then drives off flat out, weaving, to another firing spot. Each move works it a little
  farther round your flank, so a group of them ends up all around you.
- **The gun's on us:** a technical's crew watches your gun. Lay it on them and they swerve hard
  across your line of fire, where your gunner's lead is wrong. Fire fast, or lead them.

Fighting vehicles (BMPs) fight the way they were taught:
- **The troops get out:** short of your tanks, or once it's been hit, a BMP stops and puts out a
  squad of six (one with an RPG, one with a machine gun), who fight on foot as squads now do. Kill
  the BMP before it gets close and you won't have to dig them out.
- **Behind the tanks:** with its own tanks in the fight, a BMP keeps back behind their line and
  fires past them.
- **Shoot, then move:** after a couple of bursts from one place, it backs into a fold in the
  ground or slips to another firing position, as the tanks do.

Also:
- Enemy vehicles now find their way through towns by the streets, instead of driving at the
  houses and getting stuck on the edge of town.
- Enemy vehicles are no longer placed inside walled yards, where they could never drive out.
- In the custom battle, the motor rifles' infantry now ride in their BMPs and get out to fight.

## 0.145.0
**Rooftop gunmen fight smarter.** The gunmen on the roofs no longer stand in one spot bobbing up
and down. Now:
- **Back from the edge:** between shots they keep low and well back from the parapet, where you
  can't see them from the street, and your crew can't pick them out either.
- **Never twice from the same spot:** they crawl up to the edge to fire for a few seconds, then
  pull back, and come up somewhere else next time, farther along or round the corner on the other
  side of the roof. Fire at where you last saw one and the edge is likely empty.
- **Rooftop RPGs wait for the good shot:** an RPG gunner stays hidden until your tank is close,
  where he's firing down on its thin top armour, or it has its back to him. He'll take a worse
  shot only after waiting a long time. He reloads out of sight.
- **Volleys:** the rooftop gunmen of one group are a team, and their RPGs fire together.
- **Heads down:** rounds striking round them send them back from the edge for longer.

Fewer RPGs come at you from the roofs, but the ones that do are better aimed. Keep moving in
town, and watch the rooftops ahead and behind.

## 0.144.0
**Enemy infantry fight as squads.** Gunmen and soldiers on foot now use infantry battle tactics
together, on top of what each man already did (taking cover, firing round corners, going to ground
under fire):
- **Fire and movement:** in a firefight a squad splits in two. Half stays in cover and keeps you
  under fire while the other half rushes forward a pair at a time, in short dashes from cover to
  cover. Then the next pair goes.
- **The machine gun covers:** it never moves with the rushes. It lies behind its gun and keeps
  firing while the others move, and the men covering them come out to shoot more often.
- **Tank hunting from the flank:** against your tank, the RPG team works its way round toward your
  side and rear, closing into RPG range, where your armour is thinner and your gun isn't pointing.
- **RPG volleys:** RPG gunners who can all hit the same vehicle wait a moment for each other and
  fire together.
- **Picking up the launcher:** when an RPG gunner falls, the nearest rifleman runs to him and
  takes it.
- **Breaking off:** a squad that has lost most of its men pulls back to cover farther off. So do
  militia and irregulars who have no RPG left when a tank gets right on top of them.

In the open they still die fast. In a town, watch your flanks.

## 0.143.0
**Hinds fight like gunship crews.** Enemy helicopters now use the attack tactics they were trained
in, instead of flying straight at you and hovering:
- **Nap of the earth:** they fly in and out a few metres off the ground, down the low ground,
  hidden by hills, trees and houses.
- **Pop-up attacks:** a Hind hides behind a ridge a missile's range away. It rises only until it
  can see you, fires a guided missile and guides it in, then drops back. It slides along to another
  spot before it shows itself again, never twice from the same place, and never stays up for more
  than a few seconds.
- **Diving runs:** it climbs from out on your flank, dives in firing rocket salvos and the gun,
  breaks away hard and low, then comes back from a different direction.
- **The wheel:** a pair circles you and they dive in turn, so one is always firing.
- **Pairs:** they fly as a lead and a wingman. The wingman takes its own position off to one
  side, and makes its run while the lead is turning away.
- **Flanks first:** they come at your sides and rear, away from your gun and front armour.
- **When hit:** a Hind breaks hard and drops low. Badly hurt, it runs for cover and lies low for a
  while, then comes back carefully.

Watch the ridgelines, and the thermal sight for the heat of a rotor head rising over cover.

## 0.142.0
**Custom battle.** A new CUSTOM BATTLE at the top of the mission list lets you build your own fight:
- **Location and terrain:** the desert (open desert, the town, the refinery), Mogadishu (the
  airfield road, the city), the Balkans (the valley, the village, the river bridge, the mountain
  pass) or Afghanistan (the valley, the pass).
- **Weather, season and time of day:** any weather from clear to blizzard, any season, dawn to
  night.
- **The battle:** hold the line against waves, attack a dug-in enemy, or a meeting engagement where
  you both advance.
- **The enemy:** a tank army, motor rifles with their infantry, insurgents in technicals with RPG
  teams, armour with Hind gunships, or everything. Choose light to overwhelming strength and 1 to
  5 waves.
- **Difficulty:** easy, normal, hard, or the new VETERAN, where hits hurt more and more of them come.
- **Your side:** fight alone or with up to three wingmen. Choose the support (a recon drone,
  artillery and air), civilians on the ground (watch your fire), minefields, and the crew station
  you start at.

RANDOM rolls up a battle for you. Your choices are kept for next time.

## 0.141.3
**Narration, the best takes.** Three briefing lines now use only their cleanest takes:
"A flare shows the street", the mine-belt line in Southern Ukraine, and the Bosnia convoy's
"Two of our armed Humvees go with it". Takes that were cut off or mumbled are gone.

## 0.141.2
**Narration tidied.** Six re-recorded briefing lines now use only their new takes; the older
ones are gone.

## 0.141.1
**Cleaner narration.** Re-recorded briefing lines replace takes that were cut off or rushed:
"The Hinds are out." (Afghanistan) has three new takes, and six more lines have new takes in
place of a short one each.

## 0.141.0
**The fly-over is narrated.** Every mission's opening fly-over is now told by a narrator: the
place and date over the title card, then the briefing a sentence at a time as the camera flies
over the ground (156 lines, three takes each). The narration loads first when a mission starts,
so it's ready before the fly-over begins. Every voice in the game now has a recording.

## 0.140.3
**Every civilian voice is recorded.** The last eight lines, the quick replies in street
chit-chat, are now spoken (three takes each) by men in Pashto, Dari and Russian and by women
in Ukrainian, Polish, Pashto, Dari and Russian. Only the fly-over narration is still waiting
for its recordings.

## 0.140.2
**The driver speaks up.** When he steers round something in your way, the driver now says
"Going round it" over the intercom in his own voice (five takes), instead of only showing it as
text.

## 0.140.1
**A voice for the fly-over.** Each mission's briefing is now set up to be spoken by a narrator
during the opening fly-over: the place and date over the title card, then each sentence as its
caption comes up. Each caption stays up for as long as its line takes to say. Until the lines
are recorded, the briefing is shown as text, as before. (For recording: 156 narration lines,
with prompts, are in docs/placeholder-voices.csv as vo_brief_….)

## 0.140.0
**The fly-over briefs you.** The opening fly-over now tells you what the mission is about
while it shows you the ground:
- It opens on a title card with the mission's name, and where and when it is set
  ("MOGADISHU, 3 OCTOBER 1993").
- The briefing is then told along the bottom a sentence at a time, typed out as the camera
  flies over the places it talks about.
- An ORDERS box in the corner lists what you've been told to do for the whole flight.
- Each place the camera flies to is named on its marker.
- The flight is long enough to read the briefing in (up to about 45 s), and a tap still skips it.

## 0.139.0
**Soldiers in the replay.** The kill cam now records the people on foot as well as the
vehicles:
- Infantry, RPG teams, machine gunners and civilians within 1.5 km of your tank are recorded,
  up to 120 of them, armed ones first.
- In the replay each one is where they were, facing the way they faced, and running, kneeling,
  aiming or diving for cover as they did.
- Knocked out by an RPG? The replay now plays from the gunner's own eyes, and names him:
  "KILLED BY RPG GUNNER · 150 M".
- Up to three more enemy soldiers get cameras of their own, RPG gunners first.

## 0.138.1
**The replay sees further.** The kill cam now records every vehicle within 3 km of your tank
(it was about 1.7 km). A long-range kill can be replayed from the shooter's sight, and enemies
further out have cameras of their own.

## 0.138.0
**Replay your last moments from any angle.** When your tank is knocked out, the kill cam's
replay now has controls along the bottom:
- **|◀** back to the start, **◀◀** rewind, **▶ / ❚❚** play and pause, and **½×** slow motion.
- **◀ camera ▶** to switch between views:
  - the tank that killed you, and other enemy vehicles nearby, through their sights;
  - your platoon's other tanks;
  - the drone (or the helicopter or spotter plane, if the mission has one; a high view if not);
  - a chase camera behind your own tank;
  - a slow orbit round it.
- The replay now covers the last 20 seconds, not 5.
- The replay starts on its own as before. Touch any control and it's yours: the battle waits
  while you watch, and **DONE** goes on to the next tank or the debrief.

## 0.137.0
**Enemy tanks fight like tankers.** They move a lot more, and use the tactics real tank crews are
taught:
- **Bounding overwatch:** a group of enemy armour in contact moves in two halves. One half
  rolls forward, firing on the move, while the other halts and covers it. Then they swap.
- **Pop-up firing:** after a shot, a tank with a dip in the ground behind it backs down into
  it, front still toward you. It reloads out of sight and comes up again to fire, so your
  return round finds nothing there.
- **Angled armour:** halted to shoot, a tank turns its hull off the line to you, so your round
  meets its front armour at a slant.
- **Weaving:** on the move under fire, or just after being hit, enemy armour zig-zags to throw
  off your lead.
- **Pincers:** with three or more tanks, the flankers swing round both sides of you, not just
  one.

They still shoot and scoot, swing wide for your flank, and pop smoke to back away when badly
hurt, as before.

## 0.136.4
**For the sound makers:** the sheet of voice lines still to record
(`docs/placeholder-voices.csv`) now has a Prompt column with the whole prompt for each line,
ready to paste into ComfyUI. It has the voice, the language, the words and the sound around them.
The nine lines left are the driver's "Going round it." and the amazed "No way!" reply in Pashto,
Dari, Russian, Ukrainian and Polish.

## 0.136.3
**Real birds and animals.** 255 new recordings replace the stand-in sounds:
- Birds: the dawn chorus, blackbird, cuckoo, woodpecker, lark, partridge, doves and pigeons
  (and their startled flapping), sparrows, bulbuls and gulls.
- Farm and street animals: cows, donkeys, goats, sheep and lambs, chickens and the rooster, cats,
  and dogs chasing, snarling and gnawing. Each has their calls, alarms and dying cries.
- Crowds: chanting, jeering, roaring and grieving.
Every sound in the game now has a real recording.

## 0.136.2
**The driver and commander have their voices.** 100 new recordings:
- All 15 of the driver's "no way round, stopping" lines.
- The commander's warnings for telephone poles, street lights, our troops, animals and trains.
  Five takes each.

## 0.136.1
**Civilians speak up in Ukraine and Afghanistan.** 561 new voice recordings for the villagers:
- Their small talk and replies, and angry shouts, in Ukrainian, Russian, Polish, Pashto and
  Dari. They talk about children, cooking, flour and water, the clinic, a sister, the old
  days, prayer.
- Three more takes of each resupply radio call, so they repeat less.

## 0.136.0
**The platoon's tanks drive with care too.** The other tanks of your platoon, and our other
vehicles, now keep clear of the same things your own driver does:
- Telephone poles and street lights, trees, burnt-out cars, tyre stacks, people, our own troops
  and prisoners, animals, and trains.
- They do this even when following a planned route, which only knows about houses, walls and
  barriers.
- Each one swings round what's in the way and gets back on its way.
- If people, animals or a train block the way with no way round, it stops and waits for them to
  move or go by. With anything else in the way and no way round, it pushes on past, as before.

## 0.135.2
**The driver watches out for everything.** When you're on the gun, the driver now also keeps
clear of:
- **Street lights.** The commander calls them: "Street light ahead, mind it!"
- **Burnt-out cars** left in the streets, as well as wrecked vehicles.
- **Animals:** dogs, cats, goats, sheep, cows, donkeys, chickens, deer.
- **Our own troops, and prisoners** who've given up.
- **Trees and tyre stacks.** He steers round these if he can. A tank shrugs off a tree, so if
  there's no way round he just drives on through rather than stopping in the middle of a wood.
- **Trains.** If a train is coming down the line where you're about to cross, he doesn't try to
  beat it. He holds short of the line: "Train coming through. Holding short of the line."
- Each of these has its own stop line when there's no way round, for example: "Animals all over,
  I can't get round them. Stopping." or "Our own guys in the way. Stopping."

## 0.135.1
**The driver minds the telephone poles, and says why he stops.**
- When you're on the gun, the driver now steers round telephone poles too. Snapping one brings
  its live wires down. The commander calls them out: "Telephone pole ahead! Mind the wires!"
- When there's no way round, the driver stops the tank and tells you what's in the way. For
  example: "Poles and wires all round, I can't get past. Stopping.", "Mines ahead, I'm not
  driving into that. Stopping." or "People in the way, I'm not running them down. Stopping."
  Each kind of obstacle has its own line. Give him a new order to move off again.

## 0.135.0
**The driver keeps you out of trouble.** When you're on the gun (or anywhere but the driver's
seat) and the tank is moving on your orders, the driver now watches the way ahead himself.
- If the tank is heading into something that would damage it, he steers round it. That includes
  a house, a wall, a tank barrier, a boulder, a wreck or another vehicle, people, a minefield,
  deep water or a sudden drop.
- He checks both sides for a clear line, trying the way you're already turning first. He leaves
  room for the gun and the turret bustle, and keeps looking while he goes round so he doesn't
  run into something else. Then he gives the steering back to you.
- If there's no way round and it's close, he stops the tank: "Can't get round it. Stopping."
- He doesn't steer away from fords, bridges or rail lines. Those are still yours to judge, and
  the commander still calls them out.
- Two new driver lines: "Going round it." and "Can't get round it. Stopping."

## 0.134.0
**Birdsong.** The everyday birds of each country are heard round the tank by day.
- A dawn chorus at first light, swelling as the sun comes up and fading through the first hour.
- In the Balkans: a blackbird singing, a cuckoo calling across the valley in spring and summer,
  a woodpecker drumming in the woods, and larks high over the open fields.
- In Afghanistan: chukar partridges calling from the rocks, larks, doves and bulbuls.
- In the desert: larks over the sand and doves cooing round the houses.
- Round Mogadishu: doves and bulbuls in the gardens, and gulls crying along the shore.
- In every town and village: sparrows chattering and pigeons cooing on the roofs. A gun or a blast
  near the houses sends the pigeons clattering up off the roofs.
- The birds go quiet after gunfire close by and only slowly start again. There are none at night,
  in the rain or a gale, and fewer in winter.
- Twelve new sounds, with placeholders until recordings are added.

## 0.133.1
**Headlight beams the right way round.**
- At night the beams of the trucks' and cars' headlights were back to front: wide at the lamp and
  narrowing to a point down the road. They now start at the lamp and widen as they reach ahead.

## 0.133.0
**Cats, and crowds that sound like crowds.**
- Street cats now prowl round the houses of every town and village (more in Somalia's streets):
  tabby, ginger or black, tails held high. They slip away from the tank, and a cat that meets a
  dog hisses and spits and is gone.
- Cats miaow now and then, a kitten mews close to, and at night the toms yowl at each other.
- Crowds: a roar goes up as a mob gathers round the tank. A big mob takes up a chant. When a
  stone or a bottle bangs off the armour, they whoop and jeer.
- If a civilian is killed in front of others, a moment later comes the wailing and the
  shouting.
- Nine new sounds, with stand-ins until real recordings are added; they're listed in
  docs/placeholder-sounds.csv.

## 0.132.1
**Real voices for the helicopter resupply.**
- The radio calls of a resupply drop are recorded: your commander asking for ammunition, the
  Chinook pilot's ETA and final approach, the call to stay clear and the release, a wave-off when
  there's no safe place to drop, and the crew calling the load stowed.
- Five takes of each of the 13 calls, 65 recordings in all.

## 0.132.0
**Chickens, and dogs with more to say.**
- Chickens now peck about the yards of every village, a rooster with each flock. They scatter
  squawking and flapping when anything comes near, give a worried tuk-tuk-tuk when they spot the
  tank, and settle again soon after. Hens cluck, now and then one sings over an egg, and the
  roosters crow (you hear them from well off). At night they roost and keep quiet.
- Dogs gnaw at a body when they're left alone with it, and snarl and snap when two share one.
  A dog that isn't frightened chases a passing vehicle, barking madly. A dog that is hit cries out
  and whimpers.
- When a herd or flock spots the tank, one of them gives the warning instead of every one.
- Ten new sounds, with stand-ins until real recordings are added; they're listed in
  docs/placeholder-sounds.csv.

## 0.131.0
**Donkeys, and cattle with more to say.**
- Donkeys now graze round every village: a couple in each in Afghanistan and Somalia, fewer in the
  desert and the Balkans. They're grey, brown or nearly black, with long ears and a pale muzzle.
  A donkey doesn't bolt far: it trots off a short way and turns to look.
- Donkeys bray (you hear it from a long way off), grunt and snort as they graze, snort when a tank
  comes into view, bray in panic as they run, and cry out if hit.
- Cows low softly to themselves, chew loudly when you're close, and a calf bawls now and then.
  They snort at an approaching tank, bellow as the herd breaks into a run, and cry out if hit.
- Eleven new sounds, with stand-ins until real recordings are added; they're listed in
  docs/placeholder-sounds.csv.

## 0.130.0
**Goats and sheep have more to say.**
- A kid or a lamb cries for its mother now and then, and from further off a flock of sheep
  baas all at once.
- When a tank comes into view a goat snorts its alarm, and a ewe stamps her foot and stares.
- When the herd bolts, the goats scream and the sheep run bleating in a rush of small hooves.
- A goat or sheep that is hit cries out as it falls.
- Nine new sounds, with stand-ins until real recordings are added; they're listed in
  docs/placeholder-sounds.csv.

## 0.129.2
**Real recordings for the horses and camels.**
- Horses: the neigh, the soft nicker, the snort and blow, the jingle of harness, the scream of a
  frightened horse, and a dying one.
- Camels: the grumble, chewing the cud, the snort, the bellow when alarmed, and the drum of a
  running camel.
- Five takes of each, 55 recordings in all.

## 0.129.1
**Real voices for the Ukraine · NATO campaign's radio.**
- The Ukrainian commander's calls in Through the Belt and The Tree Line are recorded: through the
  belt, the crossroads, the counterattack, and the waves coming down the valley.
- So is the American officer at The Border Bridge: the column on the east road, the second
  echelon, the main body, and the brigade coming up.
- Five takes or more of each, 56 recordings in all.

## 0.129.0
**Russian-speaking villagers in eastern Ukraine.**
- In The Tree Line, nearly half the villagers now speak Russian, as many do at home in the east;
  the rest speak Ukrainian. They shout, pray, call their children in and chat in the street in
  Russian, and in a conversation each answers in their own language.
- 39 new Russian lines to record are in docs/placeholder-voices.csv, with what each means. Until
  they're recorded, those villagers scream and cry without words.

## 0.128.0
**Your platoon talks, and the thermal sight sees through fog.**
- The platoon net is recorded: all 16 call signs and every report, order and acknowledgement, in
  four voices, five takes or more of each (1,230 recordings). Each mission's radio lines load
  first, so the platoon is on the air from the start.
- The thermal sight now sees hot targets through fog, mist and haze. Tanks, vehicles, people
  and animals show well past where the cold ground fades out, dimmer the further away they are;
  only thick fog cuts them down. In fog, a tank a kilometre off was invisible in the sight
  before; now it shows.

## 0.127.0
**People leave a house that's shot at through its doors and windows, and new languages.**
- When a house is shot at or catches fire, the people inside come running out of its door, from
  inside the house, instead of appearing beside it. If the door faces the guns, is blocked, or the
  house is burning or falling in, some climb out of a back window instead. From upstairs they
  jump, land in a heap, and may hurt a leg.
- People coming home and going out also use the house's real door.
- The village at the NATO border now speaks Polish, and the refugees crossing the bridge speak
  Ukrainian.
- Afghanistan's villagers now speak Dari, and Pashto in the Pashtun valleys (The Supply Road,
  Operation Magistral), instead of Iraqi Arabic. Their chat is about the buzkashi, a sick donkey,
  money from a cousin in Peshawar and the Shurawi on the road.
- 117 new lines to record are in docs/placeholder-voices.csv. Until they're recorded, people
  shout, scream and cry without words.

## 0.126.0
**Your platoon has call signs, and a new radio net to use them.**
- Each mission gives the platoon one of 16 call signs: Sabre, Warhorse, Bulldog, Comanche,
  Outlaw, Viper, Ironhorse, Mustang, Reaper, Gunslinger, Spartan, Blackjack, Dragoon, Hammer,
  Nomad or Raider. Tanks are named by it ("BULLDOG 3"), and the crews use it on the radio.
- Your wingmen report in their own voices: contacts with the target type and where it is (direct
  front, left flank, rear...), engaging, kills, taking hits but still fighting, rolling over,
  bailing out, and a tank lost.
- Your orders go out on the net (formations, halt, move out, weapons free or tight, speed,
  bounding overwatch) and each wingman acknowledges by call sign.
- Radio calls queue up and wait their turn instead of talking over each other.
- New script for the voice actors: docs/platoon-radio.csv, 242 lines sorted by speaker. Until
  they are recorded, the old recordings and the on-screen text fill in.

## 0.125.1
**Real recordings for 29 more sounds, five takes each.**
- Resupply: the Chinook's rotors, the cargo hook taking the weight and letting go, the pallet
  landing, crates cracked open and their latches flipped, rounds pulled from their tubes with a
  grunt, empties tossed on the pile, boots on the hull, the bustle door opening and slamming, each
  round sliding into the rack and its latch clicking, and the hatch closing behind the crew.
- Crows: the flock calling overhead, the alarm as they burst up, squabbling and pecking.
- Vultures: landing, grunting, fighting at a carcass, heavy take-offs, and the whoosh of one
  gliding low past.
- Night: bats fluttering and squeaking, the tawny owl's hoot, the eagle owl's call and the barn
  owl's screech.

## 0.125.0
**Horses and camels have voices.**
- The horses pulling carts and wagons through the villages whinny across the fields now and then.
  Stand close to one and you'll hear it nicker, blow through its lips and shake its harness.
- Gunfire, a shell landing nearby or a tank grinding past close sends them into a panic: a shrill
  scream and a jangle of harness. A horse whose cart is shot up gives a last cry.
- Camels grumble and gurgle as they graze, and close to you can hear one chewing its cud. A camel
  that spots an engine snorts; when the herd takes fright it bellows, and they run off on soft
  padded feet instead of hooves. Some camels now wear a low-pitched bell.
- All of these are stand-in sounds for now, listed in the sound sheet for recording.

## 0.124.0
**Crows and vultures you can hear, and the sound of loading the resupply.**
- Crows over the dead in the hills now caw back and forth while they circle, burst up in a
  volley of alarm calls when something scares them, squabble with each other on the ground, and
  you can hear them pecking if you're close.
- Vultures in the desert circle in silence as real ones do, but land with a whoosh and a thump,
  grunt and hiss as they feed, fight noisily over a place at the body, labour up with heavy
  wingbeats when scared, and rush softly past if one glides low over you.
- Resupply: the pallet lands with a thud of crates; the crew flip the crate latches, pull each
  round out of its packing tube with a grunt, toss the empties on a pile, clamber up the hull,
  and the turret's ammunition door swings open, each round clicks into the rack, and the door
  slams shut behind the last one.
- All of these are stand-in sounds for now, listed in the sound sheet for recording.

## 0.123.0
**Resupply by air.**
- New **RESUP** button (commander, or the U key): call HAULER 2-6, a CH-47 Chinook, for a load
  of main gun rounds. It flies in low from behind your lines, slows to a hover over open ground
  behind the tank, lowers a pallet of ammunition crates on four strops in a storm of rotor wash,
  lets it go and heads home.
- Then your crew do the work. The loader and the gunner climb down, run to the pallet, crack the
  crates open and carry the rounds back three or four at a time, handing them up into the turret
  bustle one by one until the racks are full. The machine guns are topped up last.
- While they're out nobody can load the main gun, so pick a quiet moment. Drive off and they
  drop everything and climb back aboard with whatever they've stowed.
- The loader warns you when main gun rounds run low. HAULER needs a couple of minutes to turn
  round between deliveries, and the button shows how long.
- New radio and crew lines for all of it (shown on screen until they're recorded), and new
  stand-in sounds for the Chinook, the cargo hook, the crates and the rounds going into the rack.
- The **minimap** now sits to the right of the joystick instead of above it (a little smaller on
  narrow screens, lifted clear of the driver buttons).
- The **SMOKE**, **SCREEN** and **FLARE** buttons no longer overlap the other commander buttons:
  they each have their own place now, and SMOKE slims down on short screens to fit under THERMAL.

## 0.122.1
**Real recordings for 58 more sounds, five takes each.**
- Wildlife: crickets, cicadas, meadow insects and bugs buzzing past, frogs and the plop of one
  jumping in, the buzzard's mew, the eagle's and falcon's cries, the kite's call and a raptor's
  stoop, birds' alarm calls, snakes hissing and slithering, the viper's rasp, lizards hissing and
  scurrying, geckos, scorpions, a boar's squeal, and dogs growling, whining, howling and running
  in a pack.
- Footsteps on sand, dirt, gravel, mud, snow, water, hard ground and floors, a crawl through
  the brush and the rattle of kit.
- Tracks: heavy and light, crawling, fast, pivoting, skidding, slack and loose, on soft and
  hard ground.
- Horses, hooves and herds, cart creaks, livestock bells, bicycle chains and freewheels.
- The A-10 (cruising and at full power), the F-117, the recon drone and the spotter plane.
- Bats and owls still use stand-in sounds until they're recorded.

## 0.122.0
**A new scene behind the menu every 15 to 20 seconds.**
- The menu backdrop now plays a run of short scenes of the Abrams at work, fading from one to
  the next: a patrol at noon, a column of three rolling out at dawn, a gunnery shoot, overwatch
  on high ground at dusk, a night prowl lit up by its own main gun, a charge through a dust
  storm, and a high crane shot over the morning mist.
- Each scene has its own camera, hour and weather, and the tank is in a different spot each time.
- Once you've fought in another country, it joins the run too: rain over the Balkan hills, snow
  in the Afghan mountains.

## 0.121.0
**Bats and owls.**
- **Bats** come out on warm, dry, still nights in every country. They flit and jink round the
  tank hunting insects, and now and then one swerves close past you with a soft flutter of wings
  and a thin squeak. They stay in when it's cold, wet, snowing or blowing a gale, and go at dawn.
- **Owls** call from the dark at night: a tawny owl hooting over the Balkan woods, an eagle owl
  booming from the rocks of Afghanistan and the desert, and a barn owl shrieking over Mogadishu.
  Gunfire close by silences them for about a minute.

## 0.120.0
**Lizards and scorpions.**
- **Lizards** bask on the warm ground by day: a green lizard in the Balkans, a rock agama in the
  Afghan hills, a big spiny-tailed lizard in the desert, and a red-headed agama round Mogadishu.
  The agamas bob their heads in push-ups. Step close or drive near and they skitter off in quick
  spurts. The desert lizard hisses and lashes its tail first if you corner it.
- **Geckos** chirp from the walls of the towns and villages on warm nights.
- **Scorpions** come out on the sand and stones after dark (a few by day) in the desert,
  Afghanistan and Somalia. Come too close on foot and one raises its sting, spreads its claws
  and rasps, then scuttles away.
- They're small, so you mostly hear them close by, out of the hatch or on foot. A tank that runs
  over one crushes it. None in the cold or the rain.

## 0.119.0
**Frogs and snakes.**
- **Frogs** croak along the Balkan river, its lakes and streams: a full chorus on warm nights, a
  few by day, and more when it rains. Get nearer the water and you hear them louder. Drive down to
  the bank and they fall silent, with a plop or two as they jump in, then slowly start up again.
  Gunfire hushes them too. None in the cold or the snow.
- **Snakes** lie basking in the open ground in warm weather: an adder in the Balkan grass, a cobra
  in the Afghan hills, a saw-scaled viper in the desert, a puff adder in the scrub round Mogadishu.
  Come close and they hiss a warning (the cobra rears with its hood spread; the viper rasps its
  coils), then slither off into cover. A tank that runs one over crushes it. They stay in out of
  the rain and the cold, and come out at night only when it's hot.

## 0.118.1
**A smoother opening flyover.** The bird's-eye shot before each mission is now one continuous
flight, as if the camera flies from the objective back to your tank:
- It opens just beyond the objective, looking across it toward home, then flies back over
  everything else worth seeing on the way.
- It swings round your tank, coming down, and settles behind the commander's hatch and into his
  sight.
- It's a single curve flown at a speed that builds and eases off gently, so there are no stops,
  surges or sudden turns between sights. The view turns with the flight, and the camera banks
  gently into its turns.
- It rises over hills and rooftops in good time instead of popping up, and a slow frame no longer
  makes it lurch.

## 0.118.0
**Birds of prey and insects.**
- **Birds of prey** soar over open country by day: a pair of buzzards over the Balkan hills,
  golden eagles high over the Afghan mountains, a falcon over the desert, and a black kite over
  Mogadishu. Each circles high and calls now and then. Every so often one folds its wings and
  stoops at something on the ground with a rush of air, then beats its way back up. Gunfire or a
  blast nearby sends it climbing away, calling in alarm. There are none at night or in rain, snow
  or a storm, and they leave at dusk.
- **Insects**: crickets on warm nights, cicadas in the heat, and grasshoppers and bees humming
  over the fields by day. Now and then a bug drones past when you're out of the hatch. They fall
  silent in the cold, the snow, the rain or a gale. Gunfire close by hushes them, and they only
  slowly start up again. From inside the tank you can barely hear them.

## 0.117.0
**Animal sounds.** The dogs and the other animals have more to say:
- **Dogs** growl over their food at anyone who comes close, whine when they're frightened, and
  howl at night, which carries further than a bark. When two of a pack bark at once, the whole
  pack goes off together, then falls quiet for a while.
- **Herds** drum away when they run, light and quick for deer and goats, heavy for cattle and
  camels.
- **Bells**: some of the goats, sheep and cows wear bells. They clank now and then as they graze,
  quicken as the animals walk on, and jangle when they run.
- **Boar** squeal when they're hit.
- **Birds** chatter in alarm as a flock bursts out of the trees.

## 0.116.0
**Footsteps.** Soldiers and civilians near you can be heard walking and running, every step
sounding like the ground under it:
- A hard slap on roads and concrete, a scuff on dirt, a soft crunch in sand, and gravel shifting
  on rocky ground.
- Mud squelching and sucking, snow squeaking, splashes through the stream.
- A hollow knock on floors indoors and on the rooftops.

Running is louder than walking. Soldiers in boots are louder than townsfolk, and children's steps
are lighter. A running soldier's kit rattles now and then, and a man crawling on his belly rustles
and scrapes. You hear footsteps within about 30 m, or 12 m from inside the tank. A crowd running
past can't drown out everything else.

## 0.115.1
- **Bicycles** can be heard now: the chain whirring as they're pedalled, and the freewheel
  ticking as they coast, faster the quicker they go. A parked bike is silent.
- **Inside the tank, the outside is quieter.** Explosions, gunfire, impacts, animals and
  everything else outside used to be muffled inside the hull but just as loud. They're now
  quieter too, as engines and voices already were. A round striking your own armour still rings
  loud inside. The wind from driving fast or snow is also quieter inside now.

## 0.115.0
**Hooves, creaking carts and the drone overhead.**
- **Horse carts and wagons** now sound like what they are: hooves clip-clopping as they go, a
  standing horse snorting and stamping with its harness jingling, a snort as it starts off, and
  the old wooden wheels creaking and rattling. The creak gets quicker as the cart speeds up.
- **The recon overhead** can be heard now:
  - HQ's drone buzzes faintly overhead.
  - The scout helicopter whines like a lighter Apache.
  - The spotter plane drones far above.

## 0.114.0
**Hear the tracks.** Your tank's tracks now sound like what they're doing:
- **Speed**: a slow creak and clank at a crawl, a steady clatter at a cruise, a roar and whir at
  full speed.
- **Ground**: steel ringing on roads, rock and hard-packed dirt; a muffled crunch and hiss in
  sand, mud and snow.
- **Pivot turns**: turning on the spot, the tracks scrub sideways with a grinding squeal.
- **A damaged track** slaps and drags as you limp along, until the crew gets it back on.
- **Moving off** after a stop, the slack runs out with a clunk. **Braking hard** from speed, the
  tracks lock and grind.

Other tracked vehicles now have tracks you can hear too: allied Abrams and enemy T-72s (heavy
clanking), BMPs (a lighter, quicker rattle) and the bridge layer. Their tracks get louder with
speed and as they turn.

The bridge layer also gets an engine of its own at last, a deep diesel, since it's built on an
M60's hull.

## 0.113.1
**Real engine sounds.** 180 new recordings replace the synthesized stand-ins for engines:
- **Your Abrams**: rough, wrecked and straining turbine, spool up and down, gear shifts, surges,
  and the cold start.
- **Allied and enemy tanks**: the allied Abrams' turbine and the enemy's diesel, idling, driving
  and revving.
- **Wheeled vehicles**: trucks, technicals, Humvees and motorcycles, idling, driving and revving,
  plus the big trucks' air brakes.
- **Helicopters**: the Hind's, Apache's and Black Hawk's turbines, and the Black Hawk spooling up
  and down.

Most come in five takes, so they vary each time you hear them. The jets' engines are still
stand-ins.

## 0.113.0
**Under fire, people duck.** Rounds cracking past someone on foot now make them duck at once:
head and shoulders down, knees bent, hands thrown up over the head (a soldier tucks in behind
his rifle). Then they react the way they would:
- **Civilians** run for cover, hide or throw themselves flat.
- **Soldiers** get down or into cover, and fire back less while it lasts.

Rounds are felt further from their path than before, and the bigger the round, the further it's
felt and the more it frightens:

| Round | Felt within |
|---|---|
| Rifle and machine gun | 6 m |
| Heavy machine gun | 7 m |
| Cannon | 8 m |
| Tank gun | 9 m |

Someone running when the rounds go by ducks their head and keeps running.

## 0.112.0
**Feel the shock wave.** An explosion's blast no longer stops at the edge of its own fire: its
shock rolls outward at the speed of sound and reaches people a moment later the further off they
are.
- **Close by**, it knocks people off their feet. They get up again, or crawl if they're hurt.
- **Further out**, it staggers them back a step or two, reeling.
- **At the edge**, they flinch and turn toward it.

Either way it frightens them: soldiers get their heads down, and civilians run or throw
themselves flat. A big bomb's shock carries well over a hundred metres, and even the tank's own
main gun makes the people nearest it jump.

## 0.111.0
**Jets have engines.** Call in air support and you hear it coming:
- **The A-10:** the hollow whistling whine of its turbofans as it dives in, then a howl at full
  power as it climbs away after the gun run.
- **The F-117:** a deep, distant rumble far overhead, where before it was silent.

Both rise in pitch as they come in and drop as they go away, and carry for a couple of
kilometres. Engines are now picked by how loud they really are, so a jet overhead isn't drowned
out by the traffic in the street.

## 0.110.0
**Helicopters have engines.** Over the beat of their rotors you now hear their turbines:
- **Hinds:** the shrill whine of twin turbines and a hot exhaust roar, rising as they make a
  fast run. You can hear one coming from well over a kilometre out.
- **The Apache:** a smoother turbine whine that climbs to full power on its attack runs.
- **Black Hawk medevacs:** flight power on the way in. On the landing zone the turbines wind down
  to ground idle as it settles, then spool up with a rising whine and a quickening rotor as it
  lifts off.

A helicopter's height counts in how far away it sounds. A shot-down one goes quiet.

## 0.109.1
- **Motorbikes have engines too:** the buzzing two-stroke of a small motorbike, popping as it
  idles, rasping along the street and snarling as it pulls away. You still hear the drive-by
  whine as one passes you close.

## 0.109.0
**Trucks and technicals have engines too.** The wheeled vehicles around you are now heard as well
as the tanks:
- **Technicals and pickups:** a tired petrol engine, a rattling exhaust and a clanking bed, with
  a rasp as they tear off.
- **Humvees:** the gruff clatter of a V8 diesel and a turbo whistle.
- **Box trucks and 18-wheelers:** a big diesel droning on the road, growling as it pulls away,
  and a hiss of air brakes as it pulls up.

Up to six engines are heard at once, the loudest first, so a tank still stands out over the
traffic. A small car is heard less far than a tank. A shot-up car, abandoned by its people, goes
quiet.

## 0.108.0
**Hear the other tanks.** The nearest few tanks and fighting vehicles around you now have
engines of their own, heard from where they are:
- **Your platoon's Abrams:** the high whine of a gas turbine, with a rising roar as they move off.
- **Enemy T-72s and BMPs:** the deep, lumpy throb of a diesel, bellowing as they rev up. A BMP's
  smaller engine runs higher.

Their engines are louder the closer they are, duller far away, and muffled through the hull from
inside your tank. A wreck or a stalled engine goes quiet. You can hear an enemy tank start up
behind a ridge before you see it.

## 0.107.0
**The turbine has moods.** The engine now sounds like what it's doing and what it's been
through:
- **Accelerating and decelerating:** floor it and the turbine spools up with a rising whine
  and roar. Let off and it sighs back down to idle.
- **Gear changes:** a dull clunk from the transmission as you pick up speed or slow down.
- **Running rough:** past about a third damage, the engine surges, stutters and rattles. Badly
  hit, it grinds and screeches, and now and then coughs with a sharp compressor bang.
- **Straining:** a damaged engine labouring in great heat or deep cold drones and ticks before
  it overheats or freezes.
- **Cold start:** a frozen engine cranks and coughs before it finally catches.
- A stalled engine is now silent until it restarts, rather than idling on.

## 0.106.3
- The status panel at the top left is narrower: the time, temperature, humidity and morale line
  now wraps onto two short lines, and the ammunition box fits its contents. The panel went from
  about a quarter of a phone screen's width to under a fifth, leaving more of the view clear.

## 0.106.2
**Voices through the armour.** From inside the tank, at the gunner's or commander's sight or
the driver's seat, you now hear the people outside the way a crew would: muffled and quieter
through the hull, more a murmur than words. Switch to the outside view, or put the loader's
head out of the hatch, and you hear them clearly again.

## 0.106.1
**New recordings.** 51 new takes replace the synthesized placeholders:
- The kill cam's rewind and impact, a tank cooking off, and the turret striking a wall.
- The crew's calls when the turret hits something: the gunner's "GUN TUBE STRUCK!" and
  "TRAVERSE BLOCKED!", the bustle hit, the commander's "HOLD TRAVERSE!" and "WATCH THE GUN!".
- The wingman's "Moving to flank. Cover me."
Every game sound now has a real recording; only some voice lines are still waiting for theirs.

## 0.106.0
**New campaign: UKRAINE · NATO.** Three new missions on the river-valley map.
- **Through the Belt** (southern Ukraine, summer 2023): your Ukrainian Abrams platoon leads the
  assault up the one lane the engineers cleared through a mine belt. Stay in the lane, break the
  dug-in strongpoint at the crossroads, take the village, then hold it against a counterattack
  of armour and a helicopter.
- **The Tree Line** (eastern Ukraine, winter 2024): in the snow, hold the edge of the forest in
  front of a village against three assaults of tanks, fighting vehicles and infantry coming
  through the trees, with friendly infantry dug in beside you. If any enemy vehicle gets into the
  village, the mission is lost.
- **The Border Bridge** (a what-if on NATO's eastern flank): a US platoon and an allied infantry
  section hold a river bridge while refugees cross it westward. Let them over, and let nothing
  armed across. You have artillery, Apaches and A-10s on call.
- Villagers in these missions speak Ukrainian, once recordings are added (new voice slots are in
  the sound sheets).

## 0.105.1
- Fixed: shooting down a Hind helicopter with the main gun or artillery could crash the game.
  When the kill was a burn-out or a catastrophic one, the game tried to throw doors off a hull
  the helicopter doesn't have. A downed Hind now burns and falls as it should.

## 0.105.0
**Coming home by bird.** The mission's opening fly-over now ends differently. After the bird has
shown you what lies ahead, it comes back and circles your tank, slowly closing in and coming
down, then glides in over the turret and lands in the commander's sight. You start every
mission in the commander's seat, looking the way the tank is pointing.
- Tapping to skip the fly-over also puts you in the commander's sight.

## 0.104.0
**Check your traverse.** The commander now watches the turret come round. If the gun or the
bustle is about to swing into something, he warns the gunner over the intercom and says what
it is and on which side: "GUNNER, HOLD TRAVERSE! GUN TUBE WILL HIT THE BUILDING, RIGHT!"
- **Some things just stop the turret.** Another tank or vehicle alongside, a boulder, a tree
  trunk or a telegraph pole won't give way, and neither does the turret. It stops against them
  with a clunk, nothing breaks on either side, and the gunner calls "TRAVERSE BLOCKED!". Traverse
  back the other way to clear it.
- Buildings and walls still take the blow, and so does the gun, as in 0.102.0.

## 0.103.0
**Big buildings come apart piece by piece.** Mogadishu's office blocks, the multi-storey car park
and the stadium stands no longer collapse all at once. They break up in stages:
- **Sections.** Each big building is made of sections: bays side by side, a storey or two high
  (a deck of the car park, a tier of a stand). A shell wears down the section it hits, and the
  sections next to it a little.
- **Pieces and parts.** A section that's shot through shatters where it stands. Concrete chunks
  and dust fly, and you'll see the parts of the building come out with them: floor slabs,
  columns, beams, rebar, window frames, air conditioners and desks from the offices, water tanks
  off the roof, deck barriers and stripped cars from the car park, terrace steps, seats and roof
  sheeting from the stadium. A heap of rubble is left below.
- **What it held up comes down.** The sections above lose their support and drop one after
  another, each falling whole and tipping as it goes, then breaking up on the ground. Anyone
  underneath is crushed, and gunmen on the roof fall with it. Knock out a bay's ground floor and
  the whole bay comes down, leaving the rest of the building standing round the gap.
- **Bring it all down.** Once less than a third of a building is left standing, the rest gives
  way.
- **Ramming.** A tank can't plough through an office block any more. It's stopped by the wall,
  but ramming a ground-floor section at speed breaks it in, and then you can drive through
  where it's down. AI tanks route round big buildings.

## 0.102.0
**Mind the gun.** The gun reaches about 7 m out past the front of the tank, and the turret's back
end (the bustle) 3.5 m behind the turret. Both now hit buildings:
- **Traverse into a wall** and the turret stops against it. Keep pushing and the turret drive
  grinds on, knocking the wall in bit by bit until it gives way. You can always traverse back
  out the way you came.
- **The building takes the blow.** Plaster and bricks fly, holes are punched in, and a house you
  keep hitting comes down in the end.
- **The tank takes it too.** A gun that hits a wall is knocked out of true: your rounds go wider
  until the tube is checked at a supply point. A bustle swung into a wall tears stowage off the
  rack, and a hard knock can damage the turret drive. The crew call it out: "WATCH THE GUN!",
  "BUSTLE HIT THE WALL!"
- Enemy tanks follow the same rules.

## 0.101.2
**Falls hurt, and more so for the wounded.** How badly a soldier is hurt by a fall now depends on
how far he drops: a stumble does nothing, a fall from one storey leaves him hurt and limping, and
a fall from three storeys is usually fatal. A wounded man can't break his fall, so he takes more
harm from the same drop and often dies of it.
- **Roofs that come down:** whoever is on the roof (wounded, pinned down or still fighting) falls
  the full height into the rubble and takes the damage of that drop.
- **Blown off a roof:** a man thrown off a rooftop by a shell now takes the fall. Before, he got up
  from a 9 m drop unhurt.
- **Crumbling buildings:** when the top of a building crumbles off, everyone on the roof is knocked
  down and bruised as it drops under them, or falls off the edge.

## 0.101.1
**No more floating bodies.** A gunman killed on a rooftop used to stay hanging in mid-air when
the building came down under him. Now the body goes down with the building: it drops into the
rubble when the house collapses or its roof falls in, falls through when a shell knocks a hole
in the roof beneath it, and sinks with what's left when the top of the house crumbles away.

## 0.101.0
**Big buildings in Mogadishu.** The city now has a skyline:
- **The stadium.** The run on 4 October ends at a stadium you can drive into, instead of at an
  empty field. Its stands of concrete terraces ring a worn pitch, and the main stand has a roof.
  There are four floodlight towers, and a gap in the stands where the airfield road comes in.
- **Downtown.** Office blocks and hotels, 3 to 9 storeys, now line the roads around the central
  crossroads, with the tallest in the middle. Some are burnt out or blackened, or holed by years
  of fighting, with water tanks and aerials on the roofs.
- **A multi-storey car park.** It has four open decks, a ramp and a stair tower, with a few
  stripped cars left on the decks.
- **Fighting around them.** Like the houses, these buildings take shell holes, scorch,
  crumble, and fall into rubble, but they take a lot more to bring down. You can see them from
  across the city, and they block line of sight.

## 0.100.2
- **Kill cam sounds.** The kill cam now has its own sound: a rewind whoosh as the replay
  starts, and a deep, drawn-out slow-motion boom as the round strikes. These are synthesized
  placeholders for now; recordings can replace them later (see docs/SOUNDS.md:
  `killcam_rewind` and `killcam_impact`).

## 0.100.1
- **Opening fly-over: no more spoilers.** The fly-over no longer shows enemy already in
  position, dug in or waiting in ambush; you have to find them yourself. It still shows where
  attacks are expected to come from, but not what is coming. Objectives are still shown.
- **Ground ahead.** A mission with nothing to show beyond your start point now flies over the
  ground ahead.

## 0.100.0
**Opening fly-over.** Every combat mission now opens with a short flight over the battlefield,
so you know what you're heading into:
- **Taking off.** The camera starts high behind your platoon while the briefing's first line
  shows.
- **Flying over the battlefield.** It flies low over each place that matters: the objectives,
  enemy already in position (named, for example "ENEMY: 2 × MBT · IFV"), and the ground an
  attack is expected to come from. It slows over each place and banks into its turns. An orange
  marker shows each place, with its name in the caption.
- **Back to your tank.** The flight comes down behind your tank and hands over to you.
- **Time and skipping.** The battle doesn't start until the fly-over is done. The flight takes
  between 8 and 20 seconds; tap anywhere to skip it. Practice missions don't have one.
- **New Cinematics option.** In Options, Cinematics turns off both the opening fly-over and the
  kill cam.

## 0.99.0
**Kill cam.** When your tank is knocked out, you now see how it happened:
- **Replay.** The last five seconds play back from the eyes of whoever got you, through their
  sight, zoomed in on your tank, with the incoming round's tracer. The last moment is slowed
  down, then the screen flashes white at the hit. If an anti-tank team hit you, the replay is
  seen from where they fired. A mine or a shell is seen from off to the side.
- **Pass round the wreck.** The camera then flies low past your burning tank before another
  tank in the platoon takes over.
- **Losing the battle.** If that was your platoon's last tank, the camera rises into the
  circling view over the battlefield before the debrief.
- **Caption and skipping.** Black bars show REPLAY and who got you, and at what range. Tap
  anywhere to skip to the pass, or tap again to skip the pass.
- **Thermal off for the circling view.** If your thermal sight was on when you were hit, the
  circling view after a lost battle is now in normal colour. It no longer stays in thermal. The
  buttons and gauges are hidden while the kill cam and the circling view run.

## 0.98.0
Vehicles die in different ways, depending on what hit them and where:
- **Catastrophic.** When the ammunition or fuel goes up, there's a huge blast. A tank's turret
  is thrown clear. Trucks lose their tyres, which fly off, bounce and roll to rest on their
  sides. Doors are blown out and chunks of twisted, burnt metal are flung about. The wreck
  burns hard for a few minutes, with rounds cooking off in the fire, and leaves a wide black
  scorch with grey ash in the middle. A T-72 penetrated through the side or from above goes up
  this way most often; so does a truck hit by a tank round or a shell.
- **Ammunition blow-out (Abrams).** An Abrams' ammunition doesn't throw the turret: it burns off
  through the blow-out panels in a roaring jet of flame from the back of the turret, then a fire.
- **Burn-out.** The hit starts a fire that takes hold: a smaller blast, a few pieces off, a fire
  that lasts a couple of minutes, then a scorch and ash.
- **Knocked out.** Killed without much fire: a puff, a piece or two off, and a hull left smoking
  and smouldering for a long time.
- Debris now bounces and tumbles across the ground before it settles, instead of stopping dead
  where it first lands.
- How long a wreck burns also decides how long it glows in the thermal sight and how strongly it
  can set nearby houses alight.
- New sound slot: ammunition cooking off in a burning wreck (`cookoff_pop`), with a placeholder
  until it's recorded.

## 0.97.0
Townsfolk under fire:
- **Finding the way.** People on foot now plan a route round houses, compound walls, market
  stalls, wrecks and parked trucks, through the alleys and gaps between them. Before, they
  walked straight at where they were going and slid along whatever was in the way. Anyone who
  makes no headway for a second and a half gives up and tries another way, and strolls are only
  ever to spots they can actually stand on. In tests, time spent standing stuck against
  something fell from 30–50% to 10–15%.
- **Hitting the dirt.** When a shell, bomb or exploding vehicle lands close by, most people throw
  themselves flat the instant it goes off, diving away from it. The nearer the blast, the more
  likely: the timid and children most, the angry and the old least. After a moment they get up
  and run.
- **Running from the shelling.** People remember where blasts have landed in the last 25 seconds
  and run away from those spots, as well as from the shooting. Each dash of their run avoids
  freshly hit ground and turns with the streets instead of running into a wall.

## 0.96.1
- Replays play out differently. Each enemy wave now arrives up to a fifth sooner or later than
  last time, and from up to 150 m to one side or the other. Start positions were already
  scattered: the platoon's start shifts by up to 25 m and turns a little, enemy vehicles start up
  to 32 m from their posts, foot soldiers up to 24 m, patrol routes wander by up to 30 m, and the
  size of the crowds changes by up to 30%.

## 0.96.0
Tank tactics, after how armoured platoons are taught to fight:
- **Fire distribution.** Wingmen spread their fire instead of all shooting at the same tank.
  Each takes the targets on its own side of the platoon, left or right, and avoids one another
  tank is already shooting at while others are left alone.
- **Flank shots.** When choosing a firing position, a tank (ours or theirs) prefers one off its
  target's flank or behind it, where the armour is thinner.
- **Fire and manoeuvre.** With three or more tanks in the platoon, when an enemy tank or
  fighting vehicle holds its ground, the outermost wingman calls "Moving to flank, cover me" and
  swings wide on its own side while the rest keep the enemy busy with fire. One tank at a time,
  at most once a minute, and not in among houses.
- **Enemy attacks in line.** Enemy armour waves now come on line abreast, each vehicle in its
  own lane, closing up a little toward the objective, instead of following one another down
  the same track.
- **Enemy fire and movement.** An attacking enemy group never halts all at once. While half of
  it stops to shoot, the rest keep rolling and fire on the move.

## 0.95.5
- Tanks no longer fire into cover. Just before each shot, the gunner checks the target can still
  be seen, and holds the round if it has just gone behind a house or over a crest. Before, a few
  rounds in every hundred went into walls and hillsides.
- A wingman who knows where enemy armour is but can't see it from close by now looks further
  afield, up to about 200 m, for a firing position, instead of waiting blind.

## 0.95.4
- A privacy policy, ahead of a Google Play release: the game collects no data at all (no
  accounts, ads, analytics or tracking), and it now says so in writing.

## 0.95.3
- Recorded voices for the townsfolk's "Fire! Bring water!" shout in all four languages. Every
  sound and voice in the game now has a recording.

## 0.95.2
- Townsfolk put out house fires much more often. More of them come (up to eight for a big
  house, from further away), they're back with more water sooner, each bucket does more, and a
  fire with people beating at it grows more slowly. A fire caught early is usually put out; one
  that has taken hold before help arrives can still get away from them.
- Recorded sounds for a house burning, a bucket of water thrown on a fire, and a train
  derailing.

## 0.95.1
- New civilian voices: every spoken line in all four languages (shouts, chatter, street
  conversations and replies) has been re-recorded to sound like people in the street rather than
  over a radio, with three takes each in place of the old five.
- Recorded sounds for felled telephone poles: the crack as one breaks, its crash to the ground,
  snapping wires, and the bang, buzz and shock of live wires arcing.

## 0.95.0
- Fire spreads to buildings. A burning wreck (a vehicle, a fuel tanker, a train's wagon) heats the
  houses close beside it, and one that gets hot enough catches: a small fire at first, then flames
  from the windows and roof and a column of black smoke. A house that burns long enough falls in,
  and a big fire spreads to the houses next to it, more so downwind. Rain slows it a lot, and mud
  brick is harder to set alight.
- The people inside run out one after another. Some come out on fire, running blind and
  screaming until they drop and roll, badly burnt, or die.
- Townsfolk try to fight it. Grown men and women who aren't frightened come running, stand by the
  walls throwing buckets of water (a splash and a puff of steam), run back for more, and shout for
  help. Enough of them can put out a fire that hasn't taken hold. One fully alight drives them off.
- New sounds: a house burning, a bucket of water thrown on a fire, and a "Fire! Bring water!" shout
  in each theatre's language (synthesized placeholders until they're recorded).

## 0.94.0
- Anti-tank obstacles show the punishment they take. Each hit from the main gun, artillery or an
  air strike knocks a block of dragon's teeth askew, chips it down and blackens it, until it's a
  heap of rubble you can drive over; three or four HE rounds break one. A hedgehog is shoved
  about and then thrown down flat. A shell landing beside them tips them into its crater.
- Shell and bomb craters now tear up the railway: the rails are twisted and pressed down into the
  hole and the sleepers are thrown about. A train with time to see it slows to a crawl over the
  break; one coming fast onto a stretch torn up just ahead of it comes off the rails.
- Craters now show on paved streets and highways (before, the tarmac was drawn over them), with
  broken tarmac round the rim and lumps of it thrown out. Shells can now crater a street between
  houses, and the ground right beside the barriers.

## 0.93.0
- Trains can be hit. Rounds and blasts damage the locomotive and wagons, and a wrecked car goes up:
  a tank car of fuel in a huge fireball that knocks people flat a long way off, the locomotive's
  fuel tank in a smaller one, anything else in flames. A holed tank car leaks burning fuel and goes
  up a few seconds later, and blasts set the cars round them off, one after another.
- A train that loses a car, or hits a tank on the line at speed, comes off the rails. The car at
  the break digs in, the cars behind run into it and fold up, some roll onto their sides, and the
  lot ploughs along in dust and sparks, smashing whatever is in the way, until it stops. More
  tank cars and the locomotive may go up after it stops, and fires keep burning for minutes. The
  wreck stays across the line, solid to walk or drive into, and the driver and his mate climb
  out of the cab, if they lived. Shooting up a train counts against you, as for any civilian
  vehicle. New sound: the train derailing.
- Road traffic shot up badly enough stops where it is, smoking from under the bonnet, and the
  people in it get out and run, some of them hurt. A car or truck blown up or rolled over leaves
  survivors too, most of them hurt, unless nobody lived. A bike's rider is thrown off.
- Wrecks and disabled vehicles are roadblocks. The traffic behind slows, waits for the other
  lane to clear, drives round them and pulls back into its lane; with no way past, it turns round.
  Cars also stop for trains at the crossings. Wrecks stay on the road for longer, and are only
  cleared once you're well away.

## 0.92.5
- Behind the scenes: the recording notes for the game's sounds now say that civilians should
  sound like people in the street, not voices on a radio, ahead of new, natural recordings of
  their lines. Nothing changes in the game yet.

## 0.92.4
- The engine, tracks and the hum inside the tank loop smoothly. Before, the sound dipped every
  four and a half seconds, each time a loop came round, because most recordings start with a
  moment of silence and drift louder or quieter from start to end. The game now trims the silence,
  evens out the drift, and joins each loop where its end best matches its start, with a longer
  crossfade that holds the volume steady.

## 0.92.3
- The wingmen speak. Their radio calls are recorded: each callsign, "Sabre One" to "Sabre Six",
  and what they've seen or are firing on, for tanks, PCs, technicals, Hinds, RPG teams and troops.
  So are the three calls for the medevac sent to a knocked-out tank. Five takes of each.
- Radio calls no longer come in much louder than the crew. The radio sound was pushing them up
  by about 12 dB; they're now as loud as any other voice, with the same radio tone.

## 0.92.2
- The wingmen's radio calls get the same radio sound as the medevac crew: the six callsigns and
  the contact and engaging calls ("Sabre Two, contact, armor!"). A callsign and its call are one
  transmission, with one squelch at the start and one at the end, not a click in the middle.
  These lines are still waiting for recordings; once recorded, they'll sound right however
  clean the recording is.

## 0.92.1
- The medevac crew now sound like they're on the radio. Their lines play through a radio's narrow
  band, slightly overdriven, with hiss under the words and the squelch breaking as the key opens
  and closes. That covers the helicopter pilot and crew chief, and the calls about the helicopter.

## 0.92.0
- Downed power lines don't stay live for ever. Once a line is damaged it goes dead on its own,
  somewhere between half a minute and a minute and a half later, with one last flash.
- When one of the platoon's tanks is knocked out and its crew calls for a medic, a medevac
  helicopter is sometimes sent for the wounded. The radio warns you about a minute ahead and
  marks the landing zone (LZ) by the wreck. The enemy see it coming and send a section, with an
  RPG and a machine gun, to the landing zone. Keep them off it while it lands, the medics bring
  the wounded aboard, and it lifts off. Every soldier flown out scores; losing the helicopter
  costs you. It's built to take some fire, but not a battle's worth.
- The wingmen talk on the radio. Each call is the wingman's callsign, then what he's seen
  ("Sabre Two, contact, armor!") or what he's opening fire on ("Engaging P-C!"). The bearing and
  range are on screen. A group of troops is called once, not man by man.
- You can see what the wingmen are shooting at. For a few seconds after each shot, a blue marker
  with his callsign hangs over his target, and a dotted line runs to it on the minimap.
- Buildings block sight. Tanks on both sides no longer see, or fire, through houses and compound
  walls at what's behind them. Wingmen choosing a firing position look for a gap between the
  buildings, not a wall. Flattened buildings no longer hide anything.
- New voice lines waiting for recordings: the six callsigns, the wingmen's spotting and engaging
  calls, and three lines for the medevac. Until then you hear the radio squelch and read the
  call. Their prompts are in docs/SOUNDS.md.

## 0.91.0
- Telephone poles and power lines now break like the real thing. A pole takes damage from
  rounds, blasts and vehicles. Knocked, it wavers and settles leaning; hit hard enough, it gives
  way at the foot and goes over, or snaps low down. Some snapped poles leave their top half
  hanging in the wires from the poles either side; others tear loose and drop.
- The wires are cables now: they sag, swing, drape over the ground and fall when cut. A falling
  pole jerks its wires, which hold it leaning, tear off it one by one, or drag the next pole
  over. Shells landing under a line cut the wires, and the cut ends whip back towards their poles.
- The lines are live. Snapped ends and wires on the ground arc with blue-white flashes, sparks
  and a crackling buzz, and wires slapping together flash too. Most lines trip their breaker, try
  again a few times with another bang each time, then go dead. Some never do and stay live.
- Anyone who walks into a live wire on the ground, or one hanging low, is electrocuted, and so
  is a dog. A pole falling on someone hurts them. These deaths aren't counted against you.
- Six new sounds are waiting for recordings (a pole cracking and falling, a wire snapping, an
  arc's bang and buzz, a shock). Their prompts are in docs/SOUNDS.md.

## 0.90.1
- The commander's contact calls are now fully voiced in one voice: "Hind! Bearing
  zero-four-five!", "RPG! Bearing two-seven-zero!", and armor, PC, technical, machine gun and
  troops, with every bearing round the compass re-recorded to match.

## 0.90.0
- The commander now says what is shooting at you before its bearing: "Hind! Bearing
  zero-four-five!", "RPG! Bearing two-seven-zero!", and the same for armor, PCs, technicals,
  machine guns and troops. Hind attacks, RPG launches and small-arms fire at your tank get called
  now too, not only enemy vehicles' guns. A new kind of threat gets called within 12 seconds of
  the last call; the same kind waits 45 seconds.
- Until the new target words are recorded you hear "Contact front!" before the bearing as before;
  the text on screen already names the target.

## 0.89.4
- Every sound in the game is now a real recording, no more synthesized stand-ins: wind gusts,
  distant thunder, hatches clanging open, crewmen shouting and calling for a medic or for help,
  grenades, the Black Hawk's rotors and bullets punching through its skin, trees snapping and
  vehicles rolling over.
- More variety: four more takes of the A-10's cannon and one more thunderclap.

## 0.89.3
- Every radio and intercom line is now spoken: 95 lines, five takes each. The crews bailing out
  and calling for a medic, the whole DUSTOFF mission from the Black Hawk's calls to the lift-off,
  the commander's warnings while you drive (ice, mines, drops, walls, people, rails and more),
  the support operations convoy and patrol calls, check fire, smoke, flank warnings, enemy
  artillery, the bridge layer and the sappers, the ranges, nightfall and first light, and every
  weather forecast.

## 0.89.2
- A much smaller download: the sound recordings are now packed for phone speakers when the app is
  built, which takes them from about 190 MB to about 41 MB. The app and every update should be
  roughly a quarter of the size they were. You shouldn't hear any difference through a phone or
  headphones.

## 0.89.1
- New recordings: a wingman who finds the streets blocked now says on the radio that they're going
  through the buildings, in five different takes.

## 0.89.0
- Sounds of their own: a hand grenade now has its own sharp bang instead of a sped-up shell burst,
  the Black Hawk its own heavy rotor thump instead of the Apache's, and bullets hitting it a tinny
  pop instead of the clang of tank armour. Trees snapping and vehicles rolling over have their own
  sounds too.
- 54 more radio and intercom lines can now be voiced: crews bailing out and calling for a medic, a
  crewman down, check fire for civilians, friendlies and livestock, smoke, flank warnings, enemy
  artillery, the train hitting you, going through the ice or down with a bridge, rolling over, the
  minefield warning, sappers, the bridge layer, the convoy halting and moving, the driving and
  firing ranges, nightfall and first light, and every weather forecast. Until their recordings are
  in, they show as text as before.

## 0.88.0
- New mission, DUSTOFF (SUPPORT OPERATIONS): SABRE 4 has hit a mine out in the open desert and is
  burning. Its crew got out, three of them badly hurt, and they're sitting by the wreck calling for
  a medic. Reach them, then hold the ground round them for two and a half minutes while the enemy
  closes in: infantry, technicals, BMPs, an anti-aircraft gun and finally a T-72.
- Then the medevac comes in: a Black Hawk with red crosses, low from the south. Clear the landing
  zone. It flares and sets down in a storm of rotor wash, and two medics run out to get the wounded
  up and walk them to the door. Cover it till it lifts off. At least two of the wounded must be
  flown out.
- The helicopter draws fire the whole time it's in range: rifles and machine guns chip at it, an
  RPG can do real harm, and guns on vehicles worse, the anti-aircraft gun worst of all. Its health
  is on the objective line, and the pilot tells you when it's hurting. Lose it and the mission is
  lost.
- Helped by a medic, a man with a leg wound now walks at a normal pace.

## 0.87.0
- Crews bail out. When a tank or a fighting vehicle is knocked out, not everyone inside always
  dies. A few seconds after the blast a hatch flies open and the survivors haul themselves out one
  by one, scramble across the deck and jump down, or tumble off head first if they're hurt.
- Enemy crews: some fight on from cover with their rifles, and throw a grenade at any of our
  soldiers or tanks that come close. Some are wounded and crawl for cover. Some get clear and then
  die on the ground. Some come out with their hands up.
- Our crews do the same when your tank or one of the platoon's is knocked out. Most are wounded:
  they sit by the wreck, a hand on the wound, waving an arm and calling "MEDIC!" The radio
  reports how many are hurt. The unhurt take cover with their carbines.
- New sounds: a hatch clanging open, crews shouting as they get out, and the wounded calling for a
  medic and for help (placeholders until recordings are added).

## 0.86.1
- Wind gusts: in windy weather, and whenever rain, snow or dust is blowing in, a gust now and then
  roars past and the trees bend harder for a moment. The stronger the wind, the more often and the
  louder (quieter inside the tank).
- Thunder rolling in: when a thunderstorm is on its way, you hear it first, a deep rumble far off
  on the horizon that comes closer and louder until the storm breaks overhead.

## 0.86.0
- The weather now changes during a mission. A few minutes in, the radio may warn of what's
  coming ("WEATHER: RAIN MOVING IN"), and about forty seconds later it arrives over two or three
  minutes:
  - Cloud builds and the light dulls first; then the rain starts light and gets heavier.
  - Rain can turn to a downpour or a thunderstorm (lightning only once the storm has properly
    arrived), or ease off to drizzle and clear.
  - In the desert the wind gets up into a dust storm, which can thicken into a sandstorm and blow
    itself out.
  - Morning mist burns off once the sun is up.
  - Snow can thicken to heavy wet snow or, in Afghanistan, a blizzard, or thin to flurries.
- After one change there may be another later. Visibility, temperature, humidity, the thermal
  sight's range and your crews' morale all follow the weather as it changes.
- What falls stays: the ground stays dark and wet after the rain has passed, and snow stays on
  the ground until it's above freezing, then melts slowly.
- Only the weather as briefed changes. Weather picked on the menu stays as picked, and the
  sandstorm and oil-fire missions and the night raids keep their weather.

## 0.85.0
- The time of day now runs. Every four minutes of play is an hour, so the sun climbs and sinks
  while you fight. Shadows swing round and lengthen toward evening; the light goes gold, then red,
  and the sky glows over the horizon on the sun's side, with a pink band opposite. After sunset it
  fades through deep blue to night: stars, the moon, the street lights and the trucks' headlights
  come on, you see less and so do they, and illumination flares can be called. At dawn it all
  runs the other way. The crew tells you when the light is going and at first light. The time
  shows on the HUD next to the temperature.
- The sun is where it should be: up in the east, south at noon, down in the west. Days are
  longer in summer and shorter in winter, and in Mogadishu, on the equator, the sun stands almost
  straight overhead.
- Each mission starts at an hour that suits it, and a different one each time. Night raids start
  late in the evening and stay dark; dusk missions start an hour before sunset and go dark as you
  fight; the rest start any time from first light to late afternoon. Mist and fog come at dawn.
- The weather as briefed varies a little: a clear day in the Balkans may come up overcast, misty
  or drizzling, an overcast one may turn to rain, the desert may blow up a dust storm, a snowy
  day may bring only flurries or heavy wet snow. Sandstorms, blizzards, thunderstorms, the oil
  fires and the night stand as briefed.
- New on the options screen: TIME OF DAY: as briefed, dawn, morning, noon, afternoon, dusk or
  night.
- Overcast and rain mute the sunset; a sunset only glows red when the sky is clear.

## 0.84.0
- No two runs of a mission are quite alike. Your platoon starts up to 25 m from where it did
  last time, turned a little differently; enemy tanks and technicals take up their posts within
  about 30 m of the briefed spot, facing slightly differently; infantry squads spread out a
  little wider; and the streets are busier one day and quieter the next (up to 30% more or
  fewer people). The towns, roads, buildings and bridges never move: only who is where among
  them. Nothing is ever placed inside a building, in the river, or on ground too steep to stand
  on.
- The Aid Workers: the game no longer stops when a house is brought down during the mission.
  The aid workers and their guards also held out for less than half a minute before you could
  possibly reach them. Now they shelter behind walls until they run for the truck, and the
  militia start a street or two away and close in.
- Leaving a mission after artillery or bombs had dug craters could fail partway; it doesn't
  any more.

## 0.83.4
- The last of the street chit-chat is recorded: women now say aloud that the neighbour has had a
  baby girl (in Iraqi Arabic and Albanian) and that flour has gone up again (in Bosnian and
  Somali). Every line of chit-chat and every reply is now spoken in all four languages.

## 0.83.3
- Listeners in the street now answer out loud, in a man's and a woman's voice, in Somali, Bosnian,
  Albanian and Iraqi Arabic, with five takes of each: "Really?", "That's right", "God willing" and
  "No way!". The chit-chat in the street is now fully spoken.
- A few of the quieter replies have been brought up to match the rest.

## 0.83.2
- The people in the street now talk out loud. Their chit-chat is recorded in Somali, Bosnian,
  Albanian and Iraqi Arabic, with five takes of each line so the same words don't come round too
  often.
  - Men: prices at the market, the power cut again, last night's football, the car that won't
    start, no work to be found, the cold morning, the cousin sending money from abroad, and the
    soldiers who come through every day.
  - Women: the water off since morning, the wedding next Saturday, the price of flour, the sister
    coming to visit, the neighbour's new baby girl, the children back at school, the morning spent
    waiting at the clinic, and what's for dinner.
  - Old men: how life was better in the old days, the back that has hurt since morning, the young
    people who never listen, and the call that it is time to pray.
- A few of the quieter takes have been brought up to match the rest.

## 0.83.1
- SUPPORT OPERATIONS has its own radio voices. On THE HIGHWAY you hear the convoy's escort
  commander shouting from his Humvee. On THE AID WORKERS you hear the UN guard pinned down at the
  crossroads and the leader of the rescue column. On THE REFINERY you hear your wingman, your
  platoon sergeant and battalion. On THE FOOT PATROL you hear the patrol leader, out of breath
  under fire.
- The on-screen radio text matches the words spoken, and still shows the count where there is one:
  how many got aboard, how many storage tanks are gone, how many of the patrol are left.

## 0.83.0
- A new campaign, SUPPORT OPERATIONS: four missions where the tank guards the people who matter.
  Lose them and you lose the mission, however many of the enemy burn.
  - THE HIGHWAY (Iraq, 1991): a supply column of four trucks and two armed Humvees drives the
    highway past the town, and it won't stop: halting in an ambush is how a column dies. RPG teams
    wait along the road and technicals come out of the dunes as it passes. Two trucks must get
    through.
  - THE AID WORKERS (Mogadishu, 1993): aid workers and their UN guards are pinned down at the
    market crossroads. Fight your way to them; the rescue column then comes in from the airfield.
    Keep the road open, cover them while they run for the vehicles, and see the truck home. At
    least four must come out alive.
  - THE REFINERY (Iraq, 1991): take the oil refinery from the armour and infantry holding it, then
    hold it against the counterattack. Mind your fire: storage tanks hit hard enough burst into
    flame, and if three of the six go up, the place is lost.
  - THE FOOT PATROL (Kosovo, 1999): watch over an eight-man patrol walking from the checkpoint to
    the village square. They hold their fire until an ambush opens up on them, then fight back,
    and walk on once it's beaten. Four must reach the square.
- The desert has an oil refinery north-west of the town, on its own road: storage tanks,
  distillation columns, pipe racks, a furnace and a flare stack that burns day and night. It's
  solid, so tanks drive round it, and every part of it can be destroyed.
- Trucks and Humvees drive better:
  - A loaded box truck now has the pull to climb the desert's steeper rises instead of stalling
    on them.
  - A wheeled vehicle that has to go back the way it came now makes a U-turn (backing and filling
    if something's in the way) instead of sitting still.
  - A vehicle stuck behind a burning wreck now creeps round it instead of waiting forever.
- Soldiers making for a place who get hung up behind a wall or a rock now try a way round.

## 0.82.3
- Soldiers now fight each other, not only your tank. A rifleman or machine gunner who sees an
  enemy soldier (insurgent against friendly infantry, and the other way round) shoots at him if
  he's closer than the nearest vehicle: machine gunners out to about 550 m, riflemen to about
  350 m. They won't fire through smoke or at a man lying flat far away. Friendly squads now hold
  their own in a firefight instead of standing there.

## 0.82.2
- Your wingmen cross bridges safely. They used to swing onto a bridge's ramp at an angle and could
  run a track off its edge and roll over (the ramps have no parapet). Now they line up square on
  the bridge's middle line well before the ramp, slow down, cross, and come off the far end
  straight. If one gets knocked off line short of the ramp, it lines up again before going on.
- When there's no way round through the streets (a walled compound, a dead end in Mogadishu), a
  wingman no longer shuffles back and forth forever. It breaks through a compound wall or, as a
  last resort, the fewest houses it can, and says so on the radio. It still never drives into
  anti-tank barriers, and it goes round houses whenever there is a way.

## 0.82.1
- Civilians now have recorded voices for their reactions, five takes each, in place of the
  synthesized placeholders:
  - men, women and children laughing;
  - men, women and children crying;
  - men, women and children screaming;
  - men and women crying out in pain;
  - women wailing over the dead;
  - startled gasps;
  - coughing in smoke and dust.

## 0.82.0
- Roads are paved where the map has a main road: worn, patched tarmac in the desert town and
  Mogadishu, a narrow country road with faded centre lines in Bosnia.
- Telephone and power poles line the roads, with wires sagging between them. Drive into a pole,
  or shell it, and it falls and its wires drop to the ground.
- Street lights in the towns. At night the working ones glow and light the road under them (only
  a few still work in Mogadishu). They can be knocked down too.
## 0.81.0
- People chatting in the street have things to talk about: prices at the market, the power cut,
  last night's match, the car that won't start, a wedding next week, the water that hasn't come,
  the children at school, an old man's aching back. In a group they take turns, and the next one
  often answers ("Really?", "God willing.", "You don't say!").
- Written in all four languages: Somali, Bosnian, Albanian and Iraqi Arabic. That's 20 remarks
  and 4 replies in a man's and a woman's voice, 112 new lines to record, with translations
  (docs/CIVILIANS.md and docs/placeholder-voices.csv). Until a line is recorded, the existing
  chatter is heard in its place.
## 0.80.0
- When you drive from the gunner's seat, the commander watches the ground ahead and calls out
  what's in the way: buildings, walls, tank barriers, boulders, deep water and fords, ice, steep
  banks and drop-offs, rail lines, bridges, other vehicles, wrecks and civilians. He looks along
  the way you're turning, about five seconds ahead, and doesn't repeat himself. If it's too
  close to stop in time, the warning buzzer sounds with the call.
- 15 new commander voice lines to record (docs/SOUNDS.md, `vo_hz_…`).
## 0.79.1
- The heat map is now the thermal sight's first mode: press THERMAL once for the heat map,
  again for white-hot, and a third time to turn it off.
## 0.79.0
- The THERMAL button now steps through white-hot and a new heat map, then off. The green and
  blue night-vision modes are gone: their picture was too flat to pick targets out of.
- The heat map looks like a modern thermal scope's "ironbow" picture: the sky a dark navy, the
  cool ground deep blue and violet with the sensor's fine grain, and anything warm glowing
  magenta, orange and yellow, the hottest parts white. Vehicles and soldiers show their shape
  (the sunlit side a shade warmer), and wrecks and the dead fade back through red and purple as
  they cool.
- Headlight beams no longer show up through the thermal sight (they're light, not heat).
- The sight's marks and readouts have a dark edge, so they stay readable over bright ground.
## 0.78.1
- Driving a tank over a railway line bends the rails and presses them down where it crosses,
  and the bend stays (more for every crossing at the same spot). The jolt costs the tank a little
  armour (about 3% for an Abrams at 36 km/h, more the faster you go), shakes the crew, and going
  over fast can throw a track. Slow down for the rails. Trucks and cars just bump across.
- A train coming to a stretch of bent rail slows to a crawl over it, then picks up speed again.
- The rails are straight again at the start of each mission.
## 0.78.0
- The platoon finds its way. When the straight way to where they've been sent is blocked, the
  tanks plan a route: round houses, walls, anti-tank barriers, boulders and the minefields they
  know of, through the gaps in a belt of dragon's teeth, over a bridge or across a ford rather
  than into deep water, and round slopes too steep to climb.
- On a bridge they keep to the middle of the deck and cross one at a time: a tank waits short
  of the bridge while another is coming over the other way.
- They keep clear of each other and of wrecks: each looks a few seconds ahead at where the
  others are heading, steers wide of a near miss, eases off behind a tank in front, and two
  meeting head on both bear off and pass. (A wingman used to steer the wrong way round a tank
  close in front.)
- A tank hung up on something backs off, turns, and finds another way.
## 0.77.2
- The practice range's driving course now has slopes as well as gates: two earth berms to drive
  up, over the crest (through a gate on top) and down the far side, and two hollows to drive
  down into and climb out of. The radio gives a word of advice before each. The course is a
  little longer, with ten gates and the two firing points.
## 0.77.1
- Through the thermal sight, the target boxes are bolder and brighter so they stand out against
  the grey picture, and your own thermal sight spots hot vehicles further off (3.5 km) and
  sooner.
## 0.77.0
- New practice mission, FIRE SUPPORT RANGE (after the gunnery range): five target areas downrange
  (a truck park, a trench line, an armour column on the move, a command post and a tank laager)
  to try every kind of fire support on. Call the Paladin guns (ARTY), the MLRS rockets, and an
  A-10, F-117 or Apache (AIR) from the commander's seat, or pick the spot on the PLATOON map.
  The guns and rockets reload and the aircraft rearm four times faster than in battle, and
  nobody shoots back. Call each of the five once and clear the range to finish; if the targets
  run out first, range control sets out more.
- Where a mission has both the guns and the rockets, each has its own button (MLRS, key J) and
  its own reload clock, and both can be firing at once.
## 0.76.9
- Recorded sound effects, five takes each: anti-tank missile launches, the bridge layer laying
  its bridge, hitting barriers, big splashes, bicycle bells, birdsong, boar, bomb blasts, the
  bridge clanking down, creaking bridges, bridges collapsing, camels, cattle, crows, a deer's
  alarm bark, demolition charges, dust devils, the engine stalling, flare launches, flares
  bursting, flies, burning fuses, the A-10's GAU-8 cannon, goats, the Apache's rotors, a Hind
  crashing, Hind rocket salvos, the Hind's rotors, cracking ice, the Apache's chain gun, market
  crowds, crunching metal, the missile warning, the rocket artillery launch, moped horns,
  passing mopeds, parts breaking, planks breaking, rain, crew repairs, ropes snapping, sheep,
  smoke grenade launchers, squirrels, market stalls crushed, thunder cracks, rolling thunder,
  train horns, passing trains, squabbling vultures, birds taking off and the ZU-23 anti-aircraft
  gun.

## 0.76.8
- Behind the scenes: a new sheet lists the 66 sound effects still waiting for a recording, with
  how long each should be, ready for the next recording session.

## 0.76.7
- Civilians now speak with recorded voices, five takes each, in Somali, Bosnian, Albanian and
  Arabic: chatting in the street, children at play, calls to run, cries for help, parents calling
  their children in, anger at the tank, prayers, and elders lamenting another war. Every voice line
  in the game is now recorded.

## 0.76.6
- Fixed a crash after playing several missions in a row: the game never gave back the graphics
  memory used by the tanks, helicopters, soldiers and civilians of a finished mission, so a phone
  ran out of it a few missions in (often just as a battle ended). Each mission now frees it.

## 0.76.5
- The bearing compass is much wider and shows more of the horizon. On phones, where the station
  buttons fill the top right, it sits just below them instead of being squeezed between them.
- MENU on the mission debrief always takes you back to the menu, even if something goes wrong
  while the battle is being cleared away.

## 0.76.4
- More recorded voices, five takes each:
  - the loader's "Up!";
  - the Apache's "back on station, ready for tasking";
  - the rocket artillery's whole exchange: request, acknowledgement, "rockets away", reloading
    and ready;
  - the bridge mission's calls: armour on the far bank, the second group, and "the bridge is ours";
  - the pass mission's calls: the column in the pass and more vehicles behind them;
  - Afghanistan: "Contact! Soviet armour in the valley!", the Hinds inbound, missile-launch and
    "Hind down!" calls;
  - the driver's engine calls: running hot, the oil thickening in the cold, overheated, frozen and
    "Engine is back";
  - the crew's repair replies: "On it", "We have to stop first" and "Not while we are under
    fire!", and their reports when the track is back on, the turret drive works and repairs are
    done;
  - the crew's morale calls ("Morale is low", "We can't take much more of this!") and the
    shout when the ice cracks under the tank;
  - the bridge-demolition calls (sappers on the bridge, charge set) and the bridge layer coming
    up behind you;
  - every enemy-morale call: the enemy wavering, breaking and pulling back, vehicle crews and
    infantry surrendering, and "Cease fire! They were surrendering!"

## 0.76.3
- Balkans: the call "More of them, and infantry on the slopes!" is recorded, five takes.
- The A-10's gun-run call is recorded, five takes.

## 0.76.2
- The last bearing calls are recorded (335 to 355): every bearing from 000 to 355 is now spoken,
  five takes each.

## 0.76.1
- More bearing calls are spoken: 325 to 330.

## 0.76.0
- The enemy has morale now. It starts from who you're fighting (Soviet regulars hold longest, then
  the Balkan militias, Somali gunmen, and Iraqi conscripts break first) and falls with every man and
  vehicle they lose, faster as their numbers shrink. Knocking out one of ours puts heart back in
  them, and left alone they steady, up to what their remaining strength allows. The status line
  shows it: ENEMY STEADY, SHAKEN, WAVERING or BROKEN.
- Soundly beaten, they stop fighting to the last:
  - Shaken crews break contact: smoke, then back the way they came at speed, gun still on you.
    Shaken infantry run for it. Once they're well clear and out of sight, they've left the field.
  - Broken and caught close under your guns, they give up. A crew stops, swings the gun to the
    rear, puts up a white flag and climbs out with their hands up. Infantry drop their rifles and
    kneel with their hands raised.
- The surrendered are out of the fight: your platoon holds fire on them, and they don't count as
  enemy left, so a beaten force can end a mission. Shooting a man who has surrendered is a war
  crime (−300) and the radio will tell you so.
- New radio and intercom calls (placeholders until recorded): the enemy wavering, breaking, armour
  pulling back, white flags, and "cease fire, they were surrendering!"
- More bearing calls are spoken: 225 to 320.

## 0.75.9
- Fixed: the compass at the top of the screen cut off the bearing numbers in the gunner's sight
  (and the other stations). The tape now has a dark band behind it, shows bearings as three
  figures (015, 030 …) to match the crew's bearing calls, and stays clear of the crew-station tabs
  on narrow screens.

## 0.75.8
- Bearing 095 is now spoken too, so every bearing call from 000 to 220 is voiced.

## 0.75.7
- More bearing calls are spoken: 190 to 220. Every bearing from 000 to 220 is now voiced except
  095.

## 0.75.6
- More bearing calls are spoken: 105 to 185. With the earlier ones, every bearing from 000 to 185
  is now voiced except 095.

## 0.75.5
- More bearing calls are spoken: everything from 025 to 100 except 095 (so 000 to 100 in all,
  bar 095).

## 0.75.4
- The crew's bearing call is now spoken for 015 and 020 as well (000 to 020 so far).

## 0.75.3
- Real voices for the Apache: the call for close air support, "copy, on our way", "on station,
  engaging", "Rifle" with each Hellfire, and "Winchester, returning to rearm" are now recorded,
  five takes each.
- Recorded radio call in the Balkans: "Armour coming down the valley road! Weapons free!"
- The crew's bearing call is now spoken for bearings 000, 005 and 010. The rest stay on-screen
  until they're recorded.

## 0.75.2
- Real voices for the F-117 strike: the call for the strike, the pilot's "keep your laser on it",
  "bomb away", "good hits, Ghost is off" and "Ghost back on station" are now recorded, five takes
  each, picked at random.
- Real radio calls in Desert Storm ("push north", "contact, T-72s out of the dust", "another
  wave") and the crash-site rescue ("more of them, converging on the crash site").

## 0.75.1
- The crew calls the bearing. When an enemy gun opens up, "CONTACT FRONT!" is followed by the
  direction it came from, to the nearest 5° (0 is north, as on the compass), e.g. "BEARING 275!".
  It's shown on screen, and spoken once the recordings are in: 72 new intercom lines, one for every
  5°, said the radio way ("two-seven-five").
- For voice recording: docs/placeholder-voices.csv now updates itself with every unrecorded voice
  line, including the new sapper, bridge-layer and bearing calls. A new Seconds column suggests how
  long each line should take to say.

## 0.75.0
- The AVLB bridge layer: a turretless tank with a 24 m scissor bridge folded on its back. It drives
  up the road and out along the broken bridge to the edge of the gap, squares up and launches. The
  folded bridge swings up over the bow, opens out as it goes over, and comes down across the gap.
  Then it lets go and backs off, and anything can drive across. It has no gun and thin armour, so
  keep the enemy off it while it works.
- New mission in the Yugoslavia campaign, THE GAP: the militia blew the middle span of the lower
  bridge and is dug in on the far bank. Cover the bridge layer while it lays its bridge, then cross
  and clear the far bank. If the bridge layer burns, there's no way across.
- New sounds, with stand-ins for now: the bridge layer's hydraulics, the bridge clanging down, and
  a radio call.

## 0.74.0
- Enemy engineers blow bridges. Sapper teams run down to their end of a stone bridge. Two riflemen
  dig in at the bank to cover, and the man with the charge runs out onto the nearest span, kneels
  and sets it. If he's shot, one of the others runs out to finish the job. Once the charge is set,
  a fuse burns for thirty seconds (a red light blinking on the deck, faster near the end), then the
  span goes up and crashes into the river.
- You can stop them: kill the sapper before the charge is set, or put an HE round on the charge to
  blow it off the bridge into the water. The radio and the objective line tell you what's happening.
- New mission in the Yugoslavia campaign, THE DEMOLITION: the militia is pulling back over the
  stone bridge, and four sapper teams are coming to blow it behind them while a rearguard covers
  them. Lose a span and the mission fails.
- New sounds, with stand-ins for now: the fuse lighting and hissing, the demolition blast, and two
  radio calls.

## 0.73.0
- Dust, sand and snow storms have depth now. Streaks of blown sand or snow race past through the
  world along the wind, close ones whipping by and far ones blurring into the haze. Soft clouds of
  dust or spindrift roll low over the ground.
- The storm blows from somewhere. The streaks on the screen cross the way the wind does, left to
  right or right to left as you turn, and thin out when you face straight into it or away from it.
  The wind shifts and gusts, and the storm turns with it.
- The thermal sight still sees through all of it.

## 0.72.4
- New sounds, with stand-in versions until real recordings are made:
  - A damaged bridge groans and grinds while it sags in the wind.
  - A span thunders down into the river, and big blocks hit the water with a deep plunge.
  - A vehicle that falls with a bridge lands with a crunch of steel and a heavy splash.
  - Footbridge planks splinter, and their ropes snap.
  - Flattening a market stall sounds like snapping poles, ripping canvas and spilled goods.
  - A busy market hums with voices while the crowd is there.
  - Cyclists ring their bells and motorbikes toot at people in the way, and motorbikes buzz as they ride past.

## 0.72.3
- Motorbike and bicycle riders find their way round town better. They look ahead and pick a clear
  line around walls, carts and parked cars. If they get wedged anyway, they back out and try another
  way, and after a few goes they give up on that place and head somewhere else.
- Riders keep away from danger: they swing wide of tanks and armour, give soldiers room, and turn
  away from where the shooting is instead of riding through it.

## 0.72.2
- Market crowds scatter. Gunfire near the market, a shell landing close by, a stall being flattened
  or a tank rolling into the square sends the whole crowd running. Vendors abandon their stalls,
  shoppers bolt down the side streets screaming, and a few drop flat or cower where they are.

## 0.72.1
- Vehicles on a bridge span when it collapses now take real damage when they hit the river bed:
  the further they fall and the lighter they are, the worse it is. A tank survives with a thrown
  track and a battering; a truck or car is usually wrecked. If it's your tank, the driver tells you.

## 0.72.0
- Bridges can be brought down. Each of the three spans of the stone bridges takes damage on its own:
  shells and bombs chip and blacken the stone, then the parapets fall into the river, then the span
  cracks and sags ("THE BRIDGE IS BREAKING UP!"), shifting in the wind and dropping loose stones.
  Finally it breaks up and crashes into the river in great blocks, the middle first, leaving a gap in
  the road. Anything on it falls, and nothing can drive across. It takes about eight HE rounds in
  the same place, or three or four shells from the guns.
- Rope footbridges now hang across the river in the Balkans: planks slung on ropes between timber
  frames, swaying and bobbing in the wind, harder in a gale. A blast near one blows its planks out,
  and once it's broken through it comes apart plank by plank, the wood floating off downstream.

## 0.71.0
- Markets. The bigger towns have a market: two rows of stalls under striped awnings, heaped with
  fruit, vegetables, crates and sacks, rugs hung at the back. On market day the aisle is packed with
  shoppers and every stall has its stallholder; other days it's quieter, and at night it's shut and
  empty. Drive through it and you flatten the stalls in a shower of splinters and fruit; a shell
  does the same.
- People on motorbikes and bicycles ride about the towns, from house to house, slowing for people
  in the way and stopping at doors. Some motorbikes carry a passenger, and some bicycles a load of
  shopping. When the shooting starts they ride hard away from it.
- Knock out a motorbike or bicycle and its rider is thrown off, hurt.
- Parked motorbikes and bicycles no longer have someone sitting on them, and shooting up a parked,
  empty vehicle no longer counts as a civilian casualty (it still costs a few points).

## 0.70.0
- People live in the houses now. Every house has a family inside: now and then someone steps out of
  the door to go about the day, and others wander home and go in, so the streets ebb and flow.
- When shooting starts near a town, people in the street run for the nearest door and stay inside
  until it's been quiet for a while. At night most stay indoors.
- Shoot up a house with the machine guns, not just the main gun, and the people inside come running
  out. Bring a house down and one or two survivors crawl out of the rubble, hurt.
- Cars, motorbikes, bicycles and horse carts stand parked beside the houses. They're real vehicles:
  they can be shot up, set alight or crushed under the tracks.

## 0.69.0
- Life in the towns. Shoot or blast a house and the people inside come running out of the door,
  shouting curses at you: the hot-headed shake their fists and may throw a stone before they bolt,
  the rest just yell and run. Each house only holds so many, so keep shelling it and more come out
  (and it's on you if you hit them).
- The towns and villages are busier: more people about the houses in twos and threes, and about 60%
  more traffic (pickups, trucks, motorbikes, carts) on the roads.

## 0.68.2
- Spray off the tracks. Driving hard or spinning on the spot in mud, snow or slush now throws it up:
  clods and drops of wet mud, a white powder cloud and flakes in snow, grey slop in slush. It's
  thrown back off each track (and out to the side in a pivot turn), more the harder you dig in.

## 0.68.1
- Blizzards and heavy snow now get the same treatment as sandstorms, in white: soft, blurry
  horizontal streaks of driven snow race across the view in gusts. A full blizzard nearly whites
  out the screen, heavy wet snow is thick, and ordinary snow gets a light veil. The thermal sight
  sees through it.

## 0.68.0
- Real dust and sandstorms. Dust and sand storms now sweep soft, blurry horizontal streaks of blown
  sand across your whole view, in gusts, over a tan haze, with long streaks racing through the air
  around the tank. The worse the storm, the thicker the veil. The thermal sight sees through it, so
  switch to thermal to pick out targets.

## 0.67.0
- Smarter enemy. When a force has two or more tanks, one may swing wide to take you from the flank
  instead of trading rounds head-on: you'll hear "A TANK IS SWINGING WIDE FOR OUR FLANK". And in The
  Oil Fields the Guard are lying in ambush among the burning wells: tanks, fighting vehicles and
  infantry all hold their fire, hidden, until you're on top of them or one of them is hit, and then
  they all open up at once.

## 0.66.0
- Grass fires. Shells, burning wrecks and flares that land among dry scrub now set it alight, and
  the fire creeps from bush to bush, quicker downwind, leaving black scars and smouldering ground
  where it has been. Rain and snow put it out and keep it from taking hold. A fire can't run away:
  only a few dozen bushes can burn at once.

## 0.65.0
- Fire support, three new things.
  - SCREEN (key C, commander station): call the guns to lay a smoke screen instead of high
    explosive. Six smoke rounds land over the lased spot (or the map point) and bloom into a wall
    that blocks sight for about 40 seconds. Good for covering a crossing, or hiding a hurt wingman.
  - Adjust fire: if you call ARTY with no laser return soon after a fire mission, the guns repeat the
    last target, "adjusted" a few metres, without you having to lase it again.
  - Counter-battery. In Sandstorm an enemy battery is shelling you every minute or two. You get a
    warning and about nine seconds to move. After the first barrage the radar marks the battery on
    your PLATOON map: call fire on it to silence the guns.

## 0.64.2
- Fallen animals lie more naturally. Each dead dog, deer, boar, goat, sheep, cow or camel now comes
  to rest with its legs and head at its own angles instead of all in the same pose.

## 0.64.1
- Smoke for more than the tanks. Enemy infantry can't see through a smoke screen any more, so you
  can cover a run across open ground. A badly hurt enemy fighting vehicle pops smoke and backs away
  just as a tank does, and an allied column that halts under fire has its lead vehicle screen the
  road ahead.

## 0.64.0
- More minefields. Sandstorm now has three of them across the northern approaches, so the Guard's
  tanks can drive into them out of the dust, and the Valley of Tanks has two on the valley road
  that the Soviet column will run onto. Every field the platoon knows of now shows on the PLATOON
  map as a yellow dashed ring marked MINES.

## 0.63.1
- Craters, finished off. Heavy explosive and HEAT tank rounds that hit the ground now leave small
  craters of their own. Rocks, scrub and palms where a hole is dug are broken, flattened or thrown
  down instead of hanging over it, and the earth round a crater takes on the colour of the ground
  it's in, so it sits properly in snow and wet ground.

## 0.63.0
- Shell craters. Artillery, rockets and the F-117's bomb now dig real holes: a scorched bowl with a
  low rim of thrown earth, about 5 m across for a shell and much bigger for the bomb. The ground
  really is lower there, so a tank that drives in sinks and tilts, and one parked under a landing
  shell drops into the hole. The holes stay for the rest of the mission (the oldest 40 are filled
  back in), along with the burn scars and smouldering ground the blasts already left.

## 0.62.0
- Minefields. The engineers missed some: in The Breach there are now two anti-tank minefields south
  of the dug-in line, either side of the lane north. The mines show as dark discs half-buried in the
  sand, and the commander calls the field out as you close on it. Roll over one and it blows a
  track and hits you hard from underneath: repair the track (stop and hold the repair key) or limp
  on. Your wingmen know where the fields are and drive round them. Enemy vehicles don't, and one
  that strays in is just as likely to be blown.

## 0.61.1
- Enemy tanks pop smoke too. A tank that has taken a bad beating fires a salvo of smoke toward you
  and backs away behind it, once. Hold your fire on the screen and wait for it to thin, or move to
  get round it.

## 0.61.0
- Smoke grenades. A new SMOKE button (key K) fires a salvo of three smoke grenades out along your
  gun. They bloom into a wall of white smoke over a couple of seconds and hang for about 40 s,
  drifting with the wind. Nothing can see through it, so enemy tanks lose you and you lose them.
  You carry 4 salvos a mission, with a short wait between them.
- Wingmen use smoke too. A badly hurt wingman pops smoke toward the enemy, calls "SMOKE, SMOKE,"
  and backs away to break contact.

## 0.60.2
- Dogs get jointed legs too, and every four-footed animal now moves the same way. A dog's legs bend
  at the knee and the hock with paws on the ends, and the hind legs stand bent as a real dog's do.
  Dogs, deer, boar, goats, sheep, cows and camels all share one set of gaits: a four-beat walk, a
  diagonal trot and a bounding gallop, with the stride lengthening as they speed up.

## 0.60.1
- Livelier legs on the wildlife and livestock. Deer, boar, goats, sheep, cows and camels now have
  legs that bend at the knee and hock, with hooves. They walk with the proper four-beat step, one
  foot at a time, trot in diagonal pairs, and gallop with the legs bunched and the body rocking;
  the stride gets longer as they speed up, and they stand square when they stop. (Dogs keep their
  old legs for now.)

## 0.60.0
- Smarter enemy tanks. Enemy tanks now shoot and scoot as your wingmen do: after a couple of rounds
  from one spot they slip to another firing position (hull-down where the ground allows) before
  firing again, so sitting still and trading shots with one is a bad idea. Move after you fire.

## 0.59.0
- Bounding overwatch. When you order the platoon to move and an enemy has been spotted, the
  wingmen no longer all drive at once: half of them halt, nose to the enemy, and cover the others
  as they move up, then they swap every dozen seconds or so, so someone always has a gun on the
  enemy. The wingmen call "BOUNDING OVERWATCH" when it starts. With no enemy about they move
  together as before.

## 0.58.0
- Platoon tactics. Your wingmen now fight the way tank crews do, not just shoot what wanders into
  view:
  - **Finding a line of sight.** When the platoon knows where an enemy is but a wingman can't see
    it, he looks for a firing position nearby that has a clear line, and drives there.
  - **Hull down.** He prefers a spot where the ground hides the hull and only the turret shows.
  - **Halt to fire.** Facing an enemy tank, he stops to shoot (the gunnery is much better
    stopped) and points the nose at it, a little off square, since the front armour is the thick one.
  - **Shoot and scoot.** After a couple of rounds from one place he moves to another position, so
    return fire finds nothing there.
  - **Focus fire.** The platoon prefers to concentrate on the target a team-mate is already
    engaging.
  Wingmen stay within about 80 m of their station while they do this, and HOLD FIRE still keeps
  them quiet and in their column.

## 0.57.3
- Wingmen drive round obstacles. Your platoon's tanks (and everyone else's computer drivers) now look
  ahead for anti-tank barriers, boulders, walls and houses, and ground too steep to climb, and
  steer round them instead of driving into them. They slow down for the turn, and stick with the
  detour for a moment so they don't dither. Enemy tanks still plough through ordinary houses.

## 0.57.2
- Behind the scenes: the spoken-lines spreadsheet now has an English translation of each
  Somali, Bosnian, Albanian and Iraqi Arabic line. No change to the game itself.

## 0.57.1
- Behind the scenes: a spreadsheet of every spoken line still waiting for a recording (who says it and
  the words), for making the voice recordings. No change to the game itself.

## 0.57.0
- Seasons. A new SEASON row on the menu, under CONDITIONS: spring, summer, autumn or winter (or as
  the mission is briefed). Spring is thaw and rain: bright new leaves and mud on the low ground.
  Summer is hot and dry, with a pale dusty ground and a haze that shortens the view. Autumn turns
  the leaves red and gold and they fall as you drive past. Winter is bitter cold: dark bare trees,
  ice forming on rivers and lakes, and snow lying wherever it is cold enough. Each season also
  changes the temperature, which affects ice, your crew's morale and the air your gun fires through.
  In a hot theatre a "winter" is only cool, so no snow lies there.

## 0.56.0
- Mist and the sights. The banks of ground mist no longer show in the thermal views (white-hot
  and heat map): heat shows through mist, so a man standing in a mist-filled valley is as plain as
  on a clear night. The light-amplifying sights (green and blue) still see the mist, as they would.

## 0.55.0
- Cattle and herdsmen. Cows (black and white, brown or dark) graze round the villages of Somalia
  and the Balkans, and sheep now graze the Balkan hills as well. They are slow, easily stampeded
  by an engine or gunfire, and killing one costs points and a CHECK FIRE like the rest of the
  livestock.
- Every flock and herd now has its herdsman, a civilian who stays with the animals and moves
  with them. Do not shoot him.
- New sound: cow moo.

## 0.54.0
- Night operations: a new campaign of three missions fought in the dark.
  - NIGHT PATROL (Bosnia): lead the patrol up the valley road to the village; the ambushes wait
    unlit and open fire when you get close.
  - THE FUEL DEPOT (Iraq): four tankers under the guns of a tank company; each one burns like a
    torch when it goes.
  - BLACKOUT (Mogadishu): the power is out and the streets are black, with fires the only light.
  Use the thermal and night sights, and call a FLARE (key X) from the commander's station.
- Traffic now has its lights on at night: headlamps with a beam out along the road, red tail
  lamps. The armies' tanks and fighting vehicles run dark.

## 0.53.0
- A heat-map thermal view. THERMAL now steps off, WHT (white-hot), HEAT, GRN, BLU, off. HEAT is
  the same heat picture drawn as a gradient from cold to hot: the cold ground is deep blue and
  purple, warm things go red and orange, and the hottest, an engine running flat out or a fresh
  wreck, are yellow to white. Men, vehicles and dogs each glow at their own temperature, a moving
  vehicle hotter than a standing one, and the dead and the wrecks cool through the colours.

## 0.52.0
- Night vision that looks like the real thing. The THERMAL button still steps white, green, blue,
  off, but the green and blue are now light-amplifying night sights, not heat pictures:
  - GRN is first-generation night vision: bright green phosphor, a swarm of scintillating grain,
    a bright centre fading dim at the edges, and bright lights (flares, muzzle flashes) bloom out.
  - BLU is a starlight scope: a cold blue picture drawn in big, chunky pixel blocks with a faint
    scan flicker.
  - WHT is still the heat picture: warm vehicles and men glow, smoke and haze don't hide them.
  They see by light, so use them at night; by day they are dimmed so the picture isn't blown out.

## 0.51.0
- The thermal sight now has three hues. Press THERMAL (or T) to switch it on in white-hot, again
  for green, again for blue, and once more to switch it off. The sight's marks and the readout
  follow the hue, and the button shows which one you are on.

## 0.50.0
- Illumination flares for night missions. From the COMMANDER station a FLARE button (key X) calls
  for a flare over your laser spot, or out ahead of the gun if there is none. A few seconds
  later it bursts high over the spot and drifts down on its parachute for about forty seconds,
  lighting the ground below almost as bright as day; then it gutters out. Reload is forty seconds.
- Anyone standing in the glow can be seen by both sides: the enemy's poor night sight is
  cancelled where the flare lights them, so use it to spot a ridge, but remember it shows you too.
- New sounds: flare launch and flare burst.

## 0.49.0
- Mist and fog. New CONDITIONS: MIST (a light morning haze), DENSE FOG (a few tens of metres of
  view) and FREEZING FOG (rime on everything, a white-grey world). The existing FOG gets the same
  treatment.
- In all of them soft banks of mist now lie in the low ground and drift with the wind, thickest
  in the valleys and thin on the ridges, so you can climb out of the murk onto high ground.

## 0.48.0
- Livestock. Goats and sheep graze the open ground round the villages of Afghanistan, camels and
  goats those of the desert, and goats the Somali coast. They look up and shuffle off from an
  engine well before it reaches them, scatter from gunfire and blasts (the herd follows whichever
  one takes fright), and a tank or a round that kills one costs you points and a CHECK FIRE.
- New animal sounds: goat bleat, sheep bleat and camel groan.

## 0.47.0
- Different kinds of rain and snow, all in the CONDITIONS menu: drizzle (fine, light, barely wets
  the ground), downpour (heavy slanting sheets), sleet (rain and snow together), hail (hard white
  pellets bouncing off everything), freezing rain (it glazes the ground with ice), flurries
  (light, swirling flakes) and heavy wet snow (big flakes falling fast).
- New ground: SLUSH under sleet and wet snow, slower and looser than dry snow, and glazed ICE
  under freezing rain, where tracks barely grip at all. Drive and brake gently.

## 0.46.0
- Lakes. Three lakes lie in the side valleys of the Balkans, up to two metres deep: tanks can wade
  the shallows but the middle is deep water. They show on the map and the minimap.
- In hard cold the lakes freeze over like the river: the ice bears what its thickness allows,
  cracks and creaks under a tank that is too heavy for it, and breaks up under it, or under a
  blast, leaving open water. The crew now reports the lakes frozen along with the river.

## 0.45.0
- Motorcycles and bicycles share the roads (a rider on each, leaning into the turns), and in the
  Balkans, Somalia and Afghanistan so do horse carts and big canvas-topped wagons, drawn by one or
  two horses whose legs swing at a walk and a trot, loaded with hay, sacks, barrels or a driver's
  goods. Carts and bicycles stay off the highway.
- They are the same road traffic as the trucks: they brake for what is ahead, take hits, lose
  pieces and can be crushed, and shooting one costs you points and draws a CHECK FIRE.

## 0.44.0
- The Balkan woods are alive. Songbirds sit in the tops of the trees and sing; they burst out in a
  cloud at an engine, a gunshot or a blast, wheel over the wood for a while and settle in the trees
  again when it is quiet. A tree that falls or burns sends its birds up.
- Squirrels forage round the foot of the trees, sitting up to nibble, and dash for the trunk and run
  up it, out of sight, when you come close. They come back down when it is quiet.
- Two new sounds, bird_song and squirrel_chatter (placeholders until recorded). The roe deer and
  wild boar were already there.

## 0.43.0
- Supply points. Desert Storm (The Breach, The Oil Field), The High Pass and Operation Magistral
  now start with one of ours behind your lines: a supply truck, an armed Humvee, and engineers and
  medics. Stop within about 35 m, with no enemy close and nobody firing on you, and they come
  over and mend the hull and the tracks and the turret drive, and refill the main gun's rounds and
  the machine guns. Each supply point serves three times, and shows on the map in blue.
- Allied armed Humvees (a .50 on a ring mount) escort the aid trucks in The Valley Road, one in
  front and one behind, and halt with the column when armour is close ahead.
- Shooting our own side now costs you: friendly fire on a support soldier takes 250 points and a
  CHECK FIRE; the radio calls it when one of them goes down.

## 0.42.0
- Road traffic. Pickups, box trucks, 18-wheelers (dry vans, fuel tankers and flatbeds hauling
  containers) and Humvees now drive the roads and highways, on the right, braking for what is in
  front of them. Every town and theatre has some, except the Desert Storm battlefields.
- They are real vehicles: they take hits, lose pieces, burn and leave wrecks, and a tank driving
  into one crushes it. A fuel tanker goes up in a big fireball.
- Nobody shoots at them on purpose, and you won't either: destroying one costs you points and
  draws a CHECK FIRE from the radio.

## 0.41.0
- Vehicles come apart like buildings do. A hit on any tank, fighting vehicle or truck can knock
  pieces off it near where it struck (skirt panels, stowage boxes, fenders, drums, lights, hatches,
  sights, antennas, a truck's doors and bed sides) and they tumble away across the ground. Harder
  hits knock off more.
- A kill tears several more pieces off in the explosion, on top of the turret that a tank's
  ammunition may throw.
- New sound: part_break, a clang and tearing of metal (placeholder until recorded).

## 0.40.0
- Railways: a gravel bed, sleepers and steel rails run down the valley in the desert (west of the
  town) and in the Balkans (west of the village).
- Trains: every minute or two a freight train, a diesel locomotive and a string of box cars, tank
  cars, flat cars and hoppers, comes down the line sounding its horn. Stay off the tracks: it
  wrecks a vehicle that's in the way, and kills anyone on foot.
- A paved highway with lane lines now crosses the desert valley south of the town.
- New sounds: the train horn and the train passing (placeholders until recorded).

## 0.39.0
- Roads and tracks are worn: every road now has two wheel ruts that wander a little and swap
  sides, and here and there you can see where tanks have been through, broad strips of chevron
  tread. They follow the ground, go dark and muddy in rain and pale in snow, and stay out of
  the river.

## 0.38.1
- New sounds for engine trouble (the engine dying when it overheats or freezes, and starting again),
  the crew hammering at repairs, a tank hitting a concrete barrier, and a dust devil passing.
- The crew's lines now have their own voice slots too: engine warnings and restarts, repair
  progress, "not while we are under fire", low morale, and the ice cracking. They show on screen
  as before, and play the recording when one is dropped in.

## 0.38.0
- Great dunes in the far desert: long sand ridges up to 24 m high, a gentle climb on the windward
  side and a steep drop on the lee. A whole tank can hide behind one.
- Craters: old shell and bomb holes, a bowl with a rim of thrown earth, scattered across every
  theatre (not on the roads and not in the river). Hull-down if you want it.
- Anti-tank barriers: belts of concrete dragon's teeth and Czech hedgehogs. Nothing drives over or
  through them, so go round by a gap (or blast them: they take a lot of punishment). The desert
  has an obstacle belt south of the town and a hedgehog roadblock on the main road; the Balkan
  checkpoint now has a chicane you have to weave through.

## 0.37.2
- The air now decides how much dust you kick up. Dry, hot air and baked ground throw up big
  clouds behind your tracks and from blasts; damp air makes less, and in rain or snow almost none.
- Exhaust is visible now: your tank (and the others) puff smoke from the rear grille, harder when
  they're working. In cold, damp air it's a thick white plume; in desert heat it's a thin haze.
- Dust devils look different: the swirl is now a shimmer of twisting hot air, and what you see is
  the spinning dust and debris, narrow at the foot and widening into a cone as it climbs.

## 0.37.1
- Calling in artillery (or an air strike) from the PLATOON map now marks the point you picked
  with a target crosshair the moment you tap, and it stays on the map with the strike's state
  (LAYING, SHOT, INBOUND, RUN IN, BOMB AWAY…) until it's done.

## 0.37.0
- The river freezes in hard cold. Below about -2°C the Balkan river is covered in ice, thicker the
  colder it gets (about 6 cm at -2, 60 cm at -11), and you can drive and walk on it.
- It doesn't always hold. A tank wants over half a metre of ice, a technical about a third, a man
  hardly any. Too thin and it creaks and cracks ("ICE IS CRACKING UNDER US!"), then gives way and
  whatever was on it goes into the water. Shells and bombs break it up too, a hole at a time.
  Pick the weather (menu CONDITIONS: Snow or Blizzard) to try it.
- A new ice-cracking sound (a placeholder until a recording is dropped in).

## 0.36.0
- The air has a temperature and a humidity now, from the theatre and the day's weather (a
  Mogadishu afternoon is hot and sticky, the Balkans cool and damp, the Afghan passes cold and a
  snowstorm bitter). It shows under your score: "-2°C · 88% RH · MORALE FAIR".
- Visibility: humid air hazes the view, and where the air is close to its dew point it mists up.
  The enemy sees no further than you do through it. Cold air gives the thermal sight a better
  picture; heat and wet air dull it.
- Ballistics: thin hot air and thick cold air change the drag on every round. The fire-control
  computer works to standard air, so on an extreme day long shots land a little high or low.
- Morale: hard cold, stifling heat, muggy wet misery and night all wear the crews down, and losing
  a tank hurts (a kill lifts it). Low morale means worse gunnery, slower reloads and a crew that
  says so. The loader and your wingmen feel it.
- A damaged tank can overheat in great heat, or freeze in hard cold. It warns you ("ENGINE
  TEMPERATURE IS CLIMBING", "THE OIL IS THICKENING"), and if it carries on it stalls for a while.
  In the heat, ease off and stop to cool; in the cold, keep it moving. The repair crew helps.
- The repair crew is animated: when you order REPAIR two of the crew climb out, one kneels at the
  track and one at the engine deck hammering and heaving with sparks flying, and when it's done
  (or you move off) they climb back in.

## 0.35.0
- Eyes on the battlefield. Depending on the era, someone is watching for the platoon and calls
  what they see over the radio, with bearing, range and elevation from your tank, and the contact
  goes on the PLATOON map:
  - the early missions (Balkans checkpoint, convoy, village and the first bridge) have ground
    SCOUTS out ahead of the platoon;
  - Desert Storm and Somalia have a spotter aeroplane ("EAGLE") or a scout helicopter
    ("OVERWATCH") circling over you, which you can see in the sky;
  - the later missions (the second bridge, the passes, Afghanistan) have HQ's DRONE.
- The map marks where your eyes are: the drone, the helicopter, the spotter or the scouts.

## 0.34.0
- The commander now calls the target to the gunner when you designate it from the commander's
  station: "GUNNER, TANK. BEARING 180, RANGE 200, ELEVATION 90." The bearing is the compass
  bearing from your tank, the range is in metres, and the elevation is the target's height in
  metres. It appears on the crew's radio lines as well as the fire command.
- Your wingmen call out the targets they pick up too, once each, from your tank's point of view:
  "SABRE 2: TANK, BEARING 045, RANGE 1200, ELEVATION 12."

## 0.33.0
- The PLATOON map now zooms (pinch, mouse wheel, or the + and − buttons, up to 8×) and pans
  (drag); CENTRE snaps it back onto your tank. It is sharper close up, too.
- Waypoints: tap the map to add a waypoint (up to eight) and the platoon works through them in
  order, in formation, calling out each leg. Switch to DEL WP and tap a waypoint to remove it, or
  CLEAR to cancel the route and have them follow you again.
- The mission's own waypoints and objective are shown on the map as a yellow route with each
  stop labelled, and OBJECTIVE sends the platoon along it.
- Call strikes from the map: pick ARTY, A-10, F-117 or APACHE (whichever the mission gives you)
  and tap where it should land. A strike called from the map needs no laser held on it, but it
  lands up to 25 m wide of the spot.

## 0.32.0
- Platoons now come in all sizes, from a lone tank to six. Six tanks (SABRE 1 to 6) go into THE OIL
  FIELDS and OPERATION MAGISTRAL; HIND HUNT and THE VILLAGE ON THE HILL are a single tank (so when
  you're hit there is nobody to take over); the others run two or three, and THE BREACH keeps four.
  The formations (wedge, line, column, echelon) now have places for all six, and the Bosnia
  "Hold the Bridge" style missions run with three.

## 0.31.0
- The mission is now lost only when EVERY tank of the platoon is knocked out (or rolled over), not
  just yours. If your own tank goes, a moment later you take over the nearest tank still
  fighting: "SABRE 1 IS OUT. YOU HAVE SABRE 2."
- Choose who leads. On the PLATOON station the new LEAD button cycles to the next tank still in
  the fight; you take its seats and the rest of the platoon forms up on it. The tank you leave
  carries on under its computer crew.
- Order repairs. The REPAIR button (PLATOON station) sends your crew out to patch the tank: it
  has to be stopped and not under fire. They mend the hull up to 80%, put a damaged track back
  on after about ten seconds and fix a damaged turret drive after about sixteen. Moving off,
  firing the main gun or taking a hit abandons the job. Tap the button again to stop.

## 0.30.0
- Lightning now strikes vehicles. In a thunderstorm, roughly one bolt in three goes for a tank or
  truck (or a helicopter, if it's low): a direct hit does 130 to 260 damage, shakes the crew hard
  and leaves the vehicle burning for a while; one close by gets burnt by the arc. Anyone on foot
  within a few metres is killed outright.
- Every strike sends out a SHOCK WAVE, a visible shimmering shell of air racing outwards: it throws
  people down as it passes, shakes the trees it reaches (leaves and big fronds stream off them),
  and flings loose leaves and scraps across the ground. People nearby are terrified, and a strike
  close to you shakes the cab and cracks right overhead.

## 0.29.0
- The desert is a desert. SAND DUNES roll across the open ground either side of the valley: long
  crests with a gentle windward slope and a steep slip face, up to eight metres high, easy going
  for a tank but good at hiding one. (The town and the gunnery range stay flat.)
- HEAT HAZE: on a clear hot day the far ground wobbles and shimmers under the horizon, more the
  farther away it is, and out at the horizon patches of MIRAGE ripple along it, pale blue like
  water with the sky in it. It fades in the dusk and the oil smoke, and is off in storms, fog,
  rain and at night. (Not on the LOW graphics setting; the thermal sight sees straight through it.)
- DUST DEVILS: tall spinning columns of dust wander across the desert on clear days, throwing up
  dust at their foot and whirling leaves, fronds and scraps up into the sky. Harmless, and a good
  way to spot the wind.

## 0.28.0
- Trees are alive. Palms, pines and broadleaf trees sway in the wind: the crown leans downwind and
  the leaves and fronds flutter, harder in a gust and much harder in a storm, a sandstorm or a
  blizzard. A gust tears leaves and big palm fronds off the trees near you and blows them downwind.
- Shoot a tree and leaves, fronds and twigs fly off it. A heavy round that kills a tree high on the
  trunk SPLITS it: the stump stays standing and the crown tumbles away. Blasts and tanks push trees
  over, and now they topple, crashing down with a bounce and a cloud of dust, instead of just lying
  down.
- Trees catch fire from shell blasts and lightning: the crown burns with black smoke, burning
  fronds drop off, the fire spreads to neighbouring trees, and the burnt tree finally falls.
  (A dozen can burn at once.)

## 0.27.0
- Weather: RAIN, THUNDERSTORM, SNOW and BLIZZARD, on the menu's conditions (and in some missions:
  rain and a thunderstorm at the Bosnian bridges, snow in the mountain passes).
- Rain streaks past, the ground darkens, and sand and dirt turn to mud: tracks bog down and leave
  deep marks, and the rain hisses on the hull (quieter inside). Enemies see you a little less well.
- Thunderstorm: black cloud, lashing rain, lightning that lights the whole battlefield for an
  instant, jagged bolts to the ground, and the thunder arriving seconds after the flash, the way
  sound does. A bolt that lands near trees scorches them.
- Snow: flakes drift down, the ground goes white (steep rock stays bare), the going is slippery,
  and tank tracks and footprints show dark on it. A blizzard drives it sideways and cuts the view
  to a hundred metres: use the thermal sight.
- New sounds to record: rain (a loop), thunder_crack and thunder_roll (see docs/SOUNDS.md).

## 0.26.0
- Footprints: people leave light boot prints as they walk and run, left foot then right. They are
  deep and dark in mud, plain in sand, faint on roads (gone in a minute), and a sandstorm drifts
  over the ones in sand. None on bare rock or in water. You'll see them near you; far-off crowds
  don't draw any.
- Checked and now covered by tests: house roofs, flat and pitched, are solid. A shell from above
  knocks a slab through (anyone on the roof drops), and when the walls give way the whole roof
  falls in and its slabs come to rest in the house.

## 0.25.0
- New campaign: AFGHANISTAN · 1987. A new theatre, the Hindu Kush: a long dry valley between bare
  mountains, mud-brick villages, one road, and a narrow pass. Five missions against Soviet
  armour and Soviet helicopters: THE VALLEY OF TANKS, HIND HUNT, THE LION'S PASS, THE SUPPLY ROAD
  (ambush a convoy) and OPERATION MAGISTRAL (break the firebase).
- Soviet T-72s and BMPs, motor-rifle infantry in khaki, and the Mi-24 Hind. The Hind flies low,
  stands off a few hundred metres and hits you with a salvo of S-8 rockets, an AT-6 guided missile
  (you'll hear MISSILE LAUNCH: it can't get through your front armour, but it can through the side
  and the rear) and its heavy machine gun, then breaks away and comes round again. It is thinly
  armoured: one hit from the main gun brings it down, burning, and your wingmen will shoot at it
  too. Hinds you shoot down are counted on the debrief.

## 0.24.3
- Real recordings for splashing through water, stones landing and bouncing, a thrown stone
  whooshing, and breaking glass (several takes of each, picked at random).

## 0.24.2
- More real sound recordings: the radio squelch, bricks and masonry falling, stones clanking off
  armour and bottles smashing now use real takes (several of each, picked at random).

## 0.24.1
- New voice recordings: "Laser on, target marked", "HEAT, on the way!", "HEAT up!" and the
  sabot-running-low call now have real takes (several of each, picked at random).

## 0.24.0
- Play any mission. Every campaign mission is open from the start, no more winning the one
  before to unlock the next.
- New campaign, COMBINED ARMS: five missions, each giving you one kind of fire support and only a
  few rounds for the gun. STEEL RAIN (155 mm guns on dug-in armour), ROLLING THUNDER (a rocket
  salvo on a battalion massing in the open, before it moves out), WARTHOG (the A-10 against three
  waves), NIGHTHAWK (one F-117 bomb on a command post, at night) and LONGBOW (the Apache on the
  valley road).
- New rocket artillery: the MLRS fires a dozen rockets in a few seconds over a wide patch.
- Three new Yugoslavia missions: defend the STONE BRIDGE, defend the LOWER BRIDGE (guns, A-10 and
  Apache to help) and hold THE HIGH PASS, the choke point at the head of the valley, in fog. If the
  enemy gets armour across the bridge or through the pass, the mission is lost.
- Missions can now offer only some of the fire support, and the buttons show only what you have.
- New sounds for the MLRS, the Hellfire, the ZU-23, the Apache's chain gun and the 2,000 lb bomb
  (they used to borrow other sounds).

## 0.23.0
- When a mission is lost, the camera now lifts off and flies a slow bird's-eye circle over what
  happened: your tank and the fighting round it. The battle carries on without you (your crew
  keeps shooting), with the sound turned down. The MISSION FAILED panel comes up over the top after
  a few seconds, so you can watch it play out, then fight again or go back to the menu. A win still
  freezes the battle behind the debrief.

## 0.22.0
- Bomb cam. When an F-117 drops its laser-guided bomb, a window opens at the top of the screen
  with the weapon's own video as it falls: grainy black and white, crosshairs on the laser spot,
  time to impact, height and laser status ticking down, the ground rushing up until it hits. Then
  a white flash and the picture breaks up into static.
- Take your laser off the spot and the picture drifts off the target with the bomb (the readout
  flashes NO LSR), and it lands where it's drifted to.

## 0.21.1
- Wild dogs get out of the way. A dog in the path of a vehicle bearing down on it now breaks
  across, well clear of the tracks, before it arrives (earlier for faster vehicles) and barks as it
  goes. Dogs also bolt from shooting and from a death close by, not just from blasts.
- Dead soldiers lie still. Their arms and body used to keep twitching for as long as they lay
  there, and the ones thrown by a blast flapped their arms in the air. Now they go limp.

## 0.21.0
- A choice of air support. At the commander's station, AIR now opens a choice of three
  aircraft (keys: N, then 7, 8 or 9). Each rearms on its own clock, and one is on task at a time:
  - **A-10 Warthog** ("Hawg"): comes in low and walks a line of 30 mm cannon fire through the
    laser spot. BRRRT. Keep the laser on the spot as it comes in.
  - **F-117 Nighthawk** ("Ghost"): you won't see it or hear it. It drops a single 2,000 lb
    laser-guided bomb with a huge blast. Keep the laser on the spot until the bomb lands, or it
    goes long. Mind the civilians.
  - **AH-64 Apache** ("Longbow"): flies up and hovers off the spot for half a minute. It finds
    its own targets there, killing armour with Hellfire missiles and infantry with its 30 mm
    chain gun, then heads home when it's out of ammunition.
- New radio calls for the F-117 and the Apache, the A-10's gun and the Apache's rotors, ready
  for recordings.

## 0.20.0
- More kinds of technicals. Besides the pickup with a 12.7 mm machine gun, you'll now meet
  pickups carrying a twin 23 mm anti-aircraft gun (it reaches out to 1.5 km and chews up light
  vehicles) and pickups with an SPG-9 recoilless rifle: it stops to fire, and its round can hurt
  your tank. Kill those first. Technicals come in all sorts of paint, from white to rust red.
- Machine gunners. Enemy squads now bring PK gunners, who lie down behind their guns and fire
  long bursts with tracers. They hold on under fire longer than riflemen do.
- The Balkans get irregulars: paramilitaries in odd camouflage and jeans, with RPGs and
  machine guns. Expect technicals and RPG teams alongside the armour at Checkpoint Alpha, along
  the valley road, and in the village on the hill. Somalia's militia squads bring machine guns too.

## 0.19.0
- A second stone bridge crosses the river in the Balkans, about 600 m south of the checkpoint.
  A new road leaves the main road there and runs west over it into the western hills, so there
  is now a dry crossing south of the checkpoint as well as north of it.
- Like the first, it is solid: high ramps you can roll off, parapets over the water, and arches
  you can drive under along the river. It shows as BRIDGE on the minimap and the platoon map.

## 0.18.1
- Vehicles no longer float. Driven fast over a hilltop or down a slope, a tank used to sail off
  the ground and drift slowly back down, sometimes from tens of metres up. Now its suspension
  keeps the tracks on the ground as it follows the slope down, and if it does leave the ground
  over a sharp crest it drops back at once.
- On flat ground and roads, the ride is unchanged.

## 0.18.0
- The stone bridge is solid. Its ramps are sheer-sided embankments, and its piers and abutments
  stand in the river: drive at the side of a ramp where it's too high and the tank stops dead
  against it ("DRIVER: CAN'T CLIMB THAT!"). Back off and go round. Low near the ends, a ramp can
  be climbed at an angle.
- Mind the edges. The ramps have no parapet: let a track slide off a high ramp, or ride one track
  up the side of a ramp as it rises, and the tank can roll over onto its side. A rolled-over tank
  is out of the fight, and so is your mission. Enemy and friendly vehicles can roll over too.
- Over the river the deck has parapets on both sides, 1.3 m high, that stop a tank. Under it,
  you can drive along the river through the arches, but not through the piers between them.
- Vehicles driven into a wall too high to climb anywhere now stop against it, and computer
  drivers back off and try another way round.

## 0.17.0
- A stone bridge crosses the Balkan river north of the checkpoint: three arches on two piers, a
  parapet each side, and a cobbled deck about 4.5 m above the water. A new road leads to it from
  the main road and on over it into the eastern hills.
- Drive up the ramps and across dry: no wading and no mud. Anything that goes along the river
  passes under the arches.
- The bridge is drawn on the minimap and on the platoon map (labelled BRIDGE).

## 0.16.3
- The Balkan river is now drawn on the minimap and the platoon map, with its fords marked as pale
  bars across it (labelled FORD on the platoon map), so you can head for a crossing.

## 0.16.2
- The Balkan river is shallower: about 1.4 m deep instead of over 2 m, with a flat bed and banks
  standing clear of the water. A tank can wade it, slowly.
- Six fords cross it: gravel bars where the water runs only knee to waist deep, at the road
  crossings and at a few more places along it. They show as paler water, give the tracks good
  grip (the speed readout says ON GRAVEL), and let you cross at a fair speed.
- Churned-up mud on the water no longer stands up out of it in brown lumps.

## 0.16.1
- Fording the river: tanks and trucks throw up muddy spray and a bow wave off their tracks, stir
  a brown cloud of mud up from the bed behind them, and splash and slosh as they go. The deeper
  the water and the faster you drive, the bigger the splash. Streams make a smaller one.
- The water drags at the hull: the deeper it is, the slower you go.
- Coming out, the tracks are caked in mud. They leave dark muddy prints and fling clods of mud
  for about 60 m until it wears off.

## 0.16.0
- Track marks: every tank, armoured carrier and truck leaves prints in the ground that stay for
  the whole battle. They're dark and deep in mud, plain in sand, torn into the grass, and only
  faint dusty prints on a road that fade after a couple of minutes. In a sandstorm the sand
  slowly drifts over them.
- The ground now matters when you drive: road, hard dirt, sand, wet sand, grass, mud and rock
  each have their own grip. Soft sand and mud are slower to get going on, cap your top speed,
  take longer to stop on and make the tank slide in a turn. Trucks bog down in them far worse
  than tanks. The speed readout shows what you're driving on, and mud and wet sand throw up no
  dust.
- The commander's MOVE and BACK orders now work in 10% steps. MOVE sets off at 30% and adds 10%
  with each tap. BACK takes 10% off and stops the tank at the bottom. From a stop, BACK reverses,
  faster with each tap, and MOVE then eases the reverse off. The driver panel shows the speed
  asked for, forward or in reverse.

## 0.15.3
- A recorded warning buzzer in the turret for crew alerts that have no voice recording yet.

## 0.15.2
- Recorded crowds: an angry mob shouting and jeering round the tank (fifteen variations), and
  screaming, scattering panic when the shooting starts (twenty variations).
- Recorded crackle and roar of burning tyres, wrecks and houses when you pass close to a fire.
- Recorded laser rangefinder beeps when you lase a target, and a heavy switch click when you change station, view or zoom.

## 0.15.1
- Recorded sounds for a building collapsing, the tank crushing walls and wrecks, and the stray dogs
  barking and yelping, in place of the synthesized stand-ins.

## 0.15.0
- Choose the conditions on the main menu: as briefed, clear, dust storm, sandstorm, fog or night.
  They apply to any mission.
- Night: moonlight and stars, the ground dark beyond a few hundred metres, gun flashes and fires
  lighting it up. Your thermal sight sees as well as by day.
- Dust storm: the wind up and dust streaming past, the far side of the valley gone. Fog: thick
  grey, everything looming out of it at close range.
- Weather cuts both ways. In darkness, dust, sand or fog the enemy spots you at a fraction of the
  usual range, though your thermal sights see much further than theirs. But firing gives you away:
  a gun's flash lets them see the firer from much further off for a few seconds.

## 0.14.0
- The Balkan valley is wilder. Thick woods of pine and beech stand on the hillsides, with clearings
  between them; streams run down the side valleys to the river, with stones and reeds along their
  banks; and the hills at the edge of the map break into a ragged ridgeline.
- Far mountains, snow on the high peaks, stand all round the horizon, fading into the haze when
  the weather closes in.
- Wildlife: herds of roe deer graze at the edges of the woods. They lift their heads at the sound
  of an engine, stare, then bound away together; the bucks carry antlers. Wild boar root in the
  undergrowth and crash off grunting when anything comes close. Gunfire sends them all running.
- New sounds: a roe deer's alarm bark and a boar's grunt.

## 0.13.0
- Packs of wild dogs roam every town and village now, the desert town and the Balkan villages as
  well as Mogadishu.
- Vultures come to the dead. They gather high overhead and wheel in slow circles, then glide down
  one by one to feed, hissing and squabbling over the bodies, wings half spread. Drive close or fire
  a shot and they lift off with heavy wingbeats and go back to circling until it's quiet again.
  In the Balkan hills it's crows.
- Flies buzz in a little cloud over bodies that have lain a while; get close and you hear them.
- The dead now lie a couple of minutes before they're gone, so the field after a fight looks like
  one.
- New sounds: wingbeats, vultures squabbling, a crow's caw and buzzing flies.

## 0.12.0
- The streets throw things. An angry crowd round the tank stoops for stones and bottles and lets
  fly: a rock clangs off the armour and drops away, a bottle bursts into glinting shards.
- Children and teenagers dare each other: one runs up close, hurls a stone or a bottle at the tank
  and runs off laughing.
- When the shooting starts, a few hot-heads throw one last stone at the tank before they run.
- New sounds: a stone on armour, a bottle smashing, a stone clattering on the ground and the swish
  of a throw.

## 0.11.0
- People under fire act like it. Rounds striking near a crowd send it scattering: some run for
  the nearest wall or doorway and crouch behind it, some throw themselves flat and crawl to cover
  or out of the line of fire, some zigzag away bent double, and the most frightened freeze where
  they stand with their hands over their heads. Children run with a grown-up and hide with them.
  When the shooting stops they wait a while, then carefully get up.
- Seeing someone shot nearby frightens bystanders far more than the noise of a gun, and a main-gun
  round panics a whole neighbourhood.
- Enemy soldiers who are pinned down crawl to better cover or shift sideways instead of lying in
  the open. A squad that has lost men and is still under heavy fire can break and fall back.
- Ruined houses are solid: soldiers, civilians, dogs and trucks no longer walk or drive through
  standing wall sections; they go through doorways and holes. Only tanks smash their way through.
- People no longer walk through parked vehicles, rocks, palms, tyre stacks or wrecks, and in a
  crowd they keep a little apart instead of standing inside one another.

## 0.10.0
- Houses come apart piece by piece. A house stays one solid until a shell hits it or a tank drives
  into it; then it's built from its real parts: walls in sections, door and window openings with
  glass in the windows and a door in the doorway, a floor between the storeys, and the roof.
- A shell knocks a ragged hole in the wall where it strikes, the bricks round it flying. Glass
  near a blast shatters into glittering shards (a new sound), and doors are blown off their
  frames. Machine-gun fire chips at a wall, smashes windows and can knock a door in.
- Each storey carries what's above it. Blow out enough of a storey's walls and everything above
  it comes down: the walls of the upper floor tumble in big broken blocks, the floor falls through,
  and the roof caves in. Gunmen on the roof come down with it. On a Balkan house the tiled roof
  and its gable ends fall in too.
- Drive your tank into a house and you go straight through it: the wall bursts into bricks ahead
  of the hull, the door goes, the glass breaks, and a big enough hole brings the roof down behind
  you.
- When too much is falling at once, the extra rubble flies as loose debris rather than slowing
  the game down.

## 0.9.0
- Real physics for brick walls (the first step toward buildings that come apart piece by piece).
  A yard wall is solid until it's hit; then it turns into brickwork, courses of bricks with
  staggered joints, and the bricks round the hit fly loose. They tumble, bounce, stack on each
  other and come to rest in heaps; bricks left with nothing under them fall in turn, so a shell
  leaves a ragged hole with the wall above it slumping in.
- Drive through a wall and the hull bulldozes it: bricks burst out ahead of you, and a heap in
  your way is shoved aside.
- Bricks stop rounds: machine-gun fire chips bricks and knocks them out one by one (the .50 cal
  faster), a main gun round blasts a hole, and loose bricks and rubble catch rounds too. Blasts
  close to brickwork throw its bricks.
- Bricks at rest drop out of the physics, only so many move at once (fewer on Low graphics), and
  when there are too many, the oldest broken wall settles into a heap of rubble.

## 0.8.0
- The streets are full of people, and every one is somebody: children, teenagers, adults and
  elders, men and women, short and tall, thin and heavy. Children dart about, elders walk slowly
  with a stoop. Women in Mogadishu wear bright dresses and headscarves, in the desert town the
  black abaya, men there the dishdasha and keffiyeh; the Balkan villagers dress plainly; the old
  are grey.
- They have tempers too. The calm go about their business and stop to talk in little groups,
  taking turns, hands going, now and then a laugh. The curious come to look at your tank from a
  safe distance and point it out (and back off if you come close). The angry mob it. The timid run
  at the first shot. Children play, chasing each other about.
- When the shooting starts: screams, someone shouting "Run!", mothers calling their children in.
  They run, then crouch down, crying or praying. The wounded crawl and call for help. Once it's
  quiet, people come back to kneel by the dead and mourn them. In the smoke of a fire they cough;
  a blast close by makes them gasp; old men mutter as the tank goes by.
- They speak the language of the place: Somali in Mogadishu, Bosnian in the Balkans, Albanian in
  Kosovo, Iraqi Arabic in the desert town, where townspeople now fill the streets too (Town
  Assault, The Breach).
- 54 new sounds to record (placeholders for the cries, screams and laughs until then): see
  docs/CIVILIANS.md, the dialogue sheet, with every line, what it means and when it's heard.

## 0.7.2
- Shells striking armour recorded (five takes): the clang and ring of a hit on a tank.
- Ricochets recorded: tank rounds glancing off armour (five takes), and bullets pinging and
  whining off the ground, rock and armour (five takes).
- Bullets pinging off the tank's armour (16 takes) and rounds cracking past overhead (five
  takes) recorded.
- Rounds striking soldiers (9 takes) and soldiers hitting the ground (five takes) recorded.
- The artillery's shells whistle in (five takes), cut off just as they land.
- The A-10's pass recorded (five takes): the turbofans' whine and roar as it comes in on its run.

## 0.7.1
- Spent brass recorded (ten takes): the cases and links tinkling down onto the turret roof as the
  machine guns fire.
- The enemy's tank guns recorded (eight takes), in place of a filtered copy of our own.
- The fighting vehicles' 30 mm autocannons recorded (10 takes).
- The enemy's heavy machine guns (16 takes) and rifles (15 takes) recorded.
- RPG launches recorded (five takes): the pop and the whoosh of the rocket.
- Explosions recorded: big ones (vehicles going up, five takes), small ones (shells bursting,
  five takes), and kinetic rounds thumping into the ground (five takes).

## 0.7.0
- Three campaigns, three missions each, opening one after another as you win them (NEXT
  MISSION on the debrief):
  - **Desert Storm, 1991**: *The Breach* (G-Day: break the dug-in line at dusk, then push north),
    *Sandstorm* (the Republican Guard counterattacks out of a storm you can barely see through;
    the thermal sight sees much farther) and *The Oil Fields* (hunt their tanks among burning
    wellheads under a black sky).
  - **Somalia, 1993**: *The Market Road* (into Mogadishu through the market), *The Crash Site*
    (hold round a downed helicopter for five minutes as the militia come from every street) and
    *The Run to the Stadium* (break out through the city).
  - **Yugoslavia, 1996–99**: *Checkpoint Alpha* (hold the valley road), *The Valley Road* (get an
    aid convoy through the ambushes; it halts when armour is close ahead) and *The Village on the
    Hill* (clear a burning village).
- Mogadishu is a new map: a dense city of over a thousand brick houses, one and two storeys, in
  walled yards down narrow alleys. Burning tyre barricades and burnt-out cars, heaps of rubble,
  rubbish everywhere, palms, smoke columns over the rooftops, the sea along the shore.
- Brick houses and yard walls come apart when they're shot or driven into. Walls burst into
  bricks and broken blocks, and houses throw blocks of wall and showers of bricks from all the way
  up as they fall. Whoever is next to them gets hurt, and gunmen on the roofs fall.
- The streets are full: crowds go about their business, mob your tank shouting and shaking their
  fists, and scatter screaming when the shooting starts. Wild dogs roam in packs, go to the dead,
  bark at you and bolt from gunfire. Gunmen pop up on the rooftops to shoot, many with RPGs, and
  militia rush the objective in short dashes.
- Rules of engagement: every civilian your platoon kills costs 150 points and draws a "check fire!"
  on the radio, and too many lose the mission.
- The Balkans is a new map too: wooded hills, a river down the valley, red-roofed villages with a
  church, farms, burnt-out houses, haystacks, pine forests.
- Weather: dusk, a sandstorm with blowing dust, the oil fires' black sky, overcast.
- Engine start recordings: five takes of the turbine spooling up. And the hum inside the crew
  compartment (five takes), heard under everything when you're inside the tank, and the wind
  past an open hatch (five takes); and the main gun as it sounds from inside the turret (eight
  takes, cut from five recordings), and the wingmen's guns far off across the valley (five
  takes). The loader is heard at work (five takes): the round out of the rack and rammed home,
  and the breech slamming shut just as he calls it up.
- Single .50 cal shots recorded (nine takes); the enemy's heavy machine guns use them too, off
  at a distance, until they have recordings of their own. Single 7.62 mm shots too (twelve
  takes), which the enemy's rifles use the same way.
- New sounds to record (placeholders for now): `brick_debris`, `dog_bark`, `dog_yelp`,
  `crowd_shouting`, `crowd_panic`, `fire_crackle`, and six radio calls for the campaigns.

## 0.6.0
- Fire support. In the tank battle, the town, holding the line and free drive, the commander can
  call in the battalion's guns (ARTY, or B) and an A-10 strike (AIR, or N). Lay the sight on the
  spot and call it: the laser marks it, on the ground, in the sights and on the platoon map.
- Artillery: the battery takes a while to lay its guns, calls "shot" and "splash", and six shells
  come whistling down round the spot. It needs a minute to reload.
- Air strike: the jet takes longer. Keep the laser on the spot as it comes in, or the pilot loses
  it and goes round, and gives up after two passes. When he has it he rolls in low over you and
  drops one big bomb. Ninety seconds to rearm.
- The whole exchange is on the radio, recorded: the request, "Steel, fire mission, copy", "danger
  close" when it's near your own tanks, "Spot, captured", "Cleared hot", "Rolling in, weapon away".
- Two new sounds to record (placeholders for now): the incoming shell's whistle
  (`shell_incoming`) and the jet's pass (`jet_pass`).

## 0.5.2
- The platoon speaks. Your orders from the PLATOON map go out over the radio in your voice:
  formations (wedge, line, column, echelon), follow me, halt and hold, move to the marked grid,
  weapons free, hold fire and full speed. A wingman answers once you've finished.
- Wingmen call their kills ("Sabre, target destroyed") and report when they're knocked out,
  waiting for the line on the air to finish.
- "Roger, wilco" and "Moving now" are recorded now.
- Cleaner crew voices: every recorded line was checked word by word. Takes that said the wrong
  thing are gone, and the stray words some had before or after the line are cut off.
## 0.5.1
- A main gun round into a house throws out a spray of broken brick that wounds and kills troops
  close by, in cover or not. Put one into the corner they're hiding behind: it sweeps round both
  walls, carries farther and knocks the corner out.
- Three new sounds to record (placeholders for now): a bullet striking a body (`body_hit`), a body
  hitting the ground (`body_fall`, when a soldier falls dead, is thrown down or dives) and a
  bullet's ricochet whine (`bullet_ricochet`, when rounds glance off the ground, rock or armour).

## 0.5.0
- The infantry come alive. Soldiers are jointed figures now, and they walk, run, crouch-run, kneel,
  go prone and crawl, with their weapons shouldered, carried at the port or laid along the ground.
- Under fire they act like soldiers. On contact most dash for cover (round the corner of a house,
  behind a big rock or a wreck) and lean out to shoot, then duck back. Rounds cracking past or
  kicking up the dirt beside them pin them down: they go to ground, shoot less often and less
  well, and stay down until it's quiet. RPG gunners fire and move.
- They hurdle low rocks and scrub at a run, dive into the dirt when pinned, and throw themselves
  aside out of a vehicle's path (the slow ones get run over).
- Wounds: a leg hit puts a soldier down, crawling for cover and still shooting from where he lies;
  an arm hit slows his shooting. The dead fall the way the shot pushed them, forward or on their
  backs, and lie there.
- Blasts throw soldiers through the air, tumbling, to land hurt, stunned or dead; close to a shell
  arms and legs are torn off and fly. Heavy machine-gun hits can take a limb off too, and knock a
  man back. A tank's muzzle blast knocks down anyone in front of the gun.
- Machine-gun fire hits harder on everything: bullets kick up spurts of dirt and pock the ground,
  chip and pock walls (the marks go when the wall comes down), spark off rock and armour, and glance
  off at a shallow angle, tracers and all.
- In the thermal sight the dead cool off over a minute or so.

## 0.4.12
- The commander's hand-off is a proper fire command now: "Gunner, sabot, tank!" for a tank,
  "Gunner, HEAT, PC!" (four takes) for a fighting vehicle or truck, "Gunner, coax, troops!" (four
  takes) for infantry, and the gunner answers
  "Identified!" (four takes) once the commander has finished, then fires. The lines no longer
  cut each other off.
- When DESIG finds nothing under the commander's sight, the gunner says "No target!" (four takes).
- Damage reports are spoken after the hit call, instead of a buzzer: "Track damaged!" from the
  driver, "Turret drive's out!" from the gunner (four takes each), and "Bail out!" (four takes)
  when the tank is knocked out.
- In the tank battle each wave is called on the radio: "Contact! Enemy armour, north!" (four
  takes). Holding the line, every wave is called by direction ("Enemy advancing, east / west /
  centre!") and a breach by "Enemy vehicle through the line!", four takes each.
- On the practice range the range officer now speaks: "Drive through the orange gates." at the
  start, "Firing point. Stop and engage." at each firing point and "Targets down. Drive on."
  once they are cleared.
- "Target! Cease fire." is spoken on every kill (four takes), and only once per kill: it was
  shown twice when the gunner's target died.
- "We're hit!" is spoken when a round strikes the tank (four takes); the damage report follows it.
- "Contact front!" (four takes) is called when an enemy gun opens fire, at most every 45 seconds
  and never over another call.

## 0.4.11
- The loader calls "HEAT up!" (four takes) when a HEAT round is ready, so every round type now
  has its own call; and four more takes of "Sabot up!" (eight in all).
- The loader warns when a round type runs low: "Sabot low!" / "HEAT low!" / "HE low!" (four takes each) when
  three of that round are left, with SABOT LOW: 3 LEFT on screen (HEAT and HE show the warning too), and
  "Sabot out!" / "HEAT out!" / "HE out!" (four takes each) when the last round of that type goes into the
  breech, with SABOT OUT: LAST ROUND UP on screen.

## 0.4.10
- "Driver, back up." is spoken now (four takes), so all three orders to the driver have voices.
- Four more takes each of "Driver, move out." and "Driver, stop." (nine of each), so the
  commander's orders to the driver vary more.

## 0.4.9
- The gunner calls "On the way!" (five takes) with every main gun shot, and sabot and HE shots
  get their own calls (four takes each). The screen names the round fired (SABOT, ON THE WAY!).

## 0.4.8
- The loader calls the round he has loaded: "Sabot up!" (four takes) and "HE up!" (three) are
  spoken when those rounds are ready, and the screen says which round is up (SABOT UP!, HEAT UP!, HE UP!).

## 0.4.7
- "Gunner, sabot, tank!" is spoken (five takes) when you hand an enemy tank to the gunner with
  DESIG.

## 0.4.6
- "Driver, stop." is spoken now too (five takes) when you stop the driver from the weapon
  stations.
- The commander's "Fire!" is spoken (ten takes) when you hand the gunner a vehicle or troops
  with DESIG.

## 0.4.5
- The first crew voice: "Driver, move out." is spoken when you send the driver off from the
  weapon stations (five takes). A new crew line now cuts off the one before, as on one intercom.
- Recordings load much faster at start-up: every sound has its first recording ready in under a
  second (the engine and tracks first), so you no longer hear placeholders at the start.

## 0.4.4
- The commander's .50 cal on the CROWS sounds real: recorded bursts, chained while you hold
  the trigger, the deep thud of each one echoing out when you let go.

## 0.4.3
- Twelve different shell ejections now: each shot picks one, from a single heavy clank to a
  spent stub clattering and bouncing across the turret floor.

## 0.4.2
- After each main gun shot you hear the breech drop open and the spent stub clang out: a
  recording now, two takes, instead of the synthesized clank. The same when the loader swaps a
  round for a different type.

## 0.4.1
- The coaxial machine gun and the loader's M240 sound real: recorded bursts, one after another
  while you hold the trigger, with the last ringing out and echoing when you let go.

## 0.4.0
- Buildings take damage before they fall: shells punch holes in the walls (sabot clean holes,
  HE and HEAT big ragged ones), masonry chunks fly, the walls blacken as the damage mounts, the
  top floor crumbles into a heap beside a badly hit house, and finally it comes down in a cloud
  of dust. Blasts close by damage them too. Houses are tougher: HE takes several shots.
- Rocks stop rounds (cover for infantry behind them), chip and throw dust when hit, and shatter
  into rubble after enough hits or a big blast. Tanks crush the small ones.
- Scrub and palms: blasts scorch the scrub black, flatten it and leave it smouldering, and burn
  and blow over palms; heavy rounds and the .50 cut palms down; tanks flatten both.

## 0.3.1
- Real sounds: the M1's turbine at idle and under load, the turret drive, the tracks and the
  120 mm main gun are now recordings instead of synthesized placeholders, with several takes of
  each: ten different gun shots, and each battle picks a fresh take of the engine, turret and
  track loops.
- The gun heard from inside the turret, from far away, and the enemy's cannon use the main gun
  recordings, muffled and pitched to suit, until they get recordings of their own.

## 0.3.0
- A minimap on the HUD: 400 m round your tank, turned so the way you're looking is up. It shows
  the ground, roads and buildings, your platoon, enemies spotted in the last few seconds, mission
  objectives and the next practice gate, and your turret's line and field of view. Switch it off
  in Options → Minimap.

## 0.2.2
- The menu shows the version and build next to the title, and a What's New panel lists the
  changes in the version you have.

## 0.2.1
- Fixed: in battle, tanks and other vehicles were drawn where they started instead of where they
  are, and their tracks didn't turn. Every vehicle now moves on screen, with its tracks and road
  wheels animated when it's near you.
- The outside camera no longer goes through rocks, walls or rises: it stops in front of them and
  lifts over a rock it's beside.
- Dust and smoke are see-through, and fade away right in front of the camera, so the dust behind a
  moving tank no longer looks like boulders.
- The thermal sight sees through smoke, dust and haze, as a real one does: only fire, embers and
  hot fragments show through. Burning wrecks stay white-hot until they cool.

## 0.2.0
- Explosions are bigger and alive: a fireball of polygons that burns white-hot, orange, red and
  then to soot; secondary blasts; a shockwave of dust along the ground; tumbling shards of metal
  and rock that bounce across the desert, some trailing fire; glowing embers; billowing smoke.
- Explosions scorch the ground: a burn scar stays where it happened, smouldering with smoke and
  flickering embers for a minute or more. Burning wrecks smoulder on after their flames die.
- Firing the main gun jolts the whole tank: it shudders, rocks back on its suspension, and the
  sights and camera shake with it. Machine guns buzz it, hits and nearby blasts shake it.
- On Android the phone vibrates with the gun, hits and blasts nearby (Options → Vibration).

## 0.1.0
First version.
- An M1A2 Abrams in low-poly, with tracks laid link by link round the running gear: the road
  wheels ride their suspension over the ground, the belt follows them and circulates as the tank
  drives, opposite ways in a pivot turn.
- Five crew stations: driver, gunner (120 mm, coax, laser rangefinder and ballistic computer,
  thermal sight), commander (CROWS .50, hunter-killer), loader (M240) and platoon command map.
- Missions: practice range (start here), gunnery range, tank battle, town assault, hold the line,
  free drive.
- Every sound has a synthesized placeholder; drop recordings into public/sfx/ to replace them
  (docs/SOUNDS.md lists names and prompts for ComfyUI).
- Automatic updates from GitHub releases, as in MachineGunner and P-51.
