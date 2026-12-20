// Deterministik zaman örneklemesi: duraklatma, kare adımı ve azaltılmış hareket
// aynı pozları verir. Ana oyuna bağlanmadan tasarım incelemesi yapılabilir.
export const clamp = value => Math.max(0, Math.min(1, value));
export const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
export const windowed = (p, start, end) => smooth((p - start) / (end - start));
export function poseAt(mode, seconds, duration, reduced = false) {
  const cycle = Math.floor(seconds / duration), p = (seconds % duration) / duration;
  const pose = { p, x: 250, y: 195, angle: 0, sx: 1, sy: 1, flip: false, impact: 0, jump: 0, action: 0, ghost: 1 };
  if (reduced) { pose.impact = mode === 'feast' ? Math.sin(p * Math.PI) ** 2 : 0; return pose; }
  const wave = Math.sin(seconds * Math.PI * (mode === 'boost' ? 5 : 2));
  if (mode === 'idle') { pose.y -= Math.sin(seconds * 1.6) * 2; pose.sx += wave * 0.006; pose.sy -= wave * 0.006; }
  if (mode === 'walk') { pose.y -= (1 + wave) * 2.5; pose.angle = wave * 0.035; pose.sx += wave * 0.018; pose.sy -= wave * 0.018; }
  if (mode === 'boost') { pose.y -= (1 + wave) * 2; pose.angle = 0.11 + wave * 0.018; pose.sx = 1.065 + wave * 0.012; pose.sy = 0.94 - wave * 0.009; }
  if (mode === 'jump') {
    const flight = windowed(p, 0.12, 0.88), reverse = cycle % 2 === 1;
    pose.x = 250 + (reverse ? -1 : 1) * (-100 + 200 * flight);
    pose.flip = reverse;
    pose.jump = Math.sin(flight * Math.PI);
    pose.y -= pose.jump * 94;
    const preparation = Math.sin(clamp(p / 0.12) * Math.PI) * (p < 0.12 ? 1 : 0);
    const landing = Math.sin(clamp((p - 0.88) / 0.12) * Math.PI) * (p > 0.88 ? 1 : 0);
    pose.sx = 1 + (preparation + landing) * 0.09 - pose.jump * 0.025;
    pose.sy = 1 - (preparation + landing) * 0.08 + pose.jump * 0.035;
    pose.angle = (reverse ? -1 : 1) * Math.sin(flight * Math.PI * 2) * 0.065;
  }
  if (mode === 'magnet' || mode === 'shield') { pose.y -= Math.sin(seconds * 2.2) * 3; pose.angle = Math.sin(seconds * 1.8) * 0.018; }
  if (mode === 'feast') {
    pose.x = 210;
    const windup = windowed(p, 0.12, 0.3) * (1 - windowed(p, 0.3, 0.4));
    const attack = windowed(p, 0.3, 0.46) * (1 - windowed(p, 0.58, 0.85));
    pose.x += -windup * 15 + attack * 58;
    pose.y -= attack * 9;
    pose.angle = -windup * 0.09 + attack * 0.12;
    pose.sx += attack * 0.035;
    pose.sy -= attack * 0.025;
    pose.impact = windowed(p, 0.43, 0.48) * (1 - windowed(p, 0.54, 0.8));
    pose.action = attack;
    pose.ghost = 1 - windowed(p, 0.48, 0.76);
  }
  return pose;
}
