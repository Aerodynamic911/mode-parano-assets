// Range les jobs (JSON) dans le Worker : publisher/src/jobs.generated.js.
// Sources : .github/meta/jobs (Instagram/Facebook), .github/publish/jobs (YouTube). Seuls les jobs "via": "worker" sont publiés par le Worker.
// node publisher/build.mjs         -> écrit le fichier
// node publisher/build.mjs --check -> échoue s'il n'est pas à jour
import fs from "node:fs";
const root = new URL("../", import.meta.url);
const read = (dir, kind) => {
  const d = new URL(dir, root);
  return fs.readdirSync(d).filter((f) => f.endsWith(".json")).sort().map((f) => {
    const job = JSON.parse(fs.readFileSync(new URL(f, d)));
    return { name: f, kind, job };
  }).filter((x) => x.job.via === "worker");
};
const jobs = [...read(".github/meta/jobs/", "meta"), ...read(".github/publish/jobs/", "youtube")];
const out = "// Généré par publisher/build.mjs : ne pas modifier à la main.\nexport const JOBS = " + JSON.stringify(jobs, null, 1) + ";\n";
const target = new URL("./publisher/src/jobs.generated.js", root);
if (process.argv.includes("--check")) {
  if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== out) { console.error("jobs.generated.js n'est pas à jour : lance node publisher/build.mjs"); process.exit(1); }
  console.log("jobs.generated.js à jour");
} else { fs.writeFileSync(target, out); console.log(`${jobs.length} job(s) pour le Worker`); }
