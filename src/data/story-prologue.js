// Prolog "İlk Işık": el yapımı haritalar, oyuncu/hayalet noktaları ve senaryo.
// Harita rakamları ana oyunla aynıdır: 0 yol, 1 duvar, 2 küçük yem, 3 güç yemi.
const parse = (rows) => rows.map((row) => [...row].map(Number));
const mirror = (rows) =>
  parse(rows.map(([half, middle]) => half + middle + [...half].reverse().join("")));

const WAKE_MAP = parse([
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "110002222222222222211",
  "111111111111111111211",
  "111111111111111111211",
  "111111111111111111211",
  "112222222222222222211",
  "112111111111111111111",
  "112111111111111111111",
  "112111111111111111111",
  "112222222222222222211",
  "111111111111111111211",
  "111111111111111111211",
  "111111111111111111211",
  "111111111122222222211",
  "111111111121111111111",
  "111111111121111111111",
  "111111111111111111111",
  "111111111101111111111",
  "111111111101111111111",
  "111111111111111111111",
  "111111111111111111111",
]);

const ROOM_MAP = parse([
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111122222202222221111",
  "111121111121111121111",
  "111121111121111121111",
  "111121111121111121111",
  "111122222222222221111",
  "111121112111211121111",
  "111121112111211121111",
  "111121112111211121111",
  "111122222222222221111",
  "111121111111111111111",
  "111122220111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
  "111111111111111111111",
]);

export const MARKET_MAP = mirror([
  ["1111111111", 1],
  ["1222222222", 2],
  ["1211121112", 1],
  ["1211122222", 2],
  ["1211121111", 1],
  ["1222221222", 2],
  ["1112121211", 1],
  ["1222122222", 2],
  ["1211121112", 1],
  ["1222222222", 2],
  ["1112111211", 1],
  ["1222111222", 2],
  ["1211111211", 1],
  ["1222222211", 1],
  ["1112111211", 1],
  ["1222122222", 2],
  ["1211121112", 1],
  ["1222221112", 1],
  ["1112111112", 1],
  ["1222222222", 2],
  ["1211111211", 1],
  ["1222222222", 0],
  ["1111111111", 1],
]);
// İki güç yemi karşılıklı köşelerde; her biri farklı bir rota ister.
MARKET_MAP[5][1] = 3;
MARKET_MAP[15][19] = 3;

export const GATE = { col: 10, row: 18 };
export const KIVILCIM_SPOT = { col: 8, row: 16 };

const say = (key, mood) => ({ key: "story.say." + key, mood });

function* dark(s) {
  yield s.card("story.card.city", 3.4);
  yield s.card("story.card.once", 2.6);
  yield s.card("story.card.title", 3.6, { title: true });
}

function* wake(s) {
  s.objective("story.goal.wake");
  s.playerSpeed = 0; // İlk yön tuşuna kadar yerinde uyanır.
  yield s.fade(0, 1.4);
  s.think("story.think.where", 3);
  yield s.wait(1);
  s.hint("story.hint.move", Infinity);
  yield s.until(() => s.pressed);
  s.playerSpeed = 0.68;
  yield s.wait(1.2);
  s.hint(null);
  // İlk köşe: oyuncu yönü erken tuşlayabileceğini burada öğrenir.
  yield s.until(() => s.player.col >= 13 || s.player.row > 3);
  s.hint("story.hint.turn", 6);
  yield s.until(() => s.player.row >= 5);
  s.think("story.think.light", 3);
  yield s.until(() => s.pellets === 0);
  s.lamp(GATE.col, GATE.row);
  s.openCell(GATE.col, GATE.row);
  s.sound("bonus");
  s.playerSpeed = 1;
  s.hint("story.hint.open", 4);
  yield s.until(() => s.player.row >= 20);
  yield s.fade(1, 0.7, 0);
}

function* room(s) {
  s.objective("story.goal.room");
  s.setGhost("blaze", { hidden: false, eyesOnly: true, speed: 0.72 });
  yield s.fade(0, 0.8);
  yield s.wait(1.6);
  s.think("story.think.eyes", 3);
  let watched = 0;
  yield s.until((dt) => {
    watched += dt;
    return watched > 5 || s.distanceTo(s.ghost("blaze")) < 6;
  });
  s.setGhost("blaze", { eyesOnly: false, hidden: true });

  // Oda yarıya kadar aydınlanınca Blaze karanlıktan çıkar.
  yield s.until(() => s.pellets <= s.total / 2);
  s.sendGhostFar("blaze", [[4, 6], [16, 6], [16, 14]]);
  s.setGhost("blaze", { hidden: false });
  s.reveal("blaze");
  s.sound("hurt");
  s.objective("story.goal.run");
  s.hint("story.hint.avoid", 5);
  s.checkpoint();

  // Kıvılcım ancak tehlike başlayınca görünür. Oyuncu tam oradaysa bekler.
  yield s.until(() => s.distanceTo(KIVILCIM_SPOT) > 4);
  s.placePower(KIVILCIM_SPOT.col, KIVILCIM_SPOT.row, true);
  s.checkpoint();
  let pointed = 0;
  yield s.until((dt) => {
    pointed += dt;
    if (pointed > 6 && pointed - dt <= 6) s.hint("story.hint.glow", 5);
    return s.distanceTo(KIVILCIM_SPOT) <= 3;
  });
  yield s.wait(0.5, 0.25);
  yield s.say([say("hey", "alarmed"), say("eatMe", "excited")]);

  yield s.until(() => !s.hasPower(KIVILCIM_SPOT));
  s.vignette();
  s.objective("story.goal.hunt");
  s.hint("story.hint.power", 6);
  yield s.until(() => s.caught.blaze || !s.powered);
  s.setGhost("blaze", { hidden: true });
  s.hint(null);
  yield s.wait(0.6, 0);
  yield s.say([
    say("gone", "excited"),
    say("name", "proud"),
    say("together", "tender"),
    say("always", "tender"),
  ]);
  yield s.fade(1, 0.8, 0);
}

function* market(s) {
  s.objective("story.goal.market");
  s.setGhost("blaze", { speed: 0.9 });
  s.setGhost("haze", { speed: 0.88 });
  yield s.fade(0, 1, 0);
  yield s.say([say("market", "happy")]);
  s.checkpoint();
  let cousin = false,
    half = false,
    stare = 0;
  yield s.until(() => {
    const eaten = 1 - s.pellets / s.total;
    if (!cousin && eaten > 0.09 && s.powerLeft > 0 && !s.powered) {
      cousin = true;
      s.bark(say("cousin", "excited"), 5);
    }
    if (!half && eaten >= 0.5) {
      half = true;
      s.checkpoint();
      s.bark(say("half", "thoughtful"), 5);
    }
    // Haze kaçarken bir kez durur ve oyuncuya bakar. Kimse bundan söz etmez.
    const haze = s.ghost("haze");
    if (!stare && s.frightened("haze") && s.visible(haze) && s.distanceTo(haze) < 9) {
      stare = s.time + 1.7;
      s.setGhost("haze", { still: true });
    } else if (stare && haze.still && (s.time >= stare || !s.frightened("haze")))
      s.setGhost("haze", { still: false });
    return s.pellets === 0;
  });
  // Sahne geçildiyse söylenmemiş sözler burada konuşma olarak çıkar.
  if (s.skipping) {
    if (!cousin) s.bark(say("cousin", "excited"));
    if (!half) s.bark(say("half", "thoughtful"));
  }
  s.setGhost("haze", { hidden: true, still: false });
  s.setGhost("blaze", { hidden: true });
  s.lightAll();
  s.sound("victory");
  if (s.missed.length) yield s.say([]);
  yield s.wait(2.2, 0);
  yield s.fade(1, 0.8, 0);
}

function* ending(s) {
  s.objective("story.goal.ending");
  s.backdrop({ camera: 0, lit: 0, farOut: 0 });
  yield s.fade(0, 1.2, 0);
  yield s.animate(1.6, (t) => s.backdrop({ lit: t }));
  yield s.animate(3.2, (t) => s.backdrop({ camera: t }));
  yield s.say([say("look", "proud"), say("friends", "happy")]);
  yield s.animate(1.4, (t) => s.backdrop({ farOut: t }));
  yield s.wait(1.4, 0);
  yield s.fade(1, 1, 0);
}

export const PROLOGUE = [
  { id: "dark", script: dark },
  {
    id: "wake",
    map: WAKE_MAP,
    darkness: 0.97,
    glowRange: 5,
    player: { col: 2, row: 3, dir: "right" },
    ghosts: {},
    script: wake,
  },
  {
    id: "room",
    map: ROOM_MAP,
    darkness: 0.95,
    glowRange: 9,
    player: { col: 10, row: 6, dir: "down" },
    ghosts: { blaze: { col: 16, row: 14, dir: "left" } },
    secret: ["blaze"],
    script: room,
  },
  {
    id: "market",
    map: MARKET_MAP,
    darkness: 0.9,
    glowRange: 30,
    player: { col: 10, row: 21, dir: "left" },
    ghosts: {
      blaze: { col: 9, row: 9, dir: "left" },
      haze: { col: 11, row: 9, dir: "right" },
    },
    script: market,
  },
  { id: "ending", script: ending },
];
