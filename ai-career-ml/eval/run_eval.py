"""Automated offline ML/NLP evaluation & anti-hallucination benchmark harness."""

from __future__ import annotations

import json
import math
import statistics
import time
from pathlib import Path
from typing import Any

from app.ml_engine import get_ml_engine
from app.nlp_features import extract_skills, verify_numerical_grounding
from app.skills_taxonomy import ROLE_TEMPLATES

# 1. Labeled NER Skill Extraction Eval Set
NER_EVAL_SET: list[dict[str, Any]] = [
    {
        "text": "Built microservices with Python, FastAPI, PostgreSQL, Redis, and Docker on AWS.",
        "expected": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "AWS"],
    },
    {
        "text": "Trained PyTorch and XGBoost models using Scikit-Learn, Pandas, NumPy, and SHAP.",
        "expected": ["PyTorch", "XGBoost", "Scikit-Learn", "Pandas", "NumPy", "SHAP"],
    },
    {
        "text": "Implemented RAG retrieval pipeline via FAISS, Sentence-BERT embeddings, and BM25.",
        "expected": ["RAG", "FAISS", "Sentence-BERT", "Embeddings", "BM25"],
    },
    {
        "text": "Developed React, TypeScript, and Next.js frontend backed by Node.js, Express, and MongoDB.",
        "expected": ["React", "TypeScript", "Next.js", "Node.js", "Express", "MongoDB"],
    },
    {
        "text": "Automated CI/CD with GitHub Actions, Kubernetes, Terraform, and Linux servers.",
        "expected": ["CI/CD", "GitHub Actions", "Kubernetes", "Terraform", "Linux"],
    },
]

# 2. Labeled Bullet Classifier Test Set (0=Weak, 1=Moderate, 2=Strong XYZ)
BULLET_EVAL_SET: list[tuple[str, int]] = [
    ("Worked on database migrations and API testing.", 0),
    ("Responsible for frontend components in React.", 0),
    ("Helped maintain Python ETL pipelines.", 0),
    ("Engineered REST APIs with TypeScript, Express, and PostgreSQL.", 1),
    ("Built FAISS vector search retrieval service in FastAPI.", 1),
    ("Trained Scikit-Learn churn classifier for customer retention.", 1),
    ("Reduced p95 API latency by 68% (540ms to 170ms) via Redis caching across 40K requests/day.", 2),
    ("Improved RAG retrieval NDCG@5 by 21% by combining Sentence-BERT embeddings with BM25.", 2),
    ("Achieved 0.93 F1-score with XGBoost fraud model, preventing $210K in annual losses.", 2),
]

# 3. Hybrid RAG vs Keyword-Only Ranking Eval Queries
RANKING_EVAL_SET: list[dict[str, Any]] = [
    {
        "query": "Trained PyTorch HuggingFace NLP NER transformer and FAISS vector search RAG in FastAPI",
        "relevant_titles": ["Senior AI / ML Engineer", "Machine Learning Engineer (NLP / RAG)"],
    },
    {
        "query": "XGBoost LightGBM SQL Pandas SHAP A/B hypothesis testing predictive modeling BigQuery",
        "relevant_titles": ["Data Scientist"],
    },
    {
        "query": "React TypeScript Next.js Node.js Express MongoDB Tailwind CSS JWT OAuth",
        "relevant_titles": ["Full-Stack Software Engineer"],
    },
    {
        "query": "Docker Kubernetes Terraform AWS MLflow Prometheus Grafana inference monitoring",
        "relevant_titles": ["MLOps / AI Platform Engineer"],
    },
    {
        "query": "Kafka microservices PostgreSQL Redis gRPC distributed systems p95 latency",
        "relevant_titles": ["Backend Distributed Systems Engineer"],
    },
]

# 4. Hallucination / Numerical Grounding Audit Cases
GROUNDING_EVAL_SET: list[dict[str, Any]] = [
    {
        "rewrite": "Reduced checkout p95 latency from 420ms to 115ms across 35K daily orders via Redis.",
        "sources": ["Worked on checkout API.", "420ms to 115ms", "Redis for 35K daily orders"],
        "expected_grounded": True,
    },
    {
        "rewrite": "Accelerated query speed by 85% and saved $250K annually for 2M customers.",
        "sources": ["Improved SQL queries for reporting dashboard.", "faster reports", "PostgreSQL indexes"],
        "expected_grounded": False,
    },
    {
        "rewrite": "Engineered Kafka consumers processing 50K events/hour with 99.9% uptime.",
        "sources": ["Built webhook retry queue.", "50K events/hour", "99.9% uptime"],
        "expected_grounded": True,
    },
]


def _ndcg_at_k(ranked_titles: list[str], relevant: set[str], k: int = 5) -> float:
    dcg = 0.0
    for i, title in enumerate(ranked_titles[:k]):
        if title in relevant:
            dcg += 1.0 / math.log2(i + 2)
    ideal_hits = min(len(relevant), k)
    idcg = sum(1.0 / math.log2(i + 2) for i in range(ideal_hits))
    return dcg / idcg if idcg > 0 else 0.0


def run_benchmark_suite(save_report: bool = True) -> dict[str, Any]:
    """Execute end-to-end offline ML/NLP evaluation and return structured metrics."""
    engine = get_ml_engine()

    # --- Eval 1: NER Skill Extraction Precision / Recall / F1 ---
    tp = fp = fn = 0
    for sample in NER_EVAL_SET:
        pred = {s.lower() for s in extract_skills(sample["text"])}
        gold = {s.lower() for s in sample["expected"]}
        tp += len(pred & gold)
        fp += len(pred - gold)
        fn += len(gold - pred)
    precision = tp / max(tp + fp, 1)
    recall = tp / max(tp + fn, 1)
    ner_f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0

    # --- Eval 2: Supervised Bullet Impact Classifier Accuracy & Latency ---
    correct_bullets = 0
    latencies: list[float] = []
    for text, gold_cls in BULLET_EVAL_SET:
        res = engine.score_bullet(text)
        latencies.append(res["latencyMs"])
        pred_cls = 0 if res["tier"] == "Weak" else (1 if res["tier"] == "Moderate" else 2)
        if pred_cls == gold_cls:
            correct_bullets += 1
    bullet_acc = correct_bullets / len(BULLET_EVAL_SET)

    # --- Eval 3: Hybrid RAG vs. Keyword-Only Ranking (NDCG@5 & MRR) ---
    hybrid_ndcg_list: list[float] = []
    keyword_ndcg_list: list[float] = []
    mrr_list: list[float] = []
    for q in RANKING_EVAL_SET:
        rel = set(q["relevant_titles"])
        ranked = engine.rank_roles(q["query"], top_k=5)
        ranked_titles = [r["title"] for r in ranked]
        hybrid_ndcg_list.append(_ndcg_at_k(ranked_titles, rel, k=5))

        # Naive keyword-count baseline
        q_tokens = set(q["query"].lower().split())
        kw_sorted = sorted(
            ROLE_TEMPLATES,
            key=lambda r: len(q_tokens & set(r["text"].lower().split())),
            reverse=True,
        )
        keyword_ndcg_list.append(_ndcg_at_k([r["title"] for r in kw_sorted], rel, k=5))

        rr = 0.0
        for idx, t in enumerate(ranked_titles):
            if t in rel:
                rr = 1.0 / (idx + 1)
                break
        mrr_list.append(rr)

    # --- Eval 4: Anti-Hallucination Grounding Guardrail Detection ---
    guardrail_hits = 0
    for g in GROUNDING_EVAL_SET:
        verdict = verify_numerical_grounding(g["rewrite"], g["sources"])
        if verdict["is_grounded"] == g["expected_grounded"]:
            guardrail_hits += 1

    # --- Eval 5: End-to-End Hybrid ATS Scoring Latency ---
    resume_latencies: list[float] = []
    for q in RANKING_EVAL_SET:
        scored = engine.score_resume(
            f"Summary\nPython Engineer\nExperience\n• {q['query']}\nSkills\n{q['query']}",
            q["query"],
        )
        resume_latencies.append(scored["latencyMs"])

    all_lat = sorted(latencies + resume_latencies)
    p50 = statistics.median(all_lat) if all_lat else 0.0
    p95 = all_lat[min(int(len(all_lat) * 0.95), len(all_lat) - 1)] if all_lat else 0.0

    report = {
        "evaluatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "models": {
            "atsCalibrator": "GradientBoostingRegressor + Ridge SHAP Proxy",
            "embeddings": "TF-IDF Bigram + TruncatedSVD (L2-Normalized)",
            "lexicalRetriever": "BM25Okapi",
            "bulletClassifier": "LogisticRegression (Word/Char N-grams + Structural)",
        },
        "metrics": {
            "nerPrecision": round(precision, 4),
            "nerRecall": round(recall, 4),
            "nerF1": round(ner_f1, 4),
            "bulletClassifierAccuracy": round(bullet_acc, 4),
            "hybridRagNdcgAt5": round(statistics.mean(hybrid_ndcg_list), 4),
            "keywordBaselineNdcgAt5": round(statistics.mean(keyword_ndcg_list), 4),
            "hybridMrr": round(statistics.mean(mrr_list), 4),
            "hallucinationGuardrailAccuracy": round(
                guardrail_hits / len(GROUNDING_EVAL_SET), 4
            ),
            "p50LatencyMs": round(p50, 2),
            "p95LatencyMs": round(p95, 2),
        },
        "datasetSizes": {
            "nerSamples": len(NER_EVAL_SET),
            "bulletEvalSamples": len(BULLET_EVAL_SET),
            "rankingQueries": len(RANKING_EVAL_SET),
            "groundingAudits": len(GROUNDING_EVAL_SET),
        },
    }

    if save_report:
        out_path = Path(__file__).resolve().parent / "benchmark_report.json"
        out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    return report


if __name__ == "__main__":
    print(json.dumps(run_benchmark_suite(save_report=True), indent=2))
