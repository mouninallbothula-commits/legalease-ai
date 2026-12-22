import { useCallback, useEffect, useState } from 'react';
import {
  BookMarked,
  CalendarClock,
  CheckCircle2,
  FileDown,
  FileSearch,
  FolderOpen,
  LayoutDashboard,
  Loader2,
  Menu,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  analyzeDocument,
  askQuestion,
  clearQaHistory,
  deleteDocument,
  fetchDocumentDetail,
  fetchDocuments,
  reindexDocument,
  runEvaluation,
  uploadDocument,
} from './api';
import { ClauseExplorerView } from './components/ClauseExplorerView';
import { CurriculumModal } from './components/CurriculumModal';
import { DocumentsView } from './components/DocumentsView';
import { EvaluationLabView } from './components/EvaluationLabView';
import { ExportReportView } from './components/ExportReportView';
import { GroundedQaView } from './components/GroundedQaView';
import { ObligationsDeadlinesView } from './components/ObligationsDeadlinesView';
import { OverviewView } from './components/OverviewView';
import { SourcePageDrawer } from './components/SourcePageDrawer';
import { LegalDocumentRecord, LegalDocumentSummary, QaMessage } from './types';

type TabId = 'overview' | 'documents' | 'clauses' | 'obligations' | 'qa' | 'evaluate' | 'export';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: typeof LayoutDashboard;
  requiresDoc?: boolean;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, requiresDoc: true },
  { id: 'documents', label: 'Documents', icon: FolderOpen },
  { id: 'clauses', label: 'Clause Explorer', icon: FileSearch, requiresDoc: true },
  { id: 'obligations', label: 'Obligations & Dates', icon: CalendarClock, requiresDoc: true },
  { id: 'qa', label: 'Grounded Q&A', icon: MessageSquareText, requiresDoc: true },
  { id: 'evaluate', label: 'Evaluation Lab', icon: ShieldCheck, requiresDoc: true },
  { id: 'export', label: 'Export Report', icon: FileDown, requiresDoc: true },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [documents, setDocuments] = useState<LegalDocumentSummary[]>([]);
  const [activeDoc, setActiveDoc] = useState<LegalDocumentRecord | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDoc, setLoadingDoc] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [reindexingId, setReindexingId] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [sourceDrawer, setSourceDrawer] = useState<{ pageNumber: number; highlight?: string } | null>(
    null
  );
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadDoc = useCallback(
    async (id: string) => {
      setLoadingDoc(true);
      try {
        const res = await fetchDocumentDetail(id);
        setActiveDoc(res.document);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to load document.', 'error');
      } finally {
        setLoadingDoc(false);
      }
    },
    [notify]
  );

  const refreshList = useCallback(
    async (selectId?: string) => {
      try {
        const list = await fetchDocuments();
        setDocuments(list);
        const targetId =
          selectId && list.some((d) => d.id === selectId)
            ? selectId
            : activeDoc && list.some((d) => d.id === activeDoc.id)
              ? activeDoc.id
              : list[0]?.id ?? null;

        if (targetId && (!activeDoc || activeDoc.id !== targetId || selectId)) {
          await loadDoc(targetId);
        } else if (!targetId) {
          setActiveDoc(null);
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to fetch documents.', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [activeDoc, loadDoc, notify]
  );

  useEffect(() => {
    refreshList();
    // Initial load once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectDocument = async (id: string) => {
    await loadDoc(id);
    setSidebarOpen(false);
    if (activeTab === 'documents') {
      setActiveTab('overview');
    }
  };

  const handleUpload = async (file: File, title: string, forceOcr: boolean) => {
    setUploading(true);
    try {
      const res = await uploadDocument(file, title, forceOcr);
      await refreshList(res.document.id);
      setActiveDoc(res.document);
      notify(
        res.warning
          ? `Uploaded "${res.document.title}" (${res.document.chunks.length} chunks). ${res.warning}`
          : `Uploaded and indexed "${res.document.title}" (${res.document.pageCount} pages, ${res.document.chunks.length} chunks).`
      );
      setActiveTab('overview');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (id: string) => {
    setAnalyzingId(id);
    try {
      const res = await analyzeDocument(id);
      if (activeDoc?.id === id) {
        setActiveDoc({
          ...activeDoc,
          analysis: res.analysis,
          embeddingStatus: res.embeddingStatus,
        });
      } else {
        await loadDoc(id);
      }
      await refreshList(id);
      notify('Plain-language analysis completed with clause citations.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Analysis failed.', 'error');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleReindex = async (id: string) => {
    setReindexingId(id);
    try {
      const res = await reindexDocument(id);
      await refreshList(id);
      if (activeDoc?.id === id) {
        setActiveDoc({ ...activeDoc, embeddingStatus: res.embeddingStatus });
      }
      notify(
        res.warning
          ? res.warning
          : `Indexed ${res.embeddedChunkCount} of ${res.totalChunks} chunks with dense vector embeddings.`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Indexing failed.', 'error');
    } finally {
      setReindexingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDocument(id);
      const nextList = await fetchDocuments();
      setDocuments(nextList);
      if (activeDoc?.id === id) {
        if (nextList[0]) {
          await loadDoc(nextList[0].id);
        } else {
          setActiveDoc(null);
          setActiveTab('documents');
        }
      }
      notify('Document removed from workspace.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete document.', 'error');
    }
  };

  const handleAsk = async (
    question: string,
    topK: number,
    minSimilarity: number
  ): Promise<QaMessage | null> => {
    if (!activeDoc) return null;
    setAsking(true);
    try {
      const res = await askQuestion(activeDoc.id, question, topK, minSimilarity);
      const additions: QaMessage[] = [];
      if (res.userMessage) additions.push(res.userMessage);
      additions.push(res.assistantMessage);
      setActiveDoc((prev) =>
        prev && prev.id === activeDoc.id
          ? {
              ...prev,
              qaHistory: [...(prev.qaHistory ?? []), ...additions],
            }
          : prev
      );
      return res.assistantMessage;
    } finally {
      setAsking(false);
    }
  };

  const handleClearQa = async () => {
    if (!activeDoc) return;
    try {
      await clearQaHistory(activeDoc.id);
      setActiveDoc({ ...activeDoc, qaHistory: [] });
      notify('Q&A transcript cleared.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not clear transcript.', 'error');
    }
  };

  const handleRunEvaluation = async () => {
    if (!activeDoc) return;
    setEvaluating(true);
    try {
      const res = await runEvaluation(activeDoc.id);
      setActiveDoc((prev) =>
        prev && prev.id === activeDoc.id ? { ...prev, evaluationReport: res.report } : prev
      );
      await refreshList(activeDoc.id);
      notify(
        `Evaluation finished: ${res.report.passedCases} of ${res.report.totalCases} checks passed.`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Evaluation run failed.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const handleNavigate = (tab: string) => {
    setActiveTab(tab as TabId);
    setSidebarOpen(false);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Workspace';

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Wordmark */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="font-display text-xl font-bold tracking-tight text-[#10223A] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
        >
          <Scale className="w-5 h-5 text-[#162D4D]" strokeWidth={1.8} />
          LegalEase AI
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Active Document Switcher */}
      <div className="px-4 py-4 border-b border-slate-200">
        <label htmlFor="active-doc-select" className="block text-[11px] font-medium text-slate-500 px-1 mb-1.5">
          Active Document
        </label>
        <select
          id="active-doc-select"
          value={activeDoc?.id ?? ''}
          onChange={(e) => {
            if (e.target.value) handleSelectDocument(e.target.value);
          }}
          disabled={documents.length === 0}
          className="w-full px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#162D4D]/20 truncate"
        >
          {documents.length === 0 ? (
            <option value="">No documents yet</option>
          ) : (
            documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Primary Workspace Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const disabled = Boolean(item.requiresDoc && !activeDoc);
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#162D4D] text-white'
                  : disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Curriculum Guide Trigger */}
      <div className="p-4 border-t border-slate-200">
        <button
          type="button"
          onClick={() => setCurriculumOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#162D4D] hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
        >
          <BookMarked className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">Curriculum Roadmap</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-slate-900/35"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (Clean breadcrumb left, 1 primary action right) */}
        <header className="h-16 px-4 sm:px-8 bg-white border-b border-slate-200 sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap shrink-0 hidden sm:inline">
                Workspace
              </span>
              {activeDoc && (
                <>
                  <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                    /
                  </span>
                  <span className="text-slate-600 truncate max-w-[160px] sm:max-w-[280px]">
                    {activeDoc.title}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-slate-300">
                /
              </span>
              <span className="font-semibold text-slate-900 whitespace-nowrap shrink-0">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('documents')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Document
          </button>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1320px] w-full mx-auto">
          {loadingList || (loadingDoc && !activeDoc) ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#162D4D]" />
              <p className="text-sm">Loading legal workspace...</p>
            </div>
          ) : activeTab === 'documents' || !activeDoc ? (
            <DocumentsView
              documents={documents}
              activeDocumentId={activeDoc?.id ?? null}
              uploading={uploading}
              analyzingId={analyzingId}
              reindexingId={reindexingId}
              onUpload={handleUpload}
              onSelectDocument={handleSelectDocument}
              onAnalyzeDocument={handleAnalyze}
              onReindexDocument={handleReindex}
              onDeleteDocument={handleDelete}
            />
          ) : activeTab === 'overview' ? (
            <OverviewView
              document={activeDoc}
              analyzing={analyzingId === activeDoc.id}
              onRunAnalysis={() => handleAnalyze(activeDoc.id)}
              onOpenSourcePage={(pageNumber, highlight) =>
                setSourceDrawer({ pageNumber, highlight })
              }
              onNavigate={handleNavigate}
            />
          ) : activeTab === 'clauses' ? (
            <ClauseExplorerView
              document={activeDoc}
              onOpenSourcePage={(pageNumber, highlight) =>
                setSourceDrawer({ pageNumber, highlight })
              }
            />
          ) : activeTab === 'obligations' ? (
            <ObligationsDeadlinesView
              document={activeDoc}
              onOpenSourcePage={(pageNumber) => setSourceDrawer({ pageNumber })}
            />
          ) : activeTab === 'qa' ? (
            <GroundedQaView
              document={activeDoc}
              asking={asking}
              onAsk={handleAsk}
              onClearHistory={handleClearQa}
              onOpenSourcePage={(pageNumber, highlight) =>
                setSourceDrawer({ pageNumber, highlight })
              }
            />
          ) : activeTab === 'evaluate' ? (
            <EvaluationLabView
              document={activeDoc}
              evaluating={evaluating}
              onRunEvaluation={handleRunEvaluation}
              onOpenSourcePage={(pageNumber) => setSourceDrawer({ pageNumber })}
            />
          ) : (
            <ExportReportView document={activeDoc} onNotify={notify} />
          )}
        </main>
      </div>

      {/* Verifiable Source Page Slide-over */}
      <SourcePageDrawer
        document={activeDoc}
        pageNumber={sourceDrawer?.pageNumber ?? null}
        highlightQuote={sourceDrawer?.highlight}
        onClose={() => setSourceDrawer(null)}
        onChangePage={(page) => setSourceDrawer({ pageNumber: page })}
      />

      {/* Course Curriculum Objective Map */}
      <CurriculumModal
        open={curriculumOpen}
        onClose={() => setCurriculumOpen(false)}
        onNavigate={handleNavigate}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-lg border shadow-lg text-sm flex items-start gap-2.5 ${
            toast.tone === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
          role="status"
        >
          {toast.tone === 'ok' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
          )}
          <span className="leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-700 ml-1 shrink-0 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
