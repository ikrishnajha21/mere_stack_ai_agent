import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  ExternalLink,
  Globe,
  History,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ResearchBrief, SearchResult } from '../../types';
import { SUGGESTED_TOPICS, searchService } from '../../services/searchService';
import { NSButton, NSCard, NSModal, NSPageHeader } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface WebIntelViewProps {
  onLogActivity: (title: string, category: string) => void;
}

export default function WebIntelView({ onLogActivity }: WebIntelViewProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>(() =>
    searchService.searchSampleWeb('')
  );
  const [history, setHistory] = useState<string[]>(() => searchService.getHistory());
  const [savedBriefs, setSavedBriefs] = useState<ResearchBrief[]>(() =>
    searchService.listSavedBriefs()
  );
  const [activeBrief, setActiveBrief] = useState<ResearchBrief | null>(
    savedBriefs[0] || null
  );
  const [previewResult, setPreviewResult] = useState<SearchResult | null>(null);

  const runSearch = (searchTerm: string) => {
    const clean = searchTerm.trim();
    if (!clean) return;
    setQuery(clean);
    const nextResults = searchService.searchSampleWeb(clean);
    setResults(nextResults);
    setHistory(searchService.addHistory(clean));
    onLogActivity(`Web search (sample): "${clean}"`, 'Web Intelligence');
  };

  const handleGenerateBrief = () => {
    const topic = query.trim() || 'Zero-Trust Personal AI Architecture';
    const brief = searchService.generateSampleResearchBrief(topic, results);
    setActiveBrief(brief);
    onLogActivity(`Generated sample research brief: ${topic}`, 'Web Intelligence');
  };

  const handleSaveBrief = () => {
    if (!activeBrief) return;
    if (savedBriefs.some((b) => b.id === activeBrief.id)) return;
    const updated = searchService.saveBrief(activeBrief);
    setSavedBriefs(updated);
  };

  return (
    <div className="space-y-6">
      <NSPageHeader
        title="Web Intelligence"
        subtitle="Sample web search and research synthesis (offline prototype dataset)."
      />

      {/* Search Bar & Topics */}
      <NSCard className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sample web intelligence (e.g., zero-trust agents, voice latency, memory)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>
          <NSButton type="submit" variant="primary">
            <Globe size={14} />
            <span>Search</span>
          </NSButton>
          <NSButton type="button" variant="secondary" onClick={handleGenerateBrief}>
            <Sparkles size={14} className="text-blue-200" />
            <span>Research Mode</span>
          </NSButton>
        </form>

        {/* Suggested Topics & Recent Searches */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-500 mr-1">Suggested:</span>
            {SUGGESTED_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => runSearch(topic)}
                className="px-2.5 py-1 rounded-md bg-black/50 hover:bg-white/10 border border-white/10 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>

          {history.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <History size={11} /> Recent:
              </span>
              <div className="flex flex-wrap gap-2">
                {history.slice(0, 3).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => runSearch(item)}
                    className="text-[11px] font-mono text-blue-200 hover:text-white underline decoration-white/20 cursor-pointer truncate max-w-[160px]"
                  >
                    {item}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setHistory(searchService.clearHistory())}
                  className="text-[11px] font-mono text-slate-500 hover:text-red-400 cursor-pointer ml-1"
                  title="Clear search history"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </NSCard>

      {/* Main Split: Sample Search Results & Research Mode Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Search Results */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-400">
              Sample Results
            </h3>
            <span className="text-[11px] font-mono text-slate-500">{results.length} matches</span>
          </div>

          <div className="space-y-3">
            {results.map((res, idx) => (
              <motion.article
                key={res.id}
                variants={listItemVariants}
                initial="initial"
                animate="animate"
                transition={{ delay: Math.min(idx * 0.04, 0.2) }}
                className="p-4 rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 hover:border-white/25 transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-blue-200">{res.websiteName}</span>
                  <div className="flex items-center gap-2 text-slate-500">
                    {res.publishedAt && <span>{res.publishedAt}</span>}
                    <span>· Sample</span>
                  </div>
                </div>

                <h4 className="text-sm font-semibold text-white">{res.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{res.description}</p>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500 truncate max-w-xs">
                    {res.url}
                  </span>
                  <NSButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setPreviewResult(res)}
                  >
                    <span>Preview</span>
                    <ExternalLink size={12} />
                  </NSButton>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* Research Mode & Saved Research */}
        <aside className="lg:col-span-5 space-y-5">
          {activeBrief && (
            <NSCard className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <div className="text-[11px] font-mono text-blue-200 uppercase tracking-wider">
                    Research Brief (Sample)
                  </div>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    {activeBrief.topic}
                  </h3>
                </div>
                <NSButton variant="secondary" size="sm" onClick={handleSaveBrief}>
                  <Bookmark size={12} className="text-blue-200" />
                  <span>Save</span>
                </NSButton>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Summary
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{activeBrief.summary}</p>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Key Findings
                </div>
                <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-200">
                  {activeBrief.findings.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Sources
                </div>
                <div className="space-y-1">
                  {activeBrief.sources.map((src, i) => (
                    <div key={i} className="text-[11px] font-mono text-blue-200 truncate">
                      • {src.title}
                    </div>
                  ))}
                </div>
              </div>
            </NSCard>
          )}

          {/* Saved Research Briefs */}
          <NSCard className="p-5 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-slate-300">
              Saved Research
            </h3>
            {savedBriefs.length === 0 ? (
              <p className="text-xs text-slate-500">No saved research briefs yet.</p>
            ) : (
              <div className="space-y-2">
                {savedBriefs.map((brief) => (
                  <div
                    key={brief.id}
                    onClick={() => setActiveBrief(brief)}
                    className="p-3 rounded-lg bg-black/50 hover:bg-white/5 border border-white/10 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{brief.topic}</div>
                      <div className="text-[10px] font-mono text-slate-500">
                        Saved {brief.savedAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSavedBriefs(searchService.deleteBrief(brief.id));
                      }}
                      className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                      aria-label="Delete saved research"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </NSCard>
        </aside>
      </div>

      {/* Webpage Reader Preview Modal */}
      <NSModal
        open={Boolean(previewResult)}
        onClose={() => setPreviewResult(null)}
        title={previewResult?.title || ''}
        subtitle={previewResult ? `Sample Preview · ${previewResult.websiteName}` : ''}
        maxWidth="max-w-xl"
      >
        {previewResult && (
          <div className="space-y-4">
            <div className="px-3 py-2 rounded-md bg-black/60 border border-white/10 text-[11px] font-mono text-slate-400 break-all">
              Source: {previewResult.url}
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{previewResult.description}</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              This is an offline sample reader preview. Live webpage extraction connects once a backend search provider is enabled.
            </p>
            <div className="flex justify-end">
              <NSButton variant="primary" size="sm" onClick={() => setPreviewResult(null)}>
                Close Preview
              </NSButton>
            </div>
          </div>
        )}
      </NSModal>
    </div>
  );
}
