// Fonctions pures (testées par test/logic.test.mjs)

export function norm(s) {
  return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
}

// Le mot-clé doit être un mot entier du commentaire (« box ! » oui, « boxe » non).
export function matches(text, keyword) {
  const t = " " + norm(text).replace(/[^A-Z0-9]+/g, " ") + " ";
  const k = norm(keyword).replace(/[^A-Z0-9]+/g, " ").trim();
  return k.length > 0 && t.includes(" " + k + " ");
}

// Le flow qui répond à ce commentaire sous ce post, ou null.
// Règle de Julien : un mot-clé ne marche que sous SON post (routes media_id -> flow).
export function pickFlow(flows, route, text) {
  if (!route) return null;
  const f = flows.find((x) => x.id === route.flow_id);
  if (!f || !f.active) return null;
  return [f.keyword, ...(f.keywords || [])].some((k) => k && matches(text, k)) ? f : null;
}

// "test" = seulement les comptes testeurs ; true = tout le monde.
export function allowed(flow, username, testUsers) {
  if (flow.active === true) return true;
  if (flow.active === "test") return (testUsers || []).map((u) => u.toLowerCase()).includes((username || "").toLowerCase());
  return false;
}

export function parisDay(d = new Date()) {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function pick(list, seed) {
  if (!list || !list.length) return null;
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

// {username} -> @pseudo ; sans pseudo connu, la mention disparaît proprement.
export function fillReply(text, username) {
  const u = String(username || "").replace(/[^A-Za-z0-9._]/g, "");
  return u ? text.replaceAll("{username}", "@" + u) : text.replace(/\{username\}[\s,:!]*/g, "").replace(/^\s+/, "");
}

// Flows ouverts sans post relié : on relie le premier post publié après active_since dont la légende
// contient « Commente MOT-CLÉ » (accents et casse ignorés). routes = [{media_id, flow_id}] déjà en base.
// Renvoie [[media_id, flow_id], ...].
export function autoLinks(flows, medias, routes) {
  const out = [];
  const takenMedia = new Set(routes.map((r) => r.media_id));
  const linkedFlows = new Set(routes.map((r) => r.flow_id));
  // auto_link "all" : le flow se relie à TOUS les posts « Comment(e) MOT » publiés après active_since.
  const waiting = flows.filter((f) => f.active && f.active_since &&
    (f.auto_link === "all" || (!(f.media_ids || []).length && !(f.jobs || []).length && !linkedFlows.has(f.id))));
  const sorted = [...medias].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  for (const f of waiting) {
    const since = Date.parse(f.active_since);
    const kws = [f.keyword, ...(f.keywords || [])].filter(Boolean).map((k) => norm(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const re = new RegExp(`COMMENT\\w*\\W{0,4}(${kws.join("|")})(?![A-Z0-9])`);
    for (const m of sorted) {
      if (takenMedia.has(m.id) || Date.parse(m.timestamp) < since) continue;
      if (re.test(norm(m.caption || ""))) { out.push([m.id, f.id]); takenMedia.add(m.id); if (f.auto_link !== "all") break; }
    }
  }
  return out;
}

// Vérifie que flows.json est utilisable ; renvoie la liste des problèmes.
export function checkConfig(cfg) {
  const errs = [];
  const ids = new Set();
  const media = new Map();
  for (const f of cfg.flows || []) {
    const where = `flow ${f.id || "?"}`;
    if (!f.id) errs.push(`${where}: id manquant`);
    if (ids.has(f.id)) errs.push(`${where}: id en double`);
    ids.add(f.id);
    if (!f.keyword) errs.push(`${where}: keyword manquant`);
    if (f.auto_link !== undefined && f.auto_link !== "all") errs.push(`${where}: auto_link doit valoir "all" ou être absent`);
    if (![true, false, "test"].includes(f.active)) errs.push(`${where}: active doit être true, false ou "test"`);
    if (!f.dm1 || f.dm1.length > 1000) errs.push(`${where}: dm1 vide ou plus de 1000 caractères`);
    if (!f.dm2 || f.dm2.length > 640) errs.push(`${where}: dm2 vide ou plus de 640 caractères`);
    if (!/^https:\/\//.test(f.url || "")) errs.push(`${where}: url https manquante`);
    if (/\d+[,.]?\d*\s?(€|eur)/i.test((f.dm1 || "") + (f.dm2 || ""))) errs.push(`${where}: pas de prix dans les DM`);
    const posts = (f.jobs || []).length + (f.media_ids || []).length;
    // Ouvert sans post relié : reliage automatique au post « Commente MOT-CLÉ » publié après active_since.
    if (f.active === true && !f.active_since) errs.push(`${where}: active_since (date d'ouverture) manquant`);
    if (f.active === true && /A_COMPLETER/.test(f.url || "")) errs.push(`${where}: lien à compléter avant d'ouvrir le flow`);
    if (/https?:\/\//.test(f.dm1 || "")) errs.push(`${where}: pas de lien dans dm1 (il passe par le bouton)`);
    if (/https?:\/\//.test(f.dm1_direct || "")) errs.push(`${where}: pas de lien dans dm1_direct (il passe par le bouton)`);
    if ([...(f.dm1_direct || "")].length > 640) errs.push(`${where}: dm1_direct de plus de 640 caractères`);
    for (const r of f.public_replies || []) if ([...r].length > 300) errs.push(`${where}: réponse publique trop longue`);
    for (const m of f.media_ids || []) {
      if (media.has(m)) errs.push(`${where}: post ${m} déjà relié au flow ${media.get(m)}`);
      media.set(m, f.id);
    }
    const bt = f.button_title || cfg.defaults?.button_title || "";
    const lb = f.link_button || cfg.defaults?.link_button || "";
    if ([...bt].length > 20 || [...lb].length > 20) errs.push(`${where}: titre de bouton de plus de 20 caractères`);
  }
  return errs;
}
