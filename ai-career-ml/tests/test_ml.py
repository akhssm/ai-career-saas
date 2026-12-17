"""Pytest suite for CareerAI Python ML, NLP, Retrieval & FastAPI endpoints."""

from fastapi.testclient import TestClient
from app.main import app
from eval.run_eval import run_benchmark_suite

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["modelsLoaded"] is True
    assert body["rolesIndexed"] >= 5


def test_score_resume_with_jd_and_explainability():
    res = client.post(
        "/ml/score-resume",
        json={
            "resumeText": (
                "Summary\nSenior AI/ML Engineer with Python, PyTorch, FastAPI, FAISS, and Scikit-Learn.\n"
                "Experience\n"
                "• Reduced inference latency by 45% (220ms to 120ms) across 20K daily requests using FastAPI.\n"
                "• Built hybrid BM25 + FAISS RAG pipeline improving retrieval NDCG@5 by 19%.\n"
                "Education\nB.Tech Computer Science 2021\nSkills\nPython, PyTorch, FAISS, FastAPI, Docker, AWS"
            ),
            "jobDescription": "Seeking ML Engineer skilled in Python, PyTorch, FAISS, RAG, FastAPI, and Kubernetes.",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert 40 <= body["mlAtsScore"] <= 99
    assert 0.0 <= body["semanticSimilarity"] <= 1.0
    assert len(body["featureContributions"]) == 8
    assert "Python" in body["nlpEntities"]["matchedJdSkills"]
    assert "Kubernetes" in body["nlpEntities"]["missingJdSkills"]


def test_bullet_classifier_differentiates_weak_vs_strong_xyz():
    weak = client.post(
        "/ml/score-bullet",
        json={"bullet": "Worked on backend APIs and helped team with database queries."},
    ).json()
    strong = client.post(
        "/ml/score-bullet",
        json={
            "bullet": "Reduced checkout API p95 latency by 72% (420ms to 115ms) across 35K daily orders via Redis caching."
        },
    ).json()
    assert strong["impactScore"] > weak["impactScore"]
    assert strong["tier"] == "Strong XYZ"
    assert weak["tier"] == "Weak"


def test_verify_grounding_catches_hallucinated_metrics():
    clean = client.post(
        "/ml/verify-grounding",
        json={
            "rewrite": "Cut latency by 40% using Redis across 10K requests.",
            "sources": ["Worked on API.", "40% faster", "Redis for 10K requests"],
        },
    ).json()
    hallucinated = client.post(
        "/ml/verify-grounding",
        json={
            "rewrite": "Increased revenue by 88% saving $500K annually.",
            "sources": ["Built internal dashboard.", "React charts"],
        },
    ).json()
    assert clean["is_grounded"] is True
    assert hallucinated["is_grounded"] is False
    assert "88" in hallucinated["ungrounded_numbers"]


def test_offline_benchmark_suite_passes_thresholds():
    report = run_benchmark_suite(save_report=False)
    m = report["metrics"]
    assert m["nerF1"] >= 0.9
    assert m["bulletClassifierAccuracy"] >= 0.85
    assert m["hybridRagNdcgAt5"] >= 0.85
    assert m["hallucinationGuardrailAccuracy"] == 1.0
