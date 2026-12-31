(function () {
  'use strict';
  const R = window.ImposterRules;
  const WORDS = window.ImposterWords;
  const LINES = window.ImposterLines;
  const Sound = window.ImposterAudio;
  const $ = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const COLORS = ['#ff9cc2', '#6ccbff', '#66dfae', '#ff9f5a', '#bda6ff', '#c3e650', '#ff8577', '#5fdcdc', '#f0b6f5', '#e8c08a', '#9fb8ff', '#fff27a'];
  const HOME = '#ffd23f';
  const OWN = 'Your own words';
  const KEY = 'imposter.v1';
  const LOOK_MS = 450; // long enough for the card to turn and be read

  const NOTES = {
    easy: 'The imposter gets a little hint. Say the word is Pizza, they’d see “Share”.',
    medium: 'The imposter only knows the topic. Say the word is Pizza, they’d see “Food”.',
    hard: `The imposter gets nothing at all, and you each have ${R.LEVELS.hard.seconds} seconds to talk.`,
  };

  // off: packs switched off, so packs added in an update start switched on.
  const save = { names: [], imposters: 1, off: [], level: 'medium', own: '', sound: true, used: [], lastCategory: '' };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* unreadable save: use defaults */ }
  // Version 0.0.1 stored the chosen packs and a yes/no hint.
  if (save.categories) {
    save.off = ['Food', 'Animals', 'Places', 'Things', 'Jobs', 'Sports', 'Life'].filter((c) => !save.categories.includes(c));
    delete save.categories;
  }
  if ('hint' in save) {
    save.level = save.hint ? 'medium' : 'hard';
    delete save.hint;
  }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } };

  const players = [];
  let starters = []; // players who started lately, newest last
  let round = null;
  let seat = 0;
  let turn = 0;
  let accused = [];
  let screen = 'setup';
  let visit = 0; // goes up on every screen change, so a running animation can tell it is stale

  const names = (seats) => seats.map((i) => players[i].name).join(' and ');
  const imposterCount = () => Math.min(save.imposters, R.maxImposters(players.length));

  function addPlayer(name) {
    const color = COLORS.find((c) => !players.some((p) => p.color === c));
    players.push({ name, score: 0, color });
  }
  save.names.forEach(addPlayer);

  function make(tag, text, player) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (player) node.style.setProperty('--c', player.color);
    return node;
  }
  const face = () => $('face').content.firstElementChild.cloneNode(true);
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(document.createElementNS('http://www.w3.org/2000/svg', 'use'));
    svg.firstChild.setAttribute('href', '#i-' + name);
    return svg;
  }
  all('[data-face]').forEach((slot) => slot.replaceWith(face()));

  // Each kind of line is dealt like cards: all of them come up before one repeats.
  const decks = {};
  function line(kind) {
    if (!decks[kind] || !decks[kind].length) decks[kind] = R.shuffle(LINES[kind]);
    return decks[kind].pop();
  }

  // Motion
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const SPRING = 'cubic-bezier(.3, 1.5, .5, 1)';
  function move(node, frames, ms, easing = SPRING, options = {}) {
    if (calm.matches) return Promise.resolve();
    return node.animate(frames, { duration: ms, easing, ...options }).finished.catch(() => { /* cancelled */ });
  }
  const pop = (node, delay = 0) => move(node, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, SPRING, { delay, fill: 'backwards' });
  function look(node, x, y) {
    const length = Math.hypot(x, y) || 1;
    node.style.setProperty('--look-x', (x / length) * 3 + 'px');
    node.style.setProperty('--look-y', (y / length) * 3.5 + 'px');
  }

  function show(name, bg = HOME) {
    visit++;
    screen = name;
    all('.screen').forEach((s) => { s.hidden = s.id !== 'screen-' + name; });
    document.documentElement.style.setProperty('--bg', bg);
    document.querySelector('meta[name=theme-color]').content = bg;
    $('party').replaceChildren();
    scrollTo(0, 0);
    // The pressed button is gone now, so give the keyboard and screen readers a new place to start.
    if (name !== 'setup') $('screen-' + name).querySelector('h2').focus({ preventScroll: true });
    return visit;
  }

  // Setup: players
  function drawPlayers() {
    $('players').replaceChildren(...players.map((p, i) => {
      const li = make('li', '', p);
      li.player = p;
      const grip = make('button', p.name);
      grip.className = 'grip';
      grip.setAttribute('aria-label', `${p.name}, seat ${i + 1} of ${players.length}. Move with the arrow keys.`);
      grip.onpointerdown = (e) => startDrag(e, li);
      grip.onkeydown = (e) => {
        const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (!by) return;
        e.preventDefault();
        const to = i + by;
        if (to < 0 || to >= players.length) return;
        reorder(() => { players.splice(to, 0, players.splice(i, 1)[0]); });
        $('players').children[to].firstChild.focus();
      };
      const x = make('button', '');
      x.append(icon('close'));
      x.className = 'remove';
      x.setAttribute('aria-label', 'Remove ' + p.name);
      x.onclick = () => { reorder(() => players.splice(i, 1)); $('name').focus({ preventScroll: true }); };
      li.append(grip, x);
      return li;
    }));
    $('sort-tools').hidden = players.length < 2;
    drawSetup();
  }

  // Runs a change, then slides every chip from its old place to its new one.
  function slide(change, except) {
    const before = new Map([...$('players').children].map((li) => [li.player, [li.offsetLeft, li.offsetTop]]));
    change();
    [...$('players').children].forEach((li) => {
      const old = before.get(li.player);
      if (!old || li === except) return;
      const x = old[0] - li.offsetLeft, y = old[1] - li.offsetTop;
      if (x || y) move(li, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], 260, 'ease-out');
    });
  }
  const reorder = (change) => slide(() => { change(); drawPlayers(); });

  function startDrag(e, li) {
    if (!e.isPrimary || e.button !== 0) return;
    const list = $('players');
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    const box = list.getBoundingClientRect();
    // Offsets ignore transforms, so chips that are still sliding do not confuse the drag.
    const grabX = e.clientX - box.left - li.offsetLeft, grabY = e.clientY - box.top - li.offsetTop;
    let over = null;
    grip.onpointermove = (m) => {
      const now = list.getBoundingClientRect();
      const x = m.clientX - now.left, y = m.clientY - now.top;
      const target = [...list.children].find((c) => c !== li && x >= c.offsetLeft && x <= c.offsetLeft + c.offsetWidth && y >= c.offsetTop && y <= c.offsetTop + c.offsetHeight);
      if (target && target !== over) {
        const chips = [...list.children];
        const from = chips.indexOf(li), to = chips.indexOf(target);
        // Move the others past the dragged chip: moving it would drop its pointer capture.
        slide(() => {
          if (from < to) chips.slice(from + 1, to + 1).forEach((c) => list.insertBefore(c, li));
          else li.after(...chips.slice(to, from));
        }, li);
        Sound.tick();
      }
      over = target;
      li.classList.add('dragging');
      li.style.transform = `translate(${x - grabX - li.offsetLeft}px, ${y - grabY - li.offsetTop}px) rotate(-3deg)`;
    };
    grip.onpointerup = grip.onpointercancel = () => {
      grip.onpointermove = grip.onpointerup = grip.onpointercancel = null;
      if (!li.classList.contains('dragging')) return;
      const order = [...list.children].map((c) => c.player);
      players.splice(0, players.length, ...order);
      drawPlayers();
    };
  }

  $('sort-shuffle').onclick = () => { Sound.pop(); reorder(() => players.splice(0, players.length, ...R.shuffle(players))); };
  $('sort-az').onclick = () => { Sound.pop(); reorder(() => players.sort((a, b) => a.name.localeCompare(b.name))); };

  $('name-form').onsubmit = (e) => {
    e.preventDefault();
    const { name, error } = R.checkName($('name').value, players.map((p) => p.name));
    $('name-error').textContent = error || '';
    if (name) {
      addPlayer(name);
      $('name').value = '';
      drawPlayers();
      Sound.pop();
      pop($('players').lastChild);
    }
    $('name').focus();
  };
  $('name').oninput = () => { $('name-error').textContent = ''; };

  // Setup: rules and words
  function chosenPacks() {
    const packs = Object.fromEntries(Object.entries(WORDS).filter(([c]) => !save.off.includes(c)));
    const own = R.parseWords(save.own);
    if (own.length) packs[OWN] = own;
    return packs;
  }

  $('categories').append(...Object.keys(WORDS).map((c) => {
    const label = make('label', '');
    label.className = 'option';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = c;
    box.onchange = () => { save.off = box.checked ? save.off.filter((o) => o !== c) : [...save.off, c]; drawSetup(); };
    const tick = make('i', '');
    tick.className = 'box';
    tick.append(icon('tick'));
    const text = make('span', '');
    text.append(tick, c);
    label.append(box, text);
    return label;
  }));

  function drawSetup() {
    save.names = players.map((p) => p.name);
    store();
    const twoOk = R.maxImposters(players.length) === 2;
    all('[name=imposters]').forEach((r) => {
      r.checked = Number(r.value) === imposterCount();
      r.disabled = r.value === '2' && !twoOk;
    });
    $('two-note').hidden = twoOk;
    all('[name=level]').forEach((r) => { r.checked = r.value === save.level; });
    $('level-note').textContent = NOTES[save.level];
    all('#categories input').forEach((b) => { b.checked = !save.off.includes(b.value); });
    const own = R.parseWords(save.own).length;
    $('own-note').textContent = own ? `${own} word${own > 1 ? 's' : ''} added. We can’t make hints for these, so on Easy the imposter just hears it’s one of yours.` : 'Inside jokes welcome. Put a comma between them.';
    const packs = Object.keys(WORDS).filter((c) => !save.off.includes(c));
    const summary = packs.length === Object.keys(WORDS).length ? `All ${packs.length} categories`
      : packs.length > 3 ? `${packs.length} categories` : packs.join(', ');
    $('words-summary').textContent = [summary, own ? `${own} of your own` : ''].filter(Boolean).join(' and ') || 'Nothing picked yet';
    const missing = R.MIN_PLAYERS - players.length;
    const words = Object.keys(chosenPacks()).length;
    $('start').disabled = missing > 0 || !words;
    $('start').textContent = missing > 0 ? `Add ${missing} more player${missing > 1 ? 's' : ''}` : words ? 'Start' : 'Pick some words first';
  }

  all('[name=imposters]').forEach((r) => { r.onchange = () => { save.imposters = Number(r.value); drawSetup(); }; });
  all('[name=level]').forEach((r) => { r.onchange = () => { save.level = r.value; Sound.pop(); drawSetup(); }; });
  $('words-open').onclick = () => $('words-dialog').showModal();
  $('words-close').onclick = $('words-done').onclick = () => $('words-dialog').close();
  $('words-dialog').onclick = (e) => { if (e.target === $('words-dialog')) $('words-dialog').close(); };
  $('packs-all').onclick = () => { save.off = []; Sound.pop(); drawSetup(); };
  $('packs-random').onclick = () => {
    const mixed = R.shuffle(Object.keys(WORDS));
    save.off = mixed.slice(4);
    Sound.pop();
    drawSetup();
    all('#categories .option').filter((p) => p.firstChild.checked).forEach((p, i) => pop(p, i * 60));
  };
  $('own').value = save.own;
  $('own').oninput = () => { save.own = $('own').value; drawSetup(); };
  function drawSound() {
    Sound.set(save.sound);
    $('sound').replaceChildren(icon(save.sound ? 'sound' : 'mute'));
    $('sound').setAttribute('aria-pressed', save.sound);
  }
  $('sound').onclick = () => { save.sound = !save.sound; store(); drawSound(); Sound.pop(); };
  drawSound();

  function startRound() {
    window.countPlay();
    starters = starters.filter((p) => players.includes(p));
    round = R.newRound({
      players: players.length, imposters: imposterCount(), packs: chosenPacks(), used: save.used,
      lastCategory: save.lastCategory, recentStarters: starters.map((p) => players.indexOf(p)),
    });
    starters.push(players[round.starter]);
    starters = starters.slice(-R.MAX_PLAYERS);
    save.used = round.used;
    save.lastCategory = round.category;
    store();
    seat = 0;
    drawPass();
  }
  $('start').onclick = startRound;
  $('again').onclick = startRound;

  // Pass the phone
  const card = $('card');
  let looked = 0; // timer that unlocks the next player

  let tip = ''; // picked once per player, so a second look says the same

  function drawPass() {
    tip = round.imposters.includes(seat)
      ? (round.imposters.length > 1 ? line('partner') + ' ' : '') + line('imposter') : line('crew');
    hideCard();
    const left = players.length - seat;
    $('deck').className = left === 1 ? 'last' : left === 2 ? 'last-two' : '';
    $('pass-count').textContent = `Player ${seat + 1} of ${players.length}`;
    $('pass-name').textContent = players[seat].name;
    $('card-label').textContent = 'Hold to flip';
    $('pass-next').disabled = true;
    $('pass-next').textContent = 'Peek at your card first';
    show('pass', players[seat].color);
    pop($('pass-name'));
    move(card, [{ transform: 'translateY(14px) scale(.92)' }, { transform: 'none' }], 320);
  }

  function openCard() {
    if (card.classList.contains('open')) return;
    const imposter = round.imposters.includes(seat);
    const clue = imposter ? R.clueFor(round, save.level) : '';
    const small = make('small', (clue && clue + '. ') + tip);
    $('secret').replaceChildren(imposter ? 'You’re the imposter' : round.word, small);
    card.classList.add('open');
    Sound.flip();
    looked = setTimeout(() => {
      $('pass-next').disabled = false;
      $('pass-next').textContent = seat + 1 < players.length ? 'Pass it on' : 'That’s everyone';
    }, LOOK_MS);
  }
  // The secret leaves the page at once, before the card finishes turning back.
  function hideCard() {
    clearTimeout(looked);
    $('secret').replaceChildren();
    if (!card.classList.contains('open')) return;
    card.classList.remove('open');
    if (screen !== 'pass') return;
    Sound.unflip();
    if ($('pass-next').disabled) $('card-label').textContent = 'Hold a bit longer';
    else $('card-label').textContent = 'Forgot? Hold again';
  }
  card.onpointerdown = (e) => { if (e.isPrimary && e.button === 0) { card.setPointerCapture(e.pointerId); openCard(); } };
  card.onpointerup = card.onpointercancel = card.onlostpointercapture = card.onblur = hideCard;
  card.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) openCard(); } };
  card.onkeyup = hideCard;
  card.oncontextmenu = (e) => e.preventDefault();
  document.addEventListener('visibilitychange', hideCard);

  $('pass-next').onclick = async () => {
    hideCard();
    $('pass-next').disabled = true;
    const here = visit;
    await move(card, [{ transform: 'none' }, { transform: 'translate(-130%, -30px) rotate(-18deg)' }], 240, 'ease-in');
    if (here !== visit) return;
    seat++;
    if (seat < players.length) drawPass(); else spin();
  };

  // Who goes first: the face looks around the table and settles on someone
  async function spin() {
    const half = Math.ceil(players.length / 2);
    const seats = players.map((p, i) => {
      const chip = make('span', p.name, p);
      // Clockwise: down the right side, then up the left.
      chip.style.gridColumn = i < half ? 3 : 1;
      chip.style.gridRow = i < half ? i + 1 : players.length - i;
      return chip;
    });
    const eyes = $('table').querySelector('.face');
    eyes.style.gridRow = `1 / span ${half}`;
    $('table').replaceChildren(eyes, ...seats);
    const here = show('spin');
    const middle = (node) => { const b = node.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    const [cx, cy] = middle(eyes);
    const point = (i) => {
      seats.forEach((s, k) => s.classList.toggle('hot', k === i));
      const [x, y] = middle(seats[i]);
      look(eyes, x - cx, y - cy);
    };
    const n = players.length;
    const steps = calm.matches ? 0 : Math.ceil(18 / n) * n + round.starter;
    for (let i = 0; i < steps; i++) {
      point(i % n);
      Sound.tick();
      await wait(50 + 330 * (i / steps) ** 4);
      if (here !== visit) return;
    }
    point(round.starter);
    Sound.pop();
    move(seats[round.starter], [{ transform: 'scale(1.35) rotate(-4deg)' }, { transform: 'scale(1.08)' }], 420);
    await wait(1000);
    if (here !== visit) return;
    turn = 0;
    drawTurn();
  }

  // Clues, one player at a time
  function drawTurn() {
    const n = players.length;
    const lap = Math.floor(turn / n);
    const now = turn % n;
    const player = players[round.order[now]];
    const lastOfLap = now === n - 1;
    $('round-count').textContent = `Clue round ${lap + 1}`;
    $('turn-name').textContent = player.name;
    $('turn-what').textContent = turn === 0 ? 'goes first' : lastOfLap ? 'goes last' : 'is next';
    $('clue-line').textContent = line('clue');
    $('order').replaceChildren(...round.order.map((i, k) => {
      const li = make('li', players[i].name, players[i]);
      li.className = k < now ? 'done' : k === now ? 'now' : '';
      return li;
    }));
    $('turn-next').textContent = lastOfLap ? 'Time to vote' : `Next: ${players[round.order[now + 1]].name}`;
    $('turn-vote').textContent = lastOfLap ? 'One more round' : 'Vote now';
    const here = show('clues', player.color);
    runTimer(here);
    move($('turn-name'), [{ transform: 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280);
  }
  // On Hard, the timer only nags: the table decides what a late clue costs.
  async function runTimer(here) {
    const { seconds } = R.LEVELS[save.level];
    const [fill, label] = $('timer').children;
    $('timer').hidden = !seconds;
    $('timer').classList.remove('over');
    if (!seconds) return;
    move(fill, [{ transform: 'none' }, { transform: 'scaleX(0)' }], seconds * 1000, 'linear', { fill: 'forwards' });
    for (let left = seconds; left > 0; left--) {
      label.textContent = left;
      if (left <= 5) Sound.tick();
      await wait(1000);
      if (here !== visit) return;
    }
    label.textContent = 'Time’s up!';
    $('timer').classList.add('over');
    Sound.drum();
  }
  const nextTurn = () => { turn++; Sound.pop(); drawTurn(); };
  const lapDone = () => turn % players.length === players.length - 1;
  $('turn-next').onclick = () => (lapDone() ? startVote() : nextTurn());
  $('turn-vote').onclick = () => (lapDone() ? nextTurn() : startVote());

  // Vote
  function startVote() {
    accused = [];
    $('suspects').replaceChildren(...players.map((p, i) => {
      const b = make('button', p.name, p);
      b.append(icon('tick'));
      b.onclick = () => {
        accused = accused.includes(i) ? accused.filter((a) => a !== i) : [...accused, i].slice(-round.imposters.length);
        Sound.pop();
        drawVote();
      };
      return b;
    }));
    drawVote();
    show('vote');
    [...$('suspects').children].forEach((b, i) => pop(b, i * 35));
  }
  function drawVote() {
    const n = round.imposters.length;
    $('vote-title').textContent = n > 1 ? 'Who’s faking it? Pick two' : 'Who’s faking it?';
    $('vote-help').textContent = `Tap ${n > 1 ? 'the two names' : 'the name'} with the most fingers. Tied? Go again.`;
    [...$('suspects').children].forEach((b, i) => b.setAttribute('aria-pressed', accused.includes(i)));
    $('accuse').disabled = accused.length !== n;
    $('accuse').textContent = accused.length === n ? `Accuse ${names(accused)}` : `Pick ${n - accused.length}${accused.length ? ' more' : ''}`;
  }

  // Reveal: each accused player's card turns over
  $('accuse').onclick = async () => {
    $('reveal-title').textContent = `${names(accused)}, ${line('reveal')}`;
    const cards = accused.map((i) => {
      const box = make('div', '', players[i]);
      box.className = 'verdict';
      const inner = make('div', '');
      inner.className = 'inner';
      const front = make('div', '');
      front.className = 'side front';
      front.append(face(), players[i].name);
      const back = make('div', '');
      back.className = 'side back';
      inner.append(front, back);
      box.append(inner);
      return { box, back, guilty: round.imposters.includes(i) };
    });
    $('reveal-cards').replaceChildren(...cards.map((c) => c.box));
    const here = show('reveal');
    for (const { box, back, guilty } of cards) {
      Sound.drum();
      const shake = [0, -2, 2, -3, 3, -4, 4, -5, 5, 0].map((d) => ({ transform: `rotate(${d}deg)` }));
      await Promise.all([move(box, shake, 950, 'linear'), wait(1000)]);
      if (here !== visit) return;
      if (guilty) { back.classList.add('guilty'); back.append(face()); }
      back.append(guilty ? 'Imposter!' : 'Innocent!');
      box.classList.add('open');
      Sound.flip();
      await wait(1100);
      if (here !== visit) return;
    }
    showResult();
  };

  // Result: 'caught' (last guess), 'guess' (was it right?), then 'end'
  function stage(name) {
    all('[data-on]').forEach((n) => { n.hidden = n.dataset.on !== name; });
  }

  function showResult() {
    const caught = R.allCaught(round, accused);
    const many = round.imposters.length > 1;
    $('culprits').replaceChildren(...round.imposters.map((i) => {
      const badge = make('div', '', players[i]);
      badge.className = 'culprit';
      badge.append(face(), players[i].name);
      return badge;
    }));
    $('result-who').textContent = `${names(round.imposters)} ${many ? 'were' : 'was'} faking it all along`;
    $('the-word').textContent = '';
    $('word-card').classList.remove('open');
    if (caught) {
      $('result-title').textContent = line('caught');
      $('guess-check').textContent = `Did ${names(round.imposters)} get it?`;
      stage('caught');
    }
    show('result', caught ? HOME : players[round.imposters[0]].color);
    [...$('culprits').children].forEach((badge, i) => move(badge, [{ transform: 'translateY(-60px) rotate(20deg)', opacity: 0 }, {}], 420, SPRING, { delay: i * 120, fill: 'backwards' }));
    if (caught) pop($('result-title')); else finish(false);
  }
  function showWord() {
    if ($('word-card').classList.contains('open')) return;
    $('the-word').textContent = round.word;
    $('word-card').classList.add('open');
    Sound.flip();
  }
  $('show-word').onclick = () => { showWord(); stage('guess'); $('guess-no').focus({ preventScroll: true }); };
  $('guess-yes').onclick = () => finish(false);
  $('guess-no').onclick = () => finish(true);

  function finish(groupWon) {
    const gains = new Map(players.map((p, i) => [p, R.points(round, i, groupWon)]));
    gains.forEach((gain, p) => { p.score += gain; });
    $('result-title').textContent = line(groupWon ? 'groupWins' : 'imposterWins');
    showWord();
    $('scores').replaceChildren(...[...players].sort((a, b) => b.score - a.score).map((p) => {
      const li = make('li', '', p);
      const part = (name, text) => { const node = make('span', text); node.className = name; return node; };
      li.append(part('name', p.name));
      if (gains.get(p)) li.append(part('gain', '+' + gains.get(p)));
      li.append(part('total', p.score));
      return li;
    }));
    stage('end');
    [...$('scores').children].forEach((li, i) => pop(li, 250 + i * 50));
    pop($('result-title'));
    party(groupWon);
    if (groupWon) Sound.groupWins(); else Sound.imposterWins();
    round = null;
  }

  // Confetti in the players' colours when the group wins, a shower of faces when the imposter does
  function party(groupWon) {
    if (calm.matches) return;
    for (let i = 0; i < (groupWon ? 60 : 16); i++) {
      const bit = groupWon ? make('b', '', players[i % players.length]) : face();
      bit.style.left = Math.random() * 100 + '%';
      $('party').append(bit);
      const spinBy = (Math.random() - 0.5) * 900;
      move(bit, [{ transform: 'none' }, { transform: `translate(${(Math.random() - 0.5) * 160}px, ${innerHeight + 110}px) rotate(${spinBy}deg)` }],
        1500 + Math.random() * 1500, 'cubic-bezier(.3, .1, .8, .9)', { delay: Math.random() * 500, fill: 'both' }).then(() => bit.remove());
    }
  }

  const home = () => { round = null; hideCard(); show('setup'); drawPlayers(); };
  $('change').onclick = home;
  const askQuit = () => { hideCard(); $('quit-dialog').showModal(); };
  all('.quit').forEach((b) => { b.onclick = askQuit; });
  $('quit-no').onclick = () => $('quit-dialog').close();
  $('quit-yes').onclick = () => { $('quit-dialog').close(); home(); };
  // Escape is also Android's Back button.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = document.querySelector('dialog[open]');
    if (screen === 'setup' && !open) return;
    e.preventDefault();
    if (open) open.close();
    else if (round) askQuit();
    else home();
  });

  drawPlayers();
})();
