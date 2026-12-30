import { ResearchBrief, SearchResult } from '../types';
import { apiRequest } from './apiClient';
import { readStorage, writeStorage } from './storage';

const HISTORY_KEY = 'darkyn_search_history_v1';
const BRIEFS_KEY = 'darkyn_research_briefs_v1';

export interface ResearchSearchResponse {
  query: string;
  results: SearchResult[];
  summary: string | null;
  summaryError: string | null;
  summaryBasis: string;
}

export const SUGGESTED_TOPICS: string[] = [
  'Zero-trust AI agents',
  'Voice interface latency',
  'Personal memory architectures',
  'Document chunking & retrieval',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isSearchResult(value: unknown): value is SearchResult {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.websiteName !== 'string' ||
    typeof value.description !== 'string' ||
    typeof value.url !== 'string' ||
    (value.publishedAt !== undefined && typeof value.publishedAt !== 'string')
  ) {
    return false;
  }

  try {
    const url = new URL(value.url);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasWebSource(value: unknown): value is ResearchBrief {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.topic !== 'string' ||
    typeof value.summary !== 'string' ||
    typeof value.savedAt !== 'string' ||
    !Array.isArray(value.findings) ||
    !value.findings.every((finding) => typeof finding === 'string') ||
    !Array.isArray(value.sources)
  ) {
    return false;
  }

  return value.sources.some((source) => {
    if (!isRecord(source) || typeof source.title !== 'string' || typeof source.url !== 'string') {
      return false;
    }
    try {
      const url = new URL(source.url);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  });
}

export const searchService = {
  getHistory(): string[] {
    const history = readStorage<unknown>(HISTORY_KEY, []);
    return Array.isArray(history)
      ? history.filter((query): query is string => typeof query === 'string')
      : [];
  },

  addHistory(query: string): string[] {
    const trimmed = query.trim();
    if (!trimmed) return this.getHistory();
    const updated = [
      trimmed,
      ...this.getHistory().filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
    ].slice(0, 8);
    writeStorage(HISTORY_KEY, updated);
    return updated;
  },

  clearHistory(): string[] {
    writeStorage(HISTORY_KEY, []);
    return [];
  },

  async searchWeb(query: string, signal?: AbortSignal): Promise<ResearchSearchResponse> {
    const response = await apiRequest<unknown>('/search', {
      method: 'POST',
      body: JSON.stringify({ query }),
      signal,
    });

    const summary = isRecord(response) ? response.summary : undefined;
    const summaryError = isRecord(response) ? response.summaryError : undefined;
    if (
      !isRecord(response) ||
      response.success !== true ||
      typeof response.query !== 'string' ||
      !Array.isArray(response.results) ||
      !response.results.every(isSearchResult) ||
      !isNullableString(summary) ||
      !isNullableString(summaryError) ||
      typeof response.summaryBasis !== 'string'
    ) {
      throw new Error('The backend returned an invalid web research response.');
    }

    return {
      query: response.query,
      results: response.results,
      summary,
      summaryError,
      summaryBasis: response.summaryBasis,
    };
  },

  listSavedBriefs(): ResearchBrief[] {
    const briefs = readStorage<unknown>(BRIEFS_KEY, []);
    return (Array.isArray(briefs) ? briefs : []).filter(hasWebSource);
  },

  createResearchBrief(
    topic: string,
    summary: string,
    results: SearchResult[]
  ): ResearchBrief {
    return {
      id: `brief_${Date.now()}`,
      topic,
      summary,
      findings: [],
      sources: results.slice(0, 5).map(({ title, url }) => ({ title, url })),
      savedAt: new Date().toISOString().slice(0, 10),
    };
  },

  saveBrief(brief: ResearchBrief): ResearchBrief[] {
    const updated = [brief, ...this.listSavedBriefs()];
    writeStorage(BRIEFS_KEY, updated);
    return updated;
  },

  deleteBrief(id: string): ResearchBrief[] {
    const updated = this.listSavedBriefs().filter((brief) => brief.id !== id);
    writeStorage(BRIEFS_KEY, updated);
    return updated;
  },
};
