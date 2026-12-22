import {
  DocumentAnalysis,
  EvaluationReport,
  LegalDocumentRecord,
  LegalDocumentSummary,
  QaMessage,
  ReportExportOptions,
  RetrievalMode,
  RetrievedChunk,
} from './types';

async function readError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string') return data.error;
  } catch {
    // ignore JSON parse errors
  }
  return `Request failed (${res.status})`;
}

export async function fetchHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchDocuments(): Promise<LegalDocumentSummary[]> {
  const res = await fetch('/api/documents');
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  return data.documents ?? [];
}

export async function fetchDocumentDetail(
  id: string
): Promise<{ document: LegalDocumentRecord; embeddedChunkCount: number }> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function uploadDocument(
  file: File,
  title: string,
  forceOcr: boolean
): Promise<{ document: LegalDocumentRecord; embeddedChunkCount: number; warning?: string }> {
  const form = new FormData();
  form.append('file', file);
  if (title.trim()) form.append('title', title.trim());
  form.append('forceOcr', forceOcr ? 'true' : 'false');

  const res = await fetch('/api/documents/upload', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function reindexDocument(id: string): Promise<{
  embeddingStatus: 'indexed' | 'lexical-only';
  embeddedChunkCount: number;
  totalChunks: number;
  warning?: string;
}> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/index`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function analyzeDocument(
  id: string
): Promise<{ analysis: DocumentAnalysis; embeddingStatus: 'indexed' | 'lexical-only' | 'pending' }> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/analyze`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function searchChunks(
  id: string,
  query: string,
  topK = 5,
  minSimilarity = 0.05
): Promise<{ chunks: RetrievedChunk[]; mode: RetrievalMode }> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, topK, minSimilarity }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function askQuestion(
  id: string,
  question: string,
  topK = 4,
  minSimilarity = 0.25
): Promise<{
  userMessage?: QaMessage;
  assistantMessage: QaMessage;
  retrievalMode: RetrievalMode;
  retrievedChunks: RetrievedChunk[];
}> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, topK, minSimilarity }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function clearQaHistory(id: string): Promise<void> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/qa`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await readError(res));
}

export async function runEvaluation(id: string): Promise<{ report: EvaluationReport }> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/evaluate`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function deleteDocument(id: string): Promise<void> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await readError(res));
}

export async function downloadReport(
  id: string,
  options: ReportExportOptions,
  fallbackFileName: string
): Promise<void> {
  const res = await fetch(`/api/documents/${encodeURIComponent(id)}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  if (!res.ok) throw new Error(await readError(res));
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match ? match[1] : `${fallbackFileName}.${options.format}`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
