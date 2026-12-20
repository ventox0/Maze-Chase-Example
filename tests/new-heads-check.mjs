import assert from "node:assert/strict";
import { sandbox } from "./helpers/game-harness.mjs";
import { NEW_HEADS, NEW_HEAD_REGIONS, NEW_HEAD_MOUNTS } from "../src/data/newHeads.js";
import { SHOP_ITEMS } from "../src/data/shop.js";
import { PointWallet } from "../src/storage/PointWallet.js";
import { AccountStore } from "../server/AccountStore.js";
import { WALLET_KEY } from "../src/data/account-profile.js";

const { game } = sandbox;
game.startGame(1);
game.ghosts.entities = [];
game.addScore(500000);
game.shop.purchase("sports_singlet");
assert.equal(NEW_HEADS.length, 15);
assert.equal(NEW_HEAD_REGIONS.length, NEW_HEADS.length);
assert.equal(SHOP_ITEMS.filter(item => item.category === "head").length, 35);

for (const item of NEW_HEADS) {
  assert.ok(NEW_HEAD_MOUNTS[item.id]);
  const before = game.wallet.profile.balance;
  assert.equal(game.shop.purchase(item.id), true, item.id);
  assert.equal(game.wallet.profile.balance, before - item.price);
  assert.equal(game.shop.purchase(item.id), false);
  assert.equal(game.wallet.profile.balance, before - item.price);
  game.customization.open();
  game.customization.preview("sports_singlet");
  assert.equal(game.customization.preview(item.id), true);
  assert.equal(game.customization.apply(), true);
  assert.deepEqual(game.wallet.profile.equipped, { outfit: "sports_singlet", head: item.id });
  game.customization.close();
  const reloaded = new PointWallet(game);
  reloaded.load();
  assert.deepEqual(reloaded.profile, game.wallet.profile);
}
console.log("PASS 15 new heads can be bought once, combined with clothing and saved/reloaded without losing existing inventory");

// Sunucu da yeni ürünü tanır ve istemcinin söylediği fiyatı kullanmaz.
const item = NEW_HEADS.find(item => item.id === "spartan_helm");
const profile = game.wallet.empty();
profile.runs = { "run-new-head-account": 20000 };
profile.totalEarned = profile.balance = 20000;
const storedProfile = { data: { [WALLET_KEY]: JSON.stringify(profile) } };
const incoming = structuredClone(profile);
incoming.owned.push(item.id);
incoming.balance -= 1;
incoming.equipped.head = item.id;
const server = Object.create(AccountStore.prototype);
server.mergeWallet(storedProfile, incoming);
const result = JSON.parse(storedProfile.data[WALLET_KEY]);
assert.equal(result.balance, 20000 - item.price);
assert.deepEqual(result.owned, [item.id]);
assert.equal(result.equipped.head, item.id);
server.mergeWallet(storedProfile, incoming);
assert.deepEqual(JSON.parse(storedProfile.data[WALLET_KEY]), result);
console.log("PASS accounts accept new headwear, charge catalog price once and preserve equipment for multiplayer");
