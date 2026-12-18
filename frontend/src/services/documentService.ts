import { Document } from '../types';
import { readStorage, writeStorage } from './storage';

const STORAGE_KEY = 'darkyn_documents_v1';

const SEED_DOCUMENTS: Document[] = [
  {
    id: 'doc_01',
    name: 'NIGHT_SHIELD_Architecture_Brief.pdf',
    fileType: 'PDF',
    sizeBytes: 2_450_000,
    sizeLabel: '2.4 MB',
    uploadedAt: '2026-12-14',
    status: 'Indexed',
    entriesCount: 42,
    summary:
      'Sample architectural overview detailing modular service boundaries, client state synchronization, and permission-gated agent actions.',
    extractedText: `SECTION 1 — SYSTEM OVERVIEW
PROJECT DARKYN separates presentation views from domain services so frontend prototypes transition cleanly into Node.js + Express endpoints.

SECTION 2 — SECURITY & PERMISSION GATING
Autonomous agent workflows must surface explicit confirmation cards prior to executing file or external API actions.

SECTION 3 — MEMORY & KNOWLEDGE LAYERS
Personal preferences are stored separately from uploaded document chunks to preserve precision during retrieval.`,
    keyConcepts: ['Service Abstraction', 'Permission Gating', 'Modular Retrieval', 'Local-First Prototype'],
  },
  {
    id: 'doc_02',
    name: 'Voice_Pipeline_Latency_Notes.pdf',
    fileType: 'PDF',
    sizeBytes: 1_180_000,
    sizeLabel: '1.1 MB',
    uploadedAt: '2026-12-15',
    status: 'Indexed',
    entriesCount: 19,
    summary:
      'Benchmark notes comparing Web Speech API local capture against server-side streaming transcription and synthesis pipelines.',
    extractedText: `1. BROWSER SPEECH CAPTURE
SpeechRecognition provides zero-setup voice capture in supported Chromium/Safari browsers, isolated via custom hooks.

2. AUDIO STATE MACHINE
Five explicit states (Idle, Listening, Processing, Speaking, Error) ensure clear visual feedback around microphone permissions.`,
    keyConcepts: ['Web Speech API', 'Voice State Machine', 'Hook Isolation', 'Permission Fallbacks'],
  },
  {
    id: 'doc_03',
    name: 'MongoDB_Schema_Draft.md',
    fileType: 'Markdown',
    sizeBytes: 340_000,
    sizeLabel: '340 KB',
    uploadedAt: '2026-12-16',
    status: 'Indexed',
    entriesCount: 14,
    summary:
      'Draft collection definitions for users, conversations, messages, memories, documents, and approved tasks.',
    extractedText: `COLLECTIONS OVERVIEW:
- conversations: { _id, userId, title, category, updatedAt }
- messages: { _id, conversationId, role, content, timestamp }
- memories: { _id, userId, title, category, tags, pinned }
- tasks: { _id, userId, title, priority, status, dueDate }`,
    keyConcepts: ['MongoDB Collections', 'Indexed Queries', 'Relational References'],
  },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const documentService = {
  listDocuments(): Document[] {
    return readStorage<Document[]>(STORAGE_KEY, SEED_DOCUMENTS);
  },

  saveDocuments(docs: Document[]): void {
    writeStorage(STORAGE_KEY, docs);
  },

  validateFile(file: File): string | null {
    const allowedExtensions = ['.pdf', '.txt', '.md', '.csv', '.json'];
    const lowerName = file.name.toLowerCase();
    const isValidExt = allowedExtensions.some((ext) => lowerName.endsWith(ext));
    if (!isValidExt) {
      return 'Unsupported format. Please select a PDF, TXT, MD, CSV, or JSON document.';
    }
    if (file.size > 25 * 1024 * 1024) {
      return 'File exceeds the 25 MB prototype limit.';
    }
    return null;
  },

  createDocumentRecord(file: File, extractedText?: string): Document {
    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
    const today = new Date().toISOString().slice(0, 10);
    return {
      id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      fileType: ext,
      sizeBytes: file.size,
      sizeLabel: formatBytes(file.size),
      uploadedAt: today,
      status: 'Uploaded',
      entriesCount: 0,
      summary:
        'Prototype placeholder summary: Document uploaded locally. Connect backend AI extraction to parse real contents.',
      extractedText:
        extractedText ||
        `[Frontend Prototype Preview]\nFile: ${file.name}\nSize: ${formatBytes(file.size)}\n\nNote: Real PDF binary extraction and vector indexing will run once the backend service is connected.`,
      keyConcepts: ['Prototype Upload', ext, 'Pending Backend Extraction'],
    };
  },

  updateDocumentStatus(id: string, status: Document['status'], entriesCount?: number): Document[] {
    const updated = this.listDocuments().map((doc) =>
      doc.id === id
        ? {
            ...doc,
            status,
            entriesCount: entriesCount ?? doc.entriesCount,
          }
        : doc
    );
    this.saveDocuments(updated);
    return updated;
  },

  deleteDocument(id: string): Document[] {
    const updated = this.listDocuments().filter((d) => d.id !== id);
    this.saveDocuments(updated);
    return updated;
  },

  answerDocumentQuestion(doc: Document, question: string): string {
    const lower = question.toLowerCase();
    if (doc.status !== 'Indexed') {
      return `Document "${doc.name}" is currently in "${doc.status}" state. Wait until simulated indexing finishes before querying.`;
    }
    if (lower.includes('summarize')) {
      return `Simulated Summary for ${doc.name}:\n\n${doc.summary}\n\n(Prototype mock response — real AI document parsing will activate after backend integration.)`;
    }
    if (lower.includes('concept') || lower.includes('key')) {
      return `Key Concepts Extracted (Mock):\n• ${doc.keyConcepts.join('\n• ')}\n\nThese concepts are derived from the prototype metadata for ${doc.name}.`;
    }
    if (lower.includes('important') || lower.includes('point')) {
      return `Key Points in ${doc.name}:\n1. Primary focus: ${doc.summary}\n2. Indexed knowledge entries: ${doc.entriesCount}\n3. Uploaded on ${doc.uploadedAt} (${doc.sizeLabel}).`;
    }
    return `Mock Document Query Result for "${question}":\n\nBased on the preview text in ${doc.name}, this section covers ${doc.keyConcepts.slice(0, 2).join(' and ')}. Full semantic passage retrieval will be handled by the backend document engine.`;
  },
};
