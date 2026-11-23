import os
import glob
import pandas as pd
from sentence_transformers import SentenceTransformer
import chromadb

from data_cleaning import get_clean_data
from chunker import chunk_job

DB_PATH = os.getenv("CHROMA_PATH", "./db_loker")
COLLECTION_NAME = "kumpulan_loker"
MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
CSV_GLOB = os.getenv("CSV_GLOB", "./data/*.csv")
BATCH_SIZE = 500


def load_all_csv():
    files = sorted(glob.glob(CSV_GLOB))
    if not files:
        raise FileNotFoundError(f"Tidak ada CSV yang cocok dengan pola: {CSV_GLOB}")

    frames = []
    for path in files:
        sumber = os.path.splitext(os.path.basename(path))[0]
        try:
            part = get_clean_data(path)
        except Exception as e:
            print(f"   [DILEWATI] {sumber}: {type(e).__name__}: {e}")
            continue
        if part is None or part.empty:
            print(f"   [DILEWATI] {sumber}: data kosong")
            continue
        part = part.copy()
        part["Job_ID"] = sumber + "_" + part["Job_ID"].astype(str)
        print(f"   {sumber}: {len(part)} loker")
        frames.append(part)

    if not frames:
        raise RuntimeError("Semua CSV gagal dibaca atau kosong")

    df = pd.concat(frames, ignore_index=True)
    sebelum = len(df)
    df = df.drop_duplicates(subset="Job_ID", keep="last").reset_index(drop=True)
    print(f"   Total {sebelum} loker, {sebelum - len(df)} duplikat dibuang")
    return df


def process_and_store_data():
    print("1. Membaca & membersihkan data...")
    df = load_all_csv()

    print("2. Menyiapkan chunk & metadata...")
    ids, documents, metadatas = [], [], []
    for _, row in df.iterrows():
        chunks = chunk_job(row["Posisi"], row["Perusahaan"], row["Lokasi"],
                           row["Tipe_Kerja"], row["Deskripsi_lengkap"])
        if not chunks:
            chunks = [{"text": row["Deskripsi_lengkap"], "bagian": "ringkasan"}]
        for n, ch in enumerate(chunks):
            ids.append(f"job_{row['Job_ID']}_{n}")
            documents.append(ch["text"])
            metadatas.append({
                "job_id": str(row["Job_ID"]),
                "bagian": ch["bagian"],
                "posisi": str(row["Posisi"]),
                "perusahaan": str(row["Perusahaan"]),
                "lokasi": str(row["Lokasi"]),
                "tipe_kerja": str(row["Tipe_Kerja"]),
                "industri": str(row["Industri"]),
                "gaji": str(row["Gaji"]) if pd.notna(row["Gaji"]) else "",
                "url": str(row["URL"]),
            })
    print(f"   {len(df)} loker -> {len(ids)} chunk")
    assert len(ids) >= len(df), "Jumlah chunk lebih kecil dari jumlah loker: cek indentasi loop"

    print("3. Embedding (lokal)...")
    model = SentenceTransformer(MODEL_NAME)
    embeddings = model.encode(documents, batch_size=16, show_progress_bar=True).tolist()

    print("4. Menyimpan ke ChromaDB...")
    client = chromadb.PersistentClient(path=DB_PATH)
    try:
        client.delete_collection(COLLECTION_NAME)
    except Exception:
        pass
    collection = client.create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )
    for i in range(0, len(ids), BATCH_SIZE):
        j = i + BATCH_SIZE
        collection.upsert(ids=ids[i:j], documents=documents[i:j],
                          embeddings=embeddings[i:j], metadatas=metadatas[i:j])

    print(f"Selesai. Total data: {collection.count()}")


if __name__ == "__main__":
    process_and_store_data()