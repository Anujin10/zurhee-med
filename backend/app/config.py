"""Тохиргоо: .env-ээс уншина."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]  # repo root
load_dotenv(BASE_DIR / "backend" / ".env")
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or None
GEMINI_MODEL = os.getenv("GEMINI_MODEL") or None
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "gemini-embedding-001")
EMBEDDING_DIM = 768  # documents.embedding VECTOR(768)-тэй ижил байх ёстой

SUPABASE_URL = os.getenv("SUPABASE_URL") or None
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or None

KB_DIR = BASE_DIR / "knowledge_base"
DOCS_DIR = KB_DIR / "documents"
SOURCES_CSV = KB_DIR / "sources.csv"

_model_path = os.getenv("ML_MODEL_PATH", "../ml/model/cardio_model.joblib")
ML_MODEL_PATH = (Path(_model_path) if Path(_model_path).is_absolute()
                 else (BASE_DIR / "backend" / _model_path)).resolve()

CORS_ORIGINS = [o.strip() for o in os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]

TOP_K = 5
# Локал хайлтын босго: энэ хэмжээнээс доош бол "мэдээлэл алга" гэж хариулна
MIN_RELEVANCE = float(os.getenv("MIN_RELEVANCE", "0.5"))
# Pgvector cosine similarity босго (Gemini embedding)
MIN_SIMILARITY = float(os.getenv("MIN_SIMILARITY", "0.55"))

# ML гаралтыг ангилах босго — ML хариуцсан гишүүн өөрийн үр дүнгээр тохируулна
RISK_THRESHOLDS = {"low": 0.35, "high": 0.60}
