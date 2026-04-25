#!/usr/bin/env python3
"""
mailchimp_sync.py — Sync a MotoRent segment to Mailchimp via raw HTTP (no SDK needed).

Usage:
    python3 mailchimp_sync.py '<json_payload>'

Payload:
    { "segment_id": 1, "segment_name": "VIP", "audience_name": "MotoRent" }

Required env vars:
    MAILCHIMP_API_KEY      e.g. abc123-us7
    MAILCHIMP_SERVER       e.g. us7
    MAILCHIMP_AUDIENCE_ID  e.g. ad816677ae
    DATABASE_URL
"""

import sys, os, json, urllib.request, urllib.error, base64, hashlib, psycopg2, psycopg2.extras

def mc_request(base_url, headers, method, path, body=None):
    url  = base_url + path
    data = json.dumps(body).encode() if body else None
    req  = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
            return json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode()
        raise RuntimeError(f"Mailchimp {method} {path} → {e.code}: {err_body}")

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing payload argument"})); sys.exit(1)

    try:
        payload = json.loads(sys.argv[1])
    except json.JSONDecodeError as e:
        print(json.dumps({"error": f"Invalid JSON: {e}"})); sys.exit(1)

    api_key  = os.environ.get("MAILCHIMP_API_KEY", "")
    server   = os.environ.get("MAILCHIMP_SERVER", "")
    list_id  = os.environ.get("MAILCHIMP_AUDIENCE_ID", "")
    db_url   = os.environ.get("DATABASE_URL", "")

    if not api_key or not server or not list_id:
        print(json.dumps({"error": "Missing MAILCHIMP_API_KEY / MAILCHIMP_SERVER / MAILCHIMP_AUDIENCE_ID"}))
        sys.exit(1)

    segment_id   = payload.get("segment_id")
    segment_name = payload.get("segment_name", f"Segment {segment_id}")
    tag_name     = f"Segment: {segment_name}"

    # ── Fetch customers in this segment ──────────────────────────────────
    try:
        conn = psycopg2.connect(db_url)
        cur  = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)
        # Try PhanKhucHienTai first; fall back to KhachHang.id_phankhuc
        cur.execute("""
            SELECT kh.ten, kh.email, kh.sdt
            FROM   "KhachHang" kh
            JOIN   "PhanKhucHienTai" pkht ON pkht.id_khach = kh.id_khach
            WHERE  pkht.id_phankhuc = %s
        """, (segment_id,))
        rows = cur.fetchall()
        if not rows:
            cur.execute("""
                SELECT ten, email, sdt FROM "KhachHang"
                WHERE id_phankhuc = %s
            """, (segment_id,))
            rows = cur.fetchall()
        cur.close(); conn.close()
    except Exception as e:
        print(json.dumps({"error": f"DB error: {e}"})); sys.exit(1)

    members_with_email = [r for r in rows if r["email"]]
    skipped_no_email   = len(rows) - len(members_with_email)

    # ── Mailchimp setup ───────────────────────────────────────────────────
    base_url = f"https://{server}.api.mailchimp.com/3.0"
    auth_b64 = base64.b64encode(f"anystring:{api_key}".encode()).decode()
    headers  = {"Authorization": f"Basic {auth_b64}", "Content-Type": "application/json"}

    # ── Upsert each member + apply tag ───────────────────────────────────
    synced = 0
    for row in members_with_email:
        email      = row["email"].lower().strip()
        email_hash = hashlib.md5(email.encode()).hexdigest()
        parts      = (row["ten"] or "").split(" ", 1)
        fname      = parts[-1] if len(parts) > 1 else parts[0]
        lname      = parts[0]  if len(parts) > 1 else ""

        mc_request(base_url, headers, "PUT",
            f"/lists/{list_id}/members/{email_hash}", {
                "email_address": email,
                "status_if_new": "subscribed",
                "merge_fields": {"FNAME": fname, "LNAME": lname},
            })

        mc_request(base_url, headers, "POST",
            f"/lists/{list_id}/members/{email_hash}/tags", {
                "tags": [{"name": tag_name, "status": "active"}]
            })
        synced += 1

    mailchimp_url = f"https://{server}.admin.mailchimp.com/lists/members/?id={list_id}"
    print(json.dumps({
        "synced": synced,
        "skipped_no_email": skipped_no_email,
        "tag": tag_name,
        "mailchimp_url": mailchimp_url,
    }))

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(json.dumps({"error": str(e)})); sys.exit(1)
