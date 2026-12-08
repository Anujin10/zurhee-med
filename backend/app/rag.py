"""RAG: мэдлэгийн сангаас хайх + хариулт үүсгэх.

Хайлтын 2 горим (автоматаар сонгогдоно):
  1. supabase_pgvector — SUPABASE_* болон GEMINI_API_KEY байвал (үндсэн, удирдамжийн архитектур)
  2. local_bm25        — түлхүүргүй үед knowledge_base/documents дээр локал BM25 (хөгжүүлэлт/тест)
Хариулт: GEMINI_API_KEY байвал Gemini (зөвхөн олдсон эх сурвалжид тулгуурлан),
эс бөгөөс эх сурвалжаас шууд эшлэсэн хураангуй (extractive).
"""
from __future__ import annotations

import csv
import logging
import math
import re
from dataclasses import dataclass
from functools import lru_cache

from . import config

log = logging.getLogger("zurhee.rag")


@dataclass
class Chunk:
    text: str
    title: str
    url: str | None
    doc_id: int | None = None
    score: float = 0.0


# ---------------------------------------------------------------- chunking
def split_text(text: str, size: int = 900, overlap: int = 120) -> list[str]:
    """Догол мөрөөр нэгтгэж ~size тэмдэгттэй хэсэг болгоно (ingest-тэй ижил)."""
    paras = [p.strip() for p in re.split(r"\n\s*\n|\n", text) if p.strip()]
    chunks, cur = [], ""
    for p in paras:
        if cur and len(cur) + len(p) + 1 > size:
            chunks.append(cur)
            cur = cur[-overlap:] + " " + p if overlap else p
        else:
            cur = (cur + "\n" + p).strip()
    if cur:
        chunks.append(cur)
    return chunks


def load_sources() -> dict[int, dict]:
    out = {}
    if config.SOURCES_CSV.exists():
        with open(config.SOURCES_CSV, encoding="utf-8") as f:
            for r in csv.DictReader(f):
                out[int(r["id"])] = r
    return out


def _strip_md_header(text: str) -> str:
    # Гарчиг, эх сурвалж/огноо мөрүүд болон доод тэмдэглэлийг хайлтын агуулгаас хасна
    lines = [l for l in text.splitlines()
             if not l.startswith(("# ", "Эх сурвалж:", "Огноо:", "Сэдэв:", "_Тэмдэглэл"))]
    return "\n".join(lines).strip()


# ---------------------------------------------------------------- tokenising (Mongolian)
_STOP = set("""вэ уу үү юу бол байна байх байдаг юм ба болон мөн нь энэ тэр ямар яаж яагаад хэр аль хэзээ
би миний надад та чи бид хамгийн их маш сайн муу хэрэг тухай талаар холбоотой талаарх зөв үгүй тийм байвал бол
болох болно хийх хийдэг ашиг ач холбогдол гэж гэдэг гэсэн дээр доор руу аас ээс оос өөс
хэрхэн хэдэн хэдээс хэд нэг дээш доош үздэг зөвлөдөг зөвлөх тайлбарла тайлбар хэрэгтэй хэрэглэх хэрэглээ
холбоотой холбоо нөлөөлдөг нөлөө хэзээ хаана хэн гэх үү өөр бусад ерөнхий""".split())
_STOP_STEMS = {w[:4] for w in _STOP}


def tokens(text: str) -> list[str]:
    words = re.findall(r"[a-zа-яёөүA-ZА-ЯЁӨҮ0-9]+", text.lower())
    out = []
    for w in words:
        stem = w[:4] if len(w) > 4 else w
        if w in _STOP or stem in _STOP_STEMS or len(w) < 2:
            continue
        out.append(stem)  # Монгол язгуур ~ эхний 4 үсэг (дагавар тайрна)
    return out


class LocalIndex:
    def __init__(self):
        self.chunks: list[Chunk] = []
        self.tf: list[dict[str, int]] = []
        self.df: dict[str, int] = {}
        sources = load_sources()
        for path in sorted(config.DOCS_DIR.glob("document_*.*")):
            if path.suffix.lower() not in {".md", ".txt"}:
                continue  # PDF-ийг ingest.py боловсруулна
            try:
                doc_id = int(re.search(r"(\d+)", path.stem).group(1))
            except Exception:  # noqa: BLE001
                doc_id = None
            src = sources.get(doc_id, {})
            title = src.get("title") or path.stem
            url = src.get("url")
            body = _strip_md_header(path.read_text(encoding="utf-8"))
            for ch in split_text(body):
                self.chunks.append(Chunk(ch, title, url, doc_id))
        for ch in self.chunks:
            # гарчиг хайлтад тусална
            toks = tokens(ch.title + " " + ch.text)
            tf: dict[str, int] = {}
            for t in toks:
                tf[t] = tf.get(t, 0) + 1
            self.tf.append(tf)
            for t in tf:
                self.df[t] = self.df.get(t, 0) + 1
        n = max(len(self.chunks), 1)
        self.n = n
        self.avgdl = sum(sum(tf.values()) for tf in self.tf) / n

    def idf(self, t: str) -> float:
        df = self.df.get(t, 0)
        return math.log(1 + (self.n - df + 0.5) / (df + 0.5))

    def search(self, query: str, k: int = config.TOP_K) -> list[Chunk]:
        q = list(dict.fromkeys(tokens(query)))
        if not q or not self.chunks:
            return []
        # хамгийн ихдээ авах боломжтой оноо (бүх token тохирсон гэж үзвэл) → 0..1 болгох
        k1, b = 1.4, 0.75
        max_idf = sum(self.idf(t) for t in q if t in self.df) or 1.0
        res = []
        for ch, tf in zip(self.chunks, self.tf):
            dl = sum(tf.values())
            s_cov = 0.0
            for t in q:
                f = tf.get(t, 0)
                if f:
                    s_cov += self.idf(t) * (f * (k1 + 1)) / (f + k1 * (1 - b + b * dl / self.avgdl))
            # Хамрах хүрээ: асуултын (idf-ээр жигнэсэн) үгсийн хэдэн хувь нь олдсон бэ
            covered = sum(self.idf(t) for t in q if tf.get(t)) / max(sum(self.idf(t) for t in q), 1e-9)
            res.append((covered, s_cov, ch))
        res.sort(key=lambda x: (x[1], x[0]), reverse=True)
        top = []
        for covered, s, ch in res[:k]:
            c = Chunk(ch.text, ch.title, ch.url, ch.doc_id, round(covered, 3))
            top.append(c)
        return top


@lru_cache(maxsize=1)
def local_index() -> LocalIndex:
    idx = LocalIndex()
    log.info("Local index: %d chunks", len(idx.chunks))
    return idx


# ---------------------------------------------------------------- supabase + gemini
def have_gemini() -> bool:
    return bool(config.GEMINI_API_KEY)


def have_supabase() -> bool:
    return bool(config.SUPABASE_URL and config.SUPABASE_SERVICE_ROLE_KEY and config.GEMINI_API_KEY)


@lru_cache(maxsize=1)
def _gemini():
    from google import genai
    return genai.Client(api_key=config.GEMINI_API_KEY)


@lru_cache(maxsize=1)
def _supabase():
    from supabase import create_client
    return create_client(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY)


def create_embedding(text: str, task_type: str = "RETRIEVAL_QUERY") -> list[float]:
    from google.genai import types
    r = _gemini().models.embed_content(
        model=config.EMBEDDING_MODEL, contents=text,
        config=types.EmbedContentConfig(output_dimensionality=config.EMBEDDING_DIM, task_type=task_type))
    return r.embeddings[0].values


def search_supabase(query: str, k: int = config.TOP_K) -> list[Chunk]:
    emb = create_embedding(query)
    rows = _supabase().rpc("match_documents", {"query_embedding": emb, "match_count": k}).execute().data or []
    return [Chunk(r["content"], r["source_title"], r.get("source_url"), r.get("id"), float(r["similarity"]))
            for r in rows]


def retrieve(query: str, k: int = config.TOP_K) -> tuple[list[Chunk], str]:
    """(chunks, retrieval_mode). Supabase алдаа гарвал локал руу буцна."""
    if have_supabase():
        try:
            chunks = search_supabase(query, k)
            return [c for c in chunks if c.score >= config.MIN_SIMILARITY], "supabase_pgvector"
        except Exception as exc:  # noqa: BLE001
            log.error("Supabase search failed, falling back to local: %s", exc)
    chunks = local_index().search(query, k)
    return [c for c in chunks if c.score >= config.MIN_RELEVANCE], "local_bm25"


SYSTEM_PROMPT = """Та «Зүрхээ мэд» аппын зүрх судасны эрүүл мэндийн мэдээллийн туслах.
ДҮРЭМ:
- ЗӨВХӨН доорх «Эх сурвалж» хэсэгт байгаа мэдээлэлд тулгуурлан Монгол хэлээр, энгийн, ойлгомжтой хариул.
- Эх сурвалжид хариулт байхгүй бол: «Миний мэдлэгийн санд энэ талаар мэдээлэл олдсонгүй» гэж хэл. Таамаглахгүй.
- Онош тавихгүй. Эмийн нэр, тун, эм зогсоох/өөрчлөх зөвлөгөө өгөхгүй — эмчид хандахыг хэл.
- Яаралтай шинж (цээж өвдөх, ухаан алдах, нэг талаар сулрах, хэл бүдгэрэх) дурдагдвал 103 руу залгахыг хэл.
- 6 өгүүлбэрээс хэтрэхгүй. Тоо баримтыг зөвхөн эх сурвалжаас ав. Дараа нь эмчид хандахыг зөвлө (шаардлагатай бол).
"""


def _split_sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n", text) if len(s.strip()) > 25]


def extractive_answer(question: str, chunks: list[Chunk]) -> str:
    qt = set(tokens(question))
    scored = []
    for ci, ch in enumerate(chunks[:3]):
        for s in _split_sentences(ch.text):
            overlap = len(qt & set(tokens(s)))
            scored.append((overlap, -ci, s))
    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    seen, picked = set(), []
    for o, _, sent in scored:
        key = sent[:60]
        if key in seen:
            continue
        seen.add(key)
        if o > 0 or not picked:
            picked.append(sent)
        if len(picked) == 3:
            break
    body = " ".join(picked)
    return (f"Мэдлэгийн сангийн дагуу: {body}\n\n"
            "Энэ нь ерөнхий мэдээлэл бөгөөд онош, эмчилгээний зөвлөгөө биш. "
            "Өөрийн байдлын талаар эмчтэйгээ зөвлөлдөнө үү.")


def gemini_answer(question: str, chunks: list[Chunk], context: str | None) -> str:
    from google.genai import types
    srcs = "\n\n".join(f"[{i+1}] ({c.title})\n{c.text}" for i, c in enumerate(chunks))
    user = f"Эх сурвалж:\n{srcs}\n\n"
    if context:
        user += f"Хэрэглэгчийн үзүүлэлт (онош биш, зөвхөн ойлгомжийн тулд): {context}\n\n"
    user += f"Асуулт: {question}"
    r = _gemini().models.generate_content(
        model=config.GEMINI_MODEL or "gemini-2.0-flash", contents=user,
        config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT, temperature=0.2))
    text = (r.text or "").strip()
    if not text:
        raise RuntimeError("Gemini empty response")
    return text
