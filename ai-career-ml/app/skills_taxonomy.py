"""Curated skill taxonomy, action-verb lexicon, and role corpus for hybrid NLP/ML."""

SKILL_TAXONOMY: list[str] = [
    # Languages
    "Python", "TypeScript", "JavaScript", "Java", "C++", "C#", "Go", "Rust",
    "SQL", "R", "Scala", "Kotlin", "Swift", "PHP", "Bash",
    # AI / ML / Data Science
    "PyTorch", "TensorFlow", "Scikit-Learn", "XGBoost", "LightGBM", "Keras",
    "HuggingFace", "Transformers", "LangChain", "LlamaIndex", "RAG",
    "Fine-Tuning", "LoRA", "PEFT", "NER", "NLP", "Computer Vision",
    "OpenCV", "FAISS", "Pinecone", "Weaviate", "ChromaDB", "Vector Search",
    "Embeddings", "Sentence-BERT", "BM25", "SHAP", "MLflow", "Weights & Biases",
    "Pandas", "NumPy", "SciPy", "Matplotlib", "Spark", "Kafka", "Airflow",
    "dbt", "Snowflake", "BigQuery", "Data Engineering", "Feature Engineering",
    "Gemini", "OpenAI", "LLM", "Prompt Engineering",
    # Frontend & Mobile
    "React", "Next.js", "Vue", "Angular", "Redux", "Tailwind CSS",
    "HTML", "CSS", "Vite", "GraphQL", "WebSockets", "React Native", "Flutter",
    # Backend & APIs
    "Node.js", "Express", "FastAPI", "Django", "Flask", "Spring Boot",
    "REST API", "gRPC", "Microservices", "JWT", "OAuth", "Webhooks",
    # Databases
    "PostgreSQL", "MongoDB", "MySQL", "Redis", "Elasticsearch", "DynamoDB",
    "SQLite", "Supabase", "Prisma", "Mongoose",
    # Cloud & DevOps
    "AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform", "CI/CD",
    "GitHub Actions", "Jenkins", "Linux", "Nginx", "Prometheus", "Grafana",
    "Git", "System Design", "Distributed Systems", "TDD", "Unit Testing",
]

STRONG_ACTION_VERBS: set[str] = {
    "accelerated", "architected", "automated", "built", "calibrated",
    "consolidated", "created", "decreased", "delivered", "deployed",
    "designed", "developed", "diagnosed", "drove", "eliminated",
    "engineered", "enhanced", "established", "evaluated", "executed",
    "expanded", "fine-tuned", "generated", "hardened", "implemented",
    "improved", "increased", "integrated", "launched", "led",
    "migrated", "minimized", "modeled", "optimized", "orchestrated",
    "overhauled", "pioneered", "predicted", "processed", "productionized",
    "quantified", "ranked", "re-architected", "reduced", "refactored",
    "resolved", "scaled", "shipped", "simplified", "spearheaded",
    "standardized", "streamlined", "trained", "transformed", "tuned",
}

WEAK_PHRASES: tuple[str, ...] = (
    "worked on", "helped with", "responsible for", "assisted in",
    "participated in", "familiar with", "duties included", "involved in",
)

STANDARD_SECTIONS: tuple[str, ...] = (
    "summary", "experience", "education", "skills", "projects", "certifications",
)

ROLE_TEMPLATES: list[dict[str, str]] = [
    {
        "title": "Senior AI / ML Engineer",
        "domain": "ML Systems & Applied GenAI",
        "text": (
            "Python PyTorch Scikit-Learn HuggingFace Transformers LoRA fine-tuning "
            "RAG FAISS vector search BM25 embeddings FastAPI Docker MLflow SHAP "
            "model evaluation precision recall F1 NDCG latency optimization"
        ),
    },
    {
        "title": "Machine Learning Engineer (NLP / RAG)",
        "domain": "Natural Language Processing",
        "text": (
            "Python NLP NER BERT Sentence-BERT LangChain LLM prompt engineering "
            "vector database retrieval augmented generation evaluation hallucination "
            "guardrails FastAPI distributed inference PyTorch"
        ),
    },
    {
        "title": "Data Scientist",
        "domain": "Predictive Modeling & Analytics",
        "text": (
            "Python SQL Pandas NumPy SciPy Scikit-Learn XGBoost LightGBM SHAP "
            "feature engineering A/B testing hypothesis testing regression "
            "classification BigQuery Snowflake data visualization"
        ),
    },
    {
        "title": "Full-Stack Software Engineer",
        "domain": "Product Web Engineering",
        "text": (
            "TypeScript React Next.js Node.js Express PostgreSQL MongoDB Redis "
            "REST API GraphQL Tailwind CSS Docker GitHub Actions CI/CD JWT OAuth "
            "unit testing performance optimization"
        ),
    },
    {
        "title": "Backend Distributed Systems Engineer",
        "domain": "Core Platform & Infrastructure",
        "text": (
            "Node.js Go Java Python PostgreSQL Redis Kafka microservices gRPC "
            "Kubernetes AWS Docker distributed systems rate limiting webhooks "
            "high availability p95 latency optimization"
        ),
    },
    {
        "title": "MLOps / AI Platform Engineer",
        "domain": "ML Infrastructure",
        "text": (
            "Docker Kubernetes Terraform AWS GCP MLflow CI/CD FastAPI Prometheus "
            "Grafana Python model serving batch inference monitoring drift detection "
            "feature store Linux"
        ),
    },
    {
        "title": "Data Engineer",
        "domain": "Data Pipelines & Warehousing",
        "text": (
            "Python SQL Spark Airflow Kafka dbt Snowflake BigQuery PostgreSQL "
            "AWS ETL data modeling schema design warehouse performance tuning"
        ),
    },
]
