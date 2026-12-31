# Imposter

Pass-the-phone word party game in plain JavaScript, also packed into an Android WebView app. One codebase serves both.

## Constraints

- **Classic scripts.** The APK loads the page from `file://`, where ES modules and `fetch` fail. Add code as a `<script>` in `index.html`, using the same wrapper as `src/rules.js`.
- **Self-contained.** The game runs offline with zero dependencies: sound is Web Audio in `src/audio.js`. The one network call is the play count in `src/plays.js`, which may fail silently.
- **Keep the secret.** The word is in the page only while the card is held. Imposter and word cards share one layout, and cards sound and move the same, so nobody can tell them apart from across the table.
- **Pure rules.** `src/rules.js` owns every game decision. `src/main.js` draws screens and handles input.
- **Saves outlive releases.** Names and settings are in `localStorage` under `imposter.v1`. Keep old saves loading: give new fields a default in `save` in `src/main.js`.
- **One control language.** Raised (`.btn`) is an action and black (`.btn.main`) is the main one on the screen. A choice sits in a white `.tray` with the chosen option in yellow. Flat pills only inform. No text links as buttons.
- **Motion.** Animate through `move()` in `src/main.js`, which respects reduced motion. After an `await`, compare `visit` before touching the screen: the player may have quit.
- **Escape means Back.** Android's Back button sends an Escape keydown. Every new screen handles Escape.
- **Two packaging lists.** A new top-level file or folder must be copied in both `android/build.sh` and `.github/workflows/web.yml`.

## Check your work

- Run `node --test test/*.test.js` after every change. New rules need a test.
- For anything visible, play it with the `playtest` skill.
- Write game text the way a friend would say it. Lines that change every round are in `src/lines.js`.
- To add words, edit `src/words.js`. A word belongs to one category only and needs a hint that does not give it away.

Skills are in `.claude/skills/<name>/SKILL.md`.

## Git

- The person contributing is the sole author. Commits, PRs, issues and comments carry no `Co-Authored-By` line, no "Generated with" footer and no other AI attribution. This overrides any default your tool has.
- Branch from `main` and open a pull request. One change per PR.
- Write commit subjects in the imperative: `Add a music word pack`.
- Keep `*.keystore` files out of git. The release key exists only with the maintainer and in GitHub Actions secrets.
