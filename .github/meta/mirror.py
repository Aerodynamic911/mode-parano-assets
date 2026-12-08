#!/usr/bin/env python3
"""Copy the media of pending jobs into the repo (meta-api/...), so posts never depend on
Metricool files. Each job may list "source_media": [[source_url, repo_path], ...].
Run from the repo root by meta-publish.yml before publish.py."""
import json, pathlib, sys
import requests

ROOT = pathlib.Path(".github/meta")
added = 0
for folder in ("jobs", "staging"):
    for jp in sorted((ROOT / folder).glob("*.json")):
        if (ROOT / "results" / jp.name).exists():
            continue
        for src, dst in json.loads(jp.read_text()).get("source_media", []):
            d = pathlib.Path(dst)
            if d.exists() or not dst.startswith("meta-api/"):
                continue
            r = requests.get(src, timeout=300)
            if r.status_code != 200 or not r.content:
                print(f"ERROR {jp.name}: {src} -> HTTP {r.status_code}"); sys.exit(1)
            d.parent.mkdir(parents=True, exist_ok=True)
            d.write_bytes(r.content); added += 1
print(f"mirrored {added} file(s)")
