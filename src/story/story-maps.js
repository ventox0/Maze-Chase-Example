import { COLS, DIRS, ROWS } from "../data/config.js";
import { createLevelMap } from "../gameplay/map-generation.js";

// Hikâye haritaları sabit tohumla üretilir: her oyuncu aynı sokakları görür.
export const HOME = { col: 10, row: 17 };

export function field(map, from) {
  const out = map.map((row) => row.map(() => Infinity)),
    queue = [[from.col, from.row]];
  out[from.row][from.col] = 0;
  for (const [x, y] of queue)
    for (const d of Object.values(DIRS)) {
      const nx = x + d.x,
        ny = y + d.y;
      if (map[ny]?.[nx] === undefined || map[ny][nx] === 1 || out[ny][nx] < Infinity) continue;
      out[ny][nx] = out[y][x] + 1;
      queue.push([nx, ny]);
    }
  return out;
}
const cells = (map, test) => {
  const list = [];
  map.forEach((row, y) => row.forEach((c, x) => test(c, x, y) && list.push({ col: x, row: y })));
  return list;
};

// Birbirinden ve başlangıçtan uzak yollar: fener, kapı ve kilit yerleri.
export function spread(map, from, count, avoid = []) {
  const distance = field(map, from),
    chosen = [],
    open = cells(
      map,
      (c, x, y) => x % 2 && y % 2 && distance[y][x] > 3 && distance[y][x] < Infinity &&
        !(x > 7 && x < 13 && y > 7 && y < 12) &&
        !avoid.some((a) => a.col === x && a.row === y),
    );
  while (chosen.length < count && open.length) {
    const score = ({ col, row }) =>
      Math.min(
        distance[row][col],
        ...chosen.map((c) => 1.5 * (Math.abs(c.col - col) + Math.abs(c.row - row))),
      );
    open.sort((a, b) => score(b) - score(a) || a.row - b.row || a.col - b.col);
    chosen.push(open.shift());
  }
  return chosen;
}
export const farthest = (map, from) => spread(map, from, 1)[0];

// Dört yanı kapalı cepler: içindeki yem yalnızca mıknatısla (veya atlayarak) alınır.
function seal(map, count, start) {
  const sealed = [];
  for (const spot of spread(map, start, 60)) {
    if (sealed.length === count) break;
    if (sealed.some((s) => Math.abs(s.col - spot.col) + Math.abs(s.row - spot.row) < 6)) continue;
    const trial = map.map((row) => row.slice());
    for (const d of Object.values(DIRS)) trial[spot.row + d.y][spot.col + d.x] = 1;
    const reach = field(trial, start),
      broken = cells(
        trial,
        (c, x, y) => c !== 1 && reach[y][x] === Infinity &&
          !(x === spot.col && y === spot.row) &&
          !sealed.some((s) => s.col === x && s.row === y),
      );
    if (broken.length) continue;
    trial.forEach((row, y) => (map[y] = row));
    sealed.push(spot);
  }
  return sealed;
}

/* seed/style: labirent. pellets: all | none | trail. power: güç yemi sayısı.
   split: o sütunu duvara çevirir, iki yaka yalnızca atlayarak bağlanır.
   sealed: kapalı cep sayısı. Dönüş, haritayı ve bulunan cepleri içerir. */
export function buildStoryMap({ seed, style = 2, pellets = "all", power = 0, split, sealed = 0 }) {
  const map = createLevelMap(style, { seed, styleLevel: style });
  const powers = cells(map, (c) => c === 3);
  powers.slice(power).forEach(({ col, row }) => (map[row][col] = 2));
  if (split) for (let y = 0; y < ROWS; y++) map[y][split] = 1;
  const start = split === HOME.col ? { col: 9, row: 17 } : HOME;
  if (split === HOME.col) map[start.row][start.col] = 0;
  const pockets = seal(map, sealed, start);
  pockets.forEach(({ col, row }) => (map[row][col] = 2));
  if (pellets !== "all")
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) if (map[y][x] === 2) map[y][x] = 0;
  if (pellets === "trail") {
    // Birkaç durağa uğrayan ışık izi; oyuncuyu sokaklarda gezdirir.
    let at = start;
    for (const stop of [...spread(map, start, 4).reverse()]) {
      const back = field(map, stop);
      while (back[at.row][at.col] > 0) {
        const d = Object.values(DIRS).find(
          (d) => back[at.row + d.y][at.col + d.x] === back[at.row][at.col] - 1,
        );
        at = { col: at.col + d.x, row: at.row + d.y };
        if (map[at.row][at.col] === 0) map[at.row][at.col] = 2;
      }
    }
  }
  return { map, start, pockets };
}
