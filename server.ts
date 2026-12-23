import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { LegalDocumentRecord, ReportExportOptions } from './src/types';
import { processUploadedDocument } from './server/documentProcessor';
import { formatGeminiError, isGeminiConfigured } from './server/gemini';
import {
  analyzeDocumentWithGemini,
  answerGroundedQuestion,
  runGroundedEvaluation,
} from './server/ragEngine';
import {
  generateDocxReport,
  generatePdfReport,
  generateTxtReport,
} from './server/reportGenerator';
import {
  deleteDocumentById,
  embedDocumentChunks,
  getDocumentById,
  listDocumentSummaries,
  retrieveRelevantChunks,
  saveDocument,
} from './server/vectorStore';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '2mb' }));

// Safe in-memory multipart upload with strict 15 MB cap
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1,
  },
});

function sanitizeFileName(raw: string): string {
  return path
    .basename(raw || 'document.txt')
    .replace(/[^\w.\-\s()]/g, '_')
    .trim()
    .slice(0, 120);
}

// Health & capabilities (no secrets exposed)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: isGeminiConfigured(),
  });
});

// List all documents (lightweight summaries)
app.get('/api/documents', (_req, res) => {
  res.json({ documents: listDocumentSummaries() });
});

// Get full document detail (omitting raw embedding vectors to keep payloads crisp)
app.get('/api/documents/:id', (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const safeDoc: LegalDocumentRecord = {
    ...doc,
    chunks: doc.chunks.map(({ embedding: _emb, ...rest }) => ({
      ...rest,
      embeddingModel: rest.embeddingModel,
    })),
  };
  res.json({
    document: safeDoc,
    embeddedChunkCount: doc.chunks.filter((c) => Array.isArray(c.embedding) && c.embedding.length > 0).length,
  });
});

// Upload & ingest a new legal document (PDF, DOCX, TXT, PNG, JPG, WEBP)
app.post('/api/documents/upload', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded. Select a PDF, DOCX, TXT, PNG, JPG, or WEBP file.' });
      return;
    }

    const safeName = sanitizeFileName(file.originalname);
    const titleRaw = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const title = (titleRaw || safeName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')).slice(0, 120);
    const forceOcr = req.body?.forceOcr === 'true';
    const docId = `doc-${crypto.randomUUID().slice(0, 8)}`;

    const processed = await processUploadedDocument(
      docId,
      file.buffer,
      safeName,
      file.mimetype,
      forceOcr
    );

    const record: LegalDocumentRecord = {
      id: docId,
      title,
      fileName: safeName,
      format: processed.format,
      pageCount: processed.pages.length,
      wordCount: processed.wordCount,
      extractionMethod: processed.extractionMethod,
      usedOcr: processed.usedOcr,
      isSample: false,
      uploadedAt: new Date().toISOString(),
      pages: processed.pages,
      chunks: processed.chunks,
      embeddingStatus: 'pending',
      qaHistory: [],
    };

    saveDocument(record);

    // Index dense vector embeddings immediately if Gemini key is configured
    const embedResult = await embedDocumentChunks(record);

    const safeDoc: LegalDocumentRecord = {
      ...record,
      chunks: record.chunks.map(({ embedding: _emb, ...rest }) => rest),
    };

    res.status(201).json({
      document: safeDoc,
      embeddedChunkCount: embedResult.embeddedCount,
      warning: embedResult.warning,
    });
  } catch (err) {
    res.status(400).json({ error: formatGeminiError(err) });
  }
});

// Re-index dense embeddings for an existing document
app.post('/api/documents/:id/index', async (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const embedResult = await embedDocumentChunks(doc);
  res.json({
    embeddingStatus: embedResult.status,
    embeddedChunkCount: embedResult.embeddedCount,
    totalChunks: doc.chunks.length,
    warning: embedResult.warning,
  });
});

// Run full structured AI contract analysis
app.post('/api/documents/:id/analyze', async (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  try {
    const analysis = await analyzeDocumentWithGemini(doc);
    // Ensure vectors are indexed too
    await embedDocumentChunks(doc);
    res.json({ analysis, embeddingStatus: doc.embeddingStatus });
  } catch (err) {
    res.status(502).json({ error: formatGeminiError(err) });
  }
});

// Semantic chunk search preview (Clause Explorer / RAG Retrieval debugger)
app.post('/api/documents/:id/search', async (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (!query) {
    res.status(400).json({ error: 'Query text is required.' });
    return;
  }
  const topK = Number(req.body?.topK) || 5;
  const minSimilarity = Number(req.body?.minSimilarity);
  const threshold = Number.isFinite(minSimilarity) ? Math.max(0, Math.min(0.95, minSimilarity)) : 0.1;

  try {
    const results = await retrieveRelevantChunks(doc, query, topK, threshold);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: formatGeminiError(err) });
  }
});

// Grounded conversational RAG Q&A
app.post('/api/documents/:id/ask', async (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 1000) {
    res.status(400).json({ error: 'Please provide a question between 1 and 1,000 characters.' });
    return;
  }
  const topK = Math.max(1, Math.min(8, Number(req.body?.topK) || 4));
  const rawMin = Number(req.body?.minSimilarity);
  const minSimilarity = Number.isFinite(rawMin) ? Math.max(0, Math.min(0.9, rawMin)) : 0.25;

  try {
    const result = await answerGroundedQuestion(doc, question, topK, minSimilarity, true);
    res.json(result);
  } catch (err) {
    res.status(502).json({ error: formatGeminiError(err) });
  }
});

// Clear Q&A transcript for a document
app.delete('/api/documents/:id/qa', (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  doc.qaHistory = [];
  saveDocument(doc);
  res.json({ ok: true });
});

// Run Objective 4 Groundedness & Guardrail Evaluation Suite
app.post('/api/documents/:id/evaluate', async (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  try {
    const report = await runGroundedEvaluation(doc);
    res.json({ report });
  } catch (err) {
    res.status(502).json({ error: formatGeminiError(err) });
  }
});

// Delete a document
app.delete('/api/documents/:id', (req, res) => {
  const deleted = deleteDocumentById(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  res.json({ ok: true });
});

// Generate and download real PDF, DOCX, or TXT report
app.post('/api/documents/:id/report', async (req, res) => {
  const doc = getDocumentById(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  const body = req.body ?? {};
  const format = body.format === 'docx' || body.format === 'txt' ? body.format : 'pdf';
  const options: ReportExportOptions = {
    format,
    includeExecutiveSummary: body.includeExecutiveSummary !== false,
    includeRiskClauses: body.includeRiskClauses !== false,
    includeObligations: body.includeObligations !== false,
    includeDeadlines: body.includeDeadlines !== false,
    includeGlossary: body.includeGlossary !== false,
    includeQaTranscript: Boolean(body.includeQaTranscript),
    includeEvaluation: Boolean(body.includeEvaluation),
  };

  try {
    const baseName = sanitizeFileName(doc.title).replace(/\s+/g, '_') || 'LegalEase_Report';
    if (format === 'txt') {
      const buf = await generateTxtReport(doc, options);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}_Report.txt"`);
      res.send(buf);
      return;
    }
    if (format === 'docx') {
      const buf = await generateDocxReport(doc, options);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}_Report.docx"`);
      res.send(buf);
      return;
    }
    const buf = await generatePdfReport(doc, options);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${baseName}_Report.pdf"`);
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: formatGeminiError(err) });
  }
});

// Handle multer upload errors cleanly
app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File exceeds the 15 MB upload limit.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  next(err);
});

async function startServer() {
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html')) &&
      process.argv[1]?.endsWith('dist/server.js'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const cwdDist = path.resolve(process.cwd(), 'dist');
    const distDir = fs.existsSync(path.resolve(cwdDist, 'index.html'))
      ? cwdDist
      : path.dirname(new URL(import.meta.url).pathname);
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LegalEase AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
