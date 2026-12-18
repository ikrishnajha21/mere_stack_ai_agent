import { ResearchBrief, SearchResult } from '../types';
import { readStorage, writeStorage } from './storage';

const HISTORY_KEY = 'darkyn_search_history_v1';
const BRIEFS_KEY = 'darkyn_research_briefs_v1';

const SAMPLE_RESULTS: SearchResult[] = [
  {
    id: 'sr_1',
    title: 'Zero-Trust Architectures for Autonomous Personal AI Agents',
    websiteName: 'Systems Security Journal',
    description:
      'Reference patterns for capability-scoped tool execution, human approval checkpoints, and auditable action ledgers in personal assistants.',
    url: 'https://example.org/research/zero-trust-personal-ai',
    publishedAt: '2026-11-18',
    category: 'Security',
    relevanceScore: 98,
  },
  {
    id: 'sr_2',
    title: 'Designing Low-Latency Voice Interfaces with Web Speech & Streaming Audio',
    websiteName: 'Web Audio Engineering',
    description:
      'Practical guide to microphone permission lifecycles, visual state machines, and graceful fallbacks across desktop and mobile browsers.',
    url: 'https://example.org/guides/voice-ui-state-machines',
    publishedAt: '2026-10-29',
    category: 'Voice AI',
    relevanceScore: 94,
  },
  {
    id: 'sr_3',
    title: 'Hybrid Memory Graphs: Combining Structured Vaults with Semantic Recall',
    websiteName: 'Knowledge Systems Review',
    description:
      'Comparing explicit user-curated memory vaults against automatic embedding retrieval for predictable long-term assistant personalization.',
    url: 'https://example.org/papers/hybrid-memory-vaults',
    publishedAt: '2026-09-12',
    category: 'Memory',
    relevanceScore: 91,
  },
  {
    id: 'sr_4',
    title: 'Modern Document Ingestion Pipelines for Personal Knowledge Bases',
    websiteName: 'Applied Retrieval Digest',
    description:
      'Best practices for PDF chunking, metadata extraction, and citation-backed question answering over private libraries.',
    url: 'https://example.org/articles/document-ingestion-pipelines',
    publishedAt: '2026-08-22',
    category: 'Documents',
    relevanceScore: 88,
  },
];

const SEED_HISTORY: string[] = [
  'Zero-trust agent approval patterns',
  'Web Speech API browser support matrix',
  'Personal memory vault indexing',
];

const SEED_BRIEFS: ResearchBrief[] = [
  {
    id: 'brief_01',
    topic: 'Human-in-the-Loop AI Action Control',
    summary:
      'Sample prototype synthesis highlighting why personal AI assistants should separate proposal generation from privileged execution.',
    findings: [
      'Every external write or file mutation should render an explicit target, risk level, and approve/cancel controls.',
      'Maintaining an immutable action history builds operator trust and enables rapid rollback audits.',
      'Prototype UI simulates this workflow locally until backend orchestration is attached.',
    ],
    sources: [
      { title: 'Zero-Trust Architectures for Autonomous Personal AI Agents', url: 'https://example.org/research/zero-trust-personal-ai' },
      { title: 'Hybrid Memory Graphs: Combining Structured Vaults with Semantic Recall', url: 'https://example.org/papers/hybrid-memory-vaults' },
    ],
    savedAt: '2026-12-15',
  },
];

export const SUGGESTED_TOPICS: string[] = [
  'Zero-trust AI agents',
  'Voice interface latency',
  'Personal memory architectures',
  'Document chunking & retrieval',
];

export const searchService = {
  getHistory(): string[] {
    return readStorage<string[]>(HISTORY_KEY, SEED_HISTORY);
  },

  addHistory(query: string): string[] {
    const trimmed = query.trim();
    if (!trimmed) return this.getHistory();
    const updated = [trimmed, ...this.getHistory().filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, 8);
    writeStorage(HISTORY_KEY, updated);
    return updated;
  },

  clearHistory(): string[] {
    writeStorage(HISTORY_KEY, []);
    return [];
  },

  searchSampleWeb(query: string): SearchResult[] {
    const q = query.trim().toLowerCase();
    if (!q) return SAMPLE_RESULTS;
    const matches = SAMPLE_RESULTS.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.websiteName.toLowerCase().includes(q)
    );
    return matches.length > 0
      ? matches
      : SAMPLE_RESULTS.map((r, idx) => ({
          ...r,
          id: `${r.id}_q_${idx}`,
          title: `${r.title} — Sample Match for "${query.trim()}"`,
        }));
  },

  listSavedBriefs(): ResearchBrief[] {
    return readStorage<ResearchBrief[]>(BRIEFS_KEY, SEED_BRIEFS);
  },

  generateSampleResearchBrief(topic: string, results: SearchResult[]): ResearchBrief {
    const today = new Date().toISOString().slice(0, 10);
    return {
      id: `brief_${Date.now()}`,
      topic,
      summary: `Sample research synthesis for "${topic}". These findings are generated from prototype sample sources; connect a real web-search backend for live citations.`,
      findings: [
        `Primary pattern identified across ${results.length} sample sources regarding ${topic}.`,
        'Recommended decoupling of intelligence presentation from backend retrieval APIs.',
        'Operator review and citation verification remain essential before acting on synthesized briefs.',
      ],
      sources: results.slice(0, 3).map((r) => ({ title: r.title, url: r.url })),
      savedAt: today,
    };
  },

  saveBrief(brief: ResearchBrief): ResearchBrief[] {
    const updated = [brief, ...this.listSavedBriefs()];
    writeStorage(BRIEFS_KEY, updated);
    return updated;
  },

  deleteBrief(id: string): ResearchBrief[] {
    const updated = this.listSavedBriefs().filter((b) => b.id !== id);
    writeStorage(BRIEFS_KEY, updated);
    return updated;
  },
};
