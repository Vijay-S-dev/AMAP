# AMAP backend

The FastAPI backend serves the worker, supervisor, and administrator interfaces. Routes receive requests, services apply workflow rules, and repositories read and write PostgreSQL records. Application setup and error handlers live in `app/`. Request logging, rate limiting, and response headers live in `middleware/`.

## Run locally

For the full demo, use the [Docker quickstart](../README.md#quickstart). For native development, use Python 3.11 and PostgreSQL 16. From the repository root, activate a Python virtual environment and install dependencies.

```sh
python -m pip install -r backend/requirements.txt
```

Create a local database and export its connection string as `DATABASE_URL` in your shell so that the migration and seed commands can read it. The application also reads a `.env` file at the repository root. See the [environment template](../.env.example) for configuration names, including `JWT_SECRET_KEY` and `CORS_ALLOWED_ORIGINS`.

```sh
python scripts/migrate.py
python scripts/seed.py
```

For speech recognition, run `python scripts/prefetch_vosk_models.py` from the repository root.

## Tests

From the `backend/` directory, run `python -m pytest -q` against a dedicated, migrated and seeded test database.

Run targeted suites:
```bash
# All 20 Security Criteria Audit
python -m pytest tests/test_security_audit_all_20.py -v

# Full-Stack End-to-End Lifecycle & WCAG Accessibility
python -m pytest tests/test_e2e_full_lifecycle.py tests/test_accessibility_compliance.py -v

# Multimodal & Adaptation Pipeline
python -m pytest tests/test_multimodal_processing.py tests/test_personalization_pipeline.py -v
```

---

## Development server

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Open `http://127.0.0.1:8000/docs` to view the interactive Swagger/OpenAPI documentation.
