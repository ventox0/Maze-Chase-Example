import { canvas, ctx } from "../core/dom.js";
import { GameComponent } from "../core/GameComponent.js";
import {
  drawPlayer,
  drawGhostEffects,
  drawGhost,
  drawPellets,
  drawAbilities,
  drawLifePellet,
} from "./ArcadeDrawing.js";
import { PlayerAnimation } from "./PlayerAnimation.js";
import { HEIGHT, LIFE_PELLET, TILE, WIDTH } from "../data/config.js";

// Canvas boyutlandırma ve tüm oyun çizimleri.
export class CanvasRenderer extends GameComponent {
  constructor(game) {
    super(game);
    this.playerAnimation = new PlayerAnimation();
  }

  configureCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(WIDTH * ratio);
    canvas.height = Math.round(HEIGHT * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  drawPlayer() {
    const game = this.game;
    if (game.story?.active && game.story.avatar) return this.drawAvatarGhost();
    const
      player = game.player.entity,
      skin = game.player.currentPlayerSkin();
    const alpha =
      game.state === "playing" &&
      game.gameTime < game.invulnerableUntil &&
      (game.settings.reduced || Math.floor(game.gameTime * 8) % 2 === 0)
        ? 0.45
        : 1;
    drawPlayer(
      ctx,
      game.movement.position(player),
      this.playerAnimation.pose(game.settings.reduced),
      game.shop.playerSprite(skin) || game.assets.players[skin],
      player.dir,
      game.abilities.jump,
      alpha,
    );
  }
  drawGhostEffects(ghost) {
    const game = this.game;
    drawGhostEffects(
      ctx,
      ghost,
      game.movement.position(ghost),
      game.gameTime,
      game.ghosts.ghostSkillsEnabled(ghost),
      game.ghosts.ghostCycle(ghost, ghost.id === "moss" ? 8 : 9),
      game.ghosts.sprinting(ghost),
      ghost.wallPlan || ghost.wallHop,
      game.settings.reduced,
    );
  }
  // Öbür Taraf bölümlerinde oyuncu Haze'dir.
  drawAvatarGhost() {
    const { game } = this,
      p = game.movement.position(game.player.entity),
      blink = game.gameTime < game.invulnerableUntil && Math.floor(game.gameTime * 8) % 2 === 0;
    ctx.save();
    if (blink || game.settings.reduced && game.gameTime < game.invulnerableUntil) ctx.globalAlpha = 0.45;
    drawGhost(ctx, { id: "haze", color: "#f4a0db", index: 0, dir: game.player.entity.dir }, p,
      game.assets.ghosts[game.story.avatar], game.gameTime, false, false, false);
    ctx.restore();
  }
  // Boy'lar ve dostlar: boyanmış sprite, taşıyıcıda mor hale.
  drawBoy(id, actor, { carrier = false, scale = 1 } = {}) {
    const { story, movement, gameTime } = this.game,
      p = movement.position(actor),
      image = story.art.boy(id),
      size = TILE * 1.18 * scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (carrier) {
      ctx.shadowColor = "#a35bff";
      ctx.shadowBlur = 14 + Math.sin(gameTime * 7) * 4;
    }
    if (actor.dir === "left") ctx.scale(-1, 1);
    const bob = actor.moving ? Math.sin(gameTime * 16) * 0.9 : 0;
    if (image) ctx.drawImage(image, -size / 2, -size / 2 + bob, size, size);
    ctx.restore();
  }
  drawShadow(ghost) {
    const p = this.game.movement.position(ghost),
      wave = Math.sin(this.game.gameTime * 8 + ghost.index) * 2;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = "#1a0f2e";
    ctx.strokeStyle = ghost.color;
    ctx.shadowColor = ghost.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-9, 10);
    ctx.quadraticCurveTo(-13 - wave, -4, 0, -12);
    ctx.quadraticCurveTo(13 + wave, -4, 9, 10);
    ctx.quadraticCurveTo(0, 5 + wave, -9, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d9c2ff";
    for (const x of [-4, 4]) ctx.fillRect(x - 1.5, -4, 3, 4);
    ctx.restore();
  }
  // Bozulma halesi, çekilen kıvılcım ve hedef işareti.
  drawCorruption(ghost) {
    const { story, movement, player, gameTime } = this.game,
      p = movement.position(ghost);
    ctx.save();
    if (ghost.corrupt) {
      ctx.strokeStyle = "#a35bff";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -gameTime * 18;
      ctx.beginPath();
      ctx.arc(p.x, p.y, TILE * (ghost.giant ? 1.5 : 0.78), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (story.targets.includes(ghost.id) && ghost.pulled > 0) {
      const eye = movement.position(player.entity);
      ctx.strokeStyle = "#ffe15b";
      ctx.lineWidth = 1 + ghost.pulled * 3;
      ctx.shadowColor = "#ffe15b";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(eye.x, eye.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Karanlıkta hayaletin yalnızca gözleri seçilir.
  drawStoryGhost(ghost) {
    const { story, movement, player } = this.game;
    if (ghost.hidden) return;
    const p = movement.position(ghost),
      // Dev Kıvılcım kendi ışığını yayar, karanlıkta da görünür.
      seen = ghost.eyesOnly
        ? 0
        : ghost.giant ? 1 : story.lighting.visibility(p, movement.position(player.entity));
    if (seen > 0) {
      ctx.save();
      ctx.globalAlpha = seen;
      if (ghost.boy) this.drawBoy(ghost.boy, ghost, { carrier: ghost.boy === "red" });
      else if (ghost.shadow) this.drawShadow(ghost);
      else if (ghost.giant)
        story.art.drawFace(ctx, p.x, p.y + Math.sin(this.game.gameTime * 5), TILE * 0.85, "dark");
      else this.drawGhost(ghost);
      this.drawCorruption(ghost);
      ctx.restore();
    }
    if (seen >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - seen;
    ctx.fillStyle = ghost.color;
    ctx.shadowColor = ghost.color;
    ctx.shadowBlur = 9;
    for (const x of [-4, 4]) {
      ctx.beginPath();
      ctx.ellipse(p.x + x, p.y - 2, 2.2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawGhost(ghost) {
    const game = this.game,
      frightened =
        game.gameTime < game.powerUntil && game.gameTime >= ghost.immuneUntil &&
        !ghost.still;
    const blink =
      frightened &&
      !game.settings.reduced &&
      game.powerUntil - game.gameTime < 3 &&
      Math.floor(game.gameTime * 5) % 2 === 0;
    this.drawGhostEffects(ghost);
    if (game.ghostMode?.controls(ghost)) {
      const p = game.movement.position(ghost);
      ctx.save();
      ctx.strokeStyle = ghost.color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 5, TILE * 0.62, TILE * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#f4f0ff"; ctx.beginPath();
      ctx.moveTo(p.x - 3, p.y - 17); ctx.lineTo(p.x + 3, p.y - 17); ctx.lineTo(p.x, p.y - 13); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    drawGhost(
      ctx,
      ghost,
      game.movement.position(ghost),
      game.assets.ghosts[ghost.id],
      game.gameTime,
      frightened,
      blink,
      game.gameTime < ghost.releaseAt,
      { reduced: game.settings.reduced, sprinting: game.ghosts.sprinting(ghost),
        active: game.ghosts.ghostSkillsEnabled(ghost) && game.gameTime < (ghost.manualUntil || 0),
        hopping: !!ghost.wallHop, progress: (ghost.wallHop?.elapsed || 0) / 0.5 },
    );
  }

  render(time) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#070914";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const { story } = this.game;
    if (story?.stage) {
      if (story.view) story.art.drawCity(ctx, story.view);
      this.drawStoryVeil();
      return;
    }
    ctx.save();
    const offset = this.game.arcade.offset();
    ctx.translate(offset.x, offset.y);
    ctx.drawImage(this.game.maze.wallLayer, 0, 0, WIDTH, HEIGHT);
    if (story?.active) this.drawStoryWorld(time);
    else drawPellets(ctx, this.game.maze.grid, time);
    // Merkezdeki doğma noktası yolu kapatmayan küçük bir etiketle işaretlenir.
    ctx.fillStyle = "#69617f";
    ctx.font = "6px ui-monospace,monospace";
    ctx.textAlign = "center";
    if (this.game.maze.phase === "maze" && !story?.active)
      ctx.fillText(this.game.i18n.t("ghostHQ"), 10.5 * TILE, 10.6 * TILE);
    if (this.game.maze.grid[LIFE_PELLET.row][LIFE_PELLET.col] === 4)
      this.drawLifePellet(time);
    drawAbilities(
      ctx,
      this.game.movement.position(this.game.player.entity),
      this.game.player.entity.dir,
      {
        jump: this.game.abilities.jump,
        magnet: this.game.gameTime < this.game.abilities.magnetUntil,
        boost: this.game.gameTime < this.game.abilities.boostUntil,
        shield: this.game.gameTime < this.game.abilities.shieldUntil,
      },
      this.game.gameTime,
    );
    this.game.ghosts.entities.forEach(
      story?.active ? this.drawStoryGhost : this.drawGhost,
    );
    if (story?.active)
      for (const npc of Object.values(story.npcs)) this.drawBoy(npc.id, npc);
    this.drawPlayer();
    if (story?.active) this.drawStoryThought();
    for (const t of this.game.abilities.pelletTrails) {
      ctx.globalAlpha = Math.min(1, t.life / 0.15);
      ctx.fillStyle = "#ffe15b";
      ctx.beginPath();
      ctx.arc(t.x, t.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.game.settings.effectsAllowed("particles")
      ? this.game.effects.particles
      : []) {
      ctx.globalAlpha = p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    for (const f of this.game.effects.floatingTexts) {
      ctx.globalAlpha = f.life;
      ctx.fillStyle = "#ffe15b";
      ctx.font = "bold 12px ui-monospace,monospace";
      ctx.fillText(f.text, f.x, f.y - 12);
    }
    ctx.globalAlpha = 1;
    if (this.game.cutscenes.current) this.game.cutscenes.drawCutscene();
    ctx.restore();
    this.game.arcade.drawFeedback(ctx);
    if (story?.active) this.drawStoryVeil();
  }

  // Yemler karanlığın üstünde kendi ışıklarıyla görünür; uzaktakiler soluktur.
  drawStoryWorld(time) {
    const { story, movement, player, maze } = this.game,
      eye = movement.position(player.entity);
    for (const lamp of story.lamps) this.drawLamp(lamp);
    story.lighting.draw(ctx, eye);
    this.drawBlight(time);
    if (story.portal) this.drawPortal(story.portal, time);
    story.beacons.forEach((b, i) => this.drawBeacon(b, i, time));
    maze.grid.forEach((cells, row) =>
      cells.forEach((cell, col) => {
        if (cell !== 2 && cell !== 3) return;
        const x = (col + 0.5) * TILE,
          y = (row + 0.5) * TILE;
        if (story.special?.col === col && story.special.row === row) {
          story.art.drawPellet(ctx, x, y, time);
          return;
        }
        if (cell === 3 && story.trap) {
          story.art.drawFace(ctx, x, y + Math.sin(time * 4 + col) * 1.2, 7, "dark");
          return;
        }
        const far = Math.hypot(x - eye.x, y - eye.y) / TILE / story.scene.glowRange;
        ctx.save();
        ctx.globalAlpha = cell === 3 ? 1 : Math.max(0, Math.min(1, 1.15 - far));
        ctx.fillStyle = "#ffe15b";
        ctx.shadowColor = "#ffe15b";
        ctx.shadowBlur = cell === 3 ? 16 : 6;
        ctx.beginPath();
        ctx.arc(x, y, cell === 3 ? 5 + Math.sin(time * 4) * 0.9 : 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }),
    );
  }
  // Yayılan mor karanlık ve sabit kuşaklar yalnızca yolları kaplar.
  drawBlight(time) {
    const { story, maze } = this.game;
    if (!story.blight && !story.scene.zone) return;
    ctx.save();
    maze.grid.forEach((cells, row) =>
      cells.forEach((cell, col) => {
        if (cell === 1 || !story.infected({ col, row })) return;
        ctx.globalAlpha = 0.55 + Math.sin(time * 3 + col * 1.7 + row) * 0.15;
        ctx.fillStyle = "#6a2fb5";
        ctx.fillRect(col * TILE + 1, row * TILE + 1, TILE - 2, TILE - 2);
      }),
    );
    ctx.restore();
  }
  drawPortal({ col, row }, time) {
    const x = (col + 0.5) * TILE,
      y = (row + 0.5) * TILE;
    ctx.save();
    ctx.strokeStyle = ctx.shadowColor = "#9dffcb";
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2.4;
    for (const r of [8, 12 + Math.sin(time * 4) * 2]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawBeacon(beacon, index, time) {
    const { story } = this.game,
      x = (beacon.col + 0.5) * TILE,
      y = (beacon.row + 0.5) * TILE,
      color = { lock: "#6fe36a", page: "#dcecff", seal: "#ffd252", memory: "#f4a0db" }[beacon.kind] || "#4fb3ff",
      next = !beacon.order || story.beacons.findIndex((b) => !b.lit) === index;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = ctx.fillStyle = ctx.shadowColor = color;
    ctx.lineWidth = 2;
    ctx.shadowBlur = beacon.lit ? 20 : next ? 9 + Math.sin(time * 5) * 4 : 0;
    ctx.globalAlpha = beacon.lit || next ? 1 : 0.35;
    if (beacon.kind === "page") {
      if (!beacon.lit) ctx.fillRect(-5, -7, 10, 14);
    } else if (beacon.kind === "lock") {
      if (!beacon.lit) {
        ctx.fillRect(-7, -2, 14, 10);
        ctx.beginPath();
        ctx.arc(0, -2, 5, Math.PI, 0);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      beacon.lit ? ctx.fill() : ctx.stroke();
    }
    // Süreli fenerin kalan ışığı halka olarak azalır.
    if (beacon.lit && beacon.burn) {
      ctx.beginPath();
      ctx.arc(0, 0, 14, -Math.PI / 2, -Math.PI / 2 + (beacon.left / beacon.burn) * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawLamp({ col, row }) {
    const x = (col + 0.5) * TILE,
      y = (row + 0.5) * TILE;
    ctx.save();
    ctx.fillStyle = ctx.shadowColor = "#ffe15b";
    ctx.shadowBlur = 18;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + side * TILE * 0.8, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawStoryThought() {
    const { story, i18n, movement, player } = this.game;
    if (!story.thought) return;
    const text = i18n.t(story.thought.key),
      p = movement.position(player.entity);
    ctx.save();
    ctx.globalAlpha = Math.min(1, story.thought.left / 0.4);
    ctx.font = "italic 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 22,
      x = Math.max(w / 2 + 6, Math.min(WIDTH - w / 2 - 6, p.x)),
      y = p.y < 70 ? p.y + 36 : p.y - 36;
    ctx.fillStyle = "#f4f0ff";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 13, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = "#1b1830";
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }
  // Sahne geçişi ve güç yemi yendiğinde ekran kenarının kısa kararması.
  drawStoryVeil() {
    const { story } = this.game;
    if (story.edge > 0) {
      const g = ctx.createRadialGradient(
        WIDTH / 2, HEIGHT / 2, WIDTH * 0.2, WIDTH / 2, HEIGHT / 2, WIDTH * 0.75,
      );
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${Math.min(1, story.edge * 2)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    if (story.veil > 0) {
      ctx.fillStyle = `rgba(3,4,9,${story.veil})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  drawLifePellet(time) {
    drawLifePellet(
      ctx,
      time,
      this.game.i18n.t("lifeCanvas"),
      this.game.i18n.t(this.game.lives < 3 ? "lifeReward" : "pointsReward"),
    );
  }
}
