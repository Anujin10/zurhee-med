"""Зүрхээ мэд — FastAPI backend.
Ажиллуулах:  cd backend && uvicorn app.main:app --reload
Docs:        http://127.0.0.1:8000/docs
"""
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import advice, config, indicators, ml_model, rag
from .schemas import AdviceRequest, AdviceResponse, PredictRequest, PredictResponse

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("zurhee")

DISCLAIMER = ("Энэ үр дүн нь эмнэлзүйн онош биш, мэдээлэл өгөх зорилготой. "
              "Эрүүл мэндийн асуудлаар эмчтэйгээ зөвлөлдөнө үү. Яаралтай үед 103 руу залгана уу.")

app = FastAPI(title="Zurhee Med API", description="Heart Health AI Assistant", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])


@app.get("/")
def home():
    return {"message": "Zurhee Med API is running"}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ml_model": "connected" if ml_model.is_available() else "not_connected",
        "retrieval": "supabase_pgvector" if rag.have_supabase() else "local_bm25",
        "generation": "gemini" if (rag.have_gemini() and config.GEMINI_MODEL) else "extractive_fallback",
    }


@app.get("/sources")
def sources():
    """Мэдлэгийн сангийн эх сурвалжийн жагсаалт (Төслийн тухай хуудас)."""
    return [{"id": int(k), "title": v["title"], "author": v["author"], "url": v["url"],
             "date": v["date"], "topic": v["topic"]} for k, v in rag.load_sources().items()]


@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    """Үзүүлэлтүүд (дүрэмд суурилсан) + ML магадлал (загвар холбогдсон бол)."""
    try:
        return PredictResponse(indicators=indicators.compute(req), ml=ml_model.predict(req),
                               disclaimer=DISCLAIMER)
    except Exception as exc:  # noqa: BLE001
        log.exception("predict error")
        raise HTTPException(status_code=500, detail="Үнэлгээ хийхэд алдаа гарлаа.") from exc


@app.post("/advice", response_model=AdviceResponse)
def advice_endpoint(req: AdviceRequest):
    try:
        return advice.answer_question(req.question.strip(), req.context)
    except Exception as exc:  # noqa: BLE001
        log.exception("advice error")
        raise HTTPException(status_code=500, detail="AI зөвлөх хариулахад алдаа гарлаа.") from exc
