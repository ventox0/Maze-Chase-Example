import assert from 'node:assert/strict';
import { LanWorld } from '../server/LanWorld.js';
import { BOY_COLORS, boyColor, freeBoyColor } from '../src/data/boy-colors.js';
import { recolorYellow } from '../src/lan/LanAppearance.js';

// Varsayılan renkler sıraya göre dağıtılır ve odada tekildir.
const w = new LanWorld('coop');
const players = [0, 1, 2, 3].map(i => w.addPlayer(`p${i}`, `Player ${i}`, i));
assert.deepEqual(players.map(p => p.colorId), ['yellow', 'blue', 'green', 'red']);
assert.equal(players[1].color, boyColor('blue').hex);
assert.equal(w.setColor(players[0], 'blue'), false, 'taken color is refused');
assert.equal(w.setColor(players[0], 'purple'), false, 'unknown color is refused');
assert.equal(w.setColor(players[1], 'blue'), true, 'own color can be re-selected');
w.players.delete('p3');
assert.equal(w.setColor(players[0], 'red'), true);
assert.equal(players[0].color, boyColor('red').hex);
const late = w.addPlayer('p4', 'Late', 0);
assert.equal(late.colorId, 'yellow', 'freed color goes to a newcomer whose slot color is taken');
assert.equal(w.snapshot().players.find(p => p.id === 'p1').colorId, 'blue');
assert.equal(freeBoyColor(2, ['green']).id, 'yellow');
console.log('PASS boy colors: slot defaults, uniqueness, re-selection, snapshot');

// Yapay zekâ kaçan oyuncu her zaman Yellow Boy'dur; insan kaçan kendi rengini taşır.
const ai = new LanWorld('ghostAi');
for (let i = 0; i < 2; i++) { const p = ai.addPlayer(`g${i}`, `G${i}`, i); p.connected = true; }
ai.start('g0');
assert.equal(ai.hunt.hero().colorId, 'yellow');
const pvp = new LanWorld('ghostPvp');
for (let i = 0; i < 2; i++) { const p = pvp.addPlayer(`h${i}`, `H${i}`, i); p.connected = true; }
pvp.setColor(pvp.players.get('h0'), 'red');
pvp.start('h0');
const hero = pvp.snapshot().players.find(p => p.huntRole === 'hero');
assert.equal(hero.colorId, 'red');
assert.equal(boyColor(hero.colorId).name, 'Red Boy');
console.log('PASS hunt hero color: AI is Yellow Boy, host keeps chosen color');

// Boyama yalnız sarı gövdeyi değiştirir; siyah, beyaz ve kırmızı kalır.
const px = new Uint8ClampedArray([
  255, 225, 0, 255,   // sarı gövde
  230, 160, 20, 255,  // turuncu gölge
  10, 10, 10, 255,    // siyah çizgi
  255, 255, 255, 255, // beyaz parlama
  230, 40, 60, 255,   // kırmızı dil
]);
const before = [...px];
recolorYellow(px, boyColor('blue').hue);
assert(px[2] > px[0] && px[2] > 150, 'yellow body becomes blue');
assert(px[6] > px[4], 'orange shade becomes darker blue');
assert.deepEqual([...px.slice(8)], before.slice(8), 'outline, highlight and tongue untouched');
assert.equal(BOY_COLORS.length, 4);
console.log('PASS sprite recolor keeps non-body pixels');

// Gerçek HTTP yolu: renk seçimi lobide çalışır, dolu renk 409 döner, hazır bayrağı sıfırlanır.
const { createDevServer } = await import('../scripts/dev-server.mjs');
const server = createDevServer(undefined, { lan: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const streams = [];
let seq = 0;
async function api(path, body, session, status = 200) {
  const res = await fetch(origin + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: `Bearer ${session.token}` } : {}) },
    body: JSON.stringify(body) });
  assert.equal(res.status, status, path); return res.json();
}
async function connect(s) {
  const controller = new AbortController(); streams.push(controller);
  const res = await fetch(`${origin}/api/lan/events?room=${s.room}`, { headers: { Authorization: `Bearer ${s.token}` }, signal: controller.signal });
  assert.equal(res.status, 200); return res.body.getReader().read();
}
const action = (s, type, extra = {}, status = 200) =>
  api(`/api/lan/action?room=${s.room}`, { type, seq: ++seq, ...extra }, s, status);
try {
  const host = await api('/api/lan/create', { name: 'Host', mode: 'coop' }, null, 201);
  const guest = await api('/api/lan/join', { name: 'Guest', room: host.room }, null, 201);
  await connect(host); await connect(guest);
  const world = server.lanService.rooms.get(host.room).world;
  await action(guest, 'color', { colorId: 'yellow' }, 409);
  await action(guest, 'ready');
  await action(guest, 'color', { colorId: 'green' });
  assert.equal(world.players.get(guest.id).colorId, 'green');
  assert.equal(world.players.get(guest.id).ready, false);
  await action(guest, 'color', { colorId: 42 }, 400);
  console.log('PASS color action over HTTP: taken 409, bad 400, choice resets ready');
} finally {
  for (const s of streams) s.abort();
  server.lanService?.close?.();
  await new Promise(resolve => server.close(resolve));
}
