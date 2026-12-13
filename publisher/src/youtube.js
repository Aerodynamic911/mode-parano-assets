// YouTube Data API v3 : port de .github/publish/upload.py (envoi en flux, sans fichier temporaire).
const API = "https://www.googleapis.com/youtube/v3";
const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";
export const CHANNEL_ID = "UCFQ5CVKrsTQrYqUDiO40bMQ"; // @mode.parano

export async function accessToken(env) {
  for (const k of ["YT_UPLOAD_CLIENT_ID", "YT_UPLOAD_CLIENT_SECRET", "YT_UPLOAD_REFRESH_TOKEN"])
    if (!env[k]) throw new Error(`secret ${k} absent du Worker`);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({
    client_id: env.YT_UPLOAD_CLIENT_ID, client_secret: env.YT_UPLOAD_CLIENT_SECRET, refresh_token: env.YT_UPLOAD_REFRESH_TOKEN, grant_type: "refresh_token" }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`jeton refusé : HTTP ${r.status} ${j.error || ""} ${j.error_description || ""}`);
  return j.access_token;
}

async function checkChannel(h) {
  const r = await fetch(`${API}/channels?part=id,snippet&mine=true`, { headers: h });
  if (!r.ok) throw new Error(`channels : HTTP ${r.status}`);
  const items = (await r.json()).items || [];
  if (!items.some((i) => i.id === CHANNEL_ID)) throw new Error(`le jeton n'est pas celui de @mode.parano : ${items.map((i) => i.id)}`);
  return items[0].snippet.title;
}

function checkPublishAt(job, now) {
  if (!job.publish_at) return;
  const t = new Date(job.publish_at);
  if (!/(Z|[+-]\d\d:?\d\d)$/.test(job.publish_at)) throw new Error(`publish_at ${job.publish_at} sans fuseau (mets ...Z, UTC)`);
  if (t.getTime() < now + 10 * 60_000) throw new Error(`publish_at ${job.publish_at} est passé ou trop proche (moins de 10 min) : rien envoyé`);
}

async function stream(url, extra = {}) {
  const src = await fetch(url);
  if (!src.ok) throw new Error(`téléchargement ${url} : HTTP ${src.status}`);
  const len = Number(src.headers.get("content-length"));
  if (!len) throw new Error(`taille inconnue pour ${url}`);
  return { src, len };
}

async function upload(h, job) {
  const status = { selfDeclaredMadeForKids: false, containsSyntheticMedia: false, embeddable: true, license: "youtube", publicStatsViewable: true };
  if (job.publish_at) Object.assign(status, { privacyStatus: "private", publishAt: job.publish_at });
  else status.privacyStatus = job.privacy || "public";
  const lang = job.language || "fr";
  const body = { snippet: { title: job.title, description: job.description || "", tags: job.tags || [], categoryId: String(job.category_id || "27"), defaultLanguage: lang, defaultAudioLanguage: lang }, status };
  const { src, len } = await stream(job.media_url);
  const params = new URLSearchParams({ uploadType: "resumable", part: "snippet,status", notifySubscribers: String(job.notify_subscribers ?? true) });
  const init = await fetch(`${UPLOAD}/videos?${params}`, { method: "POST", headers: { ...h, "Content-Type": "application/json", "X-Upload-Content-Length": String(len), "X-Upload-Content-Type": "video/*" }, body: JSON.stringify(body) });
  if (init.status !== 200) throw new Error(`début d'envoi refusé : HTTP ${init.status} ${(await init.text()).slice(0, 500)}`);
  const loc = init.headers.get("Location");
  const fls = new FixedLengthStream(len);
  const pipe = src.body.pipeTo(fls.writable);
  const put = await fetch(loc, { method: "PUT", headers: { ...h, "Content-Length": String(len), "Content-Type": "video/*" }, body: fls.readable });
  await pipe.catch(() => {});
  if (put.status !== 200 && put.status !== 201) throw new Error(`envoi refusé : HTTP ${put.status} ${(await put.text()).slice(0, 500)}`);
  return { out: await put.json(), len };
}

async function updateExisting(h, job) {
  const vid = job.update_video_id;
  const r = await fetch(`${API}/videos?part=snippet,status&id=${vid}`, { headers: h });
  const items = (await r.json()).items || [];
  if (!items.length) throw new Error(`vidéo ${vid} introuvable sur la chaîne`);
  const { snippet: snip, status: st } = items[0];
  for (const k of ["title", "description", "tags"]) if (k in job) snip[k] = job[k];
  if (job.publish_at) { st.privacyStatus = "private"; st.publishAt = job.publish_at; }
  else if (job.privacy) { st.privacyStatus = job.privacy; delete st.publishAt; }
  const pick = (o, ks) => Object.fromEntries(ks.filter((k) => k in o).map((k) => [k, o[k]]));
  const put = await fetch(`${API}/videos?part=snippet,status`, { method: "PUT", headers: { ...h, "Content-Type": "application/json" }, body: JSON.stringify({ id: vid,
    snippet: pick(snip, ["title", "description", "tags", "categoryId", "defaultLanguage", "defaultAudioLanguage"]),
    status: pick(st, ["privacyStatus", "publishAt", "selfDeclaredMadeForKids", "containsSyntheticMedia", "embeddable", "license", "publicStatsViewable"]) }) });
  if (put.status !== 200) throw new Error(`modification refusée : HTTP ${put.status} ${(await put.text()).slice(0, 500)}`);
  const out = await put.json();
  return { video_id: vid, url: `https://youtu.be/${vid}`, privacy: out.status.privacyStatus, publish_at: out.status.publishAt };
}

async function setThumbnail(h, vid, url) {
  const src = await fetch(url);
  if (!src.ok) return `miniature : téléchargement HTTP ${src.status}`;
  const bytes = await src.arrayBuffer();
  const type = /\.png(\?|$)/i.test(url) ? "image/png" : "image/jpeg";
  const r = await fetch(`${UPLOAD}/thumbnails/set?videoId=${vid}&uploadType=media`, { method: "POST", headers: { ...h, "Content-Type": type }, body: bytes });
  return r.status === 200 ? "ok" : `miniature refusée : HTTP ${r.status} ${(await r.text()).slice(0, 300)}`;
}

async function addToPlaylist(h, vid, pl) {
  const r = await fetch(`${API}/playlistItems?part=snippet`, { method: "POST", headers: { ...h, "Content-Type": "application/json" },
    body: JSON.stringify({ snippet: { playlistId: pl, resourceId: { kind: "youtube#video", videoId: vid } } }) });
  return r.status === 200 ? "ok" : `playlist refusée : HTTP ${r.status} ${(await r.text()).slice(0, 300)}`;
}

export async function runYoutube(env, job) {
  const res = {};
  checkPublishAt(job, Date.now());
  const h = { Authorization: `Bearer ${await accessToken(env)}` };
  res.channel = await checkChannel(h);
  if (job.check_only) return res;
  if (job.update_video_id) return Object.assign(res, await updateExisting(h, job));
  const { out, len } = await upload(h, job);
  const vid = out.id;
  Object.assign(res, { bytes: len, video_id: vid, url: `https://youtu.be/${vid}`, privacy: out.status.privacyStatus, publish_at: out.status.publishAt, upload_status: out.status.uploadStatus });
  if (job.thumbnail_url) res.thumbnail = await setThumbnail(h, vid, job.thumbnail_url);
  if (job.playlist_id) res.playlist = await addToPlaylist(h, vid, job.playlist_id);
  return res;
}
