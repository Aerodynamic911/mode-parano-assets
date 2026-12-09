// Assemble flows.json à partir de flows/_reglages.json + flows/NN-sujet.json (un fichier par flow).
// node flows-dm/build.mjs          -> écrit flows.json
// node flows-dm/build.mjs --check  -> échoue si flows.json n'est pas à jour
// node flows-dm/build.mjs solauw   -> même chose pour flows-dm/solauw/ (Worker ss-flows-dm)
import fs from "node:fs";
const sub = process.argv.slice(2).find((a) => !a.startsWith("--"));
const root = new URL(sub ? `./${sub}/` : "./", import.meta.url);
const dir = new URL("./flows/", root);
const base = JSON.parse(fs.readFileSync(new URL("_reglages.json", dir)));
const files = fs.readdirSync(dir).filter((f) => /^\d+[a-z]?-.+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b));
const flows = files.map((f) => ({ ...JSON.parse(fs.readFileSync(new URL(f, dir))), fichier: f }));
const out = JSON.stringify({ ...base, flows }, null, 2) + "\n";
const target = new URL("./flows.json", root);
if (process.argv.includes("--check")) {
  if (fs.readFileSync(target, "utf8") !== out) { console.error("flows.json n'est pas à jour : lance node flows-dm/build.mjs" + (sub ? " " + sub : "")); process.exit(1); }
  console.log("flows.json à jour");
} else { fs.writeFileSync(target, out); console.log(`flows.json : ${flows.length} flow(s)`); }
