#!/usr/bin/env python3
"""Mode Parano (@mode.parano): publish to the Facebook Page and Instagram with the Meta Graph API.

Run by .github/workflows/meta-publish.yml for every job in .github/meta/jobs/*.json
that has no result yet in .github/meta/results/.
Secret (GitHub Actions): META_PUBLISH_TOKEN_MP, app "Channel Publisher". Never print it.
It can be:
  - a long-lived USER token (shared by several brands): at start the tool calls
    GET /me/accounts and takes the access_token of the Mode Parano Page (PAGE_ID);
    that Page token is then used for every Facebook and Instagram call;
  - or, as before, the Page token itself (no /me/accounts on a Page): used as is.
The "check" job shows the Page found, the linked Instagram account, the
permissions and the expiry of the token, never the token.

Facebook schedules natively (10 min to 29 days ahead): the job is sent as soon as
it is seen. Instagram has no scheduling in the API: the job waits until its time;
the workflow runs a few minutes before each posting slot and publishes on time.

Job file (JSON):
{
  "network": "facebook" | "instagram",
  "type": "reel" | "photo" | "carousel" | "check",
  "media_url": "https://...mp4",           reel (public URL)
  "image_urls": ["https://...jpg", ...],   photo (1) / carousel (2-20 on IG, JPEG on IG)
  "caption": "...",                        text of the post (FB: description of the reel / message)
  "title": "...",                          FB reel only, optional
  "publish_at": "2026-12-10T17:00:00Z",    UTC; omit = now
  "fb_state": "DRAFT",                     FB reel only, optional: DRAFT = not visible (test)
  "cover_url": "https://...jpg",           IG reel only, optional
  "thumb_offset": 1500,                    IG reel only, optional (ms)
  "share_to_feed": true,                   IG reel only, default true
  "first_comment": "...",                  IG only, optional comment posted right after
  "account": "en"                          optional: second account (English Instagram); default = FR @mode.parano
}
"""
import json, os, sys, time, pathlib, datetime as dt
import requests

GRAPH = "https://graph.facebook.com/v26.0"
IG_USERNAME = "mode.parano"
PAGE_ID = "1163345373534617"  # Facebook Page "Mode.parano"
# Second account (English Instagram, created 11/12/2026): a job with "account": "en" uses it. The FR account is the default
# and is never touched by "en" jobs. page_id / ig_username of "en" are filled in once the "check" job has found them
# (until then the Page is searched in /me/accounts by an Instagram username containing "parano" that is not the FR one).
ACCOUNTS = {
    "fr": {"page_id": PAGE_ID, "ig_username": IG_USERNAME},
    "en": {"page_id": "1552622031263642", "ig_username": "modeparano.en"},  # IG id 17841452517854984
}
SECRETS = []  # every token value, masked in errors
ROOT = pathlib.Path(os.environ.get("PUBLISH_DIR") or pathlib.Path(__file__).resolve().parent)
JOBS, RESULTS = ROOT / "jobs", ROOT / "results"
IG_LEAD = int(os.environ.get("IG_LEAD_MIN", "45"))  # IG jobs due within this many minutes are handled now
FB_MIN, FB_MAX = 11 * 60, 29 * 86400               # FB scheduling window (seconds ahead)
NOW = lambda: dt.datetime.now(dt.timezone.utc)


class GraphError(RuntimeError):
    pass


def call(method, path, token, **params):
    url = path if path.startswith("http") else f"{GRAPH}/{path}"
    for attempt in range(4):
        r = requests.request(method, url, params={**params, "access_token": token} if method == "GET" else {"access_token": token},
                             data=None if method == "GET" else params, timeout=120)
        try:
            body = r.json()
        except ValueError:
            body = {"raw": r.text[:300]}
        if r.status_code < 400:
            return body
        err = body.get("error", {}) if isinstance(body, dict) else {}
        if r.status_code >= 500 or err.get("is_transient"):
            time.sleep(5 * (attempt + 1)); continue
        msg = f"HTTP {r.status_code} {err.get('type', '')} code {err.get('code', '')}/{err.get('error_subcode', '')}: {err.get('message', body)}"
        for sec in [token, *SECRETS]:
            msg = msg.replace(sec, "***")
        raise GraphError(msg)
    raise GraphError(f"HTTP {r.status_code} after retries")


def hide(value):
    """Mask a token in errors and in the GitHub Actions log."""
    if value and value not in SECRETS:
        SECRETS.append(value)
        if os.environ.get("GITHUB_ACTIONS"):
            print(f"::add-mask::{value}", flush=True)


def _is_target(acc, prof):
    ig = (acc.get("instagram_business_account") or {})
    if prof["page_id"]:
        return acc.get("id") == prof["page_id"]
    uname = (ig.get("username") or "").lower()
    if prof["ig_username"]:
        return uname == prof["ig_username"].lower()
    return "parano" in uname and uname != IG_USERNAME  # EN account not yet pinned


def page_token(secret, account="fr"):
    """Return (page_token, kind). kind = "user" (Page found through /me/accounts) or "page"."""
    prof = ACCOUNTS[account]
    try:
        res = call("GET", "me/accounts", secret, fields="id,name,access_token,instagram_business_account{id,username}", limit=100)
    except GraphError:
        if account != "fr":
            raise
        return secret, "page"  # a Page token has no /me/accounts: keep it as is
    seen, hints = 0, []
    while True:
        for acc in res.get("data", []):
            seen += 1
            if "parano" in (acc.get("name") or "").lower():  # help to debug a missing account: only Mode Parano Pages
                hints.append(f"{acc.get('name')} ({acc.get('id')}): IG={(acc.get('instagram_business_account') or {}).get('username')}")
            if _is_target(acc, prof):
                if not acc.get("access_token"):
                    raise GraphError(f"/me/accounts gives no access_token for the {account} Page (permissions?)")
                hide(acc["access_token"])
                return acc["access_token"], "user"
        nxt = (res.get("paging") or {}).get("next")
        if not nxt:
            break
        res = call("GET", nxt, secret)
    raise GraphError(f"{account} Page not found in /me/accounts of the user token ({seen} Pages seen; Page not granted to the app, or no Instagram account linked to it? Parano Pages: {hints})")


def identity(token, account="fr"):
    prof = ACCOUNTS[account]
    page = call("GET", "me", token, fields="id,name,instagram_business_account{id,username}")
    ig = page.get("instagram_business_account") or {}
    if prof["page_id"] and page.get("id") != prof["page_id"]:
        raise GraphError(f"token page {page.get('name')!r} ({page.get('id')}) is not the expected {account} Page {prof['page_id']}")
    if prof["ig_username"] and ig.get("username") != prof["ig_username"]:
        raise GraphError(f"token page {page.get('name')!r} is not linked to @{prof['ig_username']} (got {ig.get('username')!r})")
    if not ig.get("id"):
        raise GraphError(f"Page {page.get('name')!r} has no Instagram professional account linked")
    prof["found_ig_username"] = ig.get("username")
    return page["id"], page["name"], ig["id"]


def ts(v):
    if not v:
        return "never"
    return dt.datetime.fromtimestamp(int(v), dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def token_info(tok, debug_with):
    """Type, permissions and expiry of a token (debug_token), without the token."""
    try:
        d = call("GET", "debug_token", debug_with, input_token=tok).get("data", {})
    except GraphError as e:
        return {"error": str(e)[:300]}
    return {"type": d.get("type"), "valid": d.get("is_valid"), "app": d.get("application"),
            "scopes": d.get("scopes"), "expires_at": ts(d.get("expires_at")),
            "data_access_expires_at": ts(d.get("data_access_expires_at"))}


def when(job):
    t = job.get("publish_at")
    return dt.datetime.fromisoformat(t.replace("Z", "+00:00")) if t else None


# ---------------- Facebook ----------------
def fb_reel(token, page_id, job, at):
    start = call("POST", f"{page_id}/video_reels", token, upload_phase="start")
    vid = start["video_id"]
    r = requests.post(f"https://rupload.facebook.com/video-upload/v26.0/{vid}", timeout=600,
                      headers={"Authorization": f"OAuth {token}", "file_url": job["media_url"]})
    if r.status_code >= 400 or not r.json().get("success"):
        raise GraphError(f"reel upload failed: HTTP {r.status_code} {r.text[:300]}".replace(token, "***"))
    for _ in range(60):  # wait until Facebook has the file
        st = call("GET", vid, token, fields="status").get("status", {})
        up = (st.get("uploading_phase") or {}).get("status")
        if up == "complete":
            break
        if up == "error" or st.get("video_status") == "error":
            raise GraphError(f"reel upload error: {st}")
        time.sleep(5)
    fin = {"upload_phase": "finish", "video_id": vid, "description": job.get("caption", "")}
    if job.get("title"):
        fin["title"] = job["title"]
    if job.get("fb_state") == "DRAFT":
        fin["video_state"] = "DRAFT"
    elif at:
        fin.update(video_state="SCHEDULED", scheduled_publish_time=str(int(at.timestamp())))
    else:
        fin["video_state"] = "PUBLISHED"
    call("POST", f"{page_id}/video_reels", token, **fin)
    return {"fb_video_id": vid, "url": f"https://www.facebook.com/reel/{vid}", "state": fin["video_state"]}


def fb_photos(token, page_id, job, at):
    ids = []
    for u in job["image_urls"]:
        p = {"url": u, "published": "false"}
        if at:
            p["temporary"] = "true"
        ids.append(call("POST", f"{page_id}/photos", token, **p)["id"])
    feed = {"message": job.get("caption", "")}
    for i, x in enumerate(ids):
        feed[f"attached_media[{i}]"] = json.dumps({"media_fbid": x})
    if at:
        feed.update(published="false", scheduled_publish_time=str(int(at.timestamp())))
    post = call("POST", f"{page_id}/feed", token, **feed)
    return {"fb_post_id": post["id"], "url": f"https://www.facebook.com/{post['id']}", "state": "SCHEDULED" if at else "PUBLISHED"}


# ---------------- Instagram ----------------
def ig_wait(token, cid):
    for _ in range(90):
        s = call("GET", cid, token, fields="status_code,status").get("status_code")
        if s == "FINISHED":
            return
        if s in ("ERROR", "EXPIRED"):
            raise GraphError(f"instagram container {s}: {call('GET', cid, token, fields='status').get('status')}")
        time.sleep(10)
    raise GraphError("instagram container not ready after 15 min")


def ig_already(token, ig_id, job):
    """Guard against double posts: same caption already on the account in the last 12 h."""
    cap = (job.get("caption") or "").strip()
    if not cap:
        return None
    since = NOW() - dt.timedelta(hours=12)
    for m in call("GET", f"{ig_id}/media", token, fields="id,caption,timestamp,permalink", limit=15).get("data", []):
        when_m = dt.datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
        if when_m >= since and (m.get("caption") or "").strip() == cap:
            return {"ig_media_id": m["id"], "state": "ALREADY_PUBLISHED", "url": m.get("permalink"),
                    "published": when_m.strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "note": "same caption already on Instagram: not published again"}
    return None


def ig_publish(token, ig_id, job, at):
    found = ig_already(token, ig_id, job)
    if found:
        return found
    t = job["type"]
    if t == "reel":
        p = {"media_type": "REELS", "video_url": job["media_url"], "caption": job.get("caption", ""),
             "share_to_feed": str(job.get("share_to_feed", True)).lower()}
        if job.get("cover_url"):
            p["cover_url"] = job["cover_url"]
        if job.get("thumb_offset") is not None:
            p["thumb_offset"] = str(job["thumb_offset"])
        cid = call("POST", f"{ig_id}/media", token, **p)["id"]
    elif t == "photo":
        cid = call("POST", f"{ig_id}/media", token, image_url=job["image_urls"][0], caption=job.get("caption", ""))["id"]
    elif t == "carousel":
        kids = [call("POST", f"{ig_id}/media", token, image_url=u, is_carousel_item="true")["id"] for u in job["image_urls"]]
        for k in kids:
            ig_wait(token, k)
        cid = call("POST", f"{ig_id}/media", token, media_type="CAROUSEL", children=",".join(kids), caption=job.get("caption", ""))["id"]
    else:
        raise GraphError(f"unknown type {t}")
    ig_wait(token, cid)
    if at:  # Instagram cannot schedule: wait for the exact time
        delay = (at - NOW()).total_seconds()
        if delay > 0:
            print(f"  waiting {int(delay)} s until {at.isoformat()}", flush=True)
            time.sleep(delay)
    found = ig_already(token, ig_id, job)  # another run may have published it while we waited
    if found:
        return found
    mid = call("POST", f"{ig_id}/media_publish", token, creation_id=cid)["id"]
    out = {"ig_media_id": mid, "state": "PUBLISHED",
           "published": NOW().strftime("%Y-%m-%dT%H:%M:%SZ")}
    try:
        out["url"] = call("GET", mid, token, fields="permalink").get("permalink")
    except GraphError as e:
        out["url_error"] = str(e)
    if job.get("first_comment"):
        try:
            out["first_comment_id"] = call("POST", f"{mid}/comments", token, message=job["first_comment"])["id"]
        except GraphError as e:
            out["first_comment_error"] = str(e)
    return out


# ---------------- driver ----------------
def due(job):
    """True if the job must be handled in this run."""
    at = when(job)
    if job.get("type") == "check" or at is None:
        return True
    ahead = (at - NOW()).total_seconds()
    if job["network"] == "facebook":
        return ahead <= FB_MAX
    return ahead <= IG_LEAD * 60


def run(job_path, token, ident, secret=None, kind=None):
    job = json.loads(job_path.read_text())
    res = {"job": job_path.name, "network": job.get("network"), "type": job.get("type"),
           "publish_at": job.get("publish_at"), "started": NOW().strftime("%Y-%m-%dT%H:%M:%SZ")}
    try:
        if isinstance(ident, Exception):
            raise ident
        page_id, page_name, ig_id = ident
        res["page"], res["instagram"] = page_name, "@" + (ACCOUNTS[job.get("account", "fr")].get("found_ig_username") or IG_USERNAME)
        res["account"] = job.get("account", "fr")
        at = when(job)
        if job["type"] == "check":
            lim = call("GET", f"{ig_id}/content_publishing_limit", token, fields="quota_usage,config")
            res.update(page_id=page_id, ig_user_id=ig_id, ig_quota=lim.get("data"), secret_kind=kind)
            if kind == "user":
                res["user_token"] = token_info(secret, secret)
            res["page_token"] = token_info(token, secret or token)
        elif job["type"] == "fb_cancel":
            # Facebook stop (11/12/2026): delete posts already scheduled at Facebook.
            deleted, failed = [], []
            for pid in job["post_ids"]:
                try:
                    call("DELETE", pid, token)
                    deleted.append(pid)
                except GraphError as e:
                    failed.append({"id": pid, "error": str(e)[:200]})
            res.update(deleted=deleted, failed=failed)
            if failed:
                raise GraphError(f"{len(failed)} deletion(s) failed")
        elif job["network"] == "facebook":
            if at and (at - NOW()).total_seconds() < FB_MIN:
                at = None  # too close (or past): publish now
            res.update(fb_reel(token, page_id, job, at) if job["type"] == "reel" else fb_photos(token, page_id, job, at))
        elif job["network"] == "instagram":
            if at and at < NOW():
                res["late_by_s"] = int((NOW() - at).total_seconds())
                at = None
            res.update(ig_publish(token, ig_id, job, at))
        else:
            raise GraphError(f"unknown network {job.get('network')}")
        res["status"] = "ok"
    except Exception as e:  # noqa: BLE001 - a result file must always be written
        res["status"] = "error"
        res["error"] = str(e)[:1500]
    res["finished"] = NOW().strftime("%Y-%m-%dT%H:%M:%SZ")
    return res


def main():
    RESULTS.mkdir(exist_ok=True)
    todo = []
    for jp in sorted(JOBS.glob("*.json")):
        if (RESULTS / jp.name).exists():
            continue
        job = json.loads(jp.read_text())
        if job.get("via") == "worker":
            continue  # published by the Cloudflare Worker mp-publisher (publisher/), never here
        if due(job):
            todo.append(((job.get("network") == "instagram" and job.get("type") != "check"), when(job) or NOW(), jp.name, jp))
        else:
            print(f"later: {jp.name} ({job.get('publish_at')})")
    if not todo:
        print("nothing due"); return
    secret = os.environ["META_PUBLISH_TOKEN_MP"].strip()
    hide(secret)
    ctx = {}  # one (token, ident, kind) per account, built on first use

    def account_ctx(acct):
        if acct not in ACCOUNTS:
            return secret, ValueError(f"unknown account {acct!r}"), None
        if acct not in ctx:
            token, kind = secret, None
            try:
                token, kind = page_token(secret, acct)
                print(f"[{acct}] token: {'user token -> Page token from /me/accounts' if kind == 'user' else 'Page token'}", flush=True)
                ident = identity(token, acct)
            except Exception as e:  # noqa: BLE001
                ident = e
            ctx[acct] = (token, ident, kind)
        return ctx[acct]

    failed = False
    for *_, jp in sorted(todo):  # Facebook and checks first, then Instagram by time
        print(f"job {jp.name}", flush=True)
        token, ident, kind = account_ctx(json.loads(jp.read_text()).get("account", "fr"))
        res = run(jp, token, ident, secret, kind)
        (RESULTS / jp.name).write_text(json.dumps(res, indent=2, ensure_ascii=False) + "\n")
        print(json.dumps({k: v for k, v in res.items() if k != "error"}, ensure_ascii=False), flush=True)
        if res["status"] != "ok":
            print("ERROR: " + res.get("error", ""), flush=True)
            failed = True
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
