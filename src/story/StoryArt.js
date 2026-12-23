import { HEIGHT, WIDTH } from "../data/config.js";
import { boyColor } from "../data/boy-colors.js";
import { recolorYellow } from "../lan/LanAppearance.js";

const url = (name) => new URL("../../assets/story/" + name, import.meta.url).href;
export const MOODS = ["happy", "excited", "alarmed", "proud", "tender", "thoughtful"];
const VIEW = { width: 1920, height: 1080 };

// Hikâye görselleri isteğe bağlıdır: dosya yoksa yer tutucu çizilir.
export class StoryArt {
  constructor(game) {
    this.game = game;
    this.images = null;
    this.boys = {};
  }
  // Boy'lar multiplayer ile aynı yolla, sarı sprite boyanarak renklenir.
  boy(id) {
    const base = this.game.assets.players.normal,
      { hue } = boyColor(id);
    if (!base?.complete || !base.naturalWidth) return null;
    if (hue === null) return base;
    if (this.boys[id]) return this.boys[id];
    const image = document.createElement("canvas");
    image.width = base.naturalWidth;
    image.height = base.naturalHeight;
    const c = image.getContext("2d");
    c.drawImage(base, 0, 0);
    try {
      const pixels = c.getImageData(0, 0, image.width, image.height);
      recolorYellow(pixels.data, hue);
      c.putImageData(pixels, 0, 0);
    } catch (_) {}
    return (this.boys[id] = image);
  }
  // Portrenin çizilebilmesi için gereken görsel; yüklenince kutu yenilenir.
  speakerImage(who) {
    if (who === "spark") return this.ready("portraits");
    return ["blue", "green", "red", "yellow"].includes(who)
      ? this.boy(who)
      : this.game.assets.ghosts[who] || null;
  }
  load() {
    if (this.images) return;
    this.images = {};
    for (const [key, name] of Object.entries({
      portraits: "kivilcim-portraits.png",
      pellet: "kivilcim-pellet.png",
      dark: "parilti-dark.png",
      lit: "parilti-lit.png",
    })) {
      const image = new Image();
      image.src = url(name);
      this.images[key] = image;
    }
  }
  ready(key) {
    const image = this.images?.[key];
    return image?.complete && image.naturalWidth ? image : null;
  }

  drawPortrait(ctx, mood, size, who = "spark") {
    ctx.clearRect(0, 0, size, size);
    const image = this.speakerImage(who);
    if (who !== "spark") {
      if (mood === "note") this.drawNote(ctx, size);
      else if (image) {
        const w = image.naturalWidth || image.width,
          h = image.naturalHeight || image.height,
          k = (size * 0.86) / Math.max(w, h);
        ctx.drawImage(image, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k);
      }
      return;
    }
    // Kıvılcım'ın karanlık yüzü görsel gelene kadar kodla çizilir.
    if (image && mood !== "dark") {
      const index = Math.max(0, MOODS.indexOf(mood)),
        w = image.naturalWidth / 3,
        h = image.naturalHeight / 2;
      ctx.drawImage(image, (index % 3) * w, Math.floor(index / 3) * h, w, h, 0, 0, size, size);
      return;
    }
    this.drawFace(ctx, size / 2, size / 2, size * 0.32, mood);
  }
  drawPellet(ctx, x, y, time) {
    const image = this.ready("pellet"),
      bob = Math.sin(time * 4) * 1.2;
    if (image) ctx.drawImage(image, x - 13, y - 13 + bob, 26, 26);
    else this.drawFace(ctx, x, y + bob, 8, "happy");
  }
  drawNote(ctx, size) {
    ctx.save();
    ctx.fillStyle = "#dcecff";
    ctx.fillRect(size * 0.2, size * 0.14, size * 0.6, size * 0.72);
    ctx.fillStyle = "#4fb3ff";
    ctx.fillRect(size * 0.2, size * 0.14, size * 0.07, size * 0.72);
    for (let i = 0; i < 5; i++)
      ctx.fillRect(size * 0.34, size * (0.26 + i * 0.11), size * (i % 2 ? 0.28 : 0.38), size * 0.025);
    ctx.restore();
  }
  // Yer tutucu yüz: ağız ve kaşlar ruh hâline göre değişir.
  drawFace(ctx, x, y, r, mood) {
    ctx.save();
    ctx.translate(x, y);
    const dark = mood === "dark";
    ctx.shadowColor = dark ? "#a35bff" : "#ffe15b";
    ctx.shadowBlur = r;
    ctx.fillStyle = dark ? "#43236e" : "#ffe15b";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = ctx.strokeStyle = dark ? "#ffe15b" : "#3a2508";
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.lineCap = "round";
    const eye = { excited: 0.2, alarmed: 0.22, tender: 0.12 }[mood] || 0.16;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.36, -r * 0.12, r * 0.11, r * eye, 0, 0, Math.PI * 2);
      ctx.fill();
      if (mood === "alarmed" || mood === "thoughtful") {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.2, -r * 0.52);
        ctx.lineTo(side * r * 0.52, -r * (mood === "alarmed" ? 0.4 : 0.56));
        ctx.stroke();
      }
    }
    ctx.beginPath();
    if (mood === "alarmed") ctx.ellipse(0, r * 0.42, r * 0.14, r * 0.18, 0, 0, Math.PI * 2);
    else if (mood === "thoughtful") {
      ctx.moveTo(-r * 0.2, r * 0.42);
      ctx.lineTo(r * 0.2, r * 0.38);
    } else ctx.arc(0, r * 0.16, r * (mood === "tender" ? 0.26 : 0.38), 0.15 * Math.PI, 0.85 * Math.PI);
    if (mood === "excited") ctx.fill();
    else ctx.stroke();
    ctx.restore();
  }

  // Kamera 0: sol alttaki semt. Kamera 1: sağ üstteki uzak ışık.
  drawCity(ctx, { camera = 0, lit = 0, farOut = 0, dawn = 0, last = false }) {
    const zoom = 1.45 - camera * 0.4,
      scale = (HEIGHT / VIEW.height) * zoom,
      w = VIEW.width * scale,
      h = VIEW.height * scale,
      ease = camera * camera * (3 - 2 * camera),
      split = 0.6;
    ctx.save();
    ctx.translate(-(w - WIDTH) * ease, -(h - HEIGHT) * (1 - ease));
    ctx.scale(scale, scale);
    this.drawCityLayer(ctx, "dark");
    for (const [alpha, from, to] of [
      [lit, 0, split],
      [farOut, split, 1],
    ]) {
      if (!alpha) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(VIEW.width * from, 0, VIEW.width * (to - from), VIEW.height);
      ctx.clip();
      ctx.globalAlpha = alpha;
      this.drawCityLayer(ctx, "lit");
      ctx.restore();
    }
    if (dawn) {
      ctx.globalAlpha = dawn;
      this.drawCityLayer(ctx, "lit", true);
    }
    ctx.restore();
    if (last) this.drawFace(ctx, WIDTH / 2, HEIGHT * 0.72, 7, "dark");
  }
  drawCityLayer(ctx, key, everywhere = false) {
    const image = this.ready(key);
    if (image) {
      ctx.drawImage(image, 0, 0, VIEW.width, VIEW.height);
      return;
    }
    const bright = key === "lit";
    ctx.fillStyle = "#070914";
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Sabit formül her karede aynı şehri verir; rastgelelik yoktur.
    for (let i = 0; i < 44; i++) {
      const x = i * 45,
        tall = 260 + ((i * 97) % 330),
        top = VIEW.height - tall,
        ours = bright && (everywhere || x < 640);
      ctx.fillStyle = ours ? "#2a2350" : "#10121f";
      ctx.fillRect(x, top, 39, tall);
      ctx.fillStyle = ours ? "#ffe15b" : "#1b1e30";
      for (let y = top + 18, n = 0; y < VIEW.height - 12; y += 30, n++)
        for (const dx of [8, 24])
          if ((i * 7 + n * 5 + dx) % 3) ctx.fillRect(x + dx, y, 8, 12);
    }
    if (!bright) {
      ctx.fillStyle = "#8fd8ff";
      ctx.shadowColor = "#8fd8ff";
      ctx.shadowBlur = 40;
      ctx.beginPath();
      ctx.arc(1560, 330, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
}
