"""FastAPI ML & NLP Microservice for CareerAI."""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.ml_engine import get_ml_engine
from app.nlp_features import (
    extract_text_from_pdf_base64,
    verify_numerical_grounding,
)
from eval.run_eval import run_benchmark_suite

app = FastAPI(
    title="CareerAI Hybrid ML & NLP Engine",
    version="1.0.0",
    description="Deterministic NLP NER, LSA+BM25 Hybrid RAG, Supervised ATS Calibration & Hallucination Guardrails",
)


class ScoreResumeRequest(BaseModel):
    pdfBase64: str = ""
    resumeText: str = ""
    jobDescription: str = ""


class ScoreBulletRequest(BaseModel):
    bullet: str = Field(..., min_length=3)


class RankRolesRequest(BaseModel):
    resumeText: str = ""
    pdfBase64: str = ""
    skills: list[str] = []
    experience: str = ""
    topK: int = 5


class GroundingCheckRequest(BaseModel):
    rewrite: str
    sources: list[str]


@app.get("/health")
def health():
    engine = get_ml_engine()
    return {
        "status": "ok",
        "service": "careerai-ml",
        "modelsLoaded": True,
        "rolesIndexed": len(engine.role_docs),
    }


@app.post("/ml/score-resume")
def score_resume(payload: ScoreResumeRequest):
    text = payload.resumeText.strip()
    if not text and payload.pdfBase64.strip():
        try:
            text = extract_text_from_pdf_base64(payload.pdfBase64)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid PDF: {exc}") from exc

    if not text:
        raise HTTPException(status_code=400, detail="resumeText or pdfBase64 is required")

    engine = get_ml_engine()
    result = engine.score_resume(text, payload.jobDescription or "")
    result["extractedTextPreview"] = "\n".join(text.splitlines()[:14])
    return result


@app.post("/ml/score-bullet")
def score_bullet(payload: ScoreBulletRequest):
    engine = get_ml_engine()
    return engine.score_bullet(payload.bullet.strip())


@app.post("/ml/rank-roles")
def rank_roles(payload: RankRolesRequest):
    text = payload.resumeText.strip()
    if not text and payload.pdfBase64.strip():
        try:
            text = extract_text_from_pdf_base64(payload.pdfBase64)
        except Exception:
            text = ""
    if not text:
        text = " ".join(payload.skills) + " " + payload.experience
    if not text.strip():
        raise HTTPException(status_code=400, detail="Provide resumeText, pdfBase64, or skills")

    engine = get_ml_engine()
    return {"roles": engine.rank_roles(text, top_k=max(1, min(payload.topK, 10)))}


@app.post("/ml/verify-grounding")
def verify_grounding(payload: GroundingCheckRequest):
    return verify_numerical_grounding(payload.rewrite, payload.sources)


@app.get("/ml/benchmarks")
def benchmarks():
    return run_benchmark_suite(save_report=False)
