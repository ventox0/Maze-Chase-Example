import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Bölüm 1–15, deneme oyuncusuyla sahne sahne sonuna kadar oynanır.
// Üç süreç aynı anda çalışır; her biri beş bölüm oynar.
const range = process.argv[2];
if (!range) {
  const codes = await Promise.all(
    ["1-5", "6-10", "11-15"].map(
      (r) =>
        new Promise((done) =>
          spawn(process.execPath, [fileURLToPath(import.meta.url), r], { stdio: "inherit" }).on("exit", done),
        ),
    ),
  );
  assert.deepEqual(codes, [0, 0, 0], "her bölüm tamamlanabilir");
  console.log("PASS all fifteen story chapters can be completed");
} else {
  const { sandbox } = await import("./helpers/game-harness.mjs");
  const { StoryBot } = await import("./helpers/story-bot.mjs");
  const { STEP } = await import("../src/data/config.js");
  const { game } = sandbox,
    { story } = game,
    [from, to] = range.split("-").map(Number),
    bot = new StoryBot(game),
    loadout = { ...game.abilities.loadout };
  const last = story.scenes.at(-1).id;
  story.progress.unlocked = to;
  story.startChapter(from);
  let elapsed = 0,
    scene = story.scene.id;
  while (story.active && story.scene.chapter <= to) {
    if (story.scene.id !== scene) {
      scene = story.scene.id;
      elapsed = 0;
    }
    game.invulnerableUntil = Infinity;
    bot.play();
    if (!story.active) break;
    game.update(STEP);
    elapsed += STEP;
    assert.ok(elapsed < 240, `sahne bitmiyor: ${scene} ${story.goal} ${JSON.stringify(story.goalValues)}`);
  }
  if (to === 15) {
    assert.equal(scene, last);
    assert.equal(story.progress.finished, true);
  } else {
    assert.equal(story.progress.unlocked, to + 1, "sıradaki bölüm açılır");
    story.menu();
  }
  assert.deepEqual(game.abilities.loadout, loadout, "oyuncunun yetenek seçimi geri gelir");
  assert.equal(game.wallet.profile.totalEarned, 0);
  console.log(`PASS story chapters ${range}: every scene completes, unlocks the next and keeps the loadout`);
  process.exit(0);
}
