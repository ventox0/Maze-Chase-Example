import { $, canvas } from "../core/dom.js";
import { GameComponent } from "../core/GameComponent.js";
import { GHOST_SWITCH_COOLDOWN } from "../gameplay/GhostMode.js";

// Canlı maçta kontrol edilecek hayaletler ve ortak geçiş beklemesi.
export class GhostModePanel extends GameComponent {
  constructor(game) { super(game); this.key = ""; }
  bindEvents() {
    for (const id of ["ghost-control-list", "ghost-quick-switch"]) {
      $(id).addEventListener("click", event => {
        if (event.target.closest("[data-ghost-skill]")) { this.game.ghostMode.useSkill(); canvas.focus({ preventScroll: true }); return; }
        const button = event.target.closest("[data-control-ghost]");
        if (button && !button.disabled) this.game.ghostMode.switchTo(button.dataset.controlGhost);
      });
    }
    $("ghost-skill-button").addEventListener("click", () => { this.game.ghostMode.useSkill(); canvas.focus({ preventScroll: true }); });
    $("ghost-return-menu").addEventListener("click", this.game.ghostMode.menu);
  }
  render() {
    const game = this.game, mode = game.ghostMode, t = game.i18n.t;
    document.documentElement.dataset.ghostMode = String(mode.active);
    $("ghost-mode-panel").hidden = !mode.active;
    $("ghost-quick-switch").hidden = !mode.active;
    $("ghost-return-menu").hidden = !mode.active || !["victory", "gameover"].includes(game.state);
    $("lives-label").textContent = t(mode.active ? "ghostMode.lives" : "livesLabel");
    if (!mode.active) { this.key = ""; return; }
    const wait = Math.ceil(mode.remaining());
    const selectedGhost = mode.selected();
    const skillWait = Math.max(0, Math.ceil((selectedGhost?.manualReadyAt || 0) - game.gameTime));
    const key = [skillWait, game.i18n.language, game.state, mode.selectedId, wait, game.lives, game.maze.pellets, mode.aiScore,
      ...game.ghosts.entities.map(g => `${g.id}:${Math.max(0, Math.ceil(g.releaseAt - game.gameTime))}:${game.ghosts.ghostFrightened(g)}`),
      Object.keys(game.assets.ghosts).length].join("|");
    $("ghost-switch-meter").style.width = `${Math.max(0, 1 - mode.remaining() / GHOST_SWITCH_COOLDOWN) * 100}%`;
    if (key === this.key) return;
    this.key = key;
    const selected = mode.selected();
    const skillButton = $("ghost-skill-button");
    skillButton.textContent = t("ghostMode.skill." + selected?.id) + (skillWait ? ` · ${skillWait}s` : "");
    skillButton.disabled = game.state !== "playing" || !selected || !game.ghosts.ghostSkillsEnabled(selected) || skillWait > 0 || !!selected.wallHop;
    $("ghost-controlled-name").textContent = selected?.name || "—";
    $("ghost-switch-status").textContent = t(wait ? "ghostMode.switchWait" : "ghostMode.switchReady", { seconds: wait });
    $("ghost-target-status").textContent = t("ghostMode.targetStatus", { lives: game.lives, pellets: game.maze.pellets });
    $("ghost-ai-score").textContent = t("ghostMode.aiScore", { points: game.i18n.formatScore(mode.aiScore) });
    const focusId = document.activeElement?.dataset?.controlGhost;
    const cards = game.ghosts.entities.map((ghost, index) => {
      const controlled = mode.controls(ghost), respawning = Math.max(0, Math.ceil(ghost.releaseAt - game.gameTime));
      const disabled = controlled || wait > 0 || game.state !== "playing" || respawning > 0 || !!ghost.wallHop || !!ghost.wallPlan;
      const status = respawning ? t("ghostMode.respawn", { seconds: respawning }) : controlled ? t("ghostMode.controlled") : t("ghostMode.ai");
      const sprite = game.assets.ghosts[ghost.id];
      const portrait = sprite ? `<img src="${sprite.toDataURL()}" alt="">` : `<i class="ghost-icon" aria-hidden="true"></i>`;
      return `<button type="button" class="ghost-pick${controlled ? " selected" : ""}" data-control-ghost="${ghost.id}" aria-pressed="${controlled}" aria-label="${t("ghostMode.select", { name: ghost.name, status })}" style="--ghost:${ghost.color}" ${disabled ? "disabled" : ""}>${portrait}<span><strong>${ghost.name}</strong><small>${status}${game.ghosts.ghostFrightened(ghost) ? " · " + t("ghostMode.frightened") : ""}</small></span><kbd>${index + 1}</kbd></button>`;
    }).join("");
    $("ghost-control-list").innerHTML = cards;
    $("ghost-quick-switch").innerHTML = `<p>${t("ghostMode.quick")} · ${t(wait ? "ghostMode.switchWait" : "ghostMode.switchReady", { seconds: wait })}</p><div>${cards}</div><button type="button" data-ghost-skill class="ghost-skill-button" ${skillButton.disabled ? "disabled" : ""}>${skillButton.textContent}</button>`;
    if (focusId) document.querySelector(`[data-control-ghost="${focusId}"]:not(:disabled)`)?.focus({ preventScroll: true });
    $("ghost-level-summary").textContent = t("ghostMode.summary");
  }
}
