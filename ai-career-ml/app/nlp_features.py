"""Deterministic NLP feature extraction, PDF text parsing, and anti-hallucination verification."""

import base64
import io
import re
from dataclasses import dataclass
from pypdf import PdfReader

from .skills_taxonomy import (
    SKILL_TAXONOMY,
    STANDARD_SECTIONS,
    STRONG_ACTION_VERBS,
    WEAK_PHRASES,
)

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}")
URL_RE = re.compile(r"(?:https?://)?(?:www\.)?(?:linkedin\.com|github\.com)/[A-Za-z0-9_./-]+", re.I)
METRIC_RE = re.compile(
    r"(?:\b\d+(?:\.\d+)?\s?(?:%|x|ms|s|sec|mins?|hrs?|k|m|b|lpa|gb|tb|qps|rps)\b|\$\s?\d+(?:,\d{3})*(?:\.\d+)?|₹\s?\d+(?:,\d{3})*(?:\.\d+)?)",
    re.I,
)
ANY_NUMBER_RE = re.compile(r"\d+(?:\.\d+)?")
STANDALONE_METRIC_NUM_RE = re.compile(r"\b\d+(?:\.\d+)?")
YEAR_RANGE_RE = re.compile(
    r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\.?\s*(?:19|20)\d{2}\s*(?:[-–—to]+\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\.?\s*(?:19|20)\d{2}|present|current))?",
    re.I,
)

# Precompile case-insensitive boundary regexes per canonical skill
_SKILL_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    (
        skill,
        re.compile(rf"(?<![A-Za-z0-9_]){re.escape(skill)}(?![A-Za-z0-9_])", re.I),
    )
    for skill in SKILL_TAXONOMY
]


def extract_text_from_pdf_base64(pdf_base64: str) -> str:
    """Decode base64 PDF and extract clean linear plain text using pypdf."""
    if not pdf_base64 or not pdf_base64.strip():
        return ""
    cleaned = re.sub(r"^data:application/pdf;base64,", "", pdf_base64.strip())
    raw_bytes = base64.b64decode(cleaned)
    reader = PdfReader(io.BytesIO(raw_bytes))
    pages: list[str] = []
    for page in reader.pages:
        txt = page.extract_text() or ""
        if txt.strip():
            pages.append(txt.strip())
    return "\n\n".join(pages)


def extract_skills(text: str) -> list[str]:
    """Deterministic taxonomy + boundary NER extractor returning canonical skills."""
    if not text:
        return []
    found: list[str] = []
    for canonical, pat in _SKILL_PATTERNS:
        if pat.search(text):
            found.append(canonical)
    return found


def extract_bullets(text: str) -> list[str]:
    """Extract bullet / accomplishment lines from resume text."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    bullets: list[str] = []
    for ln in lines:
        if ln.startswith(("•", "-", "*", "▪", "◦")) or (
            len(ln.split()) >= 7 and not EMAIL_RE.search(ln)
        ):
            clean = ln.lstrip("•-*▪◦ ").strip()
            if len(clean.split()) >= 5:
                bullets.append(clean)
    return bullets


@dataclass
class ResumeFeatures:
    skills_found: list[str]
    matched_jd_skills: list[str]
    missing_jd_skills: list[str]
    skill_overlap_ratio: float
    quantified_bullet_ratio: float
    action_verb_ratio: float
    weak_phrase_count: int
    section_completeness: float
    detected_sections: list[str]
    readability_score: float
    bullet_conciseness_ratio: float
    word_count: int
    bullets_analyzed: int
    has_email: bool
    has_phone: bool
    has_profile_link: bool
    date_spans_detected: int
    metrics_detected: list[str]


def analyze_resume_nlp(resume_text: str, jd_text: str = "") -> ResumeFeatures:
    """Compute structured NLP signals and features for ML calibration."""
    lower = resume_text.lower()
    skills_found = extract_skills(resume_text)
    jd_skills = extract_skills(jd_text) if jd_text.strip() else []

    if jd_skills:
        resume_set = {s.lower() for s in skills_found}
        matched_jd_skills = [s for s in jd_skills if s.lower() in resume_set]
        missing_jd_skills = [s for s in jd_skills if s.lower() not in resume_set]
        skill_overlap_ratio = len(matched_jd_skills) / max(len(jd_skills), 1)
    else:
        matched_jd_skills = []
        missing_jd_skills = []
        # Benchmark breadth relative to healthy 10-skill technical profile
        skill_overlap_ratio = min(len(skills_found) / 10.0, 1.0)

    bullets = extract_bullets(resume_text)
    quantified_count = 0
    action_verb_count = 0
    concise_count = 0
    weak_count = 0

    for b in bullets:
        if METRIC_RE.search(b) or ANY_NUMBER_RE.search(b):
            quantified_count += 1
        words = b.split()
        first_word = re.sub(r"[^a-z-]", "", words[0].lower()) if words else ""
        if first_word in STRONG_ACTION_VERBS:
            action_verb_count += 1
        if 8 <= len(words) <= 28:
            concise_count += 1
        b_low = b.lower()
        if any(wp in b_low for wp in WEAK_PHRASES):
            weak_count += 1

    n_b = max(len(bullets), 1)
    quant_ratio = quantified_count / n_b if bullets else (0.5 if METRIC_RE.search(resume_text) else 0.0)
    verb_ratio = action_verb_count / n_b if bullets else 0.35
    concise_ratio = concise_count / n_b if bullets else 0.6

    detected_sections = [s for s in STANDARD_SECTIONS if re.search(rf"\b{s}\b", lower)]
    section_completeness = min(len(detected_sections) / 4.0, 1.0)

    words = resume_text.split()
    wc = len(words)
    # Optimal single/two-page engineering resume sweet spot: 250-750 words
    if 250 <= wc <= 750:
        readability = 0.92
    elif 150 <= wc < 250 or 750 < wc <= 1050:
        readability = 0.74
    else:
        readability = 0.52

    all_metrics = list(dict.fromkeys(m.group(0).strip() for m in METRIC_RE.finditer(resume_text)))

    return ResumeFeatures(
        skills_found=skills_found,
        matched_jd_skills=matched_jd_skills,
        missing_jd_skills=missing_jd_skills,
        skill_overlap_ratio=round(skill_overlap_ratio, 4),
        quantified_bullet_ratio=round(quant_ratio, 4),
        action_verb_ratio=round(verb_ratio, 4),
        weak_phrase_count=weak_count,
        section_completeness=round(section_completeness, 4),
        detected_sections=detected_sections,
        readability_score=round(readability, 4),
        bullet_conciseness_ratio=round(concise_ratio, 4),
        word_count=wc,
        bullets_analyzed=len(bullets),
        has_email=bool(EMAIL_RE.search(resume_text)),
        has_phone=bool(PHONE_RE.search(resume_text)),
        has_profile_link=bool(URL_RE.search(resume_text)),
        date_spans_detected=len(YEAR_RANGE_RE.findall(resume_text)),
        metrics_detected=all_metrics[:12],
    )


def verify_numerical_grounding(
    candidate_rewrite: str,
    source_texts: list[str],
) -> dict[str, object]:
    """Anti-hallucination verifier checking every numeric metric exists in source inputs."""
    source_blob = " ".join(source_texts).lower()
    allowed_numbers = set(STANDALONE_METRIC_NUM_RE.findall(source_blob))
    output_numbers = STANDALONE_METRIC_NUM_RE.findall(candidate_rewrite.lower())
    ungrounded = [n for n in output_numbers if n not in allowed_numbers]
    total = len(output_numbers)
    grounded_ratio = 1.0 if total == 0 else (total - len(ungrounded)) / total
    return {
        "is_grounded": len(ungrounded) == 0,
        "output_numbers": output_numbers,
        "ungrounded_numbers": ungrounded,
        "grounded_ratio": round(grounded_ratio, 4),
    }
