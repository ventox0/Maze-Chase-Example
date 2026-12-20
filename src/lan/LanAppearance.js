import { AssetLoader } from "../rendering/AssetLoader.js";
import { AVATAR_SIZE, avatarLayout } from "../rendering/AvatarLayout.js";
import { SPRITE_SOURCES } from "../data/assets.js";
import { normalizeAppearance } from "../data/lan-options.js";
import { boyColor } from "../data/boy-colors.js";
import { drawAvatar } from "../rendering/AvatarComposer.js";

// Başlık yerleşimi ve atlas kırpması tek oyunculu dükkânla aynıdır.
export class LanAppearance {
  constructor(onReady = () => {}) {
    this.cache = new Map();
    this.sources = new Map();
    this.tints = new WeakMap();
    this.assets = new AssetLoader({
      shop: {
        assetsReady: () => {
          this.cache.clear();
          this.sources.clear();
          this.tints = new WeakMap();
          onReady();
        },
      },
    });
    this.assets.loadSprites({ decorateDOM: false });
    this.assets.loadShopSprites();
  }
  // Sarı gövde piksellerini seçilen rengin tonuna taşır; siyah çizgi,
  // beyaz parlama ve kırmızı dil korunur. Sonuç görsel + renk başına önbellekte.
  tint(image, colorId, outfit = null) {
    const hue = boyColor(colorId).hue;
    if (hue === null || !image || image.complete === false || !image.width)
      return image;
    let byColor = this.tints.get(image);
    if (!byColor) this.tints.set(image, (byColor = new Map()));
    const cacheKey = outfit ? `outfit:${outfit}:${colorId}` : colorId;
    if (byColor.has(cacheKey)) return byColor.get(cacheKey);
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.drawImage(image, 0, 0);
    let pixels;
    try {
      pixels = c.getImageData(0, 0, canvas.width, canvas.height);
    } catch {
      return image;
    }
    if (outfit) recolorOutfitSkin(pixels.data, canvas.width, canvas.height, hue, outfit);
    else recolorYellow(pixels.data, hue);
    c.putImageData(pixels, 0, 0);
    byColor.set(cacheKey, canvas);
    return canvas;
  }
  sprite(value, colorId = "yellow") {
    const { outfit, head } = normalizeAppearance(value);
    if (!outfit && !head) return this.tint(this.assets.players.normal, colorId);
    const key = `${outfit}|${head}|${colorId}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const body = outfit
      ? this.tint(this.assets.cosmetics[outfit], colorId, outfit)
      : this.tint(this.assets.players.normal, colorId);
    const hat = this.assets.cosmetics[head];
    if (
      !body ||
      body.complete === false ||
      (head && !hat) ||
      (outfit && !this.assets.cosmetics[outfit])
    )
      return this.tint(this.assets.players.normal, colorId);
    const image = document.createElement("canvas");
    image.width = image.height = AVATAR_SIZE;
    const layout = avatarLayout(
      body.width,
      body.height,
      outfit,
      head,
      hat?.width,
      hat?.height,
    );
    const c = image.getContext("2d");
    drawAvatar(c, body, hat, layout, head);
    if (this.cache.size >= 64)
      this.cache.delete(this.cache.keys().next().value);
    this.cache.set(key, image);
    return image;
  }
  source(value, colorId = "yellow") {
    const normalized = normalizeAppearance(value),
      key = `${normalized.outfit}|${normalized.head}|${colorId}`;
    if (this.sources.has(key)) return this.sources.get(key);
    const sprite = this.sprite(normalized, colorId);
    const source = sprite?.toDataURL
      ? sprite.toDataURL("image/png")
      : SPRITE_SOURCES.normal;
    if (sprite?.toDataURL) {
      if (this.sources.size >= 64)
        this.sources.delete(this.sources.keys().next().value);
      this.sources.set(key, source);
    }
    return source;
  }
}

// Giysi atlasında sarı kumaş ve altın detaylar da bulunur. Koyu çizgilerle
// ayrılan parlak sarı bölgelerden en büyük olanı yüzdür; yalnızca onu boya.
// Yüzü giysiyle kapalı veya özel çizim olan modellerin tasarımı korunur.
const COVERED_OUTFITS = new Set(["pumpkin", "cyber_armor", "hazmat_suit", "luchador", "skeleton_suit"]);
// Bazı tam giysilerde sarı başlıklar ve kumaşlar yüzle aynı renktedir.
// Bu modellerde yalnızca görünen yüz bölgesi renklendirilir.
const OUTFIT_FACE_WINDOWS = {
  samurai_armor: [0.25, 0.34, 0.86, 0.74],
  construction_suit: [0.40, 0.40, 0.88, 0.68],
  clown_suit: [0.12, 0.04, 0.88, 0.60],
};
export function recolorOutfitSkin(data, width, height, targetHue, outfit) {
  if (COVERED_OUTFITS.has(outfit) || !width || !height) return;
  const region = OUTFIT_FACE_WINDOWS[outfit];
  const count = width * height;
  const candidates = new Uint8Array(count), visited = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const k = i * 4, r = data[k], g = data[k + 1], b = data[k + 2];
    const x = (i % width + .5) / width, y = (Math.floor(i / width) + .5) / height;
    if (region && (x < region[0] || y < region[1] || x > region[2] || y > region[3])) continue;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (data[k + 3] < 80 || max !== r || d < 20 || max < 100) continue;
    const h = (60 * ((g - b) / d) + 360) % 360;
    if (h >= 25 && h <= 70 && d / Math.max(1, max) >= .35) candidates[i] = 1;
  }
  const components = []; let bestScore = 0;
  const stack = [];
  for (let start = 0; start < count; start++) {
    if (!candidates[start] || visited[start]) continue;
    visited[start] = 1; stack.push(start);
    const component = []; let score = 0;
    while (stack.length) {
      const n = stack.pop(), x = n % width, y = Math.floor(n / width), k = n * 4;
      component.push(n);
      // Doygun açık sarı cilt, sarımsı koyu altın süslemelerden daha ağır basar.
      if (data[k] > 180 && data[k + 1] > 145 && data[k + 2] < 110) score++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if ((!dx && !dy) || nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const next = ny * width + nx;
        if (candidates[next] && !visited[next]) { visited[next] = 1; stack.push(next); }
      }
    }
    if (score) { components.push({ pixels: component, score }); bestScore = Math.max(bestScore, score); }
  }
  if (!bestScore) return;
  const mask = new Uint8Array(count);
  // Giysi veya gözlük çizgisi cildi ikiye bölebilir; yalnızca büyük kalan
  // bölgeleri ekle. Küçük toka ve işlemeler kendi renginde kalır.
  for (const component of components)
    if (component.score >= bestScore * .12)
      for (const n of component.pixels) mask[n] = 1;
  recolorYellow(data, targetHue, mask);
}

// Ton 25–70° arası, yeterince doygun pikseller sarı/turuncu gövdedir.
export function recolorYellow(data, targetHue, mask = null) {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0 || (mask && !mask[i / 4])) continue;
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const l = (max + min) / 2;
    if (d < 0.08) continue;
    const s = d / (1 - Math.abs(2 * l - 1));
    if (s < 0.35 || max !== r) continue;
    const h = (60 * ((g - b) / d) + 360) % 360;
    if (h < 25 || h > 70) continue;
    const [nr, ng, nb] = hslToRgb(targetHue, s, l);
    data[i] = nr; data[i + 1] = ng; data[i + 2] = nb;
  }
}
function hslToRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}
