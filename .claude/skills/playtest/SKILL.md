---
name: playtest
description: Plays Imposter in a real browser or on Android to check a visible change. Use after changing screens, input, words or the Android app.
---

# Playtest

Use whichever browser automation you have. If you have none, list the checks below for the user and say they were not run.

1. Open `index.html` at 412x824, the size of a common phone.
2. Add 5 players and choose two imposters.
3. Hold each card. It shows the word or "You are the imposter", and `#secret` is empty after you let go. A tap shorter than 450 ms does not unlock the next player.
4. Play three rounds: imposters caught with a wrong guess, caught with a right guess, and one imposter missed. Check the winner and scores each time.
5. Drag a name to another seat, and check that the pass order follows.
6. Reload and confirm that the names and their order are still there.

Done when all of that works, screenshots look right and the console has no errors.

For a change under `android/`, build with `./android/build.sh` and install it with `adb install -r android/imposter.apk`. Also check that Back asks before it quits a round, and leaves the app from the first screen.
