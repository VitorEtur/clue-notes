'use strict';
/* Sala online: cada personagem é um registro { id, name, g, t }.
   id = aparelho dono ('' = livre), g = versão, t = horário da escolha.
   Todos aplicam a mesma regra de desempate, então os celulares sempre concordam.
   As mensagens passam por servidores MQTT públicos, cifradas com o código da sala. */
const BROKERS = window.CLUE_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FREE = { id: '', name: '', g: 0, t: 0 };

const randomText = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => LETTERS[b % LETTERS.length]).join('');
const beats = (a, b) => a.g !== b.g ? a.g > b.g : a.t !== b.t ? a.t < b.t : a.id !== b.id ? a.id < b.id : a.name < b.name;
const valid = s => s && typeof s.id === 'string' && s.id.length <= 40 && typeof s.name === 'string' &&
  Number.isSafeInteger(s.g) && s.g >= 0 && Number.isFinite(s.t);

function openRoom(code, seats, onSeats, onStatus) {
  let closed = false, key, base;
  const clients = [], synced = new Set();
  const status = () => { if (!closed) onStatus(synced.size > 0); };
  const sha = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

  async function encode(seat) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(seat))));
    return btoa(String.fromCharCode(...iv, ...body));
  }
  async function decode(text) {
    const all = Uint8Array.from(atob(text), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12))));
  }
  async function send(i, to = clients) {
    const data = await encode(seats[i]);
    for (const c of to) if (c.connected) c.publish(`${base}/${i}`, data, { retain: true, qos: 1 });
  }
  const sendAll = to => seats.forEach((s, i) => { if (s.g) send(i, to); });

  (async () => {
    base = 'cluenotes/' + [...(await sha('sala:' + code)).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
    key = await crypto.subtle.importKey('raw', await sha('chave:' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (closed) return;
    for (const url of BROKERS) {
      const c = mqtt.connect(url, { clientId: 'cn' + randomText(16), reconnectPeriod: 3000, connectTimeout: 10000, keepalive: 30 });
      clients.push(c);
      c.on('error', () => {});
      c.on('close', () => { synced.delete(c); status(); });
      c.on('connect', () => c.subscribe(base + '/+', { qos: 1 }, err => {
        if (err || closed) return;
        c.publish(base + '/oi', '1'); // pede o estado a quem já está na sala
        setTimeout(() => {
          if (closed || !c.connected) return;
          synced.add(c); sendAll([c]); status();
        }, 1200);
      }));
      c.on('message', async (topic, data) => {
        const last = topic.slice(base.length + 1);
        if (last === 'oi') return sendAll([c]);
        const i = Number(last);
        if (!(i >= 0 && i < 6)) return;
        let s;
        try { s = await decode(String(data)); } catch { return; }
        if (!valid(s) || closed) return;
        s = { id: s.id, name: s.name.slice(0, 14), g: s.g, t: s.t };
        if (beats(s, seats[i])) { seats[i] = s; onSeats(); }
        else if (beats(seats[i], s)) send(i, [c]);
      });
    }
  })();

  return {
    set(i, id, name) {
      seats[i] = { id, name, g: seats[i].g + 1, t: Date.now() };
      if (key) send(i);
    },
    close() { closed = true; setTimeout(() => clients.forEach(c => c.end()), 500); },
  };
}
