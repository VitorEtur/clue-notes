'use strict';
/* Cruza marcas e palpites e devolve só o que é certeza.
   marks: { "seção-carta-jogador": n|y|q }
   guess: { by, cards: [c, c, c], none: [jogadores sem nenhuma], shown: jogador|null, seen: seção|null } */
function deduce(marks, guesses, sizes, players = 6) {
  const know = sizes.map((size, s) => Array.from({ length: size }, (_, c) => Array.from({ length: players }, (_, p) => {
    const m = marks[`${s}-${c}-${p}`];
    return m === 'n' || m === 'y' ? m : '';
  })));
  const bad = new Set();
  let hits, changed = true;
  const set = (s, c, p, v, g) => {
    const old = know[s][c][p];
    if (!old) { know[s][c][p] = v; changed = true; }
    else if (old !== v && g !== undefined) bad.add(g);
  };
  while (changed) {
    changed = false;
    guesses.forEach((g, i) => {
      for (const p of g.none) g.cards.forEach((c, s) => set(s, c, p, 'n', i));
      if (g.shown === null) return;
      if (g.seen !== null) return set(g.seen, g.cards[g.seen], g.shown, 'y', i);
      const can = [0, 1, 2].filter(s => know[s][g.cards[s]][g.shown] !== 'n');
      if (!can.length) bad.add(i);
      else if (can.length === 1) set(can[0], g.cards[can[0]], g.shown, 'y', i);
    });
    hits = know.map((cards, s) => {
      cards.forEach((row, c) => { if (row.includes('y')) row.forEach((v, p) => { if (!v) set(s, c, p, 'n'); }); });
      let hit = cards.flatMap((row, c) => row.every(v => v === 'n') ? [c] : []);
      const free = cards.flatMap((row, c) => row.includes('y') ? [] : [c]);
      if (!hit.length && free.length === 1) hit = free;
      if (hit.length === 1) {
        // achada a carta do envelope, todas as outras da categoria têm dono
        cards.forEach((row, c) => {
          if (c === hit[0]) return row.forEach((v, p) => { if (!v) set(s, c, p, 'n'); });
          const open = row.flatMap((v, p) => v ? [] : [p]);
          if (!row.includes('y') && open.length === 1) set(s, c, open[0], 'y');
        });
      }
      return hit;
    });
  }
  return { know, hits, bad };
}
if (typeof module !== 'undefined') module.exports = deduce;
