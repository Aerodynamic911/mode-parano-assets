import { test } from "node:test";
import assert from "node:assert/strict";
import { matches, pickFlow, allowed, checkConfig } from "../src/logic.js";
import fs from "node:fs";

test("mot-clé = mot entier, sans accents ni casse", () => {
  assert.ok(matches("box", "BOX"));
  assert.ok(matches("Box !! 🙏", "BOX"));
  assert.ok(matches("je veux la BOX stp", "BOX"));
  assert.ok(!matches("boxe", "BOX"));
  assert.ok(matches("Vérifié", "VERIFIE"));
  assert.ok(!matches("", "BOX"));
});

test("relié à SON post seulement", () => {
  const flows = [{ id: "84", keyword: "BOX", active: true }, { id: "85", keyword: "WIFI", active: true }];
  assert.equal(pickFlow(flows, { flow_id: "84" }, "BOX")?.id, "84");
  assert.equal(pickFlow(flows, { flow_id: "84" }, "WIFI"), null);
  assert.equal(pickFlow(flows, null, "BOX"), null);
  assert.equal(pickFlow([{ id: "84", keyword: "BOX", active: false }], { flow_id: "84" }, "BOX"), null);
});

test("plusieurs mots-clés", () => {
  const flows = [{ id: "72", keyword: "PARENTS", keywords: ["parent"], active: true }];
  assert.equal(pickFlow(flows, { flow_id: "72" }, "parent")?.id, "72");
  assert.equal(pickFlow(flows, { flow_id: "72" }, "Parents !")?.id, "72");
});

test("mode test", () => {
  assert.ok(allowed({ active: "test" }, "Testeur", ["testeur"]));
  assert.ok(!allowed({ active: "test" }, "quelquun", ["testeur"]));
  assert.ok(allowed({ active: true }, "x", []));
});

test("contrôle de flows.json", () => {
  const cfg = JSON.parse(fs.readFileSync(new URL("../flows.json", import.meta.url)));
  assert.deepEqual(checkConfig(cfg), []);
  const bad = { flows: [{ id: "1", keyword: "X", active: true, dm1: "Offre à 4,99 €", dm2: "ok", url: "https://a", media_ids: ["1"] }] };
  assert.ok(checkConfig(bad).some((e) => e.includes("prix")));
  const dup = { flows: [
    { id: "1", keyword: "X", active: true, dm1: "a", dm2: "b", url: "https://a", media_ids: ["9"] },
    { id: "2", keyword: "Y", active: true, dm1: "a", dm2: "b", url: "https://a", media_ids: ["9"] }] };
  assert.ok(checkConfig(dup).some((e) => e.includes("déjà relié")));
});

test("fillReply : @pseudo ou rien", async () => {
  const { fillReply } = await import("../src/logic.js");
  assert.equal(fillReply("{username} c'est parti 📩", "jean.dupont"), "@jean.dupont c'est parti 📩");
  assert.equal(fillReply("{username}, c'est parti 📩", ""), "c'est parti 📩");
});

test("autoLinks : relie le post « Commente MOT-CLÉ » publié après l'ouverture", async () => {
  const { autoLinks } = await import("../src/logic.js");
  const flows = [{ id: "72", keyword: "PARENTS", keywords: ["parent"], active: true, active_since: "2026-12-09T13:00:00Z" },
    { id: "57", keyword: "WHATSAPP", active: true, active_since: "2026-12-09T13:00:00Z", media_ids: ["1"] }];
  const medias = [{ id: "5", timestamp: "2026-12-01T10:00:00+0000", caption: "Commente PARENTS" },
    { id: "6", timestamp: "2026-12-19T17:57:00+0000", caption: "Avant Noël… 💬 Commente « parents » et je t'envoie la fiche" },
    { id: "7", timestamp: "2026-12-20T17:57:00+0000", caption: "Commente WHATSAPP" }];
  assert.deepEqual(autoLinks(flows, medias, []), [["6", "72"]]);
  assert.deepEqual(autoLinks(flows, medias, [{ media_id: "6", flow_id: "72" }]), []);
  assert.deepEqual(autoLinks(flows, [{ id: "8", timestamp: "2026-12-19T17:57:00+0000", caption: "Commente PARENTSX" }], []), []);
});

test("autoLinks : auto_link all relie tous les posts « Comment MOT » (Solauw)", async () => {
  const { autoLinks, checkConfig } = await import("../src/logic.js");
  const flows = [{ id: "neon", keyword: "NEON", active: "test", auto_link: "all", active_since: "2026-12-09T14:30:00Z" }];
  const medias = [{ id: "1", timestamp: "2026-12-08T10:00:00+0000", caption: "Comment NEON" },
    { id: "2", timestamp: "2026-12-10T18:00:00+0000", caption: "New tracks! Comment NEON and I'll DM you the playlist" },
    { id: "3", timestamp: "2026-12-12T18:00:00+0000", caption: "Comment NEON 🌃" },
    { id: "4", timestamp: "2026-12-13T18:00:00+0000", caption: "Comment NEONS" }];
  assert.deepEqual(autoLinks(flows, medias, [{ media_id: "2", flow_id: "neon" }]), [["3", "neon"]]);
  assert.deepEqual(autoLinks(flows, medias, []), [["2", "neon"], ["3", "neon"]]);
  assert.ok(checkConfig({ flows: [{ ...flows[0], auto_link: "yes", dm1: "a", dm2: "b", url: "https://x" }] }).some((e) => e.includes("auto_link")));
});
