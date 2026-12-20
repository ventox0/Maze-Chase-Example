import assert from 'node:assert/strict';
import { drawGhostEffects, drawGhost } from '../src/rendering/ArcadeDrawing.js';
import { LanWorld } from '../server/LanWorld.js';
function context() {
  const calls=[];
  const ctx=new Proxy({ globalAlpha: 1 }, { get(obj,key) {
    if (key in obj) return obj[key];
    return (...args)=>calls.push([key,...args]);
  }});
  return {ctx,calls};
}
const p={x:60,y:60}, sprite={width:120,height:160}, hop={from:{x:60,y:60},to:{x:108,y:60}};
for(const [id,enabled,sprint,h] of [['blaze',true,true,null],['haze',true,false,null],['glitch',true,false,hop]]) {
  const ghost={id,dir:'right',index:0,color:'#fff',skillActive:true};
  const a=context(); drawGhostEffects(a.ctx,ghost,p,1,enabled,0,sprint,h);
  const b=context(); drawGhostEffects(b.ctx,ghost,p,1,false,0,sprint,h);
  assert(a.calls.some(c=>['stroke','fill','strokeRect'].includes(c[0])));
  assert.equal(b.calls.length,0,`${id} has no active effects while frightened`);
  const c=context(); drawGhost(c.ctx,ghost,p,sprite,1,false,false,false,
    {reduced:false,sprinting:sprint,active:true,hopping:!!h,progress:.5});
  assert(c.calls.some(c=>c[0]==='scale'));
}
const reduced=context(), ghost={id:'haze',dir:'left',index:0,skillActive:true};
drawGhostEffects(reduced.ctx,ghost,p,1,true,0,false,null,true);
const reducedLater=context(); drawGhostEffects(reducedLater.ctx,ghost,p,8,true,0,false,null,true);
assert.deepEqual(reduced.calls,reducedLater.calls,'reduced-motion effect stays visually still');
const w=new LanWorld('ghostAi');
for(let i=0;i<2;i++){let player=w.addPlayer('p'+i,'p'+i,i);player.connected=true;}
w.start('p0'); w.update(3); w.gameTime=20;
const blaze=w.ghosts.entities[0], user=w.players.get('p0');
assert(w.useAbility(user,'q'));
let snap=w.snapshot().ghosts.find(g=>g.id==='blaze');
assert(snap.sprinting && snap.skillActive);
w.gameTime=22.1; snap=w.snapshot().ghosts.find(g=>g.id==='blaze');
assert(!snap.sprinting && !snap.skillActive);
console.log('PASS skill effects, sprite motion, reduced motion, LAN activation and expiration');
