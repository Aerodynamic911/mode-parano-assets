-- Flows DM Instagram (Mode Parano) : base D1
CREATE TABLE IF NOT EXISTS routes (      -- post Instagram -> flow
  media_id TEXT PRIMARY KEY,
  flow_id  TEXT NOT NULL,
  source   TEXT,                         -- nom du job API ou "manuel"
  updated  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (      -- compteurs (aucun nom, id du compte haché)
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  ts      TEXT NOT NULL,
  day     TEXT NOT NULL,                 -- AAAA-MM-JJ (Paris)
  flow_id TEXT,
  media_id TEXT,
  type    TEXT NOT NULL,                 -- comment | dm_sent | dm_error | button | link_sent | click | public_reply | skipped
  user_hash TEXT,
  detail  TEXT
);
CREATE INDEX IF NOT EXISTS events_flow_day ON events(flow_id, day, type);
CREATE TABLE IF NOT EXISTS seen (        -- commentaires déjà traités
  comment_id TEXT PRIMARY KEY,
  ts TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sent (        -- 1 DM par personne et par flow
  flow_id TEXT NOT NULL,
  user_hash TEXT NOT NULL,
  ts TEXT NOT NULL,
  PRIMARY KEY (flow_id, user_hash)
);
CREATE TABLE IF NOT EXISTS kv (          -- dernière copie de flows.json, horodatages
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS queue (       -- envois différés (délai « humain » aléatoire)
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  due  TEXT NOT NULL,                    -- heure ISO à partir de laquelle envoyer
  kind TEXT NOT NULL,                    -- dm1 | public
  data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS queue_due ON queue(due);
