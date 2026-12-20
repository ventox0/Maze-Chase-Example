import { GameComponent } from "../core/GameComponent.js";
import { DIRS, OPPOSITE } from "../data/config.js";

// Yemlere çok kaynaklı BFS; yakın tehlike, güç yemi ve çıkmaz sokaklar yön
// seçiminde değerlendirilir. Karar yalnızca hücre merkezinde verilir.
export class HeroBrain extends GameComponent {
  constructor(game) { super(game); this.recent = []; }
  reset() { this.recent = []; }
  pelletField(powerOnly = false) {
    const grid = this.game.maze.grid;
    const field = grid.map(row => row.map(() => Infinity)), queue = [];
    for (let row = 0; row < grid.length; row++)
      for (let col = 0; col < grid[row].length; col++)
        if (grid[row][col] === 3 || (!powerOnly && grid[row][col] === 2)) {
          field[row][col] = 0; queue.push({ col, row });
        }
    for (let i = 0; i < queue.length; i++) {
      const { col, row } = queue[i];
      for (const d of Object.values(DIRS)) {
        const x = col + d.x, y = row + d.y;
        if (this.game.maze.walkable(x, y) && field[y][x] === Infinity) {
          field[y][x] = field[row][col] + 1; queue.push({ col: x, row: y });
        }
      }
    }
    return field;
  }
  choose() {
    const game = this.game, player = game.player.entity;
    this.recent.push(`${player.col},${player.row}`);
    if (this.recent.length > 18) this.recent.shift();
    const options = Object.keys(DIRS).filter(dir => game.movement.canGo(player, dir));
    const ghosts = game.ghosts.entities.filter(g => g.releaseAt <= game.gameTime + 0.6);
    const threats = ghosts.filter(g => !game.ghosts.ghostFrightened(g)).map(g => game.movement.distanceField(g));
    const prey = ghosts.filter(g => game.ghosts.ghostFrightened(g)).map(g => game.movement.distanceField(g));
    const food = this.pelletField(), power = this.pelletField(true);
    const nearest = (fields, row, col) => Math.min(12, ...fields.map(field => field[row][col]));
    const currentDanger = nearest(threats, player.row, player.col);
    const powered = game.powerUntil - game.gameTime > 2;
    const value = dir => {
      const d = DIRS[dir], col = player.col + d.x, row = player.row + d.y;
      const danger = nearest(threats, row, col), exits = Object.values(DIRS).filter(delta => game.maze.walkable(col + delta.x, row + delta.y)).length;
      const revisits = this.recent.filter(key => key === `${col},${row}`).length;
      let score = Math.min(8, danger) * 1.7 - Math.min(80, food[row][col]) * 0.95;
      if (danger <= 1) score -= 100;
      else if (danger === 2) score -= 26;
      else if (danger === 3) score -= 9;
      if (exits === 1 && danger < 6) score -= 13;
      if (game.maze.grid[row][col] === 2) score += 2.5;
      if (currentDanger < 6 && Number.isFinite(power[row][col])) score -= power[row][col] * 0.9;
      if (game.maze.grid[row][col] === 3) score += currentDanger < 7 ? 28 : 4;
      if (powered && prey.length && !threats.length) score -= nearest(prey, row, col) * 1.4;
      return score + exits * 0.2 - revisits * 2.8 - (dir === OPPOSITE[player.dir] ? 0.35 : 0);
    };
    return options.sort((a, b) => value(b) - value(a))[0] || null;
  }
}
