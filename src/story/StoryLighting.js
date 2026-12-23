import { HEIGHT, TILE, WIDTH } from "../data/config.js";

const FADE = 0.55;

// Karanlık katmanı: yenen her yem hücresini kalıcı aydınlatır. Hangi hücrenin
// ışıklı olduğu çizimden bağımsız tutulur; katmanlar ilk çizimde kurulur.
export class StoryLighting {
  constructor() {
    this.reset(0);
  }
  reset(darkness) {
    this.darkness = darkness;
    this.lit = new Set();
    this.fading = [];
    this.mask = null;
  }
  key(col, row) {
    return col + "," + row;
  }
  light(col, row, delay = 0) {
    const key = this.key(col, row);
    if (this.lit.has(key)) return;
    this.lit.add(key);
    this.fading.push({ col, row, age: -delay });
  }
  lightAll(grid, from) {
    grid.forEach((cells, row) =>
      cells.forEach((cell, col) => {
        if (cell !== 1)
          this.light(col, row, Math.hypot(col - from.col, row - from.row) * 0.06);
      }),
    );
  }
  // En uzaktaki ışıklı hücreleri söndürür; oyuncunun yakını yanık kalır.
  dim(count, col, row) {
    const far = [...this.lit]
      .map((key) => {
        const [x, y] = key.split(",").map(Number);
        return { key, d: Math.hypot(x - col, y - row) };
      })
      .filter((c) => c.d > 5)
      .sort((a, b) => b.d - a.d)
      .slice(0, count);
    if (!far.length) return;
    const gone = new Set(far.map((c) => c.key));
    this.restore([...this.lit].filter((key) => !gone.has(key)));
  }
  restore(lit) {
    this.lit = new Set(lit);
    this.fading = [];
    this.mask = null;
  }
  update(dt) {
    for (const cell of this.fading) cell.age += dt;
  }
  isLit(col, row) {
    return this.lit.has(this.key(col, row));
  }
  // Bir noktanın görünürlüğü: oyuncunun çevresi veya yakılmış hücre.
  visibility(point, player) {
    if (this.darkness < 0.5) return 1;
    const distance = Math.hypot(point.x - player.x, point.y - player.y) / TILE;
    const near = Math.max(0, Math.min(1, 3 - distance));
    const cell = this.isLit(
      Math.floor(point.x / TILE),
      Math.floor(point.y / TILE),
    );
    return Math.max(near, cell ? 1 : 0);
  }

  carve(ctx, x, y, radius, strength) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.85})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalCompositeOperation = "source-over";
  }
  layer() {
    const layer = document.createElement("canvas");
    layer.width = WIDTH;
    layer.height = HEIGHT;
    return layer;
  }
  draw(ctx, player) {
    if (!this.darkness) return;
    if (!this.mask) {
      this.mask = this.layer();
      this.frame = this.layer();
      const m = this.mask.getContext("2d");
      m.fillStyle = `rgba(4,5,12,${this.darkness})`;
      m.fillRect(0, 0, WIDTH, HEIGHT);
      const waiting = new Set(this.fading.map((c) => this.key(c.col, c.row)));
      for (const key of this.lit)
        if (!waiting.has(key)) this.carveCell(m, ...key.split(",").map(Number), 1);
    }
    this.fading = this.fading.filter((cell) => {
      if (cell.age < FADE) return true;
      this.carveCell(this.mask.getContext("2d"), cell.col, cell.row, 1);
      return false;
    });
    const f = this.frame.getContext("2d");
    f.clearRect(0, 0, WIDTH, HEIGHT);
    f.drawImage(this.mask, 0, 0);
    for (const cell of this.fading)
      if (cell.age > 0) this.carveCell(f, cell.col, cell.row, cell.age / FADE);
    this.carve(f, player.x, player.y, TILE * 2.7, 1);
    ctx.drawImage(this.frame, 0, 0, WIDTH, HEIGHT);
  }
  carveCell(ctx, col, row, strength) {
    this.carve(ctx, (col + 0.5) * TILE, (row + 0.5) * TILE, TILE * 1.7, strength * 0.8);
  }
}
