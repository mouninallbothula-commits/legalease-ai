# LegalEase AI

Intelligent legal document analysis and plain-language interpretation using grounded Retrieval-Augmented Generation (RAG), clause-aware embeddings, verifiable page citations, and multi-format report exports.

## Live Application

- **Published / Shared App URL:** [https://ais-pre-q6crn35vpsrgtftdxv3jh4-1038654245942.asia-northeast1.run.app](https://ais-pre-q6crn35vpsrgtftdxv3jh4-1038654245942.asia-northeast1.run.app) *(activates after publishing the app in AI Studio)*
- **Development App URL:** [https://ais-dev-q6crn35vpsrgtftdxv3jh4-1038654245942.asia-northeast1.run.app](https://ais-dev-q6crn35vpsrgtftdxv3jh4-1038654245942.asia-northeast1.run.app) *(live while the AI Studio workspace is active)*

> Note: Uploaded documents are saved at runtime in `data/store.json`, which is excluded from version control via `.gitignore`. Two realistic sample contracts (a SaaS Master Services Agreement and a Residential Lease Agreement) are preloaded automatically on first launch.

---

## Key Capabilities & Curriculum Mapping

| Objective | Capability in This Application |
| :--- | :--- |
| **01. Requirements & Ingestion Challenges** | Multi-format upload supporting **PDF** (digital & scanned), **DOCX**, **TXT/MD**, and **images** (`PNG`, `JPG`, `WEBP`). Low-text/scanned PDFs and images automatically route through **Gemini multimodal OCR** to extract verbatim page-by-page text. |
| **02. Semantic Processing & RAG Architecture** | Clause-aware segmentation preserves exact section IDs, headings, and page numbers. Chunks are indexed with dense vector embeddings (`gemini-embedding-2`) and retrieved using **hybrid cosine similarity + BM25 lexical scoring** with transparent score reporting. |
| **03. AI Legal Analysis Capabilities** | Automated executive summaries, plain-language clause translations, original-vs-simplified side-by-side comparisons, legal terminology glossary, party-wise obligation mapping, chronological deadline tracking, risk classification (`High` / `Medium` / `Low`), and grounded conversational Q&A. |
| **04. Groundedness & Safety Evaluation** | Interactive **Evaluation Lab** running a 5-case audit covering factual retrieval, numeric/deadline extraction, legal terminology context, out-of-context refusal, and adversarial prompt-injection resistance. |
| **05. Integrated Dashboard & Reporting** | Full-stack workspace with clickable inline `[Page X, §Y]` source citations opening a verbatim page viewer, plus downloadable reports in **PDF**, **DOCX**, and **TXT** formats with selectable sections. |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons
- **Backend:** Node.js, Express (`server.ts`), TypeScript (`tsx` in dev, `esbuild` bundle in production)
- **AI & Embeddings:** `@google/genai` (server-side only) using `gemini-helium` via Interactions API and `gemini-embedding-2` via `embedContent`
- **Document Parsing & Generation:** `unpdf` (PDF text extraction), `mammoth` (DOCX text extraction), `multer` (in-memory multipart uploads), `pdf-lib` (PDF export), `docx` (Word export)

---

## Project Structure

```text
├── index.html                        # HTML entry point & Google Fonts (Source Serif 4, Plus Jakarta Sans, IBM Plex Mono)
├── server.ts                         # Express API server & Vite middleware / static production host
├── server/
│   ├── gemini.ts                     # Shared server-side @google/genai client & retry/error helpers
│   ├── documentProcessor.ts          # Multi-format parser, Gemini OCR fallback & clause-aware chunker
│   ├── vectorStore.ts                # Persistent JSON store, embeddings & hybrid vector/BM25 retrieval
│   ├── ragEngine.ts                  # Structured analysis, grounded cited Q&A & 5-case evaluation lab
│   ├── reportGenerator.ts            # PDF, DOCX & TXT report builders
│   └── sampleDocuments.ts            # Preloaded SaaS MSA & Residential Lease sample documents
└── src/
    ├── App.tsx                       # Workspace shell, navigation sidebar & drawers
    ├── api.ts                        # Typed frontend API client
    ├── types.ts                      # Shared TypeScript interfaces
    └── components/
        ├── DocumentsView.tsx         # Drag-and-drop upload, OCR toggle & document library
        ├── OverviewView.tsx          # Executive summary, metadata strip & risk profile
        ├── ClauseExplorerView.tsx    # Clauses, vector search sandbox, glossary & page reader
        ├── ObligationsDeadlinesView.tsx # Party-wise obligations & deadline schedule
        ├── GroundedQaView.tsx        # Cited RAG chat with Top-K & similarity threshold controls
        ├── EvaluationLabView.tsx     # Groundedness & guardrail test runner
        ├── ExportReportView.tsx      # Configurable PDF/DOCX/TXT report exporter
        ├── SourcePageDrawer.tsx      # Verbatim source page viewer with quote highlighting
        ├── CurriculumModal.tsx       # 5-objective curriculum roadmap drawer
        └── CitationText.tsx          # XSS-safe clickable inline citation renderer
```

---

## Local Development

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

### 3. Run in Development

```bash
npm run dev
```

The Express server and Vite middleware start at `http://localhost:3000`.

### 4. Build & Run for Production

```bash
npm run build
npm start
```

### 5. Type Check

```bash
npm run lint
```

---

## API Endpoints

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health and AI configuration status |
| `GET` | `/api/documents` | List indexed document summaries |
| `GET` | `/api/documents/:id` | Get full document record (excluding raw embedding vectors) |
| `POST` | `/api/documents/upload` | Upload & ingest PDF, DOCX, TXT, or image (15 MB cap, optional `forceOcr`) |
| `POST` | `/api/documents/:id/index` | Rebuild dense vector embeddings for a document |
| `POST` | `/api/documents/:id/analyze` | Run structured plain-language contract analysis |
| `POST` | `/api/documents/:id/search` | Hybrid semantic + BM25 chunk retrieval preview |
| `POST` | `/api/documents/:id/ask` | Grounded RAG Q&A with citations & refusal guardrails |
| `DELETE` | `/api/documents/:id/qa` | Clear Q&A transcript |
| `POST` | `/api/documents/:id/evaluate` | Run 5-case groundedness & safety evaluation suite |
| `POST` | `/api/documents/:id/report` | Generate and download `pdf`, `docx`, or `txt` report |
| `DELETE` | `/api/documents/:id` | Delete a document from the workspace |

---

## Safeguards & Disclaimer

- **Server-Side API Key:** `GEMINI_API_KEY` is used exclusively on the Express backend and never sent to the browser.
- **Upload Controls:** Multipart uploads are held in memory with a 15 MB limit, format/extension allowlist, and sanitized filenames.
- **Anti-Hallucination & Safe Rendering:** All model outputs and citations are rendered safely without raw HTML injection, citations are verified against actual page counts, and unsupported or adversarial prompts trigger explicit refusals.
- **Legal Disclaimer:** LegalEase AI provides informational plain-language interpretation grounded in uploaded text only. It does **not** constitute formal legal advice.
