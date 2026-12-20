import { DIRS, TILE } from '../data/config.js';

// Bekleme ve etki oyuncuda değil hayalette tutulur; kontrol devri sıfırlamaz.
export const GHOST_SKILLS = {
  blaze: { cooldown: 10, duration: 2 },
  haze: { cooldown: 12, duration: 3 },
  glitch: { cooldown: 12, duration: 0.5 },
  cinder: { cooldown: 11, duration: 3 },
  rush: { cooldown: 12, duration: 2 },
  moss: { cooldown: 14, duration: 4 },
  dozer: { cooldown: 14, duration: 2 },
  shade: { cooldown: 15, duration: 0.5 },
};
export function useControlledGhostSkill(game, ghost) {
  const skill = GHOST_SKILLS[ghost?.id];
  if (!skill || game.state !== 'playing' || !game.ghosts.ghostSkillsEnabled(ghost) ||
      game.gameTime < (ghost.manualReadyAt || 0) || ghost.wallHop || ghost.wallPlan) return false;
  if (ghost.id === 'glitch' || ghost.id === 'shade') {
    if (ghost.progress > 1e-6) return false;
    const dir = ghost.next || ghost.dir, d = DIRS[dir];
    if (!d || game.maze.grid[ghost.row + d.y]?.[ghost.col + d.x] !== 1) return false;
    const walls = ghost.id === 'shade' && game.maze.grid[ghost.row + 2*d.y]?.[ghost.col + 2*d.x] === 1 ? 2 : 1;
    const col = ghost.col + (walls + 1)*d.x, row = ghost.row + (walls + 1)*d.y;
    if (!game.maze.walkable(col, row)) return false;
    ghost.wallHop = { col, row, dir, from: game.movement.position(ghost),
      to: { x: (col + .5)*TILE, y: (row + .5)*TILE }, elapsed: 0 };
    ghost.moving = false;
  } else ghost.manualUntil = game.gameTime + skill.duration;
  ghost.manualReadyAt = game.gameTime + skill.cooldown;
  return true;
}
