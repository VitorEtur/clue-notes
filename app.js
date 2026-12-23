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
let state = { me: null, ready: false, names: Array(6).fill(''), marks: {}, out: {}, notes: '' };
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
let history = [];

const nameOf = i => state.names[i].trim() || PEOPLE[i].name;

function theme() {
  const p = PEOPLE[state.me ?? 4], s = document.documentElement.style;
  s.setProperty('--c', p.c); s.setProperty('--on', p.on); s.setProperty('--deep', p.deep);
  document.querySelector('meta[name=theme-color]').content = p.deep;
}

/* ---------- escolha do personagem e nomes ---------- */
$('cast').innerHTML = PEOPLE.map((p, i) =>
  `<button type="button" data-i="${i}" style="--p:${p.c};--po:${p.on}">${pawn(p)}${p.name}</button>`).join('');
$('names').innerHTML = PEOPLE.map((p, i) =>
  `<label for="name${i}">${pawn(p)}<span>${p.name}</span><input id="name${i}" data-i="${i}" maxlength="14" autocomplete="off"></label>`).join('');

function paintSetup() {
  theme();
  for (const b of $('cast').children) b.setAttribute('aria-pressed', +b.dataset.i === state.me);
  PEOPLE.forEach((p, i) => {
    $('name' + i).value = state.names[i];
    $('name' + i).placeholder = i === state.me ? 'Seu nome' : 'Nome do jogador';
  });
  $('go').disabled = state.me === null;
  $('go').textContent = state.me === null ? 'Escolha seu personagem' : 'Começar a investigar';
}
$('cast').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) { state.me = +b.dataset.i; save(); paintSetup(); }
});
$('names').addEventListener('input', e => { state.names[e.target.dataset.i] = e.target.value; save(); });
$('form').addEventListener('submit', e => { e.preventDefault(); state.ready = true; save(); show(); });

/* ---------- folha ---------- */
$('rows').innerHTML = SECTIONS.map(([title, cards], s) => `<h2>${title}</h2><div>` + cards.map((card, c) =>
  `<div class="row" data-row="${s}-${c}"><button class="card">${card}</button>${PEOPLE.map((_, p) =>
    `<button class="cell" data-p="${p}"></button>`).join('')}</div>`).join('') + '</div>').join('');
const rowEls = [...document.querySelectorAll('[data-row]')];

function paint() {
  const found = SECTIONS.map(([, cards], s) => {
    const rows = cards.map((_, c) => PEOPLE.map((_, p) => state.marks[`${s}-${c}-${p}`] || ''));
    const owned = rows.map(r => r.includes('y'));
    // carta do envelope: ninguém tem, ou é a única sem dono na categoria
    let hits = rows.flatMap((r, c) => r.every(m => m === 'n') ? [c] : []);
    if (!hits.length && owned.filter(x => !x).length === 1) hits = [owned.indexOf(false)];
    const left = cards.filter((_, c) => !owned[c] && !state.out[`${s}-${c}`]).length;
    return { rows, owned, hits, left };
  });
  for (const el of rowEls) {
    const [s, c] = el.dataset.row.split('-').map(Number), f = found[s], card = SECTIONS[s][1][c];
    const out = f.owned[c] || !!state.out[el.dataset.row];
    el.classList.toggle('out', out);
    el.classList.toggle('hit', f.hits.includes(c));
    el.firstChild.setAttribute('aria-pressed', out);
    f.rows[c].forEach((m, p) => {
      const b = el.children[p + 1], auto = !m && f.owned[c];
      b.className = 'cell ' + (auto ? 'auto' : m);
      b.textContent = auto ? '✕' : SYMBOL[m];
      b.setAttribute('aria-label', `${card}, ${nameOf(p)}: ${SPOKEN[auto ? 'n' : m]}`);
    });
  }
  $('case').innerHTML = found.map((f, s) => {
    const one = f.hits.length === 1;
    const text = one ? SECTIONS[s][1][f.hits[0]] : f.hits.length ? 'Confira as marcas' : f.left === 1 ? '1 suspeita' : `${f.left} possíveis`;
    return `<div class="${one ? 'ok' : ''}">${SECTIONS[s][0]}<b>${text}</b></div>`;
  }).join('');
  $('undo').disabled = !history.length;
}

$('rows').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const row = b.parentElement.dataset.row, isCell = b.classList.contains('cell');
  const box = isCell ? 'marks' : 'out', key = isCell ? `${row}-${b.dataset.p}` : row;
  const old = state[box][key];
  const now = isCell ? NEXT[old || ''] : !old;
  history.push([box, key, old]);
  if (now) state[box][key] = now; else delete state[box][key];
  save(); paint();
});
$('undo').addEventListener('click', () => {
  const last = history.pop();
  if (!last) return;
  const [box, key, old] = last;
  if (old) state[box][key] = old; else delete state[box][key];
  save(); paint();
});
$('notes').addEventListener('input', e => { state.notes = e.target.value; save(); });
$('edit').addEventListener('click', () => { state.ready = false; save(); show(); });
$('reset').addEventListener('click', () => $('ask').showModal());
$('no').addEventListener('click', () => $('ask').close());
$('yes').addEventListener('click', () => {
  Object.assign(state, { marks: {}, out: {}, notes: '' });
  history = []; $('ask').close(); save(); show();
});

function show() {
  const playing = state.ready && state.me !== null;
  $('setup').hidden = playing; $('game').hidden = !playing;
  scrollTo(0, 0);
  if (!playing) return paintSetup();
  theme();
  $('me').innerHTML = pawn(PEOPLE[state.me]);
  $('title').textContent = nameOf(state.me);
  $('sub').textContent = `Detetive ${PEOPLE[state.me].name}`;
  $('head').innerHTML = '<div></div>' + PEOPLE.map((p, i) =>
    `<div class="${i === state.me ? 'mine' : ''}"><span></span><i style="--p:${p.c}"></i></div>`).join('');
  $('head').querySelectorAll('span').forEach((el, i) => { el.textContent = nameOf(i); });
  $('notes').value = state.notes;
  paint();
}
show();
}
