<p align="center">
  <a href="https://opengamehub.github.io/imposter/"><img src="docs/banner.png" alt="Imposter. One phone, one secret word, one person faking it." width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/opengamehub/imposter/releases/latest"><img src="https://img.shields.io/github/v/release/opengamehub/imposter?label=release&color=ff4fa3" alt="Latest release"></a>
  <a href="https://github.com/opengamehub/imposter/actions/workflows/web.yml"><img src="https://github.com/opengamehub/imposter/actions/workflows/web.yml/badge.svg?branch=main" alt="Web build status"></a>
  <a href="https://github.com/opengamehub/imposter/actions/workflows/android.yml"><img src="https://github.com/opengamehub/imposter/actions/workflows/android.yml/badge.svg?branch=main" alt="Android build status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/opengamehub/imposter?color=5aa9ff" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://opengamehub.github.io/imposter/"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fopengamehub.goatcounter.com%2Fcounter%2F%252Fimposter.json&query=%24.count&suffix=%20plays&style=for-the-badge&label=%F0%9F%9A%80%20Play%20now&labelColor=2b1a5e&color=8b5cf6" alt="Play Imposter in your browser" height="36"></a>
  &nbsp;
  <a href="https://github.com/opengamehub/imposter/releases/latest/download/imposter.apk"><img src="https://img.shields.io/github/downloads/opengamehub/imposter/total?style=for-the-badge&label=%F0%9F%A4%96%20Android%20downloads&labelColor=12402a&color=2ea44f" alt="Download Imposter for Android" height="36"></a>
</p>

# Imposter

A word party game for 3 to 12 people and one phone, in the browser or on Android. Everyone sees the secret word except the imposter, who has to fake it.

- **One or two imposters** (two needs at least 5 players)
- **300 words in 12 categories**, plus your own words, with no repeats until they run out
- **Three levels**: on Easy the imposter gets a hint, on Medium the category, and on Hard nothing, with 15 seconds for each clue
- **Hold to flip**: letting go hides the word at once, so passing the phone gives nothing away
- **Fair starts**: recent starters sit out, and the direction around the table changes
- **Seat order**: drag the names to match how you sit
- **Scores** across rounds
- **Works offline**, with no ads or accounts. The browser version counts plays with [GoatCounter](https://www.goatcounter.com), which uses no cookies and also notes country and browser type; the app sends nothing

### How to play

1. **Add everyone's name** and pass the phone around. Each player holds the card to see their word.
2. **Give clues.** The game picks who starts. Take turns saying one word that fits the secret word.
3. **Vote.** Count to three, point at a suspect, and tap whoever got the most votes.
4. **Last chance.** The group must catch every imposter. Caught imposters get one guess at the word, and a right guess steals the win.

A group win gives each non-imposter 1 point. An imposter win gives each imposter 2 points.

The Android app needs Android 8.0 or later. Android asks you to allow installs from your browser the first time.

## Screenshots

| Players | Your card | Who goes first | Caught |
|:---:|:---:|:---:|:---:|
| <img src="docs/setup.png" alt="Player names, imposter count and word categories" width="200"> | <img src="docs/card.png" alt="A card that says you are the imposter" width="200"> | <img src="docs/spin.png" alt="A face looking around the table for the first player" width="200"> | <img src="docs/caught.png" alt="The imposter is caught and gets one last guess" width="200"> |

## Run it locally

Open `index.html` in a browser. There is nothing to install or build.

Run the tests with Node.js:

```sh
node --test test/*.test.js
```

## Build the APK

You need JDK 21 and the Android SDK. On macOS:

```sh
brew install openjdk@21
brew install --cask android-commandlinetools
sdkmanager "platforms;android-36" "build-tools;36.0.0"
./android/build.sh
```

On other systems, set `JAVA_HOME` and `ANDROID_HOME` before you run the script.

The first build creates your own signing key. Android refuses to install your build over the released app because the keys differ, so uninstall one before you install the other.

## How the code is organized

| Path | What it does |
|---|---|
| `src/words.js` | The words and their hints, grouped by category |
| `src/lines.js` | Lines that change from round to round |
| `src/rules.js` | Picks the word, imposters and starter, and scores a round |
| `src/main.js` | Screens, input and animation |
| `src/audio.js` | Sound effects, made with Web Audio |
| `src/plays.js` | Adds one to the public play count on the live site |
| `android/` | A small Android app that shows the same web game |
| `docs/` | Images for this page |

## Contribute

Read the [contributing guide](https://github.com/opengamehub/.github/blob/main/CONTRIBUTING.md). If you use an AI coding agent, it will find its instructions in `AGENTS.md`.

## Support

The game is free, with no ads. If you enjoy it, [buy me a chiya on Patreon](https://www.patreon.com/cw/AayushKalikote) 🍵 (that's Nepali milk tea).

## Release a new version

This part is for maintainers.

1. Raise `versionCode` and `versionName` in `android/AndroidManifest.xml`, and merge that to `main`.
2. Tag the commit with the same version: `git tag v0.0.2 && git push origin v0.0.2`.

GitHub Actions then builds the signed APK and adds it to a new release. The web version updates on every push to `main`.

## License

[MIT](LICENSE)
