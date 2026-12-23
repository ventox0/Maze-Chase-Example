import { MARKET_MAP, PROLOGUE } from "./story-prologue.js";
import {
  bark, beacons, clear, close, exit, lead, meet, open, purify, survive, tag, talk,
} from "../story/story-beats.js";

/* "Son Işık" bölümleri. Her sahne: labirent tarifi (maze), kadro (cast) ve
   senaryo. Mekaniklerin kendisi story-beats.js ve StoryMode.js içindedir. */
const JUMP = { q: "jump" },
  MAGNET = { q: "jump", e: "magnet" },
  BOOST = { q: "jump", e: "boost" },
  SHIELD = { q: "jump", e: "shield" },
  guard = (sight = 5) => ({ far: true, sight }),
  corrupt = (more = {}) => ({ corrupt: true, ...more }),
  shadow = (more = {}) => ({ far: true, speed: 0.85, ...more });
const scene = (id, maze, options, script) => ({ id, maze, ...options, script });
const say = (when, id) => [when, bark(id, 7)];

const CHAPTER_SCENES = {
  // Neon Sokaklar
  1: [
    scene("neon-trail", { seed: 101, style: 2, pellets: "trail" }, {}, function* (s) {
      yield* open(s, "trail", "trail1", "trail2");
      yield* clear(s, [], "trail");
      yield* close(s);
    }),
    scene("neon-wall", { seed: 5, style: 2, pellets: "none", split: 10 }, { abilities: JUMP, glowRange: 5 }, function* (s) {
      yield* open(s, "beacon", "wall1", "wall2");
      s.hint("story.hint.jump", 9);
      yield* beacons(s, { spots: s.across(4) }, [say(0.5, "wall3")]);
      yield* close(s);
    }),
    scene("neon-side", { seed: 14, style: 2, power: 2, split: 10 }, { abilities: JUMP, cast: { glitch: {} }, dims: 8 }, function* (s) {
      yield* open(s, "clear", "side1", "side2");
      yield* clear(s);
      yield* close(s);
    }),
    scene("neon-lanterns", { seed: 104, style: 3, pellets: "none" }, { abilities: JUMP, cast: { blaze: {}, glitch: { far: true } } }, function* (s) {
      yield* open(s, "beacon", "lantern1");
      yield* beacons(s, { count: 5 }, [say(0.3, "note1"), say(0.6, "note2")]);
      yield* close(s, "note3", "lantern2");
    }),
    scene("neon-blue", { seed: 15, style: 2, pellets: "none", split: 10 }, { abilities: JUMP, cast: { haze: guard(4) }, npcs: { blue: { across: true } } }, function* (s) {
      yield* open(s, "meet.blue", "blue1");
      yield* meet(s, "blue");
      yield* close(s, "blue2", "blue3", "blue4", "blue5");
    }),
    scene("neon-together", { seed: 106, style: 5, power: 4 }, { abilities: JUMP, dims: 22, cast: { blaze: {}, haze: {}, glitch: {} }, npcs: { blue: { mode: "gather" } } }, function* (s) {
      yield* open(s, "clear", "two1");
      s.onPower = (n) => {
        if (n === 1) bark("two2", 5)(s);
        if (n === 2) bark("two3", 5)(s);
      };
      yield* clear(s);
      yield* close(s);
    }),
    scene("neon-run-1", { seed: 107, style: 2, pellets: "none" }, { abilities: JUMP, cast: { blaze: {} }, npcs: { blue: { near: true, mode: "follow" } } }, function* (s) {
      yield* open(s, "run", "run1");
      yield* exit(s, "run");
      yield* close(s);
    }),
    scene("neon-run-2", { seed: 108, style: 3, pellets: "none" }, { abilities: JUMP, cast: { blaze: {}, glitch: { far: true } }, npcs: { blue: { near: true, mode: "follow" } } }, function* (s) {
      yield* open(s, "run");
      yield* exit(s, "run", [say(0.2, "run2")]);
      yield* close(s);
    }),
    scene("neon-run-3", { seed: 109, style: 5, pellets: "none" }, { abilities: JUMP, cast: { blaze: { speed: 1.1 }, haze: { far: true } }, npcs: { blue: { near: true, mode: "follow" } } }, function* (s) {
      yield* open(s, "run");
      yield* exit(s, "run", [[0.35, (s) => { bark("run3", 6)(s); s.befriend("blue", "still"); }]]);
      s.bring("blaze", s.npcs.blue);
      yield* close(s, "taken1", "taken2", "taken3");
    }),
  ],
  // Mavi Defter
  2: [
    scene("book-alone", { seed: 201, style: 4, power: 3 }, { abilities: JUMP, dims: 18, cast: { glitch: {}, haze: { far: true } } }, function* (s) {
      yield* open(s, "clear", "alone1");
      yield* clear(s, [say(0.2, "alone2")]);
      yield* close(s);
    }),
    scene("book-pages", { seed: 202, style: 3, pellets: "none" }, { abilities: JUMP, cast: { blaze: guard(), haze: guard(), glitch: guard() } }, function* (s) {
      yield* open(s, "page", "book1");
      s.hint("story.hint.sight", 7);
      yield* beacons(s, { count: 6, kind: "page" }, [say(0.25, "page1"), say(0.5, "page2"), say(0.75, "page3")]);
      yield* close(s, "page4", "book2");
    }),
    scene("book-maze", { seed: 16, style: 2, power: 2, split: 10 }, { abilities: JUMP, dims: 18, cast: { glitch: {}, haze: guard(4) } }, function* (s) {
      yield* open(s, "clear", "maze1");
      yield* clear(s, [say(0.45, "maze2")]);
      yield* close(s);
    }),
    scene("book-guide", { seed: 204, style: 5, pellets: "none" }, { abilities: JUMP, cast: { haze: {}, blaze: guard(4) } }, function* (s) {
      yield* open(s, "follow", "guide1", "guide2");
      yield* lead(s, "haze");
      yield* close(s, "guide3", "guide4");
    }),
  ],
  // Kavşaklar
  3: [
    scene("cross-magnet", { seed: 301, style: 3, sealed: 3 }, { abilities: MAGNET, cast: { blaze: {} } }, function* (s) {
      yield* open(s, "clear", "cross1", "cross2");
      s.hint("story.hint.magnet", 9);
      yield* clear(s, [say(0.5, "cross3")]);
      yield* close(s);
    }),
    scene("cross-cinder", { seed: 302, style: 3, power: 3 }, { abilities: MAGNET, dims: 20, cast: { cinder: {}, moss: {}, glitch: {} } }, function* (s) {
      yield* open(s, "clear", "cinder1", "cinder2");
      yield* clear(s, [say(0.15, "cinder3")]);
      yield* close(s);
    }),
    scene("cross-voice", { seed: 303, style: 5, pellets: "none", sealed: 3 }, { abilities: MAGNET, cast: { cinder: {}, glitch: { far: true } } }, function* (s) {
      yield* open(s, "lock", "voice1", "voice2");
      s.hint("story.hint.magnet", 7);
      yield* beacons(s, { kind: "lock", magnet: true, spots: s.scene.pockets });
      yield* close(s, "voice3");
    }),
    scene("cross-moss", { seed: 304, style: 3, pellets: "none" }, { abilities: MAGNET, cast: { moss: {}, cinder: {}, blaze: {} } }, function* (s) {
      yield* open(s, "dayan", "moss1");
      yield* survive(s, 50, [say(0.2, "moss2"), say(0.5, "moss3"), say(0.75, "moss4")]);
      yield* close(s, "moss5");
    }),
  ],
  // Yeşil Fısıltı
  4: [
    scene("green-sneak", { seed: 401, style: 4, pellets: "none" }, { abilities: MAGNET, cast: { blaze: guard(), moss: guard(), cinder: guard(), haze: guard() } }, function* (s) {
      yield* open(s, "exit", "green1");
      s.hint("story.hint.sight", 7);
      yield* exit(s, "exit", [say(0.4, "green2")]);
      yield* close(s);
    }),
    scene("green-locks", { seed: 402, style: 5, pellets: "none", sealed: 4 }, { abilities: MAGNET, cast: { moss: {}, cinder: { far: true } } }, function* (s) {
      yield* open(s, "lock", "lock1");
      yield* beacons(s, { kind: "lock", magnet: true, spots: s.scene.pockets }, [say(0.25, "lock2"), say(0.75, "lock3")]);
      yield* close(s, "lock4", "lock5");
    }),
    scene("green-with", { seed: 403, style: 2, power: 4, sealed: 2 }, { abilities: MAGNET, dims: 22, cast: { blaze: {}, haze: {}, moss: {} }, npcs: { green: { near: true, mode: "gather" } } }, function* (s) {
      yield* open(s, "clear", "with1");
      yield* clear(s, [say(0.3, "with2"), say(0.6, "with3")]);
      yield* close(s);
    }),
    scene("green-bye", { seed: 404, style: 3, pellets: "none" }, { abilities: MAGNET, cast: { blaze: {}, cinder: {}, haze: { far: true, speed: 0.8 } }, npcs: { green: { near: true, mode: "follow" } } }, function* (s) {
      yield* open(s, "run", "bye1");
      yield* exit(s, "run");
      yield* close(s, "bye2", "bye3");
    }),
  ],
  // Gölge Hırsızı
  5: [
    scene("shade-thief", { seed: 501, style: 4, power: 5 }, { abilities: MAGNET, dims: 18, cast: { blaze: {}, glitch: {}, shade: { hidden: true, harmless: true, flee: true } } }, function* (s) {
      yield* open(s, "clear", "thief1");
      yield* clear(s, [
        [0.12, (s) => { s.setGhost("shade", { hidden: false }); s.sendFar("shade"); s.takePowers(); bark("thief2", 5)(s); }],
        say(0.22, "thief3"),
      ]);
      yield* close(s);
    }),
    scene("shade-catch", { seed: 502, style: 5, pellets: "none" }, { abilities: MAGNET, cast: { shade: { harmless: true, flee: true, speed: 1.12 }, cinder: { far: true }, moss: {} } }, function* (s) {
      yield* open(s, "tag.shade", "catch1");
      yield* tag(s, "shade", 5, [[1, bark("catch2", 6)], [3, bark("catch3", 6)]]);
      yield* close(s, "catch4");
    }),
    scene("shade-bright", { seed: 503, style: 4, pellets: "trail" }, { abilities: MAGNET, darkness: 0.25, cast: { shade: { harmless: true, still: true } } }, function* (s) {
      yield* open(s, "clear", "bright1", "bright2");
      yield* clear(s, [say(0.5, "bright3")]);
      yield* close(s);
    }),
    scene("shade-hoard", { seed: 504, style: 4, pellets: "trail", power: 5 }, { abilities: MAGNET, darkness: 0.92, dims: 60, cast: { shade: {}, haze: {}, blaze: {} } }, function* (s) {
      s.lightAll();
      yield* open(s, "clear", "hoard1");
      s.onPower = (n) => n === 3 && bark("hoard2", 6)(s);
      yield* clear(s);
      yield* close(s, "hoard3", "hoard4");
    }),
  ],
  // Sönen Işıklar
  6: [
    scene("fade-boost", { seed: 601, style: 2, pellets: "none" }, { abilities: BOOST, cast: { glitch: { speed: 0.9 } } }, function* (s) {
      yield* open(s, "timed", "boost1", "boost2");
      s.hint("story.hint.boost", 7);
      yield* beacons(s, { count: 4, burn: 34, goal: "timed" });
      yield* close(s);
    }),
    scene("fade-rush", { seed: 602, style: 3, power: 4 }, { abilities: BOOST, dims: 34, cast: { rush: {}, cinder: {}, haze: {} } }, function* (s) {
      yield* open(s, "clear", "rush1");
      s.onPower = (n) => {
        if (n === 1) bark("rush2", 6)(s);
        if (n === 2) bark("rush3", 6)(s);
      };
      yield* clear(s);
      yield* close(s);
    }),
    scene("fade-dark", { seed: 603, style: 4, pellets: "none" }, { abilities: BOOST, cast: { rush: { far: true, speed: 0.8 } }, blight: { every: 0.32, delay: 3 } }, function* (s) {
      yield* open(s, "run", "dark1", "dark2");
      s.hint("story.hint.blight", 6);
      yield* exit(s, "run", [say(0.5, "dark3")]);
      yield* close(s);
    }),
    scene("fade-last", { seed: 604, style: 5, pellets: "none" }, { abilities: BOOST, cast: { cinder: {}, rush: { far: true } }, blight: { every: 1.1, delay: 8 } }, function* (s) {
      yield* open(s, "beacon", "last61", "last62");
      yield* beacons(s, { count: 6, relief: 14 }, [say(0.5, "last63")]);
      yield* close(s, "last64");
    }),
  ],
  // Kırmızı Hırs
  7: [
    scene("red-found", { seed: 701, style: 4, power: 5, pellets: "trail" }, { abilities: BOOST, dims: 20, cast: { blaze: {}, moss: { far: true } }, npcs: { red: { near: true, mode: "greedy" } } }, function* (s) {
      yield* open(s, "clear", "red1", "red2", "red3");
      yield* clear(s);
      yield* close(s);
    }),
    scene("red-race", { seed: 702, style: 2, power: 5 }, { abilities: BOOST, dims: 24, cast: { blaze: {}, haze: {}, rush: {} }, npcs: { red: { near: true, mode: "greedy", speed: 0.6 } } }, function* (s) {
      yield* open(s, "clear", "race1");
      yield* clear(s, [say(0.25, "race2"), say(0.5, "race3"), say(0.7, "race4")]);
      yield* close(s);
    }),
    scene("red-dozer", { seed: 3, style: 5, pellets: "none", split: 10 }, { abilities: BOOST, cast: { dozer: { speed: 1.05 }, moss: { far: true } } }, function* (s) {
      yield* open(s, "beacon", "dozer1");
      yield* beacons(s, { spots: [...s.across(3), ...s.near(3)] }, [say(0.25, "dozer2"), say(0.5, "dozer3")]);
      yield* close(s);
    }),
    scene("red-core", { seed: 704, style: 3, pellets: "none" }, { abilities: BOOST, cast: { blaze: {}, dozer: { far: true } }, blight: { every: 0.34, delay: 4 }, npcs: { red: { near: true, mode: "leave", speed: 1.35 } } }, function* (s) {
      yield* open(s, "run", "core1");
      yield* exit(s, "run", [say(0.3, "core2")]);
      yield* close(s, "core3", "core4");
    }),
  ],
  // Dozer'in Kapısı
  8: [
    scene("gate-seals", { seed: 801, style: 4, pellets: "none" }, { abilities: BOOST, cast: { dozer: {}, blaze: { far: true }, moss: {} } }, function* (s) {
      yield* open(s, "seal", "gate1");
      yield* beacons(s, { count: 5, kind: "seal", order: true }, [say(0.3, "gate2"), say(0.6, "gate3")]);
      yield* close(s);
    }),
    scene("gate-four", { seed: 802, style: 5, power: 5 }, { abilities: BOOST, dims: 34, cast: { blaze: {}, haze: {}, glitch: {}, cinder: {} } }, function* (s) {
      yield* open(s, "clear", "four1", "four2");
      yield* clear(s, [say(0.55, "four3")]);
      yield* close(s);
    }),
    scene("gate-haze", { seed: 803, style: 3, pellets: "none" }, { abilities: BOOST, darkness: 0.94, cast: { haze: { speed: 1.1 } }, blight: { every: 0.36, delay: 5 } }, function* (s) {
      yield* open(s, "run", "stop1", "stop2");
      yield* exit(s, "run", [say(0.4, "stop3")]);
      s.bring("haze", s.player);
      yield* close(s, "stop4", "stop5");
    }),
  ],
  // Öbür Taraf (Haze olarak)
  9: [
    scene("other-memories", { seed: 901, style: 4, pellets: "none" }, { abilities: JUMP, avatar: "haze", darkness: 0.8 }, function* (s) {
      yield* open(s, "memory", "other1");
      s.hint("story.hint.haze", 7);
      yield* beacons(s, { count: 6, kind: "memory" }, [say(0.25, "mem1"), say(0.5, "mem2"), say(0.75, "mem3")]);
      yield* close(s, "mem4");
    }),
    scene("other-first", { seed: 902, style: 2, pellets: "none" }, { abilities: JUMP, avatar: "haze", cast: { shade: corrupt() }, blight: { every: 0.36, delay: 4 } }, function* (s) {
      yield* open(s, "run", "first1", "first2");
      yield* exit(s, "run", [say(0.25, "first3")]);
      yield* close(s, "first4");
    }),
    {
      id: "other-market",
      map: MARKET_MAP.map((row) => row.map((c) => (c === 1 ? 1 : 0))),
      darkness: 0.85,
      glowRange: 30,
      abilities: JUMP,
      avatar: "haze",
      player: { col: 11, row: 9, dir: "right" },
      ghosts: { yellow: { col: 10, row: 21, dir: "left", flags: {} } },
      *script(s) {
        yield* open(s, "dayan", "market1");
        yield* survive(s, 45, [
          [0.25, (s) => { s.setGhost("yellow", { speed: 1.15 }); bark("market2", 6)(s); }],
          say(0.7, "market3"),
        ]);
        yield* close(s);
      },
    },
    scene("other-safe", { seed: 2, style: 3, pellets: "none", split: 10 }, { abilities: JUMP, avatar: "haze", cast: { blaze: { harmless: true, still: true } }, npcs: { blue: { across: true } } }, function* (s) {
      yield* open(s, "meet.blue", "safe1");
      yield* meet(s, "blue");
      yield* close(s, "safe2", "safe3", "safe4");
    }),
  ],
  // Taşıyıcı (Haze olarak)
  10: [
    scene("carrier-hunt", { seed: 1001, style: 3, pellets: "none" }, { abilities: JUMP, avatar: "haze", cast: { red: {} } }, function* (s) {
      yield* open(s, "exit", "hunt1", "hunt2");
      yield* exit(s, "exit", [say(0.35, "hunt3")]);
      yield* close(s);
    }),
    scene("carrier-lullaby", { seed: 1002, style: 5, pellets: "none" }, { abilities: JUMP, avatar: "haze", cast: { red: guard(8), shadow1: shadow() }, npcs: { green: { near: true, mode: "follow" } } }, function* (s) {
      yield* open(s, "beacon", "hide1");
      yield* beacons(s, { count: 5 }, [say(0.3, "hide2"), say(0.6, "hide3")]);
      yield* close(s);
    }),
    scene("carrier-hold", { seed: 1003, style: 4, pellets: "none" }, { abilities: JUMP, avatar: "haze", cast: { red: {}, shadow1: shadow() } }, function* (s) {
      yield* open(s, "dayan", "hold1");
      yield* survive(s, 55, [say(0.35, "hold2")]);
      yield* close(s, "hold3");
    }),
    scene("carrier-wake", { seed: 17, style: 2, pellets: "none", split: 10 }, { abilities: JUMP, avatar: "haze", darkness: 0.95, cast: { red: guard(6) }, npcs: { yellow: { across: true } } }, function* (s) {
      yield* open(s, "meet.yellow", "wake1");
      yield* meet(s, "yellow");
      yield* close(s, "wake2", "wake3", "wake4", "wake5");
    }),
  ],
  // Karanlık Şehir
  11: [
    scene("dark-reveal", { seed: 1101, style: 4, pellets: "none", power: 0 }, { abilities: MAGNET, trap: true, darkness: 0.94, cast: { shadow1: {}, shadow2: shadow() }, blight: { every: 0.36, delay: 4 } }, function* (s) {
      yield* open(s, "run", "reveal1", "reveal2", "reveal3");
      yield* exit(s, "run");
      yield* close(s);
    }),
    scene("dark-trap", { seed: 1102, style: 5, power: 5 }, { abilities: MAGNET, trap: true, cast: { glitch: corrupt(), rush: corrupt({ speed: 0.95 }) } }, function* (s) {
      yield* open(s, "clear", "trap1");
      s.hint("story.hint.trap", 8);
      yield* clear(s, [say(0.25, "trap2"), say(0.55, "trap3")]);
      yield* close(s);
    }),
    scene("dark-ally", { seed: 1103, style: 3, pellets: "none" }, { abilities: MAGNET, cast: { rush: corrupt(), shadow1: shadow() }, blight: { every: 1, delay: 8 } }, function* (s) {
      yield* open(s, "beacon", "ally1", "ally2", "ally3");
      yield* beacons(s, { count: 5, relief: 14 });
      yield* close(s);
    }),
    scene("dark-team", { seed: 1104, style: 2, power: 4 }, { abilities: MAGNET, trap: true, cast: { cinder: corrupt(), shadow1: shadow(), shadow2: shadow() }, npcs: { blue: { near: true, mode: "gather" }, green: { mode: "gather" } } }, function* (s) {
      yield* open(s, "clear", "team1", "team2");
      yield* clear(s, [say(0.45, "team3")]);
      yield* close(s, "team4");
    }),
  ],
  // Bozulmuşlar
  12: [
    scene("pure-glitch", { seed: 1201, style: 5, pellets: "none" }, { abilities: MAGNET, cast: { glitch: corrupt() } }, function* (s) {
      yield* open(s, "purify", "pure1", "pure2");
      s.hint("story.hint.magnet", 6);
      yield* purify(s, ["glitch"], 2);
      yield* close(s, "pure3");
    }),
    scene("pure-pair", { seed: 1202, style: 3, pellets: "none" }, { abilities: MAGNET, cast: { rush: corrupt({ speed: 0.95 }), cinder: corrupt({ far: true }) } }, function* (s) {
      yield* open(s, "purify", "pair1");
      yield* purify(s, ["rush", "cinder"], 2);
      yield* close(s, "pair2", "pair3");
    }),
    scene("pure-dozer", { seed: 1203, style: 4, pellets: "none" }, { abilities: MAGNET, cast: { dozer: corrupt({ speed: 1.15 }), shadow1: shadow() } }, function* (s) {
      yield* open(s, "purify", "wall121");
      yield* purify(s, ["dozer"], 3, [[1, bark("wall122", 6)]]);
      yield* close(s, "wall123");
    }),
    scene("pure-siege", { seed: 1204, style: 5, pellets: "none" }, { abilities: MAGNET, cast: { red: {}, shadow1: shadow(), shadow2: shadow() } }, function* (s) {
      yield* open(s, "dayan", "siege1");
      yield* survive(s, 60, [say(0.5, "siege2")]);
      yield* close(s, "siege3");
    }),
  ],
  // Shade'in Kalkanı
  13: [
    scene("shield-cross", { seed: 1301, style: 3, pellets: "none" }, { abilities: SHIELD, zone: [8, 10], cast: { shadow1: shadow() } }, function* (s) {
      yield* open(s, "exit", "shield1", "shield2");
      s.hint("story.hint.shield", 9);
      yield* exit(s, "exit", [say(0.3, "shield3")], { spot: s.beyond });
      yield* close(s);
    }),
    scene("shield-deep", { seed: 1302, style: 5, pellets: "none" }, { abilities: SHIELD, darkness: 0.96, cast: { shade: { harmless: true, still: true }, shadow1: {}, shadow2: shadow() }, blight: { every: 0.95, delay: 7 } }, function* (s) {
      yield* open(s, "beacon", "deep1");
      yield* beacons(s, { count: 6, relief: 13 }, [say(0.25, "deep2"), say(0.5, "deep3")]);
      yield* close(s);
    }),
    scene("shield-swarm", { seed: 1303, style: 4, pellets: "none" }, { abilities: SHIELD, darkness: 0.95, cast: { shadow1: guard(), shadow2: guard(), shadow3: guard(), red: guard(6) } }, function* (s) {
      yield* open(s, "exit", "swarm1", "swarm2");
      yield* exit(s);
      yield* close(s);
    }),
    scene("shield-door", { seed: 1304, style: 2, pellets: "none" }, { abilities: SHIELD, darkness: 0.95, zone: [8, 10], cast: { shadow1: shadow(), shadow2: shadow() } }, function* (s) {
      yield* open(s, "exit");
      yield* exit(s, "exit", [], { spot: s.beyond });
      yield* close(s, "give1", "give2", "give3", "give4");
    }),
  ],
  // Çekirdek
  14: [
    scene("core-red", { seed: 1401, style: 4, pellets: "none" }, { abilities: MAGNET, cast: { red: { speed: 1.05 }, shadow1: shadow() } }, function* (s) {
      yield* open(s, "beacon", "core141", "core142");
      yield* beacons(s, { count: 5 });
      yield* close(s, "core143");
    }),
    scene("core-duel", { seed: 1402, style: 5, pellets: "none" }, { abilities: MAGNET, cast: { red: corrupt() } }, function* (s) {
      yield* open(s, "purify", "duel1");
      yield* purify(s, ["red"], 3, [[1, bark("duel2", 6)], [2, bark("duel3", 6)]]);
      yield* close(s);
    }),
    scene("core-again", { seed: 1403, style: 3, pellets: "none" }, { abilities: MAGNET, darkness: 0.94, cast: { red: corrupt({ speed: 1.08 }), shadow1: shadow(), shadow2: shadow() } }, function* (s) {
      yield* open(s, "purify", "again1");
      yield* purify(s, ["red"], 3, [[2, bark("again2", 6)]]);
      yield* close(s, "again3", "again4");
    }),
    scene("core-fall", { seed: 1404, style: 2, pellets: "none" }, { abilities: BOOST, cast: { spark: {} }, blight: { every: 0.29, delay: 4 }, npcs: { red: { near: true, mode: "follow", speed: 1.1 } } }, function* (s) {
      yield* open(s, "run", "fall1", "fall2");
      yield* exit(s, "run");
      yield* close(s, "fall3");
    }),
  ],
  // Son Işık
  15: [
    scene("last-giant", { seed: 1501, style: 3, pellets: "none" }, { abilities: BOOST, darkness: 0.94, cast: { spark: { speed: 1.1 }, shadow1: shadow() }, blight: { every: 0.31, delay: 4 } }, function* (s) {
      yield* open(s, "run", "giant1");
      yield* exit(s, "run", [say(0.4, "giant2")]);
      yield* close(s);
    }),
    scene("last-sneak", { seed: 1502, style: 4, pellets: "none" }, { abilities: SHIELD, darkness: 0.96, cast: { shadow1: guard(), shadow2: guard(), shadow3: guard() } }, function* (s) {
      yield* open(s, "exit", "sneak1");
      yield* exit(s, "exit", [say(0.25, "sneak2"), say(0.55, "sneak3")]);
      yield* close(s);
    }),
    scene("last-carry", { seed: 1503, style: 5, pellets: "none" }, { abilities: SHIELD, darkness: 0.96, cast: { spark: {}, shadow1: shadow(), shadow2: shadow() }, blight: { every: 1.05, delay: 8 }, npcs: { blue: { near: true, mode: "follow" }, green: { near: true, mode: "follow", speed: 0.93 }, red: { near: true, mode: "follow", speed: 0.86 } } }, function* (s) {
      yield* open(s, "last", "carry1", "carry2");
      yield* beacons(s, { count: 7, relief: 14, goal: "last" }, [say(0.4, "carry3"), say(0.8, "carry4")]);
      yield* close(s);
    }),
    scene("last-spark", { seed: 1504, style: 4, pellets: "none" }, { abilities: MAGNET, darkness: 0.94, cast: { spark: corrupt({ speed: 1.12 }), shadow1: shadow(), shadow2: shadow() }, npcs: { blue: { near: true }, green: {}, red: { near: true } } }, function* (s) {
      yield* open(s, "purify", "end1", "end2");
      yield* purify(s, ["spark"], 5, [[3, bark("end3", 6)]]);
      s.calm();
      yield talk(s, "end4", "end5", "end6");
      s.lightAll();
      yield s.wait(2.6, 0);
      yield* close(s);
    }),
    scene("last-dawn", { seed: 1505, style: 5, pellets: "trail" }, { abilities: MAGNET, darkness: 0, cast: { haze: { harmless: true, flee: true, speed: 1.1 }, blaze: { harmless: true, flee: true }, moss: { harmless: true, flee: true } }, npcs: { blue: { near: true, mode: "follow" }, green: { near: true, mode: "gather" }, red: { mode: "gather" } } }, function* (s) {
      yield* open(s, "tag.haze", "dawn1", "dawn2", "dawn3", "dawn4");
      yield* tag(s, "haze", 5);
      yield* close(s);
    }),
    {
      id: "last-credits",
      *script(s) {
        s.backdrop({ camera: 0, lit: 0, farOut: 0 });
        yield s.fade(0, 1.2, 0);
        yield s.animate(2.5, (t) => s.backdrop({ lit: t }));
        yield s.animate(3.5, (t) => s.backdrop({ camera: t, dawn: t }));
        yield s.wait(2, 0);
        for (let n = 1; n <= 4; n++) yield s.card("story.credits." + n, 3, { title: n === 1 });
        s.backdrop({ camera: 1, lit: 0, farOut: 0, dawn: 0, last: true });
        yield s.wait(1.6, 0);
        yield talk(s, "after1");
        yield s.fade(1, 1.2, 0);
      },
    },
  ],
};

export const SCENES = [
  ...PROLOGUE.map((s) => ({ ...s, chapter: 0 })),
  ...Object.entries(CHAPTER_SCENES).flatMap(([chapter, scenes]) =>
    scenes.map((s) => ({ ...s, chapter: Number(chapter) })),
  ),
];
export const CHAPTERS = [...new Set(SCENES.map((s) => s.chapter))];
