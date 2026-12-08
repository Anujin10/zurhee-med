"""/advice-ын бизнес логик: safety → retrieve → generate."""
import logging

from . import rag, safety
from .schemas import AdviceResponse, Source
from . import config

log = logging.getLogger("zurhee.advice")


def _sources(chunks, limit=3):
    seen, out = set(), []
    for c in chunks:
        key = c.url or c.title
        if key in seen:
            continue
        seen.add(key)
        out.append(Source(title=c.title, url=c.url, snippet=c.text[:220].replace("\n", " ") + "…"))
        if len(out) >= limit:
            break
    return out


def answer_question(question: str, context: str | None = None) -> AdviceResponse:
    kind, fixed = safety.classify(question)
    if kind:
        return AdviceResponse(answer=fixed, sources=[], mode="safety_rule", retrieval="none",
                              emergency=(kind == "emergency"))

    chunks, retrieval = rag.retrieve(question)
    if not chunks:
        return AdviceResponse(answer=safety.UNKNOWN_ANSWER, sources=[], mode="no_info", retrieval=retrieval)

    if rag.have_gemini() and config.GEMINI_MODEL:
        try:
            text = rag.gemini_answer(question, chunks, context)
            return AdviceResponse(answer=text, sources=_sources(chunks), mode="gemini_rag", retrieval=retrieval)
        except Exception as exc:  # noqa: BLE001
            log.error("Gemini failed, using extractive fallback: %s", exc)

    return AdviceResponse(answer=rag.extractive_answer(question, chunks), sources=_sources(chunks),
                          mode="extractive_rag", retrieval=retrieval)
