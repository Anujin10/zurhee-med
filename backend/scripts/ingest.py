"""Мэдлэгийн санг Supabase pgvector руу оруулах.

  cd backend
  python scripts/ingest.py            # бүгдийг оруулна (давтан ажиллуулахад давхардахгүй)
  python scripts/ingest.py --dry-run  # хэдэн chunk гарахыг л шалгана (түлхүүр шаардахгүй)

Эх сурвалжийн нэр/URL-ийг knowledge_base/sources.csv-ээс авна.
Дэмжих формат: .md .txt .pdf (зураг хэлбэрийн PDF-ийн текст уншигдахгүй — тэмдэглэнэ).
"""
import argparse
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app import config, rag  # noqa: E402


def read_file(path: Path) -> str:
    if path.suffix.lower() == ".pdf":
        from pypdf import PdfReader
        return "\n".join((p.extract_text() or "") for p in PdfReader(str(path)).pages)
    return rag._strip_md_header(path.read_text(encoding="utf-8"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    sources = rag.load_sources()
    files = {}
    for sid, row in sources.items():
        p = config.DOCS_DIR / row["file"]
        if not p.exists():
            print(f"[!] #{sid}: файл олдсонгүй: {p.name}")
            continue
        files[sid] = (row, p)

    total = 0
    for sid, (row, path) in files.items():
        text = read_file(path)
        if len(text.strip()) < 100:
            print(f"[!] #{sid} {path.name}: текст уншигдсангүй (зураг PDF байж магадгүй) — OCR хэрэгтэй")
            continue
        chunks = rag.split_text(text)
        total += len(chunks)
        print(f"#{sid:>2} {path.name}: {len(chunks)} chunk")
        if args.dry_run:
            continue
        db = rag._supabase()
        db.table("documents").delete().eq("source_title", row["title"]).execute()  # давхардлаас сэргийлнэ
        for i in range(0, len(chunks), 8):
            batch = chunks[i:i + 8]
            rows = [{"content": c, "source_title": row["title"], "source_url": row["url"],
                     "embedding": rag.create_embedding(c, task_type="RETRIEVAL_DOCUMENT")} for c in batch]
            db.table("documents").insert(rows).execute()
            time.sleep(0.5)  # rate limit
    print(f"Нийт {len(files)} баримт, {total} chunk" + (" (dry-run)" if args.dry_run else " оруулсан"))


if __name__ == "__main__":
    main()
