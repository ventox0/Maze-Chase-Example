import { remainingPelletPoints } from "./ghost-rewards.js";
import { useControlledGhostSkill } from "./controlled-ghost-skills.js";
import { GHOSTS } from "../data/ghosts.js";
import { canvas } from "../core/dom.js";
import { GameComponent } from "../core/GameComponent.js";
import { DIRS, OPPOSITE, TILE, POWER_DURATION, GHOST_RESPAWN_DELAY } from "../data/config.js";
import { HeroBrain } from "./HeroBrain.js";

export const GHOST_SWITCH_COOLDOWN = 3;

// Yellow Boy yapay zekâsına karşı üç hayaletle oynanan bağımsız maç.
// Kontrol devri aktörün konumunu, yönünü ve AI zamanlarını değiştirmez.
export class GhostMode extends GameComponent {
  constructor(game) {
    super(game);
    this.brain = new HeroBrain(game);
    this.selectedId = null;
    this.startGhostId = "blaze";
    this.switchReadyAt = 0;
    this.aiScore = 0;
    this.catches = 0;
    this.result = null;
    this.best = 0;
    this.campaignHigh = null;
  }
  get active() { return this.game.mode === "ghost"; }
  selected() { return this.game.ghosts.entities.find(g => g.id === this.selectedId) || null; }
  controls(ghost) { return this.active && ghost.id === this.selectedId; }
  remaining() { return Math.max(0, this.switchReadyAt - this.game.gameTime); }
  roster() {
    const chosen = GHOSTS.find(g => g.id === this.startGhostId) || GHOSTS[0];
    const defaults = GHOSTS.slice(0, 3);
    return defaults.some(g => g.id === chosen.id) ? defaults : [...defaults.slice(0, 2), chosen];
  }
  chooseStartingGhost(id) {
    if (this.game.state !== "ready" || this.game.menuMode !== "ghost" ||
        !GHOSTS.some(ghost => ghost.id === id)) return false;
    this.startGhostId = id;
    this.game.ui.renderStateScreen();
    return true;
  }
  start() {
    this.leave();
    this.game.challenges.leave();
    this.campaignHigh = this.game.highScore;
    this.game.mode = this.game.menuMode = "ghost";
    this.game.highScore = this.best;
    this.selectedId = this.startGhostId;
    this.switchReadyAt = 0;
    this.aiScore = this.catches = 0;
    this.result = null;
    this.game.startRun(1);
    this.game.ui.announce("ghostMode.started", { name: this.selected()?.name || "Blaze" });
    canvas.focus({ preventScroll: true });
  }
  leave() {
    if (!this.active) return;
    if (this.campaignHigh !== null) this.game.highScore = this.campaignHigh;
    this.campaignHigh = null;
    this.game.mode = "campaign";
    this.selectedId = null;
    this.brain.reset();
  }
  menu() {
    this.leave();
    this.game.challenges.menu();
    this.game.menuMode = "ghost";
    this.game.ui.renderStateScreen();
    this.game.ui.updateHUD();
  }
  resetActors() {
    if (!this.active) return;
    if (!this.selected()) this.selectedId = this.game.ghosts.entities[0]?.id || null;
    for (const ghost of this.game.ghosts.entities) ghost.next = ghost.dir;
    this.brain.reset();
  }
  switchTo(id) {
    const ghost = this.game.ghosts.entities.find(g => g.id === id);
    if (!this.active || this.game.state !== "playing" || !ghost ||
      id === this.selectedId || this.remaining() > 1e-9 ||
      this.game.gameTime < ghost.releaseAt || ghost.wallHop || ghost.wallPlan) return false;
    const previous = this.selected();
    if (previous) previous.next = null;
    this.selectedId = id;
    ghost.next = ghost.dir;
    this.switchReadyAt = this.game.gameTime + GHOST_SWITCH_COOLDOWN;
    this.game.ui.announce("ghostMode.switched", { name: ghost.name });
    this.game.ghostModePanel.render();
    canvas.focus({ preventScroll: true });
    return true;
  }
  setDirection(dir) {
    if (!this.active || this.game.state !== "playing" || !DIRS[dir]) return;
    const ghost = this.selected();
    if (!ghost || this.game.gameTime < ghost.releaseAt || ghost.wallHop) return;
    ghost.next = dir;
    if (ghost.progress > 0 && dir === OPPOSITE[ghost.dir]) this.game.movement.reverse(ghost);
  }
  useSkill() {
    const ghost = this.selected();
    const used = useControlledGhostSkill(this.game, ghost);
    if (used) this.game.ghostModePanel.render();
    return used;
  }
  chooseDirection(ghost) {
    if (ghost.next && this.game.movement.canGo(ghost, ghost.next)) return ghost.next;
    return this.game.movement.canGo(ghost, ghost.dir) ? ghost.dir : null;
  }
  collectPellet(col, row) {
    const game = this.game, value = game.maze.grid[row][col];
    if (value !== 2 && value !== 3) return;
    game.maze.grid[row][col] = 0;
    game.maze.pellets--;
    this.aiScore += value === 3 ? 50 : 10;
    if (value === 3) {
      game.powerUntil = game.gameTime + POWER_DURATION;
      for (const ghost of game.ghosts.entities) {
        ghost.wallPlan = ghost.wallHop = null;
        if (game.gameTime >= ghost.releaseAt) game.movement.reverse(ghost);
        if (this.controls(ghost)) ghost.next = ghost.dir;
      }
      const p = game.movement.position(game.player.entity);
      game.effects.burst(p.x, p.y, "#ffe15b", 18);
      game.audio.play("power");
      game.ui.announce("ghostMode.powerWarning");
    } else game.audio.play("pellet");
    if (!game.maze.pellets) this.finish(false);
  }
  checkCollisions() {
    const game = this.game, p = game.movement.position(game.player.entity);
    for (const ghost of game.ghosts.entities) {
      if (game.gameTime < ghost.releaseAt || ghost.wallHop) continue;
      const g = game.movement.position(ghost);
      if (Math.hypot(p.x - g.x, p.y - g.y) > TILE * 0.68) continue;
      if (game.ghosts.ghostFrightened(ghost)) {
        this.aiScore += 200;
        game.effects.burst(g.x, g.y, ghost.color, 16);
        Object.assign(ghost, game.movement.actor(10, 9, "up"));
        ghost.next = "up";
        ghost.releaseAt = game.gameTime + GHOST_RESPAWN_DELAY;
        ghost.immuneUntil = game.powerUntil;
        ghost.skillEpoch = ghost.releaseAt;
        ghost.skillReadyAt = ghost.releaseAt + 5;
        ghost.wallPlan = ghost.wallHop = null;
        game.audio.play("ghost");
        game.ui.announce("ghostMode.eaten", { name: ghost.name });
      } else if (game.gameTime >= game.invulnerableUntil) {
        this.catches++;
        game.lives--;
        game.score += 200;
        this.best = Math.max(this.best, game.score);
        game.highScore = this.best;
        game.effects.burst(p.x, p.y, ghost.color, 24);
        game.arcade.impact("ghost");
        game.powerUntil = 0;
        if (!game.lives) this.finish(true);
        else {
          game.changeState("dying");
          game.audio.play("hurt");
          game.ui.announce("ghostMode.caught", { lives: game.lives });
        }
        break;
      }
    }
  }
  finish(won) {
    if (this.result) return;
    const points = remainingPelletPoints(this.game.maze.grid);
    this.result = { won, remainingPoints: points };
    this.game.score += points;
    this.best = Math.max(this.best, this.game.score);
    this.game.highScore = this.best;
    this.game.wallet.credit(points);
    this.game.maze.phase = "complete";
    this.game.changeState(won ? "victory" : "gameover");
    this.game.audio.play(won ? "victory" : "hurt");
    this.game.ui.announce(won ? "ghostMode.wonDescription" : "ghostMode.lostDescription");
  }
}
