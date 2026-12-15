# Civilian dialogue sheet

The people in the streets: who they are, what they do, and every sound and line they need. Make
each one in ComfyUI and drop it in `public/sfx/` as `<id>_00001.mp3` … (four or five takes each,
like the rest). Until a line is recorded, the game uses a synthesized cry, scream or laugh in its
place, or says nothing.

## Who they are

Every civilian is made up as they appear:

| | |
|---|---|
| **Age** | child (1 in 5), teenager (1 in 10), adult, elder (1 in 7) |
| **Sex** | man or woman, half and half |
| **Height** | children 0.52–0.72 of a man's height, teenagers 0.84–0.96, women 0.89–1.0, men 0.95–1.09 |
| **Build** | thin to heavy (0.84–1.32 wide); the heavy walk and run a little slower |
| **Pace** | children quick and darting; most adults steady; elders slow and stooped, and they can't run fast |
| **Voice** | each person's voice is pitched for them: children high, elders a little low, everyone a bit different |
| **Dress** | Mogadishu: men in shirts and trousers or a macawis (sarong), women in bright dresses and headscarves. The Balkans: dull, worn clothes; women in skirts, some in headscarves. The desert town: men in the dishdasha, some in a keffiyeh; women in the black abaya. Elders' hair is grey. |

And a temper, which decides what they do:

| Temper | Who | What they do |
|---|---|---|
| **Calm** | most adults and elders | Go about their business, stop to talk with neighbours in little groups. Run when the shooting gets close. |
| **Timid** | some adults, a few children and elders | Run at the first shot, cower longest, cry. |
| **Curious** | some adults, many teenagers | Come to look at the tank from 25–40 m, point it out, back off if it comes close. Run late. |
| **Angry** | some adults and elders (and whole crowds, in places) | Mob the tank, shouting and shaking their fists. Barely run. |
| **Playful** | most children | Chase each other about, laughing and shouting. |

What happens to them:

- **Talking**: two to four stand in a little circle, taking turns; the one talking uses their hands. Now and then someone laughs.
- **Playing**: children dash about near home, laughing and calling to each other.
- **Watching**: the curious drift over to look at the tank, and point.
- **Mobbing**: the angry ring the tank, shouting.
- **Shooting starts**: a scream, someone yells "Run!", a mother calls her children in; they run from it, then crouch down. Crouched, women, children and the timid cry; men pray.
- **Hit**: a cry of pain (a scream, from a child). The wounded crawl, groan and call for help.
- **Afterwards**: once it has been quiet a while, people go to the dead and kneel by them. Women keen; others cry.
- **Smoke**: anyone standing in a fire's smoke coughs. A blast close by makes them gasp.
- **Elders** mutter as the tank goes by.

Killing civilians costs 150 points each (and too many end a mission), so they are worth watching for.

## The sounds without words (for every place)

| id | When | Prompt |
|---|---|---|
| `civ_laugh_m` | a man laughing, talking with friends | man laughing heartily at a joke, outdoors in a street, no words |
| `civ_laugh_f` | a woman laughing | woman laughing warmly, outdoors in a street, no words |
| `civ_laugh_kid` | children at play | children giggling and laughing while playing, outdoors, no words |
| `civ_cry_m` | a man crouched in fear, or by the dead | man sobbing quietly in grief, outdoors, no words |
| `civ_cry_f` | a woman crouched in fear, or by the dead | woman crying and sobbing in fear and grief, outdoors, no words |
| `civ_cry_kid` | a frightened child | small child crying, frightened, outdoors, no words |
| `civ_scream_m` | shooting starts, a man | man yelling in terror, one short scream, outdoors |
| `civ_scream_f` | shooting starts, a woman | woman screaming in terror, one scream, outdoors |
| `civ_scream_kid` | shooting starts, or hit, a child | child screaming in fear, one scream, outdoors |
| `civ_pain_m` | a wounded man | wounded man groaning in pain, outdoors, no words |
| `civ_pain_f` | a wounded woman | wounded woman moaning in pain, outdoors, no words |
| `civ_wail_f` | a woman kneeling by the dead | woman keening and wailing in mourning over the dead, ululating grief, outdoors |
| `civ_gasp` | a blast close by | person gasping in shock, one sharp intake of breath |
| `civ_cough` | standing in the smoke of a fire | person coughing in thick smoke, outdoors |

## The spoken lines, in each place's language

Somali in Mogadishu (`_so`), Bosnian in the Balkans (`_bs`), Albanian in Kosovo (*The Village on
the Hill*: `_sq`), Iraqi Arabic in the desert town (`_ar`). The words below are a starting point:
if you can, have a native speaker check them, or ask the voice model for the idea in that
language rather than the exact words.

### Chatter (`civ_chatter_m_*`, `civ_chatter_f_*`): two neighbours talking, relaxed, 3–5 s

| | Man | Woman |
|---|---|---|
| Somali | *Suuqa maanta waa mashquul. Qiimuhu wuu kacay.* (The market's busy today. Prices have gone up.) | *Carruurtu waa fiican yihiin, Ilaah mahadii.* (The children are well, thank God.) |
| Bosnian | *Jesi čuo? Opet nema struje. A cijene, ne pitaj.* (Did you hear? No power again. And prices, don't ask.) | *Djeca su dobro, hvala Bogu. Hajde na kafu.* (The kids are fine, thank God. Come for coffee.) |
| Albanian | *A ke dëgjuar? Prapë s’ka rrymë.* (Have you heard? No electricity again.) | *Fëmijët janë mirë, falë Zotit.* (The children are well, thank God.) |
| Arabic | *Shlonak? Is-suq il-yom ghali kulish.* (How are you? The market's very dear today.) | *Il-wilid zeinin, il-hamdulillah.* (The children are fine, thank God.) |

Ordinary talk works best: more takes, different subjects (bread, water, a wedding, the heat,
someone's cousin), so a street of people doesn't repeat itself.

### The rest

| id (+ `_so` `_bs` `_sq` `_ar`) | Who, how | Somali | Bosnian | Albanian | Iraqi Arabic | Meaning |
|---|---|---|---|---|---|---|
| `civ_kids_` | children shouting at play, laughing, 2–3 s | *Kaalay! Kaalay! Qabo!* | *Hajde! Uhvati me!* | *Eja! Më kap!* | *Ta‘al! Ilzamni!* | Come on! Catch me! |
| `civ_run_` | a man yelling to everyone to run, panicked | *Orda! Orda!* | *Bježite! Bježite!* | *Ikni! Ikni!* | *Ihrabu! Yalla, ihrabu!* | Run! Run! |
| `civ_help_` | a wounded man calling for help, weak, desperate | *I caawiya! I caawiya!* | *Upomoć! Pomozite mi!* | *Ndihmë! Më ndihmoni!* | *Sa‘iduni! Sa‘iduni!* | Help! Help me! |
| `civ_child_` | a mother calling her children in, frightened | *Carruurta! Gudaha gala, dhaqso!* | *Djeco! Unutra, brzo!* | *Fëmijë! Brenda, shpejt!* | *Ya wilid! Jawwa, bsur‘a!* | Children! Inside, quick! |
| `civ_angry_` | a young man yelling at the soldiers | *Iska taga! Dalkayaga ka baxa!* | *Idite odavde! Odlazite!* | *Ikni nga këtu! Largohuni!* | *Imshu! Itla‘u min hnaa!* | Go away! Get out (of our country)! |
| `civ_look_` | a teenager pointing out the tank, excited | *Eeg! Taangi!* | *Gledaj, tenk!* | *Shiko, tank!* | *Shuf! Dabbaba!* | Look! A tank! |
| `civ_god_` | someone crouched, praying as the shells land | *Ilaahow! Ilaahow naga badbaadi!* | *Bože moj! Bože, sačuvaj!* | *O Zot! O Zot i madh!* | *Ya Allah! Ya Rabb!* | Oh God! God save us! |
| `civ_elder_` | an old man muttering as the tank goes by | *Dagaal mar kale…* | *Opet rat… opet.* | *Përsëri luftë…* | *Harb marra thanya…* | War again… |

So, 14 wordless sounds and 40 spoken lines (10 lines in 4 languages): 54 in all. The ones heard
most are the screams, the laughs, `civ_kids_*`, `civ_chatter_*` and `civ_run_*`: start there,
with Somali, since Mogadishu is where the crowds are.

## Recording tips

- Voices, not voice-over: they're heard in the street, 10–60 m away. Record them dry and close;
  the game adds the distance.
- Several people for each line: different ages and voices. A woman's line by several women, a
  child's by several children. The game also pitches each take to the person speaking.
- Crying, wailing and chatter are better long (3–5 s); screams, gasps and shouts short (under 1.5 s).
- If the model makes music or adds a beat, add "no music" to the prompt.
