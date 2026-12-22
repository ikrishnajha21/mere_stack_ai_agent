import { MemoryCategory, MemorySuggestion } from '../types';
import { apiRequest } from './apiClient';
import {
  BackendMemoryCategory,
  fromBackendCategory,
  toBackendCategory,
} from './memoryService';

interface BackendSuggestion {
  _id: string;
  content: string;
  category: BackendMemoryCategory;
  sourceConversationId: string | null;
  createdAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBackendCategory(value: unknown): value is BackendMemoryCategory {
  return (
    value === 'personal' ||
    value === 'preference' ||
    value === 'learning' ||
    value === 'project' ||
    value === 'other'
  );
}

function isBackendSuggestion(value: unknown): value is BackendSuggestion {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.content === 'string' &&
    isBackendCategory(value.category) &&
    typeof value.createdAt === 'string' &&
    (value.sourceConversationId === null || typeof value.sourceConversationId === 'string')
  );
}

function mapSuggestion(record: BackendSuggestion): MemorySuggestion {
  return {
    id: record._id,
    content: record.content,
    category: fromBackendCategory(record.category),
    sourceConversationId: record.sourceConversationId,
    createdAt: record.createdAt.slice(0, 10),
  };
}

export const memorySuggestionService = {
  async listSuggestions(): Promise<MemorySuggestion[]> {
    const response = await apiRequest<{ success: boolean; suggestions: BackendSuggestion[] }>(
      '/memory-suggestions'
    );
    if (response.success !== true || !Array.isArray(response.suggestions)) {
      throw new Error('The backend returned an invalid memory suggestion list.');
    }
    if (!response.suggestions.every(isBackendSuggestion)) {
      throw new Error('The backend returned invalid memory suggestions.');
    }
    return response.suggestions.map((suggestion) => mapSuggestion(suggestion));
  },

  async createSuggestion(input: {
    content: string;
    category: MemoryCategory;
    sourceConversationId?: string | null;
  }): Promise<MemorySuggestion> {
    const response = await apiRequest<{ success: boolean; suggestion: BackendSuggestion }>(
      '/memory-suggestions',
      {
        method: 'POST',
        body: JSON.stringify({
          content: input.content.trim(),
          category: toBackendCategory(input.category),
          sourceConversationId: input.sourceConversationId || null,
        }),
      }
    );
    if (response.success !== true || !isBackendSuggestion(response.suggestion)) {
      throw new Error('The backend could not create this memory suggestion.');
    }
    return mapSuggestion(response.suggestion);
  },

  async approveSuggestion(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/memory-suggestions/${encodeURIComponent(id)}/approve`,
      { method: 'PATCH' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not approve this memory suggestion.');
    }
  },

  async rejectSuggestion(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/memory-suggestions/${encodeURIComponent(id)}/reject`,
      { method: 'PATCH' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not reject this memory suggestion.');
    }
  },
};
