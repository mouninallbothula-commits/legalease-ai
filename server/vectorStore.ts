import fs from 'fs';
import path from 'path';
import {
  DocumentChunk,
  LegalDocumentRecord,
  LegalDocumentSummary,
  RetrievalMode,
  RetrievedChunk,
} from '../src/types';
import { EMBEDDING_MODEL, getGeminiClient, isGeminiConfigured, withRetry } from './gemini';
import { buildSampleDocuments } from './sampleDocuments';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'any', 'can', 'had', 'her', 'was',
  'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old',
  'see', 'two', 'way', 'who', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'with',
  'this', 'that', 'from', 'have', 'been', 'will', 'what', 'when', 'where', 'which', 'their',
  'there', 'about', 'after', 'before', 'would', 'could', 'should', 'into', 'than', 'then',
  'does', 'more', 'some', 'such', 'only', 'also', 'over', 'must', 'shall', 'may', 'under',
  'within', 'upon', 'each', 'both', 'other', 'between', 'agreement', 'contract', 'document',
]);

let documentsCache: Map<string, LegalDocumentRecord> | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): Map<string, LegalDocumentRecord> {
  if (documentsCache) return documentsCache;
  documentsCache = new Map();
  try {
    ensureDataDir();
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as LegalDocumentRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        for (const doc of parsed) {
          if (doc && typeof doc.id === 'string') {
            documentsCache.set(doc.id, doc);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Could not read store.json, initializing fresh workspace store:', err);
  }

  // Always ensure starter sample documents exist on first run
  if (documentsCache.size === 0) {
    for (const sample of buildSampleDocuments()) {
      documentsCache.set(sample.id, sample);
    }
    persistStore();
  }

  return documentsCache;
}

export function persistStore(): void {
  if (!documentsCache) return;
  try {
    ensureDataDir();
    const list = Array.from(documentsCache.values());
    const tmpPath = path.resolve(DATA_DIR, 'store.json.tmp');
    // Double-check resolved paths remain strictly inside DATA_DIR
    if (!tmpPath.startsWith(DATA_DIR + path.sep) || !STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid store path');
    }
    fs.writeFileSync(tmpPath, JSON.stringify(list), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.warn('Failed to persist store.json:', err);
  }
}

export function listDocumentSummaries(): LegalDocumentSummary[] {
  const store = loadStore();
  return Array.from(store.values())
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .map((doc) => {
      const clauses = doc.analysis?.clauses ?? [];
      return {
        id: doc.id,
        title: doc.title,
        fileName: doc.fileName,
        format: doc.format,
        pageCount: doc.pageCount,
        chunkCount: doc.chunks.length,
        embeddedChunkCount: doc.chunks.filter((c) => Array.isArray(c.embedding) && c.embedding.length > 0).length,
        wordCount: doc.wordCount,
        extractionMethod: doc.extractionMethod,
        usedOcr: doc.usedOcr,
        isSample: doc.isSample,
        hasAnalysis: Boolean(doc.analysis),
        riskCounts: {
          high: clauses.filter((c) => c.riskLevel === 'High').length,
          medium: clauses.filter((c) => c.riskLevel === 'Medium').length,
          low: clauses.filter((c) => c.riskLevel === 'Low').length,
        },
        embeddingStatus: doc.embeddingStatus,
        uploadedAt: doc.uploadedAt,
        lastEvaluatedAt: doc.evaluationReport?.runAt,
      };
    });
}

export function getDocumentById(id: string): LegalDocumentRecord | undefined {
  return loadStore().get(id);
}

export function saveDocument(doc: LegalDocumentRecord): void {
  loadStore().set(doc.id, doc);
  persistStore();
}

export function deleteDocumentById(id: string): boolean {
  const deleted = loadStore().delete(id);
  if (deleted) persistStore();
  return deleted;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9$%.\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function computeLexicalScores(query: string, chunks: DocumentChunk[]): Map<string, number> {
  const qTokens = tokenize(query);
  const scores = new Map<string, number>();
  if (qTokens.length === 0 || chunks.length === 0) return scores;

  const avgLen =
    chunks.reduce((sum, c) => sum + Math.max(1, tokenize(c.text).length), 0) / chunks.length;
  const k1 = 1.4;
  const b = 0.72;

  const docFreq = new Map<string, number>();
  const tokenizedChunks = chunks.map((c) => {
    const tokens = tokenize(`${c.heading} ${c.clauseId} ${c.text}`);
    const unique = new Set(tokens);
    for (const u of unique) {
      docFreq.set(u, (docFreq.get(u) ?? 0) + 1);
    }
    return { id: c.id, tokens };
  });

  const N = chunks.length;
  let maxRaw = 0;

  for (const tc of tokenizedChunks) {
    const freq = new Map<string, number>();
    for (const tok of tc.tokens) {
      freq.set(tok, (freq.get(tok) ?? 0) + 1);
    }
    let bm25 = 0;
    const dl = tc.tokens.length || 1;
    for (const qt of qTokens) {
      const df = docFreq.get(qt) ?? 0;
      if (df === 0) continue;
      const tf = freq.get(qt) ?? 0;
      if (tf === 0) continue;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      bm25 += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (dl / avgLen))));
    }
    scores.set(tc.id, bm25);
    if (bm25 > maxRaw) maxRaw = bm25;
  }

  // Normalize into [0, 1] scaled softly by query coverage
  for (const tc of tokenizedChunks) {
    const raw = scores.get(tc.id) ?? 0;
    const norm = maxRaw > 0 ? Math.min(1, raw / Math.max(maxRaw, 2.5)) : 0;
    const uniqueMatches = qTokens.filter((qt) => tc.tokens.includes(qt)).length;
    const coverage = uniqueMatches / qTokens.length;
    scores.set(tc.id, Number((0.6 * norm + 0.4 * coverage).toFixed(4)));
  }

  return scores;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Generates real dense vector embeddings via gemini-embedding-2 in safe batches.
 * Returns count of successfully embedded chunks.
 */
export async function embedDocumentChunks(doc: LegalDocumentRecord): Promise<{
  embeddedCount: number;
  status: 'indexed' | 'lexical-only';
  warning?: string;
}> {
  if (!isGeminiConfigured()) {
    doc.embeddingStatus = 'lexical-only';
    saveDocument(doc);
    return {
      embeddedCount: 0,
      status: 'lexical-only',
      warning: 'Gemini API key is not configured; using lexical BM25 retrieval.',
    };
  }

  const pending = doc.chunks.filter((c) => !Array.isArray(c.embedding) || c.embedding.length === 0);
  if (pending.length === 0) {
    doc.embeddingStatus = 'indexed';
    return { embeddedCount: doc.chunks.length, status: 'indexed' };
  }

  try {
    const ai = getGeminiClient();
    const BATCH_SIZE = 16;
    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const batch = pending.slice(i, i + BATCH_SIZE);
      const inputs = batch.map((c) => `[Page ${c.pageNumber}, ${c.clauseId} ${c.heading}]\n${c.text.slice(0, 2200)}`);

      const result = await withRetry(() =>
        ai.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: inputs,
        })
      );

      const embeddings = (result as any).embeddings ?? [];
      for (let j = 0; j < batch.length; j++) {
        const values = embeddings[j]?.values;
        if (Array.isArray(values) && values.length > 0) {
          batch[j].embedding = values;
          batch[j].embeddingModel = EMBEDDING_MODEL;
        }
      }
    }

    const embeddedCount = doc.chunks.filter((c) => Array.isArray(c.embedding) && c.embedding.length > 0).length;
    doc.embeddingStatus = embeddedCount > 0 ? 'indexed' : 'lexical-only';
    saveDocument(doc);
    return { embeddedCount, status: doc.embeddingStatus };
  } catch (err) {
    const warning = err instanceof Error ? err.message : 'Dense embedding call failed.';
    doc.embeddingStatus = 'lexical-only';
    saveDocument(doc);
    return {
      embeddedCount: 0,
      status: 'lexical-only',
      warning: `Dense vector indexing unavailable (${warning.slice(0, 120)}). Using BM25 lexical retrieval.`,
    };
  }
}

/**
 * Hybrid semantic + lexical retrieval with explicit mode reporting and verifiable citation tags.
 */
export async function retrieveRelevantChunks(
  doc: LegalDocumentRecord,
  query: string,
  topK = 4,
  minSimilarity = 0.25
): Promise<{ chunks: RetrievedChunk[]; mode: RetrievalMode }> {
  const lexicalScores = computeLexicalScores(query, doc.chunks);
  let queryVector: number[] | null = null;
  const hasEmbeddings = doc.chunks.some((c) => Array.isArray(c.embedding) && c.embedding.length > 0);

  if (hasEmbeddings && isGeminiConfigured()) {
    try {
      const ai = getGeminiClient();
      const embRes = await withRetry(
        () =>
          ai.models.embedContent({
            model: EMBEDDING_MODEL,
            contents: [query],
          }),
        1,
        400
      );
      const values = (embRes as any).embeddings?.[0]?.values;
      if (Array.isArray(values) && values.length > 0) {
        queryVector = values;
      }
    } catch {
      queryVector = null;
    }
  }

  const mode: RetrievalMode = queryVector ? 'hybrid-vector-lexical' : 'lexical-fallback';

  const scored: RetrievedChunk[] = doc.chunks.map((c) => {
    const lexicalScore = lexicalScores.get(c.id) ?? 0;
    const vectorScore =
      queryVector && Array.isArray(c.embedding) && c.embedding.length === queryVector.length
        ? Math.max(0, Number(cosineSimilarity(queryVector, c.embedding).toFixed(4)))
        : 0;
    const hybridScore = queryVector
      ? Number((0.72 * vectorScore + 0.28 * lexicalScore).toFixed(4))
      : lexicalScore;

    return {
      id: c.id,
      pageNumber: c.pageNumber,
      clauseId: c.clauseId,
      heading: c.heading,
      text: c.text,
      vectorScore,
      lexicalScore,
      hybridScore,
      citationLabel: `Page ${c.pageNumber}, ${c.clauseId}`,
    };
  });

  scored.sort((a, b) => b.hybridScore - a.hybridScore);
  const clampedK = Math.max(1, Math.min(8, Math.floor(topK)));
  const candidates = scored.slice(0, clampedK);
  const filtered = candidates.filter((c) => c.hybridScore >= minSimilarity);

  // Return top matching candidates (even if below threshold, return them flagged to caller so Q&A can trigger refusal cleanly)
  return {
    chunks: filtered.length > 0 ? filtered : candidates.slice(0, Math.min(2, candidates.length)),
    mode,
  };
}
