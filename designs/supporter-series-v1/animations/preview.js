import { THEMES, MODES } from './themes.js';
import { poseAt, smooth, clamp, windowed } from './motion.js';

const $ = id => document.getElementById(id);
const W = 500, H = 300, HERO = 170;
let mode = 'walk', elapsed = 0, paused = false, speed = 1, previous = null;
const preference = matchMedia('(prefers-reduced-motion: reduce)');
$('reduced').checked = preference.matches;
let reduced = preference.matches;
const stages = [];

$('modes').innerHTML = MODES.map(item => `<button type="button" data-mode="${item.id}" aria-pressed="${item.id === mode}">${item.name}</button>`).join('');
$('stages').innerHTML = THEMES.map(theme => `<article class="card" style="--accent:${theme.color};--glow:${theme.color}12"><div class="stage"><canvas id="stage-${theme.id}" width="1000" height="600" role="img" aria-label="${theme.name} animasyon önizlemesi"></canvas></div><div class="copy"><h2>${theme.name}</h2><p>${theme.detail}</p><p class="signature">Özel bitiriş · ${theme.signature}</p></div></article>`).join('');
function describe() {
  const selected = MODES.find(item => item.id === mode);
  $('mode-description').textContent = selected.description;
  document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  stages.forEach(stage => stage.canvas.setAttribute('aria-label', `${stage.theme.name} · ${selected.name}`));
}
$('modes').addEventListener('click', event => {
  const button = event.target.closest('[data-mode]');
  if (!button) return;
  mode = button.dataset.mode; elapsed = 0; describe();
});
$('play').addEventListener('click', () => {
  paused = !paused;
  $('play').textContent = paused ? 'Oynat' : 'Duraklat';
  $('play').setAttribute('aria-pressed', String(paused));
});
$('restart').addEventListener('click', () => { elapsed = 0; });
$('speed').addEventListener('change', () => { speed = Number($('speed').value); });
$('reduced').addEventListener('change', () => { reduced = $('reduced').checked; });
preference.addEventListener('change', event => { reduced = event.matches; $('reduced').checked = reduced; });

function pathMotif(c, motif, radius) {
  c.beginPath();
  if (motif === 'scale') {
    c.moveTo(-radius, -radius * 0.4); c.quadraticCurveTo(0, radius * 1.5, radius, -radius * 0.4); c.lineTo(0, -radius); c.closePath();
  } else if (motif === 'diamond') {
    c.moveTo(0, -radius); c.lineTo(radius * 0.6, 0); c.lineTo(0, radius); c.lineTo(-radius * 0.6, 0); c.closePath();
  } else {
    const points = motif === 'sun' ? 16 : 8;
    for (let i = 0; i < points; i++) {
      const angle = i / points * Math.PI * 2, length = i % 2 ? radius * 0.3 : radius;
      const x = Math.cos(angle) * length, y = Math.sin(angle) * length;
      if (!i) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }
}
function motif(c, theme, x, y, radius, angle = 0, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.globalAlpha *= alpha;
  c.fillStyle = theme.secondary; c.strokeStyle = theme.color; c.lineWidth = 1;
  pathMotif(c, theme.motif, radius); c.fill(); c.stroke(); c.restore();
}
function ring(c, theme, x, y, radius, alpha, stretch = 1) {
  c.save(); c.globalAlpha *= alpha; c.strokeStyle = theme.color; c.lineWidth = 1.6;
  c.beginPath(); c.ellipse(x, y, radius, radius * stretch, 0, 0, Math.PI * 2); c.stroke(); c.restore();
}
function hero(c, stamp, pose, alpha = 1, dx = 0, dy = 0) {
  c.save(); c.globalAlpha *= alpha; c.translate(pose.x + dx, pose.y + dy);
  c.rotate(pose.angle); c.scale(pose.flip ? -pose.sx : pose.sx, pose.sy);
  c.drawImage(stamp, -HERO / 2, -HERO / 2, HERO, HERO); c.restore();
}
function ghost(c, x, y, alpha, scale, angle = 0) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale, scale); c.globalAlpha *= alpha;
  c.fillStyle = '#3dd8e7'; c.strokeStyle = '#182334'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, -7, 26, Math.PI, 0); c.lineTo(26, 30);
  for (let x = 26; x > -26; x -= 13) c.lineTo(x - 6.5, 23), c.lineTo(x - 13, 30);
  c.closePath(); c.fill(); c.stroke();
  for (const x of [-9, 10]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, -7, 7, 10, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#182334'; c.beginPath(); c.ellipse(x - 2, -6, 3, 5, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function background(c, theme, pose) {
  c.clearRect(0, 0, W, H);
  c.strokeStyle = '#9196b413'; c.lineWidth = 1;
  for (let x = 20; x < W; x += 32) { c.beginPath(); c.moveTo(x, 267); c.lineTo(250 + (x - 250) * 1.7, H); c.stroke(); }
  for (const y of [267, 279, 297]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.save(); c.fillStyle = '#000'; c.globalAlpha = 0.2 * (1 - pose.jump * 0.45); c.beginPath();
  c.ellipse(pose.x, 279, 55 * (1 - pose.jump * 0.32), 7 * (1 - pose.jump * 0.35), 0, 0, Math.PI * 2); c.fill(); c.restore();
  if (mode === 'jump') {
    c.fillStyle = '#191d31'; c.strokeStyle = theme.color + '70'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(232, 245, 36, 33, 5); c.fill(); c.stroke();
    c.strokeStyle = '#c1c1df20'; c.beginPath(); c.moveTo(232, 262); c.lineTo(268, 262); c.moveTo(249, 245); c.lineTo(249, 262); c.stroke();
  }
}
function ambient(c, theme, pose, time) {
  const count = reduced ? 4 : 9;
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2 + time * 0.24;
    const radius = 99 + Math.sin(i * 2 + time) * 9;
    motif(c, theme, pose.x + Math.cos(a) * radius, pose.y + Math.sin(a) * radius * 0.75, 2 + (i % 3), a, 0.2 + 0.22 * (0.5 + Math.sin(time * 2 + i) * 0.5));
  }
}
function boost(c, theme, stamp, pose, time) {
  for (let i = 4; i >= 1; i--) hero(c, stamp, pose, 0.15 * (1 - i / 5), -i * 17, i * 1.2);
  c.save(); c.strokeStyle = theme.color; c.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const travel = ((time * 0.9 + i * 0.173) % 1), x = pose.x - 80 - travel * 160, y = pose.y - 70 + i * 11;
    c.globalAlpha = Math.sin(travel * Math.PI) * 0.45; c.lineWidth = i % 3 ? 1 : 2.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 15 + i % 4 * 9, y); c.stroke();
    if (i % 3 === 0) motif(c, theme, x + 8, y, 3.5, -time, 0.6);
  }
  c.restore();
}
function magnet(c, theme, pose, time) {
  c.save(); c.translate(pose.x, pose.y); c.rotate(-0.15);
  for (let i = 0; i < 2; i++) ring(c, theme, 0, 0, 106 + i * 12, 0.15 + i * 0.05, 0.75);
  c.restore();
  for (let i = 0; i < 11; i++) {
    const progress = ((time * 0.44 + i / 11) % 1), radius = 174 * (1 - smooth(progress)) + 25;
    const angle = i * 2.4 + progress * 2;
    const x = pose.x + Math.cos(angle) * radius, y = pose.y + Math.sin(angle) * radius * 0.6;
    c.save(); c.globalAlpha = Math.sin(progress * Math.PI); c.fillStyle = '#ffe6ab'; c.shadowColor = theme.color; c.shadowBlur = 10;
    c.beginPath(); c.arc(x, y, 2.8, 0, Math.PI * 2); c.fill(); c.restore();
    motif(c, theme, x - Math.cos(angle) * 9, y - Math.sin(angle) * 9, 2, angle, 0.35 * Math.sin(progress * Math.PI));
  }
}
function shield(c, theme, pose, time) {
  const radius = 108 + (reduced ? 0 : Math.sin(time * 2) * 3);
  const gradient = c.createRadialGradient(pose.x, pose.y, 70, pose.x, pose.y, radius);
  gradient.addColorStop(0, theme.color + '00'); gradient.addColorStop(0.85, theme.color + '06'); gradient.addColorStop(1, theme.color + '32');
  c.fillStyle = gradient; c.beginPath(); c.arc(pose.x, pose.y, radius, 0, Math.PI * 2); c.fill();
  ring(c, theme, pose.x, pose.y, radius, 0.55); ring(c, theme, pose.x, pose.y, radius + 5, 0.13);
  const count = theme.motif === 'sun' ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2 + time * 0.22;
    motif(c, theme, pose.x + Math.cos(angle) * radius, pose.y + Math.sin(angle) * radius, 5, angle, 0.65);
    if (theme.motif === 'star' && i % 2 === 0) { c.save(); c.globalAlpha = 0.12; c.strokeStyle = theme.color; c.beginPath(); c.moveTo(pose.x + Math.cos(angle) * radius, pose.y + Math.sin(angle) * radius); c.lineTo(pose.x + Math.cos(angle + Math.PI * 0.75) * radius, pose.y + Math.sin(angle + Math.PI * 0.75) * radius); c.stroke(); c.restore(); }
  }
}
function feastBack(c, theme, stamp, pose, time) {
  const progress = 1 - pose.ghost;
  if (theme.motif === 'star') {
    ring(c, theme, 338, 184, 42 * (1 - progress) + 8, 0.4 * pose.action, 1);
    ghost(c, 350 - progress * 86, 185 - Math.sin(progress * Math.PI) * 38, pose.ghost, 1 - progress * 0.7, progress * 1.5);
  } else {
    ghost(c, 355 + progress * 35, 190 - Math.sin(progress * Math.PI) * 33, pose.ghost, 1 - progress * 0.65, progress * (theme.motif === 'scale' ? 0.8 : -0.65));
  }
  if (theme.motif === 'diamond' && pose.action > 0.05) {
    c.save(); c.globalAlpha = pose.action * 0.45; c.fillStyle = '#1a102d'; c.strokeStyle = theme.color; c.lineWidth = 2;
    c.beginPath(); c.moveTo(320, 93); c.lineTo(344, 175); c.lineTo(327, 261); c.lineTo(318, 190); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  if (theme.motif === 'scale' && !reduced && pose.action > 0) {
    for (let i = 3; i >= 1; i--) hero(c, stamp, pose, pose.action * (0.15 - i * 0.03), -i * 15, 0);
  }
}
function feastFront(c, theme, pose) {
  if (!pose.impact) return;
  const x = 325, y = 185, impact = pose.impact;
  ring(c, theme, x, y, 16 + (1 - pose.ghost) * 60, impact * 0.7);
  if (theme.motif === 'scale') {
    c.save(); c.strokeStyle = theme.secondary; c.lineWidth = 3; c.globalAlpha = impact;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(305 + i * 13, 140); c.quadraticCurveTo(360 + i * 8, 178, 310 + i * 13, 225); c.stroke(); } c.restore();
  } else {
    const count = theme.motif === 'sun' ? 12 : 8;
    for (let i = 0; i < count; i++) { const angle = i / count * Math.PI * 2, radius = 27 + (1 - pose.ghost) * 48; motif(c, theme, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 5 + impact * 3, angle, impact * 0.9); }
  }
  if (pose.p > 0.62) { c.save(); c.globalAlpha = (1 - windowed(pose.p, 0.82, 1)); c.fillStyle = theme.secondary; c.font = '600 11px system-ui'; c.textAlign = 'center'; c.fillText(theme.signature, 250, 35); c.restore(); }
}
// Kostümün ağırlığı ve bitiriş dili pozlara da yansır; ortak zaman çizelgesi
// korunur, kıyafetler aynı hareketin yalnızca farklı renkte kopyaları olmaz.
function themePose(theme, pose, time) {
  if (reduced) return pose;
  if (mode === 'walk' || mode === 'idle') {
    if (theme.motif === 'star') { pose.y -= 3 + Math.sin(time * 1.8) * 3; pose.angle *= 0.5; }
    if (theme.motif === 'scale') { pose.angle *= 0.65; pose.sy *= 1 - (0.5 + Math.sin(time * 5) * 0.5) * 0.015; }
    if (theme.motif === 'diamond') { pose.angle *= 0.4; pose.x += Math.sin(time * 1.6) * 2; }
  }
  if (mode === 'jump') {
    if (theme.motif === 'star') { pose.y -= pose.jump * 8; pose.angle *= 0.5; }
    if (theme.motif === 'scale') { pose.angle *= 1.45; pose.sx *= 1 + pose.jump * 0.018; }
    if (theme.motif === 'diamond') pose.angle *= 0.35;
  }
  if (mode === 'feast') {
    if (theme.motif === 'star') { pose.x -= pose.action * 32; pose.y -= pose.action * 13; pose.angle = -pose.action * 0.04; }
    if (theme.motif === 'scale') { pose.x += pose.action * 16; pose.angle += pose.action * 0.035; }
    if (theme.motif === 'diamond') { pose.angle *= 0.25; pose.x += pose.action * 5; }
  }
  return pose;
}
function jumpAccent(c, theme, pose, time) {
  if (reduced || pose.jump < 0.1) return;
  if (theme.motif === 'sun') {
    ring(c, theme, pose.x, 275, 22 + pose.jump * 25, pose.jump * 0.35, 0.2);
  } else if (theme.motif === 'star') {
    ring(c, theme, pose.x, pose.y + 50, 55, pose.jump * 0.3, 0.17);
  } else if (theme.motif === 'diamond') {
    c.save(); c.globalAlpha = pose.jump * 0.23; c.strokeStyle = theme.color; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(pose.x - 24, 275); c.lineTo(pose.x + 4, 250); c.lineTo(pose.x + 20, 275); c.stroke(); c.restore();
  }
}
function draw(stage) {
  const { c, theme, stamp } = stage, selected = MODES.find(item => item.id === mode);
  const pose = themePose(theme, poseAt(mode, elapsed, selected.duration, reduced), elapsed);
  const time = reduced ? 0 : elapsed;
  background(c, theme, pose);
  if (!reduced) ambient(c, theme, pose, time);
  if (mode === 'boost' && !reduced) boost(c, theme, stamp, pose, time);
  if (mode === 'magnet') magnet(c, theme, pose, time);
  if (mode === 'feast') feastBack(c, theme, stamp, pose, time);
  if (mode === 'jump') jumpAccent(c, theme, pose, time);
  if (mode === 'jump' && pose.jump > 0.1 && !reduced) {
    for (let i = 0; i < 6; i++) motif(c, theme, pose.x - (pose.flip ? -1 : 1) * (12 + i * 10), pose.y + 75 + i * 3, 2 + i % 2, time + i, (1 - i / 6) * 0.3 * pose.jump);
  }
  hero(c, stamp, pose);
  // İki küçük vurgu yüzü örtmeden taç ve alt tokayı canlandırır.
  if (!reduced) for (const [i, y] of [-0.35, 0.29].entries()) {
    const sparkle = Math.max(0, Math.sin(elapsed * 2.1 + i * 2.8)) ** 8;
    if (sparkle > 0.05) motif(c, theme, pose.x + (i ? 0 : 5), pose.y + y * HERO, 2 + sparkle * 4, 0.3, sparkle * 0.8);
  }
  if (mode === 'shield') shield(c, theme, pose, time);
  if (mode === 'feast') feastFront(c, theme, pose);
  c.save(); c.globalAlpha = 0.45; c.fillStyle = theme.color; c.font = '9px ui-monospace,monospace'; c.fillText('SUPPORTER / '+selected.name.toLocaleUpperCase('tr-TR'), 20, 26); c.restore();
}
function animate(now) {
  if (previous !== null && !paused && !document.hidden) elapsed += Math.min((now - previous) / 1000, 0.05) * speed;
  previous = now;
  stages.forEach(draw);
  $('clock').textContent = elapsed.toFixed(1).replace('.', ',') + ' sn';
  requestAnimationFrame(animate);
}
const loaded = await Promise.allSettled(THEMES.map(async theme => {
  const image = new Image(); image.src = theme.image; await image.decode();
  const stamp = document.createElement('canvas'); stamp.width = stamp.height = 256;
  stamp.getContext('2d').drawImage(image, 0, 0, 256, 256);
  const canvas = $('stage-'+theme.id), c = canvas.getContext('2d');
  c.scale(2, 2); stages.push({ theme, canvas, c, stamp });
}));
const failures = loaded.filter(result => result.status === 'rejected').length;
$('load-status').textContent = failures ? `${failures} kostüm yüklenemedi. Sayfayı yerel sunucudan açıp yenile.` : '';
describe(); requestAnimationFrame(animate);
