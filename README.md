# Fake Document Detector

**Full-stack document forgery screening.** Upload a PDF and get a risk score with the reasons behind it.

A three-service portfolio project: a vanilla JavaScript front end, an Express + PostgreSQL API, and a Python analysis service that combines metadata checks, text rules, OCR, image forensics and a machine-learning model.

[![CI](https://github.com/manishabalagani/fake-document-detector/actions/workflows/ci.yml/badge.svg)](https://github.com/manishabalagani/fake-document-detector/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.12](https://img.shields.io/badge/python-3.12-blue.svg)](ml-service/requirements.txt)
[![Node 20](https://img.shields.io/badge/node-20-green.svg)](backend/package.json)

> **This is not a fraud detector.** It reports risk indicators for a human to review. A "genuine" result does not prove a document is real, and a "suspicious" result does not prove it is forged. See [Limitations](#limitations).

---

## Table of contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Analysis pipeline](#analysis-pipeline)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Machine-learning model](#machine-learning-model)
- [Tests and CI](#tests-and-ci)
- [Reading a result](#reading-a-result)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [License](#license)

---

## What it does

| Feature | Detail |
| --- | --- |
| Secure accounts | Registration and login with bcrypt password hashing and JWT sessions |
| Document upload | PDF upload with type, size (10 MB) and signature checks |
| Five analysis layers | Metadata, text rules, OCR fallback, image quality, tampering heuristics |
| Separate ML model | Random forest trained on the nine features the analyzers produce |
| Explainable output | Every result comes with the findings that raised the score |
| Per-user history | Each account sees only its own documents and analyses |
| Responsive UI | Landing page, auth, dashboard with live statistics, upload, history, result |

The front end is plain HTML, CSS and JavaScript. There is no build step and no framework.

## Screenshots

![Landing page](docs/screenshot-home.png)

*Landing page. The dashboard, upload, history and result pages use the same design system and a light/dark toggle.*

## Architecture

```mermaid
flowchart LR
    A["Browser<br/>HTML, CSS, JS"] -->|"JWT + multipart PDF"| B["Express API<br/>Node 20"]
    B -->|"Sequelize"| C[("PostgreSQL")]
    B -->|"POST /analyze"| D["FastAPI analysis service<br/>Python 3.12"]
    D --> E["Metadata analyzer"]
    D --> F["Text rules + OCR fallback"]
    D --> G["Image quality + tampering"]
    D --> H["Random forest model"]
    E --> I["Weighted risk engine"]
    F --> I
    G --> I
    H --> I
    I -->|"score, level, confidence, findings"| B
```

The API stores the result and returns a short explanation to the browser. The analysis service is stateless: it renders each PDF, runs the analyzers, and deletes the temporary file.

## Analysis pipeline

`ml-service/services/document_analyzer.py` runs the following steps for every PDF:

1. **Read the PDF** with `pypdf` and collect page count and metadata.
2. **Extract text.** If the extracted text is shorter than 20 characters, fall back to Tesseract OCR.
3. **Metadata analysis.** Flags missing creator or producer, missing metadata, invalid page count, and a modification date earlier than the creation date.
4. **Text analysis.** Detects the document type (certificate, invoice, marksheet, allotment order), extracts key fields, checks required fields, validates dates, looks for repeated lines and measures text quality.
5. **Image analysis.** Renders pages with Poppler and measures brightness, contrast, Laplacian blur, edge density and noise.
6. **Tampering analysis.** Divides each page into a 4×4 grid and compares local noise and edge variation across regions. Uneven variation is an anomaly signal.
7. **Machine learning.** Builds nine numeric features and calls the trained random forest.
8. **Risk engine.** Combines the layers with fixed weights and produces a score, a level and human-readable findings.

### Risk weights

| Layer | Weight | Meaning |
| --- | --- | --- |
| Metadata | 20% | Inconsistent or missing PDF metadata |
| Text | 25% | Missing fields, bad dates, repeated text |
| Image quality | 15% | Low sharpness, contrast or brightness |
| Tampering | 40% | Uneven noise and edge variation |

| Score | Level |
| --- | --- |
| 0 – 29.9 | `LOW` |
| 30 – 59.9 | `MEDIUM` |
| 60 – 100 | `HIGH` |

The engine also reports a separate **analysis confidence**. A blurry scan lowers confidence, because the analyzers have less to work with.

## Tech stack

| Layer | Tools |
| --- | --- |
| Front end | HTML5, CSS3, plain JavaScript (fetch, localStorage sessions) |
| API | Node 20, Express 5, Sequelize, PostgreSQL, JWT, bcrypt, multer |
| Analysis | Python 3.12, FastAPI, pypdf, pdf2image + Poppler, OpenCV, Tesseract, scikit-learn, pandas |
| Testing | pytest and FastAPI TestClient (48 tests), Node syntax checks |
| Delivery | Docker, Docker Compose, GitHub Actions |

## Repository layout

```
fake-document-detector/
├── backend/                  # Express REST API
│   ├── config/               # Sequelize connection
│   ├── controllers/          # Auth, document and analysis handlers
│   ├── middleware/           # JWT guard, upload filter, error handler
│   ├── models/               # User, Document, Analysis
│   ├── routes/               # /api/auth, /api/documents, /api/analysis
│   └── services/             # Calls the Python analysis service
├── frontend/                 # Static site, no build step
│   ├── css/  js/  images/
│   └── *.html
├── ml-service/               # FastAPI analysis service
│   ├── models/
│   │   ├── trained/          # Committed .joblib model
│   │   └── training/         # Dataset and training script
│   ├── services/             # One module per analyzer, plus the risk engine
│   └── tests/                # pytest suite
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Quick start

### Option A: Docker Compose (database, analysis service and API)

```bash
git clone https://github.com/manishabalagani/fake-document-detector.git
cd fake-document-detector
docker compose up --build
```

- API: <http://127.0.0.1:3000>
- API health: <http://127.0.0.1:3000/api/health>
- Analysis service docs: <http://127.0.0.1:8000/docs>

Open the front end separately, for example with `npx serve frontend` or `python -m http.server 5500 --directory frontend`.

### Option B: Run each service

**1. PostgreSQL**

Create a database named `fake_document_detector`.

**2. Analysis service**

```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate           # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Poppler and Tesseract must be installed for page rendering and OCR:

- Ubuntu/Debian: `sudo apt install poppler-utils tesseract-ocr`
- macOS: `brew install poppler tesseract`
- Windows: install the Poppler and Tesseract builds, then set `POPPLER_PATH` and `TESSERACT_CMD` (see [Configuration](#configuration)).

PDF text extraction, image quality and the ML model work without them. OCR and tampering checks need them.

**3. API**

```bash
cd backend
cp .env.example .env                # then fill in the values
npm install
npm run dev
```

**4. Front end**

```bash
npx serve frontend                  # or any static file server
```

The front end calls `http://127.0.0.1:3000/api` by default. To point it at a deployed API, set `window.API_BASE_URL` before `js/api.js` loads, or edit `API_BASE_URL` in `frontend/js/api.js`.

## Configuration

### Backend (`backend/.env`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | API port |
| `NODE_ENV` | No | `development` | Reported by the health endpoint |
| `DB_NAME` | Yes | – | PostgreSQL database |
| `DB_USER` | Yes | – | PostgreSQL user |
| `DB_PASSWORD` | Yes | – | PostgreSQL password |
| `DB_HOST` | Yes | – | PostgreSQL host |
| `DB_PORT` | No | `5432` | PostgreSQL port |
| `JWT_SECRET` | Yes | – | Signing key for session tokens |
| `ML_SERVICE_URL` | Yes | – | Base URL of the analysis service |

The API refuses to start when a required variable is missing.

### Analysis service

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8000` | Uvicorn port (used by the Dockerfile) |
| `POPPLER_PATH` | system PATH | Poppler `bin` directory on Windows |
| `TESSERACT_CMD` | system PATH | Tesseract executable on Windows |

## API reference

Base URL: `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Service status and uptime |
| `POST` | `/auth/register` | No | Create an account |
| `POST` | `/auth/login` | No | Get a JWT (valid for 1 day) |
| `POST` | `/documents/upload` | Yes | Upload a PDF (form field `document`) |
| `GET` | `/documents/my-documents` | Yes | List own documents with their analysis |
| `POST` | `/analysis/:documentId` | Yes | Analyze a document (synchronous) |
| `GET` | `/analysis/:documentId` | Yes | Read a stored analysis |

### Example

```bash
# Register
curl -X POST http://127.0.0.1:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"secret123"}'

# Login and keep the token
TOKEN=$(curl -s -X POST http://127.0.0.1:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"secret123"}' | jq -r .token)

# Upload, then analyze
curl -X POST http://127.0.0.1:3000/api/documents/upload \
  -H "Authorization: Bearer $TOKEN" -F "document=@document.pdf"

curl -X POST http://127.0.0.1:3000/api/analysis/1 \
  -H "Authorization: Bearer $TOKEN"
```

Analysis response:

```json
{
  "success": true,
  "message": "Document analysis completed",
  "analysis": {
    "id": 1,
    "documentId": 1,
    "result": "suspicious",
    "confidence": 87,
    "reason": "Machine-learning verdict: SUSPICIOUS.\nRule-based risk: HIGH (72.4/100).\nAnalysis confidence: 80%.\nFindings:\n- Strong visual anomaly detected on page 1."
  }
}
```

Error responses always use `{ "success": false, "message": "..." }`. Upload errors are `413` (file too large) and `415` (not a PDF). Analysis failures are `502` with the reason.

## Machine-learning model

| Property | Value |
| --- | --- |
| Algorithm | `RandomForestClassifier` (200 trees, balanced class weights, `random_state=42`) |
| Features | metadata score, text score, missing-field count, repeated-text count, text length, average blur, average contrast, average brightness, tampering score |
| Training data | `ml-service/models/training/dataset.csv` |
| Artifact | `ml-service/models/trained/document_detector.joblib` |

Train or retrain:

```bash
cd ml-service
python models/training/train_model.py
```

Reported metrics on the current dataset: accuracy, precision, recall and F1 all **1.00**.

**Read that number carefully.** The committed dataset has 12 synthetic rows, so the test split is 3 rows. A perfect score shows that the pipeline trains and predicts correctly. It does **not** show real-world accuracy, and the model is not suitable for production decisions.

Most influential features: `metadata_score`, `text_score`, `average_brightness`, `tampering_score`, `missing_field_count`.

## Tests and CI

```bash
cd ml-service
pip install -r requirements-dev.txt
pytest
```

66 tests in total: 48 in the analysis service and 18 API tests (Jest + Supertest) in the backend.

The backend tests run against an in-memory SQLite database, so no PostgreSQL is needed.

The analysis-service tests cover:

- each analyzer, including edge cases such as empty text, missing metadata and invalid images
- the risk engine weights, thresholds and findings
- the ML predictor, including default feature values and probability bounds
- the full pipeline, with OCR and PDF rendering mocked
- the HTTP layer: health, `/model-info`, file type, empty file, missing PDF signature and pipeline errors

GitHub Actions runs the same suite on every push, plus `node --check` on every backend file. See [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Reading a result

| Output | Meaning |
| --- | --- |
| `result` | `genuine` or `suspicious`, from the ML prediction |
| `confidence` | Model probability for the chosen class, as a percentage |
| `risk_score` | Weighted rule score, 0–100 (independent of the ML model) |
| `risk_level` | `LOW`, `MEDIUM` or `HIGH` |
| `analysis_confidence` | How much usable input the analyzers had |
| `findings` | The specific signals that raised the score |

The ML result and the rule score can disagree. That is useful: it shows when a document looks unusual visually but passes the field and metadata checks, or the opposite.

## Deploying on Render

The repository includes a [`render.yaml`](render.yaml) blueprint. It creates a PostgreSQL database, the Python ML service (Docker, with Poppler and Tesseract), the Node backend, and the static frontend.

1. In the Render dashboard, choose **New > Blueprint** and point it at this repository.
2. Set `ML_SERVICE_URL` on the backend service to the ML service URL, for example `https://fdd-ml-service.onrender.com`.
3. Set `API_BASE_URL` on the frontend service to the backend URL plus `/api`, for example `https://fdd-backend.onrender.com/api`.
4. Redeploy the backend and frontend after setting those values.

The backend reads `DATABASE_URL` automatically, so no individual database variables are needed on Render.

## Limitations

- **PDF only.** The analyzers work on rendered PDF pages. Image input is not supported end to end.
- **Small demonstration dataset.** The model is trained on 12 synthetic rows. Treat the ML output as a demonstration.
- **Heuristics, not forensics.** Noise and edge variation, missing fields and date checks are indicators. They cannot prove manipulation.
- **Synchronous analysis.** A large PDF keeps the HTTP request open. There is no job queue.
- **OCR quality depends on Tesseract** and on the scan quality.
- **No rate limiting or file retention policy** yet. Uploaded PDFs stay in `backend/uploads`.

## Roadmap

- [ ] Larger labelled dataset and cross-validation
- [ ] Background job queue for long documents
- [ ] JPEG and PNG input through image-to-PDF conversion
- [ ] Delete endpoint and a file retention policy
- [ ] Rate limiting and request logging
- [ ] Frontend deployment configuration for a hosted API

## License

[MIT](LICENSE) © 2026 Manisha Balagani
