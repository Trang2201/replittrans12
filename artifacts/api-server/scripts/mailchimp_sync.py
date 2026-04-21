import os
import sys
import json
import hashlib
import psycopg2
import mailchimp_marketing as MailchimpMarketing
from mailchimp_marketing.api_client import ApiClientError

DATABASE_URL = os.environ.get("DATABASE_URL")
MAILCHIMP_API_KEY = os.environ.get("MAILCHIMP_API_KEY")

if not DATABASE_URL or not MAILCHIMP_API_KEY:
    print(json.dumps({"error": "Missing DATABASE_URL or MAILCHIMP_API_KEY"}))
    sys.exit(1)


def get_mailchimp_client():
    server = MAILCHIMP_API_KEY.split("-")[-1]
    client = MailchimpMarketing.Client()
    client.set_config({"api_key": MAILCHIMP_API_KEY, "server": server})
    return client


def get_or_create_audience(client, name: str) -> str:
    lists = client.lists.get_all_lists()
    for lst in lists.get("lists", []):
        if lst["name"] == name:
            return lst["id"]
    created = client.lists.create_list({
        "name": name,
        "contact": {
            "company": "MotoRent", "address1": "Việt Nam",
            "city": "TP.HCM", "state": "", "zip": "", "country": "VN",
        },
        "permission_reminder": "Bạn đăng ký nhận thông báo từ MotoRent.",
        "email_type_option": False,
        "campaign_defaults": {
            "from_name": "MotoRent", "from_email": "noreply@motorent.vn",
            "subject": "", "language": "vi",
        },
    })
    return created["id"]


def get_or_create_tag(client, list_id: str, tag_name: str) -> int:
    segments = client.lists.list_segments(list_id, type="static", count=50)
    for seg in segments.get("segments", []):
        if seg["name"] == tag_name:
            return seg["id"]
    created = client.lists.create_segment(list_id, {"name": tag_name, "static_segment": []})
    return created["id"]


def subscriber_hash(email: str) -> str:
    return hashlib.md5(email.lower().encode()).hexdigest()


def sync_segment(segment_id: int, segment_name: str, audience_name: str):
    conn = psycopg2.connect(DATABASE_URL)
    cur = conn.cursor()

    cur.execute(
        'SELECT k.ten, k.email, k.sdt, k.quoc_tich FROM "KhachHang" k WHERE k.id_phankhuc = %s',
        (segment_id,),
    )
    customers = cur.fetchall()
    cur.close()
    conn.close()

    customers_with_email = [c for c in customers if c[1] and c[1].strip()]
    if not customers_with_email:
        print(json.dumps({
            "success": True,
            "synced": 0,
            "skipped": len(customers),
            "audience": audience_name,
            "tag": segment_name,
            "mailchimp_url": f"https://mailchimp.com",
            "message": "Không có khách nào có email trong phân khúc này",
        }))
        return

    client = get_mailchimp_client()
    list_id = get_or_create_audience(client, audience_name)
    tag_id = get_or_create_tag(client, list_id, segment_name)

    members = []
    for ten, email, sdt, quoc_tich in customers_with_email:
        name_parts = ten.strip().split(" ") if ten else [""]
        fname = " ".join(name_parts[:-1]) if len(name_parts) > 1 else ""
        lname = name_parts[-1] if name_parts else ten
        members.append({
            "email_address": email.strip(),
            "status_if_new": "subscribed",
            "status": "subscribed",
            "merge_fields": {
                "FNAME": fname,
                "LNAME": lname,
                "PHONE": sdt or "",
            },
            "tags": [segment_name],
        })

    batch_response = client.lists.batch_list_members(list_id, {
        "members": members,
        "update_existing": True,
    })

    tag_emails = [m["email_address"] for m in members]
    if tag_emails:
        client.lists.update_segment(list_id, tag_id, {
            "name": segment_name,
            "static_segment": tag_emails,
        })

    new_count = len(batch_response.get("new_members", []))
    updated_count = len(batch_response.get("updated_members", []))
    error_count = len(batch_response.get("errors", []))
    server = MAILCHIMP_API_KEY.split("-")[-1]

    print(json.dumps({
        "success": True,
        "synced": new_count + updated_count,
        "new": new_count,
        "updated": updated_count,
        "errors": error_count,
        "skipped_no_email": len(customers) - len(customers_with_email),
        "audience": audience_name,
        "list_id": list_id,
        "tag": segment_name,
        "mailchimp_url": f"https://{server}.admin.mailchimp.com/lists/",
    }))


def main():
    data = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    segment_id = data.get("segment_id")
    segment_name = data.get("segment_name", "Phân khúc")
    audience_name = data.get("audience_name", "MotoRent")

    if not segment_id:
        print(json.dumps({"error": "Missing segment_id"}))
        sys.exit(1)

    sync_segment(int(segment_id), segment_name, audience_name)


if __name__ == "__main__":
    try:
        main()
    except ApiClientError as e:
        print(json.dumps({"error": f"Mailchimp API error: {e.text}"}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
