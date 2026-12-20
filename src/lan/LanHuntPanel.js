import { GHOSTS } from "../data/ghosts.js";
const $ = id => document.getElementById(id);

// Küçük ekranlarda da görünen seçim alanı; sunucu onayı olmadan sahiplik değişmez.
export class LanHuntPanel {
  constructor(ui) { this.ui = ui; }
  select(index) {
    const g = this.ui.state?.ghosts[index];
    if (index === -1) { void this.ui.send("ghostSwitch", { ghostId: null }); return; }
    if (g) void this.ui.send("ghostSwitch", { ghostId: g.id });
  }
  renderLobby(s, me, connected) {
    const panel = $("lobby-ghost-choice"), ui = this.ui;
    const mode = s.lobby?.mode;
    const eligible = s.state === "lobby" && me.role !== "spectator" &&
      (mode === "ghostAi" || (mode === "ghostPvp" && s.ownerId !== me.id));
    panel.hidden = !eligible;
    if (!eligible) { this.lobbyKey = null; return; }
    const players = s.players.filter(p => p.connected && !(mode === "ghostPvp" && p.id === s.ownerId));
    const key = JSON.stringify([ui.language, connected, me.id, me.ready, mode,
      players.map(p => [p.id, p.name, p.preferredGhost])]);
    if (key === this.lobbyKey) return;
    this.lobbyKey = key;
    const title = document.createElement("strong"); title.textContent = ui.t("lobbyGhostTitle");
    const help = document.createElement("p"); help.textContent = ui.t("lobbyGhostHelp");
    panel.replaceChildren(title, help);
    for (const { id, name } of GHOSTS) {
      const owner = players.find(p => p.preferredGhost === id);
      const mine = owner?.id === me.id;
      const button = document.createElement("button"); button.type = "button";
      button.className = "lobby-ghost-option";
      button.setAttribute("aria-pressed", String(!!mine));
      button.disabled = !connected || (!!owner && !mine) || (!mine && !me.preferredGhost && players.filter(p => p.preferredGhost).length >= 3);
      const icon = document.createElement("span");
      icon.className = `mode-ghost mode-ghost-${id}`; icon.setAttribute("aria-hidden", "true");
      const label = document.createElement("span");
      label.textContent = `${name} · ${mine ? ui.t("you") : owner?.name || ui.t("lobbyGhostFree")}`;
      const skill = document.createElement("small"); skill.textContent = ui.t("ghostSkill_" + id);
      label.append(document.createElement("br"), skill);
      button.append(icon, label);
      button.addEventListener("click", () => void ui.send("ghostPreference", { ghostId: mine ? null : id }));
      panel.append(button);
    }
  }
  render(s, me, connected) {
    const panel = $("hunt-controls"), ui = this.ui;
    panel.hidden = !s.hunt;
    if (!s.hunt) { this.key = null; return; }
    const key = JSON.stringify([ui.language, s.matchId, s.state, me.id, me.huntRole, connected, Math.ceil(me.switchRemaining || 0), s.hunt.lives, s.ghosts.map(g => [g.id, g.controllerId, g.respawning])]);
    if (this.key === key) return;
    this.key = key;
    const title = document.createElement("strong");
    title.textContent = ui.t(me.huntRole === "ghost" ? "huntGhostRole" : me.role === "spectator" ? "watchRole" : "huntHeroRole");
    const hint = document.createElement("p");
    hint.textContent = ui.t("huntLives", { lives: s.hunt.lives }) + " · " +
      ui.t(me.huntRole !== "ghost" ? "huntHeroHint" : me.switchRemaining > 0 ? "huntCooldown" : "huntHint", { seconds: Math.ceil(me.switchRemaining || 0) });
    panel.replaceChildren(title, hint);
    if (me.huntRole !== "ghost") return;
    const release = document.createElement("button");
    release.type = "button"; release.textContent = ui.t("huntRelease");
    release.disabled = !connected || s.state !== "playing" || !me.controlledGhost || me.switchRemaining > 1e-9;
    release.addEventListener("click", () => { this.select(-1); $("lan-canvas").focus({ preventScroll: true }); });
    panel.append(release);
    s.ghosts.forEach((g, index) => {
      const button = document.createElement("button");
      const mine = g.controllerId === me.id;
      const controller = s.players.find(p => p.id === g.controllerId);
      button.type = "button";
      button.textContent = `${index + 1} · ${g.id[0].toUpperCase() + g.id.slice(1)} · ${mine ? ui.t("you") : controller?.name || "AI"}`;
      button.style.borderColor = g.color;
      button.setAttribute("aria-pressed", String(mine));
      button.disabled = !connected || s.state !== "playing" || !!g.controllerId || g.respawning || me.switchRemaining > 1e-9;
      button.addEventListener("click", () => { this.select(index); $("lan-canvas").focus({ preventScroll: true }); });
      panel.append(button);
    });
  }
}
