-- Publisher MP : base D1
CREATE TABLE IF NOT EXISTS state (   -- avancement d'un job (un job = une ligne, créée par un seul minuteur gagnant)
  job TEXT PRIMARY KEY,
  phase TEXT NOT NULL,               -- preparing | prepared | publishing | running
  data TEXT,
  updated TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS results ( -- résultat final (même contenu que .github/*/results/<job>.json)
  job TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  body TEXT NOT NULL,
  finished TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
