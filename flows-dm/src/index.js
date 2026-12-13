// Flows DM Instagram de Mode Parano (@mode.parano), sans Metricool.
// Commentaire « MOT » sous un post -> DM 1 avec bouton « Recevoir le lien 🔗 »
// -> appui sur le bouton -> DM 2 avec le lien (guide, checklist…), clic compté par /r/<flow>.
// Réglages : flows.json du dépôt (lu en direct), routes post -> flow dans D1.
// Secrets Cloudflare (jamais dans le dépôt) : META_TOKEN, APP_SECRET, VERIFY_TOKEN.
import { pickFlow, allowed, parisDay, checkConfig, fillReply, autoLinks } from "./logic.js";

const RAW = "https://raw.githubusercontent.com/Aerodynamic911/mode-parano-assets/main";
const API = "https://api.github.com/repos/Aerodynamic911/mode-parano-assets/contents";

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    if (p === "/webhook" && req.method === "GET") return verifyHandshake(url, env);
    if (p === "/webhook" && req.method === "POST") return receive(req, env, ctx);
    if (p.startsWith("/r/")) return click(p.slice(3), env, ctx);
    if (p === "/stats.json") return stats(env);
    if (p === "/health") return health(env);
    if (p === "/medias.json") return medias(env);
    if (p === "/tick" && req.method === "POST") return tick(req, url, env, ctx);
    if (p === "/setup" && req.method === "POST") { await ensurePageToken(env); await ensureAppSubscription(env); await ensureSubscribed(env); return health(env); }
    return new Response(env.NAME || "Mode Parano", { status: 404 });
  },
  async scheduled(ev, env, ctx) {
    // Compte Cloudflare gratuit = 5 crons en tout : ce Worker donne aussi le top (TICK_URL) au Worker de Solauw.
    if (env.TICK_URL) ctx.waitUntil(fetch(`${env.TICK_URL}?cron=${encodeURIComponent(ev.cron)}`, { method: "POST", headers: { "x-tick": await tickSig(env, 0) } })
      .catch((e) => log(env, { type: "error", detail: "top Solauw : " + String(e).slice(0, 200) })));
    // Deuxième Worker de la même appli (compte Instagram anglais, 11/12/2026).
    if (env.TICK_URL2) ctx.waitUntil(fetch(`${env.TICK_URL2}?cron=${encodeURIComponent(ev.cron)}`, { method: "POST", headers: { "x-tick": await tickSig(env, 0) } })
      .catch((e) => log(env, { type: "error", detail: "top compte EN : " + String(e).slice(0, 200) })));
    // Troisième top : le Worker de publication mp-publisher (publisher/), sans cron à lui (limite de 5 crons du compte gratuit).
    if (env.TICK_URL3 && ev.cron === "* * * * *") ctx.waitUntil(fetch(env.TICK_URL3, { method: "POST" })
      .catch((e) => log(env, { type: "error", detail: "top publisher : " + String(e).slice(0, 200) })));
    return runCron(ev.cron, env, ctx);
  },
};

// Top envoyé par un autre Worker de la même appli (même APP_SECRET) à la place d'un cron.
async function tick(req, url, env, ctx) {
  const sig = req.headers.get("x-tick") || "";
  if (!env.APP_SECRET || (sig !== await tickSig(env, 0) && sig !== await tickSig(env, -1))) return new Response("forbidden", { status: 403 });
  const cron = url.searchParams.get("cron") === "*/10 * * * *" ? "*/10 * * * *" : "* * * * *";
  runCron(cron, env, ctx);
  return new Response("ok");
}
async function tickSig(env, minuteOffset) {
  return hash("tick:" + (Math.floor(Date.now() / 60_000) + minuteOffset), env);
}

const worker = {
  runCron(cron, env, ctx) {
    const ev = { cron };
    if (ev.cron !== "*/10 * * * *") return ctx.waitUntil((async () => {
      await runQueue(env).catch((e) => log(env, { type: "error", detail: "file : " + String(e).slice(0, 250) }));
      await pollComments(env).catch((e) => log(env, { type: "error", detail: "relevé : " + String(e).slice(0, 250) }));
    })());
    ctx.waitUntil((async () => { await ensurePageToken(env); await Promise.all([refreshRoutes(env, true), ensureAppSubscription(env), ensureSubscribed(env)]); })());
  },
};
const runCron = (cron, env, ctx) => worker.runCron(cron, env, ctx);

// Liste des posts Instagram publiés (infos publiques) pour relier chaque flow à son post.
async function medias(env) {
  const out = [];
  let after = "";
  for (let i = 0; i < 6; i++) {
    const q = { fields: "id,timestamp,media_type,caption,permalink,comments_count", limit: "100" };
    if (after) q.after = after;
    const r = await graph(env, "GET", `${env.IG_USER_ID}/media`, q);
    for (const m of r.data || []) out.push({ id: m.id, ts: m.timestamp, type: m.media_type, url: m.permalink, comments: m.comments_count, caption: (m.caption || "").slice(0, 120) });
    after = r.paging?.next ? r.paging?.cursors?.after : "";
    if (!after) break;
  }
  return json({ count: out.length, medias: out });
}

// ---------- webhook ----------
function verifyHandshake(url, env) {
  const ok = url.searchParams.get("hub.mode") === "subscribe" && env.VERIFY_TOKEN &&
    url.searchParams.get("hub.verify_token") === env.VERIFY_TOKEN;
  return ok ? new Response(url.searchParams.get("hub.challenge") || "") : new Response("forbidden", { status: 403 });
}

let ORIGIN = "";
async function receive(req, env, ctx) {
  ORIGIN = new URL(req.url).origin;
  const raw = await req.text();
  if (!(await signatureOk(raw, req.headers.get("x-hub-signature-256"), env.APP_SECRET))) {
    ctx.waitUntil(log(env, { type: "webhook_bad_sig", detail: raw.slice(0, 60).replace(/"id":"\d+"/g, '"id":"…"') }));
    return new Response("bad signature", { status: 401 });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  // Même appli Meta pour plusieurs comptes : un seul webhook possible. Les événements d'un autre compte
  // (FORWARD_IDS, ex. @solauw_sound) sont renvoyés tels quels, signature comprise, à son Worker (FORWARD_URL).
  const fwd = (env.FORWARD_IDS || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (env.FORWARD_URL && fwd.length && (body.entry || []).some((e) => fwd.includes(String(e.id)))) {
    ctx.waitUntil(fetch(env.FORWARD_URL, { method: "POST", body: raw,
      headers: { "Content-Type": "application/json", "x-hub-signature-256": req.headers.get("x-hub-signature-256") } })
      .catch((e) => log(env, { type: "error", detail: "renvoi : " + String(e).slice(0, 200) })));
  }
  // Deuxième renvoi (FORWARD2_*, compte Instagram anglais de mode.parano, Worker mpen-flows-dm).
  const fwd2 = (env.FORWARD2_IDS || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (env.FORWARD2_URL && fwd2.length && (body.entry || []).some((e) => fwd2.includes(String(e.id)))) {
    ctx.waitUntil(fetch(env.FORWARD2_URL, { method: "POST", body: raw,
      headers: { "Content-Type": "application/json", "x-hub-signature-256": req.headers.get("x-hub-signature-256") } })
      .catch((e) => log(env, { type: "error", detail: "renvoi EN : " + String(e).slice(0, 200) })));
  }
  ctx.waitUntil(handle(body, env).catch((e) => log(env, { type: "error", detail: String(e).slice(0, 300) })));
  return new Response("EVENT_RECEIVED"); // Meta veut une réponse rapide
}

async function signatureOk(raw, header, secret) {
  if (!secret || !header || !header.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  const given = header.slice(7);
  if (given.length !== hex.length) return false;
  let d = 0;
  for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ given.charCodeAt(i);
  return d === 0;
}

async function handle(body, env) {
  const kinds = (body.entry || []).flatMap((e) => [...(e.changes || []).map((c) => c.field), ...(e.messaging || []).map((m) => Object.keys(m).filter((k) => !["sender", "recipient", "timestamp"].includes(k)).join("+"))]);
  await log(env, { type: "webhook", detail: `${body.object}: ${kinds.join(",")}`.slice(0, 200) });
  if (body.object !== "instagram") return;
  for (const entry of body.entry || []) {
    for (const ch of entry.changes || []) if (ch.field === "comments") await onComment(ch.value || {}, env);
    for (const m of entry.messaging || []) {
      if (m.message?.is_echo) continue;
      const payload = m.postback?.payload || m.message?.quick_reply?.payload;
      if (payload && payload.startsWith("FLOW:")) await onButton(payload.slice(5), m.sender?.id, env);
    }
  }
}

// ---------- relevé des commentaires (secours tant que Meta n'envoie pas les webhooks de commentaires) ----------
// Chaque minute : nouveaux commentaires des posts reliés à un flow actif, traités comme un webhook.
async function pollComments(env) {
  // Économe en appels Meta : 1 appel par minute pour les compteurs de commentaires des 50 derniers posts,
  // puis lecture des commentaires seulement des posts reliés dont le compteur a bougé.
  // Posts reliés plus anciens (hors des 50) : relus toutes les 5 minutes.
  const cfg = await config(env);
  const live = new Set(cfg.flows.filter((f) => f.active).map((f) => f.id));
  const { results } = await env.DB.prepare("SELECT media_id, flow_id FROM routes").all();
  const routed = new Map(results.filter((x) => live.has(x.flow_id)).map((x) => [x.media_id, x.flow_id]));
  const prev = JSON.parse((await env.DB.prepare("SELECT v FROM kv WHERE k = 'counts'").first())?.v || "{}");
  const counts = {};
  const list = await graph(env, "GET", `${env.IG_USER_ID}/media`, { fields: "id,comments_count,caption,timestamp", limit: "50" });
  for (const m of list.data || []) counts[m.id] = m.comments_count || 0;
  // Reliage automatique : flow ouvert sans post relié -> premier post publié après active_since
  // dont la légende dit « Commente MOT-CLÉ ». Ses commentaires sont alors tous relus.
  for (const [mediaId, flowId] of autoLinks(cfg.flows, list.data || [], results)) {
    await upsertRoute(env, mediaId, flowId, "auto").run();
    routed.set(mediaId, flowId);
    delete prev[mediaId];
    await log(env, { type: "auto_link", flow_id: flowId, media_id: mediaId });
  }
  const minute = new Date().getUTCMinutes();
  // Post relié depuis le dernier relevé (media_ids ajouté à la main) : relu une fois en entier,
  // même si son compteur n'a pas bougé (commentaires laissés avant le reliage).
  const wasRouted = new Set(prev._routed || []); // commentaires déjà vus : table seen, pas de doublon
  const toRead = [...routed.keys()].filter((id) => !wasRouted.has(id) || (id in counts ? counts[id] !== prev[id] : minute % 5 === 0));
  counts._routed = [...routed.keys()];
  const since = Date.now() - 7 * 86400_000;
  const state = { at: now(), posts_relies: routed.size, lus: toRead.length, comments: 0, sans_auteur: 0 };
  for (const id of toRead) {
    const data = await graph(env, "GET", `${id}/comments`, { fields: "id,text,timestamp,username,from", limit: "50" });
    for (const c of data.data || []) {
      if (Date.parse(c.timestamp) < since) continue;
      state.comments++;
      const from = c.from || {};
      if (!from.id) { state.sans_auteur++; continue; }
      await onComment({ id: c.id, text: c.text, ts: c.timestamp, from: { id: from.id, username: from.username || c.username }, media: { id } }, env);
    }
  }
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('counts', ?)").bind(JSON.stringify(counts)),
    env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('poll', ?)").bind(JSON.stringify(state)),
  ]);
}

// ---------- commentaire -> DM 1 ----------
async function onComment(v, env) {
  const commentId = v.id, mediaId = v.media?.id, from = v.from || {};
  if (!commentId || !mediaId || !from.id || from.id === env.IG_USER_ID) return;
  const fresh = await env.DB.prepare("INSERT OR IGNORE INTO seen (comment_id, ts) VALUES (?, ?)").bind(commentId, now()).run();
  if (!fresh.meta.changes) return; // Meta renvoie parfois le même événement
  const cfg = await config(env);
  let route = await getRoute(env, mediaId);
  if (!route) { await refreshRoutes(env, false); route = await getRoute(env, mediaId); }
  const flow = pickFlow(cfg.flows, route, v.text);
  if (!flow) return;
  // Commentaire écrit avant l'ouverture du flow (déjà servi par Metricool) : rien.
  if (flow.active_since && v.ts && Date.parse(v.ts) < Date.parse(flow.active_since)) return;
  const uh = await hash(from.id, env);
  if (!allowed(flow, from.username, cfg.test_users)) return log(env, { type: "skipped", flow_id: flow.id, media_id: mediaId, user_hash: uh, detail: "flow pas encore ouvert à tous" });
  await log(env, { type: "comment", flow_id: flow.id, media_id: mediaId, user_hash: uh });
  const first = await env.DB.prepare("INSERT OR IGNORE INTO sent (flow_id, user_hash, ts) VALUES (?, ?, ?)").bind(flow.id, uh, now()).run();
  if (!first.meta.changes) return log(env, { type: "skipped", flow_id: flow.id, media_id: mediaId, user_hash: uh, detail: "déjà reçu" });
  // Délais comptés depuis le commentaire repéré (Julien, 09/12) : réponse publique d'abord, puis le DM 1.
  const t = { flow_id: flow.id, comment_id: commentId, media_id: mediaId, user_hash: uh, username: from.username || "" };
  await enqueue(env, randomDelay(cfg, flow, "public", [20, 120]), "public", t);
  await enqueue(env, randomDelay(cfg, flow, "dm1", [120, 180]), "dm1", t);
}

// ---------- envois différés : délai aléatoire pour une réponse « humaine » ----------
// delays (secondes) dans defaults ou dans le flow : { "dm1": [min, max], "public": [min, max], "dm2": [min, max] }
function randomDelay(cfg, flow, kind, fallback) {
  const r = flow?.delays?.[kind] || cfg.defaults?.delays?.[kind] || fallback;
  const [a, b] = [Number(r[0]) || 0, Number(r[1]) || 0];
  return Math.round(a + Math.random() * Math.max(0, b - a));
}

function enqueue(env, seconds, kind, data) {
  const due = new Date(Date.now() + seconds * 1000).toISOString();
  return env.DB.prepare("INSERT INTO queue (due, kind, data) VALUES (?, ?, ?)").bind(due, kind, JSON.stringify(data)).run();
}

// Lancé chaque minute : envoie ce qui est arrivé à échéance (au plus 20 par passage).
async function runQueue(env) {
  // Prend aussi ce qui arrive à échéance dans la minute qui vient et attend l'heure exacte :
  // le cron ne passe qu'une fois par minute, les délais sont ainsi respectés à la seconde près.
  const horizon = new Date(Date.now() + 58_000).toISOString();
  const { results } = await env.DB.prepare("SELECT id, kind, due, data FROM queue WHERE due <= ? ORDER BY due LIMIT 40").bind(horizon).all();
  for (const row of results || []) {
    const wait = Date.parse(row.due) - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const del = await env.DB.prepare("DELETE FROM queue WHERE id = ?").bind(row.id).run();
    if (!del.meta.changes) continue; // déjà pris par un autre passage
    const t = JSON.parse(row.data);
    try {
      if (row.kind === "dm1") await sendDm1(t, env);
      else if (row.kind === "public") await sendPublic(t, env);
    } catch (e) { await log(env, { type: "error", flow_id: t.flow_id, detail: `file ${row.kind} : ` + String(e).slice(0, 250) }); }
  }
}

async function sendDm1(t, env) {
  const cfg = await config(env);
  const flow = cfg.flows.find((f) => f.id === t.flow_id);
  if (!flow || !flow.active) return;
  const d = cfg.defaults || {};
  const commentId = t.comment_id, mediaId = t.media_id, uh = t.user_hash;
  // direct_link : le lien part dès le 1er DM (bouton web_url), sans attendre le clic « Recevoir le lien »
  // (secours quand Meta n'envoie pas les postbacks d'un compte).
  const direct = flow.direct_link ?? d.direct_link;
  const base = env.PUBLIC_BASE || ORIGIN;
  // direct_link "texte" (Julien, 09/12) : 1er DM = le texte puis le lien écrit en clair, rien à cliquer avant.
  if (direct === "texte") {
    const text = ((flow.dm1_direct || flow.dm1) + "\n\n" + flow.url).slice(0, 1000);
    try {
      await graph(env, "POST", "me/messages", { recipient: { comment_id: commentId }, message: { text } });
    } catch (e) {
      await env.DB.prepare("DELETE FROM sent WHERE flow_id = ? AND user_hash = ?").bind(flow.id, uh).run();
      return log(env, { type: "dm_error", flow_id: flow.id, media_id: mediaId, user_hash: uh, detail: String(e).slice(0, 300) });
    }
    await log(env, { type: "dm_sent", flow_id: flow.id, media_id: mediaId, user_hash: uh });
    return log(env, { type: "link_sent", flow_id: flow.id, user_hash: uh });
  }
  const message = {
    attachment: { type: "template", payload: { template_type: "button", text: direct ? (flow.dm1_direct || flow.dm1) : flow.dm1,
      buttons: [direct
        ? { type: "web_url", url: `${base}/r/${encodeURIComponent(flow.id)}`, title: flow.direct_button || d.direct_button || flow.link_button || d.link_button || "Ouvrir le guide" }
        : { type: "postback", title: flow.button_title || d.button_title || "Recevoir le lien 🔗", payload: "FLOW:" + flow.id }] } },
  };
  try {
    try {
      if (flow.dm1.length > 640) throw new Error("texte de plus de 640 caractères"); // limite du bouton : réponse rapide directement
      await graph(env, "POST", "me/messages", { recipient: { comment_id: commentId }, message });
    } catch (e) {
      // Secours : même texte avec une « réponse rapide » au lieu du bouton.
      if (direct) throw e;
      const quick = { text: flow.dm1, quick_replies: [{ content_type: "text", title: message.attachment.payload.buttons[0].title, payload: "FLOW:" + flow.id }] };
      await graph(env, "POST", "me/messages", { recipient: { comment_id: commentId }, message: quick });
      await log(env, { type: "error", flow_id: flow.id, detail: "bouton refusé, réponse rapide envoyée : " + String(e).slice(0, 220) });
    }
    await log(env, { type: "dm_sent", flow_id: flow.id, media_id: mediaId, user_hash: uh });
    if (direct) await log(env, { type: "link_sent", flow_id: flow.id, user_hash: uh });
  } catch (e) {
    await env.DB.prepare("DELETE FROM sent WHERE flow_id = ? AND user_hash = ?").bind(flow.id, uh).run();
    return log(env, { type: "dm_error", flow_id: flow.id, media_id: mediaId, user_hash: uh, detail: String(e).slice(0, 300) });
  }
}

async function sendPublic(t, env) {
  const cfg = await config(env);
  const flow = cfg.flows.find((f) => f.id === t.flow_id);
  if (!flow || !flow.active) return;
  const reply = await nextReply(env, flow, cfg.defaults || {}, t.username);
  if (!reply) return;
  try {
    await graph(env, "POST", `${t.comment_id}/replies`, { message: reply });
    await log(env, { type: "public_reply", flow_id: flow.id, media_id: t.media_id });
  } catch (e) { await log(env, { type: "error", flow_id: flow.id, detail: "réponse publique : " + String(e).slice(0, 250) }); }
}

// Réponses publiques à tour de rôle (aucune répétée avant que toutes soient passées), {username} -> @pseudo.
async function nextReply(env, flow, d, username) {
  const list = flow.public_replies || d.public_replies || [];
  if (!list.length) return null;
  const k = "rr:" + flow.id;
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k = ?").bind(k).first();
  const n = Number(row?.v || 0);
  await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)").bind(k, String(n + 1)).run();
  return fillReply(list[n % list.length], username);
}

// ---------- bouton -> DM 2 ----------
async function onButton(flowId, senderId, env) {
  if (!senderId) return;
  const cfg = await config(env);
  const flow = cfg.flows.find((f) => f.id === flowId);
  if (!flow) return;
  const uh = await hash(senderId, env);
  await log(env, { type: "button", flow_id: flow.id, user_hash: uh });
  const pause = Math.min(25, randomDelay(cfg, flow, "dm2", [4, 15])); // clic : réponse en 30 s au plus // reste dans la limite d'un webhook
  await new Promise((r) => setTimeout(r, pause * 1000));
  const base = env.PUBLIC_BASE || ORIGIN;
  const message = {
    attachment: { type: "template", payload: { template_type: "button", text: flow.dm2,
      buttons: [{ type: "web_url", url: `${base}/r/${encodeURIComponent(flow.id)}`, title: flow.link_button || cfg.defaults?.link_button || "Ouvrir le guide" }] } },
  };
  try {
    await graph(env, "POST", "me/messages", { recipient: { id: senderId }, message });
    await log(env, { type: "link_sent", flow_id: flow.id, user_hash: uh });
  } catch (e) {
    await log(env, { type: "dm_error", flow_id: flow.id, user_hash: uh, detail: "DM 2 : " + String(e).slice(0, 280) });
  }
}

// ---------- clic ----------
async function click(id, env, ctx) {
  const cfg = await config(env);
  const flow = cfg.flows.find((f) => f.id === decodeURIComponent(id));
  if (!flow) return Response.redirect(env.HOME_URL || "https://mode-parano.com/", 302);
  ctx.waitUntil(log(env, { type: "click", flow_id: flow.id }));
  return Response.redirect(flow.url, 302);
}

// ---------- stats (chiffres seulement, aucune donnée personnelle) ----------
async function stats(env) {
  const { results } = await env.DB.prepare(
    "SELECT flow_id, day, type, COUNT(*) AS n FROM events WHERE flow_id IS NOT NULL GROUP BY flow_id, day, type ORDER BY day").all();
  const cfg = await config(env);
  const flows = {};
  for (const f of cfg.flows) flows[f.id] = { keyword: f.keyword, title: f.title || "", active: f.active, totals: {}, days: {} };
  for (const r of results) {
    const f = (flows[r.flow_id] ||= { keyword: "?", title: "", active: false, totals: {}, days: {} });
    f.totals[r.type] = (f.totals[r.type] || 0) + r.n;
    (f.days[r.day] ||= {})[r.type] = r.n;
  }
  return json({ generated: now(), flows });
}

async function health(env) {
  const cfg = await config(env);
  const routes = (await env.DB.prepare("SELECT COUNT(*) AS n FROM routes").first()).n;
  const last = await env.DB.prepare("SELECT ts, type, flow_id, detail FROM events WHERE type IN ('dm_error','error','webhook','webhook_bad_sig','skipped') ORDER BY id DESC LIMIT 8").all();
  const sub = await env.DB.prepare("SELECT v FROM kv WHERE k = 'app_sub'").first();
  let recent = [];
  try { recent = ((await graph(env, "GET", `${env.IG_USER_ID}/media`, { fields: "id,timestamp,caption", limit: "6" })).data || [])
    .map((m) => ({ id: m.id, at: m.timestamp, debut: (m.caption || "").slice(0, 50) })); } catch (e) { recent = String(e).slice(0, 150); }
  let token = "absent";
  if (env.META_TOKEN && env.APP_SECRET) try {
    const r = await fetch(`${env.GRAPH_BASE || "https://graph.facebook.com"}/${env.GRAPH_VERSION || "v26.0"}/debug_token?` +
      new URLSearchParams({ input_token: await pageToken(env), access_token: `${env.APP_ID}|${env.APP_SECRET}` }));
    const d = (await r.json()).data || {};
    token = { source: (await pageToken(env)) === env.META_TOKEN ? "META_TOKEN tel quel" : "jeton de page tiré de META_TOKEN", valid: d.is_valid, type: d.type, app_ok: d.app_id === env.APP_ID, page_ok: d.profile_id ? d.profile_id === env.PAGE_ID : undefined,
      expires: d.expires_at ? (d.expires_at === 0 ? "jamais" : new Date(d.expires_at * 1000).toISOString()) : "jamais", scopes: d.scopes,
      missing: ["instagram_basic", "instagram_manage_comments", "instagram_manage_messages", "pages_manage_metadata"].filter((x) => !(d.scopes || []).includes(x)),
      error: d.error?.message };
  } catch (e) { token = "vérification impossible : " + String(e).slice(0, 100); }
  return json({ ok: true, webhook_meta: sub ? JSON.parse(sub.v) : "pas encore tenté", meta_token: token, jeton_page: JSON.parse((await env.DB.prepare("SELECT v FROM kv WHERE k = 'page_token_state'").first())?.v || '"pas encore tenté"'), derniers_posts: recent, releve: JSON.parse((await env.DB.prepare("SELECT v FROM kv WHERE k = 'poll'").first())?.v || '"pas encore"'), flows: cfg.flows.length, config_errors: checkConfig(cfg), routes, file_attente: (await env.DB.prepare("SELECT COUNT(*) AS n, MIN(due) AS prochain FROM queue").first()), recent_errors: last.results,
    secrets: { META_TOKEN: !!env.META_TOKEN, APP_SECRET: !!env.APP_SECRET, VERIFY_TOKEN: !!env.VERIFY_TOKEN } });
}

// ---------- réglages ----------
let memo = null;
async function config(env) {
  if (memo && Date.now() - memo.t < 60_000) return memo.cfg;
  let cfg = null;
  try {
    const r = await fetch(env.CONFIG_URL || `${RAW}/flows-dm/flows.json`, { cf: { cacheTtl: 60 } });
    if (r.ok) {
      cfg = await r.json();
      if (checkConfig(cfg).length) cfg = null; // fichier cassé : on garde la dernière bonne copie
      else await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('flows', ?)").bind(JSON.stringify(cfg)).run();
    }
  } catch { /* GitHub injoignable */ }
  if (!cfg) {
    const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'flows'").first();
    cfg = row ? JSON.parse(row.v) : { flows: [] };
  }
  memo = { t: Date.now(), cfg };
  return cfg;
}

async function getRoute(env, mediaId) {
  return env.DB.prepare("SELECT flow_id FROM routes WHERE media_id = ?").bind(mediaId).first();
}

// Relie chaque post à son flow : media_ids écrits à la main, ou jobs publiés par l'API
// (.github/meta/results/<job>.json -> ig_media_id). Hors cron : au plus une fois par minute.
async function refreshRoutes(env, force) {
  if (!force) {
    const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'routes_at'").first();
    if (row && Date.now() - Number(row.v) < 60_000) return;
  }
  await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('routes_at', ?)").bind(String(Date.now())).run();
  memo = null;
  const cfg = await config(env);
  const known = new Map((await env.DB.prepare("SELECT media_id, source FROM routes").all()).results.map((r) => [r.source, r.media_id]));
  const stmts = [];
  for (const f of cfg.flows) {
    for (const m of f.media_ids || []) stmts.push(upsertRoute(env, m, f.id, "manuel"));
    for (const job of f.jobs || []) {
      if (known.has(job)) { stmts.push(upsertRoute(env, known.get(job), f.id, job)); continue; }
      const res = await jobResult(job, env);
      if (res?.status === "ok" && res.ig_media_id) stmts.push(upsertRoute(env, res.ig_media_id, f.id, job));
    }
  }
  if (stmts.length) await env.DB.batch(stmts);
}

function upsertRoute(env, mediaId, flowId, source) {
  return env.DB.prepare("INSERT OR REPLACE INTO routes (media_id, flow_id, source, updated) VALUES (?, ?, ?, ?)").bind(String(mediaId), flowId, source, now());
}

async function jobResult(job, env) {
  // API GitHub (pas de cache, résultat visible dès le commit), puis raw en secours.
  if (!env.RESULTS_URL) try {
    const r = await fetch(`${API}/.github/meta/results/${encodeURIComponent(job)}?ref=main`, {
      headers: { "User-Agent": "mp-flows-dm", Accept: "application/vnd.github.raw+json", ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}) } });
    if (r.ok) return await r.json();
    if (r.status === 404) return null;
  } catch { /* secours */ }
  const r = await fetch(`${env.RESULTS_URL || RAW + "/.github/meta/results"}/${encodeURIComponent(job)}`);
  return r.ok ? r.json() : null;
}

// Inscrit le webhook dans l'appli Meta (objet instagram) avec APP_SECRET et VERIFY_TOKEN,
// sans que personne n'ait à recopier ces valeurs. Refait seulement si l'adresse ou les champs changent.
const IG_FIELDS = ["comments", "messages", "messaging_postbacks"];
async function ensureAppSubscription(env) {
  if (!env.APP_SECRET || !env.VERIFY_TOKEN || !env.APP_ID || !env.PUBLIC_WEBHOOK) return;
  const want = `${env.PUBLIC_WEBHOOK}|${IG_FIELDS.join(",")}`;
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'app_sub'").first();
  if (row && JSON.parse(row.v).want === want && JSON.parse(row.v).ok) return;
  const appToken = `${env.APP_ID}|${env.APP_SECRET}`;
  let res;
  try {
    const r = await fetch(`${env.GRAPH_BASE || "https://graph.facebook.com"}/${env.GRAPH_VERSION || "v26.0"}/${env.APP_ID}/subscriptions`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ object: "instagram", callback_url: env.PUBLIC_WEBHOOK, fields: IG_FIELDS.join(","),
        verify_token: env.VERIFY_TOKEN, include_values: "true", access_token: appToken }) });
    const data = await r.json().catch(() => ({}));
    res = r.ok ? { ok: true } : { ok: false, error: `${r.status} ${data.error?.code || ""}: ${data.error?.message || "?"}` };
  } catch (e) { res = { ok: false, error: String(e).slice(0, 200) }; }
  res.want = want; res.at = now();
  if (res.error) res.error = res.error.split(env.APP_SECRET).join("***");
  await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('app_sub', ?)").bind(JSON.stringify(res)).run();
}

// Abonne la page aux événements Instagram si ce n'est pas déjà fait (cron).
async function ensureSubscribed(env) {
  if (!env.META_TOKEN || !env.PAGE_ID) return;
  try {
    const cur = await graph(env, "GET", `${env.PAGE_ID}/subscribed_apps`);
    const mine = (cur.data || []).find((a) => a.id === env.APP_ID);
    const need = (env.SUBSCRIBE_FIELDS || "feed").split(",");
    if (!mine || need.some((f) => !(mine.subscribed_fields || []).includes(f)))
      await graph(env, "POST", `${env.PAGE_ID}/subscribed_apps`, { subscribed_fields: need.join(",") });
  } catch (e) { await log(env, { type: "error", detail: "abonnement : " + String(e).slice(0, 250) }); }
}

// ---------- jeton ----------
// META_TOKEN peut être un jeton d'utilisateur (court) : le Worker l'échange une fois contre un jeton
// d'utilisateur long, puis prend le jeton de la page Mode.parano (permanent), gardé dans D1 (jamais affiché).
let pageTok = null;
async function pageToken(env) {
  if (pageTok && pageTok.src === env.META_TOKEN) return pageTok.tok;
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'page_token'").first();
  if (row) { const o = JSON.parse(row.v); if (o.src_hash === await hash(env.META_TOKEN || "", env)) { pageTok = { src: env.META_TOKEN, tok: o.tok }; return o.tok; } }
  return env.META_TOKEN;
}
async function ensurePageToken(env) {
  const r = await ensurePageToken0(env);
  await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('page_token_state', ?)").bind(JSON.stringify({ r, at: now() })).run();
  return r;
}
async function ensurePageToken0(env) {
  if (!env.META_TOKEN || !env.APP_SECRET) return "secrets manquants";
  const srcHash = await hash(env.META_TOKEN, env);
  const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'page_token'").first();
  if (row && JSON.parse(row.v).src_hash === srcHash) return "ok (déjà fait)";
  const G = `${env.GRAPH_BASE || "https://graph.facebook.com"}/${env.GRAPH_VERSION || "v26.0"}`;
  const hide = (m) => String(m).split(env.META_TOKEN).join("***").split(env.APP_SECRET).join("***");
  try {
    const dbg = (await (await fetch(`${G}/debug_token?` + new URLSearchParams({ input_token: env.META_TOKEN, access_token: `${env.APP_ID}|${env.APP_SECRET}` }))).json()).data || {};
    let tok = env.META_TOKEN;
    if (dbg.type === "USER") {
      const ex = await (await fetch(`${G}/oauth/access_token?` + new URLSearchParams({ grant_type: "fb_exchange_token", client_id: env.APP_ID, client_secret: env.APP_SECRET, fb_exchange_token: env.META_TOKEN }))).json();
      if (!ex.access_token) return "échange refusé : " + hide(ex.error?.message || "?");
      const acc = await (await fetch(`${G}/me/accounts?` + new URLSearchParams({ fields: "id,access_token", limit: "100", access_token: ex.access_token }))).json();
      const pg = (acc.data || []).find((a) => a.id === env.PAGE_ID);
      if (!pg) return "page Mode.parano introuvable avec ce jeton : " + hide(acc.error?.message || "");
      tok = pg.access_token;
    }
    await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES ('page_token', ?)").bind(JSON.stringify({ src_hash: srcHash, tok, at: now() })).run();
    pageTok = null;
    return "ok";
  } catch (e) { return "erreur : " + hide(e).slice(0, 200); }
}

// ---------- outils ----------
async function graph(env, method, path, body) {
  const v = env.GRAPH_VERSION || "v26.0";
  const u = new URL(`${env.GRAPH_BASE || "https://graph.facebook.com"}/${v}/${path}`);
  const init = { method, headers: { Authorization: `Bearer ${await pageToken(env)}` } };
  if (method === "GET") for (const [k, val] of Object.entries(body || {})) u.searchParams.set(k, val);
  else { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(body || {}); }
  const r = await fetch(u, init);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = data.error || {};
    throw new Error(`Graph ${r.status} ${e.code || ""}/${e.error_subcode || ""}: ${e.message || "?"}`);
  }
  return data;
}

async function hash(id, env) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((env.APP_SECRET || "") + ":" + id));
  return [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function log(env, e) {
  return env.DB.prepare("INSERT INTO events (ts, day, flow_id, media_id, type, user_hash, detail) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(now(), parisDay(), e.flow_id || null, e.media_id || null, e.type, e.user_hash || null, e.detail || null).run();
}

const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const json = (o) => new Response(JSON.stringify(o, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" } });
