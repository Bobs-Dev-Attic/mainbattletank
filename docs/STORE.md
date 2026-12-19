# Google Play: store listing and Console answers

Everything to paste into the Play Console for the `play` build (`com.bobsdevattic.mbt`). The
images are rendered from the game by `node scripts/make-store-art.cjs` into `store/` (not kept in
git: upload them from there).

## Main store listing

**App name** (30 max): `Abrams MBT`

**Short description** (80 max):

> Command an M1A2 Abrams through seven campaigns, from Desert Storm to Kosovo.

**Full description** (4000 max):

> Take command of an M1A2 Abrams main battle tank and its platoon.
>
> Abrams MBT is a tank simulator built for phones. Drive, aim and fight from every crew station:
> the driver's seat, the gunner's sight with its laser rangefinder and thermal imager, the
> commander's hatch, and the loader choosing the next round. Then lead the platoon: give the other
> tanks their orders on the map and watch them find cover, go hull-down and shoot and scoot.
>
> SEVEN CAMPAIGNS, OVER THIRTY MISSIONS
> • Desert Storm, 1991: through the berm, sandstorms and burning oil fields.
> • Somalia, 1993: the streets of Mogadishu, the crash site and the run to the stadium.
> • Yugoslavia, 1996–99: checkpoints, bridges and keeping a fragile peace.
> • Afghanistan, 1987: mountain passes, valleys of tanks and Hind gunships.
> • Night operations: moonlight, gun flashes and the thermal sight.
> • Support operations: convoys, rescues, a refinery and a medevac under fire.
> • Combined arms: artillery, Apaches, A-10s and F-117s on call.
>
> A WORLD THAT REACTS
> • Ballistics with real drop, lead and armour that depends on where you hit.
> • Towns that crumble, trees that splinter and burn, ice that breaks under 60 tonnes.
> • Weather and seasons: rain, snow, sandstorms, fog, heat shimmer and night.
> • Towns full of people going about their lives, who flee, hide and fight fires, and the rules
>   of engagement that hold you to account.
> • Trains, traffic, livestock, wildlife and allied units sharing the battlefield.
>
> Plus a gunnery range, a fire-support range, a driving course and free drive to practise.
>
> No ads. No purchases. No accounts. No data collected. Plays offline.

## Graphics (from `store/`)

| Asset | File | Size |
| --- | --- | --- |
| App icon | `icon-512.png` | 512 × 512 |
| Feature graphic | `feature-1024x500.png` | 1024 × 500 |
| Phone screenshots | `shot-1.png` … `shot-8.png` | 1920 × 1080 (landscape) |

## Categorisation

- App or game: **Game**
- Category: **Simulation**
- Tags: tank, military, simulation, war, strategy
- Contact email: *(yours; Play shows it on the listing)*
- Website: https://github.com/Bobs-Dev-Attic/mainbattletank
- Privacy policy: https://github.com/Bobs-Dev-Attic/mainbattletank/blob/main/PRIVACY.md

## App content (Policy → App content)

| Form | Answer |
| --- | --- |
| Privacy policy | the URL above |
| Ads | No, the app contains no ads |
| App access | All functionality available without special access |
| Content rating | Fill in the IARC questionnaire honestly (below) |
| Target audience | 13–15, 16–17 and 18+ (not under 13); not designed for children |
| Data safety | No data collected; no data shared (see below) |
| Government app | No |
| Financial features | None |
| Health | None |
| News app | No |

### Content rating questionnaire (IARC)

Category: **Game**. The honest answers for what the game contains:

- **Violence:** yes. Realistic military combat between humans, from a vehicle: soldiers and
  vehicles are destroyed, people are killed by gunfire and explosions, with small amounts of blood
  shown. Civilians can be harmed or killed (the game penalises it).
- Sexual content, nudity: no. Bad language: no. Drugs, alcohol, tobacco: no.
- Gambling or simulated gambling: no.
- Users interact or exchange content: no. Shares location: no. Digital purchases: no.

Expect a rating around **Teen / PEGI 16** (some regions may rate it higher for realistic war).

### Data safety

- Does the app collect or share any of the required user data types? **No.**
- Is all data encrypted in transit? *(Not applicable: no data is sent)*
- Can users request data deletion? *(Not applicable: nothing is stored off the device)*

## Before production (new personal accounts)

A personal developer account created after November 2023 must run a **closed test** with at least
**12 testers** opted in for **14 days in a row** before it can apply for production access.
Upload the signed bundle (`abrams-mbt-play-aab`, from a version tag's CI run) to the closed testing
track, add the testers' Google accounts, and share the opt-in link.

## Upload key (once)

CI signs the Play bundle only when these three repository secrets exist (Settings → Secrets and
variables → Actions). Make the key on your own computer and keep the file and password safe, in a
password manager: losing it means asking Google to reset the upload key.

```bash
keytool -genkeypair -v -keystore mbt-upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 mbt-upload.keystore    # macOS: base64 -i mbt-upload.keystore
```

| Secret | Value |
| --- | --- |
| `ANDROID_UPLOAD_KEYSTORE_B64` | the base64 text |
| `ANDROID_UPLOAD_KEY_PASSWORD` | the password you chose (the same one for the store and the key) |
| `ANDROID_UPLOAD_KEY_ALIAS` | `upload` |

Then push a version tag (for example `v0.95.4`); the CI run attaches `abrams-mbt-play-aab`. In the
Console, keep **Play App Signing** on: Google holds the app's signing key and you sign uploads with
this upload key.
