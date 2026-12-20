import assert from 'node:assert/strict';
import { sandbox } from './helpers/game-harness.mjs';
import { LanWorld } from '../server/LanWorld.js';
import { useControlledGhostSkill } from '../src/gameplay/controlled-ghost-skills.js';
const game = sandbox.game;
game.ghostMode.start(); game.gameTime = 20;
const [blaze, haze, glitch] = game.ghosts.entities;
for (const g of [blaze,haze,glitch]) { g.releaseAt = 0; g.immuneUntil = 0; }
const speed = game.ghosts.ghostSpeed(blaze);
assert(game.ghostMode.useSkill());
assert(game.ghosts.ghostSpeed(blaze) > speed);
assert(!game.ghostMode.useSkill());
const readyAt = blaze.manualReadyAt;
game.ghostMode.switchTo('haze');
assert(game.ghostMode.useSkill());
Object.assign(game.player.entity, game.movement.actor(haze.col, haze.row));
assert(game.ghosts.playerSlowed());
assert.equal(blaze.manualReadyAt, readyAt);
game.powerUntil = game.gameTime + 10;
assert(!useControlledGhostSkill(game,glitch));
game.powerUntil = 0;
let spot;
for (let row=1;row<game.maze.grid.length-1&&!spot;row++) for(let col=1;col<game.maze.grid[row].length-2;col++)
 if(game.maze.walkable(col,row)&&game.maze.grid[row][col+1]===1&&game.maze.walkable(col+2,row)) {spot={col,row};break;}
assert(spot);
Object.assign(glitch, game.movement.actor(spot.col,spot.row,'right'), {next:'right'});
assert(useControlledGhostSkill(game,glitch));
assert(glitch.wallHop);
game.ghosts.updateGhostSkill(glitch,.5);
assert.equal(glitch.col,spot.col+2);
assert(!glitch.wallHop);
console.log('PASS solo: sprint, slow field, wall hop, cooldown and frightened-mode restriction');
const w = new LanWorld('ghostAi');
for(let i=0;i<2;i++){const p=w.addPlayer('p'+i,'P'+i,i);p.connected=true;}
w.start('p0');w.update(3);w.gameTime=20;
const [a,b]=w.players.values(), g=w.ghosts.entities[0];
assert(w.useAbility(a,'q'));
assert(!w.useAbility(a,'q'));
assert(!w.useAbility(b,'e'));
assert.equal(w.snapshot().ghosts.find(x=>x.id===g.id).skillCooldown,10);
assert.equal(a.stats.abilities,1);
w.powerUntil=30;
assert(!w.useAbility(b,'q'));
console.log('PASS LAN: authoritative owner, Q action, cooldown snapshot and power restriction');
// Every new selectable character starts in the three-ghost roster and keeps its cooldown on switches.
for (const id of ['cinder','rush','moss','dozer','shade']) {
  game.ghostMode.menu();
  assert(game.ghostMode.chooseStartingGhost(id));
  game.ghostMode.start(); game.gameTime = 20;
  assert.equal(game.ghosts.entities.length, 3);
  const g = game.ghostMode.selected(); assert.equal(g.id,id); g.releaseAt=0;
  if (id === 'shade') {
    let wallSpot;
    for(let row=1;row<game.maze.grid.length-1&&!wallSpot;row++)
      for(let col=1;col<game.maze.grid[row].length-3;col++)
        if(game.maze.walkable(col,row)&&game.maze.grid[row][col+1]===1&&game.maze.walkable(col+2,row)) {wallSpot={col,row};break;}
    assert(wallSpot); Object.assign(g,game.movement.actor(wallSpot.col,wallSpot.row,'right'),{next:'right'});
  }
  Object.assign(game.player.entity,game.movement.actor(g.col,g.row));
  const baseline=game.ghosts.ghostSpeed(g);
  assert(game.ghostMode.useSkill(),id);
  assert(!game.ghostMode.useSkill(),id+' cooldown');
  if(['cinder','rush'].includes(id)) assert(game.ghosts.ghostSpeed(g)>baseline);
  if(id==='moss') assert.equal(game.ghosts.playerSpeedMultiplier(),.8);
  if(id==='dozer') assert.equal(game.ghosts.playerSpeedMultiplier(),.5);
  if(id==='shade') assert(g.wallHop);
  game.powerUntil=game.gameTime+10;
  assert(!useControlledGhostSkill(game,g));
}
console.log('PASS all five new ghosts: solo roster, active skill, unique effect, cooldown and frightened restriction');
const team = new LanWorld('ghostAi');
for(let i=0;i<4;i++){const p=team.addPlayer('team'+i,'P'+i,i);p.connected=true;}
team.players.get('team0').preferredGhost='shade';
team.players.get('team1').preferredGhost='moss';
team.players.get('team2').preferredGhost='dozer';
team.start('team0'); team.update(3); team.gameTime=20;
assert.deepEqual(team.ghosts.entities.map(g=>g.id),['shade','moss','dozer']);
assert.equal(team.players.get('team0').controlledGhost,'shade');
assert.equal(team.players.get('team3').controlledGhost,null);
assert(team.useAbility(team.players.get('team1'),'q'));
assert(team.snapshot().ghosts.find(g=>g.id==='moss').skillActive);
console.log('PASS LAN: selected specialist roster stays capped at three and authority tracks abilities');
// Shade traverses two contiguous walls, but cannot land in a third wall.
game.ghostMode.menu(); game.ghostMode.chooseStartingGhost('shade'); game.ghostMode.start(); game.gameTime=50;
const shade=game.ghostMode.selected(); shade.releaseAt=0;
const originalWalkable=game.maze.walkable;
const originalGrid=game.maze.grid;
game.maze.grid=Array.from({length:7},()=>Array(8).fill(1));
game.maze.grid[3][1]=0;game.maze.grid[3][4]=0;
game.maze.walkable=(col,row)=>game.maze.grid[row]?.[col]!==undefined&&game.maze.grid[row][col]!==1;
Object.assign(shade,game.movement.actor(1,3,'right'),{next:'right'});
assert(useControlledGhostSkill(game,shade)); assert.equal(shade.wallHop.col,4);
shade.wallHop=null; shade.manualReadyAt=0; game.maze.grid[3][4]=1;
assert(!useControlledGhostSkill(game,shade)); assert.equal(shade.manualReadyAt,0);
game.maze.grid=originalGrid;game.maze.walkable=originalWalkable;
console.log('PASS Shade crosses two walls only when the landing cell is open');
