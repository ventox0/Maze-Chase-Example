import { AssetLoader } from "../rendering/AssetLoader.js";
import { AVATAR_SIZE, avatarLayout } from "../rendering/AvatarLayout.js";
import { SPRITE_SOURCES } from "../data/assets.js";
import { normalizeAppearance } from "../data/lan-options.js";
import { boyColor } from "../data/boy-colors.js";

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
  tint(image, colorId) {
    const hue = boyColor(colorId).hue;
    if (hue === null || !image || image.complete === false || !image.width)
      return image;
    let byColor = this.tints.get(image);
    if (!byColor) this.tints.set(image, (byColor = new Map()));
    if (byColor.has(colorId)) return byColor.get(colorId);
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
    recolorYellow(pixels.data, hue);
    c.putImageData(pixels, 0, 0);
    byColor.set(colorId, canvas);
    return canvas;
  }
  sprite(value, colorId = "yellow") {
    const { outfit, head } = normalizeAppearance(value);
    if (!outfit && !head) return this.tint(this.assets.players.normal, colorId);
    const key = `${outfit}|${head}|${outfit ? "" : colorId}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const body = outfit
      ? this.assets.cosmetics[outfit]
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
    const c = image.getContext("2d"),
      b = layout.body,
      h = layout.hat;
    c.drawImage(body, b.x, b.y, b.width, b.height);
    if (h) c.drawImage(hat, h.x, h.y, h.width, h.height);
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

// Ton 25–70° arası, yeterince doygun pikseller sarı/turuncu gövdedir.
export function recolorYellow(data, targetHue) {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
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
