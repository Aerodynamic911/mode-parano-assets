// Vérifie flows.json (lancé par le workflow à chaque changement).
import fs from "node:fs";
import { checkConfig } from "./src/logic.js";
// node flows-dm/check.mjs [solauw]
const sub = process.argv[2];
const cfg = JSON.parse(fs.readFileSync(new URL(sub ? `./${sub}/flows.json` : "./flows.json", import.meta.url)));
const errs = checkConfig(cfg);
const jobsDir = new URL("../.github/meta/jobs/", import.meta.url);
if (sub) for (const f of cfg.flows) if ((f.jobs || []).length) errs.push(`flow ${f.id}: pas de jobs pour ${sub} (dépôt privé), utiliser media_ids ou auto_link`);
if (!sub) for (const f of cfg.flows) for (const j of f.jobs || [])
  if (!fs.existsSync(new URL(j, jobsDir))) errs.push(`flow ${f.id}: job ${j} introuvable dans .github/meta/jobs/`);
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log(`flows.json OK : ${cfg.flows.length} flow(s)`);
