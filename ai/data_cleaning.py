import hashlib
import re

import pandas as pd


HEADER = re.compile(
    r"(?:Lihat semua lowongan kerja)?\s*Lokasi(?P<lokasi>.*?)Industri(?P<industri>.*?)"
    r"Jenis pekerjaan(?P<tipe>.*?)Gaji(?P<gaji>.*?)Diposting\s*(?P<posting>.*?)"
    r"(?:Pelamar[^L]*?)?Lamaran Cepat\s*Simpan(?P<isi>.*)",
    re.S,
)

CUT_MARKERS = [
    "Pertanyaan dari perusahaan",
    "Profil perusahaan",
    "Selengkapnya tentang perusahaan ini",
    "Apa yang bisa saya dapatkan sebagai",
    "Laporkan iklan lowongan ini",
    "Laporkan lowongan kerja",
    "Hati-hatiJangan berikan",
    "Jelajahi Saran Karier",
]


# JobStreet
def parse_text0(t: str):
    m = HEADER.search(t)
    if not m:
        return None

    isi = m.group("isi")
    isi = re.sub(
        r"(?:Bagaimana Anda cocok|Info kecocokan keterampilan).*?(?:selengkapnya|Tampilkan semua)[\u2060\xa0\s]*",
        "",
        isi,
        flags=re.S,
    )
    cuts = [isi.find(x) for x in CUT_MARKERS if x in isi]
    if cuts:
        isi = isi[:min(cuts)]

    isi = re.sub(r"[\u2060\xa0]", " ", isi)
    isi = re.sub(r"\s+", " ", isi).strip()
    gaji = m.group("gaji").strip()
    return {
        "Industri": m.group("industri").strip(),
        "Gaji": None if "tidak ditampilkan" in gaji else gaji,
        "Deskripsi_lengkap": isi,
    }


def deep_clean_deskripsi(teks):
    if not isinstance(teks, str):
        return teks

    emoji_pattern = re.compile(
        "["
        "\U0001f600-\U0001f64f"
        "\U0001f300-\U0001f5ff"
        "\U0001f680-\U0001f6ff"
        "\U0001f900-\U0001f9ff"
        "\u2600-\u26ff"
        "\u2700-\u27bf"
        "]+",
        flags=re.UNICODE,
    )
    teks = emoji_pattern.sub("", teks)
    teks = re.sub(r"([a-z])([A-Z])", r"\1. \2", teks)
    teks = re.sub(r"\.([a-zA-Z])", r". \1", teks)
    teks = re.sub(r":([a-zA-Z])", r": \1", teks)
    return re.sub(r"\s+", " ", teks).strip()


def get_clean_jobstreet(file_csv):
    df = pd.read_csv(file_csv)
    df_bersih = df[
        ["data", "data2", "data3", "data9", "item_page_link", "text_0"]
    ].copy()
    df_bersih.columns = [
        "Posisi", "Perusahaan", "Lokasi", "Tipe_Kerja", "URL", "teks_mentah"
    ]
    df_bersih = df_bersih.dropna(subset=["Posisi", "teks_mentah"])

    parsed = df_bersih["teks_mentah"].map(parse_text0)
    gagal = parsed.isna().sum()
    if gagal:
        print(f"PERINGATAN: {gagal} baris gagal di-parse, dibuang")

    df_bersih = df_bersih[parsed.notna()].copy()
    df_bersih = df_bersih.join(
        pd.DataFrame(list(parsed.dropna()), index=df_bersih.index)
    )
    df_bersih["Job_ID"] = df_bersih["URL"].str.extract(r"/job/(\d+)")[0]
    df_bersih["URL"] = "https://id.jobstreet.com/id/job/" + df_bersih["Job_ID"]

    df_bersih = df_bersih.dropna(subset=["Job_ID"]).drop_duplicates("Job_ID")
    df_bersih = df_bersih.drop(columns=["teks_mentah"])
    df_bersih["Deskripsi_lengkap"] = df_bersih["Deskripsi_lengkap"].apply(
        deep_clean_deskripsi
    )
    return df_bersih


# Loker.id
def _col(df, nama):
    if nama in df.columns:
        return df[nama].fillna("").astype(str).str.strip()
    return pd.Series([""] * len(df), index=df.index)


def _slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s).lower()).strip("-")


def _peta_link(df):
    """Pasangkan URL berdasarkan slug posisi, perusahaan, dan lokasi."""
    peta = {}
    if "item_page_link" not in df.columns:
        return peta

    for link in df["item_page_link"].dropna().astype(str).str.strip().unique():
        if not link.endswith(".html"):
            continue
        slug = link.rsplit("/", 1)[-1][:-5]
        peta[slug] = link
        peta[re.sub(r"-\d+$", "", slug)] = link

    return peta


def get_clean_lokerid(file_csv):
    df = pd.read_csv(file_csv)
    # Baris iklan atau sponsor tidak punya kolom bidang.
    df = df[_col(df, "name2") != ""].copy()
    peta = _peta_link(df)

    posisi = _col(df, "name")
    lokasi = _col(df, "data")
    perusahaan = _col(df, "data2")
    bidang = _col(df, "name2")
    level = _col(df, "data3")
    pengalaman = _col(df, "data4")

    # Perbaiki pergeseran kolom pada baris yang tidak punya bidang.
    geser = level.str.contains(r"tahun|fresh", case=False, regex=True)
    bidang = bidang.where(~geser, "")
    level, pengalaman = (
        _col(df, "name2").where(geser, level),
        _col(df, "data3").where(geser, pengalaman),
    )
    tipe = _col(df, "data7")
    gaji_raw = _col(df, "data9")

    def susun(i):
        bagian = [f"{posisi[i]} di {perusahaan[i]}, lokasi {lokasi[i]}."]
        if bidang[i]:
            bagian.append(f"Bidang: {bidang[i]}.")
        if level[i]:
            bagian.append(f"Level: {level[i]}.")
        if pengalaman[i]:
            bagian.append(f"Pengalaman: {pengalaman[i]}.")
        if tipe[i]:
            bagian.append(f"Tipe kerja: {tipe[i]}.")
        if gaji_raw[i] and "dirahasiakan" not in gaji_raw[i].lower():
            bagian.append(f"Gaji: {gaji_raw[i]}.")
        return " ".join(bagian)

    out = pd.DataFrame(
        {
            "Posisi": posisi,
            "Perusahaan": perusahaan,
            "Lokasi": lokasi,
            "Tipe_Kerja": tipe,
            "Industri": bidang,
            "Gaji": [
                None if not g or "dirahasiakan" in g.lower() else g
                for g in gaji_raw
            ],
            "URL": [
                peta.get(_slug(f"{p} {c} {l}"), "")
                for p, c, l in zip(posisi, perusahaan, lokasi)
            ],
        },
        index=df.index,
    )
    out["Deskripsi_lengkap"] = [susun(i) for i in df.index]
    out = out[out["Posisi"] != ""].copy()
    out["Job_ID"] = [
        hashlib.md5(f"{p}|{c}|{l}".encode()).hexdigest()[:10]
        for p, c, l in zip(out["Posisi"], out["Perusahaan"], out["Lokasi"])
    ]
    out = out.drop_duplicates("Job_ID")
    return out[
        [
            "Job_ID", "Posisi", "Perusahaan", "Lokasi", "Tipe_Kerja",
            "Deskripsi_lengkap", "Industri", "Gaji", "URL",
        ]
    ]


# Dataset gabungan Dealls, Karirhub Kemnaker, dan Glints
LOWONGAN_INDONESIA_COLUMNS = {
    "nama_loker": "Posisi",
    "perusahaan": "Perusahaan",
    "lokasi": "Lokasi",
    "tipe_kerja": "Tipe_Kerja",
    "deskripsi": "Deskripsi_lengkap",
    "kategori": "Industri",
    "gaji_raw": "Gaji",
    "url": "URL",
}


def get_clean_lowongan_indonesia(file_csv):
    df = pd.read_csv(file_csv, dtype=str, keep_default_na=False)
    required = ["portal", "job_id", "nama_loker", "deskripsi"]
    valid = (
        df[required].apply(lambda col: col.str.strip().ne("")).all(axis=1)
        & df["url_check"].str.strip().eq("ok")
        & df["url"].str.strip().str.fullmatch(r"https?://[^/\s]+/[^\s]+")
    )
    excluded = len(df) - int(valid.sum())
    if excluded:
        print(
            f"PERINGATAN: {excluded} lowongan dilewati "
            "karena data atau tautan perlu diperiksa"
        )

    out = df.loc[valid, list(LOWONGAN_INDONESIA_COLUMNS)].rename(
        columns=LOWONGAN_INDONESIA_COLUMNS
    )
    out["URL"] = out["URL"].str.strip()
    out["Job_ID"] = (
        df.loc[valid, "portal"].str.strip()
        + "_"
        + df.loc[valid, "job_id"].str.strip()
    )
    return out.drop_duplicates("Job_ID")


def get_clean_data(file_csv):
    cols = set(pd.read_csv(file_csv, nrows=0).columns)
    if set(LOWONGAN_INDONESIA_COLUMNS) | {"portal", "job_id", "url_check"} <= cols:
        return get_clean_lowongan_indonesia(file_csv)
    if {"text_0", "item_page_link"} <= cols:
        return get_clean_jobstreet(file_csv)
    if {"name", "name2", "data", "data2", "data9"} <= cols:
        return get_clean_lokerid(file_csv)
    raise ValueError(f"Format CSV tidak dikenali: {sorted(cols)[:8]}")


if __name__ == "__main__":
    import sys

    path = sys.argv[1] if len(sys.argv) > 1 else "data/lokerid.csv"
    df_test = get_clean_data(path)
    print(df_test.head(10).to_string())
    print(f"Total {len(df_test)} lowongan, {(df_test['URL'] != '').sum()} punya link")