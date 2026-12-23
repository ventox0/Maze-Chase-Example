import { DIRS } from "../../src/data/config.js";
import { MAGNET_RADIUS } from "../../src/data/abilities.js";

const JUMP_COST = 7;
// Atlayışları da bilen yol bulucu: hedefe giden ilk adımı döndürür.
function firstStep(story, from, goals, { jumps, avoid }) {
  const grid = story.map,
    best = new Map(),
    open = [{ ...from, cost: 0, first: null }],
    wanted = new Set(goals.map((g) => g.col + "," + g.row));
  while (open.length) {
    open.sort((a, b) => a.cost - b.cost);
    const at = open.shift(),
      key = at.col + "," + at.row;
    if (best.has(key)) continue;
    best.set(key, at);
    if (wanted.has(key)) return at;
    for (const [dir, d] of Object.entries(DIRS)) {
      let col = at.col + d.x,
        row = at.row + d.y,
        walls = 0;
      while (jumps && walls < 3 && col > 0 && row > 0 && col < 20 && row < 22 && grid[row][col] === 1) {
        walls++;
        col += d.x;
        row += d.y;
      }
      if (col < 1 || row < 1 || col > 19 || row > 21 || grid[row][col] === 1) continue;
      const cost = at.cost + (walls ? JUMP_COST : 1) + avoid(col, row);
      open.push({ col, row, cost, first: at.first || { dir, jump: walls > 0 } });
    }
  }
  return null;
}

const magnetCharging = (story) => story.time < story.game.abilities.magnetReadyAt - 0.5;

/* Hikâyeyi oynayan basit oyuncu. careful: hayaletlerden sakınır ve
   ölebilir; yoksa yalnızca hedefe gider. */
export class StoryBot {
  constructor(game, { careful = false } = {}) {
    this.game = game;
    this.careful = careful;
    this.sticky = null;
  }
  goals(story) {
    const meeting = /goal\.meet\.(\w+)/.exec(story.goal)?.[1];
    if (meeting) return [story.npcs[meeting]];
    // Mıknatıs dolarken bozulmuşlardan uzak durulur.
    if (story.targets.length && this.careful && !story.magnetOn && magnetCharging(story)) return this.refuge(story);
    if (story.targets.length) return story.targets.map((id) => story.ghost(id));
    const tagging = /goal\.tag\.(\w+)/.exec(story.goal)?.[1];
    if (tagging) return [story.ghost(tagging)];
    if (story.portal) return [story.portal];
    const waiting = story.beacons.filter((b) => !b.lit);
    if (waiting.length) return waiting[0].order ? waiting.slice(0, 1) : waiting;
    if (/survive/.test(story.goal)) return this.refuge(story);
    // Seçilen yem yenene kadar değişmez; eşit uzaklıkta gidip gelinmez.
    const s = this.sticky;
    if (s && s.scene === story.scene.id && story.map[s.row][s.col] === s.value) return [s];
    const cells = [];
    story.map.forEach((r, row) =>
      r.forEach((value, col) => {
        if (value === 2 || (value === 3 && !story.trap)) cells.push({ col, row, value, scene: story.scene.id });
      }),
    );
    return cells;
  }
  // Dayanma sahnelerinde hayaletlerin en uzağına kaçar.
  refuge(story) {
    const fields = story.game.ghosts.entities
        .filter((g) => story.touchable(g))
        .map((g) => story.game.movement.distanceField(g)),
      cells = [];
    story.map.forEach((r, row) => r.forEach((c, col) => c !== 1 && cells.push({ col, row })));
    const score = (c) => Math.min(99, ...fields.map((f) => f[c.row][c.col]));
    return cells.sort((a, b) => score(b) - score(a)).slice(0, 1);
  }
  play() {
    const { game } = this,
      { story } = game;
    if (game.state === "cutscene") return game.cutscenes.finishCutscene();
    if (game.state !== "playing") return;
    const kind = story.director.current?.kind;
    if (kind === "say" || kind === "card") return story.advance();
    if (kind === "choice") return story.pick("next");
    if (kind !== "until" || game.abilities.jump) return;
    story.pressed = true;
    const p = game.player.entity,
      { q, e } = story.scene.abilities || {},
      goals = this.goals(story);
    if (!goals.length) return;
    const magnet = e === "magnet",
      pull = goals.some((g) => story.gap(g) <= MAGNET_RADIUS * 0.95),
      pulling = story.targets.length || goals[0].magnet;
    if (magnet && (pulling ? pull : story.map[p.row][p.col] === 0)) game.abilities.useAbility("e");
    if (e === "boost") game.abilities.useAbility("e");
    // Karar bir sonraki hücreden verilir; hücre ortasında geri dönülmez.
    const d = p.progress > 0 ? DIRS[p.dir] : { x: 0, y: 0 },
      at = { col: p.col + d.x, row: p.row + d.y },
      threats = this.careful
        ? game.ghosts.entities.filter((g) => story.touchable(g) && !(game.gameTime < game.powerUntil))
        : [],
      fields = threats.map((g) => game.movement.distanceField(g)),
      purple = (col, row) => story.infected({ col, row }),
      avoid = (col, row) => {
        if (!this.careful) return 0;
        const near = Math.min(99, ...fields.map((f) => f[row][col]));
        return (near < 6 ? (6 - near) * 6 : 0) + (purple(col, row) ? 12 : 0) +
          (story.trap && story.map[row][col] === 3 ? 20 : 0);
      };
    // Kapalı cepteki hedefe yan hücresinden değil, mıknatıs uzaklığından yaklaşılır.
    const reachable = pulling && goals[0].magnet
      ? goals.flatMap((g) => this.around(story, g))
      : goals;
    const step = firstStep(story, at, reachable, {
      jumps: q === "jump" && game.gameTime >= game.abilities.jumpReadyAt - 1.5,
      avoid,
    }) || firstStep(story, at, reachable, { jumps: q === "jump", avoid });
    if (!step?.first) return;
    if (step.value === undefined && goals[0].value) {
      const hit = goals.find((g) => g.col === step.col && g.row === step.row);
      if (hit) this.sticky = hit;
    }
    p.next = step.first.dir;
    if (e === "shield") {
      const s = DIRS[p.next],
        ahead = purple(at.col + s.x, at.row + s.y) || threats.some((g) => story.gap(g) < 60);
      if (ahead) game.abilities.useAbility("e");
      // Kalkan hazır değilken mor kuşağın önünde beklenir.
      const [, last] = story.scene.zone || [];
      if (last && this.careful && at.row === last + 1 && !purple(at.col, at.row) && purple(at.col + s.x, at.row + s.y) && game.gameTime >= game.abilities.shieldUntil)
        p.next = Object.keys(DIRS).find((dir) => game.movement.canGo(at, dir) && !purple(at.col + DIRS[dir].x, at.row + DIRS[dir].y)) || p.next;
    }
    if (step.first.jump) game.abilities.useJump();
  }
  around(story, g) {
    const out = [];
    story.map.forEach((r, row) =>
      r.forEach((c, col) => {
        if (c !== 1 && !(col === g.col && row === g.row) && Math.hypot(col - g.col, row - g.row) < 2.6) out.push({ col, row });
      }),
    );
    return out;
  }
}
