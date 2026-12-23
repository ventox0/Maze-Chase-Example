import { profileStorage } from "../account/ProfileStorage.js";
import { canvas } from "../core/dom.js";
import { GameComponent } from "../core/GameComponent.js";
import { DIRS, OPPOSITE, TILE } from "../data/config.js";
import { MAGNET_RADIUS } from "../data/abilities.js";
import { storyActor } from "../data/story-actors.js";
import { CHAPTERS, SCENES } from "../data/story-chapters.js";
import { buildStoryMap, field, spread } from "./story-maps.js";
import { StoryArt } from "./StoryArt.js";
import { StoryDirector } from "./StoryDirector.js";
import { StoryLighting } from "./StoryLighting.js";

export const STORY_KEY = "maze-chaser-story-v1";
const DEFAULT_CAST = {
  hidden: false,
  eyesOnly: false,
  still: false,
  harmless: false,
  corrupt: false,
  guide: false,
  flee: false,
  sight: 0,
  speed: 1,
};
const BEACON_LIGHT = 3,
  FRIEND_SPEED = 4.1;

// Hikâye modu: sahneleri yükler, senaryoya araç sağlar ve ana oyunun
// cüzdan, görev, rekor ve kayıtlarına dokunmadan ilerlemeyi saklar.
export class StoryMode extends GameComponent {
  constructor(game) {
    super(game);
    this.scenes = SCENES;
    this.chapters = CHAPTERS;
    this.director = new StoryDirector();
    this.lighting = new StoryLighting();
    this.art = new StoryArt(game);
    this.loadout = null;
    this.progress = { version: 1, status: "new", scene: null, unlocked: 0, finished: false };
    this.campaignHigh = null;
    this.clear();
  }
  get active() {
    return this.game.mode === "story";
  }
  // Labirenti olmayan sahneler tüm tuvali kaplar.
  get stage() {
    return this.active && !this.scene?.map;
  }

  clear() {
    this.scene = null;
    this.cast = {};
    this.caught = {};
    this.saved = null;
    this.goal = "";
    this.playerSpeed = 1;
    this.pressed = false;
    this.message = null;
    this.thought = null;
    this.voice = null;
    this.veil = 0;
    this.edge = 0;
    this.view = null;
    this.special = null;
    this.lamps = [];
    this.lifePulse = 0;
    this.ease = 1;
    this.goalValues = {};
    this.beacons = [];
    this.portal = null;
    this.npcs = {};
    this.blight = null;
    this.targets = [];
    this.fed = 0;
    this.trap = false;
    this.avatar = null;
    this.skipping = false;
    this.missed = [];
    this.onPower = this.onRival = this.onTrap = null;
  }

  // ---- İlerleme ----
  load() {
    try {
      const saved = JSON.parse(profileStorage.getItem(STORY_KEY));
      // Yalnız prolog varken hikâyeyi bitirenler Bölüm 1'den sürer.
      if (saved?.finished === true && !Number.isInteger(saved.unlocked))
        Object.assign(saved, {
          status: "playing",
          scene: this.scenes.find((s) => s.chapter === 1).id,
          finished: false,
          unlocked: 1,
        });
      if (
        saved?.version === 1 &&
        ["playing", "skipped", "done"].includes(saved.status)
      )
        this.progress = {
          version: 1,
          status: saved.status,
          scene: this.scenes.some((s) => s.id === saved.scene) ? saved.scene : null,
          finished: saved.finished === true,
          unlocked: Number.isInteger(saved.unlocked)
            ? Math.max(0, Math.min(this.chapters.length - 1, saved.unlocked))
            : 0,
        };
    } catch (_) {}
  }
  // finished ve unlocked geri gitmez; eski bölümü oynamak ilerlemeyi silmez.
  record(status, scene = this.progress.scene) {
    this.progress = {
      version: 1,
      status,
      scene,
      finished: this.progress.finished || status === "done",
      unlocked: Math.max(this.progress.unlocked, this.scene?.chapter || 0),
    };
    try {
      profileStorage.setItem(STORY_KEY, JSON.stringify(this.progress));
    } catch (_) {}
  }
  // Hiç izi olmayan oyuncu hikâyeyle başlar; eski oyuncu yalnızca davet görür.
  isNewcomer() {
    return (
      this.progress.status === "new" &&
      !this.game.saves.latest() &&
      this.game.highScore === 0 &&
      this.game.wallet.profile.totalEarned === 0
    );
  }
  canContinue() {
    return (
      ["playing", "skipped"].includes(this.progress.status) &&
      !!this.progress.scene &&
      this.progress.scene !== this.scenes[0].id
    );
  }

  // ---- Yaşam döngüsü ----
  start(sceneId = this.canContinue() ? this.progress.scene : null) {
    if (this.game.state !== "ready" && !this.active) return;
    if (!this.active) {
      this.campaignHigh = this.game.highScore;
      this.loadout = { ...this.game.abilities.loadout };
    }
    this.art.load();
    this.game.mode = "story";
    this.game.menuMode = "story";
    this.game.score = 0;
    this.game.lives = 3;
    this.game.level = 1;
    this.game.gameTime = 0;
    this.game.newRecord = false;
    this.game.cutscenes.sequence = 0;
    const index = this.scenes.findIndex((s) => s.id === sceneId);
    this.play(Math.max(0, index));
    this.game.changeState("playing");
    this.game.audio.resumeAudio();
    canvas.focus({ preventScroll: true });
    // İlk girişte sayfanın üstü değil oyun alanı görünsün.
    canvas.scrollIntoView?.({ block: "center" });
  }
  startChapter(number) {
    if (!(number >= 0 && number <= this.progress.unlocked)) return;
    this.start(this.scenes.find((s) => s.chapter === number).id);
  }
  // Bölümün ilk sahnesi, isim kartıyla açılır.
  *script(scene) {
    if (scene.chapter && this.scenes[this.index - 1]?.chapter !== scene.chapter) {
      yield this.card("story.chapter." + scene.chapter + ".number", 2.2);
      yield this.card("story.chapter." + scene.chapter, 3, { title: true });
    }
    yield* scene.script(this);
    // Bölüm sonunda oyuncu devam edebilir ya da menüye dönebilir.
    const next = this.scenes[this.index + 1];
    if (next && next.chapter !== scene.chapter) {
      this.unlock(next.chapter);
      this.record("playing", next.id);
      yield this.choice("story.chapterEnd", [
        ["next", "story.nextChapter"],
        ["main", "story.menu"],
      ], { titleKey: "story.chapter." + next.chapter });
    }
  }
  unlock(chapter) {
    this.progress.unlocked = Math.max(this.progress.unlocked, chapter);
  }
  play(index) {
    this.director.stop();
    this.clear();
    this.index = index;
    this.scene = this.prepare(this.scenes[index]);
    this.record("playing", this.scene.id);
    this.game.abilities.loadout = { ...this.loadout, ...this.scene.abilities };
    for (const id of Object.keys(this.scene.ghosts || {}))
      this.cast[id] = {
        ...DEFAULT_CAST,
        ...this.scene.ghosts[id].flags,
        hidden: !!this.scene.secret?.includes(id) || !!this.scene.ghosts[id].flags?.hidden,
        secret: !!this.scene.secret?.includes(id),
      };
    this.veil = this.scene.map ? 1 : 0;
    this.trap = !!this.scene.trap;
    this.avatar = this.scene.avatar || null;
    if (this.scene.blight) this.spreadBlight(this.scene.blight);
    for (const [id, npc] of Object.entries(this.scene.npcs || {})) this.addFriend(id, npc);
    this.lighting.reset(this.scene.darkness || 0);
    this.game.powerUntil = 0;
    this.game.lives = 3;
    this.game.loadLevel();
    this.total = this.game.maze.pellets;
    this.checkpoint();
    this.director.run(this.script(this.scene), this.sceneDone);
  }
  // Tohumla tarif edilen sahneyi haritaya, doğma noktalarına ve oyuncuya çevirir.
  prepare(scene) {
    if (!scene.maze) return scene;
    const { map, start, pockets } = buildStoryMap(scene.maze),
      spots = spread(map, start, 8),
      ghosts = {};
    Object.entries(scene.cast || {}).forEach(([id, flags], i) => {
      const house = flags.far ? spots[i % spots.length] : { col: 9 + (i % 3), row: 9 };
      // Ortadan bölünen haritada orta sütun duvardır.
      const col = map[house.row][house.col] === 1 ? house.col - 1 : house.col;
      ghosts[id] = { col, row: house.row, dir: "left", flags };
    });
    const prepared = {
      darkness: 0.88,
      glowRange: 30,
      ...scene,
      map,
      pockets,
      player: { ...start, dir: "left" },
      ghosts,
    };
    return prepared;
  }
  sceneDone() {
    if (this.leaving) return this.finish();
    if (this.index + 1 < this.scenes.length) this.play(this.index + 1);
    else this.finish();
  }
  finish() {
    const last = this.index === this.scenes.length - 1;
    this.leaving = false;
    if (last) this.record("done", null);
    this.menu("story");
  }
  skip() {
    if (!this.active) return;
    if (this.index === this.scenes.length - 1) this.record("done", null);
    else this.record("skipped");
    this.menu("campaign");
  }
  get canSkipPlay() {
    return this.active && this.game.state === "playing" && this.director.playable;
  }
  // Yalnız oynanan kısmı geçer. Oyun sırasında söylenecek sözler kaybolmaz,
  // sıradaki konuşmanın başına eklenir.
  skipPlay() {
    if (!this.canSkipPlay) return;
    this.skipping = true;
    this.message = this.thought = this.voice = null;
    this.game.powerUntil = 0;
    while (this.onPower && this.fed < 5) this.onPower(++this.fed);
    this.director.skipPlay();
    this.skipping = false;
    this.sound("bonus");
  }
  leave() {
    if (!this.active) return;
    this.director.stop();
    this.clear();
    this.lighting.reset(0);
    if (this.campaignHigh !== null) this.game.highScore = this.campaignHigh;
    this.campaignHigh = null;
    if (this.loadout) this.game.abilities.loadout = this.loadout;
    this.loadout = null;
    this.game.mode = "campaign";
  }
  menu(menuMode = "story") {
    const game = this.game;
    this.leave();
    game.menuMode = menuMode;
    game.cutscenes.current = null;
    game.arcade.reset();
    game.level = game.levels.selected;
    game.gameTime = 0;
    game.score = 0;
    game.lives = 3;
    game.newRecord = false;
    game.loadLevel();
    game.changeState("ready");
  }

  // ---- Oyun döngüsü kancaları ----
  step(dt) {
    this.lighting.update(dt);
    this.lifePulse = Math.max(0, this.lifePulse - dt);
    this.edge = Math.max(0, this.edge - dt);
    for (const slot of ["message", "thought", "voice"])
      if (this[slot] && (this[slot].left -= dt) <= 0) this[slot] = null;
    const world = this.director.step(dt);
    if (world && this.scene?.map) this.moveWorld(world);
    return world;
  }
  moveWorld(dt) {
    this.updateBeacons(dt);
    for (const npc of Object.values(this.npcs)) this.moveFriend(npc, dt);
    if (this.blight) this.blight.time += dt;
    if (this.infected(this.player))
      this.game.hurtPlayer("shadow");
  }
  advance() {
    const c = this.director.current;
    const length =
      c?.kind === "say" ? this.game.i18n.t(c.lines[c.index].key).length : 0;
    return this.director.advance(length, this.game.settings.reduced);
  }
  pick(id) {
    if (this.director.current?.kind !== "choice") return;
    this.leaving = id === "main";
    this.director.choose(id);
  }
  createMap() {
    return this.scene.map
      ? this.scene.map.map((row) => row.slice())
      : this.game.maze.createLevelMap(1).map((row) => row.map(() => 1));
  }
  roster() {
    return Object.keys(this.cast).map(storyActor);
  }
  known() {
    return this.roster().filter((g) => !this.cast[g.id].secret && !g.shadow);
  }
  resetActors() {
    const { game } = this;
    if (this.scene.player)
      Object.assign(game.player.entity, this.scene.player, {
        next: this.scene.player.dir,
        progress: 0,
      });
    for (const ghost of game.ghosts.entities)
      Object.assign(ghost, this.scene.ghosts[ghost.id], this.cast[ghost.id]);
  }
  controls(ghost) {
    return !!(ghost.hidden || ghost.eyesOnly || ghost.still);
  }
  ghostSpeed(ghost) {
    // İçindeki kıvılcım çekilirken yavaşlar.
    return this.cast[ghost.id].speed * this.ease * (ghost.pulled > 0 ? 0.45 : 1);
  }
  touchable(ghost) {
    // Mıknatısın tuttuğu bozulmuş, o an kimseye dokunamaz.
    return !ghost.hidden && !ghost.eyesOnly && !ghost.harmless && !(ghost.pulled > 0);
  }
  collected(col, row, value) {
    this.lighting.light(col, row);
    if (value !== 3) return;
    if (this.special?.col === col && this.special.row === row) this.special = null;
    this.fed++;
    // Yenen her güç yemi uzaktaki ışıkları söndürür.
    if (this.scene.dims) this.dimFar(this.scene.dims);
    this.onPower?.(this.fed);
  }
  ghostCaught(ghost) {
    this.caught[ghost.id] = (this.caught[ghost.id] || 0) + 1;
    const spot = this.scene.ghosts[ghost.id];
    Object.assign(ghost, this.game.movement.actor(spot.col, spot.row, spot.dir));
    this.setGhost(ghost.id, { still: false });
  }
  playerCaught() {
    this.lifePulse = 4;
    this.thought = null;
  }
  // Hikâyede oyun bitmez: canlar bitince son kontrol noktası geri gelir.
  recover() {
    const { game } = this;
    if (game.lives <= 0) {
      game.lives = 3;
      // Zorlanan oyuncu sahnede takılı kalmasın: hayaletler biraz yavaşlar.
      this.ease = Math.max(0.6, this.ease * 0.9);
      game.maze.grid = this.saved.grid.map((row) => row.slice());
      this.countPellets();
      this.special = this.saved.special;
      this.lighting.restore(this.saved.lit);
      this.beacons = this.saved.beacons.map((b) => ({ ...b }));
    }
    if (this.blight) this.spreadBlight(this.scene.blight);
    game.resetActors();
    game.changeState("playing");
  }
  countPellets() {
    this.game.maze.pellets = this.game.maze.grid
      .flat()
      .filter((cell) => cell === 2 || cell === 3).length;
  }

  // ---- Fener, dost, karanlık ve davranışlar ----
  get map() {
    return this.game.maze.grid;
  }
  // Tuzak bölümlerinde güç yemi hedef değildir.
  get remaining() {
    return this.map.flat().filter((c) => c === 2 || (c === 3 && !this.trap)).length;
  }
  get magnetOn() {
    return this.time < this.game.abilities.magnetUntil;
  }
  allows(slot) {
    return !!this.scene?.abilities?.[slot];
  }
  // Piksel uzaklığı; duvarları saymaz.
  gap(actor) {
    const a = this.game.movement.position(this.player),
      b = this.at(actor);
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  at(actor) {
    return actor.dir
      ? this.game.movement.position(actor)
      : { x: (actor.col + 0.5) * TILE, y: (actor.row + 0.5) * TILE };
  }
  updateBeacons(dt) {
    let lit = false;
    for (const [i, b] of this.beacons.entries()) {
      if (b.lit) {
        if (b.burn && (b.left -= dt) <= 0) b.lit = false;
        continue;
      }
      if (lit || (b.order && this.beacons.slice(0, i).some((o) => !o.lit))) continue;
      const near = b.magnet
        ? this.magnetOn && this.gap(b) <= MAGNET_RADIUS
        : this.player.col === b.col && this.player.row === b.row;
      if (!near) continue;
      b.lit = lit = true;
      b.left = b.burn || 0;
      if (this.blight) this.blight.time -= b.relief || 0;
      this.glow(b.col, b.row, BEACON_LIGHT);
      const p = this.at(b);
      this.game.effects.burst(p.x, p.y, "#8fd8ff", 16);
      this.sound("magnet");
    }
  }
  glow(col, row, radius) {
    for (let y = -radius; y <= radius; y++)
      for (let x = -radius; x <= radius; x++)
        if (x * x + y * y <= radius * radius + 1)
          this.lighting.light(col + x, row + y, Math.hypot(x, y) * 0.05);
  }
  // across: duvarın öbür yakası, near: oyuncunun yanı, yoksa uzak bir köşe.
  addFriend(id, { across, near, mode = "still", speed = 1 } = {}) {
    const { map, player } = this.scene,
      spot = across
        ? this.across(1)[0]
        : near
          ? { ...player, col: player.col - 1 }
          : spread(map, player, 3)[1];
    this.npcs[id] = { id, ...this.game.movement.actor(spot.col, spot.row, "left"), mode, speed };
  }
  befriend(id, mode) {
    if (this.npcs[id]) this.npcs[id].mode = mode;
  }
  moveFriend(npc, dt) {
    const goal = this.friendGoal(npc);
    if (!goal && npc.progress === 0) {
      npc.moving = false;
      return;
    }
    const { movement } = this.game;
    movement.move(
      npc,
      FRIEND_SPEED * (npc.speed || 1) * TILE * dt,
      () => (goal ? this.towards(npc, goal, true) : null),
      () => {
        this.lighting.light(npc.col, npc.row);
        const cell = this.map[npc.row][npc.col];
        if ((npc.mode === "gather" && cell === 2) || (npc.mode === "greedy" && cell === 3))
          this.friendAte(npc, cell);
      },
    );
  }
  friendAte(npc, cell) {
    this.map[npc.row][npc.col] = 0;
    this.countPellets();
    if (cell === 3) {
      if (this.scene.dims) this.dimFar(this.scene.dims);
      this.onRival?.();
    }
  }
  friendGoal(npc) {
    if (npc.mode === "follow")
      return this.distanceTo(npc) > 2 ? this.player : null;
    if (npc.mode === "leave") return this.portal;
    const wanted = { gather: 2, greedy: 3 }[npc.mode];
    if (!wanted) return null;
    const near = this.game.movement.distanceField(npc);
    let best = null;
    this.map.forEach((cells, row) =>
      cells.forEach((c, col) => {
        if (c === wanted && near[row][col] < (best?.d ?? Infinity)) best = { col, row, d: near[row][col] };
      }),
    );
    return best;
  }
  // Hedefe bir adım. turn yoksa hayalet kuralı geçerlidir: geri dönülmez.
  towards(actor, goal, turn = false, away = false) {
    const { movement } = this.game,
      reach = movement.distanceField(goal);
    let options = Object.keys(DIRS).filter((dir) => movement.canGo(actor, dir));
    if (!turn && options.length > 1) options = options.filter((d) => d !== OPPOSITE[actor.dir]);
    const score = (dir) => reach[actor.row + DIRS[dir].y][actor.col + DIRS[dir].x];
    if (turn && !away && !options.some((d) => score(d) < reach[actor.row][actor.col])) return null;
    return options.sort((a, b) => (away ? score(b) - score(a) : score(a) - score(b)))[0] || null;
  }
  // Hikâyedeki özel davranışlar; hiçbiri yoksa hayaletin kendi zekâsı sürer.
  chooser(ghost) {
    if (ghost.guide)
      return () =>
        this.distanceTo(ghost) > 6 || !this.portal ? null : this.towards(ghost, this.portal, true);
    if (ghost.flee) return () => this.towards(ghost, this.player, false, true);
    if (ghost.sight && !this.alerted(ghost)) return () => this.wander(ghost);
    if (ghost.boy || ghost.giant) return () => this.towards(ghost, this.player);
    return this.game.ghosts.chooseGhostDirection;
  }
  // Gören hayalet peşini hemen bırakmaz; uzaklaşınca devriyeye döner.
  alerted(ghost) {
    const distance = this.distanceTo(ghost);
    if (distance <= ghost.sight) ghost.alert = true;
    else if (distance > ghost.sight + 5) ghost.alert = false;
    return ghost.alert;
  }
  wander(ghost) {
    ghost.route ||= spread(this.scene.map, this.scene.player, 6);
    ghost.stop ??= ghost.index * 2;
    let goal = ghost.route[ghost.stop % ghost.route.length];
    if (ghost.col === goal.col && ghost.row === goal.row)
      goal = ghost.route[++ghost.stop % ghost.route.length];
    return this.towards(ghost, goal);
  }
  sendFar(id) {
    const reach = this.game.movement.distanceField(this.player),
      spots = spread(this.scene.map, this.player, 5).filter((s) => reach[s.row][s.col] < Infinity);
    this.sendGhostFar(id, spots.map((s) => [s.col, s.row]));
  }
  // Sahne biterken yalnızca konuşacak olanlar görünür kalır.
  calm(speakers = []) {
    this.blight = null;
    this.portal = null;
    for (const id of Object.keys(this.cast))
      if (speakers.includes(id)) {
        const { col, row } = this.ghost(id);
        this.setGhost(id, { still: true, harmless: true });
        this.glow(col, row, 2);
      } else this.setGhost(id, { hidden: true });
  }
  spark(ghost) {
    const p = this.at(ghost);
    this.game.effects.burst(p.x, p.y, "#a35bff", 26);
    this.game.effects.burst(p.x, p.y, "#ffe15b", 14);
    this.sound("impact");
  }
  dimFar(count) {
    const { col, row } = this.player;
    this.lighting.dim(count, col, row);
    this.sound("hurt");
  }
  // Karanlık, kaynağından yol boyunca yayılır; every saniyede bir hücre.
  spreadBlight({ every = 0.45, delay = 4, from } = {}) {
    const source = from || this.scene.player;
    this.blight = { reach: field(this.scene.map, source), every, delay, time: -delay };
  }
  infected({ col, row }) {
    const { zone } = this.scene;
    if (zone && row >= zone[0] && row <= zone[1]) return true;
    return !!this.blight && this.blight.reach[row][col] * this.blight.every < this.blight.time;
  }
  // Tuzak bölümlerinde güç yemi güç vermez, karanlığı besler.
  springTrap() {
    this.vignette();
    if (this.blight) this.blight.time += 4;
    this.ease = Math.min(1.15, this.ease + 0.05);
    this.onTrap?.();
  }

  // ---- Senaryonun kullandığı araçlar ----
  get player() {
    return this.game.player.entity;
  }
  get pellets() {
    return this.game.maze.pellets;
  }
  get time() {
    return this.game.gameTime;
  }
  get powered() {
    return this.game.gameTime < this.game.powerUntil - 0.05;
  }
  get powerLeft() {
    return this.game.maze.grid.flat().filter((cell) => cell === 3).length;
  }
  hasPower({ col, row }) {
    return this.game.maze.grid[row][col] === 3;
  }
  ghost(id) {
    return this.game.ghosts.entities.find((g) => g.id === id);
  }
  frightened(id) {
    const ghost = this.ghost(id);
    return (
      this.touchable(ghost) &&
      this.time >= ghost.releaseAt &&
      this.game.ghosts.ghostFrightened(ghost)
    );
  }
  distanceTo({ col, row }) {
    return this.game.movement.distanceField(this.player)[row][col];
  }
  visible(ghost) {
    const at = this.game.movement.position;
    return this.lighting.visibility(at(ghost), at(this.player)) > 0.5;
  }
  setGhost(id, flags) {
    Object.assign(this.cast[id], flags);
    const ghost = this.ghost(id);
    if (ghost) Object.assign(ghost, flags);
  }
  reveal(id) {
    this.cast[id].secret = false;
  }
  sendGhostFar(id, spots) {
    const field = this.game.movement.distanceField(this.player);
    const [col, row] = [...spots].sort(
      (a, b) => field[b[1]][b[0]] - field[a[1]][a[0]],
    )[0];
    Object.assign(this.ghost(id), { col, row, progress: 0, releaseAt: this.time });
  }
  checkpoint() {
    this.saved = {
      grid: this.game.maze.grid.map((row) => row.slice()),
      lit: [...this.lighting.lit],
      special: this.special,
      beacons: this.beacons.map((b) => ({ ...b })),
    };
  }
  placePower(col, row, special = false) {
    this.game.maze.grid[row][col] = 3;
    this.countPellets();
    if (special) this.special = { col, row };
    this.game.effects.burst((col + 0.5) * TILE, (row + 0.5) * TILE, "#ffe15b", 18);
  }
  openCell(col, row) {
    this.game.maze.grid[row][col] = 0;
    this.game.maze.buildWalls();
  }
  lamp(col, row) {
    this.lamps.push({ col, row });
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) this.lighting.light(col + x, row + y);
  }
  lightAll() {
    this.lighting.lightAll(this.game.maze.grid, this.player);
  }
  // Sayaç henüz başlamadıysa "0/3" kısmı gösterilmez.
  goalText() {
    const text = this.game.i18n.t(this.goal, this.goalValues);
    return "n" in this.goalValues ? text : text.split(":")[0];
  }
  // Konuşacak hayaleti birinin yanına getirir ve ikisini aydınlatır.
  bring(id, actor) {
    const spot = Object.values(DIRS)
      .map((d) => ({ col: actor.col + d.x, row: actor.row + d.y }))
      .find((c) => this.game.maze.walkable(c.col, c.row)) || actor;
    Object.assign(this.ghost(id), { col: spot.col, row: spot.row, progress: 0, wallHop: null, wallPlan: null });
    this.glow(actor.col, actor.row, 3);
  }
  objective(key, values = {}) {
    this.goal = key;
    this.goalValues = values;
  }
  // Bölünmüş haritanın öbür yakasındaki ve bu yakasındaki uzak noktalar.
  across(count) {
    return spread(this.scene.map, { col: this.scene.maze.split + 1, row: this.scene.player.row }, count);
  }
  near(count) {
    return spread(this.scene.map, this.scene.player, count);
  }
  // Mor kuşağın öbür tarafındaki en uzak kapı.
  beyond() {
    const [first, last] = this.scene.zone,
      above = this.player.row < first;
    return spread(this.scene.map, this.player, 60).find((s) =>
      above ? s.row > last + 1 : s.row < first - 1,
    );
  }
  // Shade'in çaldığı güç yemleri haritadan kalkar.
  takePowers() {
    this.map.forEach((cells, row) =>
      cells.forEach((c, col) => {
        if (c !== 3) return;
        cells[col] = 0;
        this.game.effects.burst((col + 0.5) * TILE, (row + 0.5) * TILE, "#a5adbb", 14);
      }),
    );
    this.countPellets();
    this.sound("ghost");
  }
  hint(key, left = 5) {
    this.message = key ? { key, left } : null;
  }
  think(key, left = 3) {
    this.thought = { key, left };
  }
  bark(line, left = 4) {
    if (this.skipping) return void this.missed.push(line);
    this.voice = { ...line, left };
  }
  vignette() {
    this.edge = 0.9;
  }
  backdrop(change) {
    this.view = { ...this.view, ...change };
  }
  sound(name) {
    if (this.skipping) return;
    this.game.audio.play(name);
  }
  say(lines) {
    this.voice = null;
    this.message = null;
    return { kind: "say", lines: [...this.missed.splice(0), ...lines], index: 0 };
  }
  card(key, duration, options = {}) {
    return { kind: "card", key, duration, ...options };
  }
  choice(key, options, extra = {}) {
    return { kind: "choice", key, options, ...extra };
  }
  until(test) {
    return { kind: "until", test };
  }
  wait(duration, scale = 1) {
    return { kind: "wait", duration, scale };
  }
  animate(duration, tick) {
    return { kind: "wait", duration, scale: 0, tick };
  }
  fade(to, duration, scale = 1) {
    const from = this.veil;
    return {
      kind: "wait",
      duration,
      scale,
      tick: (t) => {
        this.veil = from + (to - from) * t;
      },
    };
  }
}
