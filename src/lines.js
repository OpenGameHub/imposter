// Lines the game picks from, so it does not say the same thing every round.
// Keep `crew` and `imposter` lines about the same length: a glance must not tell them apart.
(function (root) {
  'use strict';
  const LINES = {
    crew: ['Shh. Keep it to yourself.', 'You’re in on it. Say nothing.', 'Got it? Now look bored.', 'Don’t smile. They’re watching.', 'Remember it, then forget your face.', 'Someone here doesn’t know this.'],
    imposter: ['Act like you know.', 'Nod along. Copy the others.', 'Stay calm. Make something up.', 'Deep breath. You’ve got this.', 'Listen first, then bluff.', 'Look bored. Trust nobody.'],
    partner: ['Someone else is faking it too.', 'You’re not the only one lost.', 'One more person here has no clue.'],
    clue: ['Say one word about it. Don’t make it too easy.', 'One word. Enough to prove you know, no more.', 'Give us one word. Everyone is listening.', 'One word, and try not to blink.', 'What’s your word? Keep it sneaky.'],
    reveal: ['time to come clean', 'the table has spoken', 'any last words?', 'let’s see that card'],
    caught: ['Busted!', 'Caught!', 'Got you!', 'Nice try!'],
    groupWins: ['You got them!', 'Good eyes, everyone!', 'No fooling you lot!'],
    imposterWins: ['Fooled you all!', 'Got away with it!', 'You never saw it coming!'],
  };
  root.ImposterLines = LINES;
  if (typeof module === 'object' && module.exports) module.exports = LINES;
})(typeof window !== 'undefined' ? window : globalThis);
