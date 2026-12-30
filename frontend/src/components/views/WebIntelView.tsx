import React, { useEffect, useRef, useState } from 'react';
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
import { NSButton, NSCard, NSPageHeader } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface WebIntelViewProps {
  onLogActivity: (title: string, category: string) => void;
}

export default function WebIntelView({ onLogActivity }: WebIntelViewProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [history, setHistory] = useState<string[]>(() => searchService.getHistory());
  const [savedBriefs, setSavedBriefs] = useState<ResearchBrief[]>(() =>
    searchService.listSavedBriefs()
  );
  const [activeBrief, setActiveBrief] = useState<ResearchBrief | null>(
    savedBriefs[0] || null
  );
  const [summaryBasis, setSummaryBasis] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const searchRequestRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      searchRequestRef.current?.abort();
    },
    []
  );

  const runSearch = async (searchTerm: string) => {
    const clean = searchTerm.trim();
    if (!clean || isSearching) return;

    searchRequestRef.current?.abort();
    const controller = new AbortController();
    searchRequestRef.current = controller;
    setQuery(clean);
    setIsSearching(true);
    setHasSearched(true);
    setSearchError(null);
    setSummaryError(null);
    setSummaryBasis('');
    setResults([]);
    setActiveBrief(null);
    setHistory(searchService.addHistory(clean));

    try {
      const response = await searchService.searchWeb(clean, controller.signal);
      if (controller.signal.aborted) return;

      setResults(response.results);
      setSummaryError(response.summaryError);
      setSummaryBasis(response.summaryBasis);
      if (response.summary && response.results.length > 0) {
        setActiveBrief(
          searchService.createResearchBrief(
            response.query,
            response.summary,
            response.results
          )
        );
      }
      onLogActivity(`Web research: "${clean}"`, 'Web Intelligence');
    } catch (error) {
      if (controller.signal.aborted) return;
      setSearchError(
        error instanceof Error ? error.message : 'Unable to search the web right now.'
      );
    } finally {
      if (searchRequestRef.current === controller) {
        searchRequestRef.current = null;
        setIsSearching(false);
      }
    }
  };

  const handleSaveBrief = () => {
    if (!activeBrief || savedBriefs.some((brief) => brief.id === activeBrief.id)) return;
    setSavedBriefs(searchService.saveBrief(activeBrief));
  };

  return (
    <div className="space-y-6">
      <NSPageHeader
        title="Web Intelligence"
        subtitle="Live web results with an AI synthesis grounded in provider search descriptions."
      />

      <NSCard className="p-5 space-y-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={300}
              placeholder="Search the web..."
              className="w-full pl-10 pr-4 py-2.5 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>
          <NSButton type="submit" variant="primary" disabled={isSearching || !query.trim()}>
            <Globe size={14} />
            <Sparkles size={14} className="text-blue-200" />
            <span>{isSearching ? 'Researching' : 'Search & Analyze'}</span>
          </NSButton>
        </form>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-500 mr-1">Suggested:</span>
            {SUGGESTED_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={isSearching}
                onClick={() => void runSearch(topic)}
                className="px-2.5 py-1 rounded-md bg-black/50 hover:bg-white/10 border border-white/10 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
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
                    disabled={isSearching}
                    onClick={() => void runSearch(item)}
                    className="text-[11px] font-mono text-blue-200 hover:text-white underline decoration-white/20 cursor-pointer truncate max-w-[160px] disabled:opacity-40"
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

      {searchError && (
        <div
          role="alert"
          className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-xs font-mono text-red-300"
        >
          {searchError}
        </div>
      )}

      {summaryError && (
        <div
          role="status"
          className="rounded-lg border border-amber-900/50 bg-amber-950/20 px-4 py-3 text-xs font-mono text-amber-200"
        >
          {summaryError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-400">
              Retrieved Sources
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              {isSearching ? 'Searching...' : `${results.length} results`}
            </span>
          </div>

          {isSearching && (
            <NSCard className="p-6 text-center text-xs font-mono text-slate-400">
              Querying the web and preparing the research summary...
            </NSCard>
          )}

          {!isSearching && hasSearched && !searchError && results.length === 0 && (
            <NSCard className="p-6 text-center text-xs font-mono text-slate-400">
              No web results were returned for this query.
            </NSCard>
          )}

          {!isSearching &&
            results.map((result, index) => (
              <motion.article
                key={result.id}
                variants={listItemVariants}
                initial="initial"
                animate="animate"
                transition={{ delay: Math.min(index * 0.04, 0.2) }}
                className="p-4 rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 hover:border-white/25 transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-blue-200">{result.websiteName}</span>
                  {result.publishedAt && (
                    <span className="text-slate-500">Date reported: {result.publishedAt}</span>
                  )}
                </div>

                <h4 className="text-sm font-semibold text-white">{result.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{result.description}</p>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-500 truncate max-w-xs">
                    {result.url}
                  </span>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-black/50 hover:bg-white/10 border border-white/10 hover:border-white/25 text-[11px] font-mono text-slate-200 hover:text-white transition-colors"
                  >
                    <span>Open source</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </motion.article>
            ))}

          {!isSearching && !hasSearched && (
            <NSCard className="p-6 text-center text-xs font-mono text-slate-500">
              Search to retrieve current web sources and generate a grounded summary.
            </NSCard>
          )}
        </section>

        <aside className="lg:col-span-5 space-y-5">
          {activeBrief && (
            <NSCard className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <div className="text-[11px] font-mono text-blue-200 uppercase tracking-wider">
                    AI-Generated Synthesis
                  </div>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    {activeBrief.topic}
                  </h3>
                </div>
                {!savedBriefs.some((brief) => brief.id === activeBrief.id) && (
                  <NSButton variant="secondary" size="sm" onClick={handleSaveBrief}>
                    <Bookmark size={12} className="text-blue-200" />
                    <span>Save</span>
                  </NSButton>
                )}
              </div>

              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                {activeBrief.summary}
              </p>
              <p className="text-[10px] font-mono text-slate-500">
                {summaryBasis ||
                  'Generated from retrieved search descriptions. AI interpretation may be inaccurate; verify claims at the original sources.'}
              </p>

              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Original Sources
                </div>
                <div className="space-y-2">
                  {activeBrief.sources.map((source, index) => (
                    <a
                      key={`${source.url}_${index}`}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 text-[11px] text-blue-200 hover:text-white"
                    >
                      <span className="truncate">{source.title}</span>
                      <ExternalLink size={12} className="shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </NSCard>
          )}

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
                    onClick={() => {
                      setActiveBrief(brief);
                      setSummaryBasis('');
                    }}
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
                      onClick={(event) => {
                        event.stopPropagation();
                        setSavedBriefs(searchService.deleteBrief(brief.id));
                        if (activeBrief?.id === brief.id) setActiveBrief(null);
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
    </div>
  );
}
