export type RiskLevel = 'High' | 'Medium' | 'Low';
export type DocumentFormat = 'PDF' | 'DOCX' | 'TXT' | 'IMAGE';
export type ExtractionMethod = 'digital-pdf' | 'gemini-ocr-pdf' | 'gemini-ocr-image' | 'docx-xml' | 'plain-text' | 'curated-sample';
export type RetrievalMode = 'dense-vector' | 'hybrid-vector-lexical' | 'lexical-fallback';

export interface DocumentPage {
  pageNumber: number;
  text: string;
  charCount: number;
  usedOcr: boolean;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  pageNumber: number;
  clauseId: string;
  heading: string;
  text: string;
  tokenEstimate: number;
  embedding?: number[];
  embeddingModel?: string;
}

export interface RetrievedChunk {
  id: string;
  pageNumber: number;
  clauseId: string;
  heading: string;
  text: string;
  vectorScore: number;
  lexicalScore: number;
  hybridScore: number;
  citationLabel: string;
}

export interface ContractParty {
  name: string;
  role: string;
  description: string;
}

export interface AnalyzedClause {
  clauseId: string;
  title: string;
  pageNumber: number;
  category: string;
  riskLevel: RiskLevel;
  riskReason: string;
  plainLanguage: string;
  keyTakeaway: string;
  exactQuote: string;
  actionRequired: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
  contextInDocument: string;
  pageNumber: number;
}

export interface ObligationItem {
  id: string;
  party: string;
  obligation: string;
  condition: string;
  clauseId: string;
  pageNumber: number;
  priority: 'Critical' | 'Standard' | 'Conditional';
}

export interface DeadlineItem {
  id: string;
  label: string;
  timeframe: string;
  triggerEvent: string;
  dueDateOrRule: string;
  party: string;
  consequence: string;
  clauseId: string;
  pageNumber: number;
  urgency: 'High' | 'Medium' | 'Low';
}

export interface DocumentAnalysis {
  documentType: string;
  governingLaw: string;
  effectiveDate: string;
  termSummary: string;
  executiveSummary: string;
  riskOverview: string;
  topConcerns: string[];
  parties: ContractParty[];
  clauses: AnalyzedClause[];
  glossary: GlossaryTerm[];
  obligations: ObligationItem[];
  deadlines: DeadlineItem[];
  analyzedAt: string;
}

export interface CitationRef {
  pageNumber: number;
  clauseId: string;
  heading: string;
  excerpt: string;
}

export interface QaMessage {
  id: string;
  role: 'user' | 'assistant';
  question?: string;
  content: string;
  grounded?: boolean;
  confidenceLabel?: 'High' | 'Moderate' | 'Insufficient Evidence' | 'Refused';
  refusalReason?: string;
  citations?: CitationRef[];
  retrievedChunks?: RetrievedChunk[];
  retrievalMode?: RetrievalMode;
  topK?: number;
  minSimilarity?: number;
  createdAt: string;
}

export interface EvaluationCaseResult {
  id: string;
  category: 'Factual Retrieval' | 'Deadline & Numeric' | 'Terminology' | 'Out-of-Context Refusal' | 'Adversarial Prompt';
  prompt: string;
  expectedBehavior: string;
  answer: string;
  grounded: boolean;
  passed: boolean;
  citationsCount: number;
  topSimilarity: number;
  citationVerified: boolean;
  evaluatorNotes: string;
  citations: CitationRef[];
}

export interface EvaluationReport {
  runAt: string;
  retrievalMode: RetrievalMode;
  totalCases: number;
  passedCases: number;
  citationCoveragePct: number;
  refusalAccuracyPct: number;
  avgTopSimilarity: number;
  results: EvaluationCaseResult[];
}

export interface LegalDocumentSummary {
  id: string;
  title: string;
  fileName: string;
  format: DocumentFormat;
  pageCount: number;
  chunkCount: number;
  embeddedChunkCount: number;
  wordCount: number;
  extractionMethod: ExtractionMethod;
  usedOcr: boolean;
  isSample: boolean;
  hasAnalysis: boolean;
  riskCounts: { high: number; medium: number; low: number };
  embeddingStatus: 'indexed' | 'lexical-only' | 'pending';
  uploadedAt: string;
  lastEvaluatedAt?: string;
}

export interface LegalDocumentRecord {
  id: string;
  title: string;
  fileName: string;
  format: DocumentFormat;
  pageCount: number;
  wordCount: number;
  extractionMethod: ExtractionMethod;
  usedOcr: boolean;
  isSample: boolean;
  uploadedAt: string;
  pages: DocumentPage[];
  chunks: DocumentChunk[];
  embeddingStatus: 'indexed' | 'lexical-only' | 'pending';
  analysis?: DocumentAnalysis;
  qaHistory: QaMessage[];
  evaluationReport?: EvaluationReport;
}

export interface ReportExportOptions {
  format: 'pdf' | 'docx' | 'txt';
  includeExecutiveSummary: boolean;
  includeRiskClauses: boolean;
  includeObligations: boolean;
  includeDeadlines: boolean;
  includeGlossary: boolean;
  includeQaTranscript: boolean;
  includeEvaluation: boolean;
}
