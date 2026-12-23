// Senaryo adımlarını sırayla işletir. step() dünyanın ilerleyeceği süreyi döndürür;
// 0 ise labirent donar (konuşma, kart, seçim), küçük değer ağır çekimdir.
const TYPE_SPEED = 48;

export class StoryDirector {
  constructor() {
    this.stop();
  }
  run(script, onDone) {
    this.script = script;
    this.onDone = onDone;
    this.current = null;
    this.next();
  }
  stop() {
    this.script = null;
    this.current = null;
    this.onDone = null;
  }
  next(value) {
    const script = this.script;
    if (!script) return;
    const { value: step, done } = script.next(value);
    if (this.script !== script) return;
    if (done) {
      const finish = this.onDone;
      this.stop();
      finish?.();
    } else this.current = { elapsed: 0, ...step };
  }
  step(dt) {
    const c = this.current;
    if (!c) return 0;
    c.elapsed += dt;
    if (c.kind === "until") {
      if (c.test(dt)) this.next();
      return dt;
    }
    if (c.kind === "wait") {
      const t = Math.min(1, c.elapsed / c.duration);
      c.tick?.(t);
      if (t >= 1) this.next();
      return dt * c.scale;
    }
    if (c.kind === "card" && c.elapsed >= c.duration) this.next();
    return 0;
  }
  // Oynanan an: labirent akıyor. Konuşma, kart, seçim ve kararma sayılmaz.
  get playable() {
    const c = this.current;
    return c?.kind === "until" || (c?.kind === "wait" && c.scale > 0);
  }
  // Oynanan adımları sıradaki konuşmaya ya da kararmaya kadar geçer.
  skipPlay() {
    const script = this.script;
    while (this.script === script && this.playable) {
      this.current.tick?.(1);
      this.next();
    }
  }
  // Konuşmada ilk basış yazıyı tamamlar, ikincisi sonraki satıra geçer.
  advance(length = 0, instant = false) {
    const c = this.current;
    if (c?.kind === "card") {
      this.next();
      return true;
    }
    if (c?.kind !== "say") return false;
    if (!instant && this.typed() < length) {
      c.elapsed = Infinity;
      return true;
    }
    if (c.index + 1 < c.lines.length) {
      c.index++;
      c.elapsed = 0;
    } else this.next();
    return true;
  }
  typed() {
    return Math.floor((this.current?.elapsed || 0) * TYPE_SPEED);
  }
  choose(id) {
    if (this.current?.kind !== "choice") return false;
    if (!this.current.options.some(([key]) => key === id)) return false;
    this.next(id);
    return true;
  }
}
