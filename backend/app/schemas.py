"""Pydantic схемүүд (хүсэлт / хариу)."""
from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class PredictRequest(BaseModel):
    age: int = Field(ge=18, le=100, description="Нас (жил)")
    gender: Literal["female", "male"]
    height: float = Field(ge=120, le=220, description="Өндөр (см)")
    weight: float = Field(ge=30, le=250, description="Жин (кг)")
    ap_hi: Optional[int] = Field(default=None, ge=70, le=250, description="Дээд даралт (мм.муб). Хэмжээгүй бол null")
    ap_lo: Optional[int] = Field(default=None, ge=40, le=150, description="Доод даралт (мм.муб). Хэмжээгүй бол null")
    cholesterol: Literal[1, 2, 3] = Field(description="1 хэвийн, 2 хэвийнээс дээш, 3 маш өндөр")
    gluc: Literal[1, 2, 3] = Field(description="1 хэвийн, 2 хэвийнээс дээш, 3 маш өндөр")
    smoke: bool
    alco: bool
    active: bool

    @model_validator(mode="after")
    def _bp_order(self):
        if (self.ap_hi is None) != (self.ap_lo is None):
            raise ValueError("Дээд ба доод даралтыг хамт оруулна уу (эсвэл хоёуланг нь хоосон үлдээнэ үү)")
        if self.ap_hi is not None and self.ap_hi <= self.ap_lo:
            raise ValueError("Дээд даралт доод даралтаас их байх ёстой")
        return self


class Indicator(BaseModel):
    key: str
    label: str
    value: str
    status: Literal["ok", "watch", "high", "info"]
    note: str


class MLResult(BaseModel):
    available: bool
    probability: Optional[float] = None
    risk_level: Optional[Literal["low", "moderate", "high"]] = None
    top_factors: list[dict] = []
    message: Optional[str] = None
    model_version: Optional[str] = None


class PredictResponse(BaseModel):
    indicators: list[Indicator]
    ml: MLResult
    disclaimer: str


class AdviceRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    context: Optional[str] = Field(default=None, max_length=1500,
                                   description="Хэрэглэгчийн үзүүлэлтийн товч тойм (заавал биш)")


class Source(BaseModel):
    title: str
    url: Optional[str] = None
    snippet: Optional[str] = None


class AdviceResponse(BaseModel):
    answer: str
    sources: list[Source]
    mode: Literal["safety_rule", "no_info", "gemini_rag", "extractive_rag"]
    retrieval: Literal["supabase_pgvector", "local_bm25", "none"]
    emergency: bool = False
