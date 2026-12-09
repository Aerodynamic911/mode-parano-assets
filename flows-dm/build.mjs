// Assemble flows.json à partir de flows/_reglages.json + flows/NN-sujet.json (un fichier par flow).
// node flows-dm/build.mjs          -> écrit flows.json
// node flows-dm/build.mjs --check  -> échoue si flows.json n'est pas à jour
import fs from "node:fs";
const dir = new URL("./flows/", import.meta.url);
const base = JSON.parse(fs.readFileSync(new URL("_reglages.json", dir)));
const files = fs.readdirSync(dir).filter((f) => /^\d+[a-z]?-.+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b) || a.localeCompare(b));
const flows = files.map((f) => ({ ...JSON.parse(fs.readFileSync(new URL(f, dir))), fichier: f }));
const out = JSON.stringify({ ...base, flows }, null, 2) + "\n";
const target = new URL("./flows.json", import.meta.url);
if (process.argv.includes("--check")) {
  if (fs.readFileSync(target, "utf8") !== out) { console.error("flows.json n'est pas à jour : lance node flows-dm/build.mjs"); process.exit(1); }
  console.log("flows.json à jour");
} else { fs.writeFileSync(target, out); console.log(`flows.json : ${flows.length} flow(s)`); }
