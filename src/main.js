(function () {
  'use strict';
  const R = window.ImposterRules;
  const WORDS = window.ImposterWords;
  const $ = (id) => document.getElementById(id);
  const COLORS = ['#ff9cc2', '#6ccbff', '#66dfae', '#ff9f5a', '#bda6ff', '#c3e650', '#ff8577', '#5fdcdc', '#f0b6f5', '#e8c08a', '#9fb8ff', '#fff27a'];
  const HOME = '#ffd23f';
  const KEY = 'imposter.v1';

  const save = { names: [], imposters: 1, categories: Object.keys(WORDS), hint: true, used: [] };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch { /* unreadable save: use defaults */ }
  save.categories = save.categories.filter((c) => WORDS[c]);
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } };

  let players = save.names.map((name) => ({ name, score: 0 }));
  let round = null;
  let seat = 0;
  let accused = [];
  let screen = 'setup';

  const color = (i) => COLORS[i % COLORS.length];
  const listNames = (seats) => seats.map((i) => players[i].name).join(' and ');
  const imposterCount = () => Math.min(save.imposters, R.maxImposters(players.length));

  function make(tag, text, i) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (i !== undefined) node.style.setProperty('--c', color(i));
    return node;
  }

  function show(name, bg = HOME) {
    screen = name;
    document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== 'screen-' + name; });
    document.documentElement.style.setProperty('--bg', bg);
    document.querySelector('meta[name=theme-color]').content = bg;
    scrollTo(0, 0);
  }

  // Setup
  function drawSetup() {
    save.names = players.map((p) => p.name);
    store();
    $('players').replaceChildren(...players.map((p, i) => {
      const li = make('li', p.name, i);
      const x = make('button', '×');
      x.setAttribute('aria-label', 'Remove ' + p.name);
      x.onclick = () => { players.splice(i, 1); drawSetup(); $('name').focus({ preventScroll: true }); };
      li.append(x);
      return li;
    }));
    const twoOk = R.maxImposters(players.length) === 2;
    document.querySelectorAll('[name=imposters]').forEach((r) => {
      r.checked = Number(r.value) === imposterCount();
      r.disabled = r.value === '2' && !twoOk;
    });
    $('two-note').hidden = twoOk;
    $('hint').checked = save.hint;
    const missing = R.MIN_PLAYERS - players.length;
    $('start').disabled = missing > 0 || !save.categories.length;
    $('start').textContent = missing > 0 ? `Add ${missing} more player${missing > 1 ? 's' : ''}`
      : save.categories.length ? 'Start' : 'Pick a word category';
  }

  $('categories').append(...Object.keys(WORDS).map((c) => {
    const label = make('label', '');
    label.className = 'pick';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = save.categories.includes(c);
    box.onchange = () => {
      save.categories = Object.keys(WORDS).filter((k) => (k === c ? box.checked : save.categories.includes(k)));
      drawSetup();
    };
    label.append(box, make('span', c));
    return label;
  }));

  $('name-form').onsubmit = (e) => {
    e.preventDefault();
    const { name, error } = R.checkName($('name').value, players.map((p) => p.name));
    $('name-error').textContent = error || '';
    if (name) { players.push({ name, score: 0 }); $('name').value = ''; drawSetup(); }
    $('name').focus();
  };
  $('name').oninput = () => { $('name-error').textContent = ''; };
  document.querySelectorAll('[name=imposters]').forEach((r) => { r.onchange = () => { save.imposters = Number(r.value); drawSetup(); }; });
  $('hint').onchange = () => { save.hint = $('hint').checked; store(); };

  function startRound() {
    window.countPlay();
    round = R.newRound({ players: players.length, imposters: imposterCount(), categories: save.categories, words: WORDS, used: save.used });
    save.used = round.used;
    store();
    seat = 0;
    drawPass();
  }
  $('start').onclick = startRound;
  $('again').onclick = startRound;

  // Pass the phone
  function drawPass() {
    hideCard();
    $('pass-count').textContent = `Player ${seat + 1} of ${players.length}`;
    $('pass-name').textContent = players[seat].name;
    $('pass-next').disabled = true;
    $('pass-next').textContent = 'Look at your card first';
    show('pass', color(seat));
  }

  function openCard() {
    const imposter = round.imposters.includes(seat);
    const two = round.imposters.length > 1;
    const small = make('small', !imposter ? 'This is the secret word.'
      : (save.hint ? `Category: ${round.category}. ` : '') + (two ? 'There is one more imposter. Blend in.' : 'Blend in.'));
    $('secret').replaceChildren(imposter ? 'You are the imposter' : round.word, small);
    $('card').classList.add('open');
    $('pass-next').disabled = false;
    $('pass-next').textContent = seat + 1 < players.length ? 'Hide and pass on' : 'Everyone has looked';
  }
  // The secret leaves the page at once, before the cover finishes closing.
  function hideCard() {
    $('secret').replaceChildren();
    $('card').classList.remove('open');
  }
  const card = $('card');
  card.onpointerdown = (e) => { if (e.isPrimary && e.button === 0) { card.setPointerCapture(e.pointerId); openCard(); } };
  card.onpointerup = card.onpointercancel = card.onlostpointercapture = card.onblur = hideCard;
  card.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) openCard(); } };
  card.onkeyup = hideCard;
  card.oncontextmenu = (e) => e.preventDefault();
  document.addEventListener('visibilitychange', hideCard);

  $('pass-next').onclick = () => {
    seat++;
    if (seat < players.length) drawPass(); else drawClues();
  };

  // Clues
  function drawClues() {
    $('starter').textContent = players[round.starter].name;
    $('order').replaceChildren(...players.map((_, k) => {
      const i = (round.starter + k) % players.length;
      return make('li', players[i].name, i);
    }));
    show('clues', color(round.starter));
  }

  // Vote
  $('to-vote').onclick = () => { accused = []; drawVote(); show('vote'); };
  function drawVote() {
    const n = round.imposters.length;
    $('vote-title').textContent = n > 1 ? 'Who are the imposters?' : 'Who is the imposter?';
    $('vote-help').textContent = `Count to three and all point at someone. Tap the ${n > 1 ? 'two players' : 'player'} with the most votes. If it is a tie, give one more clue each and point again.`;
    if ($('suspects').children.length !== players.length) $('suspects').replaceChildren(...players.map(() => make('button', '')));
    [...$('suspects').children].forEach((b, i) => {
      b.textContent = players[i].name;
      b.style.setProperty('--c', color(i));
      b.setAttribute('aria-pressed', accused.includes(i));
      b.onclick = () => {
        accused = accused.includes(i) ? accused.filter((a) => a !== i) : [...accused, i].slice(-n);
        drawVote();
      };
    });
    $('accuse').disabled = accused.length !== n;
    $('accuse').textContent = accused.length === n ? `Accuse ${listNames(accused)}` : `Pick ${n - accused.length}${accused.length ? ' more' : ''}`;
  }

  // Result
  $('accuse').onclick = () => {
    const caught = R.allCaught(round, accused);
    const many = round.imposters.length > 1;
    show('result', caught ? HOME : color(round.imposters[0]));
    $('result-who').textContent = `${listNames(round.imposters)} ${many ? 'were the imposters' : 'was the imposter'}.`;
    $('the-word').textContent = '';
    $('word-box').hidden = $('guess-buttons').hidden = $('score-box').hidden = true;
    $('last-guess').hidden = !caught;
    if (caught) {
      $('result-title').textContent = 'Caught!';
      $('guess-help').textContent = `One last chance: ${listNames(round.imposters)}, say what you think the word is. A right guess steals the win.`;
    } else {
      finish(false);
    }
    $('result-title').focus();
  };
  function showWord() { $('the-word').textContent = round.word; $('word-box').hidden = false; }
  $('show-word').onclick = () => { showWord(); $('last-guess').hidden = true; $('guess-buttons').hidden = false; };
  $('guess-yes').onclick = () => finish(false);
  $('guess-no').onclick = () => finish(true);

  function finish(groupWon) {
    players.forEach((p, i) => { p.score += R.points(round, i, groupWon); });
    $('result-title').textContent = groupWon ? 'The group wins' : round.imposters.length > 1 ? 'Imposters win' : 'Imposter wins';
    showWord();
    $('guess-buttons').hidden = true;
    $('scores').replaceChildren(...[...players].sort((a, b) => b.score - a.score).map((p) => {
      const li = make('li', '');
      li.append(make('span', p.name), make('span', p.score));
      return li;
    }));
    $('score-box').hidden = false;
    round = null;
  }

  const home = () => { round = null; hideCard(); drawSetup(); show('setup'); };
  $('change').onclick = home;
  const askQuit = () => { hideCard(); $('quit-dialog').showModal(); };
  document.querySelectorAll('.quit').forEach((b) => { b.onclick = askQuit; });
  $('quit-no').onclick = () => $('quit-dialog').close();
  $('quit-yes').onclick = () => { $('quit-dialog').close(); home(); };
  // Escape is also Android's Back button.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || screen === 'setup') return;
    e.preventDefault();
    if ($('quit-dialog').open) $('quit-dialog').close();
    else if (round) askQuit();
    else home();
  });

  drawSetup();
})();
