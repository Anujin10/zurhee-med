"""ML загварын холбоо.

Загварыг ML хариуцсан гишүүн сургана. Энд зөвхөн ХОЛБОХ код байна.
Загвар файл (ML_MODEL_PATH) байхгүй бол ЗОХИОМОЛ үр дүн ХАРУУЛАХГҮЙ —
`available=False` буцаана. Гэрээний тайлбар: ml/README.md
"""
from __future__ import annotations

import logging
from typing import Any

from . import config
from .schemas import MLResult, PredictRequest

log = logging.getLogger("zurhee.ml")

# ML гишүүн загварыг ЭНЭ багануудтай DataFrame хүлээж авахаар сургана (ml/README.md)
FEATURE_COLUMNS = ["age", "gender", "height", "weight", "ap_hi", "ap_lo",
                   "cholesterol", "gluc", "smoke", "alco", "active"]

_model: Any = None
_loaded = False
NOT_CONNECTED = ("Эрсдэлийн ML загвар одоогоор холбогдоогүй байна. "
                 "Загвар бэлэн болмогц энд магадлал харагдана.")


def load_model(force: bool = False):
    global _model, _loaded
    if _loaded and not force:
        return _model
    _loaded = True
    path = config.ML_MODEL_PATH
    if not path.exists():
        log.warning("ML model not found at %s", path)
        _model = None
        return None
    try:
        import joblib
        _model = joblib.load(path)
        log.info("ML model loaded from %s", path)
    except Exception as exc:  # noqa: BLE001
        log.error("ML model failed to load: %s", exc)
        _model = None
    return _model


def is_available() -> bool:
    return load_model() is not None


def _level(p: float) -> str:
    t = config.RISK_THRESHOLDS
    return "low" if p < t["low"] else ("moderate" if p < t["high"] else "high")


def predict(req: PredictRequest) -> MLResult:
    if req.ap_hi is None:
        return MLResult(available=False, message="Эрсдэлийн загварт цусны даралт шаардлагатай. Даралтаа хэмжүүлээд нэмбэл загварын дүн гарна.")
    model = load_model()
    if model is None:
        return MLResult(available=False, message=NOT_CONNECTED)
    import pandas as pd
    row = {
        "age": req.age, "gender": 2 if req.gender == "male" else 1,
        "height": req.height, "weight": req.weight,
        "ap_hi": req.ap_hi, "ap_lo": req.ap_lo,
        "cholesterol": req.cholesterol, "gluc": req.gluc,
        "smoke": int(req.smoke), "alco": int(req.alco), "active": int(req.active),
    }
    df = pd.DataFrame([row], columns=FEATURE_COLUMNS)
    try:
        p = float(model.predict_proba(df)[0][1])
    except Exception as exc:  # noqa: BLE001
        log.error("predict failed: %s", exc)
        return MLResult(available=False, message="ML загвар хариу өгөхөд алдаа гарлаа.")
    return MLResult(available=True, probability=round(p, 4), risk_level=_level(p),
                    model_version=getattr(model, "version", None))
