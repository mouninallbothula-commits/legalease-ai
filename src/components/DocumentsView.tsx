import React, { useRef, useState } from 'react';
import { FileUp, Loader2, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { LegalDocumentSummary } from '../types';

interface DocumentsViewProps {
  documents: LegalDocumentSummary[];
  activeDocumentId: string | null;
  uploading: boolean;
  analyzingId: string | null;
  reindexingId: string | null;
  onUpload: (file: File, title: string, forceOcr: boolean) => Promise<void>;
  onSelectDocument: (id: string) => void;
  onAnalyzeDocument: (id: string) => Promise<void>;
  onReindexDocument: (id: string) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
}

const EXTRACTION_LABELS: Record<string, string> = {
  'digital-pdf': 'Digital PDF',
  'gemini-ocr-pdf': 'Scanned PDF (OCR)',
  'gemini-ocr-image': 'Image (OCR)',
  'docx-xml': 'DOCX text',
  'plain-text': 'Plain text',
  'curated-sample': 'Sample contract',
};

export function DocumentsView({
  documents,
  activeDocumentId,
  uploading,
  analyzingId,
  reindexingId,
  onUpload,
  onSelectDocument,
  onAnalyzeDocument,
  onReindexDocument,
  onDeleteDocument,
}: DocumentsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [forceOcr, setForceOcr] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleFilePick = (file: File | null) => {
    setLocalError(null);
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setLocalError('File exceeds the 15 MB limit. Please upload a smaller document.');
      return;
    }
    setSelectedFile(file);
    if (!customTitle) {
      setCustomTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0] ?? null;
    handleFilePick(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setLocalError('Select a PDF, DOCX, TXT, PNG, JPG, or WEBP file first.');
      return;
    }
    setLocalError(null);
    try {
      await onUpload(selectedFile, customTitle, forceOcr);
      setSelectedFile(null);
      setCustomTitle('');
      setForceOcr(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight">
          Document Library & Ingestion Pipeline
        </h1>
        <p className="text-[15px] text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
          Upload digital or scanned legal agreements (PDF, DOCX, TXT, or images). Each document is extracted, segmented along clause boundaries, and indexed for cited question answering.
        </p>
      </div>

      {/* Upload & Processing Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border border-dashed rounded-md px-6 py-8 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-[#162D4D] bg-[#EBF0F6]/50'
              : 'border-slate-300 hover:border-slate-400 bg-slate-50/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
            onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            className="sr-only"
          />
          <FileUp className="w-6 h-6 text-[#162D4D] mx-auto mb-2.5" strokeWidth={1.6} />
          {selectedFile ? (
            <div>
              <p className="text-sm font-semibold text-slate-900">{selectedFile.name}</p>
              <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                {(selectedFile.size / 1024).toFixed(1)} KB · Click to replace file
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium text-slate-800">
                Drop a contract, lease, or notice here, or click to browse
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports PDF (digital & scanned), DOCX, TXT, PNG, JPG, WEBP up to 15 MB
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6">
            <label htmlFor="doc-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Document title (optional)
            </label>
            <input
              id="doc-title"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g., Vendor NDA — Q1 2027"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#162D4D]/20 focus:border-[#162D4D]"
            />
          </div>

          <div className="md:col-span-3 flex items-center h-[38px]">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={forceOcr}
                onChange={(e) => setForceOcr(e.target.checked)}
                className="rounded border-slate-300 text-[#162D4D] focus:ring-[#162D4D]"
              />
              Force OCR for scanned PDF
            </label>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Ingest & Index'
              )}
            </button>
          </div>
        </div>

        {localError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5">
            {localError}
          </p>
        )}

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>Pipeline steps:</span>
          <span>1. Format parsing</span>
          <span aria-hidden="true">·</span>
          <span>2. Automatic OCR fallback</span>
          <span aria-hidden="true">·</span>
          <span>3. Clause-aware chunking</span>
          <span aria-hidden="true">·</span>
          <span>4. Vector embedding index</span>
        </div>
      </form>

      {/* Document Inventory Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Indexed Documents
          </h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {documents.length} document{documents.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                <th className="px-5 py-3">Document</th>
                <th className="px-4 py-3 whitespace-nowrap">Extraction</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Pages</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Clauses / Chunks</th>
                <th className="px-4 py-3 whitespace-nowrap">Index Mode</th>
                <th className="px-4 py-3 whitespace-nowrap">Risk Summary</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500 text-sm">
                    No documents indexed yet. Upload your first contract or notice above.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const isActive = doc.id === activeDocumentId;
                  const isAnalyzing = analyzingId === doc.id;
                  const isReindexing = reindexingId === doc.id;

                  return (
                    <tr
                      key={doc.id}
                      className={`transition-colors ${
                        isActive ? 'bg-[#EBF0F6]/45' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-5 py-3.5 min-w-[240px]">
                        <button
                          type="button"
                          onClick={() => onSelectDocument(doc.id)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="font-semibold text-slate-900 group-hover:text-[#162D4D] leading-snug">
                            {doc.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span className="truncate max-w-[220px]">{doc.fileName}</span>
                            {doc.isSample && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Sample</span>
                              </>
                            )}
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {EXTRACTION_LABELS[doc.extractionMethod] ?? doc.format}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {doc.pageCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {doc.chunkCount}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {doc.embeddingStatus === 'indexed'
                          ? `Dense Vector (${doc.embeddedChunkCount}/${doc.chunkCount})`
                          : 'Lexical BM25'}
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap tabular-nums">
                        {doc.hasAnalysis ? (
                          <span className="text-slate-600">
                            <span className="text-red-700 font-medium">{doc.riskCounts.high} high</span>
                            <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                            <span className="text-amber-700 font-medium">{doc.riskCounts.medium} med</span>
                            <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                            <span className="text-emerald-700 font-medium">{doc.riskCounts.low} low</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Not analyzed yet</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectDocument(doc.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#162D4D] hover:bg-[#EBF0F6] rounded transition-colors cursor-pointer"
                          >
                            {isActive ? 'Opened' : 'Open'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onAnalyzeDocument(doc.id)}
                            disabled={isAnalyzing}
                            title={doc.hasAnalysis ? 'Re-run AI analysis' : 'Run AI analysis'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {isAnalyzing ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            {doc.hasAnalysis ? 'Re-analyze' : 'Analyze'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onReindexDocument(doc.id)}
                            disabled={isReindexing}
                            title="Rebuild dense vector embeddings"
                            className="p-1.5 text-slate-500 hover:text-[#162D4D] hover:bg-slate-100 rounded transition-colors disabled:opacity-50 cursor-pointer"
                            aria-label="Rebuild vector embeddings"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isReindexing ? 'animate-spin' : ''}`} />
                          </button>
                          {confirmDeleteId === doc.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteDocument(doc.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(doc.id)}
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                              aria-label="Delete document"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
