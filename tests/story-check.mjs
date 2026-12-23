import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sandbox, element, stored } from "./helpers/game-harness.mjs";
import { DIRS, STEP } from "../src/data/config.js";
import { CHAPTERS, SCENES } from "../src/data/story-chapters.js";
import { LINES, storyTexts } from "../src/i18n/story-lines.js";
import { KIVILCIM_SPOT, PROLOGUE } from "../src/data/story-prologue.js";
import tr from "../src/i18n/story-tr.js";
import en from "../src/i18n/story-en.js";
import { STORY_KEY } from "../src/story/StoryMode.js";

const { game } = sandbox,
  { story } = game;
const progress = () => JSON.parse(stored.get(STORY_KEY));

// ---- Haritalar ----
for (const scene of PROLOGUE.filter((s) => s.map)) {
  const { map, player, id } = scene;
  assert.equal(map.length, 23, id);
  assert.ok(map.every((row) => row.length === 21 && row.every(Number.isInteger)), id);
  assert.ok(
    map.every((row, y) =>
      row.every((c, x) => (x && y && x < 20 && y < 22) || c === 1),
    ),
    id + ": dış sınır kapalı",
  );
  const seen = new Set([player.col + "," + player.row]),
    queue = [[player.col, player.row]];
  for (const [x, y] of queue)
    for (const d of Object.values(DIRS)) {
      const key = x + d.x + "," + (y + d.y);
      if (map[y + d.y][x + d.x] === 1 || seen.has(key)) continue;
      seen.add(key);
      queue.push([x + d.x, y + d.y]);
    }
  map.forEach((row, y) =>
    row.forEach((c, x) => {
      if (c === 2 || c === 3) assert.ok(seen.has(x + "," + y), `${id}: ulaşılmaz yem ${x},${y}`);
      if (id !== "market" || c === 1) return;
      const exits = Object.values(DIRS).filter((d) => map[y + d.y][x + d.x] !== 1);
      assert.ok(exits.length >= 2, `${id}: çıkmaz ${x},${y}`);
    }),
  );
  for (const spot of [player, ...Object.values(scene.ghosts)])
    assert.notEqual(map[spot.row][spot.col], 1, id);
}
assert.equal(PROLOGUE.find((s) => s.id === "market").map.flat().filter((c) => c === 3).length, 2);
console.log("PASS story maps: closed borders, reachable pellets, no dead ends in the market, valid spots");

assert.deepEqual(Object.keys(tr).sort(), Object.keys(en).sort());
const source = PROLOGUE.map((s) => s.script.toString()).join("\n");
for (const [, key] of source.matchAll(/"(story\.[\w.]+)"/g)) assert.ok(tr[key], key);
for (const [, key] of source.matchAll(/say\("(\w+)"/g)) assert.ok(tr["story.say." + key], key);
const [trLines, enLines] = [storyTexts(0), storyTexts(1)];
assert.deepEqual(Object.keys(trLines), Object.keys(enLines));
for (const [key, text] of [...Object.entries(trLines), ...Object.entries(enLines)]) assert.ok(text?.trim(), key);
// Her satır tam bir kez kullanılır, her hedef ve ipucu metni vardır.
const chapterSource = readFileSync(new URL("../src/data/story-chapters.js", import.meta.url), "utf8");
for (const id of Object.keys(LINES)) assert.ok(chapterSource.includes(`"${id}"`), "kullanılmayan satır: " + id);
for (const [, key] of chapterSource.matchAll(/"(story\.hint\.\w+)"/g)) assert.ok(trLines[key], key);
assert.deepEqual(CHAPTERS, [...Array(16).keys()], "prolog ve 15 bölüm");
assert.equal(new Set(SCENES.map((s) => s.id)).size, SCENES.length);
console.log("PASS story texts exist in Turkish and English for every script line");

// ---- Yardımcılar ----
const kind = () => story.director.current?.kind;
function tick(seconds, each) {
  for (let i = 0; i < seconds / STEP; i++) {
    each?.();
    game.update(STEP);
  }
}
// En yakın hedefe giden, hayaletten kaçmayan basit oyuncu.
function steer(goal) {
  if (game.state !== "playing") return;
  const p = game.player.entity,
    step = p.progress > 0 ? DIRS[p.dir] : { x: 0, y: 0 },
    at = { col: p.col + step.x, row: p.row + step.y },
    field = game.movement.distanceField(goal());
  if (field[at.row][at.col] === 0) return;
  const [dir] = Object.entries(DIRS)
    .filter(([d]) => game.movement.canGo(at, d))
    .sort((a, b) => field[at.row + a[1].y][at.col + a[1].x] - field[at.row + b[1].y][at.col + b[1].x])[0];
  p.next = dir;
  story.pressed = true;
}
// Seçtiği yemi yiyene kadar hedef değiştirmez; eşit uzaklıkta gidip gelmez.
let target = null;
function nearestPellet(values = [2]) {
  if (target?.map === story.scene.id && values.includes(game.maze.grid[target.row][target.col])) return target;
  const field = game.movement.distanceField(game.player.entity);
  let best = null;
  game.maze.grid.forEach((cells, row) =>
    cells.forEach((c, col) => {
      if (values.includes(c) && (!best || field[row][col] < field[best.row][best.col])) best = { col, row };
    }),
  );
  target = best && { ...best, map: story.scene.id };
  return best;
}
function nearbyRoad(distance = 5) {
  const field = game.movement.distanceField(game.player.entity),
    row = field.findIndex((cells) => cells.includes(distance));
  return { row, col: field[row].indexOf(distance) };
}
function until(test, limit, each = () => {}) {
  for (let i = 0; i < limit / STEP; i++) {
    if (test()) return;
    each();
    game.update(STEP);
  }
  assert.fail(`süre doldu: ${story.scene?.id} / ${kind()} / ${test}`);
}

// ---- İlk giriş ve menü ----
assert.equal(game.menuMode, "campaign");
assert.equal(story.isNewcomer(), true);
game.highScore = 900;
assert.equal(story.isNewcomer(), false, "rekoru olan oyuncu zorlanmaz");
game.storyUI.render();
assert.equal(element("story-invite").hidden, false);
game.challengeMenu.chooseMode("story");
game.storyUI.render();
assert.equal(element("story-invite").hidden, true);
const wallet = JSON.stringify(game.wallet.profile),
  missions = JSON.stringify(game.missions.profile),
  selected = game.levels.selected;
game.mainAction();
assert.equal(story.active, true);
assert.equal(story.scene.id, "dark");
assert.equal(game.saves.canSave(), false);
assert.equal(progress().status, "playing");
console.log("PASS newcomers are detected; returning players get an invitation and start from the menu");

// ---- Karanlık ve Uyanış ----
const cityCard = story.director.current;
game.togglePause();
tick(10);
assert.equal(story.director.current, cityCard, "duraklatınca kart ilerlemez");
game.togglePause();
until(() => story.scene.id === "wake", 12);
until(() => kind() === "until", 5);
tick(3);
assert.equal(story.message.key, "story.hint.move");
assert.deepEqual([game.player.entity.col, game.player.entity.progress], [2, 0], "ilk tuşa kadar bekler");
assert.equal(story.lighting.isLit(8, 3), false);
until(() => story.pellets === 0, 90, () => steer(() => nearestPellet() || { col: 10, row: 17 }));
assert.ok(story.lighting.isLit(8, 3) && story.lighting.isLit(2, 9), "ışık izi kalıcı");
tick(0.1);
assert.equal(game.maze.grid[18][10], 0, "son yem yolu açar");
assert.equal(game.state, "playing", "can yemi evresi başlamaz");
until(() => story.scene.id === "room", 20, () => steer(() => ({ col: 10, row: 20 })));
console.log("PASS cards, pause, light trail and the gate that opens with the last pellet");

// ---- İzleyen Göz ----
const blaze = () => story.ghost("blaze");
assert.deepEqual(story.known(), [], "Blaze görünmeden kadroda yazmaz");
tick(1);
assert.equal(blaze().eyesOnly, true);
assert.equal(game.lives, 3);
until(() => blaze().hidden, 12);
until(() => !blaze().hidden, 60, () => steer(nearestPellet));
assert.deepEqual(story.known().map((g) => g.id), ["blaze"]);
until(() => story.hasPower(KIVILCIM_SPOT), 20, () => { game.invulnerableUntil = Infinity; steer(() => ({ col: 10, row: 6 })); });

// Üç can da biter: oyun bitmez, kontrol noktası döner, güç yemi yerindedir.
const checkpointPellets = story.pellets;
for (let life = 3; life > 0; life--) {
  game.invulnerableUntil = 0;
  Object.assign(blaze(), { col: game.player.entity.col, row: game.player.entity.row, progress: 0, releaseAt: 0 });
  game.checkCollisions();
  assert.equal(game.state, "dying");
  assert.equal(game.lives, life - 1);
  tick(1.4);
  assert.equal(game.state, "playing");
}
assert.equal(game.lives, 3);
assert.equal(story.ease, 0.9, "canlar bitince hayaletler yavaşlar");
assert.equal(story.pellets, checkpointPellets);
assert.ok(story.hasPower(KIVILCIM_SPOT));
console.log("PASS the watcher, the chase and losing every life returns to the checkpoint without game over");

// ---- Beni Ye! ----
until(() => kind() === "say", 40, () => { game.invulnerableUntil = Infinity; steer(() => KIVILCIM_SPOT); });
const frozen = game.gameTime;
tick(0.2);
assert.equal(game.gameTime, frozen, "konuşmada dünya donar");
assert.equal(story.director.current.index, 0);
story.advance();
assert.equal(story.director.current.index, 0, "ilk basış yazıyı tamamlar");
story.advance();
assert.equal(story.director.current.index, 1);
story.advance(); story.advance();
assert.equal(kind(), "until");
until(() => story.powered, 5, () => steer(() => KIVILCIM_SPOT));
assert.equal(story.special, null);
tick(0.05);
assert.ok(story.edge > 0, "ekran kenarı kararır");
Object.assign(blaze(), { col: game.player.entity.col, row: game.player.entity.row, progress: 0 });
game.checkCollisions();
assert.equal(game.state, "cutscene");
assert.equal(story.caught.blaze, 1);
game.cutscenes.finishCutscene();
until(() => kind() === "say", 5);
assert.equal(blaze().hidden, true);
until(() => story.scene.id === "market", 20, story.advance);
console.log("PASS Spark appears during the chase, the world freezes for dialogue and the first catch plays the cutscene");

// ---- Eski Çarşı ----
until(() => kind() === "say", 5);
story.advance(); story.advance();
let stared = false, cousin = false, invisible = 0;
until(() => story.scene.id === "ending", 400, () => {
  game.invulnerableUntil = Infinity;
  cousin ||= story.voice?.key === "story.say.cousin";
  if (game.state === "cutscene") game.cutscenes.finishCutscene();
  const haze = story.ghost("haze");
  if (haze?.still) stared = true;
  // Denemede Haze'i bir kez yakına getir; bakış sahnesi menzile bağlıdır.
  if (!stared && haze && story.powered && story.frightened("haze") && !invisible++)
    Object.assign(haze, { ...nearbyRoad(), progress: 0, immuneUntil: 0 });
  if (story.pellets) steer(() => nearestPellet([2, 3]));
});
assert.ok(cousin, "Kıvılcım kuzenini gösterir");
assert.ok(stared, "Haze bir kez durup bakar");
console.log("PASS the Old Market can be cleared; the cousin line and Haze's look both happen");

// ---- Kapanış ----
until(() => kind() === "say", 12);
until(() => kind() === "choice", 20, story.advance);
assert.equal(story.view.farOut, 1);
story.pick("main");
assert.equal(story.active, false);
assert.equal(game.state, "ready");
assert.equal(game.menuMode, "story");
assert.deepEqual([progress().status, progress().scene, progress().unlocked], ["playing", "neon-trail", 1]);
assert.equal(story.canContinue(), true, "Bölüm 1'den sürer");
story.startChapter(2);
assert.equal(story.active, false, "kilitli bölüm açılmaz");
assert.equal(game.highScore, 900);
assert.equal(game.levels.selected, selected);
assert.equal(JSON.stringify(game.wallet.profile), wallet);
assert.equal(JSON.stringify(game.missions.profile), missions);
console.log("PASS the ending returns to the main game; wallet, missions, high score and level stay untouched");

// ---- Oynanan sahneleri geçme ----
{
  const said = new Set(),
    seen = new Set();
  story.progress.unlocked = 15;
  story.start(SCENES[0].id);
  for (let i = 0; story.active; i++) {
    assert.ok(i < 60000, "geçerken takılır: " + story.scene.id);
    seen.add(story.scene.id);
    const c = story.director.current;
    if (c?.kind === "say") {
      c.lines.forEach((l) => said.add(l.key));
      assert.equal(story.canSkipPlay, false, "konuşma geçilmez");
      story.advance();
    } else if (c?.kind === "choice") story.pick("next");
    else if (story.canSkipPlay) {
      story.skipPlay();
      assert.equal(story.canSkipPlay, false);
    } else game.update(STEP * 4);
  }
  assert.equal(seen.size, SCENES.length, "her sahneden geçilir");
  const lost = [...Object.keys(LINES), "cousin", "half"].filter((id) => !said.has("story.say." + id));
  assert.deepEqual(lost, [], "geçilen sahnenin sözleri kaybolmaz");
  assert.equal(progress().status, "done");
  console.log("PASS every playable scene can be skipped without losing a line of dialogue");
}

// ---- Atlama ve devam ----
story.start("market");
story.skip();
assert.equal(game.state, "ready");
assert.equal(progress().status, "skipped");
assert.equal(story.canContinue(), true);
story.start("last-credits");
story.skip();
assert.equal(progress().status, "done", "jenerikte atlamak hikâyeyi bitirir");
story.start("market");
story.skip();
game.challengeMenu.chooseMode("story");
game.mainAction();
assert.equal(story.scene.id, "market", "kaldığı sahneden sürer");
game.saveAndMenu();
assert.equal(story.active, false);
game.startGame(1);
assert.equal(game.mode, "campaign");
assert.equal(game.ghosts.entities.length, 3);
stored.set(STORY_KEY, '{"version":1,"status":"playing","scene":"nope"}');
story.load();
assert.equal(story.canContinue(), false);
stored.set(STORY_KEY, '{"version":1,"status":"done","scene":null,"finished":true}');
story.load();
assert.deepEqual([story.canContinue(), story.progress.scene, story.progress.unlocked], [true, "neon-trail", 1], "eski prolog kaydı Bölüm 1'den sürer");
stored.set(STORY_KEY, "{bozuk");
story.load();
console.log("PASS skip, continue, menu exit and damaged progress; the campaign starts normally afterwards");
