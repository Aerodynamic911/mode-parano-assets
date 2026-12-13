import test from "node:test";
import assert from "node:assert";
import { tick } from "../src/index.js";
import { JOBS } from "../src/jobs.generated.js";
test("les jobs du Worker sont valides", () => {
  assert.ok(Array.isArray(JOBS));
  for (const e of JOBS) {
    assert.equal(e.job.via, "worker");
    assert.ok(e.name.endsWith(".json"));
    if (e.job.network === "instagram" && e.job.type !== "check") assert.ok(e.job.publish_at, e.name + " : publish_at obligatoire");
    if (e.job.publish_at) assert.ok(/Z$/.test(e.job.publish_at), e.name + " : publish_at en UTC (Z)");
  }
  assert.equal(typeof tick, "function");
});
