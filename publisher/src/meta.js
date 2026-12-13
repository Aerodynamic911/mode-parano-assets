// Facebook + Instagram (API Graph) : port de .github/meta/publish.py, adapté au minuteur (rien n'attend : l'avancement est gardé en D1).
export const GRAPH = "https://graph.facebook.com/v26.0";
export const PAGE_ID = "1163345373534617";
export const ACCOUNTS = {
  fr: { page_id: PAGE_ID, ig_username: "mode.parano" },
  en: { page_id: "1552622031263642", ig_username: "modeparano.en" },
};
export const FB_MIN = 11 * 60;

export class GraphError extends Error {}

export async function call(method, path, token, params = {}, secrets = []) {
  const url = path.startsWith("http") ? path : `${GRAPH}/${path}`;
  let last = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    let r;
    if (method === "GET") {
      const u = new URL(url);
      for (const [k, v] of Object.entries({ ...params, access_token: token })) u.searchParams.set(k, String(v));
      r = await fetch(u);
    } else {
      const body = new URLSearchParams();
      for (const [k, v] of Object.entries({ ...params, access_token: token })) body.set(k, String(v));
      r = await fetch(url, { method, body });
    }
    let data;
    const text = await r.text();
    try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 300) }; }
    if (r.status < 400) return data;
    const err = (data && data.error) || {};
    last = `HTTP ${r.status}`;
    if (r.status >= 500 || err.is_transient) { await new Promise((ok) => setTimeout(ok, 3000 * (attempt + 1))); continue; }
    let msg = `HTTP ${r.status} ${err.type || ""} code ${err.code || ""}/${err.error_subcode || ""}: ${err.message || JSON.stringify(data)}`;
    for (const s of [token, ...secrets]) if (s) msg = msg.split(s).join("***");
    const e = new GraphError(msg); e.code = err.code; throw e;
  }
  throw new GraphError(`${last} after retries`);
}

const iso = (d) => new Date(d).toISOString().replace(/\.\d+Z$/, "Z");

// Jeton de Page tiré du jeton utilisateur (/me/accounts), gardé 20 min en D1.
export async function pageToken(env, account, force = false) {
  const prof = ACCOUNTS[account];
  if (!prof) throw new GraphError(`compte inconnu ${account}`);
  const secret = (env.META_PUBLISH_TOKEN_MP || "").trim();
  if (!secret) throw new GraphError("secret META_PUBLISH_TOKEN_MP absent du Worker");
  const key = `ptoken:${account}`;
  if (!force) {
    const row = await env.DB.prepare("SELECT v FROM kv WHERE k = ?").bind(key).first();
    if (row) { const c = JSON.parse(row.v); if (Date.now() - c.at < 20 * 60_000) return { token: c.token, kind: c.kind, secret }; }
  }
  let kind = "user", token = null;
  try {
    let res = await call("GET", "me/accounts", secret, { fields: "id,name,access_token,instagram_business_account{id,username}", limit: 100 }, [secret]);
    for (;;) {
      for (const acc of res.data || []) {
        if (acc.id === prof.page_id) { if (!acc.access_token) throw new GraphError("pas de access_token pour la Page"); token = acc.access_token; }
      }
      const nxt = res.paging && res.paging.next;
      if (token || !nxt) break;
      res = await call("GET", nxt, secret, {}, [secret]);
    }
    if (!token) throw new GraphError(`Page ${account} introuvable dans /me/accounts`);
  } catch (e) {
    if (account !== "fr" || token) throw e;
    token = secret; kind = "page";   // jeton de Page direct
  }
  await env.DB.prepare("INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)").bind(key, JSON.stringify({ token, kind, at: Date.now() })).run();
  return { token, kind, secret };
}

export async function identity(token, account) {
  const prof = ACCOUNTS[account];
  const page = await call("GET", "me", token, { fields: "id,name,instagram_business_account{id,username}" });
  const ig = page.instagram_business_account || {};
  if (page.id !== prof.page_id) throw new GraphError(`la Page ${page.name} (${page.id}) n'est pas la Page attendue ${prof.page_id}`);
  if (ig.username !== prof.ig_username) throw new GraphError(`la Page n'est pas liée à @${prof.ig_username} (${ig.username})`);
  return { page_id: page.id, page_name: page.name, ig_id: ig.id };
}

const ts = (v) => (v ? iso(Number(v) * 1000) : "never");
async function tokenInfo(tok, withTok) {
  try {
    const d = (await call("GET", "debug_token", withTok, { input_token: tok })).data || {};
    return { type: d.type, valid: d.is_valid, app: d.application, scopes: d.scopes, expires_at: ts(d.expires_at), data_access_expires_at: ts(d.data_access_expires_at) };
  } catch (e) { return { error: String(e.message).slice(0, 300) }; }
}

// ---------------- Facebook ----------------
async function fbReel(token, pageId, job, at) {
  const start = await call("POST", `${pageId}/video_reels`, token, { upload_phase: "start" });
  const vid = start.video_id;
  const up = await fetch(`https://rupload.facebook.com/video-upload/v26.0/${vid}`, { method: "POST", headers: { Authorization: `OAuth ${token}`, file_url: job.media_url } });
  const upj = await up.json().catch(() => ({}));
  if (!up.ok || !upj.success) throw new GraphError(`envoi du reel refusé : HTTP ${up.status} ${JSON.stringify(upj).slice(0, 300)}`.split(token).join("***"));
  for (let i = 0; i < 60; i++) {
    const st = (await call("GET", vid, token, { fields: "status" })).status || {};
    const phase = (st.uploading_phase || {}).status;
    if (phase === "complete") break;
    if (phase === "error" || st.video_status === "error") throw new GraphError(`erreur d'envoi du reel : ${JSON.stringify(st)}`);
    await new Promise((ok) => setTimeout(ok, 5000));
  }
  const fin = { upload_phase: "finish", video_id: vid, description: job.caption || "" };
  if (job.title) fin.title = job.title;
  if (job.fb_state === "DRAFT") fin.video_state = "DRAFT";
  else if (at) { fin.video_state = "SCHEDULED"; fin.scheduled_publish_time = String(Math.floor(at / 1000)); }
  else fin.video_state = "PUBLISHED";
  await call("POST", `${pageId}/video_reels`, token, fin);
  return { fb_video_id: vid, url: `https://www.facebook.com/reel/${vid}`, state: fin.video_state };
}

async function fbPhotos(token, pageId, job, at) {
  const ids = [];
  for (const u of job.image_urls) {
    const p = { url: u, published: "false" };
    if (at) p.temporary = "true";
    ids.push((await call("POST", `${pageId}/photos`, token, p)).id);
  }
  const feed = { message: job.caption || "" };
  ids.forEach((x, i) => { feed[`attached_media[${i}]`] = JSON.stringify({ media_fbid: x }); });
  if (at) { feed.published = "false"; feed.scheduled_publish_time = String(Math.floor(at / 1000)); }
  const post = await call("POST", `${pageId}/feed`, token, feed);
  return { fb_post_id: post.id, url: `https://www.facebook.com/${post.id}`, state: at ? "SCHEDULED" : "PUBLISHED" };
}

// ---------------- Instagram ----------------
export async function igAlready(token, igId, job) {
  const cap = (job.caption || "").trim();
  if (!cap) return null;
  const since = Date.now() - 12 * 3600_000;
  const res = await call("GET", `${igId}/media`, token, { fields: "id,caption,timestamp,permalink", limit: 15 });
  for (const m of res.data || []) {
    const t = new Date(m.timestamp.replace(/([+-]\d\d)(\d\d)$/, "$1:$2")).getTime();
    if (t >= since && (m.caption || "").trim() === cap)
      return { ig_media_id: m.id, state: "ALREADY_PUBLISHED", url: m.permalink, published: iso(t), note: "même légende déjà sur Instagram : pas republié" };
  }
  return null;
}

// Prépare les « conteneurs » Instagram. Appelé à chaque minute jusqu'à ce que data.ready soit vrai.
export async function igPrepare(token, igId, job, data) {
  const t = job.type;
  const status = async (id) => {
    const s = await call("GET", id, token, { fields: "status_code,status" });
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new GraphError(`conteneur Instagram ${s.status_code} : ${s.status}`);
    return s.status_code === "FINISHED";
  };
  if (!data.cid && t === "carousel") {
    if (!data.kids) {   // une par une, comme l'ancien outil (13/12 : l'envoi en parallèle a eu l'erreur Meta 2207032)
      const kids = [];
      for (const u of job.image_urls) kids.push((await call("POST", `${igId}/media`, token, { image_url: u, is_carousel_item: "true" })).id);
      data.kids = kids;
    }
    const done = await Promise.all(data.kids.map(status));
    if (!done.every(Boolean)) return data;
    data.cid = (await call("POST", `${igId}/media`, token, { media_type: "CAROUSEL", children: data.kids.join(","), caption: job.caption || "" })).id;
  } else if (!data.cid) {
    if (t === "reel") {
      const p = { media_type: "REELS", video_url: job.media_url, caption: job.caption || "", share_to_feed: String(job.share_to_feed ?? true).toLowerCase() };
      if (job.cover_url) p.cover_url = job.cover_url;
      if (job.thumb_offset != null) p.thumb_offset = String(job.thumb_offset);
      data.cid = (await call("POST", `${igId}/media`, token, p)).id;
    } else if (t === "photo") {
      data.cid = (await call("POST", `${igId}/media`, token, { image_url: job.image_urls[0], caption: job.caption || "" })).id;
    } else throw new GraphError(`type inconnu ${t}`);
  }
  if (await status(data.cid)) data.ready = true;
  return data;
}

export async function igPublish(token, igId, job, data) {
  const found = await igAlready(token, igId, job);
  if (found) return found;
  const mid = (await call("POST", `${igId}/media_publish`, token, { creation_id: data.cid })).id;
  const out = { ig_media_id: mid, state: "PUBLISHED", published: iso(Date.now()) };
  try { out.url = (await call("GET", mid, token, { fields: "permalink" })).permalink; } catch (e) { out.url_error = String(e.message); }
  if (job.first_comment) {
    try { out.first_comment_id = (await call("POST", `${mid}/comments`, token, { message: job.first_comment })).id; }
    catch (e) { out.first_comment_error = String(e.message); }
  }
  return out;
}

// Jobs « check », « fb_cancel » et Facebook : exécutés d'un coup.
export async function runOnce(env, job, at) {
  const account = job.account || "fr";
  const { token, kind, secret } = await pageToken(env, account);
  const id = await identity(token, account);
  const res = { page: id.page_name, instagram: "@" + ACCOUNTS[account].ig_username, account };
  if (job.type === "check") {
    const lim = await call("GET", `${id.ig_id}/content_publishing_limit`, token, { fields: "quota_usage,config" });
    Object.assign(res, { page_id: id.page_id, ig_user_id: id.ig_id, ig_quota: lim.data, secret_kind: kind });
    if (kind === "user") res.user_token = await tokenInfo(secret, secret);
    res.page_token = await tokenInfo(token, secret);
  } else if (job.type === "fb_cancel") {
    const deleted = [], failed = [];
    for (const pid of job.post_ids) { try { await call("DELETE", pid, token); deleted.push(pid); } catch (e) { failed.push({ id: pid, error: String(e.message).slice(0, 200) }); } }
    Object.assign(res, { deleted, failed });
    if (failed.length) throw new GraphError(`${failed.length} suppression(s) en échec`);
  } else if (job.network === "facebook") {
    let when = at;
    if (when && (when - Date.now()) / 1000 < FB_MIN) when = null;
    Object.assign(res, job.type === "reel" ? await fbReel(token, id.page_id, job, when) : await fbPhotos(token, id.page_id, job, when));
  } else throw new GraphError(`réseau inconnu ${job.network}`);
  return res;
}
