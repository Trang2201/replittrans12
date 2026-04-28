import os
import sys
import json
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
import psycopg2
from psycopg2.extras import execute_values

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    print(json.dumps({"error": "DATABASE_URL not set"}))
    sys.exit(1)

conn = psycopg2.connect(DATABASE_URL)
cur = conn.cursor()

DEFAULT_SEGMENTS = [
    ("VIP",       "Khách hàng VIP giá trị cao nhất: thuê gần đây, tần suất cao, chi tiêu lớn. Cần ưu tiên chăm sóc và giữ chân."),
    ("Loyal",     "Khách hàng trung thành: tần suất thuê cao, quay lại thường xuyên. Tiềm năng phát triển thành VIP."),
    ("At Risk",   "Khách hàng có nguy cơ rời bỏ: từng thuê thường xuyên nhưng đã lâu không quay lại. Cần tái kích hoạt."),
    ("Low Value", "Khách hàng giá trị thấp: tần suất thấp, ít tương tác. Cần nuôi dưỡng thêm để tăng gắn bó."),
]

_SEG_VIP   = "VIP"
_SEG_LOYAL = "Loyal"
_SEG_RISK  = "At Risk"
_SEG_LOW   = "Low Value"


def seed_segments():
    cur.execute('SELECT COUNT(*) FROM "PhanKhuc"')
    count = cur.fetchone()[0]
    if count == 0:
        execute_values(
            cur,
            'INSERT INTO "PhanKhuc" (ten, mo_ta) VALUES %s',
            DEFAULT_SEGMENTS,
        )
        conn.commit()


def get_segment_ids():
    cur.execute('SELECT id_phankhuc, ten FROM "PhanKhuc" ORDER BY id_phankhuc')
    return {row[1]: row[0] for row in cur.fetchall()}


def compute_rfm():
    query = """
    WITH don_thue AS (
        SELECT id_don, id_khach,
               COALESCE(tong_gia_thue, 0)::float AS tong_gia_thue
        FROM "DonThue"
        WHERE trang_thai != 'huy'
    ),
    hop_dong AS (
        SELECT hd.id_hopdong, dt.id_khach
        FROM "HopDong" hd
        JOIN don_thue dt ON dt.id_don = hd.id_don
    ),
    phuluc_agg AS (
        SELECT hd.id_khach,
               SUM(COALESCE(pl.tien_phat_sinh, 0)::float) AS total_phuluc
        FROM "PhuLuc" pl
        JOIN hop_dong hd ON hd.id_hopdong = pl.id_hopdong
        GROUP BY hd.id_khach
    ),
    phiphatsinh_agg AS (
        SELECT hd.id_khach,
               SUM(COALESCE(pps.so_tien, 0)::float) AS total_phiphatsinh
        FROM "PhiPhatSinh" pps
        JOIN hop_dong hd ON hd.id_hopdong = pps.id_hopdong
        GROUP BY hd.id_khach
    ),
    last_return AS (
        SELECT dt.id_khach,
               MAX(ct.ngay_tra) AS last_return_date
        FROM "ChiTietDonThue" ct
        JOIN don_thue dt ON dt.id_don = ct.id_don
        WHERE ct.ngay_tra IS NOT NULL
        GROUP BY dt.id_khach
    ),
    don_agg AS (
        SELECT id_khach,
               COUNT(id_don)::float AS frequency,
               SUM(tong_gia_thue)   AS total_don_thue
        FROM don_thue
        GROUP BY id_khach
    )
    SELECT
        da.id_khach,
        GREATEST(EXTRACT(DAY FROM NOW() - lr.last_return_date)::float, 0) AS recency,
        da.frequency,
        GREATEST(
            da.total_don_thue
            + COALESCE(pa.total_phuluc, 0)
            + COALESCE(pp.total_phiphatsinh, 0),
            0
        )::float AS monetary
    FROM don_agg da
    JOIN last_return lr ON lr.id_khach = da.id_khach
    LEFT JOIN phuluc_agg pa ON pa.id_khach = da.id_khach
    LEFT JOIN phiphatsinh_agg pp ON pp.id_khach = da.id_khach
    """
    cur.execute(query)
    rows = cur.fetchall()
    df = pd.DataFrame(rows, columns=["id_khach", "recency", "frequency", "monetary"])
    return df


def best_transform(x: np.ndarray) -> np.ndarray:
    candidates = []

    def try_add(arr, label):
        if np.any(np.isnan(arr)) or np.any(np.isinf(arr)):
            return
        s = abs(float(stats.skew(arr)))
        candidates.append((s, arr, label))

    try_add(x.copy(), "none")
    try_add(np.log1p(x), "log1p")
    try_add(np.sqrt(np.maximum(x, 0)), "sqrt")
    try_add(np.cbrt(x), "cbrt")

    try:
        x_pos = x + 1e-6
        transformed, _ = stats.boxcox(x_pos)
        try_add(np.array(transformed, dtype=float), "boxcox")
    except Exception:
        pass

    candidates.sort(key=lambda c: c[0])
    return candidates[0][1] if candidates else x.copy()


def map_clusters(rfm_df: pd.DataFrame, labels: np.ndarray, segment_ids: dict) -> pd.DataFrame:
    rfm_df = rfm_df.copy()
    rfm_df["cluster"] = labels

    means = rfm_df.groupby("cluster")[["recency", "frequency", "monetary"]].mean()
    available = set(means.index.tolist())
    cluster_to_segment = {}

    # 1. VIP: monetary cao nhất + recency thấp nhất (thuê gần đây + chi đậm)
    vip_df = means.loc[list(available)].sort_values(
        ["monetary", "recency"], ascending=[False, True]
    )
    vip_cluster = int(vip_df.index[0])
    cluster_to_segment[vip_cluster] = _SEG_VIP
    available.discard(vip_cluster)

    # 2. At Risk: recency cao nhất trong 3 cụm còn lại (lâu nhất chưa quay lại)
    #    Phải gán trước Loyal để tránh nhầm cụm F cao + R cao thành Loyal
    risk_df = means.loc[list(available)].sort_values("recency", ascending=False)
    risk_cluster = int(risk_df.index[0])
    cluster_to_segment[risk_cluster] = _SEG_RISK
    available.discard(risk_cluster)

    # 3. Loyal: frequency cao nhất trong 2 cụm còn lại (thuê đều đặn + còn gần đây)
    loyal_df = means.loc[list(available)].sort_values("frequency", ascending=False)
    loyal_cluster = int(loyal_df.index[0])
    cluster_to_segment[loyal_cluster] = _SEG_LOYAL
    available.discard(loyal_cluster)

    # 4. Low Value: cụm còn lại (F thấp nhất + M thấp nhất theo loại trừ)
    low_cluster = int(list(available)[0])
    cluster_to_segment[low_cluster] = _SEG_LOW

    cluster_to_phankhuc = {c: segment_ids[name] for c, name in cluster_to_segment.items()}
    rfm_df["id_phankhuc"] = rfm_df["cluster"].map(cluster_to_phankhuc)
    return rfm_df


def save_results(rfm_df: pd.DataFrame):
    records_ls = [
        (
            int(row.id_khach),
            int(row.id_phankhuc),
            int(row.cluster),
            float(row.recency),
            float(row.frequency),
            float(row.monetary),
        )
        for row in rfm_df.itertuples()
    ]
    execute_values(
        cur,
        """
        INSERT INTO "LichSuPhanKhuc"
            (id_khach, id_phankhuc, cum, recency, frequency, monetary)
        VALUES %s
        """,
        records_ls,
    )

    records_hientai = [
        (
            int(row.id_khach),
            int(row.id_phankhuc),
            int(row.cluster),
            float(row.recency),
            float(row.frequency),
            float(row.monetary),
        )
        for row in rfm_df.itertuples()
    ]
    execute_values(
        cur,
        """
        INSERT INTO "PhanKhucHienTai"
            (id_khach, id_phankhuc, cum, recency, frequency, monetary)
        VALUES %s
        ON CONFLICT (id_khach) DO UPDATE SET
            id_phankhuc       = EXCLUDED.id_phankhuc,
            cum               = EXCLUDED.cum,
            recency           = EXCLUDED.recency,
            frequency         = EXCLUDED.frequency,
            monetary          = EXCLUDED.monetary,
            thoi_gian_cap_nhat = CURRENT_TIMESTAMP
        """,
        records_hientai,
    )

    for row in rfm_df.itertuples():
        cur.execute(
            'UPDATE "KhachHang" SET id_phankhuc = %s WHERE id_khach = %s',
            (int(row.id_phankhuc), int(row.id_khach)),
        )

    conn.commit()


def assign_no_order_customers(segment_ids: dict):
    """Assign Low Value to customers who have no non-cancelled orders."""
    low_value_id = segment_ids[_SEG_LOW]
    cur.execute("""
        UPDATE "KhachHang" SET id_phankhuc = %s
        WHERE id_khach NOT IN (
            SELECT DISTINCT id_khach FROM "DonThue" WHERE trang_thai != 'huy' AND id_khach IS NOT NULL
        )
    """, (low_value_id,))
    conn.commit()


def main():
    seed_segments()
    segment_ids = get_segment_ids()

    # Customers with no orders → Low Value
    assign_no_order_customers(segment_ids)

    rfm_df = compute_rfm()
    if rfm_df.empty:
        print(json.dumps({"success": True, "assigned": 0, "total": 0}))
        return

    r_t = best_transform(rfm_df["recency"].values.astype(float))
    f_t = best_transform(rfm_df["frequency"].values.astype(float))
    m_t = best_transform(rfm_df["monetary"].values.astype(float))

    rfm_transformed = np.column_stack([r_t, f_t, m_t])

    scaler = StandardScaler()
    rfm_scaled = scaler.fit_transform(rfm_transformed)

    n_clusters = min(4, len(rfm_df))
    km = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    labels = km.fit_predict(rfm_scaled)

    rfm_df = map_clusters(rfm_df, labels, segment_ids)

    save_results(rfm_df)

    print(json.dumps({"success": True, "assigned": len(rfm_df), "total": len(rfm_df)}))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
    finally:
        try:
            cur.close()
            conn.close()
        except Exception:
            pass
