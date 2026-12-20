import { remainingPelletPoints } from "../src/gameplay/ghost-rewards.js";
import { useControlledGhostSkill } from "../src/gameplay/controlled-ghost-skills.js";
import { boyColor } from "../src/data/boy-colors.js";
import { HeroBrain } from "../src/gameplay/HeroBrain.js";
import { GHOSTS } from "../src/data/ghosts.js";
import { DIRS, OPPOSITE } from "../src/data/config.js";

// Roller, hayalet sahipliği ve geçiş beklemesi yalnızca sunucuda tutulur.
export class LanGhostMode {
  constructor(world) { this.world = world; this.brain = new HeroBrain(world); }
  get active() { return ["ghostPvp", "ghostAi"].includes(this.world.mode); }
  prepare(ownerId) {
    const w = this.world;
    this.bot = null;
    this.remainingPoints = 0;
    const players = [...w.players.values()];
    this.heroPlayer = null;
    this.heroId = this.active && w.mode === "ghostPvp"
      ? (w.players.has(ownerId) ? ownerId : players[0]?.id) : null;
    for (const p of players) {
      p.bot = false;
      p.huntRole = p.id === this.heroId ? "hero" : "ghost";
      p.controlledGhost = null; p.switchReadyAt = 0;
    }
    this.heroPlayer = w.players.get(this.heroId);
    if (this.active && w.mode === "ghostAi") {
      // Sanal Yellow Boy oda üyesi değildir; bağlantı/oyuncu kotasını tüketmez.
      const bot = w.addPlayer("$hero-ai", "Yellow Boy AI", 0);
      w.players.delete(bot.id);
      Object.assign(bot, { bot: true, huntRole: "hero", connected: true, colorId: "yellow", color: boyColor("yellow").hex });
      this.bot = bot;
    }
  }
  hero() { return this.bot || this.heroPlayer; }
  load() {
    const w = this.world;
    const eligible = [...w.players.values()].filter(p => p.connected && p.huntRole === "ghost");
    const ids = [...new Set(eligible.map(p => p.preferredGhost).filter(id => GHOSTS.some(g => g.id === id)))].slice(0, 3);
    for (const g of GHOSTS) if (ids.length < 3 && !ids.includes(g.id)) ids.push(g.id);
    w.ghosts.entities = w.ghosts.entities.slice(0, 3).map((ghost, index) => ({
      ...ghost, ...GHOSTS.find(g => g.id === ids[index]), next: ghost.dir,
    }));
    w.balance = { ...w.balance, ghostSpeed: 1 };
    const hero = this.hero();
    w.respawn(hero, 0); this.brain.reset();
    const ghosts = [...w.players.values()].filter(p => p.huntRole === "ghost");
    // Explicit preferences reserve their ghost before unchosen players are assigned.
    const available = new Set(w.ghosts.entities.map(g => g.id));
    for (const p of ghosts) {
      if (p.connected && available.has(p.preferredGhost)) {
        p.controlledGhost = p.preferredGhost;
        available.delete(p.preferredGhost);
      }
      p.switchReadyAt = 0;
    }
    for (const p of ghosts) if (!p.controlledGhost && available.size) {
      p.controlledGhost = available.values().next().value;
      available.delete(p.controlledGhost);
    }
  }
  controller(g) {
    return [...this.world.players.values()].find(p => p.connected && p.huntRole === "ghost" && p.controlledGhost === g.id);
  }
  switchTo(p, id) {
    const w = this.world;
    if (!this.active || w.state !== "playing" || !p.connected || p.huntRole !== "ghost" ||
        w.gameTime + 1e-9 < p.switchReadyAt || p.controlledGhost === id) return false;
    if (id === null && p.controlledGhost) {
      p.controlledGhost = null; p.switchReadyAt = w.gameTime + 3; return true;
    }
    const ghost = w.ghosts.entities.find(g => g.id === id);
    if (!ghost || this.controller(ghost) || ghost.releaseAt > w.gameTime || ghost.wallHop || ghost.wallPlan) return false;
    p.controlledGhost = id; p.switchReadyAt = w.gameTime + 3;
    ghost.next = ghost.dir;
    w.event("ghostSwitch", p, { ghostId: id });
    return true;
  }
  direction(p, dir) {
    const w = this.world, g = w.ghosts.entities.find(g => g.id === p.controlledGhost);
    if (w.state !== "playing" || !p.connected || !g || this.controller(g)?.id !== p.id ||
        w.gameTime < g.releaseAt || g.wallHop || !Object.hasOwn(DIRS, dir)) return;
    g.next = dir;
    if (g.progress > 0 && dir === OPPOSITE[g.dir]) w.movement.reverse(g);
  }
  useSkill(p) {
    const g = this.world.ghosts.entities.find(ghost => ghost.id === p.controlledGhost);
    if (!g || this.controller(g)?.id !== p.id) return false;
    const used = useControlledGhostSkill(this.world, g);
    if (used) { p.stats.abilities++; this.world.event("ghostSkill", p, { ghostId: g.id }); }
    return used;
  }
  choose(g) {
    const w = this.world;
    if (w.movement.canGo(g, g.next)) return g.next;
    return w.movement.canGo(g, g.dir) ? g.dir : null;
  }
  view(p) {
    const w = this.world, g = w.ghosts.entities.find(g => g.id === p.controlledGhost);
    return g ? {
      dir: g.dir, moving: g.moving, jumping: !!g.wallHop, respawning: w.gameTime < g.releaseAt,
      motion: { col: g.col, row: g.row, progress: g.progress, next: g.next || g.dir,
        speed: w.ghosts.ghostSpeed(g) * w.balance.ghostSpeed },
    } : { motion: null, moving: false };
  }
  position(p) {
    const g = this.world.ghosts.entities.find(g => g.id === p.controlledGhost);
    return g ? this.world.movement.position(g) : this.world.position(this.hero());
  }
  catch(g) {
    const w = this.world, p = this.controller(g);
    // Yakalamalar takım başarısıdır; boş hayalet AI'ı da maçı kazandırabilir.
    if (p) { p.score += 200; p.stats.ghosts++; }
    if (this.hero().lives <= 0) this.finish(true);
  }
  finish(ghostsWon) {
    const w = this.world;
    if (w.state === "finished") return;
    this.remainingPoints = remainingPelletPoints(w.maze.grid);
    for (const p of w.players.values())
      if (p.huntRole === "ghost") p.score += this.remainingPoints;
    w.state = "finished"; w.reason = ghostsWon ? "ghostsWin" : "heroWins";
    w.winners = ghostsWon
      ? [...w.players.values()].filter(p => p.huntRole === "ghost").map(p => p.id)
      : [this.hero().id];
    w.settleRewards();
    w.event("finished", null, { reason: w.reason });
  }
  update(dt) {
    const w = this.world;
    if (![...w.players.values()].some(p => p.connected)) return;
    if (w.state === "countdown") {
      w.stateTime += dt;
      if (w.stateTime >= 3) { w.state = "playing"; w.event("start", null); }
      return;
    }
    if (w.state !== "playing") return;
    for (const p of w.players.values()) if (!p.connected) p.controlledGhost = null;
    const hero = this.hero();
    // Bağlantısı kesilen Yellow Boy geri dönene kadar AI devam eder.
    hero.bot = !!this.bot || !hero.connected || !w.players.has(hero.id);
    w.gameTime += dt; w.roundTime += dt;
    w.updatePlayer(hero, dt);
    if (w.state !== "playing") return;
    w.updateGhosts(dt, [hero]); w.collisions([hero]);
  }
  snapshot() {
    if (!this.active || this.world.state === "lobby") return null;
    return { heroId: this.hero()?.id, ai: !!this.bot, remainingPoints: this.remainingPoints, switchCooldown: 3, lives: this.hero()?.lives };
  }
}
