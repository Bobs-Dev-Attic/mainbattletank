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
the Hill*: `_sq`), Iraqi Arabic in the desert town (`_ar`), Ukrainian in Ukraine (`_uk`), Polish in the village at the
NATO border (`_pl`; the refugees crossing the bridge speak Ukrainian), Dari in Afghanistan (`_prs`)
and Pashto in the Pashtun valleys (*The Supply Road*, *Operation Magistral*: `_ps`). In the village
in *The Tree Line* (eastern Ukraine) nearly half the people speak Russian (`_ru`), the rest Ukrainian. The newer
languages are in docs/placeholder-voices.csv, with what each line means; Pashto and Dari are
written in a Latin spelling, as the Arabic is. The words below are a starting point:
if you can, have a native speaker check them, or ask the voice model for the idea in that
language rather than the exact words.

### Chatter (`civ_chatter_m_*`, `civ_chatter_f_*`): two neighbours talking, relaxed, 3–5 s

| | Man | Woman |
|---|---|---|
| Somali | *Suuqa maanta waa mashquul. Qiimuhu wuu kacay.* (The market's busy today. Prices have gone up.) | *Carruurtu waa fiican yihiin, Ilaah mahadii.* (The children are well, thank God.) |
| Bosnian | *Jesi čuo? Opet nema struje. A cijene, ne pitaj.* (Did you hear? No power again. And prices, don't ask.) | *Djeca su dobro, hvala Bogu. Hajde na kafu.* (The kids are fine, thank God. Come for coffee.) |
| Albanian | *A ke dëgjuar? Prapë s’ka rrymë.* (Have you heard? No electricity again.) | *Fëmijët janë mirë, falë Zotit.* (The children are well, thank God.) |
| Arabic | *Shlonak? Is-suq il-yom ghali kulish.* (How are you? The market's very dear today.) | *Il-wilid zeinin, il-hamdulillah.* (The children are fine, thank God.) |

Ordinary talk works best: more takes, so a street of people doesn't repeat itself. The
chit-chat below gives them things to talk about.

### Chit-chat (`civ_chat_*`, `civ_reply_*`): people talking in the street, 1–3 s

People in a little group take turns: one makes a remark of their own, and the next often answers
it with a short reply. Each remark is for one kind of voice (men's, women's, an old man's), on
the everyday things neighbours talk about. The meaning is the same in every language, except where
the place changes it (the heat in Mogadishu and Iraq, the cold in the Balkans; where the cousin
sends money from). Until a line has a recording, the plain chatter line above is said in its place.

| id (+ `_so` `_bs` `_sq` `_ar`) | Who | Somali | Bosnian | Albanian | Iraqi Arabic | Meaning |
|---|---|---|---|---|---|---|
| `civ_chat_m_market_` | a man, grumbling to a neighbour about prices, casual | *Suuqa maanta qiimuhu aad buu u sarreeyaa.* | *Na pijaci je danas sve skupo.* | *Në treg sot çdo gjë është shtrenjtë.* | *Is-suq il-yom kullshi ghali.* | Prices at the market are very high today. / Everything at the market is expensive today. |
| `civ_chat_m_power_` | a man, complaining to a neighbour, weary | *Korontadii mar kale way go’day.* | *Opet nema struje. Treći put ove sedmice.* | *Prapë nuk ka rrymë. Për të tretën herë këtë javë.* | *Il-kahraba ingita‘at marra lukh.* | The electricity is off again. / No power again. Third time this week. |
| `civ_chat_m_football_` | a man, talking about last night’s football match, animated | *Ciyaarta xalay ma daawatay? Waa nala badiyay.* | *Jesi gledao utakmicu sinoć? Izgubili smo.* | *A e pe ndeshjen mbrëmë? Humbëm.* | *Shifit il-mubaraat il-barha? Khsarna.* | Did you watch the match last night? We lost. |
| `civ_chat_m_car_` | a man, telling a friend about his car, exasperated | *Gaarigaygu ma shidmayo. Baytariga mar kale.* | *Auto mi opet neće da upali. Akumulator.* | *Vetura nuk po ndizet prapë. Bateria.* | *Is-sayyara ma da-tishtighil. Il-batri marra lukh.* | My car won’t start. The battery again. / My car won’t start again. The battery. / The car won’t start again. The battery. / The car won’t start. The battery again. |
| `civ_chat_m_work_` | a man, telling a friend there is no work, tired | *Shaqo ma jirto. Maalin walba waan raadiyaa.* | *Nema posla. Svaki dan tražim.* | *S’ka punë. Çdo ditë kërkoj.* | *Maku shughul. Kull yom adawwur.* | There’s no work. I look every day. |
| `civ_chat_m_weather_` | a man, remarking on the weather to a neighbour, casual | *Kulaylka maanta wuu ka badan yahay shalay.* | *Hladno je jutros. Zima dolazi.* | *Bën ftohtë sot në mëngjes. Po vjen dimri.* | *Il-yom il-harr akthar min il-baarha.* | It’s hotter today than yesterday. / It’s cold this morning. Winter is coming. |
| `civ_chat_m_cousin_` | a man, sharing news with a friend, pleased | *Ina adeerkay ayaa lacag nooga soo diray Maraykanka.* | *Brat od tetke mi je poslao pare iz Njemačke.* | *Kushëriri më dërgoi pare nga Gjermania.* | *Ibn ‘ammi dazz-li flus min Amrika.* | My cousin sent us money from America. / My cousin sent me money from Germany. / My cousin sent me money from America. |
| `civ_chat_m_soldiers_` | a man, muttering to a friend about the soldiers, wary, low voice | *Askartan mar walba halkan way joogaan.* | *Opet ti vojnici. Svaki dan prolaze.* | *Prapë këta ushtarë. Çdo ditë kalojnë.* | *Hal-jinood kull yom ymurrun minnaa.* | These soldiers are always here. / Those soldiers again. They come through every day. / These soldiers again. They pass every day. / These soldiers come by here every day. |
| `civ_chat_f_children_` | a woman, chatting with a neighbour about her children, warm | *Carruurtu maanta dugsiga way tageen, Ilaah mahadii.* | *Djeca su danas otišla u školu, hvala Bogu.* | *Fëmijët shkuan sot në shkollë, falë Zotit.* | *Il-wilid raahaw lil-madrasa il-yom, il-hamdulillah.* | The children went to school today, thank God. |
| `civ_chat_f_cooking_` | a woman, telling a neighbour what she is cooking tonight, cheerful | *Caawa waxaan karinayaa bariis iyo hilib.* | *Večeras pravim pitu.* | *Sonte po gatuaj flija.* | *Il-lela da-atbukh timman w marga.* | Tonight I’m cooking rice and meat. / Tonight I’m making pita. / Tonight I’m cooking flija. / Tonight I’m cooking rice and stew. |
| `civ_chat_f_water_` | a woman, complaining to a neighbour, fed up | *Biyihii weli ma iman. Saddex maalmood.* | *Vode nema od jutros.* | *S’ka ujë që nga mëngjesi.* | *Il-mayy ma ija min is-subuh.* | The water still hasn’t come. Three days. / There’s been no water since this morning. / The water hasn’t come since this morning. |
| `civ_chat_f_wedding_` | a woman, excitedly telling a friend about a wedding | *Arooska Faadumo waa toddobaadka dambe!* | *Svadba je iduće subote! Šta ćeš obući?* | *Dasma është të shtunën tjetër! Çka do të veshësh?* | *Il-‘iris il-khamis ij-jaay! Shi-raah tilbisin?* | Fadumo’s wedding is next week! / The wedding is next Saturday! What will you wear? / The wedding is next Thursday! What will you wear? |
| `civ_chat_f_baby_` | a woman, sharing happy news with a neighbour | *Deriskayaga ayaa gabar dhashay.* | *Komšinica je rodila curicu.* | *Fqinja lindi një vajzë.* | *Jaaratna jaabat binit.* | Our neighbour had a baby girl. / The neighbour had a baby girl. |
| `civ_chat_f_flour_` | a woman, grumbling about prices, shaking her head | *Burku aad buu qaali u noqday.* | *Brašno je opet poskupjelo.* | *Mielli u shtrenjtua prapë.* | *It-taheen ghala marra lukh.* | Flour has got very expensive. / Flour has gone up again. |
| `civ_chat_f_clinic_` | a woman, telling a neighbour about her morning, tired | *Isbitaalka saf dheer baa yiil subaxdii oo dhan.* | *U ambulanti sam čekala cijelo jutro.* | *Prita në ambulancë gjithë mëngjesin.* | *Intidharit bil-mustawsaf is-subuh kulla.* | There was a long queue at the clinic all morning. / I waited at the clinic all morning. |
| `civ_chat_f_sister_` | a woman, telling a neighbour her sister is visiting, glad | *Walaashay ayaa berri noo imanaysa.* | *Sestra mi dolazi sutra iz Sarajeva.* | *Motra më vjen nesër nga Prishtina.* | *Ukhti jaaya baachir min Baghdad.* | My sister is coming to see us tomorrow. / My sister is coming tomorrow from Sarajevo. / My sister is coming tomorrow from Pristina. / My sister is coming tomorrow from Baghdad. |
| `civ_chat_e_old_` | an old man, reminiscing to a friend, slow, wistful | *Waagii hore, noloshu way ka fududayd.* | *Prije rata je bilo bolje, vjeruj mi.* | *Më parë ishte më mirë, besomë.* | *Zamaan chaanat id-dinya ahsan, sadgni.* | In the old days, life was easier. / It was better before the war, believe me. / It was better before, believe me. / Back then life was better, believe me. |
| `civ_chat_e_back_` | an old man, complaining about his aches, slow | *Dhabarkaygu wuu i xanuunayaa maalintii oo dhan.* | *Leđa me bole od jutros.* | *Më dhemb shpina që nga mëngjesi.* | *Dhahri da-yoja‘ni min is-subuh.* | My back has hurt all day. / My back has hurt since this morning. |
| `civ_chat_e_young_` | an old man, grumbling about young people, shaking his head | *Dhallinyarada maanta ma dhegeystaan.* | *Ova današnja omladina nikog ne sluša.* | *Të rinjtë e sotëm nuk dëgjojnë askënd.* | *Shabaab hal-yom ma yisma‘un kalaam ahad.* | Young people today don’t listen. / Young people today don’t listen to anyone. |
| `civ_chat_e_prayer_` | an old man, telling his friends it is time to pray, calm | *Waa waqtigii salaadda. Aan tagno.* | *Ezan je. Idem u džamiju.* | *Po thërret ezani. Po shkoj në xhami.* | *Hadha il-adhaan. Khalli nruuh nsalli.* | It’s time for prayer. Let’s go. / That’s the call to prayer. I’m going to the mosque. / That’s the call to prayer. Let’s go and pray. |

The replies, each in a man's voice (`_m_`) and a woman's (`_f_`):

| id (+ `m_` or `f_`, + language) | How | Somali | Bosnian | Albanian | Iraqi Arabic | Meaning |
|---|---|---|---|---|---|---|
| `civ_reply_a_` | surprised, “really?” | *Run miyaa?* | *Stvarno?* | *Vërtet?* | *Sudug?* | Really? |
| `civ_reply_b_` | agreeing, nodding | *Haa, haa. Run baad sheegtay.* | *Tako je, tako je.* | *Ashtu është, ashtu.* | *Ee, sahh, sahh.* | Yes, yes. That’s true. / That’s right, that’s right. / That’s how it is. / Yes, right, right. |
| `civ_reply_c_` | hopeful, a sigh | *Inshallah.* | *Ako Bog da.* | *Në dashtë Zoti.* | *Inshallah.* | God willing. |
| `civ_reply_d_` | amazed, “no way!” | *Maya! Ha i sheegin!* | *Ma, nemoj!* | *Mos e thuaj!* | *La, walla?* | No! You don’t say! / No way! / You don’t say! / No, really? |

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

So, 14 wordless sounds and 40 spoken lines (10 lines in 4 languages), and the chit-chat: 20
remarks and 4 replies in two voices, 112 lines in the 4 languages. The ones heard
most are the screams, the laughs, `civ_kids_*`, `civ_chatter_*` and `civ_run_*`: start there,
with Somali, since Mogadishu is where the crowds are.

## Recording tips

- Voices, not voice-over: they're heard in the street, 10–60 m away. Record them dry and close;
  the game adds the distance.
- Several people for each line: different ages and voices. A woman's line by several women, a
  child's by several children. The game also pitches each take to the person speaking.
- Crying, wailing and chatter are better long (3–5 s); screams, gasps and shouts short (under 1.5 s).
- If the model makes music or adds a beat, add "no music" to the prompt.
