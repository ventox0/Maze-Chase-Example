import assert from 'node:assert/strict';
import { LanWorld } from '../server/LanWorld.js';
import { BOY_COLORS, boyColor, freeBoyColor } from '../src/data/boy-colors.js';
import { recolorYellow, recolorOutfitSkin } from '../src/lan/LanAppearance.js';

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

// Split face/body regions recolor, a small disconnected gold garment button does not.
const width = 16, height = 10, image = new Uint8ClampedArray(width * height * 4);
const paint = (x, y, rgb) => { const i = (y * width + x) * 4; image.set([...rgb, 255], i); };
for (let y=1; y<=5; y++) for (let x=1; x<=6; x++) paint(x,y,[255,225,0]);
for (let y=6; y<=8; y++) for (let x=9; x<=12; x++) paint(x,y,[255,225,0]);
paint(15,0,[255,225,0]);
const original = image.slice();
recolorOutfitSkin(image,width,height,boyColor('blue').hue,'royal_cloak');
const pixel = (buffer,x,y) => [...buffer.slice((y*width+x)*4,(y*width+x)*4+4)];
assert(pixel(image,2,2)[2]>pixel(image,2,2)[0], 'face is blue');
assert(pixel(image,10,7)[2]>pixel(image,10,7)[0], 'separate body area is blue');
assert.deepEqual(pixel(image,15,0),pixel(original,15,0), 'gold detail remains unchanged');
for (const special of ['pumpkin','cyber_armor','hazmat_suit','luchador','skeleton_suit']) {
 const unchanged=original.slice(); recolorOutfitSkin(unchanged,width,height,210,special);
 assert.deepEqual(unchanged,original, `${special} keeps its original design`);
}
console.log('PASS outfit recolor preserves garment detail and covered special outfits');

// Construction helmets and clown fabric have yellow sections separate from skin.
for (const [outfit, garmentY, faceY] of [['construction_suit',1,5], ['samurai_armor',1,5], ['clown_suit',9,3]]) {
  const pixels = new Uint8ClampedArray(20*12*4);
  for (let y=faceY; y<faceY+2; y++) for (let x=7; x<13; x++) pixels.set([255,225,0,255],(y*20+x)*4);
  for (let x=7; x<13; x++) pixels.set([255,225,0,255],(garmentY*20+x)*4);
  const beforePixels=pixels.slice();
  recolorOutfitSkin(pixels,20,12,210,outfit);
  assert(pixels[(faceY*20+8)*4+2] > pixels[(faceY*20+8)*4], `${outfit}: face turns blue`);
  assert.deepEqual([...pixels.slice((garmentY*20+8)*4,(garmentY*20+8)*4+4)], [...beforePixels.slice((garmentY*20+8)*4,(garmentY*20+8)*4+4)], `${outfit}: clothing stays yellow`);
}
console.log('PASS face windows preserve yellow helmets and clown fabric');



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
