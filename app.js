'use strict';
{
const $ = id => document.getElementById(id);
const KEY = 'clue-notes-v1';

// cor, cor do texto sobre ela, fundo da página, acessório desenhado no peão
const PEOPLE = [
  { name: 'Green', c: '#1f8a4c', on: '#fff', deep: '#0d3d23',
    art: '<path d="M14 20h32v5H14zM20 7h20v14H20z" fill="#0b2e1a"/><path d="M20 16h20v4H20z" fill="#e8d9a0"/>' },
  { name: 'Mostarda', c: '#e9ae14', on: '#241a00', deep: '#584000',
    art: '<path d="M16 21q14-20 28 0z" fill="#6b4c00"/><path d="M13 20h34v4H13z" fill="#6b4c00"/><path d="M20 37q5-6 10-1 5-5 10 1-5 4-10 1-5 3-10-1" fill="#fff"/>' },
  { name: 'Pavão', c: '#1c62c4', on: '#fff', deep: '#0c2a59',
    art: '<path d="M36 19Q36 3 50 2q1 12-14 17" fill="#25b5b0"/><circle cx="46" cy="7" r="3" fill="#0c2a59"/><path d="M16 23q14-13 28 0z" fill="#0c2a59"/>' },
  { name: 'Ameixa', c: '#7d3fa6', on: '#fff', deep: '#381b4d',
    art: '<path d="M17 24q13-17 26 0z" fill="#2a1239"/><g fill="#fff" stroke="#2a1239" stroke-width="2"><circle cx="24" cy="30" r="5"/><circle cx="36" cy="30" r="5"/></g>' },
  { name: 'Escarlate', c: '#d3203a', on: '#fff', deep: '#5c0f1c',
    art: '<path d="M15 40Q10 14 30 14t15 26q-5-1-5-12-12 0-17-6-2 14-8 18" fill="#2b080e"/><path d="M26 37q4 4 8 0-4-3-8 0" fill="#fff"/>' },
  { name: 'White', c: '#f1eeea', on: '#1f1a1c', deep: '#46454c',
    art: '<path d="M16 23q-2-12 7-10 7-9 14 0 9-2 7 10z" fill="#fff" stroke="#46454c" stroke-width="2"/><path d="M22 58h16v24H22z" fill="#c9c6cc"/>' },
];
const SECTIONS = [
  ['Quem?', PEOPLE.map(p => p.name)],
  ['Qual arma?', ['Castiçal', 'Faca', 'Cano', 'Revólver', 'Corda', 'Chave Inglesa']],
  ['Onde?', ['Salão de Festas', 'Salão de Jogos', 'Sala de Música', 'Sala de Jantar', 'Hall', 'Cozinha', 'Biblioteca', 'Sala', 'Escritório']],
];
const NEXT = { '': 'n', n: 'y', y: 'q', q: '' };
const SYMBOL = { '': '', n: '✕', y: '✓', q: '?' };
const SPOKEN = { '': 'vazio', n: 'não tem', y: 'tem', q: 'talvez' };

const pawn = p => `<svg viewBox="0 0 60 96" aria-hidden="true"><path d="M30 40c10 0 9 22 17 38 6 2 7 6 7 13H6c0-7 1-11 7-13 8-16 7-38 17-38z" fill="${p.c}" stroke="#fff" stroke-width="2"/><circle cx="30" cy="29" r="15" fill="${p.c}" stroke="#fff" stroke-width="2"/>${p.art}</svg>`;

// marks: "seção-carta-jogador" -> n|y|q ; out: "seção-carta" -> true
let state = { me: null, ready: false, names: Array(6).fill(''), room: null, seats: null, device: '', myName: '', order: [0, 1, 2, 3, 4, 5], ordered: false, rule: 'all', covered: false, guesses: [], marks: {}, out: {}, notes: '' };
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
let history = [];
if (!state.device) { state.device = randomText(20); save(); }
let room = null, online = false;

const nameOf = i => (state.room ? state.seats[i].name : state.names[i]).trim() || PEOPLE[i].name;

const myName = () => (state.room ? state.myName : state.me === null ? '' : state.names[state.me]).trim();

function theme() {
  const p = PEOPLE[state.me ?? 4], s = document.documentElement.style;
  s.setProperty('--c', p.c); s.setProperty('--on', p.on); s.setProperty('--deep', p.deep);
  document.querySelector('meta[name=theme-color]').content = p.deep;
}

/* ---------- escolha do personagem e nomes ---------- */
$('cast').innerHTML = PEOPLE.map((p, i) =>
  `<button type="button" data-i="${i}" style="--p:${p.c};--po:${p.on}">${pawn(p)}${p.name}<small></small></button>`).join('');
$('names').innerHTML = PEOPLE.map((p, i) =>
  `<label for="name${i}">${pawn(p)}<span>${p.name}</span><input id="name${i}" data-i="${i}" maxlength="14" autocomplete="off"></label>`).join('');

function paintSetup() {
  theme();
  const inRoom = !!state.room;
  $('lobby').hidden = inRoom; $('room').hidden = !inRoom; $('local').hidden = inRoom;
  $('who').textContent = inRoom ? 'Escolha seu personagem' : 'Ou jogue sem sala: quem é você?';
  if (inRoom) {
    $('roomcode').textContent = state.room;
    $('status').textContent = online ? 'conectada' : 'conectando…';
    if (document.activeElement !== $('myname')) $('myname').value = state.myName;
  }
  for (const b of $('cast').children) {
    const i = +b.dataset.i, mine = i === state.me, taken = inRoom && !mine && !!state.seats[i].id;
    b.setAttribute('aria-pressed', mine);
    b.classList.toggle('taken', taken);
    b.disabled = inRoom && !online;
    b.lastChild.textContent = !inRoom ? '' : mine ? 'Você' : taken ? state.seats[i].name || 'Ocupado' : 'Livre';
  }
  if (!inRoom) PEOPLE.forEach((p, i) => {
    $('name' + i).value = state.names[i];
    $('name' + i).placeholder = i === state.me ? 'Seu nome (obrigatório)' : 'Nome do jogador';
  });
  paintGo();
}
function paintGo() {
  $('go').disabled = state.me === null || !myName();
  $('go').textContent = state.room && !myName() ? 'Digite seu nome' : state.me === null ? 'Escolha seu personagem'
    : !myName() ? 'Digite seu nome' : 'Começar a investigar';
}
function notice(text) { $('notice').textContent = text; $('notice').hidden = !text; }

$('cast').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = +b.dataset.i;
  notice('');
  if (state.room) {
    if (i === state.me) return;
    if (!myName()) { notice('Digite seu nome antes de escolher o personagem.'); return $('myname').focus(); }
    if (state.seats[i].id) {
      $('busytitle').textContent = `${PEOPLE[i].name} já é de ${state.seats[i].name || 'outra pessoa'}`;
      $('busy').dataset.i = i;
      return $('busy').showModal();
    }
    if (state.me !== null) room.set(state.me, '', '');
    room.set(i, state.device, state.myName.trim());
  }
  state.me = i; save(); paintSetup();
});
$('keep').addEventListener('click', () => $('busy').close());
$('free').addEventListener('click', () => {
  const i = +$('busy').dataset.i;
  $('busy').close();
  if (state.room && i !== state.me && online) { room.set(i, '', ''); save(); paintSetup(); }
});

/* ---------- sala online ---------- */
function connect() {
  online = false;
  room = openRoom(state.room, state.seats, () => {
    const before = state.me, mine = state.seats.findIndex(s => s.id === state.device);
    state.me = mine < 0 ? null : mine;
    const lost = before !== null && state.me === null;
    if (lost) {
      const other = state.seats[before];
      notice(other.id ? `${other.name || 'Outra pessoa'} ficou com ${PEOPLE[before].name}. Escolha outro personagem.`
        : `${PEOPLE[before].name} foi liberado. Escolha seu personagem de novo.`);
    }
    save();
    if (lost && state.ready) { state.ready = false; save(); show(); }
    else if ($('game').hidden) paintSetup();
    else { paintPlayers(); paint(); }
  }, ok => { online = ok; if ($('game').hidden) paintSetup(); });
}
function enterRoom(code) {
  if (room) exitRoom();
  Object.assign(state, { room: code, me: null, ready: false, seats: PEOPLE.map(() => ({ ...FREE })) });
  save(); notice(''); connect(); show();
}
function exitRoom() {
  if (state.me !== null) room.set(state.me, '', '');
  room.close(); room = null; online = false;
  Object.assign(state, { room: null, seats: null, me: null, ready: false });
  save();
}
const roomLink = () => location.href.split('#')[0] + '#sala=' + state.room;
const codeFrom = text => (/^[A-Z2-9]{8}$/.exec(text.trim().toUpperCase()) || [])[0];
function followLink() {
  const code = codeFrom(new URLSearchParams(location.hash.slice(1)).get('sala') || '');
  if (!code) return;
  window.history.replaceState(null, '', location.href.split('#')[0]);
  if (code !== state.room) enterRoom(code);
}
$('create').addEventListener('click', () => enterRoom(randomText(8)));
$('join').addEventListener('submit', e => {
  e.preventDefault();
  const code = codeFrom($('code').value);
  if (!code) return notice('O código da sala tem 8 letras ou números. Confira e tente de novo.');
  $('code').value = ''; enterRoom(code);
});
$('leave').addEventListener('click', () => { exitRoom(); notice(''); show(); });
$('invite').addEventListener('click', async () => {
  const url = roomLink();
  try {
    if (navigator.share) await navigator.share({ title: 'Clue Notes', text: `Entre na sala ${state.room}`, url });
    else { await navigator.clipboard.writeText(url); notice('Link copiado. Mande para a turma.'); }
  } catch (err) { if (err.name !== 'AbortError') notice(`Mande este link: ${url}`); }
});
$('myname').addEventListener('input', e => { state.myName = e.target.value; save(); notice(''); paintGo(); });
function shareName() {
  const name = state.myName.trim();
  if (name && state.room && state.me !== null && state.seats[state.me].name !== name) { room.set(state.me, state.device, name); save(); }
}
$('myname').addEventListener('change', shareName);
$('rename').addEventListener('click', () => { $('newname').value = myName(); $('nameask').showModal(); $('newname').select(); });
$('newname').addEventListener('input', () => $('newname').setCustomValidity(''));
$('cancelname').addEventListener('click', () => $('nameask').close());
$('nameform').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('newname').value.trim();
  if (!name) { $('newname').setCustomValidity('Digite seu nome.'); return $('newname').reportValidity(); }
  $('nameask').close();
  if (state.me === null) return; // o personagem foi liberado enquanto a janela estava aberta
  if (state.room) { state.myName = name; shareName(); } else state.names[state.me] = name;
  save(); paintPlayers(); paint();
});
window.addEventListener('hashchange', followLink);

$('names').addEventListener('input', e => { state.names[e.target.dataset.i] = e.target.value; save(); paintGo(); });
$('form').addEventListener('submit', e => { e.preventDefault(); if (state.me === null || !myName()) return; shareName(); notice(''); state.ready = true; save(); show(); });

/* ---------- folha ---------- */
$('rows').innerHTML = SECTIONS.map(([title, cards], s) => `<h2>${title}</h2><div>` + cards.map((card, c) =>
  `<div class="row" data-row="${s}-${c}"><button class="card">${card}</button>${PEOPLE.map((_, p) =>
    `<button class="cell" data-p="${p}"></button>`).join('')}</div>`).join('') + '</div>').join('');
const rowEls = [...document.querySelectorAll('[data-row]')];

function paint() {
  const { know, hits, bad } = deduce(state.marks, state.guesses, SECTIONS.map(s => s[1].length));
  const found = SECTIONS.map(([, cards], s) => {
    const owned = know[s].map(row => row.includes('y'));
    return { owned, hits: hits[s], left: cards.filter((_, c) => !owned[c] && !state.out[`${s}-${c}`]).length };
  });
  for (const el of rowEls) {
    const [s, c] = el.dataset.row.split('-').map(Number), f = found[s], card = SECTIONS[s][1][c];
    const out = f.owned[c] || !!state.out[el.dataset.row];
    el.classList.toggle('out', out);
    el.classList.toggle('hit', f.hits.includes(c));
    el.firstChild.setAttribute('aria-pressed', out);
    state.order.forEach((p, k) => {
      const b = el.children[k + 1], m = state.marks[`${s}-${c}-${p}`] || '', auto = m ? '' : know[s][c][p];
      b.dataset.p = p;
      b.className = 'cell ' + (auto ? 'auto a' + auto : m);
      b.textContent = SYMBOL[m || auto];
      b.setAttribute('aria-label', `${card}, ${nameOf(p)}: ${SPOKEN[m || auto]}${auto ? ' (dedução)' : ''}`);
    });
  }
  $('case').innerHTML = found.map((f, s) => {
    const one = f.hits.length === 1;
    const text = one ? SECTIONS[s][1][f.hits[0]] : f.hits.length ? 'Confira as marcas' : f.left === 1 ? '1 suspeita' : `${f.left} possíveis`;
    return `<div class="${one ? 'ok' : ''}">${SECTIONS[s][0]}<b>${text}</b></div>`;
  }).join('');
  const last = history[history.length - 1];
  $('undo').hidden = !last;
  if (last) {
    const [s, c, p] = last[1].split('-').map(Number);
    $('undowhat').textContent = SECTIONS[s][1][c] + (last[0] === 'marks' ? `: ${nameOf(p)}` : '');
  }
  paintGuesses(bad);
}

function change(box, key, now) {
  const old = state[box][key];
  if ((old || '') === (now || '')) return;
  history.push([box, key, old]);
  if (now) state[box][key] = now; else delete state[box][key];
  save(); paint();
}
$('rows').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const row = b.parentElement.dataset.row;
  if (!b.classList.contains('cell')) return change('out', row, !state.out[row]);
  const key = `${row}-${b.dataset.p}`;
  change('marks', key, NEXT[state.marks[key] || '']);
});

/* segurar o quadradinho abre as opções */
let timer, start, held = false, menuKey;
function openMenu(b) {
  clearTimeout(timer);
  if ($('menu').open) return;
  const row = b.parentElement;
  menuKey = `${row.dataset.row}-${b.dataset.p}`;
  $('menutitle').textContent = `${row.firstChild.textContent}: ${nameOf(+b.dataset.p)}`;
  for (const o of $('menu').querySelectorAll('button')) o.setAttribute('aria-pressed', o.dataset.m === (state.marks[menuKey] || ''));
  $('menu').showModal();
  const r = b.getBoundingClientRect(), m = $('menu').getBoundingClientRect();
  const top = r.top - m.height - 8;
  $('menu').style.left = Math.max(8, Math.min(innerWidth - m.width - 8, r.left + r.width / 2 - m.width / 2)) + 'px';
  $('menu').style.top = (top > 8 ? top : Math.min(innerHeight - m.height - 8, r.bottom + 8)) + 'px';
}
$('rows').addEventListener('pointerdown', e => {
  const b = e.target.closest('.cell');
  clearTimeout(timer);
  if (!b || e.button) return;
  start = [e.clientX, e.clientY];
  timer = setTimeout(() => { held = true; openMenu(b); }, 420);
});
document.addEventListener('pointerdown', () => { held = false; }, true);
document.addEventListener('pointermove', e => { if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) clearTimeout(timer); });
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => clearTimeout(timer));
// o clique que sobra ao soltar o dedo não pode marcar nem fechar nada
document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } }, true);
$('rows').addEventListener('contextmenu', e => {
  const b = e.target.closest('.cell');
  if (b) { e.preventDefault(); if (e.pointerType === 'touch') held = true; openMenu(b); }
});
$('menu').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) change('marks', menuKey, b.dataset.m);
  if (b || e.target === $('menu')) $('menu').close();
});

/* ---------- ordem da mesa ---------- */
let draft = [];
function paintOrder() {
  $('orderlist').innerHTML = draft.map((p, k) => `<div>${pawn(PEOPLE[p])}<span></span>
    <button data-k="${k}" data-d="-1" ${k ? '' : 'disabled'}>↑</button><button data-k="${k}" data-d="1" ${k < 5 ? '' : 'disabled'}>↓</button></div>`).join('');
  [...$('orderlist').children].forEach((el, k) => {
    const name = nameOf(draft[k]), [up, down] = el.querySelectorAll('button');
    el.querySelector('span').textContent = name;
    up.setAttribute('aria-label', `Subir ${name}`); down.setAttribute('aria-label', `Descer ${name}`);
  });
}
$('reorder').addEventListener('click', () => { draft = [...state.order]; $('rule').value = state.rule; paintOrder(); $('orderask').showModal(); });
$('orderlist').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const k = +b.dataset.k, d = +b.dataset.d;
  [draft[k], draft[k + d]] = [draft[k + d], draft[k]];
  paintOrder();
  const again = $('orderlist').querySelector(`[data-k="${k + d}"][data-d="${d}"]`);
  (again.disabled ? $('orderlist').querySelector(`[data-k="${k + d}"]:not(:disabled)`) : again).focus();
});
$('cancelorder').addEventListener('click', () => $('orderask').close());
$('saveorder').addEventListener('click', () => {
  state.order = draft; state.ordered = true; state.rule = $('rule').value;
  $('orderask').close(); save(); paintPlayers(); paint();
});

/* ---------- palpites ---------- */
let editing = null, single = false; // single: só uma pessoa responde
const shownNow = () => single ? ($('gres').value === 'y' ? $('gone').value : '') : $('gshown').value;
function fill(id, options, value) {
  $(id).replaceChildren(...options.map(([v, text]) => new Option(text, v)));
  $(id).value = value;
  if ($(id).selectedIndex < 0) $(id).selectedIndex = 0;
}
const cardsPicked = () => [0, 1, 2].map(s => $('g' + s).value);
function fillShown(value) {
  fill('gshown', [['', 'Ninguém mostrou'], ...state.order.filter(p => p !== +$('gby').value).map(p => [p, nameOf(p)])], value);
}
function fillOne(value) {
  const by = +$('gby').value, step = state.rule === 'left' ? 1 : 5;
  if (value === undefined) value = state.ordered ? state.order[(state.order.indexOf(by) + step) % 6] : '';
  fill('gone', [['', 'Escolha'], ...state.order.filter(p => p !== by).map(p => [p, nameOf(p)])], value);
}
function fillSeen(value) {
  $('seenbox').hidden = shownNow() === '';
  fill('gseen', [['', 'Não vi'], ...cardsPicked().flatMap((c, s) => c === '' ? [] : [[s, SECTIONS[s][1][c]]])], value);
}
function fillNone(list) {
  const by = +$('gby').value, shown = $('gshown').value === '' ? null : +$('gshown').value;
  const from = state.order.indexOf(by), turn = [1, 2, 3, 4, 5].map(k => state.order[(from + k) % 6]);
  if (!list) list = shown === null ? turn : state.ordered ? turn.slice(0, turn.indexOf(shown)) : [];
  $('gnone').innerHTML = turn.filter(p => p !== shown).map(p =>
    `<label><input type="checkbox" value="${p}" ${list.includes(p) ? 'checked' : ''}><span></span></label>`).join('');
  $('gnone').querySelectorAll('input').forEach(x => { x.nextSibling.textContent = nameOf(+x.value); });
  $('gtip').textContent = shown === null ? '' : state.ordered ? 'Preenchido pela ordem da mesa. Confira antes de salvar.'
    : 'Arrume a ordem em "Mesa e regra" para isto ser preenchido sozinho.';
}
function openGuess(i) {
  editing = i;
  const g = i === null ? { by: state.me, cards: ['', '', ''], none: null, shown: null, seen: null } : state.guesses[i];
  // um palpite antigo com várias respostas abre no formulário completo
  single = state.rule !== 'all' && (i === null || g.none.length + (g.shown !== null) === 1);
  $('onebox').hidden = !single; $('allbox').hidden = $('nonebox').hidden = single;
  $('gone').disabled = $('gres').disabled = !single;
  $('guesstitle').textContent = i === null ? 'Novo palpite' : 'Editar palpite';
  $('delguess').hidden = i === null;
  fill('gby', state.order.map(p => [p, nameOf(p)]), g.by);
  SECTIONS.forEach(([, cards], s) => fill('g' + s, [['', 'Escolha'], ...cards.map((c, k) => [k, c])], g.cards[s]));
  fillOne(i === null || !single ? undefined : g.shown ?? g.none[0]);
  $('gres').value = i === null || !single ? '' : g.shown === null ? 'n' : 'y';
  fillShown(g.shown ?? ''); fillSeen(g.seen ?? ''); fillNone(g.none);
  $('guessask').showModal(); $('guessask').scrollTop = 0;
}
$('newguess').addEventListener('click', () => openGuess(null));
$('gby').addEventListener('change', () => { fillShown($('gshown').value); fillOne(); fillSeen($('gseen').value); fillNone(); });
$('gshown').addEventListener('change', () => { fillSeen(''); fillNone(); });
for (const id of ['gone', 'gres']) $(id).addEventListener('change', () => fillSeen($('gseen').value));
for (const s of [0, 1, 2]) $('g' + s).addEventListener('change', () => fillSeen($('gseen').value));
$('cancelguess').addEventListener('click', () => $('guessask').close());
$('delguess').addEventListener('click', () => { state.guesses.splice(editing, 1); $('guessask').close(); save(); paint(); });
$('guessform').addEventListener('submit', e => {
  e.preventDefault();
  const num = id => $(id).value === '' ? null : +$(id).value, shown = shownNow() === '' ? null : +shownNow();
  const g = { by: num('gby'), cards: cardsPicked().map(Number), shown, seen: shown === null ? null : num('gseen'),
    none: single ? (shown === null ? [num('gone')] : []) : [...$('gnone').querySelectorAll('input:checked')].map(x => +x.value) };
  if (editing === null) state.guesses.push(g); else state.guesses[editing] = g;
  $('guessask').close(); save(); paint();
});
$('guesses').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openGuess(+b.dataset.g); });
function paintGuesses(bad) {
  $('guesses').innerHTML = state.guesses.length ? state.guesses.map((_, i) =>
    `<div><p><b></b><span></span><span></span>${bad.has(i) ? '<em>Não bate com as outras marcas. Confira.</em>' : ''}</p><button data-g="${i}" aria-label="Editar palpite ${i + 1}">Editar</button></div>`).reverse().join('')
    : '<p>Nenhum ainda. Registre os palpites da mesa e o app cruza as informações para você.</p>';
  $('guesses').querySelectorAll('div').forEach((el, k) => {
    const g = state.guesses[state.guesses.length - 1 - k], [who, end] = el.querySelectorAll('span');
    el.querySelector('b').textContent = g.cards.map((c, s) => SECTIONS[s][1][c]).join(', ');
    who.textContent = `Palpite de ${nameOf(g.by)}`;
    end.textContent = g.shown === null ? (g.none.length === 1 ? `${nameOf(g.none[0])} não tinha nenhuma` : 'Ninguém mostrou') : `${nameOf(g.shown)} mostrou ${g.seen === null ? 'uma carta' : SECTIONS[g.seen][1][g.cards[g.seen]]}`;
  });
}

$('undo').addEventListener('click', () => {
  const last = history.pop();
  if (!last) return;
  const [box, key, old] = last;
  if (old) state[box][key] = old; else delete state[box][key];
  save(); paint(); flash(key);
});
let flashTimer;
function flash(key) {
  const [s, c, p] = key.split('-');
  const row = document.querySelector(`[data-row="${s}-${c}"]`);
  const el = p === undefined ? row.firstChild : row.querySelector(`[data-p="${p}"]`);
  clearTimeout(flashTimer);
  document.querySelectorAll('[data-flash]').forEach(x => x.removeAttribute('data-flash'));
  el.dataset.flash = '';
  el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  flashTimer = setTimeout(() => el.removeAttribute('data-flash'), 2000);
}

/* ---------- esconder a folha ---------- */
function cover(on) {
  state.covered = on; save();
  $('cover').hidden = !on;
  $('game').inert = $('setup').inert = on;
  document.documentElement.classList.toggle('covered', on);
  if (on) $('coverpawn').innerHTML = pawn(PEOPLE[state.me ?? 4]);
}
$('hide').addEventListener('click', () => { cover(true); $('unhide').focus(); });
$('unhide').addEventListener('click', () => { cover(false); $('hide').focus({ preventScroll: true }); });
$('notes').addEventListener('input', e => { state.notes = e.target.value; save(); });
$('edit').addEventListener('click', () => { state.ready = false; save(); show(); });
$('reset').addEventListener('click', () => $('ask').showModal());
$('no').addEventListener('click', () => $('ask').close());
$('yes').addEventListener('click', () => {
  Object.assign(state, { marks: {}, out: {}, guesses: [], notes: '' });
  history = []; $('ask').close(); save(); show();
});

function paintPlayers() {
  $('me').innerHTML = pawn(PEOPLE[state.me]);
  $('title').textContent = nameOf(state.me);
  $('sub').textContent = `Detetive ${PEOPLE[state.me].name}`;
  $('head').innerHTML = '<div></div>' + state.order.map(i =>
    `<div class="${i === state.me ? 'mine' : ''}"><span></span><i style="--p:${PEOPLE[i].c}"></i></div>`).join('');
  $('head').querySelectorAll('span').forEach((el, k) => { el.textContent = nameOf(state.order[k]); });
}
function show() {
  const playing = state.ready && state.me !== null && !!myName();
  $('setup').hidden = playing; $('game').hidden = !playing;
  scrollTo(0, 0);
  if (!playing) return paintSetup();
  theme();
  paintPlayers();
  $('notes').value = state.notes;
  paint();
}
if (state.room) connect();
/* ---------- versão e novidades ---------- */
$('newslist').innerHTML = CHANGELOG.map(([v, title, items], i) =>
  `<h3>${v} ${title}${i ? '' : ' <small>versão atual</small>'}</h3><ul>${items.map(t => `<li>${t}</li>`).join('')}</ul>`).join('');
for (const b of document.querySelectorAll('.version')) {
  b.textContent = `Versão ${CHANGELOG[0][0]}: ver novidades`;
  b.addEventListener('click', () => { $('news').showModal(); $('newslist').scrollTop = 0; });
}
$('closenews').addEventListener('click', () => $('news').close());

if (state.covered) cover(true);
show();
followLink();
}
