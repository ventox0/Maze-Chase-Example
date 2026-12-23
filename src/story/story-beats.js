import { TILE } from "../data/config.js";
import { MAGNET_RADIUS } from "../data/abilities.js";
import { LINES } from "../i18n/story-lines.js";
import { farthest, spread } from "./story-maps.js";

// Sahnelerin ortak oyun parçaları. Her biri senaryoya yield* ile eklenir.
export const line = (id) => {
  if (!LINES[id]) throw new Error("Hikâye satırı yok: " + id);
  const [who, mood] = LINES[id];
  return { key: "story.say." + id, who, mood };
};
export const talk = (s, ...ids) => s.say(ids.map(line));
export const bark = (id, seconds = 5) => (s) => s.bark(line(id), seconds);

export function* open(s, goal, ...lines) {
  s.objective("story.goal." + goal);
  yield s.fade(0, 0.9, 0);
  if (lines.length) yield talk(s, ...lines);
  s.checkpoint();
}
// Kovalayanlar çekilir, son sözler söylenir, sahne kararır.
export function* close(s, ...lines) {
  s.calm(lines.map((id) => LINES[id][0]));
  if (lines.length || s.missed.length) {
    yield s.wait(0.5, 0);
    yield talk(s, ...lines);
  }
  yield s.fade(1, 0.7, 0);
}
// Sahne geçildiyse sırası gelmemiş olaylar yine de çalışır (sözler, notlar).
const flush = (s, events) => events.splice(0).forEach(([, run]) => run(s));
// at: [[ilerleme 0–1, yapılacak]] — her olay bir kez çalışır; her çeyrekte kontrol noktası.
function* progressUntil(s, progress, at = [], tick = () => {}) {
  const events = [...at],
    marks = [0.25, 0.5, 0.75];
  yield s.until((dt) => {
    tick(dt);
    const done = progress();
    while (events.length && done >= events[0][0]) events.shift()[1](s);
    // Uzun sahnede ilerleme her çeyrekte korunur.
    if (marks.length && done >= marks[0] && done < 1) {
      marks.shift();
      s.checkpoint();
    }
    return done >= 1;
  });
  flush(s, events);
}
export function* clear(s, at, goal = "clear") {
  s.objective("story.goal." + goal);
  const total = Math.max(1, s.remaining);
  yield* progressUntil(s, () => 1 - s.remaining / total, at);
  s.sound("bonus");
}
/* count: fener sayısı. burn: yanık kalma süresi (hepsi aynı anda yanmalı).
   order: sırayla yakılır. magnet: duvarın içinden mıknatısla çekilir.
   relief: her fenerin yayılan karanlığı geri itme süresi. */
export function* beacons(s, options = {}, at) {
  const { count = 3, kind = "beacon", goal = kind } = options,
    spots = options.spots || spread(s.map, s.player, count);
  s.beacons = spots.map((spot) => ({ ...spot, lit: false, left: 0, ...options }));
  s.checkpoint();
  const lit = () => s.beacons.filter((b) => b.lit).length;
  yield* progressUntil(s, () => lit() / spots.length, at, () => {
    s.objective("story.goal." + goal, { n: lit(), of: spots.length });
  });
  // Son fener yanınca süre durur, ışıklar kalıcı olur.
  s.beacons.forEach((b) => Object.assign(b, { burn: 0, lit: true }));
  s.sound("bonus");
}
/* Peş peşe açılan kapılar. Her kapı en uzak köşede belirir, kontrol noktası
   olur ve yayılan karanlığı oyuncunun arkasından yeniden başlatır. */
export function* exit(s, goal = "exit", at = [], { doors = 3, spot } = {}) {
  const events = [...at];
  for (let n = 0; n < doors; n++) {
    s.objective("story.goal." + goal, { n, of: doors });
    s.portal = spot ? spot() : farthest(s.scene.map, s.player);
    s.checkpoint();
    const length = Math.max(1, s.distanceTo(s.portal));
    yield s.until(() => {
      const left = s.distanceTo(s.portal),
        done = (n + Math.max(0, 1 - left / length)) / doors;
      while (events.length && done >= events[0][0]) events.shift()[1](s);
      return left === 0;
    });
    s.sound(n + 1 < doors ? "bonus" : "level");
    if (n + 1 < doors && s.scene.blight) s.spreadBlight({ ...s.scene.blight, from: s.player });
  }
  flush(s, events);
}
export function* survive(s, seconds, at) {
  let left = seconds;
  yield* progressUntil(s, () => 1 - left / seconds, at, (dt) => {
    left = Math.max(0, left - dt);
    s.objective("story.goal.survive", { n: Math.ceil(left) });
  });
}
export function* meet(s, id) {
  s.objective("story.goal.meet." + id);
  yield s.until(() => s.gap(s.npcs[id]) < TILE * 1.3);
}
// Kaçan birine dokunma: her dokunuşta uzağa gider.
export function* tag(s, id, times, at = []) {
  for (let n = 0; n < times; n++) {
    s.objective("story.goal.tag." + id, { n, of: times });
    yield s.until(() => !s.ghost(id).hidden && s.gap(s.ghost(id)) < TILE * 0.9);
    s.sound("ghost");
    at.filter(([when]) => when === n + 1).forEach(([, run]) => run(s));
    if (n + 1 < times) s.sendFar(id);
  }
}
// Mıknatısı açık tutarak içindeki kıvılcımları çekme (Red Boy ve bozulmuşlar).
export function* purify(s, ids, hits = 1, at = []) {
  const count = Object.fromEntries(ids.map((id) => [id, 0])),
    held = {},
    of = ids.length * hits;
  s.targets = [...ids];
  let done = 0;
  yield s.until((dt) => {
    s.objective("story.goal.purify", { n: done, of });
    for (const id of [...s.targets]) {
      const ghost = s.ghost(id),
        near = s.magnetOn && s.gap(ghost) <= MAGNET_RADIUS;
      held[id] = near ? (held[id] || 0) + dt : 0;
      ghost.pulled = held[id];
      if (held[id] < 0.8) continue;
      held[id] = ghost.pulled = 0;
      done++;
      s.spark(ghost);
      if (++count[id] >= hits) {
        s.targets = s.targets.filter((t) => t !== id);
        s.setGhost(id, { corrupt: false, harmless: true, still: true });
      } else s.sendFar(id);
      at.filter(([when]) => when === done).forEach(([, run]) => run(s));
      if (s.targets.length) s.checkpoint();
    }
    return !s.targets.length;
  });
  s.targets = [];
  for (const id of ids) s.setGhost(id, { corrupt: false, harmless: true, still: true });
  flush(s, at.filter(([when]) => when > done));
  s.sound("victory");
}
export function* lead(s, id) {
  // Hayalet kapıya kadar önden gider, oyuncu geride kalınca bekler.
  s.objective("story.goal.follow");
  s.setGhost(id, { harmless: true, guide: true });
  for (let n = 0; n < 3; n++) {
    s.portal = farthest(s.scene.map, s.player);
    s.checkpoint();
    yield s.until(() => s.distanceTo(s.portal) === 0);
    s.sound("bonus");
  }
}
