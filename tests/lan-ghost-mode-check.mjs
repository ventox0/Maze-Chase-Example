import assert from 'node:assert/strict';
import { LanWorld } from '../server/LanWorld.js';
import { LAN_MODES } from '../src/data/lan-options.js';
import { LanLobby } from '../server/LanLobby.js';
import { remainingPelletPoints } from '../src/gameplay/ghost-rewards.js';
import { TILE } from '../src/data/config.js';
const setup = (mode, count = 2) => {
  const w = new LanWorld(mode);
  for (let i = 0; i < count; i++) {
    const p = w.addPlayer(`p${i}`, `Player ${i}`, i); p.connected = true;
  }
  w.start('p0'); w.update(3); w.gameTime = 10;
  return w;
};
const tick = (w, seconds) => { for (let i = 0; i < seconds * 60; i++) w.update(1 / 60); };
for (const mode of ['ghostAi', 'ghostPvp']) {
  assert(LAN_MODES.includes(mode));
  const w = setup(mode, 3), [a,b,c] = w.players.values();
  assert.equal(w.ghosts.entities.length, 3);
  assert.equal(w.hunt.hero().lives, 3);
  assert.equal(a.huntRole, mode === 'ghostAi' ? 'ghost' : 'hero');
  assert.equal(b.huntRole, 'ghost');
  assert.equal(w.hunt.snapshot().ai, mode === 'ghostAi');
  assert.equal(w.useAbility(b, 'e'), false);
  const ids = [...w.players.values()].map(p => p.controlledGhost).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  const snap = w.snapshot();
  assert.equal(snap.players.filter(p => p.huntRole === 'hero').length, 1);
  assert.equal(snap.players.filter(p => p.bot).length, mode === 'ghostAi' ? 1 : 0);
  assert.equal(snap.ghosts.filter(g => g.controllerId).length, mode === "ghostAi" ? 3 : 2);
  // Remaining food is awarded once; existing 50% LAN receipts are reused.
  const remaining = remainingPelletPoints(w.maze.grid);
  w.hunt.hero().lives = 1; w.hunt.hero().invulnerableUntil = 0;
  const g = w.ghosts.entities[0];
  Object.assign(g, w.hunt.hero().entity, { releaseAt: 0, wallHop: null });
  w.collisions([w.hunt.hero()]);
  assert.equal(w.state, 'finished'); assert.equal(w.reason, 'ghostsWin');
  assert(w.winners.includes(b.id)); assert(!w.winners.includes(w.hunt.hero().id));
  assert.equal(b.score, remaining + (w.hunt.controller(g)?.id === b.id ? 200 : 0));
  assert.equal(w.hunt.snapshot().remainingPoints, remaining);
  const rewardsBefore = JSON.stringify([...w.players.values()].map(p => [p.score,p.walletRewards]));
  w.hunt.finish(true); w.settleRewards();
  assert.equal(JSON.stringify([...w.players.values()].map(p => [p.score,p.walletRewards])), rewardsBefore);
  for (const p of w.players.values())
    if (p.huntRole === "ghost") assert.equal(p.walletRewards[0].points, Math.floor(p.score / 2));
  const w2 = setup(mode);
  const hero = w2.hunt.hero();
  for (const row of w2.maze.grid) for (let c = 0; c < row.length; c++) if ([2,3].includes(row[c])) row[c] = 0;
  w2.pellets = 1; w2.maze.grid[hero.entity.row][hero.entity.col] = 2;
  w2.collect(hero, hero.entity.col, hero.entity.row);
  assert.equal(w2.hunt.remainingPoints,0);
  assert.equal(w2.reason, 'heroWins'); assert.deepEqual(w2.winners, [hero.id]);
  console.log(`PASS ${mode}: roles, three ghosts, server collisions, wins, rewards`);
}
const w = setup('ghostAi'), [a,b] = w.players.values();
const free = w.ghosts.entities[2], old = w.ghosts.entities[0];
old.progress = .3;
const pos = w.movement.position(old);
assert.equal(w.hunt.switchTo(a, free.id), true);
assert.deepEqual(w.movement.position(old), pos);
assert.equal(w.hunt.controller(old), undefined);
assert.equal(w.hunt.switchTo(b, free.id), false);
assert.equal(w.hunt.switchTo(a, old.id), false);
w.gameTime += 3;
assert.equal(w.hunt.switchTo(a, old.id), true);
w.direction(a, 'right'); assert.equal(old.next, 'right');
assert.equal(w.hunt.switchTo(a, 'bogus'), false);
a.connected = false; w.update(1 / 60);
assert.equal(w.hunt.controller(old), undefined);
assert.equal(a.controlledGhost, null);
a.connected = true;
assert.equal(w.hunt.controller(old), undefined);
console.log('PASS ownership is exclusive, switches preserve position, 3s cooldown, disconnect releases AI');
const ai = setup('ghostAi');
const hero = ai.hunt.hero(); const before = ai.pellets;
tick(ai, 8);
assert(ai.pellets < before); assert(ai.teamScore > 0);
assert(Number.isFinite(ai.position(hero).x));
assert.equal(ai.players.size, 2);
console.log('PASS server AI consumes food without human Yellow Boy or extra room membership');
const four = setup('ghostAi',4);
assert.equal([...four.players.values()].filter(p=>p.controlledGhost).length,3);
assert.equal([...four.players.values()][3].controlledGhost,null);
const lobby = new LanLobby('ghostAi');
assert(lobby.vote({id:'a'}, {mode:'ghostPvp',map:'streets'}));
assert.equal(lobby.resolve([{id:'a',connected:true}],'a').mode,'ghostPvp');
for (const mode of ['coop','race']) {
 const base = setup(mode); assert.equal(base.ghosts.entities.length,6);
 assert.equal(base.hunt.snapshot(),null); assert.equal(base.snapshot().players.length,2);
}
console.log('PASS lobby modes, four-player ghost limit, original coop/race preserved');

// Gerçek HTTP yolları: yetkilendirme, eşzamanlı sahiplik ve geçiş sınırı.
const { createDevServer } = await import('../scripts/dev-server.mjs');
const server = createDevServer(undefined, { lan: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const streams = [], seqs = new Map();
async function api(path, body, session, status = 200) {
  const res = await fetch(origin + path, { method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: `Bearer ${session.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  assert.equal(res.status, status, path); return res.json();
}
async function connect(s) {
  const controller = new AbortController(); streams.push(controller);
  const res = await fetch(`${origin}/api/lan/events?room=${s.room}`, { headers: { Authorization: `Bearer ${s.token}` }, signal: controller.signal });
  assert.equal(res.status,200); return res.body.getReader().read();
}
const action = (s,type,extra={},status=200) => {
  const seq = (seqs.get(s.id)||0)+1; seqs.set(s.id,seq);
  return api(`/api/lan/action?room=${s.room}`,{type,seq,...extra},s,status);
};
try {
  for (const mode of ['ghostAi','ghostPvp']) {
    const host = await api('/api/lan/create',{name:'Host',mode},null,201);
    const guest = await api('/api/lan/join',{name:'Guest',room:host.room},null,201);
    await connect(host); await connect(guest);
    if (mode === 'ghostPvp') await action(host,'ghostPreference',{ghostId:'blaze'},400);
    else await action(host,'ghostPreference',{ghostId:'glitch'});
    await action(guest,'ghostPreference',{ghostId:'haze'});
    if (mode === 'ghostAi') await action(host,'ghostPreference',{ghostId:'haze'},409);
    await action(host,'ready'); await action(guest,'ready');
    await action(guest,'ghostPreference',{ghostId:'haze'});
    assert.equal(server.lanService.rooms.get(host.room).world.players.get(guest.id).ready,false);
    await action(guest,'ready'); await action(host,'start');
    const room = server.lanService.rooms.get(host.room), world = room.world;
    world.update(3); world.gameTime = 20;
    assert.equal(world.mode,mode);
    assert.equal(world.players.get(host.id).huntRole,mode === 'ghostPvp' ? 'hero' : 'ghost');
    const ghostPlayer = world.players.get(guest.id), old = ghostPlayer.controlledGhost;
    assert.equal(old,'haze');
    if (mode === 'ghostAi') assert.equal(world.players.get(host.id).controlledGhost,'glitch');
    await action(guest,'ghostPreference',{ghostId:'blaze'},409);
    const free = world.ghosts.entities.find(g=>!world.hunt.controller(g));
    await action(guest,'ghostSwitch',{ghostId:free.id});
    assert.equal(ghostPlayer.controlledGhost,free.id);
    await action(guest,'ghostSwitch',{ghostId:old},409);
    const snap = server.lanService.snapshot(room, room.members.get(guest.id));
    assert.equal(snap.players.find(p=>p.id===guest.id).controlledGhost,free.id);
    assert(snap.players.find(p=>p.id===guest.id).motion);
    assert.equal(snap.ghosts.find(g=>g.id===free.id).controllerId,guest.id);
    await action(guest,'direction',{dir:'left'});
    assert.equal(world.ghosts.entities.find(g=>g.id===free.id).next,'left');
    world.gameTime += 3;
    await action(guest,'ghostSwitch',{ghostId:null});
    assert.equal(ghostPlayer.controlledGhost,null);
    assert.equal(world.hunt.controller(world.ghosts.entities.find(g=>g.id===free.id)),undefined);
    if (mode === 'ghostPvp') {
      await action(host,'leave');
      world.update(1/60);
      assert(world.hunt.hero().bot);
      assert.equal(world.snapshot().players.filter(p=>p.huntRole==='hero').length,1);
    }
    console.log(`PASS real HTTP ${mode}: room, ready/start, ownership, cooldown, direction, release and host leave`);
  }
} finally {
  for (const stream of streams) stream.abort();
  server.lanService.close(); server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
const { LanPrediction } = await import('../src/lan/LanPrediction.js');
const pw = setup('ghostAi'), player = [...pw.players.values()][0];
let now = 0; const prediction = new LanPrediction(()=>now);
let state = pw.snapshot(); prediction.accept(state,player.id,0,now);
const projected = prediction.sample(now);
const actual = pw.movement.position(pw.ghosts.entities[0]);
assert.equal(projected.x,actual.x); assert.equal(projected.y,actual.y);
player.controlledGhost = null;
prediction.accept(pw.snapshot(),player.id,0,now);
assert.equal(prediction.sample(now),null);
console.log('PASS local ghost prediction uses the controlled actor and clears on release');
