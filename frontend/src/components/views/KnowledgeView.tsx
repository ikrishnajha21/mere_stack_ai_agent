import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Send,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Document, DocumentProcessingStatus } from '../../types';
import { documentService } from '../../services/documentService';
import { NSButton, NSCard, NSLoadingDots, NSPageHeader } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface KnowledgeViewProps {
  assistantName: string;
  documents: Document[];
  onDocumentsChange: (updated: Document[]) => void;
  onLogActivity: (title: string, category: string) => void;
}

const SUGGESTED_DOC_QUESTIONS = [
  'Summarize this document.',
  'Explain its important points.',
  'Find specific information.',
  'Extract key concepts.',
];

const STATUS_COLORS: Record<DocumentProcessingStatus, string> = {
  Uploaded: 'text-slate-400',
  Processing: 'text-blue-300',
  Indexed: 'text-white',
  Failed: 'text-red-400',
};

export default function KnowledgeView({
  assistantName,
  documents,
  onDocumentsChange,
  onLogActivity,
}: KnowledgeViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(documents[0]?.id || null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [docQuestion, setDocQuestion] = useState('');
  const [docAnswer, setDocAnswer] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedId) || documents[0] || null,
    [documents, selectedId]
  );

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const file = files[0];
    const validationError = documentService.validateFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    let extractedText: string | undefined;
    if (/\.(txt|md|csv|json)$/i.test(file.name)) {
      try {
        const raw = await file.text();
        extractedText = raw.slice(0, 2400);
      } catch {
        extractedText = undefined;
      }
    }

    const newDoc = documentService.createDocumentRecord(file, extractedText);
    const withNew = [newDoc, ...documents];
    documentService.saveDocuments(withNew);
    onDocumentsChange(withNew);
    setSelectedId(newDoc.id);
    setDocAnswer(null);
    onLogActivity(`Uploaded document: ${file.name}`, 'Knowledge Base');

    // Simulated lifecycle: Uploaded -> Processing -> Indexed (or Failed if filename includes "corrupt"/"fail")
    window.setTimeout(() => {
      const processingList = documentService.updateDocumentStatus(newDoc.id, 'Processing');
      onDocumentsChange(processingList);
    }, 650);

    window.setTimeout(() => {
      const shouldFail =
        file.name.toLowerCase().includes('fail') || file.name.toLowerCase().includes('corrupt');
      const finalStatus: DocumentProcessingStatus = shouldFail ? 'Failed' : 'Indexed';
      const count = shouldFail ? 0 : Math.max(6, Math.round(file.size / 65000));
      const finalizedList = documentService.updateDocumentStatus(newDoc.id, finalStatus, count);
      onDocumentsChange(finalizedList);
    }, 1800);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = documents.find((d) => d.id === id);
    const updated = documentService.deleteDocument(id);
    onDocumentsChange(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || null);
      setDocAnswer(null);
    }
    if (target) {
      onLogActivity(`Removed document: ${target.name}`, 'Knowledge Base');
    }
  };

  const handleAskDocument = (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? docQuestion).trim();
    if (!q || !selectedDoc) return;
    setDocQuestion(q);
    const answer = documentService.answerDocumentQuestion(selectedDoc, q);
    setDocAnswer(answer);
  };

  return (
    <div className="space-y-6">
      <NSPageHeader
        title="Knowledge Base"
        subtitle="Upload reference documents for simulated indexing and local Q&A."
        action={
          <NSButton variant="primary" size="sm" onClick={() => fileInputRef.current?.click()}>
            <UploadCloud size={14} />
            <span>Upload Document</span>
          </NSButton>
        }
      />

      {/* Drag & Drop Upload Zone */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          processFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-6 text-center backdrop-blur-lg transition-all ${
          isDragging
            ? 'border-blue-300 bg-white/[0.08]'
            : 'border-white/15 bg-black/55 hover:border-white/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,.json"
          className="hidden"
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <UploadCloud size={26} className="mx-auto text-blue-200 mb-2" />
        <h3 className="text-sm font-semibold text-white">
          Drop PDF, Markdown, or text documents here
        </h3>
        <p className="text-xs font-mono text-slate-400 mt-1">
          Supports PDF, TXT, MD, CSV, JSON up to 25 MB
        </p>

        {uploadError && (
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-red-950/50 border border-red-900/40 text-xs text-red-200">
            <AlertCircle size={14} className="text-red-400" />
            <span>{uploadError}</span>
          </div>
        )}
      </section>

      {/* Main Split: Document Cards & Preview Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Document List */}
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-400">
              Documents
            </h3>
            <span className="text-[11px] font-mono text-slate-500">{documents.length} items</span>
          </div>

          {documents.length === 0 ? (
            <NSCard className="p-8 text-center text-xs font-mono text-slate-500">
              No documents uploaded yet. Select a file above to begin.
            </NSCard>
          ) : (
            <div className="space-y-2.5">
              {documents.map((doc, idx) => {
                const isSelected = selectedDoc?.id === doc.id;
                return (
                  <motion.div
                    key={doc.id}
                    variants={listItemVariants}
                    initial="initial"
                    animate="animate"
                    transition={{ delay: Math.min(idx * 0.03, 0.18) }}
                    onClick={() => {
                      setSelectedId(doc.id);
                      setDocAnswer(null);
                    }}
                    className={`p-4 rounded-xl backdrop-blur-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white/[0.08] border-white/30 shadow-[0_0_30px_rgba(255,255,255,0.06)]'
                        : 'bg-black/60 border-white/10 hover:border-white/25 hover:bg-black/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-md bg-black/60 border border-white/10 flex items-center justify-center shrink-0">
                          <FileText size={16} className="text-blue-200" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-medium text-white truncate">{doc.name}</div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                            <span>{doc.fileType}</span>
                            <span>·</span>
                            <span>{doc.sizeLabel}</span>
                            <span>·</span>
                            <span>{doc.uploadedAt}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-mono ${STATUS_COLORS[doc.status]}`}
                        >
                          {doc.status === 'Indexed' && <CheckCircle2 size={12} />}
                          {doc.status === 'Processing' && <Clock size={12} className="animate-spin" />}
                          {doc.status === 'Failed' && <AlertCircle size={12} />}
                          {doc.status}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(doc.id, e)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-400 cursor-pointer"
                          title="Delete document"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* Detailed Document Preview & Ask DARKYN */}
        <aside className="lg:col-span-6">
          {selectedDoc ? (
            <NSCard className="p-5 space-y-5 sticky top-20">
              <div className="pb-4 border-b border-white/10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-blue-200 uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen size={12} /> Document Preview
                  </span>
                  {selectedDoc.status === 'Processing' ? (
                    <NSLoadingDots label="Indexing" />
                  ) : (
                    <span className={`text-xs font-mono ${STATUS_COLORS[selectedDoc.status]}`}>
                      {selectedDoc.status}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-white break-all">
                  {selectedDoc.name}
                </h3>
                <div className="text-[11px] font-mono text-slate-400">
                  {selectedDoc.fileType} · {selectedDoc.sizeLabel} · {selectedDoc.entriesCount} indexed entries
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Extracted Text
                </div>
                <pre className="p-3.5 rounded-lg bg-[#020205]/90 border border-white/10 text-xs font-mono text-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                  {selectedDoc.extractedText}
                </pre>
              </div>

              {/* Ask DARKYN about document */}
              <div className="space-y-3 pt-3 border-t border-white/10">
                <div className="text-xs font-semibold text-white">
                  Ask {assistantName || 'DARKYN'} about this document
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_DOC_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleAskDocument(q)}
                      className="px-2.5 py-1.5 rounded-md bg-black/50 hover:bg-white/10 border border-white/10 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskDocument();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={docQuestion}
                    onChange={(e) => setDocQuestion(e.target.value)}
                    placeholder={`Ask about ${selectedDoc.name}...`}
                    className="flex-1 px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
                  />
                  <NSButton type="submit" variant="primary" size="sm">
                    <Send size={13} />
                    <span>Ask</span>
                  </NSButton>
                </form>

                {docAnswer && (
                  <div className="p-3.5 rounded-lg bg-black/60 border border-white/15 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {docAnswer}
                  </div>
                )}
              </div>
            </NSCard>
          ) : (
            <NSCard className="p-8 text-center text-xs font-mono text-slate-500">
              Select any document to open its preview and Q&A console.
            </NSCard>
          )}
        </aside>
      </div>
    </div>
  );
}
