// mp-publisher : publie Instagram, Facebook et YouTube de Mode Parano. Minuteur à la minute (UTC).
// Seuls les jobs "via": "worker" sont traités ici (voir publisher/build.mjs). Un job = un fichier JSON, comme avant.
import { JOBS } from "./jobs.generated.js";
import * as meta from "./meta.js";
import { runYoutube } from "./youtube.js";

const RAW = "https://raw.githubusercontent.com/Aerodynamic911/mode-parano-assets/main";
const IG_LEAD_MS = 20 * 60_000;       // on prépare un post Instagram 20 min avant l'heure
const PREPARE_TIMEOUT_MS = 45 * 60_000;
const nowIso = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const MASKS = (env) => [env.META_PUBLISH_TOKEN_MP, env.YT_UPLOAD_CLIENT_SECRET, env.YT_UPLOAD_REFRESH_TOKEN].filter(Boolean);
const clean = (env, s) => MASKS(env).reduce((a, m) => a.split(m).join("***"), String(s)).slice(0, 1500);

async function claim(env, job, phase, data = {}) {
  const r = await env.DB.prepare("INSERT OR IGNORE INTO state (job, phase, data, updated) VALUES (?, ?, ?, ?)").bind(job, phase, JSON.stringify(data), nowIso()).run();
  return r.meta.changes === 1;
}
async function setState(env, job, phase, data) {
  await env.DB.prepare("UPDATE state SET phase = ?, data = ?, updated = ? WHERE job = ?").bind(phase, JSON.stringify(data), nowIso(), job).run();
}
async function finish(env, name, base, res, error) {
  const out = { job: name, ...base, ...res, status: error ? "error" : "ok", ...(error ? { error: clean(env, error) } : {}), finished: nowIso() };
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO results (job, status, body, finished) VALUES (?, ?, ?, ?)").bind(name, out.status, JSON.stringify(out), out.finished),
    env.DB.prepare("UPDATE state SET phase = 'done', updated = ? WHERE job = ?").bind(out.finished, name),
  ]);
  return out;
}

// Sécurité anti-doublon : si l'ancien chemin (GitHub) a déjà un résultat pour ce job, on ne republie jamais.
async function legacyResult(name, kind) {
  const dir = kind === "meta" ? ".github/meta/results" : ".github/publish/results";
  try { const r = await fetch(`${RAW}/${dir}/${encodeURIComponent(name)}`, { headers: { "Cache-Control": "no-cache" } }); return r.ok ? await r.json() : null; } catch { return null; }
}

async function handleMeta(env, entry, st) {
  const { name, job } = entry;
  const at = job.publish_at ? new Date(job.publish_at).getTime() : null;
  const base = { network: job.network, type: job.type, publish_at: job.publish_at || null, started: nowIso(), via: "worker" };
  const isIg = job.network === "instagram" && job.type !== "check";
  if (!isIg) {
    if (st) return;                                           // déjà pris
    if (!(await claimNew(env, name, entry, "running"))) return;
    try { await finish(env, name, base, await meta.runOnce(env, job, at)); }
    catch (e) { await finish(env, name, base, {}, e.message); }
    return;
  }
  if (!st && at && at - Date.now() > IG_LEAD_MS) return;      // trop tôt
  if (!st && !(await claimNew(env, name, entry, "preparing"))) return;
  if (st && st.phase === "publishing") return;                // un autre minuteur publie
  const data = st ? JSON.parse(st.data || "{}") : {};
  if (!data.since) data.since = Date.now();
  const account = job.account || "fr";
  let publishing = false;
  try {
    const { token } = await meta.pageToken(env, account);
    const id = await meta.identity(token, account);
    base.page = id.page_name; base.instagram = "@" + meta.ACCOUNTS[account].ig_username; base.account = account;
    if (!data.ready) {
      if (Date.now() - data.since > PREPARE_TIMEOUT_MS) throw new Error("conteneur Instagram pas prêt après 45 min");
      await meta.igPrepare(token, id.ig_id, job, data);
      await setState(env, name, data.ready ? "prepared" : "preparing", data);
    }
    if (!data.ready || (at && Date.now() < at)) return;       // on attend l'heure exacte (minuteur suivant)
    const r = await env.DB.prepare("UPDATE state SET phase = 'publishing', updated = ? WHERE job = ? AND phase = 'prepared'").bind(nowIso(), name).run();
    if (r.meta.changes !== 1) return;
    publishing = true;
    const late = at ? Math.floor((Date.now() - at) / 1000) : 0;
    const out = await meta.igPublish(token, id.ig_id, job, data);
    if (late > 60) out.late_by_s = late;
    await finish(env, name, base, out);
  } catch (e) {
    // Erreur pendant la préparation (avant l'appel qui publie) : jusqu'à 3 nouveaux essais, minute après minute (13/12 : erreur Meta 2207032 isolée).
    if (!publishing && (data.attempts || 0) < 3) {
      const keep = { since: data.since, attempts: (data.attempts || 0) + 1, last_error: clean(env, e.message).slice(0, 300) };
      await setState(env, name, "preparing", keep);
      return;
    }
    await finish(env, name, base, {}, e.message);
  }
}

// Création de la ligne d'état + contrôle du résultat de l'ancien chemin GitHub.
async function claimNew(env, name, entry, phase) {
  const old = await legacyResult(name, entry.kind);
  if (old) {
    await env.DB.prepare("INSERT OR REPLACE INTO results (job, status, body, finished) VALUES (?, ?, ?, ?)").bind(name, old.status || "ok", JSON.stringify({ ...old, note: "résultat repris de GitHub : pas republié" }), nowIso()).run();
    await claim(env, name, "done", {});
    return false;
  }
  return claim(env, name, phase, {});
}

async function handleYoutube(env, entry, st) {
  const { name, job } = entry;
  if (st) return;
  if (!(await claimNew(env, name, entry, "running"))) return;
  const base = { metricool_id: job.metricool_id ?? null, started: nowIso(), via: "worker" };
  try { await finish(env, name, base, await runYoutube(env, job)); }
  catch (e) { await finish(env, name, base, {}, e.message); }
}

export async function tick(env) {
  const done = new Set((await env.DB.prepare("SELECT job FROM results").all()).results.map((r) => r.job));
  const states = new Map((await env.DB.prepare("SELECT job, phase, data FROM state").all()).results.map((r) => [r.job, r]));
  const todo = JOBS.filter((e) => !done.has(e.name));
  // Facebook, vérifications et YouTube d'abord, Instagram ensuite par heure.
  todo.sort((a, b) => (a.job.network === "instagram") - (b.job.network === "instagram") || String(a.job.publish_at).localeCompare(String(b.job.publish_at)));
  for (const e of todo) {
    const st = states.get(e.name);
    if (st && st.phase === "done") continue;
    try { await (e.kind === "youtube" ? handleYoutube : handleMeta)(env, e, st); }
    catch (err) { console.log(`job ${e.name}: ${clean(env, err.message)}`); }
  }
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(tick(env)); },
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.pathname === "/tick" && req.method === "POST") {   // top à la minute envoyé par mp-flows-dm ; sans danger si appelé par un autre (au plus 1 passage / 20 s, claims en D1)
      const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'last_tick'").first();
      if (row && Date.now() - Number(row.v) < 20_000) return new Response("trop tôt", { status: 429 });
      await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('last_tick', ?)").bind(String(Date.now())).run();
      ctx.waitUntil(tick(env));
      return new Response("ok");
    }
    const m = u.pathname.match(/^\/results\/(.+)$/);
    if (m) {
      const name = decodeURIComponent(m[1]);
      const row = await env.DB.prepare("SELECT body FROM results WHERE job = ?").bind(name).first();
      if (row) return new Response(row.body, { headers: { "content-type": "application/json" } });
      for (const dir of [".github/meta/results", ".github/publish/results"]) {      // anciens jobs : résultats restés dans GitHub
        const r = await fetch(`${RAW}/${dir}/${encodeURIComponent(name)}`);
        if (r.ok) return new Response(await r.text(), { headers: { "content-type": "application/json" } });
      }
      return new Response("not found", { status: 404 });
    }
    if (u.pathname === "/status") {
      const st = (await env.DB.prepare("SELECT job, phase, updated FROM state").all()).results;
      const rs = (await env.DB.prepare("SELECT job, status, finished FROM results ORDER BY finished DESC LIMIT 50").all()).results;
      return Response.json({ now: nowIso(), jobs_du_worker: JOBS.length, en_cours: st.filter((s) => s.phase !== "done"), derniers_resultats: rs });
    }
    return new Response("mp-publisher", { status: 200 });
  },
};
